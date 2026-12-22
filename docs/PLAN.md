# One More Tab: Game Plan (working title)

Status: Phases 0–5 done (setup, engine, renderer, all panels + shop, AI route + report card, polish), plus the menu with level select, how to play, custom game, settings, player profiles and a global leaderboard. Left: deploy, playtest, video, submit. LARPATHON, Dec 22 2026, 11:45 AM to 6:00 PM IST, solo. This is the source of truth
for the mechanics, architecture, design system and build order. Update it when a decision changes.

## Goals

- **Real problem:** college life, where lectures, assignments, exams, your phone and your own energy all need
  attention at the same time. Ignore one and it falls apart; grind without rest and you burn out.
- **How the game shows it:** small games run at once around a pixel student. You switch between them
  (context switching), finish tasks before deadlines, earn pocket money, and spend it and your time on recharging.
- **How you solve it (the real-life answer):** balance. Finish early instead of last minute (more coins),
  rest on purpose (break), eat (orders), and actually go to the fest sometimes (enjoy events), but plan for it.
- Funny (Gen Z voice), fully interactive, and **reliable**: never stuck, never unwinnable, never waiting on the network.
- PC first. Left hand on the keyboard (panels), right hand on the mouse (hub: shop, invites).

Out of scope (6 hours): real accounts (passwords), multiplayer, phone layout. (Added later: player profiles and a global leaderboard on Upstash Redis, with a browser-only fallback.)

## 1. The core loop

```
 work on tasks ──► earn 🪙 coins (more if early) ──► spend on food / perks ──► 🔋 energy back
      │                                                                          │
      └──── energy drains while you work ◄──── take a break / go to the fest ◄───┘
   miss a deadline ──► lose ❤️ (academics) or 🔋 (social)
```

Every second the player asks: **"What's about to expire, can I afford a break, and should I go to that DJ night?"**

### Resources

| Resource | Start | Goes down when | Goes up when | At zero |
|---|---|---|---|---|
| ❤️ **Hearts** (academics) | 5 | An academic task expires (Attendance, Assignment, Maths, Lab, Exam) | Buy "Medical certificate 😷" in the shop (max 5) | **Game over** ("academically cooked 💀") |
| 🔋 **Energy** (social battery) | 100 | Drains every second you're working, faster with more panels open; missed phone messages; declined invites (FOMO) | Break (hold Space), food and water orders, enjoy events | **Game over** ("burnt out, touch grass 🪫") |
| 🪙 **Coins** (pocket money) | 0 | Orders, shop perks | Every finished task | Can't order |
| 🔥 **Combo** | 0 | Any miss resets it | Each task done on time | — |

Two kinds of damage on purpose: **hearts = your grades**, **energy = your mental health**. Both end the run.

> The numbers below are a snapshot. `lib/engine/balance.ts` is the source of truth; run `npm run sim` after
> changing it. Tuned on 12:58: a fast player earns ~400 🪙 a level, an average one ~210, a slow one ~110, so
> food matters and an average player can afford about one perk per level.

### Coins (pocket money)

- Each finished task pays `5 + up to 5 × (time left on its deadline)`. Finish at 80% time left = 9 🪙.
  Last-second = 5 🪙. **Doing it early literally pays.**
- **Combo:** 5 tasks in a row = x1.25 ("LOCKED IN 🔒"), 10 in a row = x1.5 ("ABSOLUTE CINEMA 🎬").
  A miss resets it ("combo fumbled, L").
- During "Main character energy" (after an enjoy event): coins x1.5 for 15 s.

### Food and water orders (hub shop, mouse)

| Item | Cost | Energy | Delivery |
|---|---|---|---|
| 💧 Water bottle | 4 🪙 | +6 | Instant |
| ☕ Cutting chai | 10 🪙 | +15 | Instant |
| 🍜 Maggi | 20 🪙 | +35 | 5 s ("rider is 2 min away (he is not) 🛵") |
| 🍕 Midnight pizza (Level 4+) | 40 🪙 | +70 | 8 s |

