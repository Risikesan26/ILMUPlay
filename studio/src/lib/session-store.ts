import { randomBytes, randomInt } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// Shared pairing-session storage.
//
// The /api/go-session route keeps its per-request logic but delegates ALL
// state to a store behind this interface. Two implementations:
//
//   MemorySessionStore — the original behaviour (globalThis maps + a JSON
//   device file). Default; used for local development and any deployment
//   where the Studio process is long-lived.
//
//   SupabaseSessionStore — backed by Postgres tables so pairing state is
//   shared across serverless instances. Enabled by setting SUPABASE_URL +
//   SUPABASE_SERVICE_KEY (server-side only; the service key never reaches
//   the frontend). This is what makes Vercel-deployed Studio and the
//   locally-running game validate codes against the SAME source.
//
// Both stores are async so the route treats them identically.
// ---------------------------------------------------------------------------

export type Bug = {
  id: string;
  mission: string;
  title: string;
  concept: string;
  objective: string;
  observed: string;
  expected: string;
  starter: string;
};
export type Result = { draftId: string; passed: boolean; passedTests: number; totalTests: number; feedback: string };
export type LearningEvent = { type: string; mission: string; correct?: boolean; detail?: string };

export type Device = {
  deviceId: string;
  token: string;
  name: string;
  createdAt: number;
  lastSeenAt: number;
  revokedAt: number | null;
};

export type Session = {
  code: string;
  digits: string;
  studio: string;
  phone: string | null;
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
  learningEvents: LearningEvent[];
};

export const DIGITS = 6;
export const CODE_LIFETIME = 2 * 60_000;
export const SESSION_LIFETIME = 2 * 60 * 60_000;
export const PHONE_SEEN_TOLERANCE = 20_000;
export const ATTEMPT_WINDOW = 10 * 60_000;
export const ATTEMPT_LIMIT = 10;
export const MAX_DEVICES = 24;
export const MAX_SESSIONS = 300;

export function issueToken() {
  return randomBytes(32).toString("base64url"); // 43 chars
}

export function newDigits(): string {
  return Array.from({ length: DIGITS }, () => String(randomInt(10))).join("");
}

export function newSession(now: number, over: Partial<Session> = {}): Session {
  return {
    code: "", digits: "", studio: issueToken(), phone: null, phonePrior: null,
    phonePriorExpires: 0, deviceId: null, deviceName: "",
    codeExpires: now + CODE_LIFETIME, expires: now + SESSION_LIFETIME,
    phoneLastSeen: null, bug: null, draft: null, result: null, learningEvents: [],
    ...over,
  };
}

export function publicDevice(device: Device) {
  return {
    deviceId: device.deviceId,
    name: device.name,
    lastConnectedAt: device.lastSeenAt,
    revoked: device.revokedAt !== null,
  };
}

export type SessionPatch = Partial<
  Pick<Session, "expires" | "phoneLastSeen" | "bug" | "draft" | "result" | "learningEvents">
>;

export interface SessionStore {
  /** Removes expired sessions (call at the start of each request). */
  sweep(now: number): Promise<void>;
  countSessions(): Promise<number>;
  hasCode(digits: string): Promise<boolean>;
  putSession(session: Session): Promise<void>;
  /** Update only the specified columns so concurrent polls never clobber draft/result. */
  patchSession(code: string, patch: SessionPatch): Promise<void>;
  findByCode(digits: string): Promise<Session | undefined>;
  findById(deviceId: string): Promise<Session | undefined>;
  findActiveDeviceSession(now: number): Promise<Session | undefined>;
  findDeviceByToken(token: string): Promise<Device | undefined>;
  findDeviceById(deviceId: string): Promise<Device | undefined>;
  putDevice(device: Device): Promise<void>;
  countActiveDevices(): Promise<number>;
  deleteSession(session: Session): Promise<void>;
  findSessionByToken(token: string, now: number): Promise<{ session: Session; isStudio: boolean } | undefined>;
}

// ---------------------------------------------------------------------------
// Memory store (default) — the original implementation, unchanged semantics.
// ---------------------------------------------------------------------------

const registry = globalThis as typeof globalThis & {
  ilmuGoSessions?: Map<string, Session>;
  ilmuGoDevices?: Map<string, Device>;
  ilmuGoLoaded?: boolean;
};

const DATA_DIR = join(process.cwd(), ".data");
const DEVICE_STORE = join(DATA_DIR, "paired-devices.json");
const DEVICE_STORE_MAX = 8;

