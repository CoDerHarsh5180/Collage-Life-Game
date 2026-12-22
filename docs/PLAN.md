# One More Tab: Game Plan (working title)

Status: planning. LARPATHON, Dec 22 2026, 11:45 AM to 6:00 PM IST, solo. This is the source of truth for the
architecture, the design system and the build order. Update it when a decision changes.

## Goals

- **Real problem:** college life, where lectures, assignments, phone, body and money all need attention
  at the same time. Ignore one and it falls apart; do everything without rest and you burn out.
- **How the game shows it:** several tiny games run at once around a pixel student. You switch between them
  (context switching), keep deadlines, and take breaks before burnout.
- **How you solve it (the real-life answer):** balance. Batch work, rest on purpose, mute distractions,
  look after your body. Each of these is a mechanic.
- Funny, fully interactive, and **reliable**: it never breaks in front of a judge (fallback for every AI call).
- PC first (keyboard + mouse). Every action also has an on-screen button.

Out of scope (for the 6 hours):
- Accounts, backend database, leaderboard, multiplayer, sockets.
- Phone layout (stretch goal only).

## 1. Architecture: four layers

| Layer | Folder | Does | Must not know about |
|---|---|---|---|
| Engine | `lib/engine/` | Game rules: levels, panels, tasks, deadlines, hearts, burnout, focus, scoring | React, DOM, pixels, colors |
| Renderer | `components/game/` + `lib/sprites/` | Draws engine state as DOM tiles + pixel sprites (SVG), animations | Game rules |
| Design system | `components/ui/`, `styles/` | Tokens, pixel theme, generic UI components | The game |
| Features / screens | `app/**`, `components/features/` | Menu, play, level intro, coping cards, game over, report card, AI route | How tiles are drawn |

### Engine rules

- **Pure TypeScript, no timers inside.** `step(state, dtMs, inputs) -> state`. The loop calls it.
- **Driven by config.** `levels.ts` lists each level: duration, which panels are open, speed multiplier.
  Nothing about difficulty is hard-coded in panels.
- **Panels are plugins.** Each mini-game is one module in `lib/engine/panels/` with the same interface:

  ```ts
  interface PanelDef<S> {
    id: PanelId;                       // 'attendance' | 'writing' | 'math' | 'phone' | 'body' | 'wallet'
    create(level: LevelConfig): S;     // starting state
    tick(s: S, dtMs: number, ctx): S;  // timers, spawning new tasks
    input(s: S, action: PanelAction): S; // a key or button pressed while focused
    deadline(s: S): number;            // 0..1, how close the current task is to expiring (drives the red tint)
  }
  ```

  Adding a mini-game = one new file + one line in a level config.
- **Tasks have deadlines.** When a panel's task expires: lose 1 heart, burnout +15, panel shakes, new task.
- **Two meters that pull against each other:**
  - ❤️ **Hearts (4):** lost when a task expires (missed deadlines).
  - 🔥 **Burnout (0–100):** rises while you work without a break, faster with more panels open.
    Holding **Space (Break)** lowers it, but panels keep ticking.
  - Game over when hearts = 0 **or** burnout = 100. Win = survive the last level.
- **Context-switch cost:** switching focus gives a 0.4 s "refocusing…" blur where input is ignored.
  It pays to finish a task before jumping.
- **Randomness** goes through one `rng()` so tests can fix it.

### Game state (shape)

```ts
GameState = {
  phase: 'intro' | 'playing' | 'paused' | 'levelEnd' | 'over' | 'won',
  level: number, timeLeftMs: number,
  hearts: number, burnout: number, onBreak: boolean,
  focus: PanelId, refocusMs: number,
  panels: Record<PanelId, PanelState>,
  score: { tasksDone: number, missed: number, cgpa: number },
  log: GameEvent[],          // for the AI report card
  perks: PerkId[],           // coping cards picked between levels
}
```

## 2. Levels (about 5–7 minutes total)

| Level | Week | Time | Panels | New |
|---|---|---|---|---|
| 1 | Orientation | 60 s | 🎓 Attendance, ✍️ Writing | Switching (click or keys) |
| 2 | Assignments | 75 s | + 🧮 Quick math | Burnout meter + Space break |
| 3 | Social life | 75 s | + 📱 Phone (AI) | AI messages |
| 4 | Fest week | 90 s | + 🍜 Body | AI event modifiers |
| 5 | Finals | 90 s | + 💸 Wallet, everything 1.5x | Finale |
| ∞ | Endless | — | All | After winning |

