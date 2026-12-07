"use client";

import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { RotateCw } from "lucide-react";
import type { ArtworkLayer, Mockup } from "@/lib/types";
import { getArtworkLayers } from "@/lib/artwork";
import { useEditor } from "@/store/editorStore";
import { ProductArt } from "../ProductArt";

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const round4 = (v: number) => Math.round(v * 10000) / 10000;

type DragState =
  | {
      mode: "move";
      id: number;
      layerId: string;
      sx: number;
      sy: number;
      ox: number;
      oy: number;
      rectW: number;
      rectH: number;
    }
  | { mode: "scale"; id: number; layerId: string; cx: number; cy: number; dist: number; os: number }
  | { mode: "rotate"; id: number; layerId: string; cx: number; cy: number; angle: number; or: number };

interface Props {
  mockup: Mockup;
  onPickFile: () => void;
  onDropFile: (file: File) => void;
}

/**
 * Palco do editor: produto + área de impressão (printArea) + composição
 * multiobjeto. Cada camada pode ser arrastada, redimensionada e girada,
 * e a camada ativa recebe as alças de transformação.
 */
export function EditorCanvas({ mockup, onPickFile, onDropFile }: Props) {
  const { artwork, activeLayerId, zoom, stageBg, selectLayer, patchLayer, checkpoint } = useEditor();
  const areaRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [dropActive, setDropActive] = useState(false);

  const pa = mockup.printArea;
  const layers = getArtworkLayers(artwork);

  const startMove = (e: ReactPointerEvent<HTMLDivElement>, layer: ArtworkLayer) => {
    if (e.button !== 0) return;
    const area = areaRef.current;
    if (!area) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    selectLayer(layer.id);
    checkpoint();
    const rect = area.getBoundingClientRect();
    dragRef.current = {
      mode: "move",
      id: e.pointerId,
      layerId: layer.id,
      sx: e.clientX,
      sy: e.clientY,
      ox: layer.x,
      oy: layer.y,
      rectW: rect.width || 1,
      rectH: rect.height || 1,
    };
  };

  const startScale = (e: ReactPointerEvent<HTMLSpanElement>, layer: ArtworkLayer) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const target = e.currentTarget.parentElement;
    if (!target) return;
    const r = target.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
    checkpoint();
    dragRef.current = {
      mode: "scale",
      id: e.pointerId,
      layerId: layer.id,
      cx,
      cy,
      dist: Math.max(dist, 8),
      os: layer.scale,
    };
  };

  const startRotate = (e: ReactPointerEvent<HTMLSpanElement>, layer: ArtworkLayer) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const target = e.currentTarget.parentElement;
    if (!target) return;
    const r = target.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    checkpoint();
    dragRef.current = {
      mode: "rotate",
      id: e.pointerId,
      layerId: layer.id,
      cx,
      cy,
      angle: Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI),
      or: layer.rotation,
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;

    if (d.mode === "move") {
      patchLayer(d.layerId, {
        x: round4(clamp(d.ox + (e.clientX - d.sx) / d.rectW, 0, 1)),
        y: round4(clamp(d.oy + (e.clientY - d.sy) / d.rectH, 0, 1)),
      });
    } else if (d.mode === "scale") {
      const dist = Math.hypot(e.clientX - d.cx, e.clientY - d.cy);
      patchLayer(d.layerId, { scale: round4(clamp(d.os * (dist / d.dist), 0.05, 1.5)) });
    } else {
      const cur = Math.atan2(e.clientY - d.cy, e.clientX - d.cx) * (180 / Math.PI);
      let delta = cur - d.angle;
      delta = ((delta + 180) % 360 + 360) % 360 - 180;
      let rot = d.or + delta;
      rot = ((rot + 180) % 360 + 360) % 360 - 180;
      // Encaixe em 0°/180° nas proximidades.
      if (Math.abs(rot) <= 3) rot = 0;
      else if (Math.abs(Math.abs(rot) - 180) <= 3) rot = rot > 0 ? 180 : -180;
      patchLayer(d.layerId, { rotation: Math.round(rot * 10) / 10 });
    }
  };

  const endDrag = (e: ReactPointerEvent) => {
    if (dragRef.current?.id === e.pointerId) dragRef.current = null;
  };

  return (
    <div
      className="relative flex min-h-[440px] min-w-0 flex-1 items-center justify-center overflow-auto bg-slate-100 p-4 sm:p-6 lg:p-8"
      onDragOver={(e) => {
        e.preventDefault();
        setDropActive(true);
      }}
      onDragLeave={() => setDropActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDropActive(false);
        const file = e.dataTransfer.files?.[0];
        if (file) onDropFile(file);
      }}
    >
      <div
        className="w-full max-w-[520px] shrink-0 origin-center transition-transform duration-100"
        style={{ transform: `scale(${zoom})` }}
      >
        <div
          data-testid="editor-stage"
          className={`relative aspect-square w-full overflow-hidden rounded-2xl shadow-2xl ring-1 ${
            dropActive ? "ring-4 ring-violet-500" : "ring-slate-900/10"
          } ${stageBg === "transparent" ? "bg-checker" : ""}`}
          style={stageBg === "transparent" ? undefined : { backgroundColor: stageBg }}
        >
          <ProductArt mockup={mockup} showIcon={false} />
          <div
            ref={areaRef}
            data-testid="print-area"
            className="absolute border-2 border-dashed border-violet-500/80"
            style={{
              left: `${pa.x * 100}%`,
              top: `${pa.y * 100}%`,
              width: `${pa.width * 100}%`,
              height: `${pa.height * 100}%`,
            }}
          >
            <span className="pointer-events-none absolute left-1 top-1 z-10 rounded bg-violet-600/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
              {pa.widthCm}×{pa.heightCm} cm
            </span>
            {layers.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wide text-white drop-shadow-sm">
                  Nenhuma imagem aplicada
                </p>
                <button
                  type="button"
                  onClick={onPickFile}
                  data-testid="empty-upload-button"
                  className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-violet-700 shadow hover:bg-violet-50"
                >
                  Enviar imagem
                </button>
              </div>
            ) : (
              layers.map((layer, index) => {
                const active = layer.id === activeLayerId;
                return (
                  <div
                    key={layer.id}
                    data-testid={index === 0 ? "artwork" : "artwork-layer"}
                    data-layer-id={layer.id}
                    data-active={active ? "true" : undefined}
                    onPointerDown={(e) => startMove(e, layer)}
                    onPointerMove={onPointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    className={`absolute touch-none select-none ${
                      active ? "cursor-move" : "cursor-pointer"
                    }`}
                    style={{
                      left: `${layer.x * 100}%`,
                      top: `${layer.y * 100}%`,
                      width: `${layer.scale * 100}%`,
                      transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                      zIndex: index + 1,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- data URL do usuário, não otimizável */}
                    <img
                      src={layer.src}
                      alt={layer.fileName}
                      draggable={false}
                      className="block w-full select-none"
                    />
                    {active ? (
                      <>
                        <span className="pointer-events-none absolute inset-0 ring-1 ring-violet-500/70" />
                        <span
                          role="button"
                          tabIndex={-1}
                          aria-label="Redimensionar arte"
                          data-testid="scale-handle"
                          onPointerDown={(e) => startScale(e, layer)}
                          className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-white bg-violet-600 shadow"
                        />
                        <span
                          role="button"
                          tabIndex={-1}
                          aria-label="Girar arte"
                          data-testid="rotate-handle"
                          onPointerDown={(e) => startRotate(e, layer)}
                          className="absolute -top-6 left-1/2 flex h-5 w-5 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border-2 border-white bg-violet-600 text-white shadow"
                        >
                          <RotateCw className="h-2.5 w-2.5" />
                        </span>
                      </>
                    ) : (
                      <span className="pointer-events-none absolute inset-0 ring-1 ring-violet-400/30" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
