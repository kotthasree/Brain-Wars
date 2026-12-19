# Brain Wars
**Think. Solve. Conquer.**

[Public live demo — Vercel](https://brain-wars-one.vercel.app/) · [Public live demo — ChatGPT Site](https://brain-wars-kotthasree.acutegrape128.chatgpt.site/) · [GitHub repository](https://github.com/kotthasree/Brain-Wars)

Both live demos are public: anyone with either link can open and play Brain Wars. Each deployment stores guest progress independently in your browser.

Three playable puzzles—Chain Reaction, Gravity Shift and Rule Hunter—with daily/practice challenges, hints, undo, responsive dark UI, Brain Score, Brain Profile and Brain Battles.

## Stack
- React 19, TypeScript, Vite, Tailwind CSS
- AWS Cognito sign-up/sign-in through authorization code + PKCE
- Java 17 / Spring Boot 3.5 API with JWT resource-server authentication
- PostgreSQL + Flyway for players, sessions, verified results and battles
- Redis for leaderboard caching and session-start request limits
- Vercel frontend; AWS ECS Fargate, RDS, ElastiCache, ECR and Cognito infrastructure in Terraform
- GitHub Actions CI and OIDC-based API deployment

The public demo runs in **guest mode**, without a hosted backend or enabled sign-in. All three games, daily/practice challenges, scoring, statistics, Brain Profile and QR/link battle invitations work locally. Guest progress stays in local storage in that browser; it does not sync across devices. Guest opponents exchange result links to compare results.

The optional backend source supports Cognito authentication, action-log replay, server scoring, account history and persistent online battles when separately configured and deployed. Guest history and offline link battles remain separate and are never uploaded as ranked scores.

## Chain Reaction duels

Open Chain Reaction from the Brain Wars dashboard to enter the 6×9 arena. Play campaign circuits, challenge the CPU, pass one device between players, or join a room. Place anywhere empty or on your own color. Corners burst at two, edges at three, and interior squares at four. Each burst captures its orthogonal neighbors. After both players have moved, capturing the last opposing piece wins.

For online play, both players open the same running server. Choose **Create room** and share the six-character code. The guest plays green and enters the code under **Join room**. The room service runs with Vite in development and preview. On a trusted local network, run `pnpm dev` and share the Network URL that Vite prints. For Vercel, the room API is provided by the function in api/duel.ts. Provision a shared Redis REST database (for example Upstash) and set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN as server-side Vercel environment variables, then redeploy. Keep these credentials out of frontend VITE_ variables. Until storage is configured, room controls report unavailable; campaign and shared-device play continue to work.

Local rooms live in server memory and hosted rooms use Redis. Both expire after an hour without requests. Reopening the duel in the same browser tab restores the seat after a refresh. Leaving an active room concedes the match.

## Frontend quick start

### Prerequisites

- [Node.js](https://nodejs.org/) **24 or newer** (Node 24 matches the deployment configuration).
- [pnpm](https://pnpm.io/installation) **11.25.0**.
- [Git](https://git-scm.com/downloads).

No AWS account, database, Docker or sign-in is needed to play locally. If pnpm is missing, install it after installing Node:

```sh
npm install --global pnpm@11.25.0
```

### Clone and run

```sh
git clone https://github.com/kotthasree/Brain-Wars.git
cd Brain-Wars
pnpm install --frozen-lockfile
cp .env.example .env
pnpm dev
```

Open **http://localhost:5173**. If that port is busy, Vite prints the actual address in your terminal. Stop the server with **Ctrl+C**.

Leave all values in `.env` empty for guest mode. Copying this file is optional; empty or absent configuration both use guest mode. On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

### Tests and production build

```sh
pnpm test
pnpm build
pnpm exec vite preview --host 127.0.0.1
```

The build writes static files to `dist/`. The preview normally runs at **http://127.0.0.1:4173**; use the address printed in the terminal. Preview is for checking the build locally.

### Troubleshooting

- Check `node --version` and `pnpm --version` if installation fails. Use the versions above and keep the committed lockfile.
- If sign-in appears unavailable, that is expected in guest mode. Remove any placeholder API/Cognito values from `.env` and restart Vite.
- Clearing browser storage removes guest progress. A different browser or deployment URL has its own progress.
- **Retry board** intentionally repeats the current puzzle. Choose **New puzzle** in practice for a fresh challenge; daily and battle puzzles stay fixed.

## Deploy without an AWS account

Follow [docs/DEPLOY_WITHOUT_AWS.md](docs/DEPLOY_WITHOUT_AWS.md) to publish the playable guest version through GitHub, Vercel or ChatGPT Sites. Leave cloud environment variables empty; no AWS account is required for static hosting.

## Full stack and deployment
Follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for local Docker services, Cognito settings, environment variables, GitHub setup, Vercel deployment and AWS provisioning. Configuration examples are in `.env.example`, `backend/.env.example` and `infra/terraform.tfvars.example`. Do not commit real environment files, credentials or Terraform state.

```sh
cp backend/.env.example backend/.env
# Replace local passwords and Cognito values, then:
docker compose --env-file backend/.env up --build
```

This optional path requires Docker with Compose and real Cognito configuration; the example placeholders cannot enable authentication. Compose starts the API on `http://localhost:8080`, PostgreSQL and Redis. Configure the frontend's four `VITE_*` variables using [.env.example](.env.example), allow `http://localhost:5173` in the backend/Cognito settings, and restart Vite. Follow the deployment guide for the complete callback and logout configuration. Stop the services with `docker compose --env-file backend/.env down` (database volumes are retained). Java 17 and Maven are needed only if building or testing the backend outside Docker; Terraform is needed only for the optional infrastructure workflow.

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

Rule Hunter now offers 3/4/5 progressive rounds. New runs in every game use solver-based move efficiency, time and hints for scoring. Practice avoids the last 2,048 actual layouts per game/difficulty; Retry and daily puzzles deliberately preserve their challenge. See [game quality](docs/GAME_QUALITY.md) for the formula and version compatibility.

Running scores now update while you play. Brain Battle includes scan-to-play QR invitations. Account battle results and leaderboards refresh automatically; guest battles on separate devices still exchange result links. See [account setup](docs/ACCOUNT_SETUP.md) for the exact Cognito, API, database and Vercel settings required to enable cross-device accounts.

Statistics now owns filtered activity, daily score trends, per-game outcomes and challenge history. Brain Profile separately presents measured strengths, skill bars and evidence-based practice suggestions. Both use saved daily/practice results; unplayed games and early samples are explicitly labelled. See [analytics](docs/ANALYTICS.md).

Practice provides extra moves for experimentation and optional adaptive difficulty based on recent distinct practice results. Each game progresses independently up to Hard. Daily and battle budgets are unchanged. See [practice policy](docs/GAME_QUALITY.md#extended-and-adaptive-practice) for the promotion thresholds and repeat-protection limits.

For accelerated two-hour continuous-practice simulations of all three games, run `pnpm test:practice`. See the [practice soak-test report](docs/PRACTICE_SOAK_TEST.md) for scenarios, results and limits.
