export const runtime = "nodejs";

import { randomUUID } from "node:crypto";

// ---------------------------------------------------------------------------
// ILMUplay device relay.
//
// Studio hosts this endpoint; ILMUplay Go (the console) talks to it over HTTP
// polling. Pairing is a six-digit code shown in Studio, entered on Go. After
// pairing, Go keeps a trusted device credential and reconnects
// automatically — the six-digit code is only for first-time association.
//
// Pairing state lives in a shared SessionStore (see src/lib/session-store.ts):
// in-memory for local development, Supabase Postgres when SUPABASE_URL +
// SUPABASE_SERVICE_KEY are configured. The database-backed store is what lets
// a serverless deployment (e.g. Vercel) validate codes against the same
// source that generated them, no matter which instance handles the request.
// ---------------------------------------------------------------------------

import {
  getSessionStore, rateLimited,
  issueToken, newDigits, newSession, publicDevice,
  MAX_DEVICES, MAX_SESSIONS, PHONE_SEEN_TOLERANCE, SESSION_LIFETIME,
  type Bug, type Device, type LearningEvent, type Result, type Session,
} from "@/lib/session-store";

type Headers = Record<string, string>;

const allowedOrigin = process.env.ALLOWED_ORIGIN ?? "*";

const headers: Headers = {
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers });
}

