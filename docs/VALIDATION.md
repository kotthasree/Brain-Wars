# Validation record

Validated locally on 2026-12-17:

- Frontend: 122 Vitest tests passed, including game engines, scoring, battle links, cross-language fixtures, cloud action submission/retry, fresh server sessions, restored invitation routing and account/guest separation.
- TypeScript and Vite production build passed.
- Java: 19 JUnit tests passed with **zero skipped tests**, including PostgreSQL/Redis integration tests enabled with RUN_DATABASE_TESTS=true.
- Integration used isolated real PostgreSQL 17.5 and Redis 7.4.2 on temporary loopback ports, without changing or installing system services. Flyway migration, result ownership/idempotency/daily credit, battle membership and persisted comparison were exercised.
- All 54 legacy and 78 protocol-2 game/difficulty/seed/fallback fixtures match between Java and TypeScript; the Java engine replays their winning solutions and matches scoring.
- JWT tests check signature, issuer, expiration, token-use and client ID; MVC tests check unauthenticated rejection, JWT-subject scoping and exact-origin CORS.
- The packaged API JAR started successfully against the test databases. HTTP smoke checks returned liveness UP, 401 for an unauthenticated API call and 200 for an allowed CORS preflight.
- Terraform formatting and provider-schema validation passed. No AWS plan was applied.

Not claimed as live-tested:

- A real Cognito sign-up/login/logout and cross-device production smoke test (requires your user pool/app client and deployed origins).
- AWS provisioning (the deployed frontend currently runs in guest mode without AWS).
- Docker image execution locally (Docker is not installed in this workspace). CI builds the Docker image; the Java executable JAR was built locally.

The deployment guide supplies account-specific setup and a post-deployment smoke-test checklist. Do not use the local integration-test database or passwords for deployment.


Quality release: protocol-2 Chain minimums are 4/9/16 moves and Gravity minimums 4/7/10 tilts. New UI regressions check distinct practice boards, same-board retries, rapid-input consistency, duplicate-guess rejection and keyboard focus. SQL migration/retry tests preserve original protocol-1 battles and enforce lease ownership/expiry. Test discovery excludes ignored publishing checkouts.

Progressive release: 86 frontend tests and 18 Java tests pass (zero Java skips with real PostgreSQL/Redis). The added 36 ladder and 36 score fixtures verify protocol 3 across languages. Regression coverage includes per-round budgets, loss/retry, undo boundaries, non-answer hints, persistent practice-repeat filtering, and move/time/hint penalties in all three games. Browser QA completed a four-round Rule Hunter run with a recorded efficiency score and no console errors.

Live score/QR release: 101 frontend tests and 19 Java tests pass. Added coverage includes time/move/hint score updates, completed daily replay retention without duplicate credit, guest QR auto-start, completed-attempt protection, same-browser comparison updates, account QR auto-start after sign-in, automatic opponent-result refresh, retry/stale-request cleanup, oversized QR fallback and cached leaderboard invalidation after a committed result. Browser QA opened a QR invitation directly into Chain Reaction and observed an immediate hint-related score change with no console errors. Real Cognito and cross-device production sync remain unconfigured because the deployed site has no cloud backend.

Analytics separation release: 122 frontend tests pass, including inclusive date boundaries, empty-day chart buckets, combined filters, solve-only time averages, first-win credits versus replay scores, missing solver data, tied strengths, hint/efficiency/loss-based practice suggestions, page separation and practice launch parameters. Browser QA used existing saved results and checked both pages at 390px width with no document overflow or console errors. No sample data was inserted or saved results rewritten. Backend sources are unchanged in this release.

Security hardening: 124 frontend tests pass after the patched test-tool upgrade; the production build succeeds. pnpm audit reports zero known vulnerabilities. The full committed history scan reports no leaked secrets. CI now checks dependencies and Git history, and the security policy documents guest-score limitations and account-level follow-up actions.
