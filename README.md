# Bomb Pass API

Backend API for **Bomb Pass**, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Aicris Gopela (aicrisgopela33-dotcom), BSCS 3-2
- Group and game concept: Bomb Pass Team (Group 7)

This repository contains the CS 313 backend API for the Bomb Pass game concept developed by Bomb Pass Team (Group 7). See the Git history for commit attribution.
## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone [repository-url]
cd [folder-name]
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | your_game_slug | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |

## Endpoints (Hub Contract v1.2)

Base URL: `http://localhost:3001/api/v1`

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | /health | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /results | Finished games, every player, and the top 3. Needs the `X-Hub-Key` header. Optional `?since=` | 200 (401 without the key) |

## What "completed" means in my game

A player is completed when their seat's `player_status` is `FINISHED` after the session ends. Finalized seats are saved with `final_rank`; they are completed even if some of their answers were wrong or timed out. Seats marked `FORFEITED` or `ELIMINATED` are included in the game's reported players but have `completed = false`.

## Tables

1. `users` - `20261016092535-create-users.js`
2. `question_sets` - `20261016092741-create-question-sets.js`
3. `questions` - `20261016092842-create-questions.js`
4. `choices` - `20261016093033-create-choices.js`
5. `game_sessions` - `20261016094022-create-game-sessions.js`
6. `players` - `20261016094650-create-players.js`
7. `session_question_history` - `20261016094652-create-session-question-history.js`
8. `answers` - `20261016094655-create-answers.js`
9. `penalties` - `20261016094658-create-penalties.js`
10. `exp_transactions` - `20261016094700-create-exp-transactions.js`
11. `voucher_catalog` - `20261016094703-create-voucher-catalog.js`
12. `voucher_redemptions` - `20261016094705-create-voucher-redemptions.js`

The extra `20261016094707-add-session-player-foreign-keys.js` migration is not a table migration; it adds the circular `bomb_holder_player_id` and `winner_player_id` foreign keys after `players` exists.

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm run check | Runs the same automatic check that GitHub runs after every push |

## Game API Endpoints (Week 11)

Authenticate with `POST /api/v1/auth/login` and send the returned token as
`Authorization: Bearer <token>` on protected routes. Hub results use `X-Hub-Key`.
Set `JWT_SECRET` in your local `.env` before starting the API. Generate it with
`node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

### Demo accounts

On a disposable local database, run the migrations and seeders. The shared
fixture password is `GopelaLocalDemo2026`.

| Role | School ID |
| --- | --- |
| Host | `2099-0001` |
| Admin | `2099-0002` |
| Player | `2099-1001` |

Use the Postman collection in `postman/` on a freshly seeded disposable database.
Set `baseUrl` and `hubKey` for that database, and run the collection in order.
The first folder signs in and saves the tokens. The collection creates test rows.

Run `CHECK_WEEK=12 npm run check` against a disposable local database. The
course check resets its target database during the run.

| Method | Path | Who May Call It | Purpose |
|---|---|---|---|
| GET | `/question-sets` | `HOST`, `ADMIN` | List all question sets |
| POST | `/question-sets` | `HOST`, `ADMIN` | Create a new question set |
| GET | `/question-sets/:id` | `HOST`, `ADMIN` | Get a single question set |
| PATCH | `/question-sets/:id` | `HOST`, `ADMIN` | Update a question set (owner or admin) |
| DELETE | `/question-sets/:id` | `HOST`, `ADMIN` | Delete a question set (owner or admin) |
| GET | `/sessions` | Public / Any caller | List game sessions (supports filters) |
| GET | `/sessions/:id` | Public / Any caller | Get a single game session |
| POST | `/sessions` | `HOST`, `ADMIN` | Create a new game session with server-generated code |
| POST | `/sessions/:id/start` | `HOST`, `ADMIN` | Start a session (`LOBBY` -> `RUNNING`) |
| POST | `/sessions/:id/end` | `HOST`, `ADMIN` | End a session (`FINISHED`) and finalize player ranks |
| GET | `/sessions/:id/players` | Public / Any caller | List all player seats in a session |
| POST | `/sessions/:id/players/join` | `PLAYER`, `HOST`, `ADMIN` | Join a lobby session or rejoin an existing seat |
| PATCH | `/players/:playerId/status` | `PLAYER`, `HOST`, `ADMIN` | Update a player seat's status |
| POST | `/players/:playerId/leave` | `PLAYER`, `HOST`, `ADMIN` | Leave/forfeit a player seat |

## Week 13 question bank and gameplay

- Question sets support paging, search by title or subject, and allow-listed sorting.
  Use `?include=questions` to load questions and their choices with one set.
  Questions use zero-based `correct_index` and 2–4 choices. The bank supports JSON
  export, import, and copy. The file field for an optional PNG or JPEG cover is
  `cover`, with a 1 MB limit. A set freezes after a session references it.
- Start with at least three players. Each question has a shared server-calculated
  answer deadline. Correct answers score 10 points, and wrong or timed-out answers
  score zero. Only a current holder with a correct answer can pass the bomb.
  The separate bomb deadline records a penalty, and a third penalty eliminates
  the holder. Game reads and gameplay actions reconcile elapsed clocks.
- Use the join code for gameplay routes. The Week 11 numeric-ID start, end,
  and join routes are still available. Advance with `current_position`. To start a
  fresh shuffled cycle after the last question, send position 1 and the next
  `current_cycle_number`. The current-question response hides the answer key.
- Live leaderboard ranks share scores. A completed game's unique final ranks are
  stored. Active players at closure become FINISHED and qualify as completed for
  the Hub. An explicit host end has no winner. The duration cap and last-player
  endings select the highest-ranked active player at the point the game ends.

## How to run the tests

Run `npm ci` and configure the discrete database settings in a local `.env`.
Use a disposable PostgreSQL instance and an account allowed to create databases.
Jest prepares and rebuilds only `<DB_NAME>_test`; it rejects `DATABASE_URL`
and production mode. Set `CORS_ORIGINS` to one or more comma-separated origins.

- `npm test` runs the unit and HTTP tests.
- `npm run test:coverage` collects coverage and enforces 60% lines.
- `CHECK_WEEK=14 npm run check` runs the course scorecard. Use a disposable
  database because the scorecard resets the configured database during its run.
  In PowerShell use `$env:CHECK_WEEK = '14'` before running the command.

For a local production rehearsal, provide `DATABASE_URL`, `NODE_ENV=production`,
`JWT_SECRET`, `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and
`ADMIN_PASSWORD` in the process environment and run `npm run start:render`.
Set `DB_SSL=true` if the database uses a trusted TLS certificate. The command
runs migrations, creates the admin account if needed, and starts the server.
It does not run demo seeders.
