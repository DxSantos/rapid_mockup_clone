import { test, expect, type APIRequestContext } from "@playwright/test";

const ADMIN = { email: "admin@dlmockups.com", password: "admin123" };

async function loginAdmin(request: APIRequestContext): Promise<void> {
  const response = await request.post("/api/auth/login", { data: ADMIN });
  expect(response.ok()).toBeTruthy();
}

function suffix(): string {
  return `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

test.describe("catálogo administrativo", () => {
  test("API cria, edita, lista e remove mockup e categoria", async ({ request }) => {
    await loginAdmin(request);
    const tag = suffix();
    const categoryName = `Categoria API ${tag}`;

    const category = await request.post("/api/admin/categories", { data: { name: categoryName } });
    expect(category.status()).toBe(201);
    const categoryData = (await category.json()) as { data: { id: string; name: string } };
    expect(categoryData.data.name).toBe(categoryName);

    const created = await request.post("/api/admin/mockups", {
      data: {
        name: `Caneca API ${tag}`,
        category: categoryData.data.id,
        badge: "premium",
        tagline: "Criada via API",
        model3d: "caneca",
        preview: { from: "#eef2ff", to: "#ddd6fe", icon: "Coffee" },
        printArea: { widthCm: 8, heightCm: 9, x: 0.1, y: 0.1, width: 0.8, height: 0.7 },
        dimensions: { widthCm: 8, heightCm: 9.5, depthCm: 8 },
        textures: "ceramica, brilho",
        materials: "Cerâmica",
      },
    });
    expect(created.status()).toBe(201);
    const mockup = (await created.json()) as { data: { id: string; name: string; printArea: { widthCm: number } } };
    expect(mockup.data.name).toContain("Caneca API");
    expect(mockup.data.printArea.widthCm).toBe(8);

    // O catálogo público passa a incluir o item criado.
    const catalog = await request.get("/api/catalog");
    const catalogData = (await catalog.json()) as { data: { mockups: Array<{ id: string; name: string }> } };
    expect(catalogData.data.mockups.some((item) => item.id === mockup.data.id)).toBeTruthy();

    const updated = await request.patch(`/api/admin/mockups/${mockup.data.id}`, {
      data: { name: `Caneca API Editada ${tag}` },
    });
    expect(updated.ok()).toBeTruthy();
    const updatedData = (await updated.json()) as { data: { name: string; printArea: { heightCm: number } } };
    expect(updatedData.data.name).toContain("Editada");
    // Campos não enviados são preservados.
    expect(updatedData.data.printArea.heightCm).toBe(9);

    const removed = await request.delete(`/api/admin/mockups/${mockup.data.id}`);
    expect(removed.ok()).toBeTruthy();
    const removedData = (await removed.json()) as { data: { mode: string } };
    expect(removedData.data.mode).toBe("removed");

    const removedCategory = await request.delete(`/api/admin/categories/${categoryData.data.id}`);
    expect(removedCategory.ok()).toBeTruthy();
  });

  test("mockup base pode ser ocultado e restaurado", async ({ request }) => {
    await loginAdmin(request);
    const baseId = "caneca-coffee";

    try {
      const hidden = await request.delete(`/api/admin/mockups/${baseId}`);
      expect(hidden.ok()).toBeTruthy();
      const hiddenData = (await hidden.json()) as { data: { mode: string } };
      expect(hiddenData.data.mode).toBe("hidden");

      const catalog = await request.get("/api/catalog");
      const catalogData = (await catalog.json()) as { data: { mockups: Array<{ id: string }> } };
      expect(catalogData.data.mockups.some((item) => item.id === baseId)).toBe(false);

      const restore = await request.patch(`/api/admin/mockups/${baseId}`, { data: { restore: true } });
      expect(restore.ok()).toBeTruthy();

      const restored = await request.get("/api/catalog");
      const restoredData = (await restored.json()) as { data: { mockups: Array<{ id: string }> } };
      expect(restoredData.data.mockups.some((item) => item.id === baseId)).toBe(true);
    } finally {
      await request.patch(`/api/admin/mockups/${baseId}`, { data: { restore: true } });
    }
  });

  test("UI cadastra categoria e mockup, publica na biblioteca e edita", async ({ page }) => {
    const tag = suffix();
    const categoryName = `Categoria UI ${tag}`;
    const mockupName = `Caneca UI ${tag}`;
    const editedName = `Caneca UI Editada ${tag}`;

    await page.goto("/entrar");
    await page.getByTestId("auth-email").fill(ADMIN.email);
    await page.getByTestId("auth-password").fill(ADMIN.password);
    await page.getByTestId("auth-submit").click();
    await expect(page).toHaveURL(/\/$/, { timeout: 20_000 });

    await page.goto("/admin");
    await page.getByTestId("admin-tab-catalog").click();
    await expect(page.getByTestId("admin-catalog")).toBeVisible();

    await page.getByTestId("admin-category-name").fill(categoryName);
    await page.getByTestId("admin-category-save").click();
    await expect(page.getByTestId("admin-catalog-notice")).toContainText("Categoria criada");
    await expect(page.getByTestId("admin-catalog").getByText(categoryName).first()).toBeVisible();

    await page.getByTestId("admin-new-mockup").click();
    await page.getByTestId("admin-mockup-name").fill(mockupName);
    await page.getByTestId("admin-mockup-category").selectOption({ label: categoryName });
    await page.getByTestId("admin-mockup-badge").selectOption("premium");
    await page.getByTestId("admin-mockup-tagline").fill("Produto criado no painel");
    await page.getByTestId("admin-mockup-model").selectOption("caneca");
    await page.getByTestId("admin-mockup-save").click();
    await expect(page.getByTestId("admin-catalog-notice")).toContainText("cadastrado");
    await expect(page.getByTestId("admin-catalog-table").getByText(mockupName)).toBeVisible();

    // O item aparece imediatamente na biblioteca pública.
    await page.goto("/biblioteca");
    await expect(page.getByText(mockupName, { exact: true })).toBeVisible();

    // Edição pelo painel reflete no catálogo.
    await page.goto("/admin");
    await page.getByTestId("admin-tab-catalog").click();
    await page.getByRole("button", { name: `Editar ${mockupName}` }).click();
    await page.getByTestId("admin-mockup-name").fill(editedName);
    await page.getByTestId("admin-mockup-save").click();
    await expect(page.getByTestId("admin-catalog-notice")).toContainText("atualizado");
    await page.goto("/biblioteca");
    await expect(page.getByText(editedName, { exact: true })).toBeVisible();

    // Limpeza: exclui o mockup e a categoria criados.
    await page.goto("/admin");
    await page.getByTestId("admin-tab-catalog").click();
    await page.getByRole("button", { name: `Excluir ${editedName}` }).click();
    await expect(page.getByTestId("admin-catalog-notice")).toContainText("excluído");
    await page.getByRole("button", { name: `Remover ${categoryName}` }).click();
    await expect(page.getByTestId("admin-catalog-notice")).toContainText("Categoria removida");
  });
});
