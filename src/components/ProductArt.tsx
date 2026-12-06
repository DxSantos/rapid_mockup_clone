"use client";

import { useId } from "react";
import {
  Cake,
  Coffee,
  CupSoda,
  Frame,
  Gift,
  GlassWater,
  KeyRound,
  LayoutGrid,
  Package,
  Palette,
  Bed,
  Shirt,
  LucideIcon,
} from "lucide-react";
import type { Mockup } from "@/lib/types";

const ICONS: Record<string, LucideIcon> = {
  Coffee,
  Shirt,
  Gift,
  Package,
  GlassWater,
  CupSoda,
  Cake,
  Frame,
  KeyRound,
  Bed,
  LayoutGrid,
  Palette,
};

function iconFromKey(key: string): LucideIcon {
  return ICONS[key] ?? Coffee;
}

function CanecaArt({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e7e5e4" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="170" rx="54" ry="7" fill="rgba(10,10,10,0.08)" />
      <path d="M62 54 h76 v90 a10 10 0 0 1 -10 10 h-56 a10 10 0 0 1 -10 -10 Z" fill={`url(#${id}-body)`} />
      <path d="M138 68 c28 6 28 46 0 52" fill="none" stroke={`url(#${id}-body)`} strokeWidth="13" strokeLinecap="round" />
      <path d="M78 52 h44 v90 a8 8 0 0 1 -8 8 h-28 a8 8 0 0 1 -8 -8 Z" fill="rgba(0,0,0,0.04)" />
    </>
  );
}

function CamisetaArt({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>
      <path
        d="M70 40 C70 30 90 25 100 25 C110 25 130 30 130 40 L137 62 L178 76 L167 110 L100 136 L33 110 L22 76 Z"
        fill={`url(#${id}-body)`}
      />
      <path d="M70 40 C70 30 90 25 100 25 C110 25 130 30 130 40" fill="none" stroke="rgba(10,10,10,0.08)" strokeWidth="3" />
    </>
  );
}

function GarrafaArt({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>
      <path d="M78 38 h44 v20 l16 12 v64 a12 12 0 0 1 -12 12 h-56 a12 12 0 0 1 -12 -12 v-76 Z" fill={`url(#${id}-body)`} />
      <path d="M92 66 h36 v14 h-36 Z" fill="rgba(10,10,10,0.1)" />
      <path d="M88 30 h24 v12 h-24 Z" fill="#94a3b8" />
    </>
  );
}

function CopoArt({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e7e5e4" />
        </linearGradient>
      </defs>
      <path d="M58 38 h84 v104 a12 12 0 0 1 -12 12 h-60 a12 12 0 0 1 -12 -12 Z" fill={`url(#${id}-body)`} />
      <path d="M142 52 c22 5 22 38 0 43" fill="none" stroke={`url(#${id}-body)`} strokeWidth="11" strokeLinecap="round" />
      <path d="M72 38 h56 v104 a8 8 0 0 1 -8 8 h-40 a8 8 0 0 1 -8 -8 Z" fill="rgba(0,0,0,0.04)" />
    </>
  );
}

function CaixaArt({ id }: { id: string }) {
  const gid = `${id}-box`;
  const gid2 = `${id}-box2`;
  return (
    <>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
        <linearGradient id={gid2} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fafaf9" />
          <stop offset="100%" stopColor="#e7e5e4" />
        </linearGradient>
      </defs>
      <rect x="44" y="66" width="112" height="86" rx="8" fill={`url(#${gid})`} />
      <rect x="52" y="52" width="96" height="24" rx="8" fill={`url(#${gid2})`} />
      <rect x="88" y="52" width="16" height="24" fill="rgba(10,10,10,0.12)" />
      <rect x="60" y="96" width="80" height="56" rx="4" fill="rgba(255,255,255,0.65)" />
    </>
  );
}

