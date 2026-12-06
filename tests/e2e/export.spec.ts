import { test, expect } from "@playwright/test";
import { statSync } from "node:fs";

// PNG 1×1 transparente, suficiente para exercitar upload e composição.
const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("editor, exportação e responsividade", () => {
  test("upload, ajustes, salvamento e PNG em 1080 e 4K", async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto("/editor/caneca-coffee");
    await page.getByTestId("artwork-input").setInputFiles({
      name: "arte-teste.png",
      mimeType: "image/png",
      buffer: PNG_1PX,
    });
    await expect(page.getByTestId("artwork")).toBeVisible();

    // Ajustes rápidos e sliders (teclado altera o range nativo).
    await page.getByTestId("center-button").click();
    await page.getByTestId("rotate90-button").click();
    await page.getByTestId("scale-slider").focus();
    await page.keyboard.press("ArrowLeft");
    await page.getByTestId("x-slider").focus();
    await page.keyboard.press("ArrowRight");
    await page.getByTestId("y-slider").focus();
    await page.keyboard.press("ArrowUp");

    // Ida e volta ao 3D.
    await page.getByTestId("view-3d").click();
    await expect(page.getByTestId("scene-3d")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("view-2d").click();

    // Salvar projeto local.
    await page.getByTestId("project-name").fill("Projeto Exportação E2E");
    await page.getByTestId("save-button").click();
    await expect(page.getByTestId("save-button")).toContainText("Salvo!");

    // PNG 1080.
    await page.getByTestId("png-size").selectOption("1080");
    const smallDownload = page.waitForEvent("download");
    await page.getByTestId("export-png").click();
    const small = await smallDownload;
    expect(small.suggestedFilename()).toContain("mockup-1080.png");
    const smallPath = await small.path();
    expect(smallPath).not.toBeNull();
    const smallSize = statSync(smallPath as string).size;
    expect(smallSize).toBeGreaterThan(5_000);

    // PNG 4K é maior que o 1080.
    await page.getByTestId("png-size").selectOption("3840");
    const bigDownload = page.waitForEvent("download");
    await page.getByTestId("export-png").click();
    const big = await bigDownload;
    expect(big.suggestedFilename()).toContain("mockup-3840.png");
    const bigPath = await big.path();
    expect(bigPath).not.toBeNull();
    expect(statSync(bigPath as string).size).toBeGreaterThan(smallSize);

    expect(errors).toEqual([]);
  });

  test("exporta vídeo MP4 configurável", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/editor/caneca-coffee");
    await page.getByTestId("artwork-input").setInputFiles({
      name: "arte-video.png",
      mimeType: "image/png",
      buffer: PNG_1PX,
    });
    await expect(page.getByTestId("artwork")).toBeVisible();

    await page.getByTestId("mp4-seconds").selectOption("3");
    await page.getByTestId("mp4-width").selectOption("1280");
    const downloadPromise = page.waitForEvent("download");
    await page.getByTestId("export-mp4").click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain("1280p-3s");
    const path = await download.path();
    expect(path).not.toBeNull();
    expect(statSync(path as string).size).toBeGreaterThan(50_000);
  });

  test("editor em 390px não tem overflow horizontal", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/editor/caneca-coffee");
    await expect(page.getByTestId("editor-stage")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
  });
});
