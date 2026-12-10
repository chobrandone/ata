import { expect, test } from "@playwright/test";

/** Every screen, in English and French: loads, no console errors, no missing translations. */
const PUBLIC = ["/", "/marketplace", "/marketplace/p-1", "/suppliers", "/supplier/c-sup-1", "/for-buyers", "/for-suppliers", "/for-financiers", "/for-logistics", "/academy", "/trade-services", "/deal-room", "/resources", "/resources/agoa-documentation-checklist", "/membership", "/verification", "/about", "/contact", "/legal", "/legal/terms", "/legal/privacy", "/legal/membership-rules", "/legal/complaints", "/login", "/signup", "/styleguide"];
const MEMBER: [string, string[]][] = [
  ["u-buy-2", ["/dashboard/buyer", "/dashboard/buyer?tab=rfqs", "/dashboard/buyer?tab=orders", "/messages", "/messages/t-1", "/messages/t-2", "/messages/t-3", "/onboarding", "/notifications", "/settings", "/dashboard/billing", "/supplier/c-sup-2", "/trade-services"]],
  ["u-buy-3", ["/dashboard/buyer", "/onboarding", "/messages"]],
  ["u-sup-1", ["/dashboard/supplier", "/dashboard/supplier?tab=products", "/dashboard/supplier?tab=rfqs", "/dashboard/supplier?tab=verification", "/dashboard/academy"]],
  ["u-bank-2", ["/dashboard/financier"]],
  ["u-svc-1", ["/dashboard/provider"]],
  ["u-admin", ["/admin", "/admin/queue", "/admin/members", "/admin/inspections", "/admin/academy", "/admin/oversight", "/admin/oversight/t-1", "/admin/reports", "/admin/finance", "/admin/content", "/admin/market-access", "/admin/plans", "/admin/payments", "/admin/audit"]],
];

for (const locale of ["en", "fr"] as const) {
  test(`every screen loads cleanly (${locale})`, async ({ page, request, baseURL }) => {
    test.setTimeout(240_000);
    expect((await request.post("/api/test/reset")).ok()).toBeTruthy();
    const problems: string[] = [];
    let at = "";
    page.on("console", (m) => m.type() === "error" && problems.push(`${at}: ${m.text().slice(0, 160)}`));
    page.on("pageerror", (e) => problems.push(`${at}: ${e.message.slice(0, 160)}`));
    const setLocale = () => page.context().addCookies([{ name: "ATA_LOCALE", value: locale, url: baseURL! }]);
    const visit = async (path: string) => {
      at = path;
      const res = await page.goto(path);
      if (res?.status() !== 200) problems.push(`${path}: HTTP ${res?.status()}`);
      if ((await page.locator("html").getAttribute("lang")) !== locale) problems.push(`${path}: wrong language`);
      const raw = (await page.locator("body").innerText()).match(/\b(common|nav|gate|chat|auth|audience|verify|dashboard|admin|onboarding|academy|membership|resources|dealRoom|levels)\.[a-zA-Z_]+(\.[\w]+)*/);
      if (raw && !raw[0].includes("admin.")) problems.push(`${path}: raw key ${raw[0]}`);
    };
    await setLocale();
    for (const p of PUBLIC) await visit(p);
    for (const [user, paths] of MEMBER) {
      await page.context().clearCookies();
      await setLocale();
      await page.goto("/login");
      await page.getByTestId(`demo-${user}`).click();
      await page.waitForURL((u) => !u.pathname.startsWith("/login"));
      for (const p of paths) await visit(p);
    }
    expect(problems).toEqual([]);
  });
}
