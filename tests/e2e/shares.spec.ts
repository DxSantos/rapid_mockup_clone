import { test, expect } from "@playwright/test";

const ART = {
  src: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  fileName: "arte.png",
  x: 0.5,
  y: 0.5,
  scale: 0.8,
  rotation: 0,
  w: 1,
  h: 1,
};

test.describe("links 3D no servidor", () => {
  test("link publicado abre em outro navegador e no editor", async ({ page }) => {
    const name = `Share E2E ${Date.now()}`;
    const login = await page.request.post("/api/auth/login", {
      data: { email: "admin@dlmockups.com", password: "admin123" },
    });
    expect(login.ok()).toBeTruthy();

    const created = await page.request.post("/api/shares", {
      data: { mockupId: "caneca-coffee", name, artwork: ART, stageBg: "transparent", validityDays: 7 },
    });
    expect(created.status()).toBe(201);
    const payload = (await created.json()) as { data: { token: string; expiresAt: string | null } };
    const token = payload.data.token;
    expect(payload.data.expiresAt).toBeTruthy();

    const publicGet = await page.request.get(`/api/shares/${token}`);
    expect(publicGet.ok()).toBeTruthy();
    const publicPayload = (await publicGet.json()) as { data: { expiresAt: string | null } };
    expect(publicPayload.data.expiresAt).toBe(payload.data.expiresAt);

    await page.goto(`/compartilhar/${token}`);
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(page.getByTestId("scene-3d")).toBeVisible({ timeout: 30_000 });

    const editorLink = page.getByRole("link", { name: /Abrir no editor/i });
    await expect(editorLink).toHaveAttribute("href", new RegExp(`compartilhar=${token}`));
    await editorLink.click();
    await expect(page).toHaveURL(new RegExp(`compartilhar=${token}`));
    await expect(page.getByTestId("editor-stage")).toBeVisible();
    await expect(page.getByTestId("project-name")).toHaveValue(name);

    await page.request.delete(`/api/shares/${token}`);
  });

  test("token inexistente mostra estado inválido", async ({ page }) => {
    await page.goto("/compartilhar/token-que-nao-existe");
    await expect(page.getByRole("heading", { name: /Link inválido ou expirado/i })).toBeVisible();
  });

  test("validade inválida é rejeitada e link permanente não expira", async ({ request }) => {
    const bad = await request.post("/api/shares", {
      data: { mockupId: "caneca-coffee", name: "Validade inválida", artwork: ART, validityDays: 15 },
    });
    expect(bad.status()).toBe(400);

    const permanent = await request.post("/api/shares", {
      data: { mockupId: "caneca-coffee", name: "Link permanente", artwork: ART, validityDays: 0 },
    });
    expect(permanent.status()).toBe(201);
    const payload = (await permanent.json()) as { data: { token: string; expiresAt: string | null } };
    expect(payload.data.expiresAt).toBeNull();
  });

  test("link local expirado é rejeitado no visualizador", async ({ page }) => {
    const token = "abc123expirado";
    await page.addInitScript((expiredToken) => {
      const share = {
        mockupId: "caneca-coffee",
        name: "Link antigo",
        artwork: null,
        stageBg: "transparent",
        createdAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
        expiresAt: new Date(Date.now() - 86_400_000).toISOString(),
      };
      window.localStorage.setItem(
        "dl-mockups-shares",
        JSON.stringify({ state: { shares: { [expiredToken]: share } }, version: 0 }),
      );
    }, token);
    await page.goto(`/compartilhar/${token}`);
    await expect(page.getByRole("heading", { name: /Link inválido ou expirado/i })).toBeVisible();
  });
});
