"use client";

import { useRouter } from "next/navigation";
import { useGame } from "@/store/gameStore";
import { Icon } from "@/components/ui/Icon";

// Back to the menu from inside a game. Mid-run it pauses and asks first (see the paused card);
// on the intro, shop or results it just leaves.
export function ExitButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.currentTarget.blur(); // keep Space/Enter for the game, not this button
        if (useGame.getState().askQuit()) router.push("/");
      }}
      title="Back to the menu"
      className={`flex items-center gap-1 border-2 border-outline bg-surface-raised px-2 py-0.5 font-display text-xs shadow-pixel-sm hover:bg-danger hover:text-outline ${className}`}
    >
      <Icon name="cross" /> Exit
    </button>
  );
}
