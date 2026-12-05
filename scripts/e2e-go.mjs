/**
 * E2E: ILMUplay Go app (phone console) — touch-only gameplay check.
 * Verifies:
 *  - app boots to the library screen
 *  - Take flight opens the console with joystick + A/B touch controls
 *  - pressing movement keys no longer moves the kite (keyboard gameplay removed)
 *  - the joystick still steers the kite (touch gameplay works)
 *  - Connect Studio pairing modal still works
 *
 * Run: node scripts/e2e-go.mjs  (vite dev server on :5173 must be running)
 */
import { strict as assert } from "node:assert";
import { chromium } from "../studio/node_modules/playwright/index.mjs";

const BASE = "http://localhost:5173";

const readKiteX = () => {
  const shell = window.ILMUplayGo && window.ILMUplayGo.shell;
  return shell && shell.engine ? shell.engine.getGameState().kite.x : undefined;
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 844, height: 390 } }); // phone landscape
const consoleErrors = [];
page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text());
});

// 1. Boot to library
await page.goto(BASE, { waitUntil: "load" });
await page.waitForSelector(".flight-home", { timeout: 20000 });
console.log("1. Go boots to library screen");

// 2. Open the console via Take flight
await page.locator(".take-flight").click();
await page.waitForSelector(".ipg-console", { timeout: 20000 });
await page.waitForSelector("canvas", { timeout: 20000 });
console.log("2. console opens with the game canvas (game runs only on Go)");

// 3. Touch controls exist
const joystick = await page.locator(".ipg-joystick").count();
const abButtons = await page.locator(".ipg-ab-btn").count();
assert.ok(joystick >= 1, "joystick present");
assert.ok(abButtons >= 2, "A/B buttons present");
console.log("3. touch controls present: joystick + A/B");

// 4. Keyboard gameplay removed: arrow keys must not move the kite
const before = await page.evaluate(readKiteX);
await page.keyboard.down("ArrowRight");
await page.waitForTimeout(700);
await page.keyboard.up("ArrowRight");
const after = await page.evaluate(readKiteX);
assert.equal(after, before, `kite must not move via keyboard (before=${before} after=${after})`);
console.log(`4. keyboard input ignored: kite x stays ${after}`);

// 5. Joystick still steers (touch gameplay works)
const stick = await page.locator(".ipg-joystick").boundingBox();
assert.ok(stick, "joystick bounds");
const preTouch = await page.evaluate(readKiteX);
await page.mouse.move(stick.x + stick.width * 0.85, stick.y + stick.height * 0.35);
await page.mouse.down();
await page.waitForTimeout(900);
await page.mouse.up();
const postTouch = await page.evaluate(readKiteX);
assert.notEqual(postTouch, preTouch, `joystick must steer the kite (pre=${preTouch} post=${postTouch})`);
console.log(`5. joystick steers kite: x ${preTouch} -> ${postTouch}`);

// 6. Studio pairing modal opens from the library (connection flow intact)
const shell6 = () => {
  const shell = window.ILMUplayGo && window.ILMUplayGo.shell;
  if (shell && shell.showScreen) shell.showScreen("library");
};
await page.evaluate(shell6);
await page.waitForSelector(".flight-home", { timeout: 20000 });
await page.locator(".flight-link").first().click();
await page.waitForSelector(".ipg-studio-modal", { timeout: 10000 });
const formFields = await page.locator(".ipg-studio-modal input").count();
assert.ok(formFields >= 2, "pairing form (code + address) present");
console.log("6. Connect Studio pairing modal intact (code + address fields)");

// 7. No fatal console errors
const fatal = consoleErrors.filter((e) => e.indexOf("favicon") === -1);
assert.equal(fatal.length, 0, `console errors: ${fatal.join("; ")}`);
console.log("7. zero console errors");

await browser.close();
console.log("\nALL GO APP TESTS PASSED");
process.exit(0);
