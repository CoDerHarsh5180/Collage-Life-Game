import type { ButtonHTMLAttributes } from "react";

type Tone = "accent" | "ok" | "danger" | "surface";

const TONES: Record<Tone, string> = {
  accent: "bg-accent text-outline",
  ok: "bg-ok text-outline",
  danger: "bg-danger text-ink",
  surface: "bg-surface-raised text-ink",
};

/**
 * Pixel-style button. Never takes keyboard focus (tabIndex -1, no focus on mouse down), so game keys
 * like Enter and Space can't "click" it by accident.
 */
export function PixelButton({
  tone = "accent", className = "", ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      onMouseDown={(e) => e.preventDefault()}
      className={`border-4 border-outline px-3 py-1 font-display shadow-pixel-sm transition-transform enabled:hover:-translate-y-0.5 enabled:active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}
