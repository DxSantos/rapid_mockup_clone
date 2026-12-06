import { test, expect } from "@playwright/test";

test.describe("projetos na nuvem", () => {
  test("API autenticada cria, lista e remove projeto", async ({ request }) => {
    const login = await request.post("/api/auth/login", {
      data: { email: "admin@dlmockups.com", password: "admin123" },
    });
    expect(login.ok()).toBeTruthy();

    const created = await request.post("/api/projects", {
      data: { name: "Projeto API E2E", mockupId: "caneca-coffee" },
    });
    expect(created.status()).toBe(201);
    const payload = (await created.json()) as { data: { id: string; name: string } };
    expect(payload.data.name).toBe("Projeto API E2E");

    const list = await request.get("/api/projects");
    const listPayload = (await list.json()) as { data: Array<{ id: string }> };
    expect(listPayload.data.some((project) => project.id === payload.data.id)).toBe(true);

    const removed = await request.delete(`/api/projects/${payload.data.id}`);
    expect(removed.ok()).toBeTruthy();

    const after = await request.get("/api/projects");
    const afterPayload = (await after.json()) as { data: Array<{ id: string }> };
    expect(afterPayload.data.some((project) => project.id === payload.data.id)).toBe(false);
  });

  test("página de projetos lista item da nuvem e abre no editor", async ({ page }) => {
    const name = `Projeto Nuvem ${Date.now()}`;
    const login = await page.request.post("/api/auth/login", {
      data: { email: "ana@studio.com", password: "demo1234" },
    });
    expect(login.ok()).toBeTruthy();

    const created = await page.request.post("/api/projects", {
      data: { name, mockupId: "caneca-coffee" },
    });
    expect(created.status()).toBe(201);
    const payload = (await created.json()) as { data: { id: string } };

    await page.goto("/projetos");
    await expect(page.getByTestId("cloud-projects")).toBeVisible();
    await expect(page.getByText(name)).toBeVisible();

    const link = page.locator(`a[href*="projeto=cloud_${payload.data.id}"]`);
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(new RegExp(`projeto=cloud_${payload.data.id}`));
    await expect(page.getByTestId("editor-stage")).toBeVisible();

    await page.request.delete(`/api/projects/${payload.data.id}`);
  });
});
