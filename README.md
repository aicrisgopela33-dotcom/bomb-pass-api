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
npm ci
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

`swagger-ui-express` and `yaml` are installed for the later Week 15 documentation milestone. This branch does not mount Swagger UI or implement OpenAPI routes yet.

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

`HUB_API_KEY`, `JWT_SECRET`, and `CORS_ORIGINS` are required in every environment. Use either `DATABASE_URL` or all five discrete `DB_*` keys. `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` are required for `npm run start:render`, but ordinary development and tests do not create an administrator.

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
8. `answers` - `20261016094655-create-answers.js` (enforces `UNIQUE (player_id, occurrence_id)`; see the pending uniqueness clarification below)
9. `penalties` - `20261016094658-create-penalties.js`
10. `exp_transactions` - `20261016094700-create-exp-transactions.js`
11. `voucher_catalog` - `20261016094703-create-voucher-catalog.js`
12. `voucher_redemptions` - `20261016094705-create-voucher-redemptions.js`

The extra `20261016094707-add-session-player-foreign-keys.js` migration is not a table migration; it adds the circular `bomb_holder_player_id` and `winner_player_id` foreign keys after `players` exists.

### Pending instructor clarification: answer uniqueness

The Weeks 12–18 module's Learn note says: "One answer per player per
question: UNIQUE (player_id, question_id) -> 409." The existing `answers`
migration instead enforces `uq_answers_player_occurrence`, a
`UNIQUE (player_id, occurrence_id)` constraint. Those rules conflict when the
same question appears again in a later cycle of the same game: each cycle has a
new `session_question_history` occurrence for that seat, so the current
per-occurrence rule allows another answer, while a per-question rule would
reject it with `409 ANSWER_ALREADY_SUBMITTED`.

A draft migration that would have added `answers.question_id` and
`UNIQUE (player_id, question_id)` was removed before commit because it changed
replay behavior. No `question_id` column or per-question constraint is
present, and the existing per-occurrence rule and duplicate handling are
unchanged. This conflict is pending instructor clarification before any
per-question uniqueness change is made.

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
- One answer per player per question occurrence is enforced by
  `UNIQUE (player_id, occurrence_id)` on `answers`. A repeated submission for the
  same occurrence returns `409 ANSWER_ALREADY_SUBMITTED` without adding points.
  Timeouts are recorded once per player and occurrence. The same account can
  answer the same question again in a different game session with a new seat,
  and a question replayed in a later cycle of the same game has a new occurrence.
  Whether it should be blocked by the module's `UNIQUE (player_id, question_id)`
  wording is pending instructor clarification (see [Tables](#tables)).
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

### Verified results for the Week 14 compliance pass

On 2026-12-17, using a disposable local PostgreSQL 18.6 instance on Windows, branch `fix/week12-14-compliance` based on `e3831e6` produced these local results:

- `npm ci` completed from the current lockfile. `npm test` passed twice in a row: 7 test suites, 26 tests, 0 failed, 0 skipped (including the mocked `tests/unit/gameplay-answer.test.js`).
- Fresh-schema migrations/seeders and rollback/reapplication of the latest existing migration passed on disposable databases: 16 migrations, 21 answers, 21 distinct `(player_id, occurrence_id)` pairs, and no `answers.question_id` column. The existing per-occurrence uniqueness rule is unchanged.
- `npm run test:coverage`: 87.93% statements, 70.69% branches, 87.55% functions, 90.08% lines; above the 60% line threshold and above the prior 89.97% line baseline.
- `CHECK_WEEK=14 npm run check`: 44 passed, 0 failed. It ran the 26 Jest tests (90.08% lines) and the Postman collection (81 requests, 140 tests, 0 failed), and reported one non-blocking warning that 15 of 23 historical commits use a conventional type prefix.
- A direct Newman run of `postman/bomb-pass-api.postman_collection.json` against a freshly seeded disposable database also passed: 81 requests, 140 assertions, 0 failed.
- `npm audit`: 23 moderate, 0 high, 0 critical; `npm audit --omit=dev`: 7 moderate, 0 high, 0 critical.
- `render.yaml` matched the recovered kit template after the documented Bomb Pass name substitutions and validated against Render's public Blueprint JSON Schema (Draft 2020-12). The comparison and local production-start rehearsal are described under [Deploying to Render](#deploying-to-render).

These are local verification results, not a GitHub Actions or live Render run. The original `cs313-weeks12-18-kit.zip` archive was unavailable in this workspace; the Blueprint comparison uses the kit-installed template recovered from the local reference checkout's Git history (`6586223`), not a fresh official archive. Live Render deployment was not attempted.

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

The repository tracks `render.yaml`, a Render Blueprint for the Bomb Pass web
service and database. The original `cs313-weeks12-18-kit.zip` archive was not
available in this workspace, so the file was compared against the kit-installed
template recovered from the local reference checkout's Git history
(`6586223:render.yaml`). It also validated against Render's public Blueprint
JSON Schema (Draft 2020-12). No live Render deployment or dashboard verification
was performed.

Differences from that kit template:

- The service name is filled in as `bomb-pass-api` instead of the template's placeholder service name.
- The database name is filled in as `bomb-pass-db` instead of the template's
  placeholder database name in both `DATABASE_URL.fromDatabase.name` and
  `databases[].name`; `databaseName` is `bomb_pass` instead of the template's
  placeholder database slug.
- The first three header comments are adapted because the Bomb Pass names are
  already set and the `sync: false` values are entered when creating the
  Blueprint.

There are no other semantic differences: runtime, free plans, `region: singapore`
on the web service and database, build/start/health commands, all environment keys and their
order, generated `JWT_SECRET`, `JWT_EXPIRES_IN=1h`, the four `sync: false`
values, database `databaseName`, and `ipAllowList: []` match the template. The
file has no `DB_SSL` environment entry or database `user` field because the
template has neither; the app defaults `DB_SSL` to false. The file contains no
credentials, seeders, or placeholder secret values; enter the synced values in
the Render dashboard. The free PostgreSQL plan expires after 30 days according
to the module.

The same settings are described here for manual Render configuration:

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

### Local production rehearsal evidence

A disposable local PostgreSQL 18.6 cluster on `127.0.0.1` was used to run
`npm run start:render` with `NODE_ENV=production` and a fresh database. This was
a localhost rehearsal, not a Render deployment. On 2026-12-17:

- First start and restart both returned `200` from `/api/v1/health` with
  `"database": "up"` and no stack trace in the response.
- The configured administrator could log in (200, `ADMIN`, JWT token shape) and
  call `/api/v1/auth/me` and `/api/v1/users`; responses did not expose a
  password or hash.
- The seeded demo login (`2099-0001`) returned 401. The `users` table contained
  only the configured administrator; all 11 non-user application tables had zero
  rows and no demo users existed.
- A listed CORS origin received the matching `access-control-allow-origin`
  header, an unlisted origin did not, and Helmet headers were present.
- 16 migrations were recorded. The first start logged administrator creation;
  the restart logged that the administrator already existed and that migrations
  were a no-op. The user count/ID/password hash and all table counts were
  unchanged, configured secret values did not appear in logs, and the server
  stopped with no remaining listener.
- The disposable database and local PostgreSQL cluster were removed after
  verification. Render dashboard deployment and production data were not
  touched.
