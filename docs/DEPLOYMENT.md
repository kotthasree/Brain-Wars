# GitHub, Vercel, Cognito and AWS deployment

The implementation is ready to configure, build and deploy. No cloud resources or GitHub repositories are created automatically. You need your repository URL, an AWS account, frontend origin, API domain and ACM certificate. Keep all four VITE cloud values empty to continue using the original guest games.

## 1. Local development

Prerequisites: Node 24, pnpm 11.25, Java 17+, Maven 3.9+, Docker Compose, Terraform 1.10+ for infrastructure.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
cp .env.example .env.local
cp backend/.env.example backend/.env
```

Set new local database/Redis passwords in backend/.env. Set the real Cognito issuer and public client ID there. Start local services from the repository root:

```sh
docker compose --env-file backend/.env up --build
pnpm dev
```

For a JVM-only developer API, start only `postgres redis` with Compose, export the backend environment variables in your shell, then `mvn -f backend/pom.xml spring-boot:run`. Maven does not load .env files automatically. Don't point integration tests at a production database.

In .env.local set the four public browser values:

```dotenv
VITE_API_URL=http://localhost:8080
VITE_COGNITO_ISSUER=https://cognito-idp.REGION.amazonaws.com/POOL_ID
VITE_COGNITO_CLIENT_ID=PUBLIC_APP_CLIENT_ID
VITE_COGNITO_DOMAIN=https://PREFIX.auth.REGION.amazoncognito.com
```

Register **both exact** local callback URLs in Cognito if using both localhost and 127.0.0.1: `/auth/callback` on port 5173. Register matching origins as logout URLs and backend CORS origins. Vite substitutes variables at build time: restart/rebuild after changing them.

## 2. GitHub repository

Create an empty repository in your GitHub account (private or public). Review files before your first commit. The ignore rules exclude environment secrets, build output, IDE state and Terraform state. Do not add those files or AWS access keys.

```sh
git add .
git commit -m "Build Brain Wars full-stack app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/Brain-Wars.git
git push -u origin main
```

If the repository already has commits or an origin, integrate with that history instead of replacing it. GitHub Actions runs frontend tests/build, Java tests plus PostgreSQL/Redis integration, and Terraform validation on pushes and PRs.

## 3. Vercel frontend

Import your GitHub repository into Vercel. Keep the root directory at repository root, framework Vite, build `pnpm build`, output `dist`. `vercel.json` supplies the callback rewrite and security headers. First deploy can run guest mode to establish the final frontend origin. Add the four VITE values from Terraform's `frontend_environment` output to Vercel Production environment settings, then redeploy.

Use a stable production URL or custom domain. Arbitrary Vercel preview URLs are intentionally not allowlisted: guest mode works on them, but cloud sign-in requires explicit Cognito callbacks and CORS configuration for a stable preview origin. Vercel hosts only the frontend; Spring Boot runs on ECS.

## 4. AWS prerequisites and infrastructure

`infra/` provisions Cognito, private RDS PostgreSQL, encrypted/authenticated Redis OSS, ECR, ECS Fargate, CloudWatch logs, an HTTPS ALB and a GitHub OIDC deployment role. It uses an existing VPC with public and private subnets in at least two Availability Zones. The public subnets must route to an internet gateway; private subnets need NAT egress (or all necessary VPC endpoints) for ECR, logs, Cognito JWKS and Secrets Manager. This repository does not create that network.

Create/identify:

- The VPC and public/private subnet IDs.
- An ACM certificate in the same region covering the API hostname.
- An IAM OIDC provider for `https://token.actions.githubusercontent.com` with audience `sts.amazonaws.com` (shared per AWS account).
- An encrypted remote Terraform state backend with locking and restricted access. State contains the Redis token; do not commit it or expose plan files.

Copy infra/terraform.tfvars.example to infra/terraform.tfvars and replace every placeholder. Use a globally unique Cognito domain prefix. Use `desired_count = 0` for initial provisioning because there is no image yet. `allow_local_auth = true` adds exact localhost callbacks; disable it for a production-only pool if desired.

```sh
terraform -chdir=infra init
terraform -chdir=infra fmt -check
terraform -chdir=infra validate
terraform -chdir=infra plan -out=deployment.tfplan
# Review the resource list and costs in your own account before applying.
terraform -chdir=infra apply deployment.tfplan
terraform -chdir=infra output -json
```

For an S3 state backend, copy infra/backend.tf.example to infra/backend.tf before initialization, then supply bucket, key, region, encrypt=true and use_lockfile=true through `terraform init -backend-config=...`. Keep the bucket private and versioned. Resource deletion protections are enabled for the user pool and database. This is a small single-node Redis / single-AZ database starting configuration; add replicas/Multi-AZ, alarms, backup/restore drills and scaling according to your operational needs.

