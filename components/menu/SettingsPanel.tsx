"use client";

import { useSyncExternalStore } from "react";
import { isMuted, setMuted, subscribeMuted } from "@/lib/sfx";

// Menu settings. Saved in the browser, used by every run.

export function SettingsPanel() {
  const muted = useSyncExternalStore(subscribeMuted, isMuted, () => false);
  return (
    <div className="flex flex-wrap items-center gap-4 border-4 border-outline bg-surface p-4 shadow-pixel">
      <span className="font-display text-sm">🔊 Sound effects</span>
      <div className="flex gap-2" role="radiogroup" aria-label="Sound effects">
        {[false, true].map((m) => (
          <button
            key={String(m)}
            type="button"
            role="radio"
            aria-checked={muted === m}
            onClick={() => setMuted(m)}
            className={`border-4 border-outline px-3 py-1 font-display text-sm shadow-pixel-sm ${muted === m ? "bg-accent text-outline" : "bg-surface-raised text-ink"}`}
          >
            {m ? "off" : "on"}
          </button>
        ))}
      </div>
      <span className="text-sm text-ink-muted">You can also mute in-game with the 🔊 button or from the pause screen.</span>
    </div>
  );
}
