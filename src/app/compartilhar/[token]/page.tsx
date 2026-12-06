import type { Metadata } from "next";
import { ShareViewer } from "@/components/share/ShareViewer";

export const metadata: Metadata = {
  title: "Link 3D compartilhado",
  description: "Visualização 3D de um mockup compartilhado na DL Mockups.",
};

interface Props {
  params: Promise<{ token: string }>;
}

/**
 * Rota do link 3D compartilhado. A validação do token acontece no
 * cliente (o estado fica no localStorage do criador do link).
 */
export default async function SharePage({ params }: Props) {
  const { token } = await params;
  return <ShareViewer token={token} />;
}
