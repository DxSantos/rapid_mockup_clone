"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Box, Copy, Download } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import { downloadBlob, fileSlug } from "@/lib/exportImage";
import { getCloudShare } from "@/lib/apiClient";
import { useCatalog } from "@/lib/useCatalog";
import { MockupScene, type SceneHandle } from "@/components/three/MockupScene";
import { PLANS, useApp } from "@/store/appStore";
import { useShare, type SharePayload } from "@/store/shareStore";

interface Props {
  token: string;
}

/**
 * Visualizador de link 3D: abre o mockup compartilhado em cena WebGL
 * com download de PNG e GLB, e atalho para editar no editor.
 */
export function ShareViewer({ token }: Props) {
  const shares = useShare((s) => s.shares);
  const cacheShare = useShare((s) => s.cacheShare);
  const registerExport = useApp((s) => s.registerExport);
  const planId = useApp((s) => s.user.plan);
  const plan = PLANS.find((p) => p.id === planId) ?? PLANS[0];
  const { mockups, loading: catalogLoading } = useCatalog();

  const [ready, setReady] = useState(false);
  const [remoteShare, setRemoteShare] = useState<SharePayload | null>(null);
  const [resolving, setResolving] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sceneRef = useRef<SceneHandle | null>(null);

  // Garante o store reidratado antes de resolver o token.
  useEffect(() => {
    let alive = true;
    const mark = () => {
      if (alive) setReady(true);
    };
    Promise.resolve(useShare.persist.rehydrate()).then(mark, mark);
    return () => {
      alive = false;
    };
  }, []);

  // Fora do cache local, busca o link publicado no servidor.
  useEffect(() => {
    if (!ready) return;
    if (shares[token]) {
      setRemoteShare(null);
      setResolving(false);
      return;
    }
    let alive = true;
    setResolving(true);
    getCloudShare(token)
      .then((remote) => {
        if (!alive) return;
        const payload: SharePayload = {
          mockupId: remote.mockupId,
          name: remote.name,
          artwork: remote.artwork,
          stageBg: remote.stageBg,
          createdAt: remote.createdAt,
          expiresAt: remote.expiresAt ?? null,
        };
        setRemoteShare(payload);
        cacheShare(token, payload);
      })
      .catch(() => {
        if (alive) setRemoteShare(null);
      })
      .finally(() => {
        if (alive) setResolving(false);
      });
    return () => {
      alive = false;
    };
  }, [ready, token, shares, cacheShare]);

  const waitForScene = async (): Promise<SceneHandle> => {
    const deadline = Date.now() + 8000;
    while (Date.now() < deadline) {
      const scene = sceneRef.current;
      if (scene) return scene;
      await new Promise((resolve) => window.setTimeout(resolve, 60));
    }
    throw new Error("A cena 3D ainda não está carregada. Tente novamente.");
  };

  const consumeQuota = (): boolean => {
    if (registerExport(plan.exportsLimit)) return true;
    setError(`Seu plano permite ${plan.exportsLimit} exportações por mês. Faça upgrade para continuar.`);
    return false;
  };

  const handlePNG = async () => {
    if (busy || !consumeQuota()) return;
    setBusy("PNG");
    setError(null);
    setNotice(null);
    try {
      const scene = await waitForScene();
      const dataUrl = scene.capturePNG(2);
      if (!dataUrl) throw new Error("Não foi possível gerar o PNG.");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `${fileSlug(mockup?.name ?? "mockup")}-mockup.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setNotice("PNG exportado com sucesso.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao exportar o PNG.");
    } finally {
      setBusy(null);
    }
  };

  const handleGLB = async () => {
    if (busy || !consumeQuota()) return;
    setBusy("GLB");
    setError(null);
    setNotice(null);
    try {
      const scene = await waitForScene();
      const blob = await scene.exportGLB();
      downloadBlob(blob, `${fileSlug(mockup?.name ?? "mockup")}.glb`);
      setNotice("GLB (glTF) exportado com sucesso.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao exportar o GLB.");
    } finally {
      setBusy(null);
    }
  };

  const handleCopy = async () => {
    const ok = await copyText(window.location.href);
    setNotice(ok ? "Link copiado para a área de transferência." : window.location.href);
  };

  if (!ready || resolving) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm font-semibold text-slate-400">
        Carregando link…
      </div>
    );
  }

  const share: SharePayload | undefined = shares[token] ?? remoteShare;
  const mockup = share ? mockups.find((item) => item.id === share.mockupId) : undefined;
  const expired = Boolean(share?.expiresAt && new Date(share.expiresAt).getTime() <= Date.now());

  // Mockups customizados só aparecem depois que o catálogo efetivo carrega.
  if (share && !mockup && catalogLoading && !expired) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm font-semibold text-slate-400">
        Carregando mockup…
      </div>
    );
  }

  if (!share || !mockup || expired) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-xl font-black text-slate-900">Link inválido ou expirado</h1>
        <p className="text-sm leading-relaxed text-slate-500">
          Este link 3D não foi encontrado ou expirou. Peça para quem compartilhou gerar um novo link.
        </p>
        <Link
          href="/biblioteca"
          className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700"
        >
          Ir para a biblioteca
        </Link>
      </div>
    );
  }

  const editorUrl = `/editor/${mockup.id}?compartilhar=${token}`;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/biblioteca"
          aria-label="Voltar à biblioteca"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-black text-slate-900">{share.name}</h1>
          <p className="truncate text-xs text-slate-400">
            {mockup.name} · link 3D compartilhado
            {share.expiresAt ? ` · válido até ${new Date(share.expiresAt).toLocaleDateString("pt-BR")}` : " · link permanente"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          data-testid="copy-share-link"
          className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
        >
          <Copy className="h-4 w-4" /> Copiar link
        </button>
        <Link
          href={editorUrl}
          className="flex h-10 items-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700"
        >
          Abrir no editor
        </Link>
      </div>

      <div className="flex min-h-[480px] flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:flex-row">
        <MockupScene
          mockup={mockup}
          artwork={share.artwork}
          stageBg={share.stageBg}
          handleRef={sceneRef}
        />
        <aside className="flex w-full shrink-0 flex-col gap-4 border-t border-slate-200 p-5 lg:w-72 lg:border-l lg:border-t-0">
          <section>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Download</h2>
            <div className="mt-3 grid gap-2">
              <button
                type="button"
                onClick={() => void handlePNG()}
                disabled={busy !== null}
                data-testid="share-export-png"
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700 disabled:opacity-40"
              >
                <Download className="h-4 w-4" /> Baixar PNG
              </button>
              <button
                type="button"
                onClick={() => void handleGLB()}
                disabled={busy !== null}
                data-testid="share-export-glb"
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <Box className="h-4 w-4" /> Baixar GLB
              </button>
            </div>
            {busy && (
              <p
                data-testid="share-progress"
                className="mt-3 animate-pulse rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700"
              >
                Gerando {busy}…
              </p>
            )}
            {notice && (
              <p
                data-testid="share-notice"
                className="mt-3 break-all rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"
              >
                {notice}
              </p>
            )}
            {error && (
              <p
                data-testid="share-error"
                className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600"
              >
                {error}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Sobre este mockup</h2>
            <p className="mt-2 text-sm font-semibold text-slate-700">{mockup.tagline}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{mockup.description}</p>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              {mockup.printArea.widthCm} × {mockup.printArea.heightCm} cm de área de impressão
            </p>
          </section>

          <p className="text-[11px] leading-relaxed text-slate-400">
            Arraste para girar o modelo, use a roda do mouse para zoom e exporte em PNG ou GLB.
          </p>
        </aside>
      </div>
    </div>
  );
}
