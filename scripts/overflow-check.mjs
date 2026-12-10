// Fails if any page scrolls horizontally at 360px (mobile-first rule).
// Usage: node scripts/overflow-check.mjs [baseUrl]
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3457";
const publicPages = ["/", "/marketplace", "/marketplace/p-1", "/suppliers", "/supplier/c-sup-1", "/for-buyers", "/for-suppliers", "/for-financiers", "/for-logistics", "/academy", "/trade-services", "/deal-room", "/resources", "/resources/agoa-documentation-checklist", "/membership", "/verification", "/about", "/contact", "/legal", "/legal/terms", "/login", "/signup", "/styleguide", "/nope"];
const member = [["u-buy-2", ["/dashboard/buyer", "/messages", "/messages/t-3", "/onboarding", "/notifications", "/settings", "/dashboard/billing"]], ["u-sup-1", ["/dashboard/supplier", "/dashboard/academy"]], ["u-bank-2", ["/dashboard/financier"]], ["u-svc-1", ["/dashboard/provider"]], ["u-admin", ["/admin", "/admin/queue", "/admin/academy", "/admin/members", "/admin/oversight/t-1", "/admin/audit", "/admin/market-access", "/admin/plans", "/admin/content"]]];

const browser = await chromium.launch();
let bad = 0;
async function check(page, path) {
  await page.goto(base + path, { waitUntil: "networkidle" });
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: 360 }));
  const ok = r.sw <= r.w;
  if (!ok) bad++;
  console.log(`${ok ? "ok " : "BAD"} ${path} ${r.sw}/${r.w}`);
}
const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
for (const p of publicPages) await check(page, p);
for (const [user, paths] of member) {
  await ctx.clearCookies();
  await page.goto(base + "/login");
  await page.getByTestId(`demo-${user}`).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
  for (const p of paths) await check(page, p);
}
await browser.close();
console.log(bad ? `${bad} page(s) overflow` : "no horizontal overflow");
process.exit(bad ? 1 : 0);
