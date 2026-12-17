# Development journey for the Bomb Pass API

Student: Aicris Gopela

## M1 · Accounts, passwords and tokens

- **Goal.** Give players, hosts, and administrators accounts that can sign in and use the routes allowed for their role.
- **Changes.** Add a nullable bcrypt hash column and local demo seeder. Add registration, login, account lookup, and administrator role management. Replace the Week 11 identity middleware with bearer-token authentication.
- **Problem and resolution.** The Week 11 identity header accepted a user ID supplied by the caller. The API now verifies a signed token, then reads the account and its current role from the database.
- **Design changes to record.** Add `users.password_hash` to the data dictionary. Add `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `GET /users`, and `PATCH /users/:id/role` to the endpoint table.
- **Traceability.** Pull request [#3](https://github.com/aicrisgopela33-dotcom/bomb-pass-api/pull/3); merge `5dd47ff`; implementation `24a3099`.
- **AI assistance.** Codex drafted the M1 implementation and ran the local verification.

**Student to complete:** add your section, group, actual work dates and hours, commit hashes, PR link (linked above), personal reflection or contribution description, and an explanation of a design decision in your own words.

## M2 · Question bank

- Added paged question sets, transactional question and choice changes, cover uploads, and JSON transfer.
- The database row lock on the set keeps session creation and content edits from racing.
- A question stores one correct index. The API rejects indexes outside the submitted choices.
- **Traceability.** Pull request [#4](https://github.com/aicrisgopela33-dotcom/bomb-pass-api/pull/4); merge `baadd0e`; implementation `883d222`.

**Student to complete:** add your actual work dates and hours, personal reflection or contribution description, and any AI-assistance explanation required by the course.

## M3 · Gameplay

- Added timed questions, rejoining, server-side answers, bomb passing, penalties, progression, and saved final positions.
- The answer clock and bomb clock are independent. Only bomb expiry awards a penalty; three penalties eliminate a seat.
- Games and answer submissions take a session-row lock so a simultaneous duplicate cannot increment a score twice.
- The current-question alias supports the endpoint table. Answer submissions use `question_id` and `choice_id` as specified by the Week 13 module.
- EXP and voucher redemption remain separate from the gameplay score and were not implemented in this milestone stack.
- **Traceability.** Pull request [#5](https://github.com/aicrisgopela33-dotcom/bomb-pass-api/pull/5); merge `fe32e19`; implementation `0faa4ab`.

**Student to complete:** add your actual work dates and hours, personal reflection or contribution description, and any AI-assistance explanation required by the course.

## M4 · Server preparation and automated tests

### Server preparation

- Prepared the server for deployment with CORS origin allow-listing, Helmet headers, URL/SSL-aware PostgreSQL configuration, environment validation, and the `npm run start:render` path.
- The production start path runs migrations, provisions the configured administrator through `scripts/create-admin.js`, and starts the API without running demo seeders.
- **Traceability.** Pull request [#6](https://github.com/aicrisgopela33-dotcom/bomb-pass-api/pull/6); merge `a868d10`; implementation `4681941`.
- **AI assistance.** Codex drafted the server preparation and verification with the official module and the comparison repository's M2–M4 pull requests as references.

**Student to complete:** add your actual work dates and hours, personal reflection or contribution description, and verify or expand the AI-assistance explanation.

### Automated tests

- Added Jest unit tests and Supertest HTTP tests against a dedicated `<DB_NAME>_test` database.
- Test setup rejects production and `DATABASE_URL`, creates the dedicated test database if needed, resets only that test database's schema, runs migrations and seeders, and supports consecutive runs without manual cleanup.
- Configured a 60% global line coverage threshold for `npm run test:coverage`.
- **Traceability.** Pull request [#7](https://github.com/aicrisgopela33-dotcom/bomb-pass-api/pull/7); merge `3fdb55b`; implementation `b059484`.

**Student to complete:** add your actual work dates and hours, personal reflection or contribution description, and any AI-assistance explanation required by the course.

## Verified stabilization results

Verified on branch `fix/submission-readiness` based on tested commit `3fdb55b84d637aa4884d1e0343e22d5a7db47eaa` (with the submission-stabilization patch applied), using a disposable local PostgreSQL instance:

- `npm test`: 6 test suites passed, 24 tests passed, 0 failed, 0 skipped. The immediate second `npm test` run also passed without manual cleanup.
- `npm run test:coverage`: statements 87.82%, branches 70.09%, functions 87.55%, lines 89.97%; meets the 60% lines threshold.
- `CHECK_WEEK=14 npm run check`: 44 passed, 0 failed. This included the Jest checks (24 tests in 6 files, 89.97% lines) and the Postman collection (81 requests, 140 tests, 0 failed). One non-blocking warning noted that not every commit message started with a conventional type.

## Student-authored details to complete before submission

- Actual work dates and hours for each milestone.
- Personal reflections, contribution descriptions, and explanations in your own words.
- Any AI-assistance explanation or disclosure required by the course.
- Any local production rehearsal details you want to record; none were inferred or claimed here because they are not evidenced in the repository history.
