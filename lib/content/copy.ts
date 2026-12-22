import type { EnjoyKind, OverReason, PanelId, PerkId } from "@/lib/engine";

// Gen Z copy bank (docs/PLAN.md section 5). Local lists; the AI adds fresh lines on top later.

export const PANEL_META: Record<PanelId, { icon: string; name: string; hint: string }> = {
  attendance: { icon: "🎓", name: "Attendance", hint: "Enter when YOUR roll no. is called" },
  writing: { icon: "✍️", name: "Assignment", hint: "type the words" },
  math: { icon: "🧮", name: "Quick Maths", hint: "digits + Enter" },
  phone: { icon: "📱", name: "Phone", hint: "1 2 3 to reply" },
  lab: { icon: "💡", name: "Lab", hint: "1-5: what comes next?" },
  exam: { icon: "📝", name: "Exam", hint: "1-4 to answer" },
};

export const INVITES: Record<EnjoyKind, { icon: string; text: string }> = {
  freshers: { icon: "🎉", text: "Freshers party tonight. you pulling up?" },
  djNight: { icon: "🪩", text: "DJ night tonight. you pulling up?" },
  birthday: { icon: "🎂", text: "bestie's bday at the canteen. no excuses" },
  cricket: { icon: "🏏", text: "hostel cricket match. we need an 11th" },
  movie: { icon: "🍿", text: "movie night on the terrace?" },
  fest: { icon: "🎪", text: "Fest is lowkey mandatory. coming?" },
};

/** Big banner while a party runs: name, and a vibe line under it. */
export const PARTY_BANNER: Record<EnjoyKind, { name: string; vibe: string; confetti: string }> = {
  freshers: { name: "FRESHERS NIGHT", vibe: "seniors are doing the worm. iconic.", confetti: "🎉✨🎈" },
  djNight: { name: "DJ NIGHT", vibe: "bass so loud the deadlines can't find you", confetti: "🪩🎶✨" },
  birthday: { name: "BDAY BASH", vibe: "cake on face, as tradition demands", confetti: "🎂🎈🎉" },
  cricket: { name: "HOSTEL CRICKET", vibe: "one tip one hand, no arguing", confetti: "🏏🏆✨" },
  movie: { name: "MOVIE NIGHT", vibe: "someone is definitely talking through it", confetti: "🍿🎬⭐" },
  fest: { name: "FEST MODE", vibe: "main character energy loading…", confetti: "🎪🎡🎊" },
};

/** One is picked at random on each miss, so the same panel doesn't say the same thing every time. */
export const MISS_LINES: Record<PanelId, string[]> = {
  attendance: ["Prof marked you absent. L.", "proxy didn't work 😭", "attendance at 74%, crying"],
  writing: ["assignment ghosted you 👻", "deadline said bye 👋", "ChatGPT can't save you now"],
  math: ["maths said no 📉", "calculator? never met her", "brain.exe stopped 🧮"],
  phone: ["left Mom on read, ur cooked", "seen at 2:14 pm 💀", "group chat moved on without you"],
  lab: ["the pattern won 💀", "lab partner carried. not today", "brain.exe: pattern not found"],
  exam: ["blanked on the exam 💀", "answer sheet: 🫥", "should've studied, no cap"],
};

/** When a key is ignored, say why (once in a while, not on every press). */
export const BLOCKED_LINES = {
  refocusing: "brain still loading… 🧠",
  onBreak: "you're on break bestie 😴",
  partying: "you're literally at a party 🪩",
};

export const OVER_LINES: Record<OverReason, string> = {
  hearts: "academically cooked 💀",
  energy: "burnt out. go touch grass 🌱",
};

export const ORDER_LINES = {
  broke: "broke 💸",
  onTheWay: "rider is 2 min away (he is not) 🛵",
  unavailable: "not now",
};

export const LOW_ENERGY_LINE = "social battery low 🪫";
export const COMBO_LOST_LINE = "combo fumbled, L";
export const ORDER_PLACED_LINE = "order placed, rider on the way 🛵";
export const WIN_LINE = "you survived the semester. no cap. 🎓";

/** Custom runs (menu "Custom game"). */
export const CUSTOM_LINES = {
  endlessHint: "♾️ No timer. Every minute, deadlines get faster and 🔋 drains faster. How long can you last?",
  partiesOn: "🪩 Party invites on: going pauses every deadline.",
  partiesOff: "🪩 Party invites off: rest with Space and food.",
  keys: "Tab → most urgent · Shift+1–6 jump to a task · Shift+Q/W/E/R food · Space rest",
  won: "run cleared. you're him/her/them fr 🏆",
};

/** One new idea per level, shown on the level intro. */
export const LEVEL_HINTS: Record<number, string[]> = {
  1: ["TAB jumps to the most urgent panel ⚠️. Arrows, Shift+number or click work too.", "Keys only go to the yellow panel.", "Finish early = more 🪙. Miss = -1 ❤️."],
  2: ["Your 🔋 now drains while you work. Hold SPACE to rest.", "Shift+Q water, Shift+W chai, Shift+E Maggi. Parties pause all deadlines 🪩"],
  3: ["Phone's buzzing. Ignore it and your 🔋 pays.", "5 in a row = LOCKED IN 🔒 (more coins)."],
  4: ["Lab opened. Fest week: more parties, pizza unlocked 🍕."],
  5: ["Finals. No lectures, only exams. Everything is faster."],
};

export const PERK_REFUSED = {
  broke: "can't afford it 💸",
  maxed: "hearts already full ❤️",
  owned: "you already have it",
};

/** Level shop: what each perk does, in plain words + the real-life meaning. */
export const PERK_COPY: Record<PerkId, { what: string; irl: string }> = {
  medCert: { what: "+1 ❤️ (max 5)", irl: "bro got a med cert for attendance" },
  planner: { what: "all deadlines +15%", irl: "planning ahead, who knew" },
  headphones: { what: "texts expire 30% slower", irl: "muting distractions" },
  studyGroup: { what: "easier Maths and Lab", irl: "asking for help is valid" },
  chaiSub: { what: "chai costs half", irl: "small daily rituals" },
};

/** One line per level for the menu's level select. */
export const LEVEL_TAGLINES: Record<number, string> = {
  1: "tutorial. 2 tabs. you got this",
  2: "maths joins. energy starts draining",
  3: "your phone won't stop buzzing",
  4: "lab + parties + pizza. chaos",
  5: "no lectures. only exams. faster",
};
