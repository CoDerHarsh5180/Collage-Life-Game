"use client";

import { useShallow } from "zustand/react/shallow";
import type { PanelId } from "@/lib/engine";
import { useGame, type FxTone } from "@/store/gameStore";
import { Txt } from "@/components/ui/Icon";

const TONE: Record<FxTone, string> = {
  ok: "text-ok",
  bad: "text-danger",
  info: "text-info",
  hype: "text-accent text-2xl",
};

/** Popups that float up and fade. `panel` = popups of that tile; none = hub popups. */
export function FloatingFx({ panel }: { panel?: PanelId }) {
  const fx = useGame(useShallow((st) => st.fx.filter((f) => f.panel === panel)));
  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/2 z-20">
      {fx.map((f, i) => (
        <div
          key={f.id}
          className={`anim-float absolute left-1/2 whitespace-nowrap font-display text-lg drop-shadow-[2px_2px_0_var(--outline)] ${TONE[f.tone]}`}
          style={{ top: `${(i % 3) * -18}px` }}
        >
          <Txt>{f.text}</Txt>
        </div>
      ))}
    </div>
  );
}
