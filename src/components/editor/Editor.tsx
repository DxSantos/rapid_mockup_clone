"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Redo2, Save, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import type { Mockup } from "@/lib/types";
import { newLayerId } from "@/lib/artwork";
import { ImageValidationError, readArtworkImage } from "@/lib/image";
import { copyText } from "@/lib/clipboard";
import { downloadBlob, downloadDataUrl, fileSlug, renderStagePNG } from "@/lib/exportImage";
import {
  createCloudProject,
  createCloudShare,
  fetchSession,
  getCloudProject,
  getCloudShare,
  registerCloudExport,
  updateCloudProject,
  type SessionUser,
} from "@/lib/apiClient";
import { PLANS, useApp } from "@/store/appStore";
import { useShare, type SharePayload } from "@/store/shareStore";
import { useEditor } from "@/store/editorStore";
import { MockupScene, type SceneHandle } from "../three/MockupScene";
import { EditorCanvas } from "./EditorCanvas";
import { EditorPanel } from "./EditorPanel";

interface Props {
  mockup: Mockup;
}

/**
 * Editor de mockup: aplica uma arte sobre a área de impressão do produto
 * com arraste/escala/rotação, desfazer/refazer, zoom e salvamento do projeto.
 */
export function Editor({ mockup }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectId = searchParams.get("projeto");
  const shareToken = searchParams.get("compartilhar");

  const projects = useApp((s) => s.projects);
  const addProject = useApp((s) => s.addProject);
  const updateProject = useApp((s) => s.updateProject);
  const registerExport = useApp((s) => s.registerExport);
  const setUsage = useApp((s) => s.setUsage);
  const setUser = useApp((s) => s.setUser);
  const planId = useApp((s) => s.user.plan);
  const plan = PLANS.find((p) => p.id === planId) ?? PLANS[0];
  const shares = useShare((s) => s.shares);
  const createShare = useShare((s) => s.createShare);
  const cacheShare = useShare((s) => s.cacheShare);
  const {
    artwork,
    activeLayerId,
    setArtwork,
    addLayer,
    removeLayer,
    undo,
    redo,
    past,
    future,
    zoom,
    setZoom,
    stageBg,
    viewMode,
    setViewMode,
    hydrate,
    reset,
  } = useEditor();

  const [projectName, setProjectName] = useState(`${mockup.name} — Meu projeto`);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);
  const [pngSize, setPngSize] = useState(2048);
  const [mp4Seconds, setMp4Seconds] = useState(4);
  const [mp4Width, setMp4Width] = useState(1920);
  const [shareValidity, setShareValidity] = useState(0);
  const [shareReady, setShareReady] = useState(false);
  const [session, setSession] = useState<SessionUser | null>(null);
  const hydratedKeyRef = useRef<string | null>(null);
  const cloudIdRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const addModeRef = useRef(false);
  const savedTimerRef = useRef<number | undefined>(undefined);
  const sceneRef = useRef<SceneHandle | null>(null);

  // Garante que o store de links esteja reidratado antes de ler ?compartilhar=.
  useEffect(() => {
    let alive = true;
    const markReady = () => {
      if (alive) setShareReady(true);
    };
    Promise.resolve(useShare.persist.rehydrate()).then(markReady, markReady);
    return () => {
      alive = false;
    };
  }, []);

  // Sincroniza a sessão do servidor com o store local: plano, papel e cota.
  useEffect(() => {
    let alive = true;
    Promise.resolve(useApp.persist.rehydrate())
      .catch(() => undefined)
      .then(() => fetchSession())
      .then((current) => {
        if (!alive || !current) return;
        setSession(current);
        setUsage({ exportsThisMonth: current.exportsThisMonth });
        setUser({ name: current.name, email: current.email, plan: current.plan, role: current.role });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [setUsage, setUser]);

  // Idempotente: zera o editor ao trocar de mockup, carrega um projeto
  // existente (?projeto=) ou um link 3D (?compartilhar=). A "chave" evita
  // reexecução no double-invoke do Strict Mode e em re-renders disparados
  // por mudanças em `projects`/`shares`.
  useEffect(() => {
    const key = `${mockup.id}|${projectId ?? ""}|${shareToken ?? ""}`;
    if (hydratedKeyRef.current === key) return;

    // Link 3D: espera o store reidratar e carrega o estado compartilhado.
    if (shareToken) {
      if (!shareReady) {
        hydratedKeyRef.current = null;
        return;
      }
      const share = shares[shareToken];
      if (share) {
        if (share.mockupId === mockup.id) {
          hydratedKeyRef.current = key;
          if (share.expiresAt && new Date(share.expiresAt).getTime() <= Date.now()) {
            setError("Este link 3D expirou.");
            reset();
            return;
          }
          setProjectName(share.name);
          hydrate(share.artwork ?? null, share.stageBg);
          return;
        }
        // Link de outro produto: cai no fluxo normal abaixo.
      } else {
        // Fora do cache local: busca o link publicado no servidor.
        hydratedKeyRef.current = key;
        let cancelled = false;
        getCloudShare(shareToken)
          .then((remote) => {
            if (cancelled) return;
            if (remote.mockupId !== mockup.id) {
              setError("Este link 3D pertence a outro mockup.");
              return;
            }
            cacheShare(shareToken, {
              mockupId: remote.mockupId,
              name: remote.name,
              artwork: remote.artwork,
              stageBg: remote.stageBg,
              createdAt: remote.createdAt,
              expiresAt: remote.expiresAt ?? null,
            });
            setProjectName(remote.name);
            hydrate(remote.artwork ?? null, remote.stageBg);
          })
          .catch(() => {
            if (!cancelled) setError("Link 3D não encontrado ou expirado.");
          });
        return () => {
          cancelled = true;
        };
      }
    }

    // Projeto salvo na nuvem: busca o registro na API e hidrata o editor.
    if (projectId?.startsWith("cloud_")) {
      hydratedKeyRef.current = key;
      let cancelled = false;
      getCloudProject(projectId.slice("cloud_".length))
        .then((project) => {
          if (cancelled) return;
          cloudIdRef.current = project.id;
          setProjectName(project.name);
          hydrate(project.artwork ?? null, project.stageBg);
        })
        .catch(() => {
          if (!cancelled) setError("Projeto na nuvem não encontrado ou sessão expirada.");
        });
      return () => {
        cancelled = true;
      };
    }

    if (projectId) {
      const project = projects.find((p) => p.id === projectId);
      // Projeto pode ainda não estar reidratado (localStorage é assíncrono):
      // não marca a chave para tentar de novo no próximo render.
      if (!project) {
        hydratedKeyRef.current = null;
        return;
      }
      hydratedKeyRef.current = key;
      cloudIdRef.current = null;
      setProjectName(project.name);
      hydrate(project.artwork ?? null, project.stageBg);
      return;
    }

    hydratedKeyRef.current = key;
    cloudIdRef.current = null;
    reset();
  }, [mockup.id, projectId, shareToken, shareReady, projects, shares, hydrate, reset, cacheShare]);

  // Atalhos: Ctrl+Z desfazer, Ctrl+Shift+Z / Ctrl+Y refazer, Ctrl+S salvar.
  const handleSaveRef = useRef<() => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && key === "y") {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && key === "s") {
        e.preventDefault();
        handleSaveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  useEffect(() => () => window.clearTimeout(savedTimerRef.current), []);

  const pickFile = useCallback((mode: "replace" | "add" = "replace") => {
    addModeRef.current = mode === "add";
    inputRef.current?.click();
  }, []);

  const handleFile = useCallback(
    async (file: File | undefined, append = false) => {
      if (!file) return;
      setError(null);
      try {
        const { src, fileName, width, height } = await readArtworkImage(file);
        // Encaixe inicial: centralizado e contido na área de impressão.
        const areaAspect = mockup.printArea.widthCm / mockup.printArea.heightCm;
        const imgAspect = width / height;
        const fit = Math.max(0.05, Math.min(1, imgAspect / areaAspect));
        const layer = {
          id: newLayerId(),
          src,
          fileName,
          x: 0.5,
          y: 0.5,
          scale: fit,
          rotation: 0,
          w: width,
          h: height,
        };
        if (append) addLayer(layer);
        else setArtwork(layer);
      } catch (err) {
        setError(err instanceof ImageValidationError ? err.message : "Não foi possível carregar a imagem.");
      }
    },
    [mockup, setArtwork, addLayer],
  );

  const handleRemove = useCallback(() => {
    if (activeLayerId) removeLayer(activeLayerId);
    else setArtwork(null);
    setError(null);
  }, [activeLayerId, removeLayer, setArtwork]);

  const handleSave = useCallback(async () => {
    if (!artwork) {
      setError("Envie uma imagem antes de salvar o projeto.");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const name = projectName.trim() || `${mockup.name} — Meu projeto`;
    const isCloudProject = Boolean(projectId?.startsWith("cloud_"));

    if (projectId && !isCloudProject) {
      updateProject(projectId, { name, mockupId: mockup.id, updatedAt: today, artwork, stageBg });
    } else if (!projectId) {
      if (projects.length >= plan.projectsLimit) {
        setError(`Seu plano permite até ${plan.projectsLimit} projetos. Faça upgrade para continuar.`);
        return;
      }
      const id = `prj-${Date.now()}`;
      addProject({ id, name, mockupId: mockup.id, updatedAt: today, favorite: false, artwork, stageBg });
      // Passa a editar o projeto recém-criado: a mudança de `?projeto=`
      // dispara o efeito de hidratação com a arte recém-salva.
      router.replace(`/editor/${mockup.id}?projeto=${id}`);
    }

    setError(null);
    setSaved(true);
    window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setSaved(false), 2200);

    // Sincroniza com o servidor quando há sessão autenticada.
    if (!session) return;
    const cloudId = cloudIdRef.current ?? (isCloudProject ? projectId!.slice("cloud_".length) : null);
    try {
      if (cloudId) {
        await updateCloudProject(cloudId, { name, artwork, stageBg });
      } else {
        const created = await createCloudProject({ name, mockupId: mockup.id, artwork, stageBg });
        cloudIdRef.current = created.id;
      }
      setNotice("Projeto salvo na nuvem.");
    } catch {
      setNotice("Projeto salvo localmente; não foi possível sincronizar com a nuvem.");
    }
  }, [artwork, stageBg, projectName, mockup, projectId, projects, plan, addProject, updateProject, router, session]);

  useEffect(() => {
    handleSaveRef.current = handleSave;
  }, [handleSave]);

  /** Espera a cena 3D montar e expor a API de exportação. */
  const waitForScene = useCallback(async (): Promise<SceneHandle> => {
    const deadline = Date.now() + 8000;
    while (Date.now() < deadline) {
      const scene = sceneRef.current;
      if (scene) return scene;
      await new Promise((resolve) => window.setTimeout(resolve, 60));
    }
    throw new Error("A cena 3D ainda não está carregada. Tente novamente.");
  }, []);

  /** Consome uma exportação do limite mensal; avisa quando esgotado. */
  const consumeExportQuota = useCallback(
    (format: "png" | "mp4" | "glb") => {
      if (!registerExport(plan.exportsLimit)) {
        setError(`Seu plano permite ${plan.exportsLimit} exportações por mês. Faça upgrade para continuar.`);
        return false;
      }
      if (session) void registerCloudExport(format, mockup.id);
      return true;
    },
    [registerExport, plan.exportsLimit, session, mockup.id],
  );

  const handleExportPNG = useCallback(async () => {
    if (exporting || !consumeExportQuota("png")) return;
    setExporting("PNG");
    setError(null);
    setNotice(null);
    try {
      let dataUrl: string | null;
      if (viewMode === "2d") {
        const stage = document.querySelector<HTMLElement>('[data-testid="editor-stage"]');
        if (!stage) throw new Error("Palco indisponível.");
        dataUrl = await renderStagePNG(stage, mockup, artwork, pngSize);
      } else {
        const scene = await waitForScene();
        dataUrl = scene.capturePNG(Math.max(1, pngSize / 1000));
      }
      if (!dataUrl) throw new Error("Não foi possível gerar o PNG.");
      downloadDataUrl(dataUrl, `${fileSlug(mockup.name)}-mockup-${pngSize}.png`);
      setNotice(`PNG ${pngSize}px exportado com sucesso.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao exportar o PNG.");
    } finally {
      setExporting(null);
    }
  }, [exporting, consumeExportQuota, viewMode, mockup, artwork, waitForScene, pngSize]);

  const handleExportMP4 = useCallback(async () => {
    if (exporting || !consumeExportQuota("mp4")) return;
    setExporting("MP4");
    setError(null);
    setNotice(null);
    try {
      setViewMode("3d");
      const scene = await waitForScene();
      const blob = await scene.recordTurntable(mp4Seconds, mp4Width);
      const extension = blob.type.includes("mp4") ? "mp4" : "webm";
      downloadBlob(blob, `${fileSlug(mockup.name)}-360-${mp4Width}p-${mp4Seconds}s.${extension}`);
      setNotice(`Vídeo ${extension.toUpperCase()} (${mp4Seconds}s) exportado com sucesso.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao exportar o vídeo.");
    } finally {
      setExporting(null);
    }
  }, [exporting, consumeExportQuota, setViewMode, waitForScene, mockup, mp4Seconds, mp4Width]);

  const handleExportGLB = useCallback(async () => {
    if (exporting || !consumeExportQuota("glb")) return;
    setExporting("GLB");
    setError(null);
    setNotice(null);
    try {
      setViewMode("3d");
      const scene = await waitForScene();
      const blob = await scene.exportGLB();
      downloadBlob(blob, `${fileSlug(mockup.name)}.glb`);
      setNotice("GLB (glTF) exportado com sucesso.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao exportar o GLB.");
    } finally {
      setExporting(null);
    }
  }, [exporting, consumeExportQuota, setViewMode, waitForScene, mockup]);

  const handleShareLink = useCallback(async () => {
    if (exporting) return;
    setError(null);
    setNotice(null);
    const payload: SharePayload = {
      mockupId: mockup.id,
      name: projectName.trim() || `${mockup.name} — Meu projeto`,
      artwork,
      stageBg,
      createdAt: new Date().toISOString(),
      expiresAt: shareValidity > 0 ? new Date(Date.now() + shareValidity * 86_400_000).toISOString() : null,
    };
    try {
      let token: string;
      let published = false;
      if (session) {
        try {
          const remote = await createCloudShare({
            mockupId: payload.mockupId,
            name: payload.name,
            artwork: payload.artwork,
            stageBg: payload.stageBg,
            validityDays: shareValidity,
          });
          token = remote.token;
          published = true;
          payload.expiresAt = remote.expiresAt ?? null;
          cacheShare(token, payload);
        } catch {
          token = createShare(payload);
        }
      } else {
        token = createShare(payload);
      }
      const url = `${window.location.origin}/compartilhar/${token}`;
      if (session) void registerCloudExport("link", mockup.id);
      const copied = await copyText(url);
      const prefix = published ? "Link 3D publicado e copiado" : "Link 3D copiado";
      const validity = shareValidity > 0 ? ` (válido por ${shareValidity} dias)` : "";
      setNotice(copied ? `${prefix}${validity} para a área de transferência.` : `Link 3D: ${url}`);
    } catch {
      setError("Não foi possível gerar o link 3D.");
    }
  }, [exporting, createShare, cacheShare, mockup, projectName, artwork, stageBg, session, shareValidity]);

  return (
    <div className="flex h-[calc(100vh-5rem)] flex-col overflow-hidden">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        data-testid="artwork-input"
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0], addModeRef.current);
          e.target.value = "";
        }}
      />

      {/* Toolbar superior */}
      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:px-6">
        <Link
          href="/biblioteca"
          aria-label="Voltar à biblioteca"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-slate-900">{mockup.name}</p>
          <p className="truncate text-xs text-slate-400">{mockup.tagline}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            data-testid="undo-button"
            aria-label="Desfazer"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            data-testid="redo-button"
            aria-label="Refazer"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-35"
          >
            <Redo2 className="h-4 w-4" />
          </button>
        </div>

        <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-1 py-1 sm:flex">
          <button
            type="button"
            onClick={() => setZoom(zoom - 0.1)}
            aria-label="Diminuir zoom"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            data-testid="zoom-label"
            className="min-w-12 rounded-lg px-1 text-center text-xs font-bold tabular-nums text-slate-600 transition hover:bg-slate-100"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom(zoom + 0.1)}
            aria-label="Aumentar zoom"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>

        <div
          className="flex items-center gap-1 rounded-xl border border-slate-200 px-1 py-1"
          data-testid="view-toggle"
          role="group"
          aria-label="Modo de visualização"
        >
          <button
            type="button"
            onClick={() => setViewMode("2d")}
            data-testid="view-2d"
            aria-pressed={viewMode === "2d"}
            className={`h-8 rounded-lg px-3 text-xs font-bold transition ${
              viewMode === "2d" ? "bg-violet-600 text-white shadow" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            2D
          </button>
          <button
            type="button"
            onClick={() => setViewMode("3d")}
            data-testid="view-3d"
            aria-pressed={viewMode === "3d"}
            className={`h-8 rounded-lg px-3 text-xs font-bold transition ${
              viewMode === "3d" ? "bg-violet-600 text-white shadow" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            3D
          </button>
        </div>

        <input
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          aria-label="Nome do projeto"
          data-testid="project-name"
          className="hidden h-10 w-52 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-violet-300 focus:bg-white md:block"
        />

        <button
          type="button"
          onClick={handleSave}
          data-testid="save-button"
          className={`flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white shadow-lg transition ${
            saved ? "bg-emerald-600 shadow-emerald-600/25" : "bg-violet-600 shadow-violet-600/25 hover:bg-violet-700"
          }`}
        >
          <Save className="h-4 w-4" />
          {saved ? "Salvo!" : "Salvar"}
        </button>
      </header>

      {/* Corpo: palco + painel */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row">
        {viewMode === "3d" ? (
          <MockupScene
            mockup={mockup}
            artwork={artwork}
            stageBg={stageBg}
            handleRef={sceneRef}
          />
        ) : (
          <EditorCanvas mockup={mockup} onPickFile={pickFile} onDropFile={(f) => void handleFile(f)} />
        )}
        <EditorPanel
          mockup={mockup}
          error={error}
          notice={notice}
          exporting={exporting}
          pngSize={pngSize}
          onPngSizeChange={setPngSize}
          mp4Seconds={mp4Seconds}
          onMp4SecondsChange={setMp4Seconds}
          mp4Width={mp4Width}
          onMp4WidthChange={setMp4Width}
          shareValidity={shareValidity}
          onShareValidityChange={setShareValidity}
          onPickFile={pickFile}
          onAddLayer={() => pickFile("add")}
          onRemove={handleRemove}
          onExportPNG={() => void handleExportPNG()}
          onExportMP4={() => void handleExportMP4()}
          onExportGLB={() => void handleExportGLB()}
          onShareLink={() => void handleShareLink()}
        />
      </div>
    </div>
  );
}
