"use client";

import { useEffect, useMemo, useState } from "react";
import { Boxes, Copy, Plus, Save, Trash2 } from "lucide-react";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { useCatalog } from "@/lib/useCatalog";
import { useScenes3D } from "@/store/scene3dStore";

const DEG = Math.PI / 180;

/**
 * Editor de **cenas 3D multiobjeto**: adiciona/remover/move/scale/rotate,
 * muda fundo, salva composição e reutiliza cenas.
 */
export default function Cenas3DPage() {
  const { mockups } = useCatalog();
  const scenes = useScenes3D((s) => s.scenes);
  const activeSceneId = useScenes3D((s) => s.activeSceneId);
  const selectedObjectId = useScenes3D((s) => s.selectedObjectId);
  const createScene = useScenes3D((s) => s.createScene);
  const removeScene = useScenes3D((s) => s.removeScene);
  const renameScene = useScenes3D((s) => s.renameScene);
  const selectScene = useScenes3D((s) => s.selectScene);
  const setStageBg = useScenes3D((s) => s.setStageBg);
  const addObject = useScenes3D((s) => s.addObject);
  const removeObject = useScenes3D((s) => s.removeObject);
  const moveObject = useScenes3D((s) => s.moveObject);
  const scaleObject = useScenes3D((s) => s.scaleObject);
  const rotateObject = useScenes3D((s) => s.rotateObject);
  const selectObject = useScenes3D((s) => s.selectObject);
  const saveScene = useScenes3D((s) => s.saveScene);

  const [ready, setReady] = useState(false);
  const [newMockupId, setNewMockupId] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    Promise.resolve(useScenes3D.persist.rehydrate()).then(() => setReady(true), () => setReady(true));
  }, []);

  const scene = useMemo(
    () => scenes.find((s) => s.id === activeSceneId) ?? scenes[0] ?? null,
    [scenes, activeSceneId],
  );
  const selectedObject = scene?.objects.find((o) => o.id === selectedObjectId) ?? null;

  if (!ready) return null;

  const ensureScene = () => {
    if (scene) return scene;
    const created = createScene();
    return created;
  };

  const handleAdd = () => {
    const target = ensureScene();
    const mockupId = newMockupId || mockups[0]?.id;
    if (!mockupId) return;
    addObject(target.id, mockupId);
    setNotice("Objeto adicionado.");
  };

  const handleSave = () => {
    if (!scene) return;
    saveScene(scene.id);
    setNotice("Cena salva na biblioteca.");
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-xl font-black text-slate-900">
          <Boxes className="h-5 w-5 text-violet-600" /> Cenas 3D multiobjeto
        </h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => createScene()}
            className="flex h-10 items-center gap-2 rounded-lg bg-violet-600 px-4 text-sm font-bold text-white"
          >
            <Plus className="h-4 w-4" /> Nova cena
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!scene}
            className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-bold text-slate-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" /> Salvar cena
          </button>
        </div>
      </div>

      {notice && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">{notice}</p>}

      {/* Biblioteca de cenas */}
      <div className="flex flex-wrap gap-2">
        {scenes.length === 0 && <p className="text-sm text-slate-500">Nenhuma cena. Crie uma nova.</p>}
        {scenes.map((s) => (
          <div key={s.id} className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => selectScene(s.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                scene?.id === s.id ? "border-violet-600 bg-violet-50 text-violet-700" : "border-slate-300 text-slate-700"
              }`}
            >
              {s.name} · {s.objects.length}
            </button>
            <button
              type="button"
              onClick={() => removeScene(s.id)}
              aria-label={`Remover ${s.name}`}
              className="rounded-lg border border-slate-300 px-2 py-1.5 text-slate-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {scene && (
        <>
          {/* Toolbar da cena */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
            <input
              value={scene.name}
              onChange={(e) => renameScene(scene.id, e.target.value)}
              className="h-9 rounded-lg border border-slate-300 px-2 text-sm"
              aria-label="Nome da cena"
            />
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              Fundo
              <input
                type="color"
                value={scene.stageBg === "transparent" ? "#ffffff" : scene.stageBg}
                onChange={(e) => setStageBg(scene.id, e.target.value)}
                className="h-8 w-8 rounded border border-slate-300"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              Adicionar produto
              <select
                value={newMockupId}
                onChange={(e) => setNewMockupId(e.target.value)}
                className="h-9 rounded-lg border border-slate-300 px-2 text-sm"
              >
                <option value="">{mockups[0]?.name ?? "—"}</option>
                {mockups.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={handleAdd}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-3 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Adicionar objeto
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
            <div className="h-[480px]">
              <SceneCanvas scene={scene} mockups={mockups} />
            </div>

            {/* Painel de objetos */}
            <aside className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="text-sm font-bold text-slate-900">Objetos ({scene.objects.length})</h2>
              <ul className="space-y-1.5">
                {scene.objects.map((obj, i) => {
                  const name = mockups.find((m) => m.id === obj.mockupId)?.name ?? obj.mockupId;
                  const selected = obj.id === selectedObjectId;
                  return (
                    <li key={obj.id}>
                      <div className={`flex items-center justify-between rounded-lg border px-2 py-1.5 ${selected ? "border-violet-600 bg-violet-50" : "border-slate-200"}`}>
                        <button type="button" onClick={() => selectObject(obj.id)} className="min-w-0 flex-1 text-left text-xs font-bold text-slate-700">
                          <span className="block truncate">#{i + 1} {name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeObject(scene.id, obj.id)}
                          aria-label={`Remover objeto ${name}`}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {selectedObject && (
                <div className="mt-2 space-y-3 border-t border-slate-100 pt-3 text-xs">
                  <p className="font-bold text-slate-900">Transformar objeto</p>
                  {([
                    ["Posição X", selectedObject.position.x, (v: number) => moveObject(scene.id, selectedObject.id, { x: v })],
                    ["Posição Y", selectedObject.position.y, (v: number) => moveObject(scene.id, selectedObject.id, { y: v })],
                    ["Posição Z", selectedObject.position.z, (v: number) => moveObject(scene.id, selectedObject.id, { z: v })],
                    ["Escala", selectedObject.scale, (v: number) => scaleObject(scene.id, selectedObject.id, v)],
                    ["Rotação Y°", Math.round(selectedObject.rotation.y / DEG), (v: number) => rotateObject(scene.id, selectedObject.id, { y: v * DEG })],
                    ["Rotação X°", Math.round(selectedObject.rotation.x / DEG), (v: number) => rotateObject(scene.id, selectedObject.id, { x: v * DEG })],
                  ] as const).map(([label, value, onChange]) => (
                    <label key={label} className="block">
                      <span className="flex justify-between font-semibold text-slate-500">
                        {label}
                        <span className="tabular-nums text-slate-700">{Math.round((value as number) * 1000) / 1000}</span>
                      </span>
                      <input
                        type="range"
                        min={label.startsWith("Posição") ? -2 : label === "Escala" ? 0.1 : -180}
                        max={label.startsWith("Posição") ? 2 : label === "Escala" ? 3 : 180}
                        step={label === "Escala" ? 0.05 : 0.05}
                        value={value as number}
                        onChange={(e) => onChange(Number(e.target.value))}
                        className="mt-1 w-full accent-violet-600"
                      />
                    </label>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const s = saveScene(scene.id);
                      if (s) setNotice("Composição salva.");
                    }}
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 text-xs font-bold text-white"
                  >
                    <Copy className="h-3.5 w-3.5" /> Salvar composição
                  </button>
                </div>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
