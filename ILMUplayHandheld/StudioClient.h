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
//   - HTTP/1.0 + identity encoding to avoid ESP32 chunked-TLS truncation
//   - Full JSON envelope integrity validation (never silently drops truncated polls)
//   - Depth-1 JSON parser immune to nested string contents / key reordering
//   - 6-digit numeric pairing (pair -> sessionToken + trusted deviceToken)
//   - Automatic trusted reconnect (reconnect -> rotated sessionToken)
//   - Mission open with full starter code (Block Coding & JavaScript parity)
//   - Compact polling for incoming drafts, results & two-way resetProgress sync
//   - Reporting validation results back to Studio
// ---------------------------------------------------------------------------

namespace Studio {

inline constexpr const char* DEFAULT_URL = "https://ilmuplay.vercel.app";

inline void debugLog(const String& msg) {
  Serial0.println(msg);
#if ARDUINO_USB_CDC_ON_BOOT
  Serial.println(msg);
#endif
}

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

// Skip whitespace in a JSON buffer.
inline int skipWs(const String& json, int i) {
  const int n = json.length();
  while (i < n && (json[i] == ' ' || json[i] == '\t' || json[i] == '\n' || json[i] == '\r')) ++i;
  return i;
}

// Skip one JSON value starting at `i` (string, object, array, or primitive).
// Returns the index immediately after the value, or -1 if malformed.
inline int skipJsonValue(const String& json, int i) {
  const int n = json.length();
  i = skipWs(json, i);
  if (i >= n) return -1;

  const char c = json[i];
  if (c == '"') {
    ++i;
    while (i < n) {
      if (json[i] == '\\') { i += 2; continue; }
      if (json[i] == '"') return i + 1;
      ++i;
    }
    return -1;
  }
  if (c == '{' || c == '[') {
    int depth = 0;
    bool inStr = false;
    while (i < n) {
      const char ch = json[i];
      if (inStr) {
        if (ch == '\\') { i += 2; continue; }
        if (ch == '"') inStr = false;
        ++i;
        continue;
      }
      if (ch == '"') { inStr = true; ++i; continue; }
      if (ch == '{' || ch == '[') ++depth;
      else if (ch == '}' || ch == ']') {
        if (--depth == 0) return i + 1;
      }
      ++i;
    }
    return -1;
  }
  // Primitive (number, true, false, null)
  while (i < n && json[i] != ',' && json[i] != '}' && json[i] != ']' &&
         json[i] != ' ' && json[i] != '\t' && json[i] != '\n' && json[i] != '\r') {
    ++i;
  }
  return i;
}

// Find the start index of a top-level (depth-1) key's value inside a JSON object.
inline int findTopLevelValue(const String& json, const char* key) {
  const int n = json.length();
  int i = skipWs(json, 0);
  if (i >= n || json[i] != '{') return -1;
  ++i;

  while (i < n) {
    i = skipWs(json, i);
    if (i >= n || json[i] == '}') return -1;
    if (json[i] == ',') { ++i; continue; }
    if (json[i] != '"') return -1;

    // Read key string
    ++i;
    String curKey;
    while (i < n && json[i] != '"') {
      if (json[i] == '\\' && i + 1 < n) { curKey += json[i + 1]; i += 2; }
      else { curKey += json[i++]; }
    }
    if (i >= n || json[i] != '"') return -1;
    ++i;

    i = skipWs(json, i);
    if (i >= n || json[i] != ':') return -1;
    ++i;
    i = skipWs(json, i);
    if (i >= n) return -1;

    if (curKey == key) return i;

    const int next = skipJsonValue(json, i);
    if (next < 0) return -1;
    i = next;
  }
  return -1;
}

// Decode a top-level JSON string field, handling escape sequences cleanly.
inline bool extractJsonString(const String& json, const char* key, String& out) {
  int pos = findTopLevelValue(json, key);
  if (pos < 0 || pos >= (int)json.length() || json[pos] != '"') return false;
  ++pos;

  out = "";
  const int n = json.length();
  while (pos < n) {
    const char c = json[pos++];
    if (c == '"') return true;
    if (c == '\\' && pos < n) {
      const char e = json[pos++];
      switch (e) {
        case '"':  out += '"'; break;
        case '\\': out += '\\'; break;
        case '/':  out += '/'; break;
        case 'n':  out += '\n'; break;
        case 'r':  out += '\r'; break;
        case 't':  out += '\t'; break;
        case 'u':
          if (pos + 4 <= n) {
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

// Locate a top-level nested JSON object `"key":{...}` (returns false if null/missing).
inline bool extractJsonObject(const String& json, const char* key, String& out) {
  const int start = findTopLevelValue(json, key);
  if (start < 0 || start >= (int)json.length() || json[start] != '{') return false;
  const int end = skipJsonValue(json, start);
  if (end <= start) return false;
  out = json.substring(start, end);
  return true;
}

// Locate a top-level JSON array `"key":[...]`.
inline bool extractJsonArray(const String& json, const char* key, String& out) {
  const int start = findTopLevelValue(json, key);
  if (start < 0 || start >= (int)json.length() || json[start] != '[') return false;
  const int end = skipJsonValue(json, start);
  if (end <= start) return false;
  out = json.substring(start, end);
  return true;
}

// Read a top-level JSON boolean `"key":true|false`.
inline bool extractJsonBool(const String& json, const char* key, bool& out) {
  const int start = findTopLevelValue(json, key);
  if (start < 0) return false;
  if (json.startsWith("true", start)) { out = true; return true; }
  if (json.startsWith("false", start)) { out = false; return true; }
  return false;
}

inline bool post(const String& baseUrl, const String& body, String& response, int& httpCode, const char* tag = "req") {
  httpCode = 0;
  response = "";
  if (baseUrl.isEmpty() || WiFi.status() != WL_CONNECTED) return false;

  const String url = baseUrl + "/api/go-session";
  HTTPClient http;
  // HTTP/1.0 + identity encoding prevents Vercel HTTP/1.1 chunked + Connection:close
  // truncation bugs in ESP32 HTTPClient::writeToStream().
  http.useHTTP10(true);
  http.setAcceptEncoding("identity");
  http.setReuse(false);
  http.setConnectTimeout(6000);
  http.setTimeout(8000);

  bool begun = false;
  if (url.startsWith("https://")) {
    WiFiClientSecure client;
    client.setInsecure();  // Standard TLS without static root CA pinning on MCU
    client.setTimeout(8);  // seconds
    begun = http.begin(client, url);
    if (begun) {
      http.addHeader("Content-Type", "application/json");
      httpCode = http.POST(body);
      if (httpCode > 0) response = http.getString();
      http.end();
    }
  } else {
    WiFiClient client;
    client.setTimeout(8);
    begun = http.begin(client, url);
    if (begun) {
      http.addHeader("Content-Type", "application/json");
      httpCode = http.POST(body);
      if (httpCode > 0) response = http.getString();
      http.end();
    }
  }

  response.trim();
  if (!begun || httpCode < 200 || httpCode >= 300) {
    debugLog(String("[Studio] ") + tag + " HTTP " + String(httpCode) + " len=" + String(response.length()));
    return false;
  }

  // Guard against empty/truncated 200 responses caused by early TLS close
  if (response.length() < 2 || response[0] != '{' || response[response.length() - 1] != '}') {
    debugLog(String("[Studio] ") + tag + " TRUNCATED 200 len=" + String(response.length()));
    httpCode = -99;
    return false;
  }
  return true;
}

struct PairReply {
  String sessionToken;
  String deviceToken;
  String error;
};

inline bool pair(const String& baseUrl, const char* digits6, PairReply& out, int& httpCode) {
  String resp;
  const String body = String("{\"action\":\"pair\",\"code\":\"") + digits6 + "\"}";
  if (!post(baseUrl, body, resp, httpCode, "pair")) {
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
  if (!post(baseUrl, body, resp, httpCode, "reconnect")) return false;
  return extractJsonString(resp, "token", newSessionToken) && newSessionToken.length() >= 20;
}

inline bool openBug(
  const String& baseUrl,
  const String& sessionToken,
  int missionNum,
  int& httpCode,
  bool force = false
) {
  const MissionSpec& spec = missionSpec(missionNum);
  String body;
  body.reserve(1450);
  body += "{\"action\":\"open\",\"token\":\"";
  body += jsonEscape(sessionToken);
  if (force) body += "\",\"force\":true,\"bug\":{\"id\":\"";
  else body += "\",\"bug\":{\"id\":\"";
  body += spec.bugKey;
  body += "\",\"mission\":\"";
  body += spec.id;
  body += "\",\"title\":\"";
  body += jsonEscape(spec.title);
  body += "\",\"concept\":\"";
  body += jsonEscape(spec.concept);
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
  return post(baseUrl, body, resp, httpCode, "open");
}

struct StateReply {
  bool hasDraft = false;
  String draftId;
  String draftSource;
  bool hasResult = false;
  bool resultPassed = false;
  bool resetRequested = false;
};

inline bool pollState(const String& baseUrl, const String& sessionToken, StateReply& out, int& httpCode) {
  out = StateReply{};
  String resp;
  // compact:true tells updated Studio servers to omit the echoed `bug` blob
  // (~1 KB smaller TLS payload); older servers safely ignore extra fields.
  const String body = String("{\"action\":\"state\",\"token\":\"") + jsonEscape(sessionToken) + "\",\"compact\":true}";
  if (!post(baseUrl, body, resp, httpCode, "state")) return false;

  String draftObj;
  if (extractJsonObject(resp, "draft", draftObj)) {
    String id, src;
    if (extractJsonString(draftObj, "id", id) && extractJsonString(draftObj, "source", src)) {
      out.hasDraft = true;
      out.draftId = id;
      out.draftSource = src;
      debugLog(String("[Studio] Draft received id=") + id + " srcLen=" + String(src.length()));
    } else {
      debugLog(String("[Studio] Draft object parse failed len=") + String(draftObj.length()));
    }
  }

  String resultObj;
  if (extractJsonObject(resp, "result", resultObj)) {
    bool passed = false;
    if (extractJsonBool(resultObj, "passed", passed)) {
      out.hasResult = true;
      out.resultPassed = passed;
    }
  }

  String eventsArr;
  if (extractJsonArray(resp, "learningEvents", eventsArr)) {
    if (eventsArr.indexOf("\"resetProgress\"") >= 0) {
      out.resetRequested = true;
    }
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
  const bool ok = post(baseUrl, body, resp, httpCode, "result");
  debugLog(String("[Studio] Report ") + spec.id + " passed=" + (res.passed ? "true" : "false") + " -> HTTP " + String(httpCode));
  return ok;
}

inline bool sendResetProgress(const String& baseUrl, const String& sessionToken, int& httpCode) {
  String resp;
  const String body = String("{\"action\":\"resetProgress\",\"token\":\"") + jsonEscape(sessionToken) + "\"}";
  return post(baseUrl, body, resp, httpCode, "reset");
}

}  // namespace Studio
