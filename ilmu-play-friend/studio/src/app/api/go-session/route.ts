import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const runtime = "nodejs";

// ---------------------------------------------------------------------------
// ILMUplay device relay.
//
// Studio (the student's laptop) hosts this endpoint; ILMUplay Go (the console)
// talks to it over HTTP polling. Pairing is a six-digit code shown in Studio,
// entered on Go. After pairing, Go keeps a trusted device credential and
// reconnects automatically — the six-digit code is only for first-time
// association, never for day-to-day reconnection.
// ---------------------------------------------------------------------------

type Bug = {
  id: string;
  mission: string;
  title: string;
  concept: string;
  objective: string;
  observed: string;
  expected: string;
  starter: string;
};
type Result = { draftId: string; passed: boolean; passedTests: number; totalTests: number; feedback: string };
type LearningEvent = { type: string; mission: string; correct?: boolean; detail?: string };

/** A trusted console known to this Studio. Survives Studio restarts on disk. */
type Device = {
  deviceId: string;
  token: string;
  name: string;
  createdAt: number;
  lastSeenAt: number;
  revokedAt: number | null;
};

type Session = {
  code: string;
  digits: string;
  studio: string;
  phone: string | null;
  /** The phone token replaced by the latest reconnect, valid briefly. */
  phonePrior: string | null;
  phonePriorExpires: number;
  deviceId: string | null;
  deviceName: string;
  codeExpires: number;
  expires: number;
  phoneLastSeen: number | null;
  bug: Bug | null;
  draft: { id: string; source: string } | null;
  result: Result | null;
  /** Learning analytics events reported by Studio, drained by Go's polls. */
  learningEvents: LearningEvent[];
};

const registry = globalThis as typeof globalThis & {
  ilmuGoSessions?: Map<string, Session>;
  ilmuGoDevices?: Map<string, Device>;
  ilmuGoRate?: Map<string, number[]>;
  ilmuGoLoaded?: boolean;
};
const sessions = (registry.ilmuGoSessions ??= new Map());
const devices = (registry.ilmuGoDevices ??= new Map());
const attempts = (registry.ilmuGoRate ??= new Map());

/** Sessions live in memory; trusted devices persist so laptops restart freely. */
const DATA_DIR = join(process.cwd(), ".data");
const DEVICE_STORE = join(DATA_DIR, "paired-devices.json");
const DEVICE_STORE_MAX = 8;

const DIGITS = 6;
/** First-time pairing codes are short-lived; reconnecting never needs one. */
const CODE_LIFETIME = 2 * 60_000;
const SESSION_LIFETIME = 2 * 60 * 60_000;
/** A phone counts as connected only while it keeps polling the session. */
const PHONE_SEEN_TOLERANCE = 20_000;
/** Redeem attempts per IP inside the sliding window. */
const ATTEMPT_WINDOW = 10 * 60_000;
const ATTEMPT_LIMIT = 10;
const MAX_DEVICES = 24;

const headers = {
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers });
}

function reply(data: object, status = 200) {
  return Response.json(data, { status, headers });
}

function fail(error: string, status: number) {
  return reply({ error }, status);
}

function pickResult(input: Record<string, unknown>) {
  return {
    passed: Boolean(input.passed),
    passedTests: Number(input.passedTests),
    totalTests: Number(input.totalTests),
    feedback: String(input.feedback),
  };
}

function issueToken() {
  return randomBytes(32).toString("base64url");
}

// -- device persistence -------------------------------------------------------

/** Loaded once per server process; the file is only the cold-start source. */
function loadDevices(): void {
  if (registry.ilmuGoLoaded) return;
  registry.ilmuGoLoaded = true;
  try {
    const raw: unknown = JSON.parse(readFileSync(DEVICE_STORE, "utf8"));
    const list = Array.isArray(raw) ? raw : [];
    for (const entry of list) {
      const d = entry as Partial<Device>;
      if (typeof d.deviceId === "string" && typeof d.token === "string" && typeof d.name === "string") {
        devices.set(d.deviceId, {
          deviceId: d.deviceId,
          token: d.token,
          name: d.name,
          createdAt: Number(d.createdAt) || Date.now(),
          lastSeenAt: Number(d.lastSeenAt) || Date.now(),
          revokedAt: typeof d.revokedAt === "number" ? d.revokedAt : null,
        });
      }
    }
  } catch { /* First run, or a missing store, just means nothing is paired yet. */ }
}

function saveDevices(): void {
  try {
    mkdirSync(DATA_DIR, { recursive: true });
    const list = [...devices.values()].slice(-DEVICE_STORE_MAX);
    writeFileSync(DEVICE_STORE, JSON.stringify(list), { encoding: "utf8", mode: 0o600 });
  } catch { /* A read-only studio install can still pair for the current run. */ }
}

