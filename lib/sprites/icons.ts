// The game's own pixel icons, drawn as code like the student: 8x8, one char per pixel, "." = clear.
// Colors are palette tokens (Sweetie 16), never raw hex. Add an icon = add a grid here (+ an emoji alias
// below if text should turn into it).

const PALETTE: Record<string, string> = {
  k: "var(--p-night)", p: "var(--p-plum)", r: "var(--p-red)", o: "var(--p-orange)", y: "var(--p-yellow)",
  l: "var(--p-lime)", g: "var(--p-green)", t: "var(--p-teal)", n: "var(--p-navy)", b: "var(--p-blue)",
  s: "var(--p-sky)", c: "var(--p-cyan)", w: "var(--p-white)", i: "var(--p-silver)", a: "var(--p-slate)",
  e: "var(--p-steel)",
};

export const ICONS = {
  heart: ["........", ".rr..rr.", "rwrrrrrr", "rrrrrrrr", "rrrrrrrr", ".rrrrrr.", "..rrrr..", "...rr..."],
  heartEmpty: ["........", ".aa..aa.", "aeaaaaaa", "aaaaaaaa", "aaaaaaaa", ".aaaaaa.", "..aaaa..", "...aa..."],
  coin: ["..oooo..", ".oyyyyo.", "oywyyyyo", "oyyooyyo", "oyyooyyo", "oyyyyyyo", ".oyyyyo.", "..oooo.."],
  battery: ["...ii...", "..iiii..", "..illi..", "..iggi..", "..iggi..", "..iggi..", "..iggi..", "..iiii.."],
  batteryLow: ["...ii...", "..iiii..", "..ieei..", "..ieei..", "..ieei..", "..ieei..", "..irri..", "..iiii.."],
  water: ["...s....", "...s....", "..sss...", "..scs...", ".sssss..", ".swsss..", ".sssss..", "..sss..."],
  chai: [".w..w...", "..w..w..", "........", "wwwwww..", "woooowww", "woooow.w", "woooowww", ".wwww..."],
  maggi: ["..y.y.y.", ".y.y.y..", "..y.y.y.", "yyyyyyyy", "rrrrrrrr", ".rwrrrr.", "..rrrr..", "........"],
  pizza: ["oooooooo", ".yryyry.", ".yyyyyy.", "..yryy..", "..yyyy..", "...yy...", "...y....", "........"],
  cap: ["...bb...", ".bbbbbb.", "bbbbbbbb", ".bbbbbby", "..nnnn.y", "..nnnn.y", "..nnnn..", "........"],
  pen: ["......rr", ".....yrr", "....yyy.", "...yyy..", "..yyy...", ".oyy....", ".io.....", "i......."],
  calc: ["aaaaaaaa", "acccccca", "aaaaaaaa", "awawawya", "aaaaaaaa", "awawawya", "aaaaaaaa", "awawawya"],
  phone: [".aaaaa..", ".accca..", ".acsca..", ".accca..", ".accca..", ".aaaaa..", ".aawaa..", ".aaaaa.."],
  bug: [".l....l.", "..l..l..", "..gggg..", "lggggggl", "..gkgg..", "lggggkgl", "..gggg..", ".l....l."],
  exam: [".wwwwww.", ".waaaaw.", ".wwwwww.", ".waaaaw.", ".wwwwww.", ".waaarw.", ".wwwwrw.", ".wwwwww."],
  timer: ["..yyy...", "...y....", "..iiii..", ".iwwwwi.", ".iwwkwi.", ".iwwkwi.", ".iwwwwi.", "..iiii.."],
  fire: ["...r....", "..ro..r.", ".roo.ro.", ".rooooo.", "roooyoor", "rooyyyor", ".ryywyr.", "..rrrr.."],
  star: ["...yy...", "...yy...", "yyyyyyyy", ".yyyyyy.", "..yyyy..", ".yyyyyy.", ".yy..yy.", "y......y"],
  lock: ["..iiii..", ".i....i.", ".i....i.", "yyyyyyyy", "yyyyyyyy", "yyyooyyy", "yyyooyyy", "yyyyyyyy"],
  sound: ["...w....", "..ww.s..", "wwww..s.", "wwww..s.", "wwww..s.", "wwww..s.", "..ww.s..", "...w...."],
  mute: ["...w....", "..ww....", "wwww.r.r", "wwww..r.", "wwww.r.r", "wwww....", "..ww....", "...w...."],
  disco: ["...i....", "...i....", "..sccs..", ".scwcsc.", ".csccsc.", ".sccscs.", "..cscs..", "...ss..."],
  trophy: ["yyyyyyyy", "ywyyyyyy", ".yyyyyy.", "..yyyy..", "...yy...", "...yy...", "..oooo..", ".oooooo."],
  sleep: ["....www.", "......w.", ".....w..", "....www.", "www.....", "..w.....", ".w......", "www....."],
  warning: ["...yy...", "...yy...", "..ykky..", "..ykky..", ".yykkyy.", ".yyyyyy.", "yyykkyyy", "yyyyyyyy"],
  infinity: ["........", "........", ".cc..cc.", "c..cc..c", "c..cc..c", ".cc..cc.", "........", "........"],
  sparkle: ["...y....", "...y....", "..yyy...", "yyywyyy.", "..yyy...", "...y....", "...y..w.", "......w."],
  skull: [".iiiiii.", "iwwwwwwi", "wkkwwkkw", "wkkwwkkw", "wwwkkwww", ".wwwwww.", ".wkwkww.", "..wwww.."],
  check: ["gggggggg", "ggggggwg", "gggggwgg", "gwgggwgg", "ggwgwggg", "gggwgggg", "gggggggg", "gggggggg"],
  cross: ["rr....rr", ".rr..rr.", "..rrrr..", "...rr...", "...rr...", "..rrrr..", ".rr..rr.", "rr....rr"],
  share: ["...w....", "..www...", ".w.w.w..", "...w....", "s..w...s", "s......s", "s......s", "ssssssss"],
  scooter: ["....ii..", ".....i..", "rrrrri..", "rrrrrrr.", ".rrrrrr.", ".aa..aa.", ".aa..aa.", "........"],
  cake: ["..y.y.y.", "..w.w.w.", "wwwwwwww", "rwrwrwrw", "oooooooo", "wwwwwwww", "oooooooo", "........"],
  bat: ["......oo", ".....ooo", "....ooo.", "...ooo..", "..ooo...", ".ii.....", "ii....rr", "i.....rr"],
  popcorn: [".w.ww.w.", "wwwwwwww", "rwrwrwrw", "rwrwrwrw", ".rwrwrw.", ".rwrwrw.", "..rwrw..", "........"],
  tent: ["...rr...", "...w....", "..rwr...", ".rwrwr..", "rwrwrwr.", "wrwrwrw.", "rwrkkwr.", "wrwkkrw."],
  music: ["...wwww.", "...wwww.", "...w..w.", "...w..w.", ".ww..ww.", "www.www.", "www.www.", ".w...w.."],
  pause: ["........", ".ww..ww.", ".ww..ww.", ".ww..ww.", ".ww..ww.", ".ww..ww.", ".ww..ww.", "........"],
  mask: ["..oooo..", ".oooooo.", "okkookko", "oooooooo", "iwwwwwwi", ".wwwwww.", "..wwww..", "........"],
  calendar: ["r.r..r.r", "rrrrrrrr", "wwwwwwww", "wawawaww", "wwwwwwww", "wawarawa", "wwwwwwww", "........"],
  headphones: ["..aaaa..", ".a....a.", "a......a", "a......a", "rr....rr", "rr....rr", "rr....rr", "........"],
  group: [".oo..oo.", ".oo..oo.", "........", "bbbbssss", "bbbbssss", "bbbbssss", "........", "........"],
  bulb: ["..yyyy..", ".yyyyyy.", ".yywyyy.", ".yyyyyy.", "..yyyy..", "..iiii..", "..iiii..", "...ii..."],
  ghost: ["..wwww..", ".wwwwww.", ".wkwwkw.", ".wwwwww.", ".wwwwww.", ".wwwwww.", ".w.ww.w.", "........"],
  party: ["......y.", ".y..r...", "....s..y", "..oo....", ".ooyo.r.", ".oyyo...", "ooyo..s.", "oo......"],
} satisfies Record<string, string[]>;

