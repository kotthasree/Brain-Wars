# Enable accounts and automatic cross-device progress

The current live frontend is https://brain-wars-one.vercel.app/. It is running without AWS. Guest results and battles are saved in local storage on that browser. QR codes work now, but guest result links are snapshots: a QR cannot provide a shared database or automatically transmit a friend's later result back to another phone.

## What is required for the existing Cognito implementation

1. **An AWS account you can use.** Cognito cannot be configured without access to an AWS account. An AWS free-tier account specifically is not required. The provided ECS/RDS/Redis architecture can incur charges; the frontend already works independently on Vercel.
2. **Cognito user pool and public SPA app client.** Use email sign-up, email verification, a managed login domain, OAuth authorization-code flow with PKCE, and scopes `openid email profile`. The browser client must have no client secret. Register callback `https://brain-wars-one.vercel.app/auth/callback` and sign-out URL `https://brain-wars-one.vercel.app`. Add exact callback/logout URLs separately if enabling a custom domain or ChatGPT Site; do not wildcard preview deployments. See [AWS PKCE guidance](https://docs.aws.amazon.com/cognito/latest/developerguide/using-pkce-in-authorization-code.html).
3. **A running Spring Boot API on HTTPS**, with a durable PostgreSQL database and Redis. Cognito stores account identities; PostgreSQL stores names, game results, daily credits and battles, keyed by the verified account subject. Redis provides leaderboard caching and request limits. A Cognito login alone does not store game progress. The Java API can be hosted outside AWS, but the existing authentication still requires Cognito.
4. **Backend configuration**: `DATABASE_URL` (JDBC), `DATABASE_USER`, `DATABASE_PASSWORD`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `REDIS_TLS`, `COGNITO_ISSUER`, `COGNITO_CLIENT_ID`, and `ALLOWED_ORIGINS=https://brain-wars-one.vercel.app`. Store database credentials only on the backend. `backend/.env.example` lists these inputs. Database migrations run when the API starts.
5. **Vercel → Project Settings → Environment Variables → Production**: set all four public values below, then redeploy. Until all four are configured, the app deliberately stays in guest mode.

| Variable | Actual value to supply |
| --- | --- |
| `VITE_API_URL` | Your deployed HTTPS API origin, without `/api` |
| `VITE_COGNITO_ISSUER` | `https://cognito-idp.REGION.amazonaws.com/POOL_ID` |
| `VITE_COGNITO_CLIENT_ID` | The public SPA app client ID |
| `VITE_COGNITO_DOMAIN` | `https://PREFIX.auth.REGION.amazoncognito.com` |

These IDs/URLs are public configuration. Do not put AWS keys, a Cognito client secret, database passwords or Redis passwords in `VITE_` variables or GitHub source. Do not enable sign-in by entering placeholder values: it would just break login.

6. **Verify**: sign up and verify your email; solve a practice puzzle; sign in from another device and check the saved result. Create an account battle, scan its QR on the other device, sign in, finish, and confirm both results appear automatically. Server battle/leaderboard results refresh every 3 seconds while the page is visible and immediately on focus; your own verified result updates the dashboard as soon as saving returns.

Guest history remains separate from server-verified account results; signing in does not silently upload unverified guest scores. Completed runs are stored; unfinished game boards currently are not resumable after a page reload.

## If an AWS account is unavailable

Continue using the existing guest site and QR result exchange. To get accounts without AWS, select and configure a non-AWS authentication provider (for example Supabase Auth), adapt the frontend and backend JWT validation, and deploy durable storage plus the API. Setting Vercel variables alone cannot substitute for those services. No alternate provider or cloud account has been created by this update.

For the full infrastructure path, see [DEPLOYMENT.md](DEPLOYMENT.md). The repository already includes the Cognito/Spring Boot/PostgreSQL/Redis code and Terraform configuration.
