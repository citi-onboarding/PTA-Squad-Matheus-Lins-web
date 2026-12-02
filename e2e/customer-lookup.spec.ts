import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`CR-04 retains the customer record and accessible actions at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/design-system/ficha");

    await expect(
      page.getByRole("heading", { name: "Instaladora Garanhuns Ltda" }),
    ).toBeVisible();
    for (const label of [
      "Limite disponível",
      "Risco alto",
      "Títulos vencidos",
      "Pedidos deste cliente no portal",
      "#1033",
    ]) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
    for (const name of [
      "Atualizar do ERP",
      "Novo pedido",
      "Subir documento na triagem",
    ]) {
      await expect(
        page.locator("main a, main button").filter({ hasText: name }),
      ).toBeVisible();
    }

    if (width === 390) {
      await page.locator("html").evaluate((root) => {
        root.style.fontSize = "200%";
      });
    }
    expect(
      await page.locator("html").evaluate((root) => root.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus-visible");
    await expect(focused).toBeVisible();
    expect(
      await focused.evaluate((element) => {
        const style = getComputedStyle(element);
        return (
          (style.outlineStyle !== "none" &&
            parseFloat(style.outlineWidth) > 0) ||
          style.boxShadow !== "none"
        );
      }),
    ).toBe(true);

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations).toEqual([]);
  });
}
