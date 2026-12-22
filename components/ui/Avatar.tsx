import type { CSSProperties } from "react";
import { AVATARS, type AvatarId } from "@/lib/online/shared";

// Player characters from Kenney's "Pixel Platformer" (CC0, www.kenney.nl): a 9x3 sheet of 24px tiles.
// Each character has two frames side by side; `walk` flips between them.

const SHEET = "/sprites/kenney-characters.png";
const TILE = 24;
const SHEET_W = 216;
const SHEET_H = 72;

/** Tile of each character's first frame: [column, row]. */
const FRAME: Record<AvatarId, [number, number]> = {
  green: [0, 0], blue: [2, 0], pink: [4, 0], yellow: [6, 0], beige: [0, 1], box: [2, 1],
};

export const AVATAR_LABEL: Record<AvatarId, string> = {
  green: "Hosteller", blue: "Topper", pink: "Fest head", yellow: "Day scholar", beige: "Backbencher", box: "The box",
};

export { AVATARS };

export function Avatar({ id, scale = 2, walk = false, className = "" }: { id: AvatarId; scale?: number; walk?: boolean; className?: string }) {
  const [col, row] = FRAME[id];
  const size = TILE * scale;
  const style = {
    width: size,
    height: size,
    backgroundImage: `url(${SHEET})`,
    backgroundSize: `${SHEET_W * scale}px ${SHEET_H * scale}px`,
    backgroundPosition: `${-col * size}px ${-row * size}px`,
    imageRendering: "pixelated",
    "--avatar-x": `${-col * size}px`,
    "--avatar-step": `${size * 2}px`,
  } as CSSProperties;
  return (
    <span
      role="img"
      aria-label={AVATAR_LABEL[id]}
      className={`inline-block shrink-0 ${walk ? "anim-avatar-walk" : ""} ${className}`}
      style={style}
    />
  );
}
