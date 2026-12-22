"use client";

import { LEVELS, isPartying, nextUrgent, urgency, type PanelId } from "@/lib/engine";
import { PANEL_META } from "@/lib/content/copy";
import { useGame } from "@/store/gameStore";
import { FloatingFx } from "./FloatingFx";
import { PanelBody } from "./panels/Panels";
import { Icon, Txt } from "@/components/ui/Icon";
import { useTourTarget } from "./Tour";

/** First level that opens this slot, for the "🔒 Week N" label. */
function unlockLevel(slot: number): number | null {
  return LEVELS.find((l) => l.panels.length > slot)?.id ?? null;
}

function LockedTile({ slot }: { slot: number }) {
  const custom = useGame((st) => st.game?.custom != null);
  const week = unlockLevel(slot);
  return (
    <div className="flex h-full items-center justify-center border-4 border-outline bg-bg/60 font-display text-ink-muted/60">
      {custom ? "free period 😌" : <><Icon name="lock" /> {week ? `Week ${week}` : "soon"}</>}
    </div>
  );
}

function PanelTile({ id, slot }: { id: PanelId; slot: number }) {
  const ps = useGame((st) => st.game?.panels[id]);
  const focused = useGame((st) => st.game?.focus === id);
  const locked = useGame((st) => (st.game ? isPartying(st.game) || st.game.onBreak : false));
  const missAt = useGame((st) => st.missAt[id] ?? 0);
  // "Tab goes here": the most urgent other panel, once it's getting close (not from the first second).
  const touring = useTourTarget(id);
  const tabTarget = useGame((st) => (st.game?.phase === "playing" && nextUrgent(st.game) === id));
  if (!ps) return null;

  const meta = PANEL_META[id];
  const u = urgency(ps);
  const panic = ps.task !== null && u > 0.8;
  const tint = Math.round(u * u * 70); // stays calm early, goes red fast near the end

  return (
    <div
      onClick={() => useGame.getState().send({ type: "focus", panel: id })}
      className={`relative flex h-full min-h-0 cursor-pointer flex-col border-4 p-3 transition-[border-color] ${
        focused ? "border-focus shadow-[0_0_0_4px_var(--outline),0_0_24px_-4px_var(--focus-ring)]" : "border-outline"
      } ${panic ? "anim-shake" : ""} ${locked ? "opacity-50" : ""} ${touring ? "anim-tour" : ""}`}
      style={{ background: `color-mix(in srgb, var(--tile-deadline) ${tint}%, var(--tile-bg))` }}
    >
      <div key={missAt} className={`pointer-events-none absolute inset-0 ${missAt ? "anim-miss" : ""}`} />
      {tabTarget && u > 0.4 && (
        <div className="anim-blink pointer-events-none absolute -top-3 right-3 z-10 border-2 border-outline bg-warn px-1.5 font-display text-xs text-outline">
          <Icon name="warning" /> TAB
        </div>
      )}
      <header className="flex items-center justify-between font-display text-sm">
        <span className={`whitespace-nowrap ${focused ? "text-accent" : "text-ink"}`}>
          <span className="mr-1 text-ink-muted" title={`Shift+${slot + 1} to jump here`}>[⇧{slot + 1}]</span>
          <Txt>{meta.icon}</Txt> {meta.name}
        </span>
        <span className="ml-2 truncate text-right font-body text-xs text-ink-muted">{focused ? meta.hint : ""}</span>
      </header>
      <div className="min-h-0 flex-1 py-2">
        <PanelBody id={id} ps={ps} />
      </div>
      <div className="h-3 w-full border-2 border-outline bg-bg">
        <div
          className={`h-full ${u > 0.8 ? "bg-danger" : u > 0.5 ? "bg-warn" : "bg-ok"}`}
          style={{ width: `${ps.task ? (1 - u) * 100 : 0}%` }}
        />
      </div>
      <FloatingFx panel={id} />
    </div>
  );
}

export function Tile({ slot }: { slot: number }) {
  const id = useGame((st) => st.game?.panelOrder[slot]);
  return id ? <PanelTile id={id} slot={slot} /> : <LockedTile slot={slot} />;
}
