import Link from "next/link";

export default function MenuPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 p-8 text-center">
      <h1 className="font-display text-5xl text-accent drop-shadow-[4px_4px_0_var(--outline)]">One More Tab</h1>
      <p className="max-w-md text-lg text-ink-muted">
        Lectures, assignments, Mom&apos;s texts and an empty stomach. All at once. Don&apos;t burn out.
      </p>
      <Link
        href="/play"
        className="border-4 border-outline bg-accent px-8 py-3 font-display text-xl text-outline shadow-pixel transition-transform hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-pixel-sm"
      >
        Start semester
      </Link>
      <p className="font-num text-xl text-ink-muted">Phase 0: setup done</p>
    </main>
  );
}
