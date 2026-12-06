"use client";

import { Suspense } from "react";
import type { Mockup } from "@/lib/types";
import { Editor } from "./Editor";

/**
 * Envelope client do editor: o `Editor` usa `useSearchParams`, que exige
 * um boundary `<Suspense>`. O mockup (base ou customizado) é resolvido no
 * server e passado como prop.
 */
export function EditorShell({ mockup }: { mockup: Mockup }) {
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100vh-5rem)] items-center justify-center text-sm font-semibold text-slate-400">
          Carregando editor…
        </div>
      }
    >
      <Editor mockup={mockup} />
    </Suspense>
  );
}
