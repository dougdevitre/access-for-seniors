import type { ReactNode } from "react";

/**
 * Details one tap away, behind words in a box like the other buttons. Closed ones are opened for printing
 * (lib/printDetails.ts), and read aloud skips what is closed.
 */
export function Fold({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <details className="mt-3">
      {/* The first line starts with the browser's triangle. The others start where the words do. */}
      <summary className="btn min-h-12 cursor-pointer rounded-lg border-2 border-brand py-2 pr-3 pl-[1.7em] indent-[-1em] font-bold text-balance text-brand print:border-0!">
        {title}
      </summary>
      {children}
    </details>
  );
}
