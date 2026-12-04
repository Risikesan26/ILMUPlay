import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 150)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 150)); });

let failures = 0;
const assert = (name: string, cond: boolean, extra = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} - ${name}${extra ? ` (${extra})` : ""}`);
  if (!cond) failures++;
};

await page.goto("http://localhost:3000/", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(5000); // let the 3D world mount

// Hero
assert("three-line headline", (await page.getByText("FIX THE BUGS.").count()) >= 1);
assert("supporting text", (await page.getByText("become the programmer").count()) >= 1);
assert("Start Your Adventure CTA", (await page.getByRole("link", { name: /START YOUR ADVENTURE/ }).count()) === 1);
assert("Play Now in nav", (await page.locator('[data-testid="play-now"]').count()) === 1);
assert("Games link in nav", (await page.locator("nav a", { hasText: "Games" }).count()) >= 1);
assert("only 3 nav elements", (await page.locator("nav a, nav [role=link]").count()) <= 3);
assert("3D canvas mounted", (await page.locator("canvas").count()) >= 1);

// Scroll to broken game section
await page.locator("#broken-game").scrollIntoViewIfNeeded();
await page.waitForTimeout(2500);
assert("SOMETHING'S NOT RIGHT headline", (await page.getByText("SOMETHING'S NOT RIGHT").count()) >= 1);

// Interactive demo: FLY the kite to the coin with the cursor (the coin sits
// right-of-center; the kite follows the pointer and collides with it)
async function flyDemoKite() {
  const box = await page.locator("#broken-game canvas").boundingBox();
  if (!box) return;
  const coinX = box.x + box.width * 0.735;
  const coinY = box.y + box.height * 0.30;
  for (let i = 0; i <= 18; i++) {
    const ix = box.x + box.width * 0.25 + (coinX - box.x - box.width * 0.25) * (i / 18);
    const iy = box.y + box.height * 0.5 + (coinY - box.y - box.height * 0.5) * (i / 18);
    await page.mouse.move(ix, iy);
    await page.waitForTimeout(70);
  }
  await page.mouse.move(coinX, coinY);
  await page.waitForTimeout(1500);
  for (let i = 0; i < 5; i++) {
    await page.mouse.move(coinX + (i % 2) * 6, coinY + (i % 3) * 5);
    await page.waitForTimeout(250);
  }
}
await flyDemoKite();
await page.waitForTimeout(1400); // collecting animation + bug reveal
const status1 = await page.textContent('[data-testid="landing-demo-score"]');
assert("score stays 0 after coin collect (the bug!)", status1 === "0", `score=${status1}`);
assert("bug state shown", (await page.getByText("Can you").count()) >= 1);
assert("code card shows score += 0", (await page.locator('[data-testid="landing-code-card"]').textContent() ?? "").includes("0"));

// Click FIX THE BUG
await page.click('[data-testid="fix-the-bug"]');
await page.waitForTimeout(800);
const codeAfter = await page.locator('[data-testid="landing-code-card"]').textContent();
assert("code card now shows score += 1", (codeAfter ?? "").includes("1"));

// Fly to the coin again — score should become 1
await flyDemoKite();
await page.waitForTimeout(1400);
const status2 = await page.textContent('[data-testid="landing-demo-score"]');
assert("score becomes 1 after fix", status2 === "1", `score=${status2}`);
assert("YOU FIXED IT shown", (await page.getByText("YOU FIXED IT!").count()) >= 1);

// Section 3
await page.locator("#adventure").scrollIntoViewIfNeeded();
await page.waitForTimeout(1500);
assert("READY BUG DETECTIVE headline", (await page.getByText("BUG DETECTIVE?").count()) >= 1);
assert("Wau Adventure card", (await page.getByText("Wau Adventure").count()) >= 1);
assert("Explore Game CTA", (await page.locator('[data-testid="explore-game"]').count()) === 1);

// CTAs navigate correctly (scroll back to section first)
await page.locator("#adventure").scrollIntoViewIfNeeded();
await page.waitForTimeout(1200);
await page.locator('[data-testid="explore-game"]').click();
await page.waitForURL("**/games/wau-adventure", { timeout: 10000 }).catch(() => {});
assert("Explore Game navigates to game page", page.url().includes("/games/wau-adventure"), page.url());

await page.goto("http://localhost:3000/", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2000);
await page.locator('[data-testid="play-now"]').click();
await page.waitForURL("**/home", { timeout: 10000 }).catch(() => {});
assert("Play Now navigates to /home", page.url().endsWith("/home"), page.url());

await page.goBack();
await page.waitForTimeout(1500);
const start = page.locator('[data-testid="start-adventure"]');
await start.scrollIntoViewIfNeeded();
await start.click();
await page.waitForURL("**/demo", { timeout: 10000 }).catch(() => {});
assert("Start Your Adventure navigates to /demo", page.url().endsWith("/demo"), page.url());

// Mobile check
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mobile.goto("http://localhost:3000/", { waitUntil: "domcontentloaded" });
await mobile.waitForTimeout(3000);
const mOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
assert("mobile: no horizontal overflow", mOverflow <= 0, `overflow=${mOverflow}px`);
assert("mobile: headline present", (await mobile.getByText("FIX THE BUGS.").count()) >= 1);

assert("no console errors", errors.length === 0, errors.slice(0, 2).join(" | "));

// Screenshots
await page.goto("http://localhost:3000/", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(4000);
await page.screenshot({ path: "v2-hero.png" });
await page.locator("#broken-game").scrollIntoViewIfNeeded();
await page.waitForTimeout(2000);
await page.screenshot({ path: "v2-broken.png" });
await page.locator("#adventure").scrollIntoViewIfNeeded();
await page.waitForTimeout(1500);
await page.screenshot({ path: "v2-adventure.png" });

await browser.close();
console.log(failures === 0 ? "\nLANDING V2: ALL PASSED" : `\nLANDING V2: ${failures} FAILED`);
process.exit(failures ? 1 : 0);
