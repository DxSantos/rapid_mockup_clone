import { test, expect } from "@playwright/test";

// PNG 1×1 transparente, suficiente para exercitar upload e composição.
const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const image = (name: string) => ({ name, mimeType: "image/png", buffer: PNG_1PX });

test.describe("composição multiobjeto e cenas", () => {
  test("adiciona, move, salva composição e reutiliza cena", async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto("/editor/caneca-coffee");
    await page.getByTestId("artwork-input").setInputFiles(image("arte-a.png"));
    await expect(page.getByTestId("artwork")).toBeVisible();

    // Adiciona um segundo objeto à composição.
    await page.getByTestId("add-layer").click();
    await page.getByTestId("artwork-input").setInputFiles(image("arte-b.png"));
    await expect(page.getByTestId("artwork-layer")).toBeVisible();
    await expect(page.getByTestId("layers-section")).toContainText("Objetos (2)");

    // Seleciona o primeiro objeto e aplica uma transformação.
    await page.getByTestId("layer-select-0").click();
    await expect(page.getByTestId("layer-select-0")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("x-slider").focus();
    await page.keyboard.press("ArrowRight");

    // Salva a composição como cena reutilizável.
    await page.getByTestId("scene-name").fill("Cena E2E");
    await page.getByTestId("scene-save").click();
    await expect(page.getByTestId("scene-notice")).toContainText("salva");
    await expect(page.getByTestId("scene-list")).toContainText("Cena E2E");

    // Salva o projeto (composição persistida).
    await page.getByTestId("project-name").fill("Composição E2E");
    await page.getByTestId("save-button").click();
    await expect(page.getByTestId("save-button")).toContainText("Salvo!");
    await page.waitForURL(/projeto=/, { timeout: 20_000 });

    // Recarrega: composição e biblioteca de cenas devem persistir.
    await page.reload();
    await expect(page.getByTestId("artwork-layer")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("scene-list")).toContainText("Cena E2E", { timeout: 20_000 });

    // Remove um objeto da composição.
    await page.getByTestId("layer-remove-1").click();
    await expect(page.getByTestId("artwork-layer")).toHaveCount(0);

    // Reaplica a cena salva, restaurando os dois objetos.
    await page.getByTestId("scene-apply-0").click();
    await expect(page.getByTestId("artwork-layer")).toBeVisible();
    await expect(page.getByTestId("layers-section")).toContainText("Objetos (2)");

    expect(errors).toEqual([]);
  });

  test("composição multiobjeto aparece na cena 3D", async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto("/editor/caneca-coffee");
    await page.getByTestId("artwork-input").setInputFiles(image("arte-a.png"));
    await page.getByTestId("add-layer").click();
    await page.getByTestId("artwork-input").setInputFiles(image("arte-b.png"));
    await expect(page.getByTestId("layers-section")).toContainText("Objetos (2)");

    await page.getByTestId("view-3d").click();
    await expect(page.getByTestId("scene-3d")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("view-2d").click();
    await expect(page.getByTestId("artwork")).toBeVisible();

    expect(errors).toEqual([]);
  });
});
