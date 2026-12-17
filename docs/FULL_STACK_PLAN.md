# Full-stack implementation plan

## Boundaries
Keep all three React game engines and guest/local play. Add Cognito authorization-code + PKCE login (public app client, no browser secret). A Spring Boot resource server validates the issuer, signature, expiration, token_use=access and client_id. Authenticated requests are scoped to JWT subject, never a client-supplied user ID.

PostgreSQL is the source of truth for player names, issued sessions, verified results, daily credits, battles and participants. Redis caches the leaderboard and limits session creation. Results submit action logs; Java independently regenerates the puzzle and replays the log. Server elapsed time and move/hint counters determine score; browser point totals are never accepted. This verifies legal solutions, not human play or freedom from automation.

## APIs
- GET/PATCH /api/me: profile and display name
- GET /api/results: signed-in result history, used by existing profile/scoring views
- POST /api/sessions: issue daily/practice session or join a battle session
- POST /api/sessions/{id}/finish: replay bounded move/guess/undo/hint actions and record the first completion idempotently
- GET /api/leaderboard: Redis cached daily-point standings
- POST/GET /api/battles; GET /api/battles/{id}: persistent same-seed two-player battles

Signed-in cloud history stays separate from unverifiable guest history. Battle results stay outside personal score/profile. Cloud battle links carry only a battle ID and update by refreshing the API. Legacy guest battles remain available when signed out.

## Repository and deployment
Frontend remains at root for Vercel. backend/ contains Java 17, Maven, SQL Flyway migrations, Dockerfile and tests. infra/ contains Terraform for Cognito, ECR, ECS Fargate behind HTTPS ALB, private RDS PostgreSQL and Redis, secrets, logs and GitHub OIDC deployment. Existing VPC public/private subnets, NAT egress, ACM certificate and frontend origin are deployment inputs. Docker Compose provides local PostgreSQL, Redis and backend. GitHub Actions tests both stacks and deploys a built image to an explicitly selected AWS environment; Vercel uses the GitHub repository integration.

## Validation
Retain frontend tests. Add Java/TypeScript puzzle parity fixtures, replay/scoring/security tests and PostgreSQL/Redis integration tests in CI. Check Terraform syntax where tooling is available. Local Cognito and AWS deployment require real account configuration; never claim live authentication or deployment before those exist.
