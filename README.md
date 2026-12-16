# QuickDraw — Frontend

Next.js (App Router) + TypeScript + Tailwind client for QuickDraw, a real-time
multiplayer trivia game: a host creates a room, friends join with a code, and
the first correct answer wins each question.

The backend (Express + Socket.IO) lives in its own repo, `../quickdraw-backend`.

## Getting started

```bash
pnpm install
cp .env.example .env.local
pnpm dev   # http://localhost:3000 (or the next free port)
```

Run the backend at the same time. Without it, the home page stays on
"Waking up the game server..." and the buttons stay disabled.

### Environment variables

| Name                     | Where it's used                                                                                                                              | Example                 |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `API_URL`                | Server only (pages, actions)                                                                                                                 | `http://localhost:4000` |
| `NEXT_PUBLIC_SOCKET_URL` | Browser (live game socket)                                                                                                                   | `http://localhost:4000` |
| `QUICKDRAW_PROXY_SECRET` | Server only. Same value as the backend's `FRONTEND_PROXY_SECRET`, so rate limits count each player. Optional locally, required when deployed | 32+ random characters   |

### Scripts

| Command          | What it does                  |
| ---------------- | ----------------------------- |
| `pnpm dev`       | Start the dev server          |
| `pnpm build`     | Production build              |
| `pnpm lint`      | ESLint                        |
| `pnpm typecheck` | Generate route types, run tsc |
| `pnpm format`    | Format with Prettier          |
| `pnpm test`      | Unit tests (Vitest)           |

CI runs lint and typecheck on every push and pull request.

## Deploying (Vercel + Render)

| Where            | Setting                  | Value                                                                                             |
| ---------------- | ------------------------ | ------------------------------------------------------------------------------------------------- |
| Vercel           | `API_URL`                | The backend's Render URL, e.g. `https://quickdraw-api.onrender.com`                               |
| Vercel           | `NEXT_PUBLIC_SOCKET_URL` | The same Render URL (https; the CSP allows the matching `wss://`)                                 |
| Vercel           | `QUICKDRAW_PROXY_SECRET` | Exactly the backend's `FRONTEND_PROXY_SECRET` (32+ characters)                                    |
| Render (backend) | `FRONTEND_ORIGIN`        | The exact Vercel address, `https://...` with no trailing slash. Only this origin can open sockets |

On Vercel the build stops with a list of problems if any of the three is
missing, isn't `https://`, or the secret is too short. Because sockets only
accept `FRONTEND_ORIGIN`, Vercel preview URLs can load pages but can't play.

Generate a secret with
`node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.

## Routes

| Route          | Page                                                        |
| -------------- | ----------------------------------------------------------- |
| `/`            | Home: create or join, server wake-up check, how to play     |
| `/create`      | Create a room: name, category, question count, timers       |
| `/join?code=`  | Join a room: a link's room is checked before the form shows |
| `/room/[code]` | The live game: lobby, questions, shootout and results       |

## Layout

```
src/app/                 routes and their server actions
src/components/          UI, grouped by page (home/, create/, join/, room/)
src/components/ui/       shadcn/ui components
src/shared/              the backend's shared contract (types, schemas), copied
src/lib/config.ts        browser-safe settings (socket URL)
src/lib/server/          server-only code: API helper, env, session cookie
src/lib/socket/          the room's Socket.IO connection (tickets, reconnects)
src/lib/room-store/      the room store, fed only by server messages, + tests
src/lib/clock.ts         server-time countdowns (clock offset, G20)
next.config.ts           Content-Security-Policy header
```

## Decisions

Changes from the Project Guide's defaults (§23), written down so code and docs
agree:

- **Separate repos, not a monorepo (G21).** `src/shared/` is a copy of the
  backend's `src/shared/` (each file says which commit). Don't edit it by
  hand: ask for an updated copy when the backend's contract changes.
- **All API calls run on the Next.js server.** Pages and server actions call
  the backend with the server-only `API_URL`; the browser only talks to the
  socket.
- **Socket tickets, not tokens, in the browser.** Each connect asks a server
  action for a fresh single-use ticket and connects with
  `io(NEXT_PUBLIC_SOCKET_URL, { auth: { ticket } })`, so the session token
  never reaches browser code.
- **Error codes are camelCase** (`roomNotFound`, `rateLimited`), as the
  backend sends them; `src/lib/errors.ts` gives each a friendly message.
- **Session token in an httpOnly cookie, not `localStorage` (G13).** A server
  action stores it as `qd_session_<CODE>`, so browser scripts can never read
  it. The cookie belongs to the frontend's own site, so the third-party cookie
  problem from G13 doesn't apply.
- **CSP without nonces (G13).** Nonces need every page rendered per request,
  which doesn't work with `cacheComponents`, so scripts and styles allow
  `'unsafe-inline'`. User input is never rendered as HTML.
