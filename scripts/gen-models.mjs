// Gera modelos 3D (GLB) próprios a partir de prompts de texto usando a API da
// Meshy (text-to-3d) e salva em `public/models/`. Conteúdo 100% novo (nada é
// copiado de terceiros).
//
// Uso (PowerShell):
//   $env:MESHY_API_KEY="msy_xxx"; node scripts/gen-models.mjs
//
// Opcional: gere apenas alguns itens:
//   node scripts/gen-models.mjs caneca camiseta
//
// Referência da API: https://docs.meshy.ai/api-text-to-3d

import { promises as fs } from "node:fs";
import path from "node:path";

const API = "https://api.meshy.ai/openapi/v2/text-to-3d";
const KEY = process.env.MESHY_API_KEY;
const OUT_DIR = path.join(process.cwd(), "public", "models");

if (!KEY) {
  console.error("Defina MESHY_API_KEY (ex.: $env:MESHY_API_KEY=\"msy_...\").");
  process.exit(1);
}

/** Produtos do catálogo → prompt de geração. */
const MODELS = [
  { file: "caneca.glb", prompt: "A plain white glossy ceramic coffee mug, smooth cylindrical body, rounded D-shaped handle on the right, hollow interior, no text, no logo, studio product, PBR, clean topology" },
  { file: "camiseta.glb", prompt: "A plain white cotton short-sleeve t-shirt, laid flat, front view, smooth fabric with soft wrinkles, no print, no text, no logo, PBR" },
  { file: "garrafa.glb", prompt: "A plain white stainless steel insulated water bottle with a screw cap, smooth metal surface, no text, no logo, PBR" },
  { file: "copo.glb", prompt: "A plain white ceramic small cup with a handle, smooth glossy surface, no text, no logo, PBR" },
  { file: "caixa.glb", prompt: "A plain white rigid gift box with a lid, matte paper surface, no text, no logo, PBR" },
  { file: "agenda.glb", prompt: "A plain cream hardcover notebook, closed, with an elastic band, no text, no logo, PBR" },
  { file: "almofada.glb", prompt: "A plain white square throw pillow, soft fabric, slightly squashed, no text, no logo, PBR" },
  { file: "quadro.glb", prompt: "A plain white picture frame with a blank white poster inside, thin frame, no text, no logo, PBR" },
  { file: "chaveiro.glb", prompt: "A blank white rectangular acrylic keychain with a silver ring, no text, no logo, PBR" },
  { file: "kit.glb", prompt: "A set of blank white personalized products arranged together: a ceramic mug, a notebook and a folded t-shirt, no text, no logo, PBR" },
];

async function api(pathname, init) {
  const res = await fetch(`${API}${pathname}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Meshy ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : {};
}

/** Cria a tarefa de preview e espera concluir; devolve a URL do GLB. */
async function generateGLB(prompt) {
  const created = await api("", {
    method: "POST",
    body: JSON.stringify({
      mode: "preview",
      prompt,
      art_style: "realistic",
      should_remesh: true,
      target_polycount: 60000,
    }),
  });
  const id = created.result ?? created.id;
  if (!id) throw new Error("Tarefa sem id.");

  for (let i = 0; i < 180; i++) {
    const task = await api(`/${id}`);
    const status = task.status;
    if (status === "SUCCEEDED") {
      const url = task.model_urls?.glb;
      if (!url) throw new Error("Tarefa concluída sem model_urls.glb");
      return url;
    }
    if (status === "FAILED" || status === "CANCELED") {
      throw new Error(`Tarefa ${status}: ${task.task_error?.message ?? ""}`);
    }
    // progresso aproximado
    process.stdout.write(`\r  ${id} ${status} ${task.progress ?? 0}%   `);
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error("Tempo esgotado aguardando a tarefa.");
}

async function download(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(path.join(OUT_DIR, file), buf);
  return buf.length;
}

/** Conjunto inicial (economiza créditos): os 3 produtos principais. */
const DEFAULT_FILES = ["caneca.glb", "camiseta.glb", "garrafa.glb"];

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const only = process.argv.slice(2);
  const list = only.length
    ? only.includes("all")
      ? MODELS
      : MODELS.filter((m) => only.includes(m.file.replace(".glb", "")))
    : MODELS.filter((m) => DEFAULT_FILES.includes(m.file));
  console.log(`Gerando ${list.length} modelo(s): ${list.map((m) => m.file).join(", ")}`);
  console.log("(para gerar todos: node scripts/gen-models.mjs all)\n");

  for (const model of list) {
    console.log(`\n▶ Gerando ${model.file}…`);
    try {
      const url = await generateGLB(model.prompt);
      const bytes = await download(url, model.file);
      console.log(`\n✓ ${model.file} (${(bytes / 1024 / 1024).toFixed(1)} MB)`);
    } catch (err) {
      console.error(`\n✗ ${model.file}: ${err instanceof Error ? err.message : err}`);
    }
  }
  console.log("\nPronto. Agora rode: node scripts/wire-models.mjs");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
