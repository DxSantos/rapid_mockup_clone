"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Coffee,
  CupSoda,
  Frame,
  Gift,
  Home,
  KeyRound,
  LayoutGrid,
  NotebookPen,
  Package,
  Shirt,
  Sparkles,
  Star,
  ShieldCheck,
  User,
  LucideIcon,
} from "lucide-react";
import { PLANS, useApp } from "@/store/appStore";
import { useCatalog } from "@/lib/useCatalog";
import { Logo } from "./Logo";

interface MenuItem {
  label: string;
  href: string;
  icon: LucideIcon;
  count?: number;
}

function iconForCategory(id: string): LucideIcon {
  switch (id) {
    case "canecas":
      return Coffee;
    case "camisetas":
      return Shirt;
    case "garrafas":
      return CupSoda;
    case "copos":
      return Coffee;
    case "papelaria":
      return Gift;
    case "agendas":
      return NotebookPen;
    case "caixas":
      return Package;
    case "chaveiros":
      return KeyRound;
    case "almofadas":
      return Sparkles;
    case "quadros":
      return Frame;
    case "kits":
      return LayoutGrid;
    default:
      return Coffee;
  }
}

export function Sidebar() {
  const pathname = usePathname() || "/";
  const { sidebarOpen, setSidebarOpen, favorites, projects, user, usage, setQuery } = useApp();
  const { mockups, categories } = useCatalog();
  const plan = PLANS.find((p) => p.id === user.plan) ?? PLANS[0];

  const explore: MenuItem[] = [
    { label: "Todos os Mockups", href: "/biblioteca", icon: LayoutGrid, count: mockups.length },
    ...categories.map((c) => ({
      label: c.name,
      href: `/biblioteca?categoria=${c.id}`,
      icon: iconForCategory(c.id),
      count: mockups.filter((mockup) => mockup.category === c.id).length,
    })),
  ];

  const account: MenuItem[] = [
    { label: "Meus Projetos", href: "/projetos", icon: Home, count: projects.length },
    { label: "Favoritos", href: "/biblioteca?favoritos=1", icon: Star, count: favorites.length },
    { label: "Minha Conta", href: "/conta", icon: User },
    ...(user.role === "admin" ? [{ label: "Administração", href: "/admin", icon: ShieldCheck }] : []),
  ];

  const isActive = (href: string) => {
    const base = href.split("?")[0];
    if (base === "/") return pathname === "/";
    if (base === "/biblioteca") return pathname === "/biblioteca";
    return pathname.startsWith(base);
  };

  const renderItem = (item: MenuItem) => {
    const Icon = item.icon;
    const active = isActive(item.href);
    const className = `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
      active ? "bg-violet-50 text-violet-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;
    const content = (
      <>
        <span className="flex items-center gap-3">
          <Icon className="h-[18px] w-[18px] text-current" strokeWidth={2} />
          {item.label}
        </span>
        {typeof item.count === "number" && <span className="text-xs font-semibold text-slate-400">{item.count}</span>}
      </>
    );
    return (
      <Link
        key={item.label}
        href={item.href}
        onClick={() => {
          setQuery("");
          setSidebarOpen(false);
        }}
        className={className}
      >
        {content}
      </Link>
    );
  };

  const sidebar = (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-300 xl:w-72 lg:static lg:translate-x-0 ${
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="flex h-20 items-center px-6">
        <Logo />
      </div>
      <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 py-2">
        <div>
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Início</p>
          <div className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={() => {
                setQuery("");
                setSidebarOpen(false);
              }}
              className={`flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                isActive("/") ? "bg-violet-50 text-violet-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-3">
                <Home className="h-[18px] w-[18px] text-current" strokeWidth={2} />
                Início
              </span>
            </Link>
          </div>
          <p className="px-3 pb-2 pt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Explorar</p>
          <div className="flex flex-col gap-1">{explore.map(renderItem)}</div>
        </div>
        <div>
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Minha Conta</p>
          <div className="flex flex-col gap-1">{account.map(renderItem)}</div>
        </div>
      </nav>
      <div className="border-t border-slate-200 p-4">
        <div className="rounded-2xl bg-gradient-to-br from-violet-50 to-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">Plano {plan.name}</p>
          <p className="mt-1 text-xs text-slate-500">
            {usage.exportsThisMonth}/{plan.exportsLimit} exportações este mês
          </p>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      {sidebar}
    </>
  );
}
