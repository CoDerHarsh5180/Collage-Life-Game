# One More Tab: College Life

LARPATHON 2026 entry. A pixel-art multitasking game about college life: juggle lectures, assignments, your phone and your body at the same time, keep your deadlines, and take breaks before you burn out.

- Plan and architecture: [docs/PLAN.md](docs/PLAN.md)
- Stack: Next.js (App Router), Tailwind CSS, Zustand, Motion, Claude API

## Run locally

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY (the game also works without it, using built-in content)
npm run dev
```

`npm test` runs the engine tests. `npm run build` checks a production build.

Palette: Sweetie 16 by GrafxKid (CC0).