- One order of each kind can be on the way at a time, so you can't spam-buy energy.
- Prices go up 10% each level ("inflation is real fr").

### Break

- **Hold Space** (or hold the Break button) for at least 0.3 s: energy +8/s, energy stops draining.
- You can't act on any panel while on break, and deadlines keep running. The boy sleeps ("Zzz, 5 more mins").
- A quick tap of Space does nothing, so typing never triggers it by accident.

### Enjoy events (fest, DJ night, birthday, cricket match, movie night)

1. **Invite:** a card pops up in the hub: "DJ night tonight 🪩 you pulling up?" with **Pull up** / **Nah**. 6 s to decide.
2. **Prep:** after "Pull up", a 3 s countdown ("leaving in 3…"), time to finish the task that's about to expire.
3. **Enjoy:** 7 s where you **can't do anything**. Party lights, the boy dances, the screen vibes.
   All deadlines are **paused** while you party (playtest: half speed felt unfair).
4. **After:** energy +45 and **Main character energy ✨** (coins x1.5 for 15 s).
- **Nah** or no answer: energy −5 ("FOMO hits different").
- **Spawning:** 1 per level in Levels 2–3, 2 in Levels 4–5 (Fest week has the most). Random time, but never in
  the first 10 s or last 15 s of a level, at least 20 s apart, and never while an order is mid-delivery.

### Level end shop (between levels)

Spend coins on upgrades. These are the real-life coping strategies, priced:

| Perk | Cost | Effect | Real-life meaning |
|---|---|---|---|
| 😷 Medical certificate | 120 🪙 | +1 heart (max 5) | "Bro got a med cert for attendance" |
| 📅 Planner | 80 🪙 | All deadlines +15% | Planning ahead |
| 🎧 Noise-cancelling headphones | 60 🪙 | Phone messages expire 30% slower | Muting distractions |
| 👥 Study group | 60 🪙 | Maths and Lab give easier questions | Asking for help |
| 🫖 Chai subscription | 40 🪙 | Chai costs half | Small daily rituals |

## 2. Panels (mini-games)

One task at a time per panel. After a task ends there's a 2 s gap before the next one. Every panel can be
left alone for 15–40 s; progress freezes and is never reset.

| # | Panel | Play | Keys (when focused) | Miss costs | Levels |
|---|---|---|---|---|---|
| 1 | 🎓 **Attendance** | Roll numbers count up; press "Present!" when yours is called (too early = "bro said present for someone else 💀") | `Enter` / button | ❤️ | 1–4 |
| 2 | ✍️ **Assignment** | Type the shown word, it submits itself when it matches. Fill the bar | Letters / — | ❤️ | 1–5 |
| 3 | 🧮 **Quick Maths** | Solve `7 × 8`, `45 + 38` (Matiks style) | Digits, `Enter`, `Backspace` / numpad | ❤️ | 2–5 |
| 4 | 📱 **Phone** | Mom, bestie, group chat, crush. Pick 1 of 3 replies; a good reply gives bonus energy | `1` `2` `3` / bubbles | 🔋 −10 ("left on read") | 3–5 |
| 5 | 🐛 **Lab** | 5 lines of code, click the line with the bug | `1`–`5` / click line | ❤️ | 4–5 |
| 6 | 📝 **Exam** | MCQ before the timer ends. **Replaces Attendance in Finals** (no lectures, only exams) | `1`–`4` / options | ❤️ | 5 |

Phone, Lab and Exam share one **ChoicePanel** UI (question + numbered options), so they are cheap to build.
(Body and Wallet panels from the first draft are gone: energy, food and coins now live in the hub.)

## 3. Levels (about 6 minutes in total)

