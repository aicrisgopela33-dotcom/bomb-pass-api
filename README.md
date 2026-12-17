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
git clone https://github.com/aicrisgopela33-dotcom/bomb-pass-api.git
cd bomb-pass-api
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
| NODE_ENV | development | Which config block to use (`development`, `test`, or `production`) |
| PORT | 3001 | Port the API listens on (Render supplies the deployed port) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | your_game_slug | Database name: your game slug, with underscores. Tests use `<DB_NAME>_test`. |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| DATABASE_URL | (unset locally) | Optional PostgreSQL connection URL. When set, the discrete `DB_*` keys are not required. Rejected by Jest. |
| DB_SSL | false | Set `true` only when PostgreSQL requires TLS and the runtime trusts its certificate. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |
| JWT_SECRET | replace_with_your_random_secret | Secret for signing bearer tokens. Use a long random value; never commit it. |
| JWT_EXPIRES_IN | 1h | Login token lifetime. |
| CORS_ORIGINS | http://localhost:5173 | Comma-separated browser origins allowed by CORS; other origins receive no CORS allow header. |
| ADMIN_SCHOOL_ID | (blank) | Administrator school ID for `start:render`/`scripts/create-admin.js`; format `0000-0000`. |
| ADMIN_PASSWORD | (blank) | Administrator password for `start:render`/`scripts/create-admin.js`; at least 12 characters and at most 72 bytes. |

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
| npm run check | Runs the local course scorecard from `scripts/ci-check.js` (see [Local versus GitHub checks](#local-versus-github-checks)) |
| npm test | Runs Jest unit and HTTP tests against a disposable `<DB_NAME>_test` database |
| npm run test:coverage | Runs Jest with the 60% line coverage threshold |
| npm run start:render | Runs migrations, creates the configured administrator if needed, then starts the API |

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

Run `CHECK_WEEK=14 npm run check` against a disposable local database
(PowerShell: `$env:CHECK_WEEK = '14'; npm run check`). The course check resets
its target database during the run. See
[Local versus GitHub checks](#local-versus-github-checks).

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

## M1–M3 endpoint references

### M1 accounts and roles (Week 12)

| Method | Path | Who May Call It | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a `PLAYER` account |
| POST | `/auth/login` | Public | Sign in and receive a bearer token |
| GET | `/auth/me` | Any signed-in user | Return the current account |
| GET | `/users` | `ADMIN` | List accounts |
| PATCH | `/users/:id/role` | `ADMIN` | Change another account's role (self-change is rejected) |

### M2 question bank (Week 13, `HOST` and `ADMIN` only)

| Method | Path | Purpose |
|---|---|---|
| GET | `/question-sets` | List sets with paging, search (`q`), and allow-listed sorting |
| POST | `/question-sets` | Create a set |
| GET | `/question-sets/:id` | Get one set; add `?include=questions` to include questions and choices |
| PATCH | `/question-sets/:id` | Update a set (owner or admin) |
| DELETE | `/question-sets/:id` | Delete a set (owner or admin) |
| GET | `/question-sets/:id/questions` | List a set's questions |
| POST | `/question-sets/:id/questions` | Add a question with 2–4 choices |
| PATCH | `/question-sets/:id/questions/:questionId` | Update a question and its choices |
| DELETE | `/question-sets/:id/questions/:questionId` | Delete a question |
| PUT | `/question-sets/:id/cover` | Upload a PNG or JPEG `cover` file (1 MB limit) |
| GET | `/question-sets/:id/export` | Export a set as JSON |
| POST | `/question-sets/import` | Import a set from JSON |
| POST | `/question-sets/:id/copy` | Copy a set |

### M3 gameplay and results (Week 13)

| Method | Path | Who May Call It | Purpose |
|---|---|---|---|
| PATCH | `/sessions/:id` | `HOST`, `ADMIN` | Change status or advance `current_position`/`current_cycle_number` |
| GET | `/sessions/:id/question` or `/sessions/:id/questions/current` | Public / any caller | Get the current question without its answer key |
| POST | `/sessions/:id/answers` | Any signed-in user | Submit `question_id` and `choice_id` |
| POST | `/sessions/:id/bomb-passes` | Any signed-in user | Pass the bomb to `target_player_id` |
| GET | `/sessions/:id/leaderboard` | Public / any caller | Live leaderboard (optional `limit`) |
| GET | `/sessions/:id/results` | `HOST`, `ADMIN` | Session results |
| POST | `/sessions/:id/rejoin` | Any signed-in user | Rejoin an existing seat |

## How to run the tests

Use a disposable local PostgreSQL instance and an account allowed to create
databases. Configure the discrete `DB_*` settings in `.env` (based on
`.env.example`) or the process environment. Never point tests at production or
shared data.

Jest rejects `NODE_ENV=production` before doing any database work and rejects
`DATABASE_URL`. It validates `DB_NAME` and operates only on `<DB_NAME>_test`:

- If `<DB_NAME>_test` is missing, setup creates it and ignores only PostgreSQL
  duplicate-database errors (code `42P04`) for that exact test database name.
- Every run resets that test database's schema, runs migrations, and loads
  seeders. The target database name is logged without credentials.
- Consecutive runs work without manual cleanup; no database-drop teardown is
  performed.

Commands:

- `npm test` runs the unit and HTTP tests.
- `npm run test:coverage` collects coverage and enforces 60% lines.
- Run the local course scorecard with `CHECK_WEEK=14` against a disposable
  database because the scorecard resets the configured database during its run.
  In PowerShell use `$env:CHECK_WEEK = '14'; npm run check`.

## Local versus GitHub checks

The course check files are provided by the course and must not be edited.
`.github/workflows/check.yml` is the official Week 12 workflow, and
`scripts/ci-check.js` states that editing it or anything in `.github/` is an
academic-integrity matter.

- **Local:** `npm run check` runs the `scripts/ci-check.js` in this checkout.
  With `CHECK_WEEK=14`, it includes the Week 14 criteria, including the Jest
  suite and 60% line coverage check. The scorecard resets its target database,
  starts a temporary API on port 3099, checks the Hub Contract endpoints and
  Postman collection, and reads Git history. Run it only with a disposable
  database and the required environment variables in the process environment.
- **GitHub Actions:** after a push, the official workflow downloads
  `scripts/ci-check.js` from the class template
  (`SorSuAi/cs313-game-api-template`) and runs that downloaded copy against a
  PostgreSQL service. At the time of writing, the template's copy runs criteria
  A–G (26 checks) and does not run Jest or the Week 14 K/L checks. Local
  `CHECK_WEEK=14` is therefore the check that exercises Jest and coverage.

## Deploying to Render

No Render blueprint is tracked in this repository; configure the web service
in Render with these settings:

- **Build command:** `npm ci`
- **Start command:** `npm run start:render`
- **Health check path:** `/api/v1/health` (returns `200` with
  `database: "up"`, or `503` when the database is down)
- **Runtime:** Node.js 22 or newer; Render supplies `PORT`.

Set these environment variables in the Render dashboard; never commit real
values:

- `NODE_ENV=production`
- `DATABASE_URL` (or the discrete `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`,
  and `DB_PASSWORD` values). `DATABASE_URL` is not used by Jest.
- `DB_SSL=true` only when PostgreSQL requires TLS. The app sets
  `rejectUnauthorized: true`, so the PostgreSQL certificate chain must be
  trusted by the runtime's Node.js CA store; an untrusted certificate makes
  migration and startup fail.
- `JWT_SECRET` (long random value) and optional `JWT_EXPIRES_IN`
- `HUB_API_KEY` (the real Library Game Hub key)
- `CORS_ORIGINS` (comma-separated allowed browser origins)
- `ADMIN_SCHOOL_ID` (`0000-0000` format) and `ADMIN_PASSWORD` (12–72 bytes)
  for the first production start

Startup and deployment behavior:

- `npm run start:render` runs pending migrations with `sequelize-cli`, runs
  `scripts/create-admin.js` to create the configured administrator if needed,
  and then starts the API. It does not run demo seeders.
- Administrator creation is idempotent by school ID: if an account with
  `ADMIN_SCHOOL_ID` already exists, it is left unchanged. Changing
  `ADMIN_PASSWORD` later does not rotate that account's stored password hash;
  plan a deliberate password update for rotation.
- Never run `npm run db:seed` or `npm run db:reset` against production. The
  seeders create local demo accounts with a publicly documented password, and
  `db:reset` destroys data.
- Uploaded question-set covers are stored on the local filesystem under
  `uploads/covers/` and served from `/uploads/...`. Render's default filesystem
  is ephemeral, so covers can disappear on redeploy or restart. Use persistent
  disk or object storage if uploaded covers must survive.

For a local production rehearsal, provide `DATABASE_URL`, `NODE_ENV=production`,
`JWT_SECRET`, `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and
`ADMIN_PASSWORD` in the process environment and run `npm run start:render`
against a disposable database, with `DB_SSL=true` only if that database uses a
trusted TLS certificate.
