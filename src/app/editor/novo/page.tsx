import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getEffectiveCatalog } from "@/server/catalog";

/**
 * Novo mockup: o usuário escolhe um produto do catálogo antes de
 * entrar no editor com a arte.
 */
export default async function NovoEditorPage() {
  const { mockups } = await getEffectiveCatalog();
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-8 lg:px-8">
      <Link
        href="/biblioteca"
        className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
      >
        <ArrowLeft className="h-4 w-4" /> Voltar à biblioteca
      </Link>
      <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-violet-600">Novo projeto</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Escolha um mockup</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-500">
        Selecione o produto onde sua arte será aplicada. Você poderá enviar imagens, ajustar posição, escala e
        rotação antes de salvar o projeto.
      </p>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {mockups.map((mockup) => (
          <Link
            key={mockup.id}
            href={`/editor/${mockup.id}`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-100"
          >
            <div className="aspect-square w-full bg-gradient-to-br p-4" style={{ backgroundImage: `linear-gradient(135deg, ${mockup.preview.from}, ${mockup.preview.to})` }}>
              <div className="flex h-full items-center justify-center">
                <span className="text-4xl font-black text-slate-300 group-hover:text-violet-300">
                  {mockup.name.slice(0, 1)}
                </span>
              </div>
            </div>
            <div className="p-3">
              <p className="truncate text-sm font-bold text-slate-800">{mockup.name}</p>
              <p className="truncate text-xs text-slate-400">{mockup.tagline}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