| Level | Week | Time | Panels | Introduces | Enjoy events |
|---|---|---|---|---|---|
| 1 | Orientation | 60 s | Attendance, Assignment | Switching, coins (no energy drain yet: tutorial) | 0 |
| 2 | Assignment szn | 75 s | + Quick Maths | Energy drain, Break, food shop | 1 (Freshers party) |
| 3 | Situationship era | 75 s | + Phone (AI) | Combos, energy damage | 1 |
| 4 | Fest week | 90 s | + Lab | Pizza, more parties | 2 |
| 5 | Finals | 90 s | Exam replaces Attendance, all faster | Everything at once | 2 |
| ∞ | Endless | — | All | After winning | Random |

- Menu has **Level select** so judges can jump to Finals.
- Hearts carry over between levels; energy is topped up to at least 50 at the start of each level ("weekend").
- **Final score = Aura ✨** (all coins earned + combo bonuses). Also shown: CGPA from the on-time rate, and a
  title: "Topper 🤓", "Main character ✨", "Lowkey survived", "NPC behaviour", "Cooked 💀".

## 4. Reliability check (and what we do about it)

### Design risks

| Risk | Why it breaks the fun | Fix |
|---|---|---|
| Finals is impossible | 5 panels can need more attention than a human has | **Load rule:** for each level, sum of (avg task time ÷ deadline) over open panels must stay ≤ 0.7, leaving room for refocus, breaks and events. Checked by a test |
| Death spiral (one miss leads to many) | Frustrating, feels unfair | 2 s gap after every task, combo reset is the only extra cost, energy topped up between levels, med cert can buy a heart back |
| Infinite energy by spamming orders | No tension | One order of each kind in flight, delivery delays, prices rise each level |
| Enjoy event lands at the worst moment | Feels random and cruel | It's a choice, with a 3 s prep, half-speed deadlines, never near level start or end |
| Key conflicts | Typing triggers other actions | Panel keys go **only** to the focused panel. Focus moves with **arrow keys** or click (never digits or letters, which Maths, Lab, Exam and Assignment need). Space must be **held** 0.3 s. Hub actions are mouse only |
| Player doesn't get it | Judges quit in 20 s | Level 1 has 2 panels and no energy drain, one new idea per level, a 1-line hint on each new thing |
| Too many numbers on screen | Confusing | Hub shows only hearts, battery, coins, timer; combo appears only when active |

### Technical risks

| Risk | Fix |
|---|---|
| AI slow or down during judging | Prefetch queue at level start, 5 s timeout, local fallback lists for every AI feature. Game never waits on AI |
| Lag spike skips time | `dt` clamped to 100 ms per frame |
| Tab hidden or window loses focus | Auto-pause (and pause all event and delivery timers) |
| A bug crashes React | Error boundary with "Restart level" |
| Space/arrows scroll the page | `preventDefault` on game keys |
| Balance changes break levels | **Bot tests:** a simulated "decent player" bot must win every level; an idle bot must lose. Run with `npm test` |
| Numbers scattered in code | All tuning in one file: `lib/engine/balance.ts` |

## 5. Gen Z voice (copy bank)

- Low energy: "social battery 2% 🪫", "it's giving burnout".
- Combo: "LOCKED IN 🔒", "ABSOLUTE CINEMA 🎬", "aura +100".
- Misses: "Prof marked you absent. L.", "assignment ghosted you 👻", "left Mom on read, ur cooked".
- Enjoy: "DJ night tonight 🪩 you pulling up?", "Fest is lowkey mandatory", "bestie's bday, no excuses".
- Shop: "Maggi: 2 min (it's never 2 min)", "chai fixes everything fr".
- Game over: "academically cooked 💀", "burnt out. go touch grass 🌱", "skill issue (jk, college is hard)".
- Win: "you survived the semester. no cap. 🎓"
- All of this lives in local lists (`lib/content/`); the AI adds fresh lines on top.

## 6. Architecture: four layers