// -- rate limiting -------------------------------------------------------------

function rateLimited(ip: string, now: number): boolean {
  const recent = (attempts.get(ip) ?? []).filter((t: number) => now - t < ATTEMPT_WINDOW);
  recent.push(now);
  attempts.set(ip, recent);
  return recent.length > ATTEMPT_LIMIT;
}

// -- token lookup ----------------------------------------------------------------

function sessionForToken(token: string, now = Date.now()): { session: Session; isStudio: boolean } | undefined {
  for (const session of sessions.values()) {
    if (session.studio === token) return { session, isStudio: true };
    if (session.phone === token) return { session, isStudio: false };
    // The just-rotated prior phone token stays valid for a grace window so
    // in-flight Go requests survive a reconnect.
    if (session.phonePrior === token && now < session.phonePriorExpires) {
      return { session, isStudio: false };
    }
  }
  return undefined;
}

function parseBug(value: unknown): Bug | null {
  if (!value || typeof value !== "object") return null;
  const bug = value as Record<string, unknown>;
  const limits = { id: 64, mission: 2, title: 120, concept: 120, objective: 500, observed: 500, expected: 500, starter: 8000 };
  for (const [key, max] of Object.entries(limits)) {
    const field = bug[key];
    if (typeof field !== "string" || !field.trim() || field.length > max) return null;
  }
  if (!/^m[1-5]$/.test(String(bug.mission))) return null;
  return Object.fromEntries(Object.keys(limits).map((key) => [key, bug[key]])) as Bug;
}

function parseLearningEvent(value: unknown): LearningEvent | null {
  if (!value || typeof value !== "object") return null;
  const event = value as Record<string, unknown>;
  const types = ["conceptCheck", "prediction", "hintUsed", "debugAttempt"];
  if (!types.includes(String(event.type))) return null;
  if (!/^m[1-5]$/.test(String(event.mission))) return null;
  return {
    type: String(event.type),
    mission: String(event.mission),
    ...(typeof event.correct === "boolean" && { correct: event.correct }),
    ...(typeof event.detail === "string" && event.detail.length <= 500 && { detail: event.detail.slice(0, 500) }),
  };
}

function validResult(value: unknown): value is {
  passed: boolean;
  passedTests: number;
  totalTests: number;
  feedback: string;
} {
  const result = value as Record<string, unknown>;
  return typeof result.passed === "boolean" &&
    typeof result.passedTests === "number" && typeof result.totalTests === "number" &&
    Number.isSafeInteger(result.passedTests) && Number.isSafeInteger(result.totalTests) &&
    result.passedTests >= 0 && result.totalTests >= result.passedTests && result.totalTests <= 100 &&
    (result.passed ? result.totalTests > 0 && result.totalTests === result.passedTests : true) &&
    typeof result.feedback === "string" && result.feedback.length <= 2000;
}

function validDigits(value: unknown): value is string {
  return typeof value === "string" && /^\d{6}$/.test(value);
}

function publicDevice(device: Device) {
  return {
    deviceId: device.deviceId,
    name: device.name,
    lastConnectedAt: device.lastSeenAt,
    revoked: device.revokedAt !== null,
  };
}

