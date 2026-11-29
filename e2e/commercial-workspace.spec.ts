import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("CW-01 renders the approved Midnight Radiance canvas", async ({
  page,
}) => {
  await page.goto("/design-system");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(21, 7, 43)",
  );
});

test("CW-05 keeps focus visible with reduced motion and increased text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/design-system");
  await page.locator("html").evaluate((root) => {
    root.style.fontSize = "200%";
  });
  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  await expect(focused).toBeVisible();
  expect(
    await focused.evaluate((element) => {
      const style = getComputedStyle(element);
      return (
        (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) ||
        style.boxShadow !== "none"
      );
    }),
  ).toBe(true);

  expect(
    await page.locator("html").evaluate((root) => root.scrollWidth),
  ).toBeLessThanOrEqual(390);

  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations).toEqual([]);
});
