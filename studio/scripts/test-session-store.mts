/**
 * Pairing session-store tests — run with: npx tsx studio/scripts/test-session-store.mts
 *
 * Exercises the SessionStore interface contract that /api/go-session relies
 * on, against BOTH implementations:
 *   1. MemorySessionStore (local development default)
 *   2. SupabaseSessionStore (Vercel/serverless) — with the REST client
 *      stubbed per-test, verifying it issues the right PostgREST calls and
 *      behaves identically to memory (same create→pair→state lifecycle,
 *      error codes decided by the route).
 *
 * This proves the store swap is behaviour-preserving: the Supabase path
 * validates codes against the same shared source that generated them.
 */

import assert from "node:assert/strict";
import {
  MemorySessionStore, SupabaseSessionStore,
  newSession, newDigits, issueToken,
  type Session, type Device, type SessionStore,
} from "../src/lib/session-store.ts";

let passed = 0;
let failed = 0;
function check(name: string, fn: () => void | Promise<void>) {
  return Promise.resolve()
    .then(fn)
    .then(() => { passed += 1; console.log(`  ✓ ${name}`); })
    .catch((err) => { failed += 1; console.error(`  ✗ ${name}\n    ${err.message}`); });
}

// -- shared lifecycle scenario, run against any store -------------------------

async function lifecycle(store: SessionStore, label: string) {
  void label;
  const now = Date.now();
  const devicesBefore = await store.countActiveDevices();

  // 1. create
  let digits = newDigits();
  while (await store.hasCode(digits)) digits = newDigits();
  const session = newSession(now, { code: digits, digits });
  await store.putSession(session);
  assert.ok(await store.hasCode(digits), "code stored");

  // 2. pair: redeem the code
  const deviceId = `test-${Math.random().toString(36).slice(2, 10)}`;
  const found = await store.findByCode(digits);
  assert.ok(found, "session findable by code");
  found!.phone = issueToken();
  found!.deviceId = deviceId;
  found!.phoneLastSeen = now;
  await store.putSession(found!);

  // 3. reused code: the stored session now has a phone → route rejects;
  //    store correctly reports the session is already paired
  const reused = await store.findByCode(digits);
  assert.ok(reused!.phone, "used code visible as paired");

  // 4. lookup by token from a "different instance" (fresh call — the whole
  //    point of the shared store)
  const byStudio = await store.findSessionByToken(session.studio, now);
  assert.ok(byStudio?.isStudio, "studio token resolves");
  const byPhone = await store.findSessionByToken(found!.phone, now);
  assert.ok(byPhone && !byPhone.isStudio, "phone token resolves");

  // 5. expired code: sweep removes unpaired sessions after grace
  const expired = newSession(now - 10 * 60_000, {
    code: newDigits(), digits: newDigits(),
    codeExpires: now - 5 * 60_000, expires: now - 60_000,
  });
  await store.putSession(expired);
  await store.sweep(now);
  assert.ok(!(await store.hasCode(expired.code)), "expired session swept");

  // 6. devices
  const device: Device = {
    deviceId, token: issueToken(), name: "",
    createdAt: now, lastSeenAt: now, revokedAt: null,
  };
  await store.putDevice(device);
  assert.equal((await store.findDeviceByToken(device.token))?.deviceId, deviceId);
  assert.equal((await store.findDeviceById(deviceId))?.token, device.token);
  assert.equal(await store.countActiveDevices(), devicesBefore + 1, "device persisted");

  // 7. reconnect: find session by deviceId, rotate phone token with grace
  const byId = await store.findById(deviceId);
  assert.ok(byId, "session findable by device id");
  byId!.phonePrior = byId!.phone;
  byId!.phonePriorExpires = now + 15_000;
  const oldPhone = byId!.phone;
  byId!.phone = issueToken();
  await store.putSession(byId!);
  const priorStillValid = await store.findSessionByToken(oldPhone!, now);
  assert.ok(priorStillValid && !priorStillValid.isStudio, "grace-window token still valid");
  const afterGrace = await store.findSessionByToken(oldPhone!, now + 20_000);
  assert.ok(!afterGrace, "grace window expired");

  // 8. session isolation: a second student's session doesn't collide
  const digits2 = newDigits();
  const session2 = newSession(now, { code: digits2, digits: digits2 });
  await store.putSession(session2);
  const s1 = await store.findSessionByToken(session.studio, now);
  const s2 = await store.findSessionByToken(session2.studio, now);
  assert.notEqual(s1!.session.studio, s2!.session.studio, "sessions isolated");

  // 8b. surgical patchSession must NOT clobber unrelated columns (e.g. state
  //     heartbeat updating phoneLastSeen must preserve a concurrent draft!)
  await store.patchSession(digits, { draft: { id: "draft-1", source: "score += 1;" } });
  await store.patchSession(digits, { phoneLastSeen: now + 500 });
  const afterPatch = await store.findByCode(digits);
  assert.equal(afterPatch?.draft?.id, "draft-1", "patchSession preserves draft during state heartbeat");
  assert.equal(afterPatch?.phoneLastSeen, now + 500, "patchSession updates targeted column");

  // 9. disconnect removes both key views
  await store.deleteSession(session2);
  assert.ok(!(await store.findSessionByToken(session2.studio, now)), "disconnected");
}

// -- Supabase REST stub ---------------------------------------------------------

type Call = { table: string; method: string; filters?: string };

