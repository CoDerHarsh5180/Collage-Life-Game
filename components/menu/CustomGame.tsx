"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  ALL_PANELS, CUSTOM, DEFAULT_CUSTOM, DIFFICULTIES, DIFFICULTY, normalizeCustom,
  type CustomSettings, type Difficulty, type PanelId,
} from "@/lib/engine";
import { PANEL_META } from "@/lib/content/copy";
import { customToQuery, loadCustom, saveCustom } from "@/lib/customParams";
import { EndlessBest } from "./Progress";
import { Icon, Txt } from "@/components/ui/Icon";

// Menu: build your own run. Pick tasks (2..6), length (or endless), difficulty and parties.

const DIFF_COPY: Record<Difficulty, { label: string; line: string }> = {
  easy: { label: "Easy 🧋", line: "chill. long deadlines, slow battery drain" },
  medium: { label: "Medium ☕", line: "a normal week in college" },
  hard: { label: "Hard 💀", line: "fast deadlines, pricey food, 3 hearts" },
};

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 flex w-full items-baseline justify-between gap-2 font-display text-sm">
        <span>{title}</span>
        {hint && <span className="font-body text-xs text-ink-muted"><Txt>{hint}</Txt></span>}
      </legend>
      {children}
    </fieldset>
  );
}

/** A pixel toggle chip: yellow when on. Real buttons here (the menu is not the game, Tab/Enter should work). */
function Chip({ on, onClick, children, disabled }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={`border-4 border-outline px-3 py-2 text-left shadow-pixel-sm transition-transform enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 ${
        on ? "bg-accent text-outline" : "bg-surface-raised text-ink"
      }`}
    >
      {children}
    </button>
  );
}

export function CustomGame() {
  const [s, setS] = useState<CustomSettings>(DEFAULT_CUSTOM);
  // Last settings come back on the next visit. Read after mount so the server HTML matches.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const saved = loadCustom(); if (saved) setS(saved); }, []);

  const update = (patch: Partial<CustomSettings>) => {
    const next = normalizeCustom({ ...s, ...patch });
    setS(next);
    saveCustom(next);
  };
  const togglePanel = (p: PanelId) => {
    const on = s.panels.includes(p);
    if (on && s.panels.length <= CUSTOM.minPanels) return;
    update({ panels: on ? s.panels.filter((x) => x !== p) : [...s.panels, p] });
  };

  return (
    <div className="flex flex-col gap-5 border-4 border-outline bg-surface p-5 shadow-pixel">
      <Group title="Tasks" hint={`pick ${CUSTOM.minPanels} to ${CUSTOM.maxPanels}`}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ALL_PANELS.map((p) => {
            const on = s.panels.includes(p);
            return (
              <Chip key={p} on={on} onClick={() => togglePanel(p)} disabled={on && s.panels.length <= CUSTOM.minPanels}>
                <span className="font-display text-sm"><Txt>{PANEL_META[p].icon}</Txt> {PANEL_META[p].name}</span>
                <span className={`block text-xs ${on ? "text-outline/70" : "text-ink-muted"}`}>{PANEL_META[p].hint}</span>
              </Chip>
            );
          })}
        </div>
      </Group>

      <div className="grid gap-5 md:grid-cols-2">
        <Group title="Length" hint="endless gets harder every minute">
          <div className="flex flex-wrap gap-2">
            {CUSTOM.durations.map((m) => (
              <Chip key={m} on={s.minutes === m} onClick={() => update({ minutes: m })}>
                <span className="font-num text-xl"><Icon name="timer" /> {m} min</span>
              </Chip>
            ))}
            <Chip on={s.minutes === null} onClick={() => update({ minutes: null })}>
              <span className="font-num text-xl"><Icon name="infinity" /> Endless</span>
            </Chip>
          </div>
          {s.minutes === null && <EndlessBest difficulty={s.difficulty} />}
        </Group>

        <Group title="Difficulty" hint={`${DIFFICULTY[s.difficulty].hearts} ❤️ · ${DIFF_COPY[s.difficulty].line}`}>
          <div className="flex flex-wrap gap-2">
            {DIFFICULTIES.map((d) => (
              <Chip key={d} on={s.difficulty === d} onClick={() => update({ difficulty: d })}>
                <span className="font-display text-sm"><Txt>{DIFF_COPY[d].label}</Txt></span>
              </Chip>
            ))}
          </div>
        </Group>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Chip on={s.parties} onClick={() => update({ parties: !s.parties })}>
          <span className="font-display text-sm"><Icon name="disco" /> Party invites: {s.parties ? "on" : "off"}</span>
        </Chip>
        <Link
          href={`/play?${customToQuery(s)}`}
          className="border-4 border-outline bg-accent px-6 py-2 font-display text-lg text-outline shadow-pixel transition-transform hover:-translate-y-0.5"
        >
          Start custom run ▶
        </Link>
      </div>
    </div>
  );
}
