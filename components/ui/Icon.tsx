import { Fragment, type ReactNode } from "react";
import { EMOJI_ICONS, ICON_SIZE, iconPaths, type IconName } from "@/lib/sprites/icons";

/** One of the game's own pixel icons. Sized like text (1em) unless `size` is given. */
export function Icon({ name, size, className = "", label }: { name: IconName; size?: number | string; className?: string; label?: string }) {
  const dim = size ?? "1em";
  return (
    <svg
      viewBox={`0 0 ${ICON_SIZE} ${ICON_SIZE}`}
      width={dim}
      height={dim}
      shapeRendering="crispEdges"
      className={`inline-block shrink-0 align-[-0.125em] ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {iconPaths(name).map((p) => <path key={p.fill} d={p.d} fill={p.fill} />)}
    </svg>
  );
}

// Longest emoji first, so "❤️" (with its variation selector) wins over "❤".
const EMOJI_RE = new RegExp(
  `(${Object.keys(EMOJI_ICONS).sort((a, b) => b.length - a.length).map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
  "gu",
);

/**
 * Text with our pixel icons in place of known emoji: <Txt>{"+8 🪙"}</Txt>. Unknown emoji stay as they are
 * (e.g. emoji in AI-written texts). Use it wherever copy with emoji is shown.
 */
export function Txt({ children }: { children: string | number | null | undefined }): ReactNode {
  if (children === null || children === undefined) return null;
  const text = String(children);
  const parts = text.split(EMOJI_RE);
  if (parts.length === 1) return text;
  return parts.map((part, i) => {
    const icon = i % 2 === 1 ? EMOJI_ICONS[part] : undefined;
    return icon ? <Icon key={i} name={icon} label={undefined} /> : <Fragment key={i}>{part}</Fragment>;
  });
}
