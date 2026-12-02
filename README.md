# kanbanFlow

kanbanFlow is a full-stack Kanban workspace: Next.js on the frontend, NestJS + PostgreSQL on the backend. Teams can organize boards, columns, and cards, follow an activity feed, collaborate in real time, and use AI to draft backlogs, break tasks down, and summarize progress.

## What works today

### Boards and tasks

- Create boards (four default columns are created with them), rename and delete columns, and drag cards between columns.
- Task cards with description, priority, assignee, due date, and position.
- Optimistic UI: changes appear immediately and are persisted in the background.
- Activity feed with board events (`task.created`, `task.moved`, `member.added`, `ai.generated`, …).
- Command palette on `⌘K` / `Ctrl+K`.

### Accounts

- Register and log in with e-mail and password (bcrypt hash).
- Sessions use httpOnly cookies: a 15-minute access token plus a 30-day rolling refresh token, so a returning visitor stays signed in while no script can read the tokens. Reloading restores the session silently through `POST /auth/refresh`.
- Board access is restricted to owners and members; only owners can delete a board.
- Board invitations: owners and admins invite by e-mail from the Share dialog, the invitee gets a real-time notification in the bell and accepts or declines it there.

### Real time

- Socket.IO gateway on the same port as the REST API.
- Board rooms with authenticated handshake, deduplicated presence, join/leave events, and cursor relay.
- All mutations are broadcast to the board room.

### AI (Gemini with local fallback)

- Generate a prioritized backlog from a one-line goal, preview it, then add it to a column.
- Break a task into smaller subtasks.
- Summarize a board (completed, in progress, risks, recommendations).
- Set `GEMINI_API_KEY` to use `gemini-2.0-flash`; without a key the endpoints return deterministic local suggestions and report `source: "local"`.

### Design

- Dark theme with green as the dominant accent and a plum complement.
- Animated landing page, auth screens, kanban demo, and micro-interactions.

## Technologies

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS.
- **UI and motion:** framer-motion, lucide-react, `@dnd-kit`, react-hot-toast.
- **Backend:** NestJS 12, TypeORM, PostgreSQL, JWT (`@nestjs/jwt`), bcryptjs, class-validator.
- **Real time:** Socket.IO (`@nestjs/websockets`, `socket.io`).
- **AI:** `@google/genai` (Gemini).
- **Local environment:** Docker Compose.

## Repository structure

```text
backend/       NestJS API
frontend/      Next.js web application
compose.yaml   Local development services (frontend, backend, PostgreSQL)
explain.md     Implementation notes: schema, contracts, frontend adaptations
```

Backend modules:

```text
src/auth/       register, login, me, JWT guard
src/users/      user entity and search for invites/assignees
src/boards/     boards, members, columns, tasks, activities
src/ai/         generate-tasks, breakdown, summary
src/realtime/   Socket.IO gateway and broadcast service
```

Frontend highlights:

```text
src/app/            landing, login, register, dashboard, board/[boardId], my-tasks, calendar, team, settings
src/components/     landing page, auth, workspace, board, AI modals, UI, effects
src/context/        auth and boards providers
src/hooks/          useBoard (optimistic state + sockets)
src/lib/            API client, socket client, utilities
```

## API overview

All routes are prefixed by the API base URL (no `/api` segment) and authenticate from the httpOnly session cookie (`Authorization: Bearer <token>` is still accepted for scripts) unless marked public.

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

Sensitive routes are rate limited per IP: `/auth/login` and `/auth/register` accept 5 requests/minute (30/hour), and `DELETE /users/me` accepts 10 per 15 minutes. The rest of the API allows 300 requests/minute. Responses over the limit use HTTP 429. Socket events are throttled per connection as well (`board:join`, `presence:cursor`), and the API sends the usual hardening headers (helmet).

Socket events: `board:join`, `board:leave`, `presence:cursor` (client → server); `presence:sync`, `presence:join`, `presence:leave`, `presence:cursor`, `board:updated`, `board:deleted`, `column:*`, `task:*`, `member:*`, `activity:created`, `invitation:created` (server → client). Each signed-in socket also joins a personal room, used for invitations.

## Run the development environment

### With Docker Compose

Prerequisites: Docker and the Docker Compose plugin, plus the real `backend/.env` and `frontend/.env` files. Compose reads them directly; the only values it overrides are the container network settings (`PORT`, `DB_HOST`, `DB_PORT`). For the PostgreSQL container credentials to match `backend/.env`, run:

```sh
docker compose --env-file backend/.env up --build
```

Local addresses:

- Frontend: <http://localhost:3001>
- Backend: <http://localhost:3000>
- PostgreSQL: `localhost:5432`

Stop the services with `Ctrl+C`, or:

```sh
docker compose down        # keep database data
docker compose down -v     # also delete the database volume
```

### Without Docker

Requirements: Node.js and npm, plus a PostgreSQL instance.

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

The frontend runs on <http://localhost:3000> by default, which collides with the backend; run one of them on another port or use Compose, where the frontend is exposed on 3001.

> If `backend/dist` was created by a Docker container it is owned by `root`, and `nest build` fails locally with `EACCES`. Remove it with `sudo rm -rf backend/dist` (or run the build inside the container).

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
| `DB_SYNCHRONIZE` | `true` unless `NODE_ENV=production` | Create/update schema from entities; always off in production |
| `NODE_ENV` | unset | `production` enables strict CORS and production defaults |
| `JWT_SECRET` | **required** | JWT signing secret, at least 32 characters (`openssl rand -hex 32`); startup fails when missing or weaker |
| `CORS_ORIGINS` | empty (development allows `localhost:3000`/`3001`) | Comma-separated browser origins; required in production |
| `GEMINI_API_KEY` | empty | Enables Gemini; empty uses the local fallback |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Gemini model |

Frontend:

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000` | NestJS API base URL |
| `NEXT_PUBLIC_SOCKET_URL` | same as `NEXT_PUBLIC_API_URL` | Socket.IO URL |

The backend reads `backend/.env` and the frontend reads `frontend/.env` (Next.js loads it automatically). In Docker, Compose injects those same files and only overrides `PORT`, `DB_HOST` and `DB_PORT` for container networking; `DB_NAME`, `DB_USER` and `DB_PASSWORD` are also needed by the PostgreSQL container, which is why Compose is run with `--env-file backend/.env`. The defaults listed above are the fallbacks used by the services; `JWT_SECRET` is required and `CORS_ORIGINS` is required in production. The `.env.example` files are kept only as variable references — nothing loads them.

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

Positions are spaced by `1000` so items can be reordered without reindexing a whole column. Relations cascade deletes from boards to columns/tasks and null out assignees when a user is removed.

## Current limitations

- Schema is managed with `synchronize` in development; migrations are still to be added for production.
- The kanban UI sends only the target column on drag, so moved cards go to the end of the column; column positions are supported by the API but columns are not draggable yet.
- Presence is broadcast by the gateway but not drawn in the UI yet.
- My Tasks and Team still reuse the workspace shell instead of their own content.
- Without `GEMINI_API_KEY`, AI endpoints use local heuristics and the UI shows a “local” badge.
