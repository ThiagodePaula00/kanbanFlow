# kanbanFlow

kanbanFlow is a full-stack Kanban workspace: a Next.js frontend backed by a NestJS REST API and PostgreSQL. Teams create boards, move cards through columns, invite each other by e-mail, and get AI help to draft a backlog, break a task down, or summarize a board. Everything updates in real time over Socket.IO, and sessions live in httpOnly cookies.

The project started from the AI kanban board built in [Full-Stack AI Kanban Board App Tutorial](https://youtu.be/GZa9vo9I2WM) (Time To Program) and was rebuilt from that root into the current shape: a NestJS/TypeORM API instead of Express, cookie sessions instead of tokens in `localStorage`, invitations, roles, presence, and a redesigned interface.

## Screenshots

The board view: four default columns, priority badges, due dates, per-board stats, and the AI / activity / summary actions.

![kanbanFlow board view](docs/board.png)

The workspace overview: board and task counters, per-board analytics, owned vs shared composition, and the "jump back in" list.

![kanbanFlow dashboard](docs/dashboard.png)

## Features

### Boards and tasks

- Boards come with four columns (To Do, In Progress, Review, Done); columns can be added, renamed, deleted and reordered, and cards can be moved between columns or reordered with `@dnd-kit`.
- Cards carry a description, priority (low, medium, high, urgent), assignee, due date and position. Positions are spaced by 1000, so a reorder never reindexes a whole column.
- The board header shows totals, completed count and progress; task search and filters by priority are server-backed.
- Optimistic UI: a change appears immediately and is persisted in the background, then reconciled with the room broadcast.
- Activity feed of board events (`task.created`, `task.moved`, `member.added`, `ai.generated`, …).
- My Tasks aggregates work assigned to the signed-in user across boards; Calendar groups all visible board tasks by due date.
- Command palette on `⌘K` / `Ctrl+K`.

### Accounts and access

- Register and log in with e-mail and password; passwords are stored as bcrypt hashes.
- Sessions are httpOnly cookies: a 15-minute access token plus a 7-day rolling refresh token. A returning visitor stays signed in, a page reload restores the session silently through `POST /auth/refresh`, and no script can read the tokens.
- A private route redirects to `/login` when there is no session; logging out aborts any refresh in flight, clears the cookies on the server, and only then navigates away.
- Board access is limited to the owner and members. Only the owner can delete a board; owners and admins manage members and invitations.
- Account deletion requires the current password and removes the account, the boards it owns and their tasks.

### Invitations and real time

- Owners and admins invite by e-mail from the Share dialog. E-mails are trimmed and lowercased, so a pasted address still matches an existing account.
- The invitee gets a notification in the bell, and can accept or decline it there. Re-inviting a pending address updates the offered role instead of silently ignoring it.
- Socket.IO runs on the same port as the REST API. Board rooms use an authenticated handshake, deduplicated presence, join/leave events and cursor relay, and every mutation is broadcast to the room. People currently viewing a board are shown in its header.

### AI

- Generate a prioritized backlog from a one-line goal, preview it, then add it to a column.
- Break a task into smaller subtasks.
- Summarize a board (completed, in progress, risks, recommendations).
- With `GEMINI_API_KEY` set, requests go to `gemini-2.0-flash`; without a key the endpoints return deterministic local suggestions and report `source: "local"`, which the UI shows as a badge.

### Design

- Dark theme with green as the dominant accent and a plum complement, animated landing page and auth screens, a live kanban demo on the landing page, and small motion details throughout.

## Technologies

| Layer | What is used |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS |
| UI and motion | framer-motion, lucide-react, `@dnd-kit`, react-hot-toast |
| Backend | NestJS 12, TypeORM, class-validator, `@nestjs/jwt`, bcryptjs |
| Database | PostgreSQL |
| Real time | Socket.IO (`@nestjs/websockets`, `socket.io`) |
| AI | `@google/genai` (Gemini), with a local fallback |
| Local environment | Docker Compose |

## Repository structure

```text
backend/       NestJS API
frontend/      Next.js web application
docs/          screenshots used by this document
compose.yaml   local development services (frontend, backend, PostgreSQL)
```

Backend modules:

```text
src/auth/       register, login, refresh, logout, me, JWT guard
src/users/      user entity, search for invites and assignees, account deletion
src/boards/     boards, members, columns, tasks, activities, invitations
src/ai/         generate-tasks, breakdown, summary
src/realtime/   Socket.IO gateway and broadcast service
src/migrations/ versioned production schema changes
```

Frontend highlights:

```text
src/app/            landing, login, register, dashboard, board/[boardId], my-tasks, calendar, privacy
src/components/     landing page, auth, workspace shell, board, AI modals, UI, effects
src/context/        auth and boards providers
src/hooks/          useBoard (optimistic state + sockets)
src/lib/            API client, socket client, utilities
```

## API overview

Routes carry no `/api` prefix and authenticate from the httpOnly session cookie (`Authorization: Bearer <token>` is still accepted for scripts) unless marked public.

```text
POST   /auth/register                     public
POST   /auth/login                        public
POST   /auth/refresh                      renews the cookie pair
POST   /auth/logout                       clears the session cookies
GET    /auth/me
GET    /users/search?q=term               only people who share a board
DELETE /users/me                          current password required

GET    /boards
POST   /boards
GET    /boards/:boardId
PATCH  /boards/:boardId
DELETE /boards/:boardId                   owner only
GET    /boards/:boardId/activity
POST   /boards/:boardId/members           owner/admin
DELETE /boards/:boardId/members/:userId   owner/admin

POST   /boards/:boardId/invitations       owner/admin
GET    /invitations                       pending invitations for the caller
POST   /invitations/:invitationId/accept  invitee only
POST   /invitations/:invitationId/decline invitee only

POST   /boards/:boardId/columns
PATCH  /boards/:boardId/columns/:columnId
PATCH  /boards/:boardId/columns/:columnId/move   reorder columns by index
DELETE /boards/:boardId/columns/:columnId

GET    /boards/:boardId/tasks             filters: priority, assigneeId, columnId, search
POST   /boards/:boardId/tasks
PATCH  /boards/:boardId/tasks/:taskId
PATCH  /boards/:boardId/tasks/:taskId/move
DELETE /boards/:boardId/tasks/:taskId

POST   /boards/:boardId/ai/generate-tasks
POST   /boards/:boardId/ai/breakdown
POST   /boards/:boardId/ai/summary
```

Sensitive routes are rate limited per IP: `/auth/login` and `/auth/register` accept 5 requests/minute (30/hour) and `DELETE /users/me` accepts 10 per 15 minutes; the rest of the API allows 300 requests/minute. Over the limit, the response is HTTP 429. Socket events are throttled per connection (`board:join`, `presence:cursor`), and the API sends the usual hardening headers (helmet).

Socket events: `board:join`, `board:leave`, `presence:cursor` (client → server); `presence:sync`, `presence:join`, `presence:leave`, `presence:cursor`, `board:updated`, `board:deleted`, `column:*`, `task:*`, `tasks:reordered`, `member:*`, `activity:created`, `invitation:created` (server → client). Every signed-in socket also joins a personal room, which is how invitations reach the right browser.

## Running the development environment

### With Docker Compose

Prerequisites: Docker and the Compose plugin, plus the real `backend/.env` and `frontend/.env` files. Compose reads them directly, sets the app containers to development mode, and overrides the container network settings (`PORT`, `DB_HOST`, `DB_PORT`). The PostgreSQL container also needs the database credentials from the same file:

```sh
docker compose --env-file backend/.env up --build
```

Local addresses:

- Frontend: <http://localhost:3001>
- Backend: <http://localhost:3000>
- PostgreSQL: `localhost:5432`

Development dependencies and build output use Docker-managed volumes with permissions for the non-root `node` user, so Compose does not write `dist` into the host checkout.

Stop with `Ctrl+C`, or:

```sh
docker compose down        # keep database data
docker compose down -v     # also delete the database volume
```

### Production containers

The Dockerfiles build production images; `compose.yaml` remains the local development setup. The API runs pending TypeORM migrations at startup and requires production values for `JWT_SECRET`, `CORS_ORIGINS`, and the database connection. Set `NODE_ENV=production` and `DB_SYNCHRONIZE=false` in `backend/.env`.

```sh
docker build -t kanbanflow-api ./backend
docker run --env-file backend/.env -p 3000:3000 kanbanflow-api

docker build \
  --build-arg NEXT_PUBLIC_API_URL=https://api.example.com \
  --build-arg NEXT_PUBLIC_SOCKET_URL=https://api.example.com \
  -t kanbanflow-web ./frontend
docker run -p 3001:3000 kanbanflow-web
```

The frontend URLs are compiled into the browser bundle at image-build time. They must be reachable by users' browsers; the API CORS allowlist must include the deployed frontend origin. Serve both applications over HTTPS in production.

### Without Docker

Requirements: Node.js, npm and a PostgreSQL instance.

```sh
# database
docker compose up -d postgres

# backend (backend/.env must exist)
cd backend
npm install
npm run start:dev

# frontend (new terminal, frontend/.env must exist)
cd frontend
npm install
npm run dev
```

The frontend listens on <http://localhost:3000> by default, which collides with the backend; move one of them to another port, or use Compose, where the frontend is exposed on 3001.

> If `backend/dist` was created by a Docker container it is owned by `root`, and `nest build` then fails locally with `EACCES`. Remove it with `sudo rm -rf backend/dist`, or build inside the container.

### Scripts

Backend:

| Command | Description |
| --- | --- |
| `npm run start:dev` | Watch mode |
| `npm run build` | Compile to `dist` |
| `npm run start:prod` | Run the compiled API |
| `npm run lint` | oxlint |
| `npm test` | Vitest |

Frontend:

| Command | Description |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run format` | Prettier |

## Environment variables

Backend:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | API port |
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_NAME` | `kanbanflow` | Database name |
| `DB_USER` | `kanbanflow` | Database user |
| `DB_PASSWORD` | `kanbanflow` | Database password |
| `DB_SYNCHRONIZE` | `true` unless `NODE_ENV=production` | Development-only schema sync; always off in production, where migrations run at startup |
| `NODE_ENV` | unset | `production` enables strict CORS and production defaults |
| `JWT_SECRET` | **required** | JWT signing secret, at least 32 characters (`openssl rand -hex 32`); startup fails when it is missing or weaker |
| `CORS_ORIGINS` | empty (development allows `localhost:3000` and `localhost:3001`) | Comma-separated browser origins; required in production |
| `GEMINI_API_KEY` | empty | Enables Gemini; empty uses the local fallback |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Gemini model |
| `OBSERVE_APP_KEY` / `OBSERVE_APP_SECRET` | empty | Optional; configure both to enable Nest Observe telemetry |

Frontend:

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000` | NestJS API base URL |
| `NEXT_PUBLIC_SOCKET_URL` | same as `NEXT_PUBLIC_API_URL` | Socket.IO URL |

The backend reads `backend/.env` and the frontend reads `frontend/.env` (Next.js loads it automatically). In Docker, Compose injects those same files, sets `NODE_ENV=development`, and overrides `PORT`, `DB_HOST` and `DB_PORT` for container networking. The defaults above are the services' fallbacks; `JWT_SECRET` is required and `CORS_ORIGINS` is required in production. The `.env.example` files are references only — nothing loads them.

## Data model

```text
users            id, name, email, password (bcrypt), avatar, created_at
boards           id, title, description, color, owner_id, created_at, updated_at
board_members    board_id, user_id, role (owner|admin|member), joined_at
columns          id, board_id, title, position, color, created_at
tasks            id, board_id, column_id, title, description, priority,
                 due_date, assignee_id, created_by, position, created_at, updated_at
activities       id, board_id, user_id, action, message, metadata (jsonb), created_at
invitations      id, board_id, inviter_id, invitee_id, role, status,
                 created_at, responded_at
```

Deletes cascade from boards to columns, tasks and memberships, and a removed user's assignments are cleared.

## Quality checks

- Backend: `npm test`, `npm run lint`, and `npm run build`.
- Frontend: `npm run typecheck`, `npm run lint`, and `npm run build`.

## AI deployment note

`GEMINI_API_KEY` is optional: without it, AI endpoints return deterministic local suggestions and label them as local in the UI. This fallback keeps deployments functional without an external AI credential.
