# Security

Public source code can be read and forked. Forks and pull requests cannot change the original repository or production deployment without authorized write/merge access. Never share GitHub/Vercel credentials or add an untrusted collaborator.

## Reporting an issue

Use this repository's **Security → Report a vulnerability** to report sensitive findings privately. Do not put access tokens, passwords, personal data or exploit details in a public issue. Reports are reviewed by the owner; no response-time guarantee or bug bounty is offered.

## Trust boundaries

The current production app is browser-only. Guest progress and battle links are self-reported and can be edited by their holder. They are suitable for friendly comparisons, not verified rankings, prizes or access decisions. Client-side code cannot enforce trusted scores or hide puzzle generation algorithms.

The optional Spring Boot backend independently replays moves, validates Cognito access tokens, enforces session ownership and calculates scores. It is not currently deployed. No AWS or Supabase integration is enabled by this hardening work.

## Maintaining the project

- Protect `main`, require pull requests and passing checks, and block force pushes/deletion. The repository owner is the code owner. A solo owner can merge their own PR after checks; adding a mandatory second reviewer would prevent solo maintenance.
- Keep repository Actions tokens read-only and require approval for external fork workflows. Do not add `pull_request_target` workflows that execute untrusted PR code.
- Keep secret scanning/push protection and dependency alerts enabled. Dependency update PRs require review; do not auto-merge them without checks.
- CI actions are pinned to commit SHAs; Dependabot proposes updated pins. The secret scanner's downloaded archive has a fixed SHA-256 check.
- Keep `.env`, private keys, Terraform state and generated deployment files out of Git. `VITE_` settings are public browser configuration, never secrets.
- Enable a passkey or two-factor authentication on GitHub and Vercel, save recovery codes safely, and periodically review authorized apps and collaborators. Never paste recovery codes or tokens into issues/chat.
- On Vercel, keep production linked to `main` and **Git Fork Protection** enabled. Production credentials must not be exposed to untrusted preview builds. The live game remains publicly accessible; repository/deployment administration must require account access.
- Current Vercel CSP restricts executable scripts to the app's own origin. Revisit exact connection/frame allowlists before enabling a future identity provider or API. Styles permit inline values because the game boards and charts use React style properties.

No review can guarantee that software is unhackable. Re-run checks after dependency/configuration changes and rotate any credential that is exposed.
