import { test, expect } from "@playwright/test";

test.describe("autenticação e administração", () => {
  test("rota administrativa exige sessão", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/entrar\?next=/);
    await expect(page.getByTestId("auth-submit")).toBeVisible();
  });

  test("login admin abre o painel e logout encerra a sessão", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByTestId("auth-email").fill("admin@dlmockups.com");
    await page.getByTestId("auth-password").fill("admin123");
    await page.getByTestId("auth-submit").click();
    await expect(page).toHaveURL(/\/$/, { timeout: 20_000 });

    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Painel da plataforma" })).toBeVisible();
    await expect(page.getByTestId("admin-users-table")).toBeVisible();
    await expect(page.getByRole("cell", { name: "admin@dlmockups.com" })).toBeVisible();

    await page.goto("/conta");
    await page.getByRole("button", { name: /Sair da conta/i }).click();
    await expect(page).toHaveURL(/\/entrar/, { timeout: 20_000 });
  });

  test("credenciais inválidas mostram erro", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByTestId("auth-email").fill("admin@dlmockups.com");
    await page.getByTestId("auth-password").fill("senha-errada");
    await page.getByTestId("auth-submit").click();
    await expect(page.getByTestId("auth-error")).toBeVisible();
  });

  test("API expõe estado anônimo", async ({ request }) => {
    const response = await request.get("/api/auth/me");
    expect(response.ok()).toBeTruthy();
    expect(await response.json()).toEqual({ ok: true, data: null });
  });
});
