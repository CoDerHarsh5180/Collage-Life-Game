"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchBoard, type BoardResult } from "@/lib/online/client";
import { RANKED_BOARD, type LeaderRow } from "@/lib/online/shared";
import { RANKED } from "@/lib/engine";
import { customToQuery } from "@/lib/customParams";
import { fmtDuration } from "@/components/game/Results";
import { Icon } from "@/components/ui/Icon";
import { Avatar } from "@/components/ui/Avatar";
import { useProfile } from "./ProfileGate";

// Menu: global top 10 of the ranked run (every task, Medium, parties, endless) by time survived, plus your own rank.

function Row({ row, me }: { row: LeaderRow; me: boolean }) {
  return (
    <li className={`grid grid-cols-[3ch_auto_1fr_auto] items-center gap-3 px-3 py-1 ${me ? "bg-accent/20" : ""}`}>
      <span className="font-num text-lg text-ink-muted">{row.rank <= 3 ? <Icon name="trophy" /> : `#${row.rank}`}</span>
      <Avatar id={row.avatar} scale={1} />
      <span className="min-w-0 truncate">
        <span className="font-display text-sm">{row.name}</span> <span className="font-num text-ink-muted">@{row.username}</span>
      </span>
      <span className="font-num text-xl text-accent">
        <Icon name="timer" /> {fmtDuration(row.score)}
      </span>
    </li>
  );
}

export function Leaderboard() {
  const profile = useProfile();
  const [state, setState] = useState<BoardResult | "loading">("loading");

  useEffect(() => {
    let live = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState("loading");
    void fetchBoard(RANKED_BOARD).then((r) => { if (live) setState(r); });
    return () => { live = false; };
  }, [profile?.username, profile?.token]);

  return (
    <div className="flex flex-col gap-3 border-4 border-outline bg-surface p-4 shadow-pixel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-muted">
          <span className="font-display text-sm text-ink">Ranked run:</span> all 6 tasks · Medium · parties on · endless.
          Last as long as you can.
        </p>
        <Link
          href={`/play?${customToQuery(RANKED)}`}
          className="border-4 border-outline bg-accent px-4 py-1 font-display text-outline shadow-pixel-sm"
        >
          Play ranked ▶
        </Link>
      </div>
      {state === "loading" ? (
        <p className="text-ink-muted">loading the rankings…</p>
      ) : !state.ok ? (
        <p className="text-ink-muted">
          {state.offline ? "The global leaderboard isn't switched on yet. Your bests are saved and will upload once it is." : "Couldn't load the leaderboard. Try again in a bit."}
        </p>
      ) : state.data.top.length === 0 ? (
        <p className="text-ink-muted">Nobody here yet. Be the first <Icon name="trophy" /></p>
      ) : (
        <ol className="flex flex-col divide-y-2 divide-outline border-2 border-outline bg-bg">
          {state.data.top.map((r) => <Row key={r.username} row={r} me={r.username === profile?.username} />)}
          {state.data.me && !state.data.top.some((r) => r.username === state.data.me!.username) && (
            <>
              <li className="px-3 text-center text-ink-muted">⋯</li>
              <Row row={state.data.me} me />
            </>
          )}
        </ol>
      )}
    </div>
  );
}
