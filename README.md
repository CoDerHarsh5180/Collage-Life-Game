<div align="center">

# 🎓 One More Tab: College Life

**Lectures, assignments, Mom's texts, a DJ night and an empty stomach. All at once.**
A pixel-art multitasking game about surviving a college semester without burning out.

[▶ **Play it live**](https://collage-life-game.vercel.app) · [How to play](#-how-to-play) · [How it's built](#-how-its-built) · [Run locally](#-run-locally)

*Built solo for **LARPATHON 2026** (22 Dec 2026, 11:45 AM – 6:00 PM IST)*

![Week 4 gameplay: five tasks at once around the pixel student](docs/screenshots/gameplay.jpg)

</div>

---

## 💡 The idea

**The real problem:** college life is constant context switching. Lectures, assignments, exams, your phone and your
own energy all want attention *at the same time*. Ignore one and it falls apart. Grind without rest and you burn out.

**How the game shows it:** small mini-games run side by side around a pixel student. You jump between them, beat each
deadline, earn pocket money, and spend it (and your time) on recharging: chai, Maggi, a nap, or that DJ night.

**The real-life answer it teaches:** *balance*. Finish early instead of last minute (it literally pays more), rest on
purpose, eat, and actually go to the fest sometimes. But plan for it.

| ❤️ Hearts = your grades | 🔋 Energy = your mental health |
|---|---|
| Miss a class task, lose a heart. Zero = *"academically cooked 💀"* | Drains while you work. Zero = *"burnt out, go touch grass 🌱"* |

## 🎮 Features

- **6 mini-games running at once:** Attendance, Assignment typing, Quick Maths, Phone replies, Lab patterns, Exams
- **5 story weeks**, one new idea each: Orientation → Assignment szn → Situationship era → Fest week → Finals
- **Guided tutorial for new players:** learn every key by actually pressing it. The clock waits and misses are free until you're ready
- **Economy:** finish early = more 🪙, 5-task combo = *LOCKED IN 🔒*. Spend coins on food, and on perks between weeks (med cert, planner, headphones, study group…)
- **Party invites 🪩:** say yes and every deadline pauses while you vibe, then you come back with +45 🔋 and a coin boost. Say no and FOMO costs you
- **AI-written content (Gemini):** fresh texts from Mom, bestie and the group chat, party invites, and an end-of-semester report card with one real tip
- **Custom game + Endless mode:** pick the tasks, length and difficulty, or see how long you last
- **Global leaderboard** for ranked endless runs, plus stars and best scores per week
- **Gen Z voice everywhere,** synthesized sound effects, 8-bit music, party lights and confetti

<table>
<tr>
<td><img src="docs/screenshots/menu.jpg" alt="Menu with week select, stars and custom game"></td>
<td><img src="docs/screenshots/invite.jpg" alt="A birthday party invite pops up mid-level"></td>
</tr>
<tr>
<td align="center"><sub>Pick a week, earn stars, or build a custom game</sub></td>
<td align="center"><sub>A party invite mid-level: pull up or face FOMO</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/cleared.jpg" alt="Week cleared screen with stars and the perk shop"></td>
<td><img src="docs/screenshots/signup.jpg" alt="Profile sign-up with pixel characters"></td>
</tr>
<tr>
<td align="center"><sub>Week cleared: stars, aura, and the weekend perk shop</sub></td>
<td align="center"><sub>Pick a name and a character for the leaderboard (no password, no email)</sub></td>
</tr>
</table>

## ⌨️ How to play

Left hand on the keyboard (tasks), right hand on the mouse (hub). New players get a guided tour in Week 1.

| Key | Does |
|---|---|
| <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> or click | Switch panel (keys only go to the **yellow** one) |
| <kbd>Tab</kbd> | Jump to the most urgent panel (marked ⚠️ TAB) |
| <kbd>Shift</kbd> + <kbd>1</kbd>–<kbd>6</kbd> | Jump straight to a panel |
| Letters / <kbd>0</kbd>–<kbd>9</kbd> / <kbd>Enter</kbd> | Work on the focused panel |
| <kbd>1</kbd>–<kbd>5</kbd> | Pick a reply, answer or pattern |
| Hold <kbd>Space</kbd> | Take a break: 🔋 refills, deadlines keep running |
| <kbd>Shift</kbd> + <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> <kbd>R</kbd> | Order water, chai, Maggi, pizza |
| <kbd>Esc</kbd> | Pause |

| Mini-game | How |
|---|---|
| 🎓 Attendance | Press Enter when **your** roll number is called. Too early = you said present for someone else 💀 |
| ✍️ Assignment | Type the words. Each one submits itself |
| 🧮 Quick Maths | Type the answer, Enter to submit |
| 📱 Phone | Reply with 1–3. A good reply gives 🔋, ignoring it drains 🔋 |
| 💡 Lab | Spot the pattern, pick what comes next |
| 📝 Exam | Answer the MCQ before time runs out (replaces Attendance in Finals) |

## 🛠 How it's built

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Zustand · Motion · Gemini API (`@google/genai`) · Upstash Redis · Vitest · Vercel

The code is split into four layers that don't know about each other's details:

```
Engine (lib/engine)        pure TypeScript rules: no React, no DOM, fully testable
   ▲  step(state, dt, commands) -> new state
Store (store/gameStore)    the only bridge: runs one step per animation frame
   ▲
Renderer (components/game) tiles, hub, pixel sprites, popups, sounds
Design system (components/ui, styles/tokens.css)  Sweetie 16 palette, pixel UI
```

- **One pure function runs the game:** `step(state, dt, commands)`. Commands come from the keyboard, mouse or a bot;
  systems advance time and only emit events; reactors turn events into coins, hearts and energy. Same seed + same
  commands = the same game, so everything is replayable and testable.
- **Adding content is one file:** a new mini-game implements a small `PanelSpec`; a new perk, food item or level is one
  entry in `balance.ts` / `levels.ts`.
- **All tuning numbers live in one file** (`lib/engine/balance.ts`), checked by a simulation (`npm run sim`).

### Built to never break during judging

| Risk | What we did |
|---|---|
| AI slow or down | Content is prefetched at level start with a timeout; every AI feature has local fallback text. The game never waits on the network |
| Impossible levels | **Bot tests:** a simulated "decent player" must clear every week on 8 seeds; an idle player must lose. An attention-load rule caps each week at 75% |
| Unfair moments | Party invites never land near the start or end of a week, food orders can't be spammed, and energy is topped up between weeks |
| Keys clashing | Panel keys go only to the focused panel; Space must be *held*; Backspace never navigates away |
| Tab hidden / lag spike / crash | Auto-pause, frame time clamped to 100 ms, error boundary with "Restart level" |
| No API keys | Works fully offline: built-in content and browser-only scores |

68 tests cover every mechanic, the balance rules, the bots and the online API.

## 🚀 Run locally

```bash
git clone https://github.com/CoDerHarsh5180/Collage-Life-Game.git
cd Collage-Life-Game
npm install
cp .env.example .env.local   # optional: GEMINI_API_KEY, UPSTASH_REDIS_REST_URL/TOKEN
npm run dev                  # http://localhost:3000
```

| Command | Does |
|---|---|
| `npm test` | Engine, balance, bot and API tests |
| `npm run sim` | Balance report: fast / average / slow bot results per week |
| `npm run build` | Production build |

Everything works without keys: the AI and the global leaderboard switch on when the environment variables are set.

## 📂 Project map

```
app/                 menu, /play, API routes (ai, leaderboard, profile, scores)
lib/engine/          game rules: types, balance, levels, systems, reactors, panels/*, __tests__/
lib/content/         Gen Z copy, questions, fallback texts
lib/ai/, lib/online/ Gemini client + schemas, leaderboard client + Redis
store/               Zustand store (engine ↔ React)
components/game/     board, tiles, hub, overlays, tutorial tour
components/menu/     profile, leaderboard, custom game, settings
docs/PLAN.md         full design doc: mechanics, balance, architecture, build log
```

## 🙏 Credits

- Music: "Karma (8-bit)" by Pro Sensory and "8 Bit Disco Loop" by cosmac (both CC0, OpenGameArt)
- Avatar characters: Kenney "Pixel Platformer" (CC0)
- Palette: Sweetie 16 by GrafxKid (CC0)
- Pixel icons, the student sprite and all sound effects are made in code. Details in [CREDITS.md](CREDITS.md)

<div align="center">

Made by **Harsh** ([@CoDerHarsh5180](https://github.com/CoDerHarsh5180)) for LARPATHON 2026.
*you survived the semester. no cap. 🎓*

</div>
