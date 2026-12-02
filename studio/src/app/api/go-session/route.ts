import { randomBytes, randomInt, randomUUID } from "node:crypto";

export const runtime = "nodejs";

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
type Session = {
  studio: string;
  phone: string | null;
  code: string;
  codeExpires: number;
  expires: number;
  bug: Bug | null;
  draft: { id: string; source: string } | null;
  result: Result | null;
};

const registry = globalThis as typeof globalThis & { ilmuGoSessions?: Map<string, Session> };
const sessions = (registry.ilmuGoSessions ??= new Map());
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LIFETIME = 10 * 60_000;
const SESSION_LIFETIME = 2 * 60 * 60_000;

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

function issueToken() {
  return randomBytes(32).toString("base64url");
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
  for (const [key, session] of sessions) {
    if (session.expires <= now || (!session.phone && session.codeExpires <= now)) sessions.delete(key);
  }

  if (input.action === "create") {
    if (sessions.size >= 300) return fail("Studio is busy. Try again shortly.", 503);
    let code: string;
    do {
      code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
    } while (sessions.has(code));
    const studio = issueToken();
    sessions.set(code, { studio, phone: null, code, codeExpires: now + CODE_LIFETIME,
      expires: now + SESSION_LIFETIME, bug: null, draft: null, result: null });
    return reply({ token: studio, code });
  }

  if (input.action === "pair") {
    const code = typeof input.code === "string" ? input.code.trim().toUpperCase() : "";
    const session = sessions.get(code);
    if (!session || session.phone) return fail("That code is expired, incorrect, or already used. Create a new one in Studio.", 404);
    session.phone = issueToken();
    return reply({ token: session.phone });
  }

  const session = typeof input.token === "string" && input.token.length === 43
    ? [...sessions.values()].find((entry) => entry.studio === input.token || entry.phone === input.token)
    : undefined;
  if (!session) return fail("This session ended. Create a new connection code in Studio.", 401);
  const isStudio = session.studio === input.token;

  switch (input.action) {
    case "state":
      return reply({
        connected: Boolean(session.phone),
        bug: session.bug,
        result: session.result,
        pending: Boolean(session.draft),
        ...(!isStudio && { draft: session.draft }),
      });
    case "open": {
      const bug = parseBug(input.bug);
      if (isStudio || !bug) return fail("Go must send the mission brief.", 400);
      if (session.bug?.id !== bug.id) {
        session.bug = bug;
        session.draft = null;
        session.result = null;
      }
      return reply({ ok: true });
    }
    case "submit": {
      if (!isStudio || !session.bug || input.bugId !== session.bug.id || session.result?.passed) {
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
      if (isStudio || !session.draft || session.draft.id !== input.draftId || session.bug?.id !== input.bugId) {
        return fail("This edit is no longer waiting for a result.", 409);
      }
      const { passed, passedTests, totalTests, feedback } = input;
      if (typeof passed !== "boolean" || typeof passedTests !== "number" || typeof totalTests !== "number" ||
          !Number.isSafeInteger(passedTests) || !Number.isSafeInteger(totalTests) ||
          passedTests < 0 || totalTests < passedTests || totalTests > 100 ||
          (passed && (totalTests === 0 || totalTests !== passedTests)) ||
          typeof feedback !== "string" || feedback.length > 2000) {
        return fail("The game sent an invalid result.", 400);
      }
      session.result = { draftId: session.draft.id, passed, passedTests, totalTests, feedback };
      session.draft = null;
      return reply({ ok: true });
    }
    case "disconnect":
      sessions.delete(session.code);
      return reply({ ok: true });
    default:
      return fail("Unknown pairing action.", 400);
  }
}
