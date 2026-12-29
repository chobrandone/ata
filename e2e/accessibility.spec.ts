import { expect, test } from "@playwright/test";

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("replaces motion with static content", async ({ page }) => {
    await page.goto("/");
    // The trade network is shown still: no travelling dots
    await expect(page.getByRole("img", { name: /trade network/i })).toBeVisible();
    await expect(page.locator(".net-dot").first()).toBeHidden();
    // Marquee and word reveal do not animate
    const marquee = page.locator(".animate-marquee").first();
    expect(await marquee.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    const word = page.locator(".word-in").first();
    expect(Number.parseFloat(await word.evaluate((el) => getComputedStyle(el).animationDuration))).toBeLessThan(0.01);
    // Revealed sections are not shifted
    await page.mouse.wheel(0, 1200);
    const card = page.locator("[data-reveal]").nth(2);
    await expect(card).toHaveAttribute("data-shown", "");
    expect(await card.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  });
});

test("cover animation: goods travel along the routes", async ({ page }) => {
  await page.goto("/");
  const dot = page.locator(".net-dot").first();
  const at = () => dot.evaluate((el) => getComputedStyle(el).offsetDistance);
  await expect.poll(at).not.toBe("0%");
  const first = await at();
  await expect.poll(at).not.toBe(first);
});

test("hero headline is visibly painted", async ({ page }) => {
  await page.goto("/");
  const word = page.locator("h1 .word-in").first();
  await expect(word).toBeVisible();
  const style = await word.evaluate((el) => { const cs = getComputedStyle(el); return { color: cs.color, clip: cs.backgroundClip || cs.webkitBackgroundClip, image: cs.backgroundImage }; });
  // Either a solid colour, or transparent text with its own gradient (never transparent with nothing behind it)
  expect(style.color !== "rgba(0, 0, 0, 0)" || (style.clip === "text" && style.image.includes("gradient"))).toBeTruthy();
});

test("keyboard: skip link first, menus reachable, visible focus", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: /skip to content/i });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();

  await page.goto("/");
  await page.setViewportSize({ width: 1440, height: 900 });
  const trigger = page.getByRole("button", { name: "Marketplace" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: /Supplier Directory/ }).first()).toBeVisible();
  const outline = await trigger.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe("none");
});

test("every image-like element has a text alternative and controls have names", async ({ page }) => {
  for (const path of ["/", "/marketplace", "/membership"]) {
    await page.goto(path);
    const unnamedButtons = await page.locator("button:visible").evaluateAll((els) =>
      els.filter((b) => !(b.textContent?.trim() || b.getAttribute("aria-label") || b.getAttribute("aria-labelledby"))).length,
    );
    expect(unnamedButtons, `${path}: unnamed buttons`).toBe(0);
    const svgsWithoutAlt = await page.locator("svg[role=img]").evaluateAll((els) => els.filter((s) => !s.getAttribute("aria-label")).length);
    expect(svgsWithoutAlt, `${path}: svg role=img without label`).toBe(0);
  }
});
