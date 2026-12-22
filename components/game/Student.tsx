"use client";

import { isPartying } from "@/lib/engine";
import type { Mood } from "@/lib/sprites/student";
import { useGame } from "@/store/gameStore";
import { StudentSprite } from "./StudentSprite";
import { Txt } from "@/components/ui/Icon";

const BUBBLE: Partial<Record<Mood, string>> = {
  sleep: "Zzz… 5 more mins",
  dance: "🪩 no thoughts, just vibes",
  eat: "😋",
  tired: "😮‍💨",
  cooked: "🪫 cooked",
};

export function Student() {
  const mood = useGame((st): Mood => {
    const g = st.game;
    if (!g) return "fresh";
    if (isPartying(g)) return "dance";
    if (g.onBreak) return "sleep";
    if (st.eatingUntil > performance.now()) return "eat";
    if (g.energy < 30) return "cooked";
    if (g.energy < 60) return "tired";
    return "fresh";
  });
  const facesLeft = useGame((st) => (st.game ? st.game.panelOrder.indexOf(st.game.focus) < 3 : true));
  const anim = mood === "dance" ? "anim-dance" : mood === "sleep" ? "" : "anim-bob";

  return (
    <div className="relative flex flex-col items-center">
      <div className="mb-1 h-7 font-display text-sm text-ink-muted"><Txt>{BUBBLE[mood] ?? ""}</Txt></div>
      <div className="flex items-center gap-2">
        <span className={`font-num text-2xl text-accent ${facesLeft ? "" : "invisible"}`}>◄····</span>
        {/* Animation on the wrapper, flip on the svg: both use transform. */}
        <div className={anim}>
          <StudentSprite mood={mood} flip={facesLeft} />
        </div>
        <span className={`font-num text-2xl text-accent ${facesLeft ? "invisible" : ""}`}>····►</span>
      </div>
    </div>
  );
}
