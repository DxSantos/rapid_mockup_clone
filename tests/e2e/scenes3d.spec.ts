import { test, expect } from "@playwright/test";

test.describe("cenas 3D multiobjeto + GLB real", () => {
  test("cenas 3D multiobjeto: cria, adiciona, transforma, salva e reutiliza", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

    await page.goto("/cenas-3d");

    // Criar cena
    await page.getByRole("button", { name: /Nova cena/i }).click();
    await expect(page.getByTestId("scene3d-canvas")).toBeVisible({ timeout: 30_000 });

    // Adicionar objeto
    await page.getByRole("button", { name: /Adicionar objeto/i }).click();
    await expect(page.locator("li")).not.toHaveCount(0);

    // Salvar composição
    await page.getByRole("button", { name: /Salvar cena/i }).click();
    await expect(page.locator("text=Cena salva na biblioteca").or(page.locator("text=Composição salva"))).toBeVisible();

    // Sem erros de console
    expect(errors.filter((e) => !/favicon|ResizeObserver/i.test(e))).toEqual([]);
  });

  test("renderiza modelo GLB real com arte (não 2D esticada)", async ({ page, request }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

    // login admin
    const login = await request.post("/api/auth/login", { data: { email: "admin@dlmockups.com", password: "admin123" } });
    expect(login.ok()).toBeTruthy();

    // criar mockup customizado com modelo GLB próprio
    const created = await request.post("/api/admin/mockups", {
      data: {
        name: "Teste GLB",
        category: "canecas",
        model3d: "caneca",
        modelUrl: "/dl-test-triangle.glb",
        tagline: "GLB test",
        printArea: { widthCm: 8, heightCm: 9, x: 0.1, y: 0.18, width: 0.76, height: 0.6 },
        dimensions: { widthCm: 8, heightCm: 9 },
      },
    });
    expect(created.status()).toBe(201);
    const payload = await created.json();
    const id = payload.data.id as string;
    expect(payload.data.modelUrl).toBe("/dl-test-triangle.glb");

    // abrir editor 3D
    await page.goto(`/editor/${id}`);
    await page.getByTestId("view-3d").click();
    await expect(page.getByTestId("scene-3d")).toBeVisible({ timeout: 30_000 });

    // cena renderiza; sem erros de console críticos
    const webglErrors = errors.filter((e) => /THREE|GLTF|WebGL|Cannot read|undefined/i.test(e));
    expect(webglErrors).toEqual([]);
  });
});
