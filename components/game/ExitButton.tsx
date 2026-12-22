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
      tabIndex={-1} // keep Space/Enter for the game, not this button
      onClick={() => {
        if (useGame.getState().askQuit()) router.push("/");
      }}
      title="Back to the menu"
      className={`flex flex-1 items-center justify-center gap-2 border-4 border-outline bg-surface-raised px-3 py-1 font-display text-sm shadow-pixel-sm hover:bg-danger hover:text-outline ${className}`}
    >
      <Icon name="cross" /> Exit to menu
    </button>
  );
}