export async function POST(request: Request) {
  let input: Record<string, unknown>;
  try {
    const body = await request.text();
    if (body.length > 20_000) return fail("This request is too large.", 413);
    const parsed: unknown = JSON.parse(body);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    input = parsed as typeof input;
  } catch {
    return fail("This request could not be read.", 400);
  }

  const now = Date.now();
  // Keep expired, unpaired codes for a short grace period so Go can tell the
  // student "this code expired" instead of just "wrong code".
  for (const [key, session] of sessions) {
    if (session.expires <= now || (!session.phone && session.codeExpires <= now - 60_000)) sessions.delete(key);
  }

  const action = typeof input.action === "string" ? input.action : "";
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip") || "local";

  // -- create: Studio shows a six-digit code ------------------------------------
  if (action === "create") {
    // A returning console may already hold a live device session (it
    // reconnects the moment the app opens). Reuse it so Studio and Go meet
    // in the SAME session instead of talking past each other — otherwise
    // Studio waits on an empty session and the console never receives fixes.
    loadDevices();
    const activeDevice = [...devices.values()].find(
      (d) => d.revokedAt === null && [...sessions.values()].some(
        (entry) => entry.deviceId === d.deviceId && entry.expires > now,
      ),
    );
    if (activeDevice) {
      const existing = [...sessions.values()].find((entry) => entry.deviceId === activeDevice.deviceId);
      if (existing) {
        existing.expires = now + SESSION_LIFETIME;
        const device = devices.get(existing.deviceId ?? "");
        return reply({
          token: existing.studio,
          code: existing.code,
          expiresIn: Math.max(0, existing.codeExpires - now),
          resumed: true,
          ...(device ? { device: publicDevice(device) } : {}),
        });
      }
    }
    if (sessions.size >= 300) return fail("Studio is busy. Try again shortly.", 503);
    let digits: string;
    do {
      digits = Array.from({ length: DIGITS }, () => String(randomInt(10))).join("");
    } while (sessions.has(digits));
    const studio = issueToken();
    const session: Session = {
      code: digits, digits, studio, phone: null, phonePrior: null, phonePriorExpires: 0,
      deviceId: null, deviceName: "",
      codeExpires: now + CODE_LIFETIME, expires: now + SESSION_LIFETIME,
      phoneLastSeen: null, bug: null, draft: null, result: null, learningEvents: [],
    };
    sessions.set(digits, session);
    return reply({ token: studio, code: digits, expiresIn: CODE_LIFETIME });
  }

  // -- pair: Go redeems a six-digit code ----------------------------------------
  if (action === "pair") {
    if (rateLimited(ip, now)) {
      return fail("Too many tries. Wait a few minutes, then ask for a new code in Studio.", 429);
    }
    if (!validDigits(input.code)) return fail("That code is incorrect. Try again.", 400);
    const digits = input.code;
    const session = sessions.get(digits);
    if (!session || session.phone) {
      return fail("That code is incorrect or already used. Get a new code from Studio.", 404);
    }
    if (session.codeExpires <= now) return fail("This code has expired. Get a new code from Studio.", 410);

    loadDevices();
    if ([...devices.values()].filter((d) => d.revokedAt === null).length >= MAX_DEVICES) {
      return fail("This Studio already has too many consoles paired. Unpair one first.", 507);
    }
    const deviceId = randomUUID();
    const device: Device = {
      deviceId, token: issueToken(), name: "", createdAt: now, lastSeenAt: now, revokedAt: null,
    };
    devices.set(deviceId, device);
    saveDevices();

    session.phone = issueToken();
    session.deviceId = deviceId;
    session.deviceName = device.name;
    session.phoneLastSeen = now;
    return reply({
      sessionToken: session.phone,
      deviceId,
      deviceToken: device.token,
      studioName: process.env.ILMU_STUDIO_NAME ?? "ILMUplay Studio",
      pairedAt: now,
    });
  }

  // -- reconnect: Go answers with its saved device credential -------------------
  if (action === "reconnect") {
    loadDevices();
    if (rateLimited(ip, now)) {
      return fail("Too many tries. Wait a few minutes and try again.", 429);
    }
    const deviceToken = typeof input.deviceToken === "string" ? input.deviceToken : "";
    if (!deviceToken || deviceToken.length !== 43) return fail("That code is incorrect. Try again.", 401);
    const device = [...devices.values()].find((d) => d.token === deviceToken);
    if (!device || device.revokedAt !== null) {
      return fail("This console needs to be paired again. Get a new code from Studio.", 403);
    }
    device.lastSeenAt = now;
    saveDevices();
    // A device token can resume an existing session it already belongs to,
    // or start a fresh one — reconnecting never needs a six-digit code.
    let session = [...sessions.values()].find((entry) => entry.deviceId === device.deviceId);
    if (!session) {
      if (sessions.size >= 300) return fail("Studio is busy. Try again shortly.", 503);
      let digits: string;
      do {
        digits = Array.from({ length: DIGITS }, () => String(randomInt(10))).join("");
      } while (sessions.has(digits));
      session = {
        code: digits, digits, studio: issueToken(), phone: null, phonePrior: null,
        phonePriorExpires: 0, deviceId: device.deviceId,
        deviceName: device.name, codeExpires: now, expires: now + SESSION_LIFETIME,
        phoneLastSeen: null, bug: null, draft: null, result: null, learningEvents: [],
      };
      sessions.set(device.deviceId, session);
    }
    // Keep the outgoing phone token valid briefly: an in-flight Go request
    // with the old token must not 401 just because reconnect rotated it.
    session.phonePrior = session.phone;
    session.phonePriorExpires = now + 15_000;
    session.phone = issueToken();
    session.phoneLastSeen = now;
    session.deviceName = device.name;
    return reply({ token: session.phone, deviceName: device.name });
  }

  // -- probe: Go scans the local network for a Studio ----------------------------
  if (action === "probe") {
    return reply({ studio: true, name: process.env.ILMU_STUDIO_NAME ?? "ILMUplay Studio" });
  }

  // -- authenticated actions ------------------------------------------------------
  const token = typeof input.token === "string" ? input.token : "";
  loadDevices();

  // Device-token path: Go reconnecting with its trusted credential.
  if (token.length === 43) {
    const deviceByToken = [...devices.values()].find((d) => d.token === token);
    if (deviceByToken && deviceByToken.revokedAt === null) {
      return handleDeviceAction(deviceByToken, input, now, ip);
    }
    if (deviceByToken) {
      return fail("This console needs to be paired again. Get a new code from Studio.", 403);
    }
  }

  const found = sessionForToken(token, now);
  if (!found) return fail("This session ended. Create a new connection code in Studio.", 401);
  const { session, isStudio } = found;
  const isStudioToken = isStudio;

  switch (input.action) {
    case "state": {
      if (!isStudioToken) session.phoneLastSeen = now;
      const phoneAlive = session.phone !== null &&
        session.phoneLastSeen !== null && now - session.phoneLastSeen <= PHONE_SEEN_TOLERANCE;
      // Learning events flow Studio -> Go: each phone poll drains the queue
      // so Go can mirror them into its learning analytics.
      const events = isStudioToken ? [] : session.learningEvents.splice(0, session.learningEvents.length);
      const device = session.deviceId ? devices.get(session.deviceId) : undefined;
      return reply({
        connected: phoneAlive,
        paired: Boolean(session.phone),
        bug: session.bug,
        result: session.result,
        pending: Boolean(session.draft),
        ...(isStudioToken && device ? { device: publicDevice(device) } : {}),
        ...(isStudioToken && !session.phone ? { codeExpiresIn: Math.max(0, session.codeExpires - now) } : {}),
        ...(!isStudioToken && { draft: session.draft }),
        ...(!isStudioToken && { learningEvents: events }),
      });
    }
    case "open": {
      const bug = parseBug(input.bug);
      if (isStudioToken || !bug) return fail("Go must send the mission brief.", 400);
      if (session.bug?.id !== bug.id) {
        session.bug = bug;
        session.draft = null;
        session.result = null;
      }
      return reply({ ok: true });
    }

    // -- learning events ---------------------------------------------------------

    case "learning": {
      // Studio reports a learning event (hint used, debug attempt) so Go
      // can keep its learning analytics aligned with what actually
      // happened in Studio.
      const event = parseLearningEvent(input.event);
      if (!event) return fail("This learning event could not be read.", 400);
      if (session.learningEvents.length >= 500) session.learningEvents.shift();
      session.learningEvents.push(event);
      return reply({ ok: true });
    }
    case "submit": {
      if (!isStudioToken || !session.bug || input.bugId !== session.bug.id || session.result?.passed) {
        return fail("This mission is no longer open on Go.", 409);
      }
      if (session.draft) return fail("Go is still checking your last edit.", 409);
      if (typeof input.source !== "string" || !input.source.trim() || input.source.length > 8000) {
        return fail("Enter some code using at most 8,000 characters.", 400);
      }
      session.draft = { id: randomUUID(), source: input.source };
      session.result = null;
      return reply({ ok: true });
    }
    case "result": {
      if (isStudioToken || !session.draft || session.draft.id !== input.draftId || session.bug?.id !== input.bugId) {
        return fail("This edit is no longer waiting for a result.", 409);
      }
      if (!validResult(input)) return fail("The game sent an invalid result.", 400);
      session.result = { draftId: session.draft.id, ...pickResult(input) };
      session.draft = null;
      return reply({ ok: true });
    }
    case "unpairDevice": {
      // Permanent revocation: the console's saved credential stops working
      // and a new six-digit code is required to pair again.
      if (!isStudioToken) return fail("Only Studio can unpair a console.", 403);
      const deviceId = typeof input.deviceId === "string" ? input.deviceId : "";
      const device = deviceId ? devices.get(deviceId) : undefined;
      if (!device) return fail("That console is not paired with this Studio.", 404);
      device.revokedAt = now;
      device.token = issueToken();
      saveDevices();
      sessions.delete(session.code);
      return reply({ ok: true });
    }
    case "disconnect":
      // Disconnect is temporary: the trusted pairing stays, the console can
      // reconnect with its saved credential. Unpair is the permanent action.
      sessions.delete(session.code);
      sessions.delete(session.deviceId ?? "");
      return reply({ ok: true });
    default:
      return fail("Unknown pairing action.", 400);
  }
}

function handleDeviceAction(device: Device, input: Record<string, unknown>, now: number, _ip: string): Response {
  // Unpair is a Studio-side decision only; a console credential can never
  // revoke itself or another device.
  if (input.action === "unpairDevice") return fail("Only Studio can unpair a console.", 403);
  if (input.action === "state") {
    device.lastSeenAt = now;
    return reply({
      connected: true,
      paired: true,
      bug: null,
      result: null,
      pending: false,
      draft: null,
      learningEvents: [],
      device: publicDevice(device),
    });
  }
  return fail("This session ended. Create a new connection code in Studio.", 401);
}
