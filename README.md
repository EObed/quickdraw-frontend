# QuickDraw — Frontend

Next.js (App Router) + TypeScript + Tailwind client for the QuickDraw multiplayer trivia game.
Backend lives in `../quickdraw-backend`.

## Getting started

```bash
pnpm install
cp .env.example .env.local
pnpm dev   # http://localhost:3000
```

Run the backend at the same time so the API and socket URLs in `.env.local` resolve.

## Layout

```
src/app/          routes (planned: /, /create, /join, /room/[code] — guide G22)
src/components/   UI components
src/lib/config.ts API and socket URLs
```
