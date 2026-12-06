import { test, expect } from "@playwright/test";

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}@teste.com`;
}

test.describe("recuperação de senha e perfil", () => {
  test("API: pedido, redefinição e uso único do token", async ({ request }) => {
    const email = uniqueEmail("api-reset");
    const register = await request.post("/api/auth/register", {
      data: { name: "API Reset", email, password: "senha-inicial1" },
    });
    expect(register.status()).toBe(201);

    const forgot = await request.post("/api/auth/forgot", { data: { email } });
    expect(forgot.ok()).toBeTruthy();
    const payload = (await forgot.json()) as { data: { resetToken: string | null; expiresAt: string | null } };
    expect(payload.data.resetToken).toBeTruthy();
    expect(payload.data.expiresAt).toBeTruthy();
    const token = payload.data.resetToken as string;

    const reset = await request.post("/api/auth/reset", {
      data: { token, password: "senha-redefinida1" },
    });
    expect(reset.ok()).toBeTruthy();

    // O mesmo token não pode ser reutilizado.
    const reuse = await request.post("/api/auth/reset", {
      data: { token, password: "outra-senha123" },
    });
    expect(reuse.status()).toBe(410);

    const login = await request.post("/api/auth/login", {
      data: { email, password: "senha-redefinida1" },
    });
    expect(login.ok()).toBeTruthy();
  });

  test("UI: pedir link, redefinir e entrar com a nova senha", async ({ page }) => {
    const email = uniqueEmail("ui-reset");
    const register = await page.request.post("/api/auth/register", {
      data: { name: "UI Reset", email, password: "senha-inicial1" },
    });
    expect(register.status()).toBe(201);

    await page.goto("/recuperar-senha");
    await page.getByTestId("forgot-email").fill(email);
    await page.getByTestId("forgot-submit").click();
    await expect(page.getByTestId("forgot-message")).toBeVisible();

    await page.getByTestId("forgot-reset-link").click();
    await expect(page).toHaveURL(/\/redefinir-senha\?token=/);
    await page.getByTestId("reset-password").fill("senha-nova123");
    await page.getByTestId("reset-confirm").fill("senha-nova123");
    await page.getByTestId("reset-submit").click();
    await expect(page.getByTestId("reset-message")).toBeVisible();

    // Encerra a sessão antiga para validar o login com a nova senha.
    await page.context().clearCookies();
    await page.goto("/entrar");
    await page.getByTestId("auth-email").fill(email);
    await page.getByTestId("auth-password").fill("senha-nova123");
    await page.getByTestId("auth-submit").click();
    await expect(page).toHaveURL(/\/$/, { timeout: 20_000 });
  });

  test("UI: editar perfil e trocar senha em Minha Conta", async ({ page }) => {
    const email = uniqueEmail("ui-profile");

    await page.goto("/criar-conta");
    await page.getByTestId("auth-name").fill("Perfil Original");
    await page.getByTestId("auth-email").fill(email);
    await page.getByTestId("auth-password").fill("senha-inicial1");
    await page.getByTestId("auth-submit").click();
    await expect(page).toHaveURL(/\/$/, { timeout: 20_000 });

    await page.goto("/conta");
    await page.getByTestId("edit-profile").click();
    await page.getByTestId("profile-name").fill("Perfil Atualizado");
    await page.getByTestId("profile-current-password").fill("senha-inicial1");
    await page.getByTestId("profile-new-password").fill("senha-trocada1");
    await page.getByTestId("profile-save").click();
    await expect(page.getByTestId("profile-feedback")).toContainText("Perfil atualizado");
    await expect(page.getByRole("heading", { name: "Perfil Atualizado" })).toBeVisible();

    await page.getByRole("button", { name: /Sair da conta/i }).click();
    await expect(page).toHaveURL(/\/entrar/, { timeout: 20_000 });

    await page.getByTestId("auth-email").fill(email);
    await page.getByTestId("auth-password").fill("senha-trocada1");
    await page.getByTestId("auth-submit").click();
    await expect(page).toHaveURL(/\/$/, { timeout: 20_000 });

    await page.goto("/conta");
    await expect(page.getByRole("heading", { name: "Perfil Atualizado" })).toBeVisible();
  });

  test("senha atual errada não permite troca", async ({ page }) => {
    const email = uniqueEmail("ui-wrong");
    await page.request.post("/api/auth/register", {
      data: { name: "Senha Errada", email, password: "senha-inicial1" },
    });

    await page.goto("/conta");
    await page.getByTestId("edit-profile").click();
    await page.getByTestId("profile-current-password").fill("senha-errada");
    await page.getByTestId("profile-new-password").fill("senha-trocada1");
    await page.getByTestId("profile-save").click();
    await expect(page.getByTestId("profile-feedback")).toContainText("Senha atual incorreta");
  });
});
