"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchBoard, syncProfile, type BoardResult } from "@/lib/online/client";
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
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let live = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState("loading");
    void fetchBoard(RANKED_BOARD).then((r) => { if (live) setState(r); });
    return () => { live = false; };
  }, [profile?.username, profile?.token, retry]);

  // Losing the connection locks ranked at once; getting it back checks the leaderboard again.
  useEffect(() => {
    const down = () => setState({ ok: false, offline: false });
    const up = () => setRetry((n) => n + 1);
    window.addEventListener("offline", down);
    window.addEventListener("online", up);
    return () => { window.removeEventListener("offline", down); window.removeEventListener("online", up); };
  }, []);

  // A profile made while the leaderboard was offline signs up now that it answers.
  const online = state !== "loading" && state.ok;
  useEffect(() => { if (online && profile && !profile.token) void syncProfile(); }, [online, profile]);

  // Ranked only counts when the score can be uploaded: leaderboard reachable and a signed-up profile.
  const locked =
    state === "loading" ? "checking the leaderboard…"
    : !state.ok ? "Ranked needs the online leaderboard. You're offline right now."
    : !profile ? "Enroll first to play ranked."
    : !profile.token ? "signing you up…"
    : null;

  return (
    <div className="flex flex-col gap-3 border-4 border-outline bg-surface p-4 shadow-pixel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-muted">
          <span className="font-display text-sm text-ink">Ranked run:</span> all 6 tasks · Medium · parties on · endless.
          Last as long as you can.
        </p>
        <div className="flex flex-col items-end gap-1">
          {locked ? (
            <span
              aria-disabled="true"
              className="cursor-not-allowed border-4 border-outline bg-surface-raised px-4 py-1 font-display text-ink-muted opacity-60"
            >
              <Icon name="lock" /> Play ranked
            </span>
          ) : (
            <Link
              href={`/play?${customToQuery(RANKED)}`}
              className="border-4 border-outline bg-accent px-4 py-1 font-display text-outline shadow-pixel-sm"
            >
              Play ranked ▶
            </Link>
          )}
          {locked && <span className="text-xs text-ink-muted">{locked}</span>}
        </div>
      </div>
      {state === "loading" ? (
        <p className="text-ink-muted">loading the rankings…</p>
      ) : !state.ok ? (
        <p className="text-ink-muted">
          {state.offline ? "The global leaderboard isn't switched on yet." : "Couldn't reach the leaderboard. Check your internet."}{" "}
          <button type="button" onClick={() => setRetry((n) => n + 1)} className="text-accent underline hover:text-ink">
            try again
          </button>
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