export type IconName = keyof typeof ICONS;

/** Emoji in copy and UI text that the <Txt> component draws as our own icons instead. */
export const EMOJI_ICONS: Record<string, IconName> = {
  "❤️": "heart", "❤": "heart", "💘": "heart", "🖤": "heartEmpty",
  "🪙": "coin", "💸": "coin", "🔋": "battery", "🪫": "batteryLow",
  "💧": "water", "☕": "chai", "🫖": "chai", "🧋": "chai", "🍜": "maggi", "🍕": "pizza",
  "🎓": "cap", "✍️": "pen", "✍": "pen", "🧮": "calc", "📱": "phone", "🐛": "bug", "📝": "exam",
  "⏱": "timer", "⏱️": "timer", "🔥": "fire", "⭐": "star", "🔒": "lock", "🔊": "sound", "🔇": "mute",
  "🪩": "disco", "🏆": "trophy", "😴": "sleep", "⚠️": "warning", "⚠": "warning", "♾️": "infinity", "♾": "infinity",
  "✨": "sparkle", "💀": "skull", "✅": "check", "❌": "cross", "📤": "share", "🛵": "scooter",
  "🎂": "cake", "🏏": "bat", "🍿": "popcorn", "🎪": "tent", "🎶": "music", "⏸": "pause", "⏸️": "pause",
  "😷": "mask", "📅": "calendar", "🎧": "headphones", "👥": "group", "💡": "bulb", "👻": "ghost",
  "🎉": "party", "🎊": "party", "🎈": "party",
};

export const ICON_SIZE = 8;
export const ICON_COLORS = Object.keys(PALETTE);

const cache = new Map<IconName, { fill: string; d: string }[]>();

/** One SVG path per color (not 64 rects), cached: icons appear many times per frame. */
export function iconPaths(name: IconName): { fill: string; d: string }[] {
  const hit = cache.get(name);
  if (hit) return hit;
  const byColor = new Map<string, string>();
  ICONS[name].forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== ".") byColor.set(ch, `${byColor.get(ch) ?? ""}M${x} ${y}h1v1h-1z`);
  }));
  const paths = [...byColor].map(([ch, d]) => ({ fill: PALETTE[ch], d }));
  cache.set(name, paths);
  return paths;
}
