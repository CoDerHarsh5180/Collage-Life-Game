"use client";

import { useSyncExternalStore } from "react";
import { isMuted, setMuted, subscribeMuted } from "@/lib/sfx";
import { Icon } from "@/components/ui/Icon";

/** Sound on/off, remembered between visits. tabIndex -1 so Space and Enter stay game keys. */
export function MuteButton({ className = "" }: { className?: string }) {
  const muted = useSyncExternalStore(subscribeMuted, isMuted, () => false);
  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={() => setMuted(!muted)}
      title={muted ? "Sound off: click to turn on" : "Sound on: click to mute"}
      aria-label={muted ? "Unmute sound" : "Mute sound"}
      className={`border-2 border-outline bg-surface-raised px-1.5 leading-none shadow-pixel-sm ${className}`}
    >
      <Icon name={muted ? "mute" : "sound"} />
    </button>
  );
}
