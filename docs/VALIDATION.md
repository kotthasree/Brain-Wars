# Validation record

Validated locally on 2026-12-17:

- Frontend: 48 Vitest tests passed, including game engines, scoring, battle links, cross-language fixtures, cloud action submission/retry, fresh server sessions, restored invitation routing and account/guest separation.
- TypeScript and Vite production build passed.
- Java: 12 JUnit tests passed with **zero skipped tests**, including PostgreSQL/Redis integration tests enabled with RUN_DATABASE_TESTS=true.
- Integration used isolated real PostgreSQL 17.5 and Redis 7.4.2 on temporary loopback ports, without changing or installing system services. Flyway migration, result ownership/idempotency/daily credit, battle membership and persisted comparison were exercised.
- All 54 frozen game/difficulty/seed fixtures match between Java and TypeScript; the Java engine replays their winning solutions and matches scoring.
- JWT tests check signature, issuer, expiration, token-use and client ID; MVC tests check unauthenticated rejection, JWT-subject scoping and exact-origin CORS.
- The packaged API JAR started successfully against the test databases. HTTP smoke checks returned liveness UP, 401 for an unauthenticated API call and 200 for an allowed CORS preflight.
- Terraform formatting and provider-schema validation passed. No AWS plan was applied.

Not claimed as live-tested:

- A real Cognito sign-up/login/logout and cross-device production smoke test (requires your user pool/app client and deployed origins).
- GitHub remote push, GitHub Actions execution, Vercel deployment or AWS provisioning.
- Docker image execution locally (Docker is not installed in this workspace). CI builds the Docker image; the Java executable JAR was built locally.

The deployment guide supplies account-specific setup and a post-deployment smoke-test checklist. Do not use the local integration-test database or passwords for deployment.