function AgendaArt({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-ag`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e5e7eb" />
        </linearGradient>
      </defs>
      <rect x="62" y="38" width="76" height="124" rx="10" fill={`url(#${id}-ag)`} />
      <path d="M100 38 v124" stroke="rgba(10,10,10,0.1)" strokeWidth="3" />
      <path d="M74 62 h52 M74 80 h52 M74 98 h52 M74 116 h52" stroke="rgba(10,10,10,0.08)" strokeWidth="4" strokeLinecap="round" />
      <rect x="52" y="28" width="96" height="22" rx="8" fill="rgba(10,10,10,0.08)" />
    </>
  );
}

function ChaveiroArt({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-key`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d4d4d8" />
        </linearGradient>
      </defs>
      <rect x="76" y="22" width="48" height="156" rx="24" transform="rotate(16 100 100)" fill={`url(#${id}-key)`} />
      <circle cx="100" cy="100" r="34" fill="none" stroke={`url(#${id}-key)`} strokeWidth="16" />
      <circle cx="100" cy="100" r="12" fill="rgba(10,10,10,0.08)" />
    </>
  );
}

function AlmofadaArt({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-pillow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#fce7f3" />
        </linearGradient>
      </defs>
      <path
        d="M38 128 C38 58 70 38 100 38 C130 38 162 58 162 128 C162 158 140 178 100 178 C60 178 38 158 38 128 Z"
        fill={`url(#${id}-pillow)`}
      />
      <circle cx="100" cy="104" r="34" fill="rgba(255,255,255,0.7)" />
    </>
  );
}

function QuadroArt({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-frame`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fafaf9" />
          <stop offset="100%" stopColor="#e7e5e4" />
        </linearGradient>
      </defs>
      <rect x="28" y="18" width="144" height="164" rx="10" fill={`url(#${id}-frame)`} />
      <rect x="44" y="34" width="112" height="132" rx="5" fill="#ffffff" />
      <circle cx="100" cy="100" r="34" fill="rgba(168,85,247,0.18)" />
      <circle cx="100" cy="100" r="18" fill="rgba(168,85,247,0.25)" />
    </>
  );
}

function KitArt({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-kit`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>
      <rect x="52" y="52" width="96" height="96" rx="10" fill={`url(#${id}-kit)}`} />
      <rect x="60" y="44" width="80" height="18" rx="8" fill="rgba(10,10,10,0.1)" />
      <rect x="60" y="140" width="80" height="18" rx="8" fill="rgba(10,10,10,0.1)" />
      <circle cx="100" cy="100" r="26" fill="rgba(255,255,255,0.75)" />
    </>
  );
}

export function ProductArt({ mockup, className, showIcon = true }: { mockup: Mockup; className?: string; showIcon?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const Art = (() => {
    switch (mockup.model3d) {
      case "caneca":
        return CanecaArt;
      case "camiseta":
        return CamisetaArt;
      case "garrafa":
        return GarrafaArt;
      case "copo":
        return CopoArt;
      case "caixa":
        return CaixaArt;
      case "agenda":
        return AgendaArt;
      case "chaveiro":
        return ChaveiroArt;
      case "almofada":
        return AlmofadaArt;
      case "quadro":
        return QuadroArt;
      case "kit":
        return KitArt;
      default:
        return null;
    }
  })();

  const Icon = iconFromKey(mockup.preview.icon);

  return (
    <div className={`relative h-full w-full overflow-hidden ${className ?? ""}`} style={{ backgroundImage: `linear-gradient(135deg, ${mockup.preview.from}, ${mockup.preview.to})` }}>
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {Art ? <Art id={uid} /> : null}
      </svg>
      {showIcon ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-24 w-24 rounded-3xl bg-white/70 shadow-lg backdrop-blur-sm flex items-center justify-center ring-1 ring-black/5">
            <Icon className="h-12 w-12 text-slate-700" strokeWidth={1.5} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
