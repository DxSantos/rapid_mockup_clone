import { test, expect } from "@playwright/test";

const ADMIN = { email: "admin@dlmockups.com", password: "admin123" };
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

async function loginAdmin(page: import("@playwright/test").Page): Promise<void> {
  await page.goto("/entrar");
  await page.getByTestId("auth-email").fill(ADMIN.email);
  await page.getByTestId("auth-password").fill(ADMIN.password);
  await page.getByTestId("auth-submit").click();
  await expect(page).toHaveURL(/\/$/, { timeout: 20_000 });
}

test.describe("planos e limites", () => {
  test("limite configurado no admin é aplicado na cota de exportação", async ({ request, playwright }) => {
    const login = await request.post("/api/auth/login", { data: ADMIN });
    expect(login.ok()).toBeTruthy();

    const before = await request.get("/api/admin/plans");
    const beforeData = (await before.json()) as {
      data: { limits: { free: { exports: number; projects: number } } };
    };
    const original = beforeData.data.limits.free;

    const free = await playwright.request.newContext({ baseURL: BASE_URL });
    try {
      const email = `free-${Date.now()}-${Math.floor(Math.random() * 1000)}@teste.com`;
      const register = await free.post("/api/auth/register", {
        data: { name: "Usuário Free", email, password: "senha-free-123" },
      });
      expect(register.status()).toBe(201);

      const patch = await request.patch("/api/admin/plans", {
        data: { id: "free", exports: 1, projects: 2 },
      });
      expect(patch.ok()).toBeTruthy();

      const publicPlans = await request.get("/api/plans");
      const publicData = (await publicPlans.json()) as { data: { free: { exports: number } } };
      expect(publicData.data.free.exports).toBe(1);

      const first = await free.post("/api/exports", { data: { format: "png" } });
      expect(first.ok()).toBeTruthy();

      const second = await free.post("/api/exports", { data: { format: "png" } });
      expect(second.status()).toBe(429);
      const secondData = (await second.json()) as { error: string };
      expect(secondData.error).toContain("Limite de 1 exportações");
    } finally {
      await request.patch("/api/admin/plans", {
        data: { id: "free", exports: original.exports, projects: original.projects },
      });
      await free.dispose();
    }
  });

  test("UI edita limites, persiste e lista exportações recentes", async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/admin");
    await page.getByTestId("admin-tab-plans").click();
    await expect(page.getByTestId("admin-plans")).toBeVisible();

    const exportsInput = page.getByTestId("admin-plan-free-exports");
    const projectsInput = page.getByTestId("admin-plan-free-projects");
    const originalExports = await exportsInput.inputValue();
    const originalProjects = await projectsInput.inputValue();

    await exportsInput.fill("7");
    await projectsInput.fill("9");
    await page.getByTestId("admin-plans-save").click();
    await expect(page.getByTestId("admin-plans-notice")).toContainText("Limites dos planos atualizados");

    // Recarrega para confirmar a persistência no servidor.
    await page.reload();
    await page.getByTestId("admin-tab-plans").click();
    await expect(page.getByTestId("admin-plan-free-exports")).toHaveValue("7");
    await expect(page.getByTestId("admin-plan-free-projects")).toHaveValue("9");

    await expect(page.getByTestId("admin-exports-table")).toBeVisible();

    // Restaura os valores originais para não afetar outras baterias.
    await page.getByTestId("admin-plan-free-exports").fill(originalExports);
    await page.getByTestId("admin-plan-free-projects").fill(originalProjects);
    await page.getByTestId("admin-plans-save").click();
    await expect(page.getByTestId("admin-plans-notice")).toContainText("Limites dos planos atualizados");
  });
});