function loadDevices(): void {
  if (registry.ilmuGoLoaded) return;
  registry.ilmuGoLoaded = true;
  try {
    const raw: unknown = JSON.parse(readFileSync(DEVICE_STORE, "utf8"));
    const list = Array.isArray(raw) ? raw : [];
    for (const entry of list) {
      const d = entry as Partial<Device>;
      if (typeof d.deviceId === "string" && typeof d.token === "string" && typeof d.name === "string") {
        (registry.ilmuGoDevices ??= new Map()).set(d.deviceId, {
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
    const list = [...(registry.ilmuGoDevices?.values() ?? [])].slice(-DEVICE_STORE_MAX);
    writeFileSync(DEVICE_STORE, JSON.stringify(list), { encoding: "utf8", mode: 0o600 });
  } catch { /* A read-only studio install can still pair for the current run. */ }
}

export class MemorySessionStore implements SessionStore {
  private sessions(): Map<string, Session> {
    return (registry.ilmuGoSessions ??= new Map());
  }
  private devices(): Map<string, Device> {
    loadDevices();
    return (registry.ilmuGoDevices ??= new Map());
  }

  async sweep(now: number): Promise<void> {
    for (const [key, session] of this.sessions()) {
      if (session.expires <= now || (!session.phone && session.codeExpires <= now - 60_000)) {
        this.sessions().delete(key);
      }
    }
  }

  async countSessions(): Promise<number> {
    return this.sessions().size;
  }

  async hasCode(digits: string): Promise<boolean> {
    return this.sessions().has(digits);
  }

  async putSession(session: Session): Promise<void> {
    this.sessions().set(session.code, session);
    if (session.deviceId) this.sessions().set(session.deviceId, session);
  }

  async patchSession(code: string, patch: SessionPatch): Promise<void> {
    const existing = this.sessions().get(code);
    if (!existing) return;
    Object.assign(existing, patch);
  }

  async findByCode(digits: string): Promise<Session | undefined> {
    return this.sessions().get(digits);
  }

  async findById(deviceId: string): Promise<Session | undefined> {
    return this.sessions().get(deviceId);
  }

  async findActiveDeviceSession(now: number): Promise<Session | undefined> {
    const activeIds = new Set(
      [...this.devices().values()]
        .filter((d) => d.revokedAt === null)
        .map((d) => d.deviceId),
    );
    const candidates = [...new Set(this.sessions().values())]
      .filter((entry) => entry.deviceId !== null && activeIds.has(entry.deviceId) && entry.expires > now)
      .sort((a, b) => (b.phoneLastSeen ?? 0) - (a.phoneLastSeen ?? 0));
    return candidates[0];
  }

  async findDeviceByToken(token: string): Promise<Device | undefined> {
    return [...this.devices().values()].find((d) => d.token === token);
  }

  async findDeviceById(deviceId: string): Promise<Device | undefined> {
    return this.devices().get(deviceId);
  }

  async putDevice(device: Device): Promise<void> {
    this.devices().set(device.deviceId, device);
    saveDevices();
  }

  async countActiveDevices(): Promise<number> {
    return [...this.devices().values()].filter((d) => d.revokedAt === null).length;
  }

  async deleteSession(session: Session): Promise<void> {
    this.sessions().delete(session.code);
    this.sessions().delete(session.deviceId ?? "");
  }

  async findSessionByToken(token: string, now: number): Promise<{ session: Session; isStudio: boolean } | undefined> {
    for (const session of this.sessions().values()) {
      if (session.studio === token) return { session, isStudio: true };
      if (session.phone === token) return { session, isStudio: false };
      if (session.phonePrior === token && now < session.phonePriorExpires) {
        return { session, isStudio: false };
      }
    }
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// Supabase store — shared persistent pairing state for serverless deploys.
// Uses the Postgres REST API directly (no client dependency): the service key
// authorizes server-side row access, so pairing works across instances.
// ---------------------------------------------------------------------------

interface PostgrestFilter {
  column: string;
  op: string;
  value: unknown;
}

export class SupabaseSessionStore implements SessionStore {
  private base: string;
  private key: string;

  constructor(url: string, serviceKey: string) {
    this.base = `${url.replace(/\/$/, "")}/rest/v1`;
    this.key = serviceKey;
  }

  private async request(
    table: string,
    method: "GET" | "POST" | "PATCH" | "DELETE",
    options: { filters?: PostgrestFilter[]; body?: unknown; prefer?: string; select?: string } = {},
  ): Promise<unknown[]> {
    const params = new URLSearchParams();
    if (options.select) params.set("select", options.select);
    for (const f of options.filters ?? []) {
      params.set(f.column, `${f.op}.${f.value === null ? "null" : String(f.value)}`);
    }
    const url = `${this.base}/${table}${params.size ? `?${params}` : ""}`;
    const response = await fetch(url, {
      method,
      headers: {
        apikey: this.key,
        Authorization: `Bearer ${this.key}`,
        "Content-Type": "application/json",
        ...(options.prefer ? { Prefer: options.prefer } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      throw new Error(`supabase ${table} ${method} failed: ${response.status}`);
    }
    const text = await response.text();
    return text ? (JSON.parse(text) as unknown[]) : [];
  }

  // sessions are stored one row per session; code and device_id both index it

  private rowToSession(row: Record<string, unknown>): Session {
    return {
      code: String(row.code),
      digits: String(row.code),
      studio: String(row.studio_token),
      phone: row.phone_token === null ? null : String(row.phone_token),
      phonePrior: row.phone_prior === null ? null : String(row.phone_prior),
      phonePriorExpires: Number(row.phone_prior_expires) || 0,
      deviceId: row.device_id === null ? null : String(row.device_id),
      deviceName: String(row.device_name ?? ""),
      codeExpires: Number(row.code_expires) || 0,
      expires: Number(row.expires) || 0,
      phoneLastSeen: row.phone_last_seen === null ? null : Number(row.phone_last_seen),
      bug: (row.bug as Bug | null) ?? null,
      draft: (row.draft as Session["draft"]) ?? null,
      result: (row.result as Result | null) ?? null,
      learningEvents: Array.isArray(row.learning_events) ? (row.learning_events as LearningEvent[]) : [],
    };
  }

  private sessionRow(session: Session) {
    return {
      code: session.code,
      studio_token: session.studio,
      phone_token: session.phone,
      phone_prior: session.phonePrior,
      phone_prior_expires: session.phonePriorExpires,
      device_id: session.deviceId,
      device_name: session.deviceName,
      code_expires: session.codeExpires,
      expires: session.expires,
      phone_last_seen: session.phoneLastSeen,
      bug: session.bug,
      draft: session.draft,
      result: session.result,
      learning_events: session.learningEvents,
    };
  }

  private sessionFilters(code: string): PostgrestFilter[] {
    return [{ column: "code", op: "eq", value: code }];
  }

  async sweep(now: number): Promise<void> {
    // delete expired sessions; keep unpaired ones for the 60s expired-code grace
    await this.request("pairing_sessions", "DELETE", {
      filters: [{ column: "expires", op: "lt", value: now }],
    }).catch(() => undefined);
    await this.request("pairing_sessions", "DELETE", {
      filters: [
        { column: "phone_token", op: "is", value: null },
        { column: "code_expires", op: "lt", value: now - 60_000 },
      ],
    }).catch(() => undefined);
  }

  async countSessions(): Promise<number> {
    const rows = await this.request("pairing_sessions", "GET", { select: "code" });
    return rows.length;
  }

  async hasCode(digits: string): Promise<boolean> {
    const rows = await this.request("pairing_sessions", "GET", {
      select: "code",
      filters: this.sessionFilters(digits),
    });
    return rows.length > 0;
  }

  async putSession(session: Session): Promise<void> {
    await this.request("pairing_sessions", "POST", {
      body: this.sessionRow(session),
      prefer: "resolution=merge-duplicates",
    });
  }

  async patchSession(code: string, patch: SessionPatch): Promise<void> {
    const body: Record<string, unknown> = {};
    if ("expires" in patch) body.expires = patch.expires;
    if ("phoneLastSeen" in patch) body.phone_last_seen = patch.phoneLastSeen;
    if ("bug" in patch) body.bug = patch.bug;
    if ("draft" in patch) body.draft = patch.draft;
    if ("result" in patch) body.result = patch.result;
    if ("learningEvents" in patch) body.learning_events = patch.learningEvents;
    if (Object.keys(body).length === 0) return;
    await this.request("pairing_sessions", "PATCH", {
      filters: this.sessionFilters(code),
      body,
    });
  }

  async findByCode(digits: string): Promise<Session | undefined> {
    const rows = await this.request("pairing_sessions", "GET", {
      select: "*",
      filters: this.sessionFilters(digits),
    });
    return rows[0] ? this.rowToSession(rows[0] as Record<string, unknown>) : undefined;
  }

  async findById(deviceId: string): Promise<Session | undefined> {
    const rows = await this.request("pairing_sessions", "GET", {
      select: "*",
      filters: [{ column: "device_id", op: "eq", value: deviceId }],
    });
    return rows[0] ? this.rowToSession(rows[0] as Record<string, unknown>) : undefined;
  }

  async findActiveDeviceSession(now: number): Promise<Session | undefined> {
    // one query: live sessions bound to a non-revoked device (prefer most recently seen console)
    const rows = await this.request("pairing_sessions", "GET", {
      select: "*",
      filters: [
        { column: "expires", op: "gt", value: now },
        { column: "device_id", op: "not.is", value: null },
      ],
    });
    const sorted = rows
      .map((row) => this.rowToSession(row as Record<string, unknown>))
      .sort((a, b) => (b.phoneLastSeen ?? 0) - (a.phoneLastSeen ?? 0));
    for (const candidate of sorted) {
      const deviceRows = await this.request("paired_devices", "GET", {
        select: "*",
        filters: [{ column: "device_id", op: "eq", value: candidate.deviceId }],
      });
      const device = deviceRows[0] as Record<string, unknown> | undefined;
      if (device && device.revoked_at === null) return candidate;
    }
    return undefined;
  }

  async findDeviceByToken(token: string): Promise<Device | undefined> {
    return this.deviceFromRows(await this.request("paired_devices", "GET", {
      select: "*",
      filters: [{ column: "token", op: "eq", value: token }],
    }));
  }

  async findDeviceById(deviceId: string): Promise<Device | undefined> {
    return this.deviceFromRows(await this.request("paired_devices", "GET", {
      select: "*",
      filters: [{ column: "device_id", op: "eq", value: deviceId }],
    }));
  }

  private deviceFromRows(rows: unknown[]): Device | undefined {
    const row = rows[0] as Record<string, unknown> | undefined;
    if (!row) return undefined;
    return {
      deviceId: String(row.device_id),
      token: String(row.token),
      name: String(row.name ?? ""),
      createdAt: Number(row.created_at) || 0,
      lastSeenAt: Number(row.last_seen_at) || 0,
      revokedAt: row.revoked_at === null ? null : Number(row.revoked_at),
    };
  }

  async putDevice(device: Device): Promise<void> {
    await this.request("paired_devices", "POST", {
      body: {
        device_id: device.deviceId,
        token: device.token,
        name: device.name,
        created_at: device.createdAt,
        last_seen_at: device.lastSeenAt,
        revoked_at: device.revokedAt,
      },
      prefer: "resolution=merge-duplicates",
    });
  }

  async countActiveDevices(): Promise<number> {
    const rows = await this.request("paired_devices", "GET", {
      select: "device_id",
      filters: [{ column: "revoked_at", op: "is", value: null }],
    });
    return rows.length;
  }

  async deleteSession(session: Session): Promise<void> {
    await this.request("pairing_sessions", "DELETE", { filters: this.sessionFilters(session.code) });
    if (session.deviceId) {
      await this.request("pairing_sessions", "DELETE", {
        filters: [{ column: "device_id", op: "eq", value: session.deviceId }],
      });
    }
  }

  async findSessionByToken(token: string, now: number): Promise<{ session: Session; isStudio: boolean } | undefined> {
    for (const column of ["studio_token", "phone_token"]) {
      const rows = await this.request("pairing_sessions", "GET", {
        select: "*",
        filters: [{ column, op: "eq", value: token }],
      });
      const session = rows[0] ? this.rowToSession(rows[0] as Record<string, unknown>) : undefined;
      if (session && session.expires > now) {
        return { session, isStudio: column === "studio_token" };
      }
    }
    // grace window for the just-rotated phone token
    const prior = await this.request("pairing_sessions", "GET", {
      select: "*",
      filters: [{ column: "phone_prior", op: "eq", value: token }],
    });
    const session = prior[0] ? this.rowToSession(prior[0] as Record<string, unknown>) : undefined;
    if (session && now < session.phonePriorExpires && session.expires > now) {
      return { session, isStudio: false };
    }
    return undefined;
  }
}

// -- store selection -----------------------------------------------------------

let cached: SessionStore | null = null;

export function getSessionStore(): SessionStore {
  if (cached) return cached;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (url && key) {
    cached = new SupabaseSessionStore(url, key);
  } else {
    cached = new MemorySessionStore();
  }
  return cached;
}

/** Test hook: force a specific store. */
export function setSessionStore(store: SessionStore): void {
  cached = store;
}

/** In-memory per-instance rate limiter (guard, not correctness-critical). */
export function rateLimited(ip: string, now: number, attempts: Map<string, number[]>): boolean {
  const recent = (attempts.get(ip) ?? []).filter((t: number) => now - t < ATTEMPT_WINDOW);
  recent.push(now);
  attempts.set(ip, recent);
  return recent.length > ATTEMPT_LIMIT;
}