- Menu has **Level select** so judges can jump straight to Finals.
- Between levels: pick **1 of 3 coping cards** (real ways of handling it):
  ☕ Coffee (faster typing, +burnout), 🔕 Do Not Disturb (phone paused 15 s), 👥 Study group (easier math),
  😴 Proper sleep (burnout −30), 📅 Planner (deadlines +20% longer).
- **Score = semester CGPA** from tasks done vs missed.

## 3. Mini-games (panels)

Every panel can be left alone for 15–40 s without losing; progress freezes, it never resets.

| Panel | Play | Keys (when focused) | On-screen | AI |
|---|---|---|---|---|
| 🎓 Attendance | Roll numbers count up; press "Present!" when yours comes. Prof sometimes asks "Are you awake?" | `Enter` | Present button | Prof one-liners (fallback list) |
| ✍️ Writing | Type the shown words to fill the assignment bar | Typing | — (type) | Assignment topics |
| 🧮 Quick math | Solve `7 × 8`, `45 + 38` (Matiks style) | Numbers + `Enter` | Numpad | — |
| 📱 Phone | Messages from Mom, friends, group chat, crush. Pick a reply | `1` `2` `3` | Reply bubbles | ✅ Message + 3 replies with hidden scores |
| 🍜 Body | Hunger, sleep, water drain slowly; feed or nap | `E` `N` `W` | Food / nap / water buttons | — |
| 💸 Wallet | Spending cards: approve or decline, stay in budget | `←` `→` | ✔ / ✖ buttons | ✅ Funny expenses |

Global keys: `1`–`6` focus a tile (or click it), `Tab` next tile, hold `Space` = Break, `Esc` = pause.
Typing in Writing uses letters, so focus keys are numbers only and Writing ignores digits.

## 4. Renderer and layout (PC, 16:9)

Center hub: tiles on both sides, the student in the middle facing the selected tile.

```
┌──────────────┬───────────────────────────┬──────────────┐
│ [1] 🎓 LECT  │  WEEK 3   ⏱ 0:42  CGPA 8.4 │ [4] 📱 PHONE │
│   ▓▓▓▓░░     │  ❤❤❤♡                     │   ▓▓░░░░     │
├──────────────┤         ┌─────┐           ├──────────────┤
│ [2] ✍ WRITE  │  ◄·····│ 🧑‍🎓 │           │ [5] 🍜 BODY  │
│   ▓▓▓░░░ !!  │         └─────┘           │   🔒 Week 4  │
├──────────────┤   🔥 BURNOUT ▓▓▓▓░░░       ├──────────────┤
│ [3] 🧮 MATH  │   [ hold SPACE: take a break ]│ [6] 💸 WALLET│
│   ▓▓▓▓▓░     │                           │   🔒 Week 5  │
└──────────────┴───────────────────────────┴──────────────┘
```

- **Grid:** 3 columns (tiles | hub | tiles), max 6 tiles. Locked slots show 🔒 and the week they open.
- **The student:** faces left or right toward the focused tile (sprite flipped with `scaleX(-1)`) plus a pixel
  dotted pointer to the tile. Rotating a pixel sprite looks wrong, so we flip + point instead.
  Expression follows burnout: calm → tired → stressed → fried. On break: sleeping "Zzz".
- **Deadline look:** each tile has its own deadline bar. The tile border and background blend from neutral to
  red as `deadline()` goes 0 → 1 (`color-mix`), shake under 20%, flash on expire.
- **Burnout look:** above 60, the screen desaturates and tilts slightly (CSS `filter`, `transform`).
- **Focus look:** focused tile is lifted, bright border, the others dimmed a little.
- **Loop:** `requestAnimationFrame` hook calls `step` with real `dt`; state lives in a **Zustand** store;
  tiles subscribe only to their own panel (no full re-render each frame).
- **Sprites:** drawn as code (`lib/sprites/`: grids of palette letters rendered as SVG `rect`s,
  `shape-rendering: crispEdges`). A downloaded sprite can replace the student later (only CC0 or credited).

## 5. Design system

Small on purpose: just what the game needs.

- **Tokens:** CSS variables mapped into Tailwind v4 `@theme`. Components use tokens, never raw colors.
  - Palette: GBA-like, 6–8 colors: `bg`, `surface`, `ink`, `accent`, `danger`, `warn`, `ok`, `muted`.
  - Game: `tile-bg`, `tile-deadline`, `heart`, `burnout`, `focus-ring`.
- **Fonts** (`next/font/google`): Pixelify Sans (body), Silkscreen (titles), VT323 (numbers, timers).
- **Pixel look:** hard 4 px shadows, 2–4 px borders, no blur, `image-rendering: pixelated`.
- **Motion:** `motion/react` for pop-ins, shakes and card flips; respect reduced motion.
- **Components (`components/ui/`):** PixelPanel (window frame with title bar), PixelButton, Meter (bar),
  Hearts, Kbd, Modal, Toast, Card (coping card).
