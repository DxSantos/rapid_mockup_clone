import { test, expect } from "@playwright/test";

test.describe("navegação e biblioteca", () => {
  test("dashboard carrega com navegação principal e sem overflow", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Apresente seus produtos/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Todos os Mockups/i }).first()).toBeVisible();
    const noOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    );
    expect(noOverflow).toBe(true);
  });

  test("biblioteca abre categoria e exibe catálogo", async ({ page }) => {
    await page.goto("/biblioteca");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const cards = page.getByRole("button", { name: /Personalizar/i });
    await expect(cards.first()).toBeVisible({ timeout: 15_000 });
    expect(await cards.count()).toBeGreaterThan(0);

    await page.goto("/biblioteca?categoria=canecas");
    await expect(page.getByRole("heading", { name: "Canecas", exact: true })).toBeVisible();
    await expect(cards.first()).toBeVisible({ timeout: 15_000 });
    expect(await cards.count()).toBeGreaterThan(0);
  });

  test("página inexistente responde 404", async ({ page }) => {
    const response = await page.goto("/rota-que-nao-existe");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /Não conseguimos encontrar/i })).toBeVisible();
  });
});
