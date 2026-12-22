import type { ReactNode } from "react";

/** A keyboard key, pixel style. */
export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-block min-w-7 border-2 border-b-4 border-outline bg-surface-raised px-1.5 text-center font-num text-lg leading-tight text-ink">
      {children}
    </kbd>
  );
}