Point the API hostname at the output ALB DNS name (Route53 alias or DNS CNAME). It must match the ACM certificate and `api_origin`. Configure Vercel's VITE values from the Terraform output.

## 5. First API image and ongoing releases

Create a GitHub **production** environment with deployment protection as appropriate. Add these environment **variables** from Terraform's `github_environment_variables` output:

`AWS_REGION`, `AWS_DEPLOY_ROLE_ARN`, `ECR_REPOSITORY`, `ECS_CLUSTER`, `ECS_SERVICE`, `ECS_TASK_FAMILY`.

The trust policy binds the role to your exact repository and production environment. The workflow uses short-lived GitHub OIDC credentials, not stored AWS access keys. Restrict production deployments to your intended protected branch in GitHub environment settings.

Run the **Deploy API to AWS** workflow manually. It tests the backend, builds an amd64 image, pushes an immutable commit-SHA tag to ECR and updates the ECS task definition. For the first deploy, a service with count 0 receives the image but does not start tasks. Then set `desired_count = 1` and `image_tag` to the deployed commit SHA in your Terraform variables; review/apply again. Subsequent deploys update the image through the workflow. ECS uses a deployment circuit breaker. Keep Terraform's image tag current for future environment/task-definition changes; the service intentionally ignores task-definition revision drift caused by releases.

Backend credentials are injected from Secrets Manager. RDS connections use verify-full TLS and AWS's RDS CA bundle. Redis uses TLS and AUTH. Task IPs are private; only the ALB reaches port 8080, and only API tasks can reach database/cache ports. No AWS credentials are sent to the frontend.

## 6. Production smoke test

1. Open the Vercel site. Choose Sign in / Sign up and complete Cognito email verification.
2. Set a public display name under Brain Profile.
3. Complete each game signed in. Confirm the API saved a server-verified result and the cloud profile changes after reload.
4. Sign in on a second browser/device. Confirm history and Brain Score match.
5. Create an online battle; open its link as a second Cognito account, finish both attempts and refresh the comparison.
6. Complete a daily challenge twice; only the first win should add leaderboard points. Practice and battle results must not add daily points.
7. Sign out; guest local history stays separate. Opening a protected API without an access token must return 401.

## Data and scoring behavior

Cloud sessions submit action logs, not claimed scores. The server regenerates/replays protocol-v1 puzzles and calculates outcomes, moves, hints and points. Time is elapsed server wall-clock time from session issue, including hidden-tab time or an abandoned/resumed battle. A session expires after 24 hours. Results are idempotent; daily credit is unique per subject/game/difficulty/date and serialized in PostgreSQL. Redis caches leaderboard entries for up to 30 seconds and rate-limits starts to 30/minute per account. Redis outage prevents new session issuance but a finished session can still be saved to PostgreSQL; leaderboard reads can fall back to PostgreSQL.

The API verifies legal action sequences, not human play. Because the browser engines are public, this is not an anti-bot/competitive anti-cheat system. Cognito access-token expiry and signature/issuer/client checks protect API access; access tokens are stored in sessionStorage by the OIDC library. No client secret is used. Guest data cannot be uploaded as ranked results because there is no verifiable session/proof for those old records.

## Tests

```sh
pnpm test
pnpm build
mvn -B -ntp -f backend/pom.xml verify
# With isolated local PostgreSQL/Redis and all backend env variables exported:
RUN_DATABASE_TESTS=true mvn -B -ntp -f backend/pom.xml verify
```

Database integration tests are skipped without RUN_DATABASE_TESTS=true. GitHub CI enables them with disposable service containers. Fixtures in backend/src/test/resources/puzzle-parity.json freeze cross-language puzzle behavior across 54 seeds/game/difficulty combinations. Increment the protocol and preserve old server logic before changing generators for active sessions.

## Exact service configuration checklist

Terraform creates the Cognito pool/client and AWS application resources below. Do **not** create a second manual pool/client if you use Terraform; verify the generated settings instead.

### Cognito

| Setting | Value |
| --- | --- |
| Sign-in identifier | Email |
| Self-service sign-up | Enabled; users verify their email |
| App client | Public single-page web client, **no client secret** |
| OAuth flow | Authorization code only; frontend library sends PKCE S256 |
| Scopes | `openid`, `email`, `profile` |
| Identity provider | Cognito user pool |
| Callback URL | `https://YOUR-FRONTEND/auth/callback` |
| Sign-out URL | `https://YOUR-FRONTEND` (no trailing slash) |
| Login domain | `YOUR-UNIQUE-PREFIX.auth.REGION.amazoncognito.com` |
| Access / ID token lifetime | 1 hour |
| Refresh token lifetime | 30 days |
| Token revocation | Enabled |
| Password | 12+ characters, upper/lowercase, number and symbol |

