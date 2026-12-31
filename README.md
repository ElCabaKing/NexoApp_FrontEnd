# NexoApp web

Installable web app (PWA) of a private, invitation-only group of friends.
React 19, Vite 8, TypeScript, react-router. The API is
[NexoApp backend](../NexoApp_Backend/README.md).

## Local setup

Requires Node 24 or newer. Start the backend first (see its README) with
`FRONTEND_URL=http://localhost:5173`, then:

```sh
npm ci
npm run dev        # http://localhost:5173, /api is proxied to localhost:3000
```

| Command              | Purpose                                                        |
| -------------------- | -------------------------------------------------------------- |
| `npm test`           | Unit and component tests (Vitest, Testing Library)             |
| `npm run lint`       | ESLint and Prettier check (`npm run format` rewrites)          |
| `npm run typecheck`  | TypeScript                                                     |
| `npm run build`      | Production build in `dist/`, including the service worker      |
| `npm run e2e`        | Builds and drives the whole app against the real backend       |
| `npm run tower:sync` | Copies the rules of La Torre Oscura from the backend           |
| `npm run icons`      | Regenerates the app icons in `public/` from the `Goyo` drawing |

### End-to-end run

`npm run e2e` needs Docker, an installed Edge or Chrome (no browser is
downloaded) and the backend next to this repository, installed and built
(`npm ci && npm run build`); `BACKEND_DIR` points elsewhere. It starts the
backend's Postgres container, **drops and recreates** the database
`nexoapp_e2e_web`, runs the backend with throwaway settings and
`EMAIL_PROVIDER=log` on port 3100, and serves `dist/` on port 5180 with the
headers of `render.yaml`. Screenshots go to `SHOTS_DIR` (default
`test-results/`). The container is removed afterwards unless it was already
running.

## Layout

```
src/app/        routes, guards and the shell
src/features/   auth, members, plans, expenses, group, notifications, site, terms, tycoon, assault, tower, admin/{invitations,site,template}
src/shared/     API client, hooks and generic UI
src/styles/     design tokens and plain CSS
```

Pages hold state and call the API; lists and forms only render what they are
given. The interface is in Spanish; code and docs are in English. Server error
messages are never shown: `shared/api/errors.ts` maps them to Spanish.

## Session design

- The access token is kept in memory only. Nothing about the session is written
  to web storage.
- The refresh token is an `httpOnly` cookie the app never reads. On load, and
  after a `401`, the app calls `/api/auth/refresh`; concurrent callers share one
  call and a request is retried once.
- `409 REFRESH_CONFLICT` (another tab rotated the cookie) is retried a few times.
- The refresh request uses `keepalive`: the server replaces the cookie on every
  call, so a reload that dropped the answer would end the session.
- Only a refused refresh signs the person out. Network errors and `5xx` show a
  retry button. After four seconds of waiting the app says the server is waking
  up (free Render services sleep when idle).
- After signing in the person returns to the page they asked for, only if it is
  a path of this app.
- The invite token travels in the URL fragment and is removed from the address
  bar as soon as it is read.

Admin pages are hidden from members for clarity only; the server enforces access.

## Closed site

The admin closes the app in Administrar > Página. The server then answers 503
`SITE_CLOSED` to everybody else, and the first such answer replaces every page with
the sad GOYO. Only `/login` keeps working, so that the admin can get back in.

## Asalto a la guarida

`/tycoon/assault` is a duel between members with the characters of Nexo Tycoon. The
server resolves every fight; the page only plays its turns. The texts of the abilities
in `src/features/assault/labels.ts` repeat numbers of the backend's
`src/assault/fight.ts`: change both together. The page loads once per visit and does
not poll, to spare database operations.

## La Torre Oscura

`/tycoon/tower` is a roguelike climb played entirely in the browser: `Climb` keeps the
list of decisions, and the state is always what the engine makes of them. They are kept
in `localStorage`, so a run survives closing the app on that device, and are sent once,
at the end, for the server to play again.

`src/features/tower/engine` is a copy of the backend's `src/tower/engine`. Never edit it
here: change the backend, run `npm run tower:sync` and publish both. A test compares them
when both repositories are side by side. Names and texts are in `labels.ts` and repeat
some of the numbers.

## PWA

The service worker precaches the built files and never handles `/api`. A new
version is offered with an "Actualizar" button; the page is not reloaded by
itself.

## Deploying to Render

`render.yaml` defines a static site with, in this order, a rewrite of `/api/*`
to the backend and the single-page fallback.

1. Deploy the backend.
2. In `render.yaml`, set the `/api/*` destination to the backend's real address
   (`https://nexoapp-backend.onrender.com` is an assumption).
3. Create a Blueprint from this repository.
4. Set the backend's `FRONTEND_URL` to the address of this site.

The API must be reached through this rewrite: the backend sends no CORS headers
and its cookie is `SameSite=Strict`.

The Content Security Policy allows inline styles because the email preview, a
sandboxed `srcdoc` frame, inherits it. Scripts are limited to the app's own
origin and the sandbox runs none. Images in the preview must use `https:` or
`data:` addresses.

Not yet verified on Render itself: the rewrite (cookies and client addresses
through it, see the backend's notes on `TRUST_PROXY_HOPS`) and the headers.