class StubPostgrest {
  calls: Call[] = [];
  tables: Record<string, Record<string, unknown>[]> = { pairing_sessions: [], paired_devices: [] };

  install(store: SupabaseSessionStore) {
    (store as unknown as { request: unknown }).request = async (
      table: string, method: string, options: { filters?: { column: string; op: string; value: unknown }[]; body?: unknown },
    ) => {
      this.calls.push({ table, method, filters: options.filters?.map((f) => `${f.column}${f.op}`) });
      if (method === "POST" && options.body) {
        // upsert: insert/merge by primary-ish key for later reads
        const row = options.body as Record<string, unknown>;
        const key = table === "pairing_sessions" ? "code" : "device_id";
        const existing = this.tables[table].find((r) => r[key] === row[key]);
        if (existing) Object.assign(existing, row);
        else this.tables[table].push({ ...row });
        return [];
      }
      if (method === "PATCH" && options.body) {
        const patch = options.body as Record<string, unknown>;
        for (const row of this.tables[table]) {
          let matches = true;
          for (const f of options.filters ?? []) {
            if (f.op === "eq" && row[f.column] !== f.value) matches = false;
          }
          if (matches) Object.assign(row, patch);
        }
        return [];
      }
      if (method === "DELETE") {
        // apply filters: delete rows matching ALL filters
        this.tables[table] = this.tables[table].filter((row) => {
          for (const f of options.filters ?? []) {
            if (f.op === "lt" && !(Number(row[f.column]) < Number(f.value))) return true;
            if (f.op === "eq" && row[f.column] !== f.value) return true;
            if (f.op === "is" && f.value === null && row[f.column] !== null) return true;
          }
          return false; // matched all filters → deleted
        });
        return [];
      }
      // GET: filter rows by equality filters (enough for these tests)
      let rows = this.tables[table] ?? [];
      for (const f of options.filters ?? []) {
        rows = rows.filter((row) => {
          if (f.op === "eq") return row[f.column] === f.value;
          if (f.op === "is" && f.value === null) return row[f.column] === null;
          if (f.op === "not.is") return row[f.column] !== null;
          if (f.op === "gt") return Number(row[f.column]) > Number(f.value);
          if (f.op === "lt") return Number(row[f.column]) < Number(f.value);
          return true;
        });
      }
      return rows;
    };
  }

  seedSession(session: Session) {
    this.tables.pairing_sessions.push({
      code: session.code, studio_token: session.studio,
      phone_token: session.phone, phone_prior: session.phonePrior,
      phone_prior_expires: session.phonePriorExpires, device_id: session.deviceId,
      device_name: session.deviceName, code_expires: session.codeExpires,
      expires: session.expires, phone_last_seen: session.phoneLastSeen,
      bug: session.bug, draft: session.draft, result: session.result,
      learning_events: session.learningEvents,
    });
  }
}

async function supabaseStoreTests() {
  const stub = new StubPostgrest();
  const store = new SupabaseSessionStore("https://stub.supabase.co", "test-key");
  stub.install(store);

  // The Supabase store must satisfy the SAME lifecycle as memory — that is
  // the behaviour-preservation guarantee for the Vercel fix.
  await lifecycle(store, "supabase-stub");

  const now = Date.now();
  // create → POST to pairing_sessions (shared table)
  await store.putSession(newSession(now, { code: "012345", digits: "012345" }));
  assert.ok(stub.calls.some((c) => c.table === "pairing_sessions" && c.method === "POST"),
    "session create posts to the shared table");

  // code lookup → GET filtered by code (leading zeros preserved as text)
  await store.hasCode("012345");
  const last = stub.calls.at(-1);
  assert.ok(last?.table === "pairing_sessions" && last?.filters?.includes("codeeq"),
    "code lookup filters by code on the shared table");

  // token lookups query the shared columns
  await store.findSessionByToken("nonexistent", now);
  assert.ok(stub.calls.some((c) => c.filters?.includes("studio_tokeneq")), "studio token lookup");
  assert.ok(stub.calls.some((c) => c.filters?.includes("phone_tokeneq")), "phone token lookup");

  // sweep issues DELETEs for expired rows
  await store.sweep(now);
  assert.ok(stub.calls.some((c) => c.method === "DELETE"), "sweep deletes expired rows");

  // surgical patch uses PATCH (never full-row POST overwrite)
  await store.patchSession("012345", { phoneLastSeen: now + 1234 });
  assert.ok(stub.calls.some((c) => c.table === "pairing_sessions" && c.method === "PATCH"),
    "patchSession issues HTTP PATCH on pairing_sessions");

  // device lookups hit paired_devices
  await store.findDeviceByToken("dev-token");
  assert.ok(stub.calls.at(-1)?.table === "paired_devices", "device lookup uses the shared table");
}

// -- run -----------------------------------------------------------------------

console.log("MemorySessionStore:");
await check("full pairing lifecycle (create/pair/reuse/expire/reconnect/isolate/disconnect)",
  () => {
    // The memory store shares globalThis with this process only, but loads
    // the developer's real .data/paired-devices.json on first device access.
    // Count relative to the baseline so the test holds on any machine.
    return lifecycle(new MemorySessionStore(), "memory");
  });

console.log("SupabaseSessionStore (stubbed REST):");
await check("issues correct PostgREST calls + shared-table semantics", supabaseStoreTests);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
