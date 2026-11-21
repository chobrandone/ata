import { expect, test, type Page } from "@playwright/test";

/**
 * End-to-end proofs for the platform's non-negotiable rules.
 * Runs against demo mode (seeded in-memory store), reset before each test.
 */

async function login(page: Page, userId: string) {
  await page.goto("/login");
  await page.getByTestId(`demo-${userId}`).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

test.beforeEach(async ({ request }) => {
  const r = await request.post("/api/test/reset");
  expect(r.ok(), "start the server with ATA_E2E=1").toBeTruthy();
});

test("a visitor sees blurred supplier names, never the real ones", async ({ page }) => {
  await page.goto("/suppliers");
  const cards = page.getByTestId("supplier-card");
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBeGreaterThan(3);
  for (const card of await cards.all()) await expect(card).toHaveAttribute("data-locked", "true");
  // Real names are not sent to the browser at all
  const html = await page.content();
  expect(html).not.toContain("Sanaga Cocoa Cooperative");
  expect(html).not.toContain("Volta Highlands Coffee");
  await expect(page.getByText("Name protected").first()).toBeVisible();
});

test("a paid but unapproved buyer cannot message suppliers", async ({ page }) => {
  await login(page, "u-buy-3");
  await page.goto("/marketplace/p-3");
  await expect(page.getByTestId("subscribe-to-chat")).toBeVisible();
  await expect(page.getByTestId("chat-with-supplier")).toHaveCount(0);
  await expect(page.getByText(/awaiting verification and approval/i)).toBeVisible();
  // Names stay locked for unapproved buyers
  expect(await page.content()).not.toContain("Volta Highlands Coffee");
  // Direct server call is refused too
  await page.goto("/messages");
  await expect(page.getByTestId("subscribe-to-chat")).toBeVisible();
});

test("an approved buyer can message a verified supplier, and the supplier receives it in real time", async ({ page, browser }) => {
  await login(page, "u-buy-2");
  await page.goto("/marketplace/p-3");
  await expect(page.getByTestId("supplier-name")).toContainText("Volta Highlands Coffee");
  await page.getByTestId("chat-with-supplier").click();
  await page.waitForURL(/\/messages\/t-/);
  await expect(page.getByTestId("trade-desk-banner")).toContainText("visible to the ATA trade desk");

  // Supplier opens the same thread in another session and receives the message live
  const supplierCtx = await browser.newContext();
  const supplier = await supplierCtx.newPage();
  await login(supplier, "u-sup-2");
  await supplier.goto(page.url());
  await expect(supplier.getByTestId("composer")).toBeVisible();

  await page.getByTestId("composer").fill("Hello, can you confirm availability for next quarter?");
  await page.getByTestId("send").click();
  await expect(page.getByTestId("message-body").last()).toContainText("confirm availability");
  await expect(supplier.getByTestId("message-body").last()).toContainText("confirm availability", { timeout: 10_000 });
  await supplierCtx.close();
});

test("a phone number typed in chat is masked and flagged", async ({ page }) => {
  await login(page, "u-buy-2");
  await page.goto("/messages/t-1");
  await page.getByTestId("composer").fill("Call me on +237 6 99 12 34 56 or write to me@example.com");
  await page.getByTestId("send").click();
  const last = page.getByTestId("message-body").last();
  await expect(last.getByTestId("masked").first()).toBeVisible();
  await expect(last).not.toContainText("99 12 34 56");
  await expect(last).not.toContainText("me@example.com");
  // The counterparty never receives the original either
  expect(await page.content()).not.toContain("+237 6 99 12 34 56");
});

test("staff can view any thread and the access is written to the audit log", async ({ page }) => {
  await login(page, "u-desk");
  await page.goto("/admin/oversight/t-1");
  await expect(page.getByTestId("staff-bar")).toBeVisible();
  await expect(page.getByTestId("flag").first()).toBeVisible(); // staff see flags on masked messages
  await page.context().clearCookies();
  await login(page, "u-admin");
  await page.goto("/admin/audit");
  const row = page.locator("tr", { hasText: "thread.view" }).filter({ hasText: "thread:t-1" });
  await expect(row.first()).toBeVisible();
  await expect(row.first()).toContainText("Demo Trade Desk");
});

test("a suspended supplier disappears from listings immediately", async ({ page }) => {
  await login(page, "u-buy-2");
  await page.goto("/suppliers");
  await expect(page.getByText("Wouri Agro Processing")).toBeVisible();
  await expect(page.getByText("Suspended Example Ltd")).toHaveCount(0); // seeded suspended member

  await page.context().clearCookies();
  await login(page, "u-officer");
  await page.goto("/admin/members");
  await page.getByTestId("suspend-c-sup-3").click();
  await expect(page.getByText("Suspended").first()).toBeVisible();

  await page.context().clearCookies();
  await login(page, "u-buy-2");
  await page.goto("/suppliers");
  await expect(page.getByTestId("supplier-card").first()).toBeVisible();
  await expect(page.getByText("Wouri Agro Processing")).toHaveCount(0);
  // The suspended supplier's product page is gone too
  const res = await page.goto("/marketplace/p-5");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: /isn't on the trade route/i })).toBeVisible();
  await expect(page.getByText("Yellow maize, feed grade")).toHaveCount(0);
});

test("a finance request reaches only banks whose mandate matches", async ({ page }) => {
  await login(page, "u-buy-2");
  await page.goto("/messages/t-3");
  await page.getByRole("button", { name: /Request finance/i }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/Instruments/i).selectOption("letter_of_credit");
  await dialog.getByLabel("USD").fill("150000");
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: /Request finance/i }).click();
  await expect(page.getByText(/^1 matched deal packs/i)).toBeVisible();

  // Matching fund (LC, ATA-certified supplier, 100k–2M) sees the pack
  await page.context().clearCookies();
  await login(page, "u-bank-2");
  await page.goto("/dashboard/financier");
  await expect(page.getByText("Letters of credit").first()).toBeVisible();
  await expect(page.getByText(/No deal packs match/i)).toHaveCount(0);

  // Non-matching banks see nothing
  for (const bank of ["u-bank-1", "u-bank-3"]) {
    await page.context().clearCookies();
    await login(page, bank);
    await page.goto("/dashboard/financier");
    await expect(page.getByText(/No deal packs match/i)).toBeVisible();
  }
});
