export type Badge = "free" | "premium" | "exclusive";

export type Model3D =
  | "caneca"
  | "camiseta"
  | "garrafa"
  | "copo"
  | "caixa"
  | "agenda"
  | "chaveiro"
  | "almofada"
  | "quadro"
  | "kit"
  | null;

export interface PrintArea {
  /** Largura máxima de impressão em cm (na orientação frontal). */
  widthCm: number;
  heightCm: number;
  /** Posição normalizada (0..1) do canto superior-esquerdo da área de impressão. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Mockup {
  id: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  badge: Badge;
  /** Gradiente usado na arte de pré-visualização. */
  preview: { from: string; to: string; icon: string };
  /** Imagem fotográfica de apresentação (opcional). */
  previewImage?: string | null;
  /** Modelo 3D aplicável (geometria paramétrica) ou null. */
  model3d: Model3D;
  /** Modelo 3D real (GLB/glTF data URL ou URL pública) quando disponível. */
  modelUrl?: string | null;
  printArea: PrintArea;
  dimensions: { widthCm: number; heightCm: number; depthCm?: number };
  textures: string[];
  materials: string[];
  lighting: string;
  renderSettings: string;
  createdAt: string;
  uses: number;
}

export type PlanId = "free" | "professional" | "enterprise";

export interface User {
  name: string;
  email: string;
  plan: PlanId;
  /** Papel na plataforma; ausente em sessões locais antigas. */
  role?: "user" | "admin";
}

/**
 * Camada (objeto) de uma composição sobre a área de impressão.
 * Posições são normalizadas (0..1) em relação à própria área de impressão.
 */
export interface ArtworkLayer {
  /** Identificador estável da camada dentro da composição. */
  id: string;
  /** Data URL da imagem (PNG/JPG/WEBP já reduzidos). */
  src: string;
  /** Nome original do arquivo enviado. */
  fileName: string;
  /** Centro da arte na área de impressão (0..1). */
  x: number;
  y: number;
  /** Largura da arte relativa à área de impressão (0.05..1.5). */
  scale: number;
  /** Rotação em graus. */
  rotation: number;
  /** Dimensões naturais da imagem reduzida (para cálculo de ajuste). */
  w: number;
  h: number;
}

/**
 * Arte aplicada sobre a área de impressão de um mockup.
 * Os campos de transformação espelham a primeira camada para manter
 * compatibilidade com projetos e links salvos antes das composições
 * multiobjeto. `layers` guarda todas as camadas quando existir mais de uma.
 */
export interface Artwork {
  /** Data URL da imagem (PNG/JPG/WEBP já reduzidos). */
  src: string;
  /** Nome original do arquivo enviado. */
  fileName: string;
  /** Centro da arte na área de impressão (0..1). */
  x: number;
  y: number;
  /** Largura da arte relativa à área de impressão (0.05..1.5). */
  scale: number;
  /** Rotação em graus. */
  rotation: number;
  /** Dimensões naturais da imagem reduzida (para cálculo de ajuste). */
  w: number;
  h: number;
  /** Camadas da composição (ausente = composição de uma única arte). */
  layers?: ArtworkLayer[];
}

export interface Project {
  id: string;
  name: string;
  mockupId?: string;
  updatedAt: string;
  favorite: boolean;
  /** Estado da arte salva, quando o projeto foi editado no editor. */
  artwork?: Artwork | null;
  /** Cor de fundo do palco escolhida no editor (hex ou "transparent"). */
  stageBg?: string;
}

export interface Usage {
  exportsThisMonth: number;
  exportsLimit: number;
  projectsLimit: number;
  projectsUsed: number;
  credits: number;
}

export const CATEGORY_NAMES: Record<string, string> = {
  canecas: "Canecas",
  camisetas: "Camisetas",
  garrafas: "Garrafas e Squeezes",
  copos: "Copos",
  papelaria: "Papelaria",
  agendas: "Agendas e Cadernos",
  caixas: "Caixas e Embalagens",
  chaveiros: "Chaveiros",
  almofadas: "Almofadas",
  quadros: "Quadros",
  kits: "Kits e Cenas",
};

export const PLAN_NAMES: Record<PlanId, string> = {
  free: "Grátis",
  professional: "Profissional",
  enterprise: "Empresarial",
};
