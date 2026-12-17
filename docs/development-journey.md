# Development journey: Bomb Pass API

Student: Aicris Gopela · Section: 3-2 · Group: Bomb Pass Team (Group 7)

This document follows the page 10 template from the CS 313 Weeks 12–18 Self-Paced Module, with one entry per milestone and the newest at the bottom. Statements labelled "verified from repository" come from the Git history or files in this repository. Bracketed fields marked `[Student-authored ...]` are intentionally left for the student to complete with their own dates, hours, reflections, contributions, explanations, and AI-use disclosures. No dates, hours, personal reflections, or AI use are inferred here.

## M1 · Accounts, passwords and tokens

- Dates worked: [Student-authored - enter the actual dates you worked on M1]
- Time spent: [Student-authored - enter the actual hours]
- Goal: Give players, hosts, and administrators accounts, login tokens, and role-based access.
- What I built (verified from repository): Added the password-hash migration and local demo-password seeder, auth/user services, controllers, routes, and validators, the bearer-token `current-user` and `require-user` middleware, and the Postman "Log in" and "Accounts" folders. The API exposes `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `GET /users`, and `PATCH /users/:id/role`.
- Evidence: Pull request [#3](https://github.com/aicrisgopela33-dotcom/bomb-pass-api/pull/3); merge `5dd47ff`; implementation `24a3099`; setup commit `694a37d`.
- Problem I hit: [Student-authored - describe the actual error or wrong behaviour you encountered in M1]
- How I solved it: [Student-authored - describe what you tried, what worked, and where you found the answer]
- Decision I made and why: [Student-authored - explain a design decision and its trade-off in your own words]
- Changes to my design set (verified from repository): Added `users.password_hash` to the `users` table; added the five auth/user endpoints above; replaced the Week 11 `X-Demo-User` identity with a signed bearer token and database-backed roles.
- What I would explain to a classmate: [Student-authored - explain an idea from the Learn box, such as authentication versus authorization, bcrypt hashes, JWT signatures, or RBAC guards, in your own words]
- Contribution description: [Student-authored - describe your own contribution to M1]
- AI tools / disclosure: [Student-authored - state whether and how you used any AI tools for M1]

## M2 · The question bank

- Dates worked: [Student-authored - enter the actual dates you worked on M2]
- Time spent: [Student-authored - enter the actual hours]
- Goal: Build a question bank with paging, search, allow-listed sorting, nested questions and choices, cover uploads, JSON transfer, and freezing once a set is used by a game.
- What I built (verified from repository): Added question-set, question, choice, and transfer services; updated controllers, repositories, validators, routes, and models; added the cover-upload middleware and the `add-cover-to-question-sets` migration; and added the Postman "Question bank" folder. The routes cover question-set CRUD, nested question CRUD, cover upload, export, import, and copy.
- Evidence: Pull request [#4](https://github.com/aicrisgopela33-dotcom/bomb-pass-api/pull/4); merge `baadd0e`; implementation `883d222`.
- Problem I hit: [Student-authored - describe the actual error or wrong behaviour you encountered in M2]
- How I solved it: [Student-authored - describe what you tried, what worked, and where you found the answer]
- Decision I made and why: [Student-authored - explain a design decision and its trade-off in your own words]
- Changes to my design set (verified from repository): Added a nullable cover storage field and upload endpoint; documented paging/search/sort parameters; added nested question endpoints under question sets; added JSON export/import/copy; and froze a question set once a session references it.
- What I would explain to a classmate: [Student-authored - explain an idea from the Learn box, such as offset pagination, allow-listed sorting, eager loading, transactions, or safe uploads, in your own words]
- Contribution description: [Student-authored - describe your own contribution to M2]
- AI tools / disclosure: [Student-authored - state whether and how you used any AI tools for M2]

## M3 · Gameplay

- Dates worked: [Student-authored - enter the actual dates you worked on M3]
- Time spent: [Student-authored - enter the actual hours]
- Goal: Implement timed questions, server-side answers, scoring, bomb passing, penalties, progression, leaderboard, and saved results.
- What I built (verified from repository): Added the gameplay service, controllers, routes, and validators; added the `Occurrence`, `Answer`, and `Penalty` models in `src/models/game-events.js`; added the `add-question-clock-to-sessions` migration; and added the Postman "Play a whole game" folder. The API exposes the current-question aliases, answer submission, bomb passing, leaderboard, results, and session progression.
- Evidence: Pull request [#5](https://github.com/aicrisgopela33-dotcom/bomb-pass-api/pull/5); merge `fe32e19`; implementation `0faa4ab`.
- Problem I hit: [Student-authored - describe the actual error or wrong behaviour you encountered in M3]
- How I solved it: [Student-authored - describe what you tried, what worked, and where you found the answer]
- Decision I made and why: [Student-authored - explain a design decision and its trade-off in your own words]
- Changes to my design set (verified from repository): Added question-clock state, the session question history, answers, and penalties; documented answer scoring, the bomb deadline, penalties, progression, and finished-game results. The existing `answers` migration enforces `uq_answers_player_occurrence` on `(player_id, occurrence_id)`. The Week 14 compliance work did not add `answers.question_id` or a per-question uniqueness constraint because of the unresolved conflict described under M4.
- What I would explain to a classmate: [Student-authored - explain an idea from the Learn box, such as server-authoritative timing and scoring, transactions, shared ranks, or the difference between the answer clock and bomb clock, in your own words]
- Contribution description: [Student-authored - describe your own contribution to M3]
- AI tools / disclosure: [Student-authored - state whether and how you used any AI tools for M3]

## M4 · Automated tests and server preparation

- Dates worked: [Student-authored - enter the actual dates you worked on M4 and the compliance follow-up]
- Time spent: [Student-authored - enter the actual hours]
- Goal: Prepare the server for production start and add automated Jest unit and HTTP tests with at least 60% line coverage.
- What I built (verified from repository):
  - Server preparation (PR #6): CORS allow-listing and Helmet in `src/app.js`, environment validation with `DATABASE_URL`/`DB_SSL`, `npm run start:render` with migrations and `scripts/create-admin.js`, no seeders on production start, and updated `.env.example`/README guidance.
  - Automated tests (PR #7): Jest and Supertest tests under `tests/unit` and `tests/api`, isolated `<DB_NAME>_test` setup in `tests/setup`, and the 60% global line coverage threshold.
  - Submission stabilization (PR #8, the base of this branch): hardened dedicated test-database setup and wipe behavior in `tests/setup/global-setup.js` and `scripts/db-wipe.js`, with README/journey updates.
  - Current Week 14 compliance follow-up (uncommitted on `fix/week12-14-compliance`, based on `e3831e6`; no commit or PR yet): made `CORS_ORIGINS` required in `src/config/env.js`; installed `swagger-ui-express@5.0.1` and `yaml@2.9.1` without adding M5 routes or OpenAPI implementation; added `render.yaml` matching the recovered kit template except for the Bomb Pass names and adapted header comments; added the mocked `tests/unit/gameplay-answer.test.js` for inactive and unseated callers; and updated `README.md` and this journey. A draft per-question answer-uniqueness migration and its related changes were removed before commit to preserve the existing per-occurrence rule.
- Evidence: Pull request [#6](https://github.com/aicrisgopela33-dotcom/bomb-pass-api/pull/6), merge `a868d10`, implementation `4681941`; pull request [#7](https://github.com/aicrisgopela33-dotcom/bomb-pass-api/pull/7), merge `3fdb55b`, implementation `b059484`; pull request [#8](https://github.com/aicrisgopela33-dotcom/bomb-pass-api/pull/8), merge `e3831e6`, implementation `545d0c1`. The current compliance follow-up has no commit or pull request yet; it is based on `e3831e699f20c1b03c7786e18b30186f03bad233` and awaits review.
- Verified results (2026-12-17, disposable local PostgreSQL 18.6; not a GitHub Actions or live Render run): `npm ci` completed; `npm test` passed twice with 7 suites/26 tests, 0 failed, 0 skipped; `npm run test:coverage` reported 87.93% statements, 70.69% branches, 87.55% functions, and 90.08% lines (previous verified baseline: 6 suites/24 tests and 89.97% lines); `CHECK_WEEK=14 npm run check` passed 44/44 with the 26 Jest tests and Postman 81 requests/140 tests/0 failed, plus a non-blocking warning that 15 of 23 historical commit messages lacked a conventional type prefix; direct Newman also passed 81 requests/140 assertions/0 failed; `render.yaml` matched the recovered kit template after the documented name/comment differences and validated against Render's public Blueprint JSON Schema; `npm audit` reported 23 moderate/0 high/0 critical and `npm audit --omit=dev` reported 7 moderate/0 high/0 critical.
- Verified migration and rehearsal evidence (same local disposable setup): fresh-schema migrations and seeders passed (16 migrations, 21 answers, 21 distinct `(player_id, occurrence_id)` pairs, no `answers.question_id` column); existing-schema rollback/reapplication of the latest migration passed and restored 16 migrations with 21 answers; a localhost `NODE_ENV=production` `npm run start:render` rehearsal on a fresh database returned health 200 with database `up`, created only the configured admin, rejected the seeded demo login with 401, respected CORS/Helmet, recorded 16 migrations, kept the admin ID/hash and table counts unchanged across a restart with migrations as a no-op, and leaked no configured secret values in logs. The server stopped with no remaining listener, and the disposable databases and PostgreSQL cluster were removed after verification.
- Problem I hit: [Student-authored - describe the actual error or wrong behaviour you encountered in M4 or the compliance pass]
- How I solved it: [Student-authored - describe what you tried, what worked, and where you found the answer]
- Decision I made and why: [Student-authored - explain a design decision and its trade-off in your own words, such as keeping per-occurrence uniqueness while awaiting instructor clarification, requiring `CORS_ORIGINS`, or using the kit Blueprint template with Bomb Pass names]
- Changes to my design set (verified from repository): Kept the existing `uq_answers_player_occurrence` constraint on `(player_id, occurrence_id)` and added no `answers.question_id` column or per-question constraint pending instructor clarification; added `render.yaml` for `bomb-pass-api` and `bomb-pass-db` following the recovered kit template with Bomb Pass names; made `CORS_ORIGINS` required configuration; added the two Week 15 dependencies only, with no M5–M7 implementation; added the mocked unseated-player unit test.
- What I would explain to a classmate: [Student-authored - explain an idea from the Learn box, such as the test pyramid, mocked unit tests, HTTP tests on a dedicated test database, coverage, CORS, or the production start path, in your own words]
- Contribution description: [Student-authored - describe your own contribution to M4 and the compliance follow-up]
- AI tools / disclosure: [Student-authored - state whether and how you used any AI tools for M4 or the compliance follow-up, and what you verified yourself]

### Pending instructor clarification: answer uniqueness

The Weeks 12–18 module's Learn note says: "One answer per player per question: UNIQUE (player_id, question_id) -> 409." The existing `answers` migration (`20261016094655-create-answers.js`) instead enforces `uq_answers_player_occurrence`, a `UNIQUE (player_id, occurrence_id)` constraint.

These rules conflict when the same question is replayed in a later cycle of the same game: each cycle creates a new `session_question_history` occurrence for that seat, so the existing per-occurrence rule allows another answer, while a per-question rule would reject it with `409 ANSWER_ALREADY_SUBMITTED`. The draft migration adding `answers.question_id` and `UNIQUE (player_id, question_id)` was removed before commit because it changed replay behavior. No per-question uniqueness change is claimed or applied; the conflict is pending instructor clarification.