For local authenticated development only, `allow_local_auth=true` adds both `http://localhost:5173/auth/callback` and `http://127.0.0.1:5173/auth/callback`, plus their matching logout origins. The API checks `token_use=access` and `client_id`, not the ID-token audience. Use the actual user-pool issuer (`cognito-idp.REGION.amazonaws.com/POOL_ID`), not the Hosted UI domain, for `COGNITO_ISSUER` / `VITE_COGNITO_ISSUER`.

The default Cognito email service has sending limits. For a production audience, configure a verified Amazon SES identity and request SES production access in the sending region. A real sign-up/email verification test is part of the post-deployment smoke test.

### GitHub

- Repository: your chosen `OWNER/REPO`, with the entire workspace committed, including `.github/`, `backend/`, `infra/`, `vercel.json`, package and Terraform lockfiles.
- Environment: Settings → Environments → **production**. Restrict deployments to the protected branch you choose.
- Environment variables: the six exact keys in Terraform's `github_environment_variables` output. They are configuration identifiers, not AWS access keys.
- Actions permissions: the supplied workflow requests `contents:read` and `id-token:write`. AWS trusts the exact `repo:OWNER/REPO:environment:production` subject.
- Branch protection: require the Test frontend and API workflow before merging deployment changes.
- Deployment: Actions → Deploy API to AWS → Run workflow. Re-running a commit reuses its existing immutable ECR image.

### Vercel

- Import the same GitHub repository; root directory = repository root.
- Framework = Vite; install = `pnpm install --frozen-lockfile`; build = `pnpm build`; output = `dist`; Node = 24.
- Production environment variables = `VITE_API_URL`, `VITE_COGNITO_ISSUER`, `VITE_COGNITO_CLIENT_ID`, `VITE_COGNITO_DOMAIN` from Terraform output.
- Choose a stable project hostname or custom domain before setting callback/CORS origins. Redeploy after setting variables.
- No database passwords, Cognito client secret or AWS access keys belong in Vercel browser configuration.

### AWS

- Choose one region (examples use `ap-south-1`) for ECS, RDS, Redis, Cognito, ECR and the ALB certificate.
- Supply an existing VPC with two public ALB subnets and two private application/database subnets in different Availability Zones. Enable VPC DNS; public subnets route to an internet gateway, private subnets route through NAT for outbound access.
- Supply an issued ACM certificate covering `api.YOUR-DOMAIN`, and create its DNS validation records before applying the ALB listener.
- IAM → Identity providers: OpenID Connect provider URL `https://token.actions.githubusercontent.com`, audience `sts.amazonaws.com`. Supply its ARN in Terraform.
- Set every placeholder in `infra/terraform.tfvars.example`; begin with `desired_count=0`. Terraform creates application roles, not the initial provisioning identity: run it using an AWS admin/provisioner identity authorized for these resources.
- Use private encrypted remote state. Example: copy `infra/backend.tf.example` to `infra/backend.tf` and supply S3 backend arguments as shown there. The state bucket must already exist and be private/versioned; the provisioning identity needs bucket/state-lock access.
- After Terraform apply, create a DNS alias/CNAME for your API hostname to `alb_dns_name`, then follow the first-image bootstrap process above.
- ECS environment and secret references are managed by Terraform. RDS credentials and Redis AUTH are generated/stored in Secrets Manager; never copy them into frontend variables.
- RDS-managed secret rotation updates the secret, not credentials already injected into running containers. After rotation, start a fresh ECS deployment (`aws ecs update-service --cluster CLUSTER --service SERVICE --force-new-deployment`); automate this operational step for unattended production use.

Reference documentation: [Cognito authorization code and PKCE](https://docs.aws.amazon.com/cognito/latest/developerguide/authorization-endpoint.html), [Spring JWT resource server](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html), [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite), [Fargate task definitions](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task_definition_parameters.html).

### Deployment inputs you need to collect

Use the values below once, then let Terraform outputs supply the app configuration:

| Input | Where to get it |
| --- | --- |
| `github_repository` | Your GitHub `OWNER/REPO` |
| `frontend_origin` | The stable Vercel production URL or frontend custom domain |
| `api_origin` | An API hostname you control, e.g. `https://api.example.com` |
| `region` | Your selected AWS region |
| `vpc_id` | AWS VPC console |
| `public_subnet_ids` | Two public subnets in different AZs |
| `private_subnet_ids` | Two private subnets in different AZs with outbound egress |
| `api_certificate_arn` | Issued ACM certificate ARN for the API hostname, in the same region |
| `github_oidc_provider_arn` | IAM's GitHub OIDC provider ARN |
| `cognito_domain_prefix` | A unique AWS Hosted UI prefix you choose |
| Remote-state bucket | An existing private, versioned, encrypted S3 bucket |

There are no user-pool IDs or database endpoints to guess before provisioning: Terraform outputs or task-definition references fill those in. Do not paste AWS credentials, database passwords or tokens into chat to configure this project.
