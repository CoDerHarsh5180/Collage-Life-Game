"use client";

import { useShallow } from "zustand/react/shallow";
import {
  BREAK, DIFFICULTY, ENJOY, MAX_ENERGY, MAX_HEARTS, ORDERS, comboTier, endlessRamp, isEndless, isOrderOnTheWay, isPartying, levelOf, priceOf,
  type OrderItem,
} from "@/lib/engine";
import { INVITES, LOW_ENERGY_LINE } from "@/lib/content/copy";
import { PixelButton } from "@/components/ui/PixelButton";
import { send, useGame } from "@/store/gameStore";
import { FloatingFx } from "./FloatingFx";
import { MuteButton } from "./MuteButton";
import { ExitButton } from "./ExitButton";
import { Student } from "./Student";
import { ORDER_KEYS } from "./useGameControls";
import { Icon, Txt } from "@/components/ui/Icon";
import { Coach, useTourTarget } from "./Tour";

const fmtTime = (ms: number) => {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
};

function Stats() {
  const g = useGame(useShallow((st) => {
    const s = st.game!;
    return {
      level: levelOf(s), custom: s.custom !== null, ranked: s.custom?.settings.ranked === true,
      maxHearts: s.custom ? DIFFICULTY[s.custom.settings.difficulty].hearts : MAX_HEARTS, endless: isEndless(s), elapsed: s.elapsedMs, ramp: endlessRamp(s).speed,
      time: s.timeLeftMs, hearts: s.hearts, energy: s.energy, coins: s.coins, combo: s.combo,
    };
  }));
  const level = g.level;
  const tier = comboTier(g.combo);
  const pct = Math.round((g.energy / MAX_ENERGY) * 100);
  const batteryTone = pct < 30 ? "bg-danger" : pct < 60 ? "bg-warn" : "bg-ok";
  const touring = useTourTarget("stats");

  return (
    <div className={`flex flex-col gap-2 border-4 border-outline bg-surface p-3 shadow-pixel ${touring ? "anim-tour" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="font-display text-sm leading-tight">
          <div className="text-accent">{g.ranked ? "RANKED" : g.custom ? "CUSTOM" : `WEEK ${level.id}`}</div>
          <div className="text-ink-muted">{level.name}</div>
        </div>
        {g.endless ? (
          <div className="font-num text-4xl leading-none whitespace-nowrap" title="Endless: how long you've survived. It gets harder every minute.">
            <Icon name="infinity" /> {fmtTime(g.elapsed)}
            <span className={`ml-2 text-xl ${g.ramp > 1.4 ? "text-danger" : "text-warn"}`}>x{g.ramp.toFixed(2)}</span>
          </div>
        ) : (
          <div className={`font-num text-4xl leading-none whitespace-nowrap ${g.time < 10_000 ? "text-danger anim-blink" : ""}`}><Icon name="timer" /> {fmtTime(g.time)}</div>
        )}
        <div className="text-lg whitespace-nowrap tracking-tighter" aria-label={`${g.hearts} hearts`}>
          {Array.from({ length: g.maxHearts }, (_, i) => <Icon key={i} name={i < g.hearts ? "heart" : "heartEmpty"} />)}
        </div>
        <div className="flex items-center gap-2">
          <div className="font-num text-3xl leading-none whitespace-nowrap text-accent"><Icon name="coin" /> {g.coins}</div>
          <MuteButton className="text-base" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xl"><Icon name="battery" /></span>
        <div className="relative h-6 flex-1 border-4 border-outline bg-bg">
          <div className={`h-full ${batteryTone} transition-[width] duration-200`} style={{ width: `${pct}%` }} />
          <span className="absolute inset-0 flex items-center justify-center font-num text-lg leading-none text-ink drop-shadow-[1px_1px_0_var(--outline)]">
            {pct}%{pct < 30 ? ` · ${LOW_ENERGY_LINE}` : ""}
          </span>
        </div>
        {g.combo >= 2 && (
          <span className="font-display text-sm whitespace-nowrap text-accent">
            <Icon name="fire" /> x{g.combo}{tier ? <> <Txt>{tier.label}</Txt></> : ""}
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <PauseButton />
        <ExitButton />
      </div>
    </div>
  );
}

/** On-screen pause (same as Esc). tabIndex -1 so Space and Enter stay game keys. */
function PauseButton() {
  const playing = useGame((st) => st.game!.phase === "playing");
  return (
    <button
      type="button"
      tabIndex={-1}
      disabled={!playing}
      onClick={() => send({ type: "pause" })}
      className="flex flex-1 items-center justify-center gap-2 border-4 border-outline bg-surface-raised px-3 py-1 font-display text-sm shadow-pixel-sm hover:bg-accent hover:text-outline disabled:opacity-50"
    >
      <Icon name="pause" /> Pause <span className="opacity-60">Esc</span>
    </button>
  );
}

function InviteCard() {
  const enjoy = useGame(useShallow((st) => st.game!.enjoy));
  const aiInvite = useGame((st) => (enjoy.kind ? st.aiInvites[enjoy.kind] : undefined));
  if (enjoy.stage === "none" || !enjoy.kind) return <div className="h-[92px]" />;
  const inv = aiInvite ?? INVITES[enjoy.kind]; // AI-written when it arrived in time, else local
  const secs = Math.ceil(enjoy.msLeft / 1000);

  return (
    <div className="flex h-[92px] flex-col justify-center gap-2 border-4 border-outline bg-invite p-3 shadow-pixel">
      {enjoy.stage === "invite" && (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="line-clamp-2 text-lg leading-tight"><Txt>{inv.icon}</Txt> <Txt>{inv.text}</Txt></span>
            <span className="font-num text-2xl text-accent">{secs}s</span>
          </div>
          <div className="flex gap-2">
            <PixelButton tone="ok" onClick={() => send({ type: "invite", accept: true })}>Pull up</PixelButton>
            <PixelButton tone="surface" onClick={() => send({ type: "invite", accept: false })}>Nah (-{ENJOY.declineEnergy} <Icon name="battery" />)</PixelButton>
          </div>
        </>
      )}
      {enjoy.stage === "prep" && (
        <div className="text-center font-display text-lg"><Txt>{inv.icon}</Txt> leaving in {secs}… finish what&apos;s urgent!</div>
      )}
      {enjoy.stage === "active" && (
        <div className="text-center font-display text-lg text-accent"><Txt>{inv.icon}</Txt> vibing… {secs}s (deadlines paused <Icon name="pause" />)</div>
      )}
    </div>
  );
}

function OrderButton({ item, index }: { item: OrderItem; index: number }) {
  const { price, onTheWay, broke, blocked, msLeft } = useGame(useShallow((st) => {
    const s = st.game!;
    const price = priceOf(s, item);
    return {
      price,
      onTheWay: isOrderOnTheWay(s, item),
      broke: s.coins < price,
      blocked: isPartying(s),
      msLeft: s.orders.find((o) => o.item === item)?.arrivesInMs ?? 0,
    };
  }));
  const o = ORDERS[item];
  const [icon, ...rest] = o.name.split(" ");
  return (
    <PixelButton
      tone="surface"
      disabled={broke || onTheWay || blocked}
      onClick={() => send({ type: "order", item })}
      className="relative flex flex-1 flex-col items-center !px-1 !py-1 leading-tight"
      title={`${rest.join(" ")}: +${o.energy} energy${o.deliveryMs ? `, ${o.deliveryMs / 1000}s delivery` : ""} (Shift+${ORDER_KEYS[index]})`}
    >
      <span className="absolute top-0.5 left-1 font-num text-xs text-ink-muted">⇧{ORDER_KEYS[index]}</span>
      <span className="text-2xl"><Txt>{icon}</Txt></span>
      <span className="font-num text-lg text-accent">{onTheWay ? <><Icon name="scooter" /> {Math.ceil(msLeft / 1000)}s</> : <>{price}<Icon name="coin" /></>}</span>
      <span className="font-body text-xs text-ok">+{o.energy}<Icon name="battery" /></span>
    </PixelButton>
  );
}

function ShopBar() {
  const items = useGame(useShallow((st) => levelOf(st.game!).items));
  const touring = useTourTarget("shop");
  return (
    <div className={`flex gap-2 ${touring ? "anim-tour" : ""}`}>
      {items.map((item, i) => <OrderButton key={item} item={item} index={i} />)}
    </div>
  );
}

function BreakButton() {
  const { onBreak, holding } = useGame(useShallow((st) => ({ onBreak: st.game!.onBreak, holding: st.game!.breakDown })));
  const set = (down: boolean) => send({ type: "break", down });
  const touring = useTourTarget("break");
  return (
    <button
      type="button"
      tabIndex={-1}
      onPointerDown={(e) => { e.preventDefault(); set(true); }}
      onPointerUp={() => set(false)}
      onPointerLeave={() => holding && set(false)}
      className={`w-full border-4 border-outline py-2 font-display shadow-pixel-sm select-none ${touring ? "anim-tour" : ""} ${
        onBreak ? "bg-info text-outline" : "bg-surface-raised text-ink"
      }`}
    >
      {onBreak ? <><Icon name="sleep" /> on break · +{BREAK.energyPerSec}<Icon name="battery" />/s · deadlines still running</> : <>hold SPACE: break <Icon name="sleep" /></>}
    </button>
  );
}

export function Hub() {
  return (
    <div className="relative flex h-full min-h-0 min-w-0 flex-col gap-3">
      <Stats />
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        <Student />
        <FloatingFx />
        <Coach />
      </div>
      <InviteCard />
      <ShopBar />
      <BreakButton />
    </div>
  );
}