| Layer | Folder | Does | Must not know about |
|---|---|---|---|
| Engine | `lib/engine/` | Rules: levels, panels, tasks, deadlines, hearts, energy, coins, combo, orders, enjoy events, shop | React, DOM, pixels, colors |
| Renderer | `components/game/` + `lib/sprites/` | DOM tiles + pixel sprites (SVG), animations | Game rules |
| Design system | `components/ui/`, `styles/` | Tokens, pixel theme, generic UI | The game |
| Features / screens | `app/**`, `components/features/` | Menu, play, level intro, shop, game over, report card, AI route | How tiles are drawn |

### Engine: one frame (`step` in `game.ts`)

```
Commands ──► command handlers ──► Systems (in order) ──► Events ──► Reactors ──► Outcome
(keyboard,    commands.ts          systems.ts             queue      reactors.ts   game.ts
 mouse, bot)  phase-checked        clock, break, enjoy,              economy:      over / shop / won
                                   orders, buffs,                    coins, combo
                                   panels, energy                    health:
                                                                     hearts, energy
```

- **`step(state, dtMs, commands) -> state`** is the only way the game changes. Pure from outside (works on a
  `structuredClone`), so tests can compare and replay. Inside, systems mutate the copy to stay simple.
- **Commands** (`types.ts`) are everything a player can do. Each handler declares which phases allow it,
  so a click in the wrong phase is ignored instead of breaking the game.
- **Systems** advance time. They never touch coins or hearts directly; they **emit events** (`taskDone`, `taskMissed`).
- **Reactors** turn events into consequences (economy pays coins, health takes hearts). The UI reads the same
  events (`state.events`, last frame only) for popups and sounds; `state.log` keeps the whole run for the report card.
- **Modifiers** (`modifiers.ts`): perks, buffs and the party declare `{ key, value, scope }`; systems ask
  `ctx.mod("panelSpeed", "phone")`. Nothing checks "does the player own headphones?".
- **Panels** (`panels/`): a `PanelSpec` only describes its task (`makeTask`, `deadlineMs`, `input`, `bot`).
  The shared runner owns spawn, deadline, miss, gap, speed. A panel can't touch hearts or coins.
- **Balance** (`balance.ts`) holds every number; `levels.ts` holds level structure. Change numbers, run `npm run sim`.
- **Randomness**: one seeded rng stored in the state. Same seed + same commands = the same game.
- **Public API**: the UI imports only from `lib/engine/index.ts`.

### How to add things (recipes)

| You want | Do this | Touch nothing else |
|---|---|---|
| A new mini-game | Write `panels/<name>.ts` implementing `PanelSpec`, add it to `panels/registry.ts`, put its id in a level, add its numbers to `balance.ts`, its row to `LOAD` in `balance.test.ts` | The runner, systems, reactors |
| A new perk | Add the id to `PerkId` and an entry in `PERKS` with `modifiers` or `instant` | Shop handler |
| A new buff (timed effect) | Add the id to `BuffId`, an entry in `BUFFS`, and call `addBuff(s, id)` where it starts | Modifier lookup |
| A new food item | Add the id to `OrderItem`, an entry in `ORDERS`, and to a level's `items` | Order handler |
| A new enjoy event kind | Add to `EnjoyKind` and `ENJOY.kinds`, add its copy text | Enjoy system |
| A new consequence ("missing 3 lectures = warning letter") | A reactor in `reactors.ts` listening to events | Systems |
| A new thing that runs over time | A `System` added to `SYSTEMS` | Everything else |
| A new player action | Add to `Command`, add a handler with its allowed phases | Systems |
| A new level | One entry in `levels.ts` | Code |

### Reliability built in

- **Bot tests** (`bot.test.ts`): a decent bot must clear every level on 8 seeds; an idle player must lose.
- **Design rule tests** (`balance.test.ts`): attention load per level ≤ 75%, invites spaced and never near the
  level start or end, every panel a level uses is built (or listed in `NOT_BUILT_YET`).
