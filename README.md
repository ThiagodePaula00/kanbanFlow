# KanbanFlow

KanbanFlow is a full-stack application for organizing projects and tasks on Kanban boards. It provides a visual workspace for tracking work, collaborating, and using artificial intelligence features.

The frontend is already usable: boards, columns, and cards work with drag-and-drop, authentication screens and the landing page are animated, and the AI features run locally in the browser. The NestJS backend still holds only the base skeleton, so data and AI responses live in the client session for now.

## Features

### Working today (frontend)

- **Kanban boards:** create and organize boards, add/rename/delete columns, and move cards between them with drag-and-drop.
- **Task cards:** title, description, priority, assignee, due date, and labels, edited through a task modal.
- **Accounts and authentication:** login and registration pages with animated side panels; the session is stored client-side.
- **AI backlog generation:** describe a goal and get a suggested set of prioritized tasks.
- **AI task breakdown:** split a broad task into smaller, actionable subtasks.
- **AI progress summaries:** summarize completed work, work in progress, and blockers for a board.
- **Activity log:** a drawer with recent board events such as created, moved, and deleted cards.
- **Search and quick navigation:** a command palette on `⌘K` / `Ctrl+K`.
- **Animated landing page:** hero, project showcase, sprint progress, features, AI spotlight, and final call to action.
- **Dark green theme with a purple accent**, without gradients.

### Planned

- **Backend persistence:** boards, columns, cards, and users saved in PostgreSQL through NestJS.
- **Real authentication:** sign-up and login with secure password hashing and token-based auth.
- **Server-side AI endpoints:** move backlog generation, task breakdown, and summaries from the client to the NestJS API.
- **Members and permissions:** invite people to boards and assign roles such as owner, admin, or member.
- **Real-time collaboration:** broadcast board changes over WebSockets and show active participants.
- **My Tasks and calendar:** real views gathering a user's assigned tasks and deadlines.
- **Board management in the sidebar:** create and switch between boards from the navigation.

## Technologies

- **Frontend:** Next.js (App Router), React, TypeScript, and Tailwind CSS.
- **UI and motion:** framer-motion, lucide-react, `@dnd-kit` for drag-and-drop, and react-hot-toast for notifications.
- **Backend:** NestJS and TypeScript, with TypeORM and PostgreSQL configured for the persistence work.
- **Local environment:** Docker Compose.

## Repository structure

```text
backend/       NestJS API (base skeleton)
frontend/      Next.js web application
compose.yaml   Local development services (frontend, backend, PostgreSQL)
```

Inside `frontend/src`:

```text
app/           Routes: landing, login, register, dashboard, board/[boardId],
               my-tasks, calendar, team, settings
components/    Landing page, auth, workspace, board, AI modals, UI, effects
context/       Auth and boards providers
hooks/         Board state (useBoard) and workspace helpers
lib/           API client, socket client, utilities
utils/         Task and column types, seed data
```

## Run the development environment

### With Docker Compose

Prerequisites: Docker and the Docker Compose plugin.

From the project root:

```sh
docker compose up --build
```

Local addresses:

- Frontend: <http://localhost:3001>
- Backend: <http://localhost:3000>
- PostgreSQL: `localhost:5432`

Compose mounts the frontend and backend directories into their containers for development and keeps dependencies and PostgreSQL data in named volumes. To stop the services, press `Ctrl+C`. To remove the containers:

```sh
docker compose down
```

To also delete the locally persisted database data:

```sh
docker compose down -v
```

The PostgreSQL credentials defined in Compose are for local development only.

### Without Docker

Requirements: Node.js and npm.

```sh
cd frontend && npm install && npm run dev
cd backend && npm install && npm run start:dev
```

The frontend runs on <http://localhost:3000> by default; when using Compose or running both locally, check the port used by each service.

### Frontend scripts

| Command             | Description                     |
| ------------------- | ------------------------------- |
| `npm run dev`       | Start the development server    |
| `npm run build`     | Production build                |
| `npm run start`     | Serve the production build      |
| `npm run lint`      | Run ESLint                      |
| `npm run typecheck` | Run `tsc --noEmit`              |
| `npm run format`    | Format `src` with Prettier      |

## Environment variables

| Variable              | Where    | Default                  | Purpose               |
| --------------------- | -------- | ------------------------ | --------------------- |
| `NEXT_PUBLIC_API_URL` | Frontend | `http://localhost:3000`  | NestJS API base URL   |
| `PORT`                | Backend  | `3000`                   | API port              |
| `DB_HOST`             | Backend  | `postgres` (Compose)     | PostgreSQL host       |
| `DB_PORT`             | Backend  | `5432`                   | PostgreSQL port       |
| `DB_NAME`             | Backend  | `kanbanflow`             | Database name         |
| `DB_USER`             | Backend  | `kanbanflow`             | Database user         |
| `DB_PASSWORD`         | Backend  | `kanbanflow`             | Database password     |

## Current limitations

- Board changes are applied locally first and then sent to the API; if the request fails, the change stays in the current session only.
- The AI features are generated on the client with local logic and do not call a model yet.
- Dashboard, My Tasks, Calendar, Team, and Settings currently reuse the workspace shell rather than their own content.
- The backend does not persist data yet; its database connection will be implemented alongside the persistence features.
