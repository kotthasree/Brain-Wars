# Brain Wars
**Think. Solve. Conquer.**

[Play the live guest version](https://brain-wars-one.vercel.app/) · [GitHub repository](https://github.com/kotthasree/Brain-Wars)

Three playable puzzles—Chain Reaction, Gravity Shift and Rule Hunter—with daily/practice challenges, hints, undo, responsive dark UI, Brain Score, Brain Profile and Brain Battles.

## Stack
- React 19, TypeScript, Vite, Tailwind CSS
- AWS Cognito sign-up/sign-in through authorization code + PKCE
- Java 17 / Spring Boot 3.5 API with JWT resource-server authentication
- PostgreSQL + Flyway for players, sessions, verified results and battles
- Redis for leaderboard caching and session-start request limits
- Vercel frontend; AWS ECS Fargate, RDS, ElastiCache, ECR and Cognito infrastructure in Terraform
- GitHub Actions CI and OIDC-based API deployment

Guest mode runs without cloud credentials. Signed-in games submit action logs to the API for replay and server scoring. Account history syncs across devices; online battles use shared IDs and persistent comparison results. Guest history and offline link battles are preserved separately and never uploaded as ranked scores.

## Frontend quick start
```sh
pnpm install --frozen-lockfile
pnpm dev
```

Requires Node 24 and pnpm 11.25. The current Codex desktop shell may select ChatGPT.app's embedded Node; if native build tools fail macOS library validation, use a normal Node installation or the bundled development runtime:

```sh
export PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
```

## Deploy without an AWS account

Follow [docs/DEPLOY_WITHOUT_AWS.md](docs/DEPLOY_WITHOUT_AWS.md) to publish the playable guest version through GitHub, Vercel or ChatGPT Sites. Leave cloud environment variables empty; no AWS account is required for static hosting.

## Full stack and deployment
Follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for local Docker services, Cognito settings, environment variables, GitHub setup, Vercel deployment and AWS provisioning. Configuration examples are in `.env.example`, `backend/.env.example` and `infra/terraform.tfvars.example`. Do not commit real environment files, credentials or Terraform state.

```sh
cp backend/.env.example backend/.env
# Replace local passwords and Cognito values, then:
docker compose --env-file backend/.env up --build
```

The source is published on GitHub and the guest frontend is deployed on Vercel. AWS resources have not been provisioned. Real AWS/Cognito configuration is required to activate cloud mode. Terraform uses existing VPC/subnets, private-subnet egress, an ACM certificate and a GitHub OIDC provider; see the deployment guide for bootstrap ordering.

## Validation
```sh
pnpm test
pnpm build
mvn -B -ntp -f backend/pom.xml verify
# With isolated PostgreSQL/Redis and backend environment values exported:
RUN_DATABASE_TESTS=true mvn -B -ntp -f backend/pom.xml verify
terraform -chdir=infra init -backend=false
terraform -chdir=infra validate
```

Java and TypeScript share 54 frozen legacy fixtures plus 78 protocol-2 quality and fallback fixtures. Tests cover generation, solutions, scoring, streaks, battle links, JWT claims, CORS, authenticated request scoping, SQL migrations, ownership, idempotent completion and persistent battles. Database tests are enabled in GitHub CI and skipped locally unless explicitly enabled.

Game rules and original plan: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Full-stack design: [docs/FULL_STACK_PLAN.md](docs/FULL_STACK_PLAN.md).

## Product behavior
Daily first wins earn Brain Score. Practice contributes to Brain Profile. Battle results remain separate from daily score and profile. Empty profile categories show no invented values. Profile percentages reflect game performance, not IQ. Signed-in elapsed time is measured by the server and includes time away from the tab. Legal-action replay validates solutions but does not prove human play or provide bot detection.

Keyboard: Tab/Enter operates controls, arrow keys tilt Gravity Shift, Escape closes games. Colors include text/symbol alternatives; reduced motion is respected.


## Puzzle quality and replay controls
Chain Reaction now requires at least 4/9/16 moves on easy/medium/hard, with mixed-charge clusters and exact shortest solutions. Gravity Shift requires at least 4/7/10 tilts; certified fallback boards meet the same floors. Hard Rule Hunter uses the advanced rule family. Existing version-1 battle links remain playable.

**Retry board** restores the current challenge. **New puzzle** creates a fresh practice board; daily games offer **New practice puzzle** so you are never stuck replaying the daily seed. Battle boards remain fixed for both players. See [docs/GAME_QUALITY.md](docs/GAME_QUALITY.md) for the audit and regression coverage.

Rule Hunter now offers 3/4/5 progressive rounds. New runs in every game use solver-based move efficiency, time and hints for scoring. Practice avoids the last 30 actual layouts per game/difficulty; Retry and daily puzzles deliberately preserve their challenge. See [game quality](docs/GAME_QUALITY.md) for the formula and version compatibility.

Running scores now update while you play. Brain Battle includes scan-to-play QR invitations. Account battle results and leaderboards refresh automatically; guest battles on separate devices still exchange result links. See [account setup](docs/ACCOUNT_SETUP.md) for the exact Cognito, API, database and Vercel settings required to enable cross-device accounts.

Statistics now owns filtered activity, daily score trends, per-game outcomes and challenge history. Brain Profile separately presents measured strengths, skill bars and evidence-based practice suggestions. Both use saved daily/practice results; unplayed games and early samples are explicitly labelled. See [analytics](docs/ANALYTICS.md).
