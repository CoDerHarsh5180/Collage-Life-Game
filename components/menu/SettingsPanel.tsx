"use client";

import { useEffect, useSyncExternalStore } from "react";
import { isMuted, setMuted, subscribeMuted } from "@/lib/sfx";
import { getMusicVolume, setMusicVolume, setScene, subscribeMusic } from "@/lib/music";
import { Icon } from "@/components/ui/Icon";

// Menu settings. Saved in the browser, used by every run.

export function SettingsPanel() {
  const muted = useSyncExternalStore(subscribeMuted, isMuted, () => false);
  const music = useSyncExternalStore(subscribeMusic, getMusicVolume, () => 0.5);
  // The menu plays the background track (it starts on the first click or key press).
  useEffect(() => { setScene("bg"); }, []);
  return (
    <div className="flex flex-col gap-4 border-4 border-outline bg-surface p-4 shadow-pixel">
    <div className="flex flex-wrap items-center gap-4">
      <label htmlFor="music-volume" className="font-display text-sm"><Icon name="music" /> Music</label>
      <input
        id="music-volume"
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(music * 100)}
        onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
        className="w-48 accent-[var(--color-accent)]"
      />
      <span className="w-12 font-display text-sm tabular-nums">{music === 0 ? "off" : `${Math.round(music * 100)}%`}</span>
    </div>
    <div className="flex flex-wrap items-center gap-4">
      <span className="font-display text-sm"><Icon name="sound" /> Sound effects</span>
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
      <span className="text-sm text-ink-muted">The in-game <Icon name="sound" /> button mutes music and effects together.</span>
    </div>
    </div>
  );
}
