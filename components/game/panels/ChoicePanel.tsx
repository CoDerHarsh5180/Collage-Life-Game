"use client";

import type { ChoiceTask } from "@/lib/engine";
import { send } from "@/store/gameStore";
import { Txt } from "@/components/ui/Icon";

// Phone, Lab and Exam share this: a prompt and numbered options (keys 1-n or click).
// Options already tried wrong are crossed out.

const pick = (i: number) => send({ type: "panel", action: { type: "button", id: `choice:${i}` } });

function Option({ i, text, tried, mono }: { i: number; text: string; tried: boolean; mono: boolean }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      disabled={tried}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => pick(i)}
      className={`flex min-w-0 items-center gap-2 border-2 border-outline px-1.5 text-left leading-tight enabled:hover:bg-surface-raised disabled:opacity-40 ${
        mono ? "bg-bg py-0 font-num text-lg leading-none" : "bg-surface py-0.5 text-sm"
      } ${tried ? "line-through decoration-danger decoration-2" : ""}`}
    >
      <span className="shrink-0 font-display text-xs text-accent">{i + 1}</span>
      <span className={`min-w-0 ${mono ? "whitespace-pre" : "truncate"}`}>{text ? <Txt>{text}</Txt> : " "}</span>
    </button>
  );
}

export function ChoicePanel({ task }: { task: ChoiceTask }) {
  const mono = task.kind === "lab";
  const grid = task.kind === "exam" ? "grid grid-cols-2" : "flex flex-col";
  return (
    <div className="flex h-full flex-col gap-1 overflow-hidden">
      {/* Lab's prompt ("find the bug") is already the tile hint; its 5 lines need the room. */}
      {!mono && (
        <div className="leading-tight">
          {task.from && <span className="mr-1 font-display text-xs text-info"><Txt>{task.from}</Txt></span>}
          <span className="text-lg"><Txt>{task.prompt}</Txt></span>
        </div>
      )}
      <div className={`${grid} min-h-0 ${mono ? "gap-0.5" : "gap-1"}`}>
        {task.options.map((text, i) => (
          <Option key={i} i={i} text={text} tried={task.tried.includes(i)} mono={mono} />
        ))}
      </div>
    </div>
  );
}