function reply(data: object, status = 200) {
  const body = JSON.stringify(data);
  return new Response(body, {
    status,
    headers: {
      ...headers,
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": String(Buffer.byteLength(body, "utf8")),
    },
  });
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
  const types = ["conceptCheck", "prediction", "hintUsed", "debugAttempt", "resetProgress", "resetFromGo"];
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

  const store = getSessionStore();
  const now = Date.now();
  try {
    await store.sweep(now);
  } catch { /* store unreachable — actions below will surface errors */ }

  const action = typeof input.action === "string" ? input.action : "";
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip") || "local";
  const attempts = (globalThis as typeof globalThis & { ilmuGoRate?: Map<string, number[]> }).ilmuGoRate ??= new Map();

  // -- create: Studio shows a six-digit code ------------------------------------
  if (action === "create") {
    // A returning console may already hold a live device session (it
    // reconnects the moment the app opens). Reuse it so Studio and Go meet
    // in the SAME session instead of talking past each other.
    try {
      const existing = await store.findActiveDeviceSession(now);
      if (existing) {
        existing.expires = now + SESSION_LIFETIME;
        await store.patchSession(existing.code, { expires: existing.expires });
        const device = existing.deviceId ? await store.findDeviceById(existing.deviceId) : undefined;
        return reply({
          token: existing.studio,
          code: existing.code,
          expiresIn: Math.max(0, existing.codeExpires - now),
          resumed: true,
          ...(device ? { device: publicDevice(device) } : {}),
        });
      }
    } catch {
      return fail("Pairing storage is unreachable. Please try again.", 503);
    }
    if (await store.countSessions() >= MAX_SESSIONS) {
      return fail("Studio is busy. Try again shortly.", 503);
    }
    let digits: string;
    do {
      digits = newDigits();
    } while (await store.hasCode(digits));
    const session = newSession(now, { code: digits, digits });
    await store.putSession(session);
    return reply({ token: session.studio, code: digits, expiresIn: session.codeExpires - now });
  }

  // -- pair: Go redeems a six-digit code ----------------------------------------
  if (action === "pair") {
    if (rateLimited(ip, now, attempts)) {
      return fail("Too many tries. Wait a few minutes, then ask for a new code in Studio.", 429);
    }
    if (!validDigits(input.code)) return fail("That code is incorrect. Try again.", 400);
    const digits = input.code;
    let session: Session | undefined;
    try {
      session = await store.findByCode(digits);
    } catch {
      return fail("Pairing storage is unreachable. Please try again in a moment.", 503);
    }
    if (!session || session.phone) {
      return fail("That code is incorrect or already used. Get a new code from Studio.", 404);
    }
    if (session.codeExpires <= now) return fail("This code has expired. Get a new code from Studio.", 410);

    if (await store.countActiveDevices() >= MAX_DEVICES) {
      return fail("This Studio already has too many consoles paired. Unpair one first.", 507);
    }
    const deviceId = randomUUID();
    const device: Device = {
      deviceId, token: issueToken(), name: "", createdAt: now, lastSeenAt: now, revokedAt: null,
    };
    await store.putDevice(device);

    session.phone = issueToken();
    session.deviceId = deviceId;
    session.deviceName = device.name;
    session.phoneLastSeen = now;
    await store.putSession(session);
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
    if (rateLimited(ip, now, attempts)) {
      return fail("Too many tries. Wait a few minutes and try again.", 429);
    }
    const deviceToken = typeof input.deviceToken === "string" ? input.deviceToken : "";
    if (!deviceToken || deviceToken.length !== 43) return fail("That code is incorrect. Try again.", 401);
    let device: Device | undefined;
    try {
      device = await store.findDeviceByToken(deviceToken);
    } catch {
      return fail("Pairing storage is unreachable. Please try again in a moment.", 503);
    }
    if (!device || device.revokedAt !== null) {
      return fail("This console needs to be paired again. Get a new code from Studio.", 403);
    }
    device.lastSeenAt = now;
    await store.putDevice(device);
    // A device token can resume an existing session it already belongs to,
    // or start a fresh one — reconnecting never needs a six-digit code.
    let session = await store.findById(device.deviceId);
    if (!session) {
      if (await store.countSessions() >= MAX_SESSIONS) {
        return fail("Studio is busy. Try again shortly.", 503);
      }
      let digits: string;
      do {
        digits = newDigits();
      } while (await store.hasCode(digits));
      session = newSession(now, {
        code: digits, digits, deviceId: device.deviceId, deviceName: device.name,
        codeExpires: now,
      });
      await store.putSession(session);
    }
    // Keep the outgoing phone token valid briefly: an in-flight Go request
    // with the old token must not 401 just because reconnect rotated it.
    session.phonePrior = session.phone;
    session.phonePriorExpires = now + 15_000;
    session.phone = issueToken();
    session.phoneLastSeen = now;
    session.deviceName = device.name;
    await store.putSession(session);
    return reply({ token: session.phone, deviceName: device.name });
  }

  // -- probe: Go scans the local network for a Studio ----------------------------
  if (action === "probe") {
    return reply({ studio: true, name: process.env.ILMU_STUDIO_NAME ?? "ILMUplay Studio" });
  }

  // -- authenticated actions ------------------------------------------------------
  const token = typeof input.token === "string" ? input.token : "";

  // Device-token path: Go reconnecting with its trusted credential.
  if (token.length === 43) {
    let deviceByToken: Device | undefined;
    try {
      deviceByToken = await store.findDeviceByToken(token);
    } catch {
      return fail("Pairing storage is unreachable. Please try again in a moment.", 503);
    }
    if (deviceByToken && deviceByToken.revokedAt === null) {
      return handleDeviceAction(store, deviceByToken, input, now);
    }
    if (deviceByToken) {
      return fail("This console needs to be paired again. Get a new code from Studio.", 403);
    }
  }

  let found: { session: Session; isStudio: boolean } | undefined;
  try {
    found = await store.findSessionByToken(token, now);
  } catch {
    return fail("Pairing storage is unreachable. Please try again in a moment.", 503);
  }
  if (!found) return fail("This session ended. Create a new connection code in Studio.", 401);
  const { session, isStudio: isStudioToken } = found;

  switch (input.action) {
    case "state": {
      if (!isStudioToken) session.phoneLastSeen = now;
      const phoneAlive = session.phone !== null &&
        session.phoneLastSeen !== null && now - session.phoneLastSeen <= PHONE_SEEN_TOLERANCE;
      // Learning events flow Studio -> Go; resetFromGo flows Go -> Studio.
      // Use surgical column patches so concurrent `state` polls never overwrite
      // an incoming `draft` or `result` written by `submit` / `result`!
      const events: LearningEvent[] = [];
      let resetSignal: string | undefined;
      if (isStudioToken) {
        const remaining: LearningEvent[] = [];
        for (const ev of session.learningEvents) {
          if (ev.type === "resetFromGo") resetSignal = ev.detail || String(now);
          else remaining.push(ev);
        }
        if (resetSignal) {
          session.learningEvents = remaining;
          await store.patchSession(session.code, { learningEvents: remaining });
        }
      } else {
        const remaining: LearningEvent[] = [];
        for (const ev of session.learningEvents) {
          if (ev.type === "resetFromGo") remaining.push(ev);
          else events.push(ev);
        }
        session.learningEvents = remaining;
        await store.patchSession(session.code, {
          phoneLastSeen: now,
          ...(events.length > 0 ? { learningEvents: remaining } : {}),
        });
      }
      const compact = !isStudioToken && input.compact === true;
      const device = isStudioToken && session.deviceId ? await store.findDeviceById(session.deviceId) : undefined;
      return reply({
        connected: phoneAlive,
        paired: Boolean(session.phone),
        ...(compact ? {} : { bug: session.bug }),
        result: session.result,
        pending: Boolean(session.draft),
        ...(isStudioToken && resetSignal ? { resetSignal } : {}),
        ...(isStudioToken && device ? { device: publicDevice(device) } : {}),
        ...(isStudioToken && !session.phone ? { codeExpiresIn: Math.max(0, session.codeExpires - now) } : {}),
        ...(!isStudioToken && { draft: session.draft }),
        ...(!isStudioToken && { learningEvents: events }),
      });
    }
    case "open": {
      const bug = parseBug(input.bug);
      if (isStudioToken || !bug) return fail("Go must send the mission brief.", 400);
      const shouldReset = session.bug?.id !== bug.id || session.result?.passed === true || input.force === true;
      if (shouldReset) {
        session.bug = bug;
        session.draft = null;
        session.result = null;
        await store.patchSession(session.code, { bug, draft: null, result: null });
      }
      return reply({ ok: true });
    }

    // -- learning events ---------------------------------------------------------

    case "learning": {
      const event = parseLearningEvent(input.event);
      if (!event) return fail("This learning event could not be read.", 400);
      if (session.learningEvents.length >= 500) session.learningEvents.shift();
      session.learningEvents.push(event);
      await store.patchSession(session.code, { learningEvents: session.learningEvents });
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
      await store.patchSession(session.code, { draft: session.draft, result: null });
      return reply({ ok: true });
    }
    case "result": {
      if (isStudioToken || !session.draft || session.draft.id !== input.draftId || session.bug?.id !== input.bugId) {
        return fail("This edit is no longer waiting for a result.", 409);
      }
      if (!validResult(input)) return fail("The game sent an invalid result.", 400);
      session.result = { draftId: session.draft.id, ...pickResult(input) } as Result;
      session.draft = null;
      await store.patchSession(session.code, { result: session.result, draft: null });
      return reply({ ok: true });
    }
    case "unpairDevice": {
      // Permanent revocation: the console's saved credential stops working
      // and a new six-digit code is required to pair again.
      if (!isStudioToken) return fail("Only Studio can unpair a console.", 403);
      const deviceId = typeof input.deviceId === "string" ? input.deviceId : "";
      const device = deviceId ? await store.findDeviceById(deviceId) : undefined;
      if (!device) return fail("That console is not paired with this Studio.", 404);
      device.revokedAt = now;
      device.token = issueToken();
      await store.putDevice(device);
      await store.deleteSession(session);
      return reply({ ok: true });
    }
    case "resetProgress": {
      session.bug = null;
      session.draft = null;
      session.result = null;
      session.learningEvents.push({
        type: isStudioToken ? "resetProgress" : "resetFromGo",
        mission: "m1",
        detail: String(now),
      });
      await store.patchSession(session.code, {
        bug: null,
        draft: null,
        result: null,
        learningEvents: session.learningEvents,
      });
      return reply({ ok: true });
    }
    case "disconnect":
      // Disconnect is temporary: the trusted pairing stays, the console can
      // reconnect with its saved credential. Unpair is the permanent action.
      await store.deleteSession(session);
      return reply({ ok: true });
    default:
      return fail("Unknown pairing action.", 400);
  }
}

async function handleDeviceAction(
  store: ReturnType<typeof getSessionStore>,
  device: Device,
  input: Record<string, unknown>,
  now: number,
): Promise<Response> {
  // Unpair is a Studio-side decision only; a console credential can never
  // revoke itself or another device.
  if (input.action === "unpairDevice") return fail("Only Studio can unpair a console.", 403);
  if (input.action === "state") {
    device.lastSeenAt = now;
    void store.putDevice(device).catch(() => undefined);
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
