"use client";

import type { ChoiceTask } from "@/lib/engine";
import { send } from "@/store/gameStore";
import { Txt } from "@/components/ui/Icon";

// Phone, Lab and Exam share this: a prompt and numbered options (keys 1-n or click).
// Options already tried wrong are crossed out.

const pick = (i: number) => send({ type: "panel", action: { type: "button", id: `choice:${i}` } });

function Option({ i, text, tried, icon }: { i: number; text: string; tried: boolean; icon: boolean }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      disabled={tried}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => pick(i)}
      className={`relative flex min-w-0 items-center border-2 border-outline leading-tight enabled:hover:bg-surface-raised disabled:opacity-40 ${
        icon ? "flex-col gap-0.5 bg-bg py-1 text-2xl" : "gap-2 bg-surface px-1.5 py-0.5 text-left text-sm"
      } ${tried ? "line-through decoration-danger decoration-2" : ""}`}
    >
      <span className="shrink-0 font-display text-xs text-accent">{i + 1}</span>
      <span className="min-w-0 truncate">{text ? <Txt>{text}</Txt> : " "}</span>
      {/* A crossed-out icon has no text to strike through, so draw the cross. */}
      {icon && tried && <span className="absolute inset-0 flex items-center justify-center font-display text-3xl text-danger">✕</span>}
    </button>
  );
}

export function ChoicePanel({ task }: { task: ChoiceTask }) {
  // Lab: the prompt is a row of icons and the options are single icons, side by side.
  const icon = task.kind === "lab";
  const grid = task.kind === "exam" ? "grid grid-cols-2" : icon ? "grid grid-cols-5" : "flex flex-col";
  return (
    <div className={`flex h-full flex-col overflow-hidden ${icon ? "justify-center gap-2" : "gap-1"}`}>
      <div className={icon ? "text-center text-2xl tracking-widest whitespace-nowrap" : "leading-tight"}>
        {task.from && <span className="mr-1 font-display text-xs text-info"><Txt>{task.from}</Txt></span>}
        <span className={icon ? "" : "text-lg"}><Txt>{task.prompt}</Txt></span>
      </div>
      <div className={`${grid} min-h-0 gap-1`}>
        {task.options.map((text, i) => (
          <Option key={i} i={i} text={text} tried={task.tried.includes(i)} icon={icon} />
        ))}
      </div>
    </div>
  );
}
