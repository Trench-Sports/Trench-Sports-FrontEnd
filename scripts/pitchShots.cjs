// scripts/pitchShots.cjs
// Exports investor-deck PNGs of the REAL coach dashboard running on simulated
// data (/pitch — see src/lib/pitchMock.ts). Needs the dev server on :5180.
//
//   node scripts/pitchShots.cjs [baseUrl]
//
// Output: exports/pitch-deck/{dark,light}/
//   tab-<name>.png             full dashboard for each tab
//   card-<tab>-<nn>-<slug>.png each card on that tab, cropped
//   strike-angle-3d.png        the 3D strike-angle view, mid-replay
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE = process.argv[2] || "http://localhost:5180";
const OUT = path.join(__dirname, "..", "exports", "pitch-deck");
const TABS = [
  { key: "recent", label: "Recent Session" },
  { key: "insights", label: "Insights and Analysis" },
  { key: "athletes", label: "Individual Athletes" },
];
const THEMES = ["dark", "light"];
const FREEZE_CSS =
  "*{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important}" +
  ".topBar{display:none!important} html,body{background-attachment:scroll!important}";

const slug = (s) =>
  (s || "card").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "card";

async function fitViewport(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: 1440, height: Math.max(900, h) });
  await page.waitForTimeout(500);
}

async function shootCards(page, dir, tab) {
  const cards = page.locator(".ts-tabContent .ts-card");
  const n = await cards.count();
  let saved = 0;
  for (let i = 0; i < n; i++) {
    const card = cards.nth(i);
    if (!(await card.isVisible())) continue;
    const box = await card.boundingBox();
    if (!box || box.height < 60) continue;
    const title = await card.locator(".ts-cardTitle").first().textContent({ timeout: 500 }).catch(() => "");
    await card.screenshot({ path: path.join(dir, `card-${tab}-${String(++saved).padStart(2, "0")}-${slug(title)}.png`) });
  }
  return saved;
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  for (const theme of THEMES) {
    const dir = path.join(OUT, theme);
    fs.mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: theme });
    await ctx.addInitScript((t) => {
      try { localStorage.setItem("trench_theme", t); } catch {}
      document.documentElement.setAttribute("data-theme", t);
    }, theme);
    const page = await ctx.newPage();
    await page.goto(`${BASE}/pitch`, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: FREEZE_CSS });

    for (const tab of TABS) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.getByRole("button", { name: tab.label, exact: true }).click();
      await page.waitForTimeout(1200);

      if (tab.key === "recent") {
        // Open the newest session and freeze the replay mid-session so the
        // heatmap and the 3D strike angle both show a live strike.
        // Fill the In-Depth Analysis and Charts & Graphs cards too.
        await page.locator("select", { has: page.locator("option", { hasText: "Select athlete" }) }).first()
          .selectOption({ label: "Marcus Ellison" }).catch(() => {});
        const charts = page.locator("select.ts-chartEntitySelect");
        if (await charts.count() >= 2) {
          await charts.nth(0).selectOption({ label: "Marcus Ellison" }).catch(() => {});
          await charts.nth(1).selectOption({ label: "Cole Ramsey" }).catch(() => {});
        }
        await page.waitForTimeout(1500);
        await page.locator(".ts-recentSessionRow").first().click({ position: { x: 220, y: 20 } });
        await page.getByRole("button", { name: /Play/ }).first().waitFor();
        await page.getByRole("button", { name: /Play/ }).first().click();
        await page.waitForTimeout(5200);
        await page.getByRole("button", { name: /Pause/ }).first().click();
        await page.waitForTimeout(700); // let the arrow finish landing
      }
      await page.mouse.move(0, 0);
      await fitViewport(page);
      await page.locator(".ts-dash").first().screenshot({ path: path.join(dir, `tab-${tab.key}.png`) });
      const n = await shootCards(page, dir, tab.key);
      if (tab.key === "recent") {
        const compass = page.locator(".ts-strikeCompassWrap").first();
        if (await compass.count()) await compass.screenshot({ path: path.join(dir, "strike-angle-3d.png") });
      }
      console.log(`${theme}/${tab.key}: full + ${n} cards`);
    }
    await ctx.close();
  }
  await browser.close();
  console.log(`Saved to ${OUT}`);
})().catch((e) => { console.error(e); process.exit(1); });
