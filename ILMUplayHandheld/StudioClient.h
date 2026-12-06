#pragma once
#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClient.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include "Missions.h"

// ---------------------------------------------------------------------------
// Direct ILMUplay Studio Client (/api/go-session).
// Mirrors src/integrations/studioConnection.ts so the ESP32-S3 handheld talks
// directly to https://ilmuplay.vercel.app (or any local http://.../3100 Studio)
// with zero PC bridge required:
//   - 6-digit numeric pairing (pair -> sessionToken + trusted deviceToken)
//   - Automatic trusted reconnect (reconnect -> rotated sessionToken)
//   - Mission open with full starter code (Block Coding & JavaScript parity)
//   - Polling state for incoming drafts & two-way resetProgress sync
//   - Reporting validation results back to Studio
// ---------------------------------------------------------------------------

namespace Studio {

inline constexpr const char* DEFAULT_URL = "https://ilmuplay.vercel.app";

inline String jsonEscape(const String& s) {
  String out;
  out.reserve(s.length() + 16);
  for (size_t i = 0; i < s.length(); ++i) {
    const char c = s[i];
    switch (c) {
      case '"':  out += "\\\""; break;
      case '\\': out += "\\\\"; break;
      case '\n': out += "\\n"; break;
      case '\r': out += "\\r"; break;
      case '\t': out += "\\t"; break;
      default:
        if (uint8_t(c) >= 0x20) out += c;
        break;
    }
  }
  return out;
}

// Parse a JSON string field starting at `from`, handling escape sequences.
inline bool extractJsonString(const String& json, const char* key, String& out, int from = 0) {
  const String needle = String("\"") + key + "\"";
  int search = from;
  int pos = -1;
  while ((pos = json.indexOf(needle, search)) >= 0) {
    int p = pos + needle.length();
    while (p < (int)json.length() && (json[p] == ' ' || json[p] == '\t' || json[p] == '\n' || json[p] == '\r')) ++p;
    if (p < (int)json.length() && json[p] == ':') {
      ++p;
      while (p < (int)json.length() && (json[p] == ' ' || json[p] == '\t' || json[p] == '\n' || json[p] == '\r')) ++p;
      if (p < (int)json.length() && json[p] == '"') {
        pos = p + 1;
        break;
      }
      return false;  // Key matched, but value is null/non-string
    }
    search = pos + needle.length();
  }
  if (pos < 0) return false;

  out = "";
  while (pos < (int)json.length()) {
    char c = json[pos++];
    if (c == '"') return true;
    if (c == '\\' && pos < (int)json.length()) {
      char e = json[pos++];
      switch (e) {
        case '"':  out += '"'; break;
        case '\\': out += '\\'; break;
        case '/':  out += '/'; break;
        case 'n':  out += '\n'; break;
        case 'r':  out += '\r'; break;
        case 't':  out += '\t'; break;
        case 'u':
          if (pos + 4 <= (int)json.length()) {
            char hex[5] = {json[pos], json[pos + 1], json[pos + 2], json[pos + 3], 0};
            long cp = strtol(hex, nullptr, 16);
            pos += 4;
            if (cp >= 32 && cp < 127) out += char(cp);
            else if (cp == 10) out += '\n';
          }
          break;
        default: out += e; break;
      }
    } else {
      out += c;
    }
  }
  return false;
}

// Locate a nested JSON object `"key":{...}` (returns false if null/missing).
inline bool extractJsonObject(const String& json, const char* key, String& out) {
  const String needle = String("\"") + key + "\"";
  int search = 0;
  int pos = -1;
  while ((pos = json.indexOf(needle, search)) >= 0) {
    int p = pos + needle.length();
    while (p < (int)json.length() && (json[p] == ' ' || json[p] == '\t' || json[p] == '\n' || json[p] == '\r')) ++p;
    if (p < (int)json.length() && json[p] == ':') {
      ++p;
      while (p < (int)json.length() && (json[p] == ' ' || json[p] == '\t' || json[p] == '\n' || json[p] == '\r')) ++p;
      if (p < (int)json.length() && json[p] == '{') {
        pos = p;
        break;
      }
      return false;  // Key matched, but value is null
    }
    search = pos + needle.length();
  }
  if (pos < 0) return false;

  int depth = 0;
  bool inStr = false;
  int start = pos;
  for (int i = pos; i < (int)json.length(); ++i) {
    char c = json[i];
    if (inStr) {
      if (c == '\\') { ++i; continue; }
      if (c == '"') inStr = false;
      continue;
    }
    if (c == '"') { inStr = true; continue; }
    if (c == '{') ++depth;
    else if (c == '}') {
      if (--depth == 0) {
        out = json.substring(start, i + 1);
        return true;
      }
    }
  }
  return false;
}

inline bool post(const String& baseUrl, const String& body, String& response, int& httpCode) {
  httpCode = 0;
  response = "";
  if (baseUrl.isEmpty() || WiFi.status() != WL_CONNECTED) return false;

  const String url = baseUrl + "/api/go-session";
  HTTPClient http;
  http.setReuse(false);
  http.setConnectTimeout(2500);
  http.setTimeout(3000);

  bool begun = false;
  if (url.startsWith("https://")) {
    WiFiClientSecure client;
    client.setHandshakeTimeout(3);
    client.setInsecure();  // Standard TLS without static root CA pinning on MCU
    begun = http.begin(client, url);
    if (begun) {
      http.addHeader("Content-Type", "application/json");
      httpCode = http.POST(body);
      if (httpCode > 0) response = http.getString();
      http.end();
    }
  } else {
    WiFiClient client;
    begun = http.begin(client, url);
    if (begun) {
      http.addHeader("Content-Type", "application/json");
      httpCode = http.POST(body);
      if (httpCode > 0) response = http.getString();
      http.end();
    }
  }
  return begun && httpCode >= 200 && httpCode < 300;
}

struct PairReply {
  String sessionToken;
  String deviceToken;
  String error;
};

inline bool pair(const String& baseUrl, const char* digits6, PairReply& out, int& httpCode) {
  String resp;
  const String body = String("{\"action\":\"pair\",\"code\":\"") + digits6 + "\"}";
  if (!post(baseUrl, body, resp, httpCode)) {
    extractJsonString(resp, "error", out.error);
    return false;
  }
  const bool okS = extractJsonString(resp, "sessionToken", out.sessionToken);
  const bool okD = extractJsonString(resp, "deviceToken", out.deviceToken);
  return okS && okD && out.sessionToken.length() >= 20 && out.deviceToken.length() == 43;
}

inline bool reconnect(const String& baseUrl, const String& deviceToken, String& newSessionToken, int& httpCode) {
  if (deviceToken.length() != 43) { httpCode = 403; return false; }
  String resp;
  const String body = String("{\"action\":\"reconnect\",\"deviceToken\":\"") + jsonEscape(deviceToken) + "\"}";
  if (!post(baseUrl, body, resp, httpCode)) return false;
  return extractJsonString(resp, "token", newSessionToken) && newSessionToken.length() >= 20;
}

inline bool openBug(const String& baseUrl, const String& sessionToken, int missionNum, int& httpCode) {
  const MissionSpec& spec = missionSpec(missionNum);
  String body;
  body.reserve(1400);
  body += "{\"action\":\"open\",\"token\":\"";
  body += jsonEscape(sessionToken);
  body += "\",\"bug\":{\"id\":\"";
  body += spec.bugKey;
  body += "\",\"mission\":\"";
  body += spec.id;
  body += "\",\"title\":\"";
  body += jsonEscape(spec.title);
  body += "\",\"concept\":\"";
  body += jsonEscape(spec.conceptLabel);
  body += "\",\"objective\":\"";
  body += jsonEscape(spec.objective);
  body += "\",\"observed\":\"";
  body += jsonEscape(spec.observed);
  body += "\",\"expected\":\"";
  body += jsonEscape(spec.expected);
  body += "\",\"starter\":\"";
  body += jsonEscape(spec.starter);
  body += "\"}}";

  String resp;
  return post(baseUrl, body, resp, httpCode);
}

struct StateReply {
  bool hasDraft = false;
  String draftId;
  String draftSource;
  bool resetRequested = false;
  bool sessionEnded = false;
};

inline bool pollState(const String& baseUrl, const String& sessionToken, StateReply& out, int& httpCode) {
  out = StateReply{};
  String resp;
  const String body = String("{\"action\":\"state\",\"token\":\"") + jsonEscape(sessionToken) + "\"}";
  if (!post(baseUrl, body, resp, httpCode)) {
    String error;
    if (httpCode == 401 && extractJsonString(resp, "error", error)) {
      error.toLowerCase();
      out.sessionEnded = error.indexOf("session ended") >= 0 ||
                         error.indexOf("unpaired") >= 0 ||
                         error.indexOf("disconnected") >= 0;
    }
    return false;
  }
  const int connectedKey = resp.indexOf("\"connected\"");
  if (connectedKey >= 0) {
    const int colon = resp.indexOf(':', connectedKey + 11);
    if (colon >= 0) {
      String value = resp.substring(colon + 1);
      value.trim();
      out.sessionEnded = value.startsWith("false");
    }
  }

  String draftObj;
  if (extractJsonObject(resp, "draft", draftObj)) {
    String id, src;
    if (extractJsonString(draftObj, "id", id) && extractJsonString(draftObj, "source", src)) {
      out.hasDraft = true;
      out.draftId = id;
      out.draftSource = src;
    }
  }
  if (resp.indexOf("\"resetProgress\"") >= 0) {
    out.resetRequested = true;
  }
  return true;
}

inline bool reportResult(
  const String& baseUrl,
  const String& sessionToken,
  int missionNum,
  const String& draftId,
  const ValidationOut& res,
  int& httpCode
) {
  const MissionSpec& spec = missionSpec(missionNum);
  String body;
  body.reserve(512);
  body += "{\"action\":\"result\",\"token\":\"";
  body += jsonEscape(sessionToken);
  body += "\",\"bugId\":\"";
  body += spec.bugKey;
  body += "\",\"draftId\":\"";
  body += jsonEscape(draftId);
  body += "\",\"passed\":";
  body += res.passed ? "true" : "false";
  body += ",\"passedTests\":";
  body += String(res.passedTests);
  body += ",\"totalTests\":";
  body += String(res.totalTests);
  body += ",\"feedback\":\"";
  body += jsonEscape(res.feedback);
  body += "\"}";

  String resp;
  return post(baseUrl, body, resp, httpCode);
}

inline bool sendResetProgress(const String& baseUrl, const String& sessionToken, int& httpCode) {
  String resp;
  const String body = String("{\"action\":\"resetProgress\",\"token\":\"") + jsonEscape(sessionToken) + "\"}";
  return post(baseUrl, body, resp, httpCode);
}

}  // namespace Studio
