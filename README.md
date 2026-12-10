# QuickDraw — Frontend

Next.js (App Router) + TypeScript + Tailwind client for QuickDraw, a real-time
multiplayer trivia game: a host creates a room, friends join with a code, and
the first correct answer wins each question.

The backend (Express + Socket.IO) lives in its own repo, `../quickdraw-backend`.

## Getting started

```bash
pnpm install
cp .env.example .env.local
pnpm dev   # http://localhost:3000
```

Run the backend at the same time. Without it, the home page stays on
"Waking up the game server..." and the buttons stay disabled.

### Environment variables

| Name                     | Where it's used                                                                                                      | Example                 |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `API_URL`                | Server only (pages, actions)                                                                                         | `http://localhost:4000` |
| `NEXT_PUBLIC_SOCKET_URL` | Browser (live game socket)                                                                                           | `http://localhost:4000` |
| `QUICKDRAW_PROXY_SECRET` | Server only. Same value as the backend's `FRONTEND_PROXY_SECRET`, so rate limits count each player. Optional locally | 32+ random characters   |

### Scripts

| Command          | What it does                  |
| ---------------- | ----------------------------- |
| `pnpm dev`       | Start the dev server          |
| `pnpm build`     | Production build              |
| `pnpm lint`      | ESLint                        |
| `pnpm typecheck` | Generate route types, run tsc |
| `pnpm format`    | Format with Prettier          |

CI runs lint and typecheck on every push and pull request.

## Routes

| Route          | Page                                                    |
| -------------- | ------------------------------------------------------- |
| `/`            | Home: create or join, server wake-up check, how to play |
| `/create`      | Create a room: name, category, question count, timers   |
| `/join?code=`  | Join a room: code (pre-filled from the link) and name   |
| `/room/[code]` | The game. For now: the real lobby, re-checked every 5 s |

### Dev-only pages (TODO: remove before release)

`src/app/dev/` holds throwaway pages for trying screens with sample data
before the live game exists. They only work under `pnpm dev`; production
builds show "not found".

| Route           | What it tries                                         |
| --------------- | ----------------------------------------------------- |
| `/dev/answers`  | Question, answer buttons, countdown, reveal, feedback |
| `/dev/lobby`    | Lobby with sample players (player or big-screen view) |
| `/dev/screen`   | Spectating host's big screen during a question        |
| `/dev/shootout` | Tie intro and shootout from three seats               |
| `/dev/results`  | Results for each way a game can end                   |
| `/dev/tab`      | "This game is open in another tab"                    |
| `/dev/ticket`   | Asks the backend for a socket ticket                  |

**TODO:** once the room page uses these screens with the live game (6.3)
and the backend's socket-ticket endpoint is confirmed, delete the whole
`src/app/dev` folder.

## Layout

```
src/app/                 routes and their server actions
src/components/          UI, grouped by page (home/, create/, join/, room/)
src/components/ui/       shadcn/ui components
src/lib/config.ts        browser-safe settings (socket URL)
src/lib/server/          server-only code: API helper, env, session cookie
src/lib/clock.ts         server-time countdowns (clock offset, G20)
src/lib/contract.ts      TEMPORARY backend types, until src/shared is synced
next.config.ts           Content-Security-Policy header
```

## Decisions

Changes from the Project Guide's defaults (§23), written down so code and docs
agree:

- **Separate repos, not a monorepo (G21).** Shared types will be copied from
  the backend's `src/shared/` with a sync script (checklist step 6.0). Until
  then, `src/lib/contract.ts` holds a hand-copied subset.
- **All API calls run on the Next.js server.** Pages and server actions call
  the backend with the server-only `API_URL`; the browser only talks to the
  socket.
- **Session token in an httpOnly cookie, not `localStorage` (G13).** A server
  action stores it as `qd_session_<CODE>`, so browser scripts can never read
  it. The cookie belongs to the frontend's own site, so the third-party cookie
  problem from G13 doesn't apply.
- **CSP without nonces (G13).** Nonces need every page rendered per request,
  which doesn't work with `cacheComponents`, so scripts and styles allow
  `'unsafe-inline'`. User input is never rendered as HTML.
