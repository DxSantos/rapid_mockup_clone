import { test, expect } from "@playwright/test";

test.describe("editor 2D e 3D", () => {
  test("alterna entre palco 2D e cena 3D sem erros de console", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto("/editor/caneca-bebida");
    await expect(page.getByTestId("editor-stage")).toBeVisible();

    await page.getByTestId("view-3d").click();
    await expect(page.getByTestId("scene-3d")).toBeVisible({ timeout: 30_000 });

    await page.getByTestId("view-2d").click();
    await expect(page.getByTestId("editor-stage")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("editor novo lista produtos do catálogo", async ({ page }) => {
    await page.goto("/editor/novo");
    await expect(page.getByRole("heading", { name: "Escolha um mockup" })).toBeVisible();
    expect(await page.locator('a[href^="/editor/"]').count()).toBeGreaterThan(0);
  });
});
