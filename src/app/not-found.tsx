import Link from "next/link";
import { ArrowLeft, Compass, Search } from "lucide-react";

/**
 * Página 404 em pt-BR, dentro do layout raiz (sidebar + topbar),
 * substituindo o padrão em inglês do Next.js.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-7xl font-black tracking-tight text-violet-600">404</p>
      <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
        Página não encontrada
      </p>
      <h1 className="mt-4 max-w-lg text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Não conseguimos encontrar o que você procura
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-500">
        O link pode estar desatualizado, o mockup pode ter sido removido ou o endereço foi digitado
        com um erro.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="flex h-12 items-center gap-2 rounded-xl bg-violet-600 px-6 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar ao início
        </Link>
        <Link
          href="/biblioteca"
          className="flex h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
        >
          <Compass className="h-4 w-4" /> Explorar mockups
        </Link>
        <Link
          href="/biblioteca"
          className="flex h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
        >
          <Search className="h-4 w-4" /> Buscar
        </Link>
      </div>
    </div>
  );
}
