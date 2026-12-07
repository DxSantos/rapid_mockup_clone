"use client";

import { useState } from "react";
import {
  Box,
  BookMarked,
  Crosshair,
  Download,
  Film,
  Images,
  Layers,
  Link2,
  Maximize2,
  Plus,
  RotateCw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import type { Mockup } from "@/lib/types";
import { canvasArtwork, getArtworkLayers } from "@/lib/artwork";
import { useEditor } from "@/store/editorStore";
import { useScenes } from "@/store/sceneStore";

interface Props {
  mockup: Mockup;
  error: string | null;
  /** Aviso de sucesso da última exportação/link. */
  notice: string | null;
  /** Rótulo da exportação em andamento (null = nenhuma). */
  exporting: string | null;
  /** Lado do PNG 2D em pixels (1080/2048/3840). */
  pngSize: number;
  onPngSizeChange: (size: number) => void;
  /** Duração do vídeo em segundos. */
  mp4Seconds: number;
  onMp4SecondsChange: (seconds: number) => void;
  /** Largura alvo do vídeo em pixels. */
  mp4Width: number;
  onMp4WidthChange: (width: number) => void;
  /** Validade do link 3D em dias (0 = permanente). */
  shareValidity: number;
  onShareValidityChange: (days: number) => void;
  onPickFile: () => void;
  /** Adiciona um novo objeto (camada) à composição. */
  onAddLayer: () => void;
  onRemove: () => void;
  onExportPNG: () => void;
  onExportMP4: () => void;
  onExportGLB: () => void;
  onShareLink: () => void;
}

/** Opções de fundo do palco. */
const STAGE_BACKGROUNDS: Array<{ value: string; label: string }> = [
  { value: "#ffffff", label: "Branco" },
  { value: "#f1f5f9", label: "Cinza claro" },
  { value: "#0f172a", label: "Preto" },
  { value: "#ede9fe", label: "Violeta claro" },
  { value: "transparent", label: "Transparente" },
];

/**
 * Painel direito do editor: composição multiobjeto (camadas), upload da arte,
 * ajustes de posição/escala/rotação, cenas reutilizáveis e exportações.
 */
export function EditorPanel({
  mockup,
  error,
  notice,
  exporting,
  pngSize,
  onPngSizeChange,
  mp4Seconds,
  onMp4SecondsChange,
  mp4Width,
  onMp4WidthChange,
  shareValidity,
  onShareValidityChange,
  onPickFile,
  onAddLayer,
  onRemove,
  onExportPNG,
  onExportMP4,
  onExportGLB,
  onShareLink,
}: Props) {
  const {
    artwork,
    activeLayerId,
    patchArtwork,
    checkpoint,
    stageBg,
    setStageBg,
    selectLayer,
    removeLayer,
    hydrate,
  } = useEditor();
  const scenes = useScenes((s) => s.scenes);
  const saveScene = useScenes((s) => s.saveScene);
  const removeScene = useScenes((s) => s.removeScene);
  const [sceneName, setSceneName] = useState("");
  const [sceneNotice, setSceneNotice] = useState<string | null>(null);

  const pa = mockup.printArea;
  const layers = getArtworkLayers(artwork);
  const activeLayer = layers.find((layer) => layer.id === activeLayerId) ?? layers[0] ?? null;
  const mockupScenes = scenes.filter((scene) => scene.mockupId === mockup.id);

  // Ajusta a arte para ocupar toda a área de impressão mantendo proporção.
  const handleFit = () => {
    if (!activeLayer) return;
    checkpoint();
    const areaAspect = pa.widthCm / pa.heightCm;
    const imgAspect = activeLayer.w / activeLayer.h;
    // scale é relativo à largura da área: limita pela dimensão mais restritiva.
    const scale = Math.min(1, imgAspect / areaAspect);
    patchArtwork({
      scale: Math.max(0.05, scale),
      x: 0.5,
      y: 0.5,
      rotation: 0,
    });
  };

  const handleCenter = () => {
    if (!activeLayer) return;
    checkpoint();
    patchArtwork({ x: 0.5, y: 0.5 });
  };

  const handleRotate90 = () => {
    if (!activeLayer) return;
    checkpoint();
    patchArtwork({ rotation: (activeLayer.rotation + 90) % 360 });
  };

  const handleSaveScene = () => {
    if (layers.length === 0) return;
    const name = sceneName.trim() || `${mockup.name} — cena`;
    saveScene({ name, mockupId: mockup.id, layers, stageBg });
    setSceneName("");
    setSceneNotice(`Cena "${name}" salva na biblioteca.`);
  };

  const handleApplyScene = (id: string) => {
    const scene = mockupScenes.find((item) => item.id === id);
    if (!scene) return;
    hydrate(canvasArtwork(scene.layers), scene.stageBg);
    setSceneNotice(`Cena "${scene.name}" aplicada.`);
  };

  const sliderRow = (
    label: string,
    value: number,
    min: number,
    max: number,
    step: number,
    suffix: string,
    onChange: (v: number) => void,
    testid: string,
  ) => (
    <label className="block">
      <span className="flex items-center justify-between text-xs font-semibold text-slate-500">
        {label}
        <span className="tabular-nums text-slate-700">
          {value}
          {suffix}
        </span>
      </span>
      <input
        type="range"
        data-testid={testid}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={!activeLayer}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1.5 w-full accent-violet-600 disabled:opacity-40"
      />
    </label>
  );

  return (
    <aside className="flex w-full shrink-0 flex-col gap-6 overflow-y-auto border-t border-slate-200 bg-white p-5 lg:w-72 lg:border-l lg:border-t-0 xl:w-80">
      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Imagem da arte</h3>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={onPickFile}
            data-testid="upload-button"
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700"
          >
            <Upload className="h-4 w-4" />
            {artwork ? "Substituir" : "Enviar imagem"}
          </button>
          {artwork && (
            <button
              type="button"
              onClick={onRemove}
              data-testid="remove-artwork"
              aria-label="Remover imagem"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-rose-200 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-400">PNG, JPG ou WEBP · até 10 MB · arraste também para o palco</p>
        {activeLayer && (
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- miniatura em data URL do usuário */}
            <img src={activeLayer.src} alt="" className="h-10 w-10 rounded-lg border border-slate-200 object-cover" />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-700">{activeLayer.fileName}</p>
              <p className="text-[11px] text-slate-400">
                {activeLayer.w}×{activeLayer.h}px
              </p>
            </div>
          </div>
        )}
        {error && (
          <p data-testid="upload-error" className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
            {error}
          </p>
        )}
      </section>

      <section data-testid="layers-section">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
            <Layers className="h-3.5 w-3.5" /> Objetos ({layers.length})
          </h3>
          <button
            type="button"
            onClick={onAddLayer}
            data-testid="add-layer"
            className="flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2 text-[11px] font-bold text-violet-700 transition hover:bg-violet-50"
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar
          </button>
        </div>
        {layers.length === 0 ? (
          <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-400">
            Adicione imagens para compor a cena. Cada objeto pode ser movido, redimensionado e girado.
          </p>
        ) : (
          <ul className="mt-3 space-y-1.5" data-testid="layer-list">
            {layers.map((layer, index) => {
              const selected = layer.id === activeLayer?.id;
              return (
                <li key={layer.id} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => selectLayer(layer.id)}
                    data-testid={`layer-select-${index}`}
                    aria-pressed={selected}
                    className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition ${
                      selected
                        ? "border-violet-300 bg-violet-50 text-violet-800"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- miniatura em data URL do usuário */}
                    <img src={layer.src} alt="" className="h-7 w-7 shrink-0 rounded border border-slate-200 object-cover" />
                    <span className="min-w-0 flex-1 truncate text-xs font-bold">{layer.fileName}</span>
                    <span className="shrink-0 text-[10px] font-bold uppercase text-slate-400">#{index + 1}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLayer(layer.id)}
                    data-testid={`layer-remove-${index}`}
                    aria-label={`Remover ${layer.fileName}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Transformar</h3>
        <div className="mt-3 space-y-4">
          {sliderRow(
            "Tamanho",
            Math.round((activeLayer?.scale ?? 1) * 100),
            5,
            150,
            1,
            "%",
            (v) => patchArtwork({ scale: v / 100 }),
            "scale-slider",
          )}
          {sliderRow(
            "Rotação",
            Math.round(activeLayer?.rotation ?? 0),
            -180,
            180,
            1,
            "°",
            (v) => patchArtwork({ rotation: v }),
            "rotation-slider",
          )}
          {sliderRow(
            "Posição X",
            Math.round((activeLayer?.x ?? 0.5) * 100),
            0,
            100,
            1,
            "%",
            (v) => patchArtwork({ x: v / 100 }),
            "x-slider",
          )}
          {sliderRow(
            "Posição Y",
            Math.round((activeLayer?.y ?? 0.5) * 100),
            0,
            100,
            1,
            "%",
            (v) => patchArtwork({ y: v / 100 }),
            "y-slider",
          )}
        </div>
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Ações rápidas</h3>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCenter}
            disabled={!activeLayer}
            data-testid="center-button"
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            <Crosshair className="h-3.5 w-3.5" /> Centralizar
          </button>
          <button
            type="button"
            onClick={handleFit}
            disabled={!activeLayer}
            data-testid="fit-button"
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            <Maximize2 className="h-3.5 w-3.5" /> Ajustar
          </button>
          <button
            type="button"
            onClick={handleRotate90}
            disabled={!activeLayer}
            data-testid="rotate90-button"
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            <RotateCw className="h-3.5 w-3.5" /> Girar 90°
          </button>
          <button
            type="button"
            onClick={onPickFile}
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            <Images className="h-3.5 w-3.5" /> Arquivo
          </button>
        </div>
      </section>

      <section data-testid="scenes-section">
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
          <BookMarked className="h-3.5 w-3.5" /> Cenas salvas
        </h3>
        <div className="mt-3 flex gap-2">
          <input
            value={sceneName}
            onChange={(e) => setSceneName(e.target.value)}
            placeholder="Nome da cena"
            aria-label="Nome da cena"
            data-testid="scene-name"
            className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-700 outline-none focus:border-violet-300 focus:bg-white"
          />
          <button
            type="button"
            onClick={handleSaveScene}
            disabled={layers.length === 0}
            data-testid="scene-save"
            className="flex h-9 items-center gap-1 rounded-lg bg-violet-600 px-3 text-[11px] font-bold text-white transition hover:bg-violet-700 disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" /> Salvar
          </button>
        </div>
        {mockupScenes.length === 0 ? (
          <p className="mt-2 text-xs text-slate-400">Salve a composição atual para reutilizá-la depois.</p>
        ) : (
          <ul className="mt-2 space-y-1.5" data-testid="scene-list">
            {mockupScenes.map((scene, index) => (
              <li key={scene.id} className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleApplyScene(scene.id)}
                  data-testid={`scene-apply-${index}`}
                  className="min-w-0 flex-1 truncate rounded-lg border border-slate-200 px-2 py-1.5 text-left text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  {scene.name}
                  <span className="ml-1 text-[10px] font-semibold text-slate-400">
                    · {scene.layers.length} obj
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => removeScene(scene.id)}
                  data-testid={`scene-remove-${index}`}
                  aria-label={`Remover cena ${scene.name}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {sceneNotice && (
          <p data-testid="scene-notice" className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
            {sceneNotice}
          </p>
        )}
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Fundo do palco</h3>
        <div className="mt-3 flex flex-wrap gap-2" data-testid="stage-bg-options">
          {STAGE_BACKGROUNDS.map((bg) => (
            <button
              key={bg.value}
              type="button"
              onClick={() => setStageBg(bg.value)}
              aria-label={bg.label}
              title={bg.label}
              data-testid={`stage-bg-${bg.value}`}
              className={`h-9 w-9 rounded-xl border-2 transition ${
                stageBg === bg.value
                  ? "border-violet-600 ring-2 ring-violet-200"
                  : "border-slate-200 hover:border-slate-300"
              } ${bg.value === "transparent" ? "bg-checker" : ""}`}
              style={bg.value === "transparent" ? undefined : { backgroundColor: bg.value }}
            />
          ))}
          <label
            className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
            title="Cor personalizada"
          >
            <input
              type="color"
              aria-label="Cor personalizada do fundo"
              data-testid="stage-bg-custom"
              value={stageBg === "transparent" ? "#ffffff" : stageBg}
              onChange={(e) => setStageBg(e.target.value)}
              className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            Personalizada
          </label>
        </div>
      </section>

      <section>
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Exportar</h3>
        <div className="mt-3 space-y-2 text-xs">
          <label className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-500">PNG</span>
            <select
              data-testid="png-size"
              value={pngSize}
              onChange={(e) => onPngSizeChange(Number(e.target.value))}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700"
            >
              <option value={1080}>1080 × 1080</option>
              <option value={2048}>2K · 2048</option>
              <option value={3840}>4K · 3840</option>
            </select>
          </label>
          <label className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-500">Vídeo · duração</span>
            <select
              data-testid="mp4-seconds"
              value={mp4Seconds}
              onChange={(e) => onMp4SecondsChange(Number(e.target.value))}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700"
            >
              <option value={3}>3 segundos</option>
              <option value={5}>5 segundos</option>
              <option value={8}>8 segundos</option>
            </select>
          </label>
          <label className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-500">Vídeo · resolução</span>
            <select
              data-testid="mp4-width"
              value={mp4Width}
              onChange={(e) => onMp4WidthChange(Number(e.target.value))}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700"
            >
              <option value={1280}>720p</option>
              <option value={1920}>1080p</option>
              <option value={2560}>2K</option>
              <option value={3840}>4K</option>
            </select>
          </label>
          <label className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-500">Link · validade</span>
            <select
              data-testid="share-validity"
              value={shareValidity}
              onChange={(e) => onShareValidityChange(Number(e.target.value))}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700"
            >
              <option value={0}>Nunca expira</option>
              <option value={7}>7 dias</option>
              <option value={30}>30 dias</option>
              <option value={90}>90 dias</option>
            </select>
          </label>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportPNG}
            disabled={exporting !== null}
            data-testid="export-png"
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" /> PNG
          </button>
          <button
            type="button"
            onClick={onExportMP4}
            disabled={exporting !== null}
            data-testid="export-mp4"
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            <Film className="h-3.5 w-3.5" /> MP4
          </button>
          <button
            type="button"
            onClick={onExportGLB}
            disabled={exporting !== null}
            data-testid="export-glb"
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            <Box className="h-3.5 w-3.5" /> GLB
          </button>
          <button
            type="button"
            onClick={onShareLink}
            disabled={exporting !== null}
            data-testid="share-link"
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            <Link2 className="h-3.5 w-3.5" /> Link 3D
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          PNG em alta resolução, vídeo 360°, modelo 3D (glTF) e link de visualização.
        </p>
        {exporting && (
          <p
            data-testid="export-progress"
            className="mt-2 animate-pulse rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700"
          >
            Gerando {exporting}…
          </p>
        )}
        {notice && (
          <p
            data-testid="export-notice"
            className="mt-2 break-all rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"
          >
            {notice}
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Área de impressão</h3>
        <p className="mt-2 text-sm font-semibold text-slate-700">
          {pa.widthCm} × {pa.heightCm} cm
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          A composição é aplicada somente dentro desta região, respeitando os limites de impressão do produto.
        </p>
      </section>
    </aside>
  );
}
