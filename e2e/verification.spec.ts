import { expect, test, type Page } from "@playwright/test";

/** The full verification process: sign-up → Level 2 → Level 3 → Level 4, with no step skippable. */

async function login(page: Page, userId: string) {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByTestId(`demo-${userId}`).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

test.beforeEach(async ({ request }) => {
  expect((await request.post("/api/test/reset")).ok()).toBeTruthy();
});

const pdf = (name: string) => ({ name, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test") });

test("a new supplier goes from sign-up to a Level 4 listing, one earned step at a time", async ({ browser }) => {
  test.setTimeout(150_000);
  const supplier = await (await browser.newContext()).newPage();
  const officer = await (await browser.newContext()).newPage();
  const visitor = await (await browser.newContext()).newPage();
  const company = "Journey Cocoa SARL";

  // 1. Sign up (free)
  await supplier.goto("/signup?role=supplier");
  await supplier.getByLabel("Full name").fill("Test Owner");
  await supplier.getByLabel("Company name").fill(company);
  await supplier.getByLabel("Email").fill("owner@journey.example");
  await supplier.locator("#su-password").fill("journey-pass-1");
  await supplier.locator("input[name=accept]").check();
  await supplier.getByRole("button", { name: "Join Now" }).click();
  await supplier.waitForURL("**/onboarding");

  // 2. Company profile
  await supplier.locator("#o-city").fill("Kribi");
  await supplier.locator("#o-desc").fill("Cocoa aggregation.");
  await supplier.getByText("Cocoa", { exact: true }).click();
  await supplier.getByRole("button", { name: "Continue" }).click();

  // 3. Test-mode payment: paid, still not approved
  await supplier.getByTestId("pay-test").click();
  await expect(supplier.locator("#d-kind")).toBeVisible();

  const upload = async (kind: string) => {
    await supplier.locator("#d-kind").selectOption(kind);
    await supplier.locator("input[type=file]").setInputFiles(pdf(`${kind}.pdf`));
    await supplier.getByRole("button", { name: "Submit" }).click();
    await expect(supplier.getByText(`${kind}.pdf`)).toBeVisible();
  };
  await upload("business_registration");

  // 4. Officer cannot approve an incomplete file
  await login(officer, "u-officer");
  const panel = officer.locator("section", { hasText: company });
  await officer.goto("/admin/queue");
  await expect(panel.getByRole("button", { name: "Approve" })).toBeDisabled();
  await expect(panel).toContainText("Tax ID accepted");
  await expect(panel).toContainText("Proof of address accepted");

  await upload("tax_id");
  await upload("proof_of_address");
  await officer.reload();
  await expect(panel.getByRole("button", { name: "Approve" })).toBeDisabled(); // uploaded is not reviewed
  for (let left = 3; left > 0; left--) {
    await expect(panel.getByRole("button", { name: "Accept document" })).toHaveCount(left);
    await panel.getByRole("button", { name: "Accept document" }).first().click();
  }
  await expect(panel.getByRole("button", { name: "Accept document" })).toHaveCount(0);
  await panel.getByRole("button", { name: "Approve" }).click();
  await expect(panel).toHaveCount(0);

  // 5. Level 2: trading opens and the supplier can list a product
  await supplier.goto("/dashboard/supplier?tab=products");
  await expect(supplier.getByText("Active", { exact: true })).toBeVisible();
  await supplier.getByRole("button", { name: "Add product" }).click();
  await supplier.locator("#ap-name").fill("Journey cocoa beans");
  await supplier.locator("#ap-hs").fill("1801.00");
  await supplier.locator("#ap-vol").fill("20 MT / month");
  await supplier.locator("#ap-moq").fill("5 MT");
  await supplier.getByRole("button", { name: "Save" }).click();
  await expect(supplier.getByRole("link", { name: "Journey cocoa beans" })).toBeVisible();

  await visitor.goto("/marketplace?q=Journey");
  await expect(visitor.getByText("Journey cocoa beans")).toBeVisible();
  await expect(visitor.getByText("L2 · Verified")).toBeVisible();
  expect(await visitor.content()).not.toContain(company); // name still protected

  // 6. Staff cannot jump to Level 3 or 4 without evidence
  await officer.goto("/admin/members");
  const row = officer.locator("tr", { hasText: company });
  await row.getByTestId(/^level-/).selectOption("4");
  await expect(officer.getByText(/Site inspection passed/)).toBeVisible();
  await expect(row).toContainText("L2 · Verified");

  // 7. Inspection passed → Level 3
  await supplier.goto("/onboarding");
  await supplier.getByRole("button", { name: "Documents" }).click();
  await upload("compliance");
  await officer.goto("/admin/queue");
  await panel.getByRole("button", { name: "Accept document" }).click();
  await expect(panel.getByRole("button", { name: "Accept document" })).toHaveCount(0);
  await panel.getByRole("button", { name: "Schedule inspection" }).click();
  await expect(officer.getByText("✓").first()).toBeVisible();
  await officer.goto("/admin/inspections");
  await officer.locator("tr", { hasText: company }).getByRole("button", { name: "Passed" }).click();
  await expect(officer.locator("tr", { hasText: company })).toContainText("passed");
  await visitor.reload();
  await expect(visitor.getByText("L3 · Inspected")).toBeVisible();

  // 8. Academy: finishing modules does not certify; staff do
  await supplier.goto("/academy#cohorts");
  await supplier.getByRole("button", { name: "Register", exact: true }).click();
  await expect(supplier.getByText("You're registered").first()).toBeVisible();
  await supplier.goto("/dashboard/academy");
  const cont = supplier.getByRole("listitem").getByRole("button");
  for (let left = 8; left > 0; left--) {
    await expect(cont).toHaveCount(left);
    await cont.first().click();
  }
  await expect(supplier.getByTestId("assessment-status")).toContainText("final assessment");
  await visitor.reload();
  await expect(visitor.getByText("L3 · Inspected")).toBeVisible();

  await officer.goto("/admin/academy");
  await officer.locator("tr", { hasText: company }).getByRole("button").click();
  await expect(officer.locator("tr", { hasText: company })).toContainText(/ATA-\d{4}-\d{4}/);

  // 9. Level 4, and the certificate downloads
  await visitor.reload();
  await expect(visitor.getByTestId("product-card").getByText("L4 · ATA-Certified")).toBeVisible();
  await supplier.reload();
  const href = await supplier.getByRole("link", { name: /PDF/ }).getAttribute("href");
  const res = await supplier.request.get(href!);
  expect(res.headers()["content-type"]).toBe("application/pdf");
  expect((await visitor.request.get(href!)).status()).toBe(404); // not public
});

test("the officer's request for more information reaches the applicant", async ({ page }) => {
  await login(page, "u-officer");
  await page.goto("/admin/queue");
  const panel = page.locator("section", { hasText: "Paid, Not Yet Approved" });
  await panel.getByRole("button", { name: "Reject", exact: true }).click();
  await page.getByRole("dialog").locator("textarea").fill("The tax document is unreadable.");
  await page.getByRole("dialog").getByRole("button", { name: "Reject" }).click();
  await expect(panel).toHaveCount(0);
  await login(page, "u-buy-3");
  await page.goto("/onboarding");
  await expect(page.getByTestId("officer-note")).toContainText("unreadable");
});

test("an unapproved bank cannot set a mandate or receive deal packs", async ({ page }) => {
  await page.goto("/signup?role=financier");
  await page.getByLabel("Full name").fill("New Banker");
  await page.getByLabel("Company name").fill("Unreviewed Finance Ltd");
  await page.getByLabel("Email").fill("bank@journey.example");
  await page.locator("#su-password").fill("journey-pass-1");
  await page.locator("input[name=accept]").check();
  await page.getByRole("button", { name: "Join Now" }).click();
  await page.waitForURL("**/onboarding");
  await page.goto("/dashboard/financier");
  await expect(page.getByTestId("financier-blocker")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save" })).toHaveCount(0);
});

test("suppliers quoting on one RFQ never see each other", async ({ page }) => {
  await login(page, "u-sup-1");
  await page.goto("/messages/t-2");
  await expect(page.getByTestId("card-quote")).toHaveCount(1);
  expect(await page.content()).not.toContain("Lagoon Cashew");
  await login(page, "u-buy-2");
  await page.goto("/messages/t-2");
  await expect(page.getByTestId("card-quote")).toHaveCount(2); // the buyer compares both
});

test("members can report a thread, save a supplier and request a service", async ({ page }) => {
  await login(page, "u-buy-2");
  await page.goto("/messages/t-1");
  await page.getByTestId("report-thread").click();
  await page.locator("#rep-reason").fill("Pushing me to pay by wire.");
  await page.getByRole("dialog").getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Report sent to the trade desk.")).toBeVisible();

  await page.goto("/supplier/c-sup-2");
  await page.getByRole("button", { name: "Save supplier" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();

  await page.goto("/trade-services");
  await page.getByTestId("request-service-c-svc-1").click();
  await page.locator("#rs-det").fill("One container Douala to Newark in March.");
  await page.getByRole("dialog").getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Request sent to the provider.")).toBeVisible();

  await login(page, "u-desk");
  await page.goto("/admin/reports");
  await expect(page.getByText("Pushing me to pay by wire.")).toBeVisible();
  await login(page, "u-svc-1");
  await page.goto("/dashboard/provider");
  await expect(page.getByText("One container Douala to Newark in March.")).toBeVisible();
});
