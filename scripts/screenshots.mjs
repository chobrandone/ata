// Captures desktop and mobile screenshots of key screens.
// Usage: node scripts/screenshots.mjs [baseUrl] [outDir]
import { chromium, devices } from "@playwright/test";
import fs from "node:fs";

const base = process.argv[2] ?? "http://localhost:3100";
const out = process.argv[3] ?? "screenshots";
fs.mkdirSync(out, { recursive: true });

const pages = [
  ["home", "/"],
  ["marketplace", "/marketplace"],
  ["supplier-profile", "/supplier/c-sup-1"],
  ["membership", "/membership"],
  ["academy", "/academy"],
  ["resources", "/resources"],
  ["styleguide", "/styleguide"],
];
const member = [
  ["buyer-dashboard", "/dashboard/buyer", "u-buy-2"],
  ["chat-thread", "/messages/t-1", "u-buy-2"],
  ["deal-room", "/messages/t-3", "u-buy-2"],
  ["supplier-dashboard", "/dashboard/supplier", "u-sup-1"],
  ["onboarding-unapproved", "/onboarding", "u-buy-3"],
  ["admin-kpis", "/admin", "u-admin"],
  ["admin-queue", "/admin/queue", "u-officer"],
  ["admin-oversight", "/admin/oversight/t-1", "u-desk"],
];

async function login(page, userId) {
  await page.goto(`${base}/login`);
  await page.getByTestId(`demo-${userId}`).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

async function shoot(ctx, name, path, userId) {
  const page = await ctx.newPage();
  if (userId) await login(page, userId);
  await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
  // Let reveal animations settle, scrolling through so in-view effects fire
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 500) { await page.mouse.wheel(0, 500); await page.waitForTimeout(120); }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: !userId });
  await page.close();
}

const browser = await chromium.launch();
for (const [label, opts] of [["desktop", { viewport: { width: 1440, height: 900 } }], ["mobile", { ...devices["iPhone 13"] }]]) {
  for (const [name, path] of pages) {
    const ctx = await browser.newContext(opts);
    await shoot(ctx, `${label}-${name}`, path);
    await ctx.close();
  }
  for (const [name, path, user] of member) {
    const ctx = await browser.newContext(opts);
    await shoot(ctx, `${label}-${name}`, path, user);
    await ctx.close();
  }
}
await browser.close();
console.log(`saved to ${out}/`);
