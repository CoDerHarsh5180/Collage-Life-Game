"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { useGame } from "@/store/gameStore";
import { Icon } from "@/components/ui/Icon";

export default function PlayError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const restart = () => {
    useGame.getState().restart();
    retry();
  };

  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-4 text-center">
      <h2 className="font-display text-3xl text-accent">bro the game tripped <Icon name="skull" /></h2>
      <p className="text-ink-muted">Something broke on our side, not yours.</p>
      <button
        type="button"
        onClick={restart}
        className="border-4 border-outline bg-accent px-4 py-2 font-display text-outline shadow-pixel"
      >
        Restart level
      </button>
    </main>
  );
}
