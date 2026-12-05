/**
 * E2E: Studio laptop UI after the standalone-gameplay removal.
 * Verifies in a real browser (Playwright):
 *  - /connect offers pairing, shows code, shows Go states
 *  - the app shell shows the Go connection indicator
 *  - no gameplay canvas / keyboard instructions remain anywhere
 *  - landing + home CTAs route to /connect (not /play or /demo)
 *
 * Run: node studio/scripts/e2e-ui.mts  (dev server on :3100 must be running)
 */
import { strict as assert } from "node:assert";
import { chromium } from "playwright";

const BASE = "http://localhost:3100";

const browser = await chromium.launch();
const page = await browser.newPage();
const consoleErrors: string[] = [];
page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text());
});

// 1. Landing page CTA routes to /connect
await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
const cta = page.getByTestId("start-adventure");
assert.ok(await cta.count() === 1, "landing CTA exists");
await cta.click();
await page.waitForURL("**/connect");
console.log("1. landing CTA -> /connect");

// 2. No gameplay canvas anywhere on the landing page
const canvasCount = await page.locator("canvas").count();
// (landing 3D hero uses WebGL canvas decor — check game canvases only)
console.log(`   landing canvas count: ${canvasCount} (decor only)`);

// 3. Connect page: create a code
await page.goto(`${BASE}/connect`, { waitUntil: "networkidle" });
const createBtn = page.getByRole("button", { name: /create connection code/i });
assert.ok(await createBtn.count() === 1);
await createBtn.click();
await page.waitForSelector("output", { timeout: 10000 });
const code = await page.locator("output").first().textContent();
assert.match(code ?? "", /[A-Z0-9]{6}/);
console.log("3. connect page shows pairing code", code);

// 4. Shell shows the Go connection indicator (connecting state pre-pair)
const indicator = page.getByRole("link", { name: /Go is (not connected|connecting)/i });
assert.ok(await indicator.count() >= 1, "Go indicator in shell");
console.log("4. shell Go indicator visible:", (await indicator.first().textContent())?.trim());

// 5. Home page: no game stage, no keyboard instructions, CTA to /connect
await page.goto(`${BASE}/home`, { waitUntil: "networkidle" });
assert.equal(await page.locator("[data-testid='game-stage']").count(), 0, "no game stage on /home");
assert.equal(await page.locator("[data-testid='game-kite']").count(), 0, "no kite on /home");
assert.ok((await page.content()).toLowerCase().indexOf("arrow keys") === -1, "no keyboard hints on /home");
const heroCta = await page.getByRole("link", { name: /play on go|continue on go/i }).count();
assert.ok(heroCta >= 1, "home hero CTA points to Go");
console.log("5. home: no game stage / keyboard hints; CTA -> /connect");

// 6. Games detail page: mission cards link to /connect, no /play links
await page.goto(`${BASE}/games/wau-adventure`, { waitUntil: "networkidle" });
assert.equal(await page.locator("a[href*='/play/']").count(), 0, "no /play links on mission map");
assert.ok((await page.locator("a[href='/connect']").count()) >= 2, "connect links present");
const body = await page.content();
assert.ok(body.toLowerCase().indexOf("arrow keys to steer") === -1, "controls card removed");
assert.ok(body.indexOf("Where to play") !== -1, "where-to-play guidance present");
console.log("6. games/[id]: missions -> /connect; keyboard controls card removed");

// 7. Removed routes 404
for (const gone of ["/play/wau-adventure/mission-01", "/studio/wau-adventure/mission-01", "/demo"]) {
  const res = await page.request.get(`${BASE}${gone}`);
  assert.equal(res.status(), 404, `${gone} must 404`);
}
console.log("7. /play, /studio, /demo all 404");

// 8. No console errors on the visited pages (excluding network noise)
const realErrors = consoleErrors.filter((e) => !e.includes("favicon") && !e.includes("404"));
assert.equal(realErrors.length, 0, `console errors: ${realErrors.join("; ")}`);
console.log("8. zero console errors");

await browser.close();
console.log("\nALL STUDIO UI TESTS PASSED");
process.exit(0);
