import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 150)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 150)); });

let failures = 0;
const assert = (name: string, cond: boolean, extra = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} - ${name}${extra ? ` (${extra})` : ""}`);
  if (!cond) failures++;
};

// Entry: landing hero CTA navigates to the demo level
await page.goto("http://localhost:3000/", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(3000);
assert("hero CTA present", (await page.locator('[data-testid="start-adventure"]').count()) === 1);
await page.locator('[data-testid="start-adventure"]').click();
await page.waitForURL("**/demo");

// The level loads with broken code
await page.waitForSelector('[data-testid="demo-editor"]', { timeout: 15000 });
await page.waitForSelector(".monaco-editor", { timeout: 15000 });
await page.waitForTimeout(2500);
const initialCode = await page.evaluate(() =>
  (document.querySelector(".view-lines")?.textContent ?? "").replace(/ /g, " ")
);
assert("editor shows broken code score += 0", (initialCode ?? "").includes("+= 0"));

// Kid presses Run with the broken code -> NOT YET
await page.click('[data-testid="demo-run"]');
await page.waitForSelector('[data-testid="demo-not-yet"]', { timeout: 5000 });
const notYet = await page.textContent('[data-testid="demo-not-yet"]');
assert("run with bug gives clear NOT YET", (notYet ?? "").includes("Not yet"));
assert("not-yet explains the score stayed 0", (notYet ?? "").includes("stayed at 0"));
assert("score still 0", (await page.textContent('[data-testid="demo-score"]')) === "0");

// Kid fixes the code (one character: 0 -> 1)
// The demo exposes the editor via onMount like the studio? Check; else use keyboard on view-line
const hasHandle = await page.evaluate(() =>
  "__ilmuMonaco" in (window as unknown as Record<string, unknown>)
);
if (!hasHandle) {
  // type via monaco textarea route: click line, select all, type
  await page.locator(".view-line").first().click();
  await page.waitForTimeout(400);
  await page.keyboard.press("Control+a");
  await page.keyboard.type("function collectCoin() {\n    score += 1;\n}", { delay: 50 });
  await page.waitForTimeout(800);
} else {
  await page.evaluate(() => {
    const w = window as unknown as { __ilmuMonaco?: { setValue: (v: string) => void } };
    w.__ilmuMonaco?.setValue("function collectCoin() {\n    score += 1;\n}");
  });
  await page.waitForTimeout(800);
}
const fixedRead = await page.evaluate(() =>
  (document.querySelector(".view-lines")?.textContent ?? "").replace(/ /g, " ")
);
assert("code now shows score += 1", (fixedRead ?? "").includes("+= 1"), (fixedRead ?? "").slice(0, 50));

// Kid presses Run again -> CLEAR WIN
await page.click('[data-testid="demo-run"]');
await page.waitForSelector('[data-testid="demo-win"]', { timeout: 5000 });
const win = await page.textContent('[data-testid="demo-win"]');
assert("fixed code gives a clear WIN", (win ?? "").includes("You fixed it"));
assert("score shows 1", (await page.textContent('[data-testid="demo-score"]')) === "1");
assert("win explains the fix", (win ?? "").includes("score += 1"));

// Try-again resets to broken state
await page.click('button:has-text("Try it again")');
await page.waitForTimeout(800);
const resetCode = await page.evaluate(() =>
  (document.querySelector(".view-lines")?.textContent ?? "").replace(/ /g, " ")
);
assert("Try it again resets the broken code", (resetCode ?? "").includes("+= 0"));
assert("verdict returns to idle hint", (await page.locator('[data-testid="demo-not-yet"], [data-testid="demo-win"]').count()) === 0);

// Mobile: no horizontal overflow, game and editor stack
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mobile.goto("http://localhost:3000/demo", { waitUntil: "domcontentloaded" });
await mobile.waitForTimeout(2500);
const mOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
assert("mobile: no horizontal overflow", mOverflow <= 0, `overflow=${mOverflow}px`);
assert("mobile: run button reachable", (await mobile.locator('[data-testid="demo-run"]').count()) === 1);

assert("no console errors", errors.length === 0, errors.slice(0, 2).join(" | "));

await browser.close();
console.log(failures === 0 ? "\nDEMO LEVEL: ALL PASSED" : `\nDEMO LEVEL: ${failures} FAILED`);
process.exit(failures ? 1 : 0);
