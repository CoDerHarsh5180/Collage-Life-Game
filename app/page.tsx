import Link from "next/link";
import type { ReactNode } from "react";
import { LEVELS } from "@/lib/engine";
import { LEVEL_TAGLINES, PANEL_META } from "@/lib/content/copy";
import { StudentSprite } from "@/components/game/StudentSprite";
import { Kbd } from "@/components/ui/Kbd";
import { CustomGame } from "@/components/menu/CustomGame";
import { SettingsPanel } from "@/components/menu/SettingsPanel";
import { TotalStars, WeekBadge } from "@/components/menu/Progress";
import { PlayerChip, ProfileGate } from "@/components/menu/ProfileGate";
import { Leaderboard } from "@/components/menu/Leaderboard";
import { Icon, Txt } from "@/components/ui/Icon";

// Menu: start, level select (judges can jump straight to Finals), custom game, settings, how to play.

const fmtSec = (ms: number) => `${Math.round(ms / 1000)}s`;

function Section({ id, title, aside, children }: { id?: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-6 flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl text-accent">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function HowTo({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-4 border-outline bg-surface p-4 shadow-pixel">
      <h3 className="font-display text-sm text-ink">{title}</h3>
      <ul className="flex flex-col gap-1.5 text-ink-muted">{children}</ul>
    </div>
  );
}

export default function MenuPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-6 py-10">
      <ProfileGate />
      <div className="-mb-6 flex justify-end"><PlayerChip /></div>
      {/* Hero */}
      <header className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <div className="anim-bob shrink-0">
          <StudentSprite mood="fresh" scale={10} />
        </div>
        <div className="flex flex-col items-center gap-4 sm:items-start">
          <h1 className="font-display text-5xl text-accent drop-shadow-[4px_4px_0_var(--outline)]">One More Tab</h1>
          <p className="max-w-xl text-lg text-ink-muted">
            Lectures, assignments, Mom&apos;s texts, a DJ night and an empty stomach. All at once. Switch between them,
            beat the deadlines, and don&apos;t burn out.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:justify-start">
            <Link
              href="/play?level=1"
              className="border-4 border-outline bg-accent px-8 py-3 font-display text-xl text-outline shadow-pixel transition-transform hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-pixel-sm"
            >
              Start semester ▶
            </Link>
            <a
              href="#leaderboard"
              className="border-4 border-outline bg-surface-raised px-6 py-3 font-display text-xl text-ink shadow-pixel transition-transform hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-pixel-sm"
            >
              <Icon name="trophy" /> Leaderboard
            </a>
          </div>
        </div>
      </header>

      {/* Level select */}
      <Section title="Pick a week" aside={<TotalStars />}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {LEVELS.map((l) => (
            <Link
              key={l.id}
              href={`/play?level=${l.id}`}
              className="group flex flex-col gap-2 border-4 border-outline bg-surface p-3 shadow-pixel transition-transform hover:-translate-y-1 hover:border-focus"
            >
              <div className="flex items-baseline justify-between">
                <span className="font-display text-xs text-ink-muted">WEEK {l.id}</span>
                <span className="font-num text-lg text-ink-muted"><Icon name="timer" /> {fmtSec(l.durationMs)}</span>
              </div>
              <div className="font-display text-sm text-accent group-hover:text-focus">{l.name}</div>
              <div className="flex gap-1.5 text-xl" aria-label={l.panels.map((p) => PANEL_META[p].name).join(", ")}>
                {l.panels.map((p) => <Txt key={p}>{PANEL_META[p].icon}</Txt>)}
              </div>
              <div className="flex-1 text-sm leading-snug text-ink-muted">{LEVEL_TAGLINES[l.id]}</div>
              <WeekBadge levelId={l.id} />
            </Link>
          ))}
        </div>
      </Section>

      {/* Custom game */}
      <Section title="Custom game">
        <p className="-mt-1 text-ink-muted">Your rules: pick the tasks, how long, and how hard. Or go endless and see how long you last.</p>
        <CustomGame />
      </Section>

      {/* Global leaderboard */}
      <Section id="leaderboard" title="Global leaderboard">
        <Leaderboard />
      </Section>

      {/* Settings */}
      <Section title="Settings">
        <SettingsPanel />
      </Section>

      {/* How to play */}
      <Section
        title="How to play"
        aside={<Link href="/play?level=1&tour=1" className="font-display text-sm text-ink-muted underline hover:text-accent">replay the tutorial ▶</Link>}
      >
        <div className="grid gap-4 md:grid-cols-3">
          <HowTo title="Controls">
            <li><Kbd>←</Kbd> <Kbd>↑</Kbd> <Kbd>→</Kbd> <Kbd>↓</Kbd> or click: switch panel</li>
            <li><Kbd>Tab</Kbd>: jump to the most urgent panel (marked <Icon name="warning" /> TAB)</li>
            <li><Kbd>Shift</Kbd> + <Kbd>1</Kbd>–<Kbd>6</Kbd>: jump straight to that panel</li>
            <li><Kbd>Shift</Kbd> + <Kbd>Q</Kbd> <Kbd>W</Kbd> <Kbd>E</Kbd> <Kbd>R</Kbd>: water, chai, maggi, pizza</li>
            <li>Type letters / digits: work on the yellow panel</li>
            <li><Kbd>Enter</Kbd> Present! / submit answer</li>
            <li><Kbd>1</Kbd>–<Kbd>5</Kbd> pick a reply, next icon or answer</li>
            <li>Hold <Kbd>Space</Kbd>: take a break <Icon name="sleep" /></li>
            <li><Kbd>Esc</Kbd> pause</li>
          </HowTo>
          <HowTo title={<><Icon name="heart" /> Survive</>}>
            <li>Every panel has a deadline. Miss a class task = <span className="text-danger">-1 <Icon name="heart" /></span></li>
            <li><Icon name="battery" /> Your social battery drains while you work. Ignore texts and it drains more</li>
            <li>0 <Icon name="heart" /> = academically cooked. 0 <Icon name="battery" /> = burnt out</li>
            <li>Rest on purpose: hold Space, eat, or go to the party <Icon name="disco" /></li>
          </HowTo>
          <HowTo title={<><Icon name="coin" /> Earn and spend</>}>
            <li>Finish early = more <Icon name="coin" />. Last second = less</li>
            <li>5 in a row = <span className="text-accent">LOCKED IN <Icon name="lock" /></span> (coin bonus)</li>
            <li><Icon name="star" /><Icon name="star" /><Icon name="star" /> per week: clear it, lose no <Icon name="heart" />, hit a 10 combo</li>
            <li>Buy chai, Maggi and pizza in the hub for <Icon name="battery" /></li>
            <li>Between weeks, buy perks: med cert, planner, headphones…</li>
          </HowTo>
        </div>
      </Section>

      <footer className="text-center font-num text-lg text-ink-muted">PC only · best with a keyboard · made for LARPATHON 2026</footer>
    </main>
  );
}
