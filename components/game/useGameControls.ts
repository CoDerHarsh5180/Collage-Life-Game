"use client";

import { useEffect } from "react";
import type { Dir } from "@/lib/engine";
import { send, useGame } from "@/store/gameStore";

const ARROWS: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

/** requestAnimationFrame loop: one engine step per frame with the real dt (the engine clamps spikes). */
export function useGameLoop(): void {
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      useGame.getState().tick(now - last);
      last = now;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // Auto-pause when the tab is hidden or the window loses focus.
    const pause = () => send({ type: "pause" });
    const onVisibility = () => { if (document.hidden) pause(); };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", pause);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", pause);
    };
  }, []);
}

/**
 * Keyboard: arrows move focus, Shift+1..9 jumps to that panel (plain digits are answers in some panels), Space is held for a break, Escape pauses, Enter starts a level (the shop is mouse only, so a late Enter never skips it),
 * everything else (letters, digits, Enter, Backspace) goes to the focused panel only.
 */
export function useKeyboard(): void {
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      // Some browsers go Back on Backspace: never leave the game by accident, in any phase.
      if (e.key === "Backspace") e.preventDefault();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const phase = useGame.getState().game?.phase;
      if (!phase) return;

      if (ARROWS[e.key]) {
        e.preventDefault();
        send({ type: "focusMove", dir: ARROWS[e.key] });
        return;
      }
      // e.code, not e.key: Shift+1 is "!" on US keyboards and something else on others.
      const slot = e.shiftKey ? /^(?:Digit|Numpad)([1-9])$/.exec(e.code) : null;
      if (slot) {
        e.preventDefault();
        const panel = useGame.getState().game?.panelOrder[Number(slot[1]) - 1];
        if (panel) send({ type: "focus", panel });
        return;
      }
      if (e.key === " ") {
        e.preventDefault();
        if (!e.repeat) send({ type: "break", down: true });
        return;
      }
      if (e.key === "Escape") {
        send({ type: phase === "paused" ? "resume" : "pause" });
        return;
      }
      if (e.key === "Enter" && phase === "intro") {
        e.preventDefault();
        send({ type: "start" });
        return;
      }
      if (phase !== "playing") return;
      if (e.key === "Enter" || e.key === "Backspace" || /^[a-z0-9]$/i.test(e.key)) {
        e.preventDefault();
        send({ type: "panel", action: { type: "key", key: e.key } });
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === " ") {
        e.preventDefault();
        send({ type: "break", down: false });
      }
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);
}
