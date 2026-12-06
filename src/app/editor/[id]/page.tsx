import { notFound } from "next/navigation";
import { getEffectiveMockupById } from "@/server/catalog";
import { EditorShell } from "@/components/editor/EditorShell";

interface Props {
  params: Promise<{ id: string }>;
}

/**
 * Rota do editor. Validação do mockup no server para emitir
 * status HTTP 404 (o `notFound()` dentro de Suspense retornaria 200).
 */
export default async function EditorPage({ params }: Props) {
  const { id } = await params;
  const mockup = await getEffectiveMockupById(id);

  if (!mockup) notFound();

  return <EditorShell mockup={mockup} />;
}
