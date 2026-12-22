import { STUDENT_SIZE, studentPixels, type Mood } from "@/lib/sprites/student";

/** The student as pixels. Pure drawing, no game state: used by the hub and the menu. */
export function StudentSprite({ mood, scale = 8, flip = false }: { mood: Mood; scale?: number; flip?: boolean }) {
  return (
    <svg
      viewBox={`0 0 ${STUDENT_SIZE.w} ${STUDENT_SIZE.h}`}
      width={STUDENT_SIZE.w * scale}
      height={STUDENT_SIZE.h * scale}
      style={{ transform: `${flip ? "scaleX(-1)" : ""} ${mood === "sleep" ? "rotate(-8deg)" : ""}` }}
      aria-label={`student, ${mood}`}
    >
      {studentPixels(mood).map((p) => <rect key={`${p.x},${p.y}`} x={p.x} y={p.y} width={1} height={1} fill={p.fill} />)}
    </svg>
  );
}
