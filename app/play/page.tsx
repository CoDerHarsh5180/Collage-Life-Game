import { Suspense } from "react";
import { GameBoard } from "@/components/game/GameBoard";

const Loading = () => (
  <div className="flex h-full items-center justify-center font-display text-ink-muted">loading semester…</div>
);

export default function PlayPage() {
  return (
    <main className="h-dvh overflow-hidden">
      {/* GameBoard reads ?level=N, so it renders on the client inside a Suspense boundary. */}
      <Suspense fallback={<Loading />}>
        <GameBoard />
      </Suspense>
    </main>
  );
}
