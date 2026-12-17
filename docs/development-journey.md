# Development journey for the Bomb Pass API

Student: Aicris Gopela

## M1 · Accounts, passwords and tokens

- **Goal.** Give players, hosts, and administrators accounts that can sign in and use the routes allowed for their role.
- **Changes.** Add a nullable bcrypt hash column and local demo seeder. Add registration, login, account lookup, and administrator role management. Replace the Week 11 identity middleware with bearer-token authentication.
- **Problem and resolution.** The Week 11 identity header accepted a user ID supplied by the caller. The API now verifies a signed token, then reads the account and its current role from the database.
- **Design changes to record.** Add `users.password_hash` to the data dictionary. Add `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `GET /users`, and `PATCH /users/:id/role` to the endpoint table.
- **Local verification.** The Week 12 scorecard passed 35 checks on a disposable PostgreSQL database. The Postman collection ran 46 requests and passed all 86 assertions.
- **AI assistance.** Codex drafted the M1 implementation and ran the local verification.

Before submitting, add your section, group, actual work dates and hours, commit hashes, pull request link, and an explanation of a design decision in your own words.

## M2 · Question bank

- Added paged question sets, transactional question and choice changes, cover uploads, and JSON transfer.
- The database row lock on the set keeps session creation and content edits from racing.
- A question stores one correct index. The API rejects indexes outside the submitted choices.

## M3 · Gameplay

- Added timed questions, rejoining, server-side answers, bomb passing, penalties, progression, and saved final positions.
- The answer clock and bomb clock are independent. Only bomb expiry awards a penalty; three penalties eliminate a seat.
- Games and answer submissions take a session-row lock so a simultaneous duplicate cannot increment a score twice.
- The current-question alias supports the endpoint table. Answer submissions use `question_id` and `choice_id` as specified by the Week 13 module.
- EXP and voucher redemption remain separate from the gameplay score and were not implemented in this milestone stack.

## M4 · Automated tests and server preparation

- Added Jest unit tests and Supertest requests on a dedicated database, CORS and Helmet, and URL-based PostgreSQL configuration.
- Rehearsed the production start locally using a disposable database and environment-supplied administrator credentials.
- Codex drafted the implementation and verification with the official module and the comparison repository's M2–M4 pull requests as references.
- Before submission, complete each entry with your own dates, time, explanations, commit hashes, and pull request links.
