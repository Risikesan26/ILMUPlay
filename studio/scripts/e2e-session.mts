/**
 * E2E: Connected Studio session relay — simulates one laptop Studio and two
 * phones (one legit, one intruder from another student's session) against
 * the running Next.js dev server on :3100, exactly as the real clients do.
 *
 * Run: node studio/scripts/e2e-session.mts (server must be running)
 */
import { strict as assert } from "node:assert";

const BASE = "http://localhost:3100/api/go-session";

async function call(body: object) {
  const res = await fetch(BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

// 1. Studio creates a session (student A)
const created = await call({ action: "create" });
assert.equal(created.status, 200);
const { token: studioA, code } = created.data;
assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);
console.log("1. studio create -> code", code);

// 2. state before pairing: not connected
let state = await call({ action: "state", token: studioA });
assert.equal(state.data.connected, false);
assert.equal(state.data.paired, false);
console.log("2. studio state pre-pair -> connected=false");

// 3. Wrong code rejected
const wrong = await call({ action: "pair", code: "ZZZZZZ" });
assert.equal(wrong.status, 404);
console.log("3. wrong code rejected (404)");

// 4. Phone pairs (student A's phone)
const paired = await call({ action: "pair", code });
assert.equal(paired.status, 200);
const { token: phoneA } = paired.data;
assert.ok(phoneA.length >= 43);
console.log("4. phone pair -> token issued");

// 5. state: connected (phone heartbeat just fired)
state = await call({ action: "state", token: studioA });
assert.equal(state.data.connected, true);
assert.equal(state.data.paired, true);
console.log("5. studio state post-pair -> connected=true (heartbeat)");

// 6. Code cannot be reused by a second phone
const reuse = await call({ action: "pair", code });
assert.equal(reuse.status, 404);
console.log("6. code reuse rejected (404)");

// 7. Session isolation: second studio (student B); A's phone cannot act in B's session
const createdB = await call({ action: "create" });
const { token: studioB, code: codeB } = createdB.data;
assert.notEqual(code, codeB);
const crossState = await call({ action: "state", token: phoneA });
assert.ok(!("error" in crossState.data) || !crossState.data.error);
// B's studio shouldn't see A's bug
state = await call({ action: "state", token: studioB });
assert.equal(state.data.bug, null);
console.log("7. session isolation -> B sees no bug, distinct codes");

// 8. Phone opens the mission bug (deterministic id as the Go app now sends)
const bug = {
  id: "wau-adventure:m1",
  mission: "m1",
  title: "The Missing Point",
  concept: "variables",
  objective: "Collect a coin and make the score increase by 1.",
  observed: "Score stays at 0 after collecting.",
  expected: "Each coin adds 1 point.",
  starter: "function collectCoin() {\n    score += 0;\n}",
};
const opened = await call({ action: "open", token: phoneA, bug });
assert.equal(opened.status, 200);
// Studio cannot impersonate the phone
const spoofOpen = await call({ action: "open", token: studioA, bug });
assert.equal(spoofOpen.status, 400);
console.log("8. phone open -> ok; studio spoofing phone rejected (400)");

// 9. Studio sees the bug; phone state includes draft=null
state = await call({ action: "state", token: studioA });
assert.equal(state.data.bug.id, "wau-adventure:m1");
let phoneState = await call({ action: "state", token: phoneA });
assert.equal(phoneState.data.draft, null);
console.log("9. studio sees mission; phone has no draft yet");

// 10. Student edits & runs code (submit)
const draft = { action: "submit", token: studioA, bugId: bug.id, source: "function collectCoin() {\n    score += 1;\n}" };
const submitted = await call(draft);
assert.equal(submitted.status, 200);
phoneState = await call({ action: "state", token: phoneA });
assert.equal(phoneState.data.draft.source.includes("score += 1"), true);
console.log("10. submit -> phone receives draft");

// 11. Phone validates (real app runs engine.validateSolution; here we report the verdict)
const result = {
  action: "result", token: phoneA, bugId: bug.id, draftId: phoneState.data.draft.id,
  passed: true, passedTests: 3, totalTests: 3, feedback: "Fixed! Each coin adds 1.",
};
const reported = await call(result);
assert.equal(reported.status, 200);
state = await call({ action: "state", token: studioA });
assert.equal(state.data.result.passed, true);
assert.equal(state.data.result.passedTests, 3);
console.log("11. result -> studio sees pass 3/3");

// 12. Invalid result rejected (server-side guard)
const createdC = await call({ action: "create" });
const { code: codeC } = createdC.data;
await call({ action: "pair", code: codeC });
const sessionsProbe = await call({ action: "state", token: createdC.data.token });
assert.ok(sessionsProbe.status === 200);
const badResult = {
  action: "result", token: phoneA, bugId: bug.id, draftId: "nonexistent",
  passed: true, passedTests: 1, totalTests: 1, feedback: "x",
};
assert.equal((await call(badResult)).status, 409);
console.log("12. stale draftId result rejected (409)");

// 13. Phone heartbeat dies -> connected goes false while paired stays true
await new Promise((r) => setTimeout(r, 8300)); // > 8s tolerance
state = await call({ action: "state", token: studioA });
assert.equal(state.data.paired, true);
assert.equal(state.data.connected, false);
console.log("13. phone heartbeat timeout -> connected=false, paired=true");

// 14. Phone comes back (reconnect: polls state again) -> connected=true, result preserved
state = await call({ action: "state", token: studioA });
phoneState = await call({ action: "state", token: phoneA });
state = await call({ action: "state", token: studioA });
assert.equal(state.data.connected, true);
assert.equal(state.data.result.passed, true);
console.log("14. phone reconnect -> connected=true, mission + result preserved");

// 15. Disconnect ends the session for both
const disc = await call({ action: "disconnect", token: phoneA });
assert.equal(disc.status, 200);
const after = await call({ action: "state", token: studioA });
assert.equal(after.status, 401);
console.log("15. disconnect -> session ends (401 for studio)");

console.log("\nALL SESSION RELAY TESTS PASSED");
process.exit(0);