- **Game components (`components/game/`):** GameBoard (grid), Tile (frame + deadline bar + red tint),
  Hub (HUD + student + burnout), Student (sprite + expression), one component per panel, LevelIntro,
  PerkPicker, PauseMenu, GameOver, ReportCard.
- **Sound:** Web Audio blips made in code (no files): task done, miss, switch, heart lost, level up.

## 6. Funny (content)

- Prof lines: "Attendance is 75% or no exam, beta." "This will come in the exam."
- Mom: "Khana khaya?" Group chat: "Bro party tonight??" Crush: "seen ✓✓".
- Wallet: "Zomato at 2 AM — ₹349", "Canteen samosa — ₹20", "Fest pass — ₹999".
- Game over lines: "You have been promoted to Backbencher." "Burnout unlocked: Sleeping in lab."
- Report card grades with silly subjects: "Time Management: D", "Replying to Mom: A+".
- All of this exists as **local fallback lists**; the AI adds fresh variety on top.

## 7. AI (Claude)

- One route: `app/api/ai/route.ts`, `POST { kind: 'phone' | 'event' | 'expense' | 'report', context }`.
- Server-only `@anthropic-ai/sdk`; key in `ANTHROPIC_API_KEY` (Vercel env vars, `.env.local` locally,
  never in the browser, never committed).
- Model: `claude-opus-5-5` (switch to `claude-haiku-5-5` if replies are too slow in play).
- Replies are **JSON validated with zod**; anything invalid → fallback.
- **Never block the game:** prefetch a small queue (e.g. 3 phone messages) at level start; 5 s timeout;
  if the queue is empty, use the local fallback list instantly.
- Report card: sends the event log summary at game end, shows a "Writing your report…" animation.

## 8. Reliability

- Engine is pure → Vitest tests for: task expiry costs a heart, burnout game over, break lowers burnout,
  level advances, perks apply.
- Auto-pause when the tab is hidden or the window loses focus.
- `preventDefault` on game keys (Space, Tab, numbers) so the page never scrolls.
- React error boundary around the game with a "Restart level" button.
- Test at 1366×768 and 1920×1080 in Chrome before submitting.

## 9. Folders

```
app/
  page.tsx               menu (Start, Level select, How to play)
  play/page.tsx          the game
  api/ai/route.ts        Claude route
lib/
  engine/                types.ts, levels.ts, step.ts, rng.ts, perks.ts, panels/*.ts, __tests__/
  sprites/               student.ts, icons.ts, Sprite.tsx renderer helper
  ai/                    schemas.ts (zod), fallback.ts (local content), client.ts (prefetch queue)
  audio/                 sounds.ts
store/                   gameStore.ts (Zustand)
components/ui/           design system
components/game/         board, tiles, hub, panels, overlays
styles/                  tokens.css, fonts
```

## 10. Phases (6 hours)

| Phase | Time | Work | Done when |
|---|---|---|---|
| 0 | 11:45–12:15 | Repo (after 11:45!), Next.js + Tailwind + Zustand, deploy empty page to Vercel | Live URL works |
| 1 | 12:15–1:30 | Engine: state, step, hearts, burnout, break, focus, levels; Attendance + Writing panels; tests | Tests pass |
| 2 | 1:30–2:30 | Renderer: board, tiles with red deadline tint, hub, student sprite, keys + clicks | Level 1 playable |
| 3 | 2:30–3:15 | Math + Body panels, level progression, level intro, game over / win | Levels 1–4 playable |
| 4 | 3:15–4:00 | AI route + Phone panel + Wallet, fallbacks, prefetch | Works with key removed too |
| 5 | 4:00–4:45 | Perk cards, report card, sounds, burnout screen effects, funny text | Feels finished |
| 6 | 4:45–5:15 | Playtest, fix, level select, deploy | Judges can play |
| 7 | 5:15–6:00 | 90 s video, Devpost 2 sentences, submit | Submitted before 6:00 |

**Cut line if late:** drop Wallet, perk cards and report card first. Never drop fallbacks or game over.

## 11. Open decisions

- [x] Framework: Next.js (App Router) + Tailwind + Zustand, deployed on Vercel. No sockets.
- [x] Art: GBA-inspired pixel style, original (no Nintendo/Pokémon look-alikes).
- [x] Layout: center hub, tiles on both sides (section 4).
- [x] Health: 4 hearts. Burnout 0–100. Either one ends the run.
- [ ] Final game title.
- [ ] Student sprite: drawn as code, or a CC0 download (Kenney / OpenGameArt).
- [ ] Mobile layout: stretch goal only.
