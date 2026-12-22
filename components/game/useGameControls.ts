"use client";

import { useEffect } from "react";
import { levelOf, nextUrgent, type Dir } from "@/lib/engine";
import { send, useGame } from "@/store/gameStore";

/** Shift + these keys buy the 1st..4th item in the hub's shop bar (water, chai, maggi, pizza). */
export const ORDER_KEYS = ["Q", "W", "E", "R"] as const;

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
 * Keyboard: arrows move focus, Tab jumps to the most urgent panel, Shift+1..9 jumps to that panel (plain digits are answers in some panels), Shift+Q/W/E/R orders food, Space is held for a break, Escape pauses, Enter starts a level (the shop is mouse only, so a late Enter never skips it),
 * everything else (letters, digits, Enter, Backspace) goes to the focused panel only.
 */
export function useKeyboard(): void {
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      // Some browsers and extensions ("Go back with Backspace") go Back on Backspace: never leave the game
      // by accident, in any phase. We listen in the capture phase on window, the first stop of every key
      // event, and stop it here so page-level listeners never see it. useBackGuard catches the rest.
      if (e.key === "Backspace") {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const phase = useGame.getState().game?.phase;
      if (!phase) return;

      // Tab: jump to the most urgent other panel (closest deadline). Never moves browser focus.
      if (e.key === "Tab") {
        e.preventDefault();
        const game = useGame.getState().game;
        const target = game && phase === "playing" ? nextUrgent(game) : null;
        if (target) send({ type: "focus", panel: target });
        return;
      }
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
      const orderIndex = e.shiftKey ? ORDER_KEYS.findIndex((k) => e.code === `Key${k}`) : -1;
      if (orderIndex >= 0) {
        e.preventDefault();
        const game = useGame.getState().game;
        const item = game ? levelOf(game).items[orderIndex] : undefined;
        if (item && phase === "playing") send({ type: "order", item });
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
    window.addEventListener("keydown", onDown, { capture: true });
    window.addEventListener("keyup", onUp, { capture: true });
    return () => {
      window.removeEventListener("keydown", onDown, { capture: true });
      window.removeEventListener("keyup", onUp, { capture: true });
    };
  }, []);
}

/**
 * While a level is running, Back (a key, an extension, the browser button, a mouse side button) pauses
 * the game instead of leaving it: we keep one extra history entry for this page and eat the first Back.
 * From the pause screen, Back works normally, so the player is never trapped.
 */
export function useBackGuard(): void {
  const running = useGame((st) => st.game?.phase === "playing");
  useEffect(() => {
    if (!running) return;
    const GUARD = "omtBackGuard";
    if (!(window.history.state as Record<string, unknown> | null)?.[GUARD]) {
      window.history.pushState({ ...window.history.state, [GUARD]: true }, "", window.location.href);
    }
    const onPop = () => send({ type: "pause" }); // we are now on the entry below the guard: same URL, game paused
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [running]);
}