- **Mechanic tests** (`game.test.ts`): every rule above (hearts, energy, coins early vs late, wrong input,
  refocus, break hold, orders, parties, shop, phases, determinism, lag-spike clamp).
- **Balance report**: `npm run sim` prints fast / average / slow bot results per level.

## 7. Renderer and layout (PC, 16:9)

```
┌──────────────┬────────────────────────────────┬──────────────┐
│ [1] 🎓 LECT  │ WEEK 3  ⏱ 0:42   ❤❤❤♡  🪙 128    │ [4] 📱 PHONE │
│  ▓▓▓▓░░      │ 🔋 ▓▓▓▓▓░░░ 62%    🔒 x3 COMBO    │  ▓▓░░░░      │
├──────────────┤          ┌─────┐               ├──────────────┤
│ [2] ✍ ASSIGN │   ◄·····│ 🧑‍🎓 │               │ [5] 🐛 LAB   │
│  ▓▓▓░░░ !!   │          └─────┘               │  🔒 Week 4   │
├──────────────┤ ┌ 🪩 DJ night tonight! ───────┐ ├──────────────┤
│ [3] 🧮 MATHS │ │ you pulling up? [Pull up][Nah]│ │ [6] 🔒       │
│  ▓▓▓▓▓░      │ └──────────────────────────────┘ │              │
│              │ 💧5  ☕15  🍜30   [hold SPACE: break]│              │
└──────────────┴────────────────────────────────┴──────────────┘
```

- **Grid:** 3 columns (tiles | hub | tiles). Arrow keys move focus spatially (up/down in a column, left/right across).
- **Student:** faces the focused tile (sprite flipped, dotted pointer). Face follows energy: fresh → tired → cooked.
  Break: sleeping. Enjoy: dancing. Order arriving: eating.
- **Deadline look:** each tile's border and background blend to red as the deadline nears, shake under 20%, flash on miss.
- **Low energy look:** under 30%, the screen desaturates and wobbles slightly (CSS `filter`, `transform`).
- **Enjoy look:** party lights over the whole screen, tiles dimmed and locked.
- **Popups:** "+18 🪙", "LOCKED IN 🔒", "-1 ❤️" float up from the tile.
- **Loop:** `requestAnimationFrame` calls `step` with real `dt`; state in a **Zustand** store; each tile subscribes
  only to its own panel.
- **Sprites as code** (`lib/sprites/`, SVG `rect`s). A CC0 student sprite can replace it later.

## 8. Design system

- **Tokens:** CSS variables in `styles/tokens.css` (Sweetie 16 palette, CC0), mapped into Tailwind `@theme`.
  Components use token classes (`bg-surface`, `text-accent`, `shadow-pixel`), never raw colors.
- **Fonts:** Pixelify Sans (body), Silkscreen (titles), VT323 (numbers).
- **Pixel look:** hard 4 px shadows, 4 px borders, no blur.
- **Motion:** `motion/react` for pop-ins, shakes, floating numbers; respects reduced motion.
- **UI components:** PixelPanel, PixelButton, Meter, Battery, Hearts, CoinCounter, Kbd, Modal, Toast, FloatText.
- **Game components:** GameBoard, Tile, Hub, Student, ShopBar, InviteCard, ChoicePanel, one component per panel,
  LevelIntro, LevelShop, PauseMenu, GameOver, ReportCard, PartyOverlay.
- **Sound:** Web Audio blips made in code: task done, coin, miss, switch, order arrived, party.

## 9. AI (Gemini)

- One route: `app/api/ai/route.ts`, `POST { kind: 'phone' | 'invite' | 'report', context }`.
  - `phone`: a message + 3 replies with hidden scores (good / ok / cringe).
  - `invite`: fresh enjoy event text ("Batchmate's birthday at the canteen 🎂").
  - `report`: end-of-semester report card from the event log, Gen Z voice, plus one real tip.
