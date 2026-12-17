# Publish Brain Wars without AWS

First GitHub target: `kotthasree/Brain-Wars` (public, requested by the owner).

## What works now
The React app runs as a static site. All three games, daily and practice puzzles, difficulty, hints/undo, local Brain Score/Profile and invitation/result-link battles work without AWS. Guest progress is stored separately in each browser. Friends exchange result links; there is no live account sync.

Cognito accounts, shared PostgreSQL history, online account battles and server leaderboards need the backend services. Their source is preserved for later deployment. Do not set dummy Cognito environment values or add credentials just to deploy the frontend.

## GitHub
1. Sign in at https://github.com/new as kotthasree.
2. Create a **public** repository named **Brain-Wars**. Leave README, license and .gitignore initialization unchecked because the project already contains files.
3. From this project folder, push the prepared local commit to `https://github.com/kotthasree/Brain-Wars.git` using GitHub authentication. Don't paste a personal access token into chat.
4. Existing CI tests the frontend, backend with disposable PostgreSQL/Redis, and Terraform syntax. CI does not need an AWS account. The AWS deployment workflow runs only when manually selected; leave it alone for now.

## Vercel
1. Sign in to Vercel with GitHub and select Add New → Project.
2. Import kotthasree/Brain-Wars. If it is missing, grant the Vercel GitHub app access to that repository.
3. Select framework **Vite**, root directory **./**, Node **24**, install **pnpm install --frozen-lockfile**, build **pnpm build**, output **dist**.
4. Leave all environment variables empty, including VITE_API_URL and the three VITE_COGNITO_* variables.
5. Deploy. Open the returned production URL, finish one puzzle, and reload to confirm local progress persists.
6. Share that Vercel URL with friends. No AWS setup is needed for this guest deployment.

## ChatGPT Sites
A separate static deployment can use the same Vite output. Sites starts private to the owner unless its audience is explicitly changed. It does not run the Java/PostgreSQL/Redis stack. Its game progress is browser-local and independent of the Vercel origin. Use the Vercel deployment for a publicly accessible URL unless you also change the Site's sharing settings.

The Sites source copy is isolated under the ignored `.deploy/chatgpt-sites` directory so its own Git metadata and hosting manifest do not interfere with the GitHub source repository.
