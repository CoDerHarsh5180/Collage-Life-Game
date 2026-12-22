"use client";

import {
  calledNumber, type AttendanceTask, type ChoiceTask, type MathTask, type PanelId, type PanelState, type WritingTask,
} from "@/lib/engine";
import { PixelButton } from "@/components/ui/PixelButton";
import { send } from "@/store/gameStore";
import { ChoicePanel } from "./ChoicePanel";

// One component per mini-game. They only draw the task and turn clicks into panel button commands;
// the engine decides what the input means.

const press = (id: string) => send({ type: "panel", action: { type: "button", id } });

function Attendance({ task, ps }: { task: AttendanceTask; ps: PanelState }) {
  const called = calledNumber(task, ps.elapsedMs);
  const yours = called === task.roll;
  return (
    <div className="flex h-full items-center justify-between gap-3">
      <div className="font-num leading-none">
        <div className="text-sm text-ink-muted">prof calling…</div>
        <div className={`text-5xl ${yours ? "text-ok anim-blink" : "text-ink"}`}>#{called}</div>
        <div className="text-lg text-ink-muted">you are <span className="text-accent">#{task.roll}</span></div>
      </div>
      <PixelButton tone={yours ? "ok" : "accent"} className="text-sm" onClick={() => press("present")}>
        Present! <span className="opacity-60">↵</span>
      </PixelButton>
    </div>
  );
}

function Writing({ task }: { task: WritingTask }) {
  return (
    <div className="flex h-full flex-col justify-center gap-2">
      <div className="flex flex-wrap gap-x-3 font-num text-3xl leading-none">
        {task.words.map((w, i) => {
          if (i < task.wordIndex) return <span key={i} className="text-ok line-through decoration-2">{w}</span>;
          if (i > task.wordIndex) return <span key={i} className="text-ink-muted">{w}</span>;
          return (
            <span key={i}>
              <span className="text-ok">{task.typed}</span>
              <span className="border-b-4 border-accent text-ink">{w[task.typed.length]}</span>
              <span className="text-ink">{w.slice(task.typed.length + 1)}</span>
            </span>
          );
        })}
      </div>
      <div className="h-2 w-full border-2 border-outline bg-bg">
        <div className="h-full bg-info" style={{ width: `${(task.wordIndex / task.words.length) * 100}%` }} />
      </div>
    </div>
  );
}

const PAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

function Maths({ task }: { task: MathTask }) {
  return (
    <div className="flex h-full flex-col justify-center gap-2">
      <div className="font-num text-5xl leading-none whitespace-nowrap">
        {task.a} {task.op} {task.b} = <span className="inline-block min-w-[3ch] border-b-4 border-accent text-accent">{task.input || " "}</span>
      </div>
      <div className="flex gap-0.5">
        {PAD.map((d) => (
          <PixelButton key={d} tone="surface" className="flex-1 !border-2 !px-0 !py-0 font-num !text-lg" onClick={() => press(`digit:${d}`)}>{d}</PixelButton>
        ))}
        <PixelButton tone="surface" className="flex-1 !border-2 !px-0 !py-0 !text-sm" onClick={() => press("backspace")}>⌫</PixelButton>
        <PixelButton tone="ok" className="flex-1 !border-2 !px-0 !py-0 !text-sm" onClick={() => press("enter")}>↵</PixelButton>
      </div>
    </div>
  );
}

/** Draws whatever task the panel has right now. */
export function PanelBody({ id, ps }: { id: PanelId; ps: PanelState }) {
  if (ps.task === null) {
    return <div className="flex h-full items-center justify-center font-num text-2xl text-ink-muted">next one loading…</div>;
  }
  switch (id) {
    case "attendance": return <Attendance task={ps.task as AttendanceTask} ps={ps} />;
    case "writing": return <Writing task={ps.task as WritingTask} />;
    case "math": return <Maths task={ps.task as MathTask} />;
    case "phone":
    case "lab":
    case "exam": return <ChoicePanel task={ps.task as ChoiceTask} />;
  }
}
