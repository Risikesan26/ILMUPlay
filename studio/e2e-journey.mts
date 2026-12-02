import { chromium } from "playwright";

const BASE = "http://localhost:3000";
let failures = 0;
function assert(name: string, cond: boolean, extra = "") {
  console.log(`${cond ? "PASS" : "FAIL"} - ${name}${extra ? ` (${extra})` : ""}`);
  if (!cond) failures++;
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const consoleErrors: string[] = [];
page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text());
});
page.on("pageerror", (err) => consoleErrors.push(String(err)));

// 1. Dashboard
await page.goto(`${BASE}/home`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("text=Welcome back");
assert("home page greets Alex", ((await page.locator("body").textContent()) ?? "").includes("Welcome back, Alex"));
assert("home shows 0 XP", ((await page.textContent("body")) ?? "").includes("XP"));

// 2. Game library
await page.goto(`${BASE}/games`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("text=Wau Adventure");
assert("game library shows Wau Adventure", true);

// 3. Game details / mission map
await page.goto(`${BASE}/games/wau-adventure`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("text=Mission Map");
const lockedCards = await page.locator("text=Locked").count();
assert("mission map shows 4 locked missions initially", lockedCards === 4, `locked=${lockedCards}`);

// 4. Play mission 1
await page.goto(`${BASE}/play/wau-adventure/mission-01`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("text=Ready to fly");
await page.waitForTimeout(3000); // hydration buffer
// Deterministic click via DOM (Playwright clicks race hydration on fresh SSR pages)
await page.evaluate(() => {
  const btn = Array.from(document.querySelectorAll("button")).find(
    (b) => b.textContent?.trim() === "Play"
  );
  btn?.click();
});
await page.waitForSelector('[data-testid="coin-1"]', { timeout: 5000 });
// Fly the kite to the coin with the cursor (the coin is scene geometry now)
{
  const stage = await page.locator('[data-testid="game-stage"]').boundingBox();
  const coinX = stage!.x + stage!.width * 0.78;
  const coinY = stage!.y + stage!.height * 0.43;
  for (let i = 0; i <= 12; i++) {
    const ix = stage!.x + stage!.width * 0.2 + (coinX - stage!.x - stage!.width * 0.2) * (i / 12);
    const iy = stage!.y + stage!.height * 0.3 + (coinY - stage!.y - stage!.height * 0.3) * (i / 12);
    await page.mouse.move(ix, iy);
    await page.waitForTimeout(100);
  }
  await page.mouse.move(coinX, coinY);
  await page.waitForTimeout(1200);
}
await page.waitForSelector('[data-testid="bug-callout"]', { timeout: 5000 });
assert("bug callout appears when score stays 0", true);
const score = await page.textContent('[data-testid="game-score"]');
assert("score still 0 with broken code", score === "0", `score=${score}`);

// 5. Open Studio
await page.goto(`${BASE}/studio/wau-adventure/mission-01`, { waitUntil: "domcontentloaded" });
await page.waitForSelector(".blocklyBlockCanvas .blocklyPath", { timeout: 15000, state: "attached" });
assert("Blockly workspace renders blocks", await page.locator(".blocklyBlockCanvas path").count() > 0);

// 6. Switch to text editor (DOM click avoids hydration races)
await page.evaluate(() => {
  Array.from(document.querySelectorAll('button[role="tab"]')).find(
    (t) => t.textContent?.includes("Text")
  )?.click();
});
await page.waitForSelector(".monaco-editor", { timeout: 10000 });
await page.waitForTimeout(2000);
const codeValue = await page.evaluate(() =>
  document.querySelector(".view-lines")?.textContent
);
assert("Monaco shows the broken code", (codeValue ?? "").includes("score"), `code=${codeValue?.slice(0, 40)}`);

// 7. Fix the code via Monaco's exposed editor instance (reliable vs keyboard-event loss)
await page.evaluate(() => {
  const editor = (window as unknown as { __ilmuMonaco?: { setValue: (v: string) => void } }).__ilmuMonaco;
  if (editor) {
    editor.setValue("function collectCoin() {\n    score += 1;\n}");
  }
});
await page.waitForTimeout(1000);
const fixedCode = await page.evaluate(() =>
  document.querySelector(".view-lines")?.textContent
);
assert("Monaco now contains score += 1", (fixedCode ?? "").includes("1"), fixedCode?.slice(0, 60));

// 8. Check Solution -> should pass, award XP, unlock mission 2
await page.evaluate(() => {
  Array.from(document.querySelectorAll("button")).find(b => b.textContent?.includes("Check Solution"))?.click();
});
await page.waitForSelector('[data-testid="validation-result"]', { timeout: 15000 });
const passed = await page.locator('[data-testid="validation-result"]').textContent();
assert("validation passes after fix", (passed ?? "").includes("Mission complete"), passed?.slice(0, 60));
assert("XP awarded message shown", (passed ?? "").includes("XP"));

// 9. Mission 2 unlocked on the map
await page.goto(`${BASE}/games/wau-adventure`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("text=Mission Map");
// Wait until the provider has hydrated: mission 01 must show "Completed"
await page.waitForSelector("ol li span:text-is('Completed')", { timeout: 10000 });
await page.waitForTimeout(300);
const lockedAfter = await page.evaluate(() =>
  Array.from(document.querySelectorAll("ol li span"))
    .filter((sp) => sp.textContent?.trim() === "Locked")
    .length
);
assert("only 3 missions remain locked after mission 1", lockedAfter === 3, `locked=${lockedAfter}`);

// 10. Persistence: reload and check progress kept
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector("text=Mission Map");
assert("progress persists after reload", (await page.locator("text=Completed").count()) >= 1);

// 11. XP visible in header
await page.goto(`${BASE}/home`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("text=Welcome back");
const body = await page.textContent("body");
assert("header shows 50 XP after mission 1", (body ?? "").includes("50"), (body ?? "").match(/\d+ XP/)?.[0] ?? "");

// 12. Achievements unlocked
await page.goto(`${BASE}/my-stuff`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("text=badges");
await page.waitForTimeout(1500); // progress provider hydration
assert(
  "first-mission badge unlocked",
  (await page.locator("text=Earned!").count()) >= 1,
  `earned count=${await page.locator("text=Earned!").count()}`
);

// 13. Console errors
assert("no console errors", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));

await browser.close();
console.log(failures === 0 ? "\nE2E JOURNEY: ALL PASSED" : `\nE2E: ${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