- Server-only `@google/genai`; key in `GEMINI_API_KEY` (Vercel env vars, `.env.local` locally).
- Model: `gemini-3.5-flash-lite`, falling back to `gemini-2.5-flash` when busy (override with `GEMINI_MODEL`).
- JSON validated with zod; anything invalid or late → local fallback. The game never waits.

## 10. Folders

```
app/
  page.tsx               menu (Start, Level select, How to play)
  play/page.tsx          the game
  api/ai/route.ts        Gemini route
lib/
  engine/                types, balance, levels, step, rng, economy, enjoy, shop, panels/*, __tests__/ (incl. bots)
  content/               Gen Z copy, fallback messages, questions, code snippets
  sprites/               student, icons
  ai/                    schemas (zod), client (prefetch queue)
  audio/                 sounds
store/                   gameStore.ts (Zustand)
components/ui/           design system
components/game/         board, tiles, hub, panels, overlays
styles/                  tokens.css
```

## 11. Phases (re-planned at 12:55)

| Phase | Time | Work | Done when |
|---|---|---|---|
| 0 ✅ | done | Next.js, Tailwind, tokens, fonts, engine skeleton. Left: push + Vercel | Live URL |
| 1 ✅ | done 13:10 | Engine: commands, systems, events, reactors, modifiers, panel runner; Attendance, Assignment, Quick Maths; bot + balance tests; `npm run sim` | 27 tests pass |
| 2 ✅ | done 13:25 | Renderer: board, red tiles, hub (student, battery, coins, shop bar, invite card, break), keys + mouse | Levels 1–2 playable |
| 3 ✅ | done 13:45 | Phone, Lab, Exam (ChoicePanel), level intro, level shop, game over / win | All 5 levels playable |
| 4 ✅ | done 14:10 | AI route, Phone panel, AI invites, report card, fallbacks (+ menu, level select, how to play) | Works with no key too |
| 5 ✅ | done | Party banner + confetti + beat, floating numbers, synthesized sounds + mute, low-energy pulse, Gen Z copy pass | Feels finished |
| 6 | 4:45–5:15 | Playtest, tune `balance.ts`, level select, custom game (tasks, length or endless, difficulty) + settings, deploy | Judges can play |
| 7 | 5:15–6:00 | 90 s video, Devpost 2 sentences, submit | Submitted |

**Cut line if late (in this order):** Lab panel → report card → perks in the level shop (keep med cert) → AI invites
(use local ones). Never cut: fallbacks, game over, auto-pause, bot tests.

## 12. Decisions

- [x] Next.js (App Router) + Tailwind + Zustand on Vercel. No sockets.
- [x] GBA-inspired original pixel art; Sweetie 16 palette.
- [x] Layout: center hub, tiles on both sides.
- [x] Hearts (5) = academics; Energy (100) = social battery. Either at zero ends the run.
- [x] Coins from tasks (more when early), spent on food orders and level-end perks.
- [x] Enjoy events: optional invites, 3 s prep, 7 s locked, +45 energy and a coin boost.
- [x] Focus with arrows or click; hub actions mouse only; Space held for break.
- [x] Score = Aura (coins earned + combos), plus CGPA and a title.
- [x] Attention load: 5 panels can't fit 75% by speed alone, so each level has a `gapScale` (rest between tasks;
      Fest week x2, Finals x2.5) and Phone/Lab/Exam have longer gaps of their own (`PANEL_GAP_MS`).
- [x] Lab and Exam: a wrong option is crossed out (energy + combo cost), the task stays. Phone: any reply counts, a good one gives +6 energy.
- [x] Final game title: "One More Tab: College Life".
- [x] Student sprite: drawn as code (`lib/sprites/student.ts`); Kenney CC0 characters are used for profile avatars.
