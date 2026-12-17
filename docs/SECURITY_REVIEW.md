# Security review — 2026-12-17

## Confirmed boundaries

The repository is public but only `kotthasree` has collaborator/admin access. No deploy keys were present. The GitHub Actions token defaults to read-only and cannot approve pull requests. Secret scanning and push protection were already enabled; there were no open secret-scanning alerts. A checksum-verified Gitleaks 8.30.1 scan of all committed history found zero secrets. This is evidence from the checks, not proof that no secret can ever be exposed.

Vercel is connected to `kotthasree/Brain-Wars` on the Hobby plan. Build Logs and Source Protection and Git Fork Protection were checked and enabled. No deploy hooks were present. The team access list contained only the owner. No paid security products or hosting upgrades were enabled. GitHub's API did not expose two-factor-authentication status for this session; the owner should check passkey/2FA settings on both services.

## Changes

- Patched Vitest to 4.1.12; the complete pnpm audit reports zero known vulnerabilities. The original report affected development/test tooling, including Tinypool and Vitest mock handlers; it was not evidence of exploitation on the static production site.
- Added weekly Dependabot configuration for npm, Maven, GitHub Actions and Terraform, enabled dependency alerts/security-update PRs and private vulnerability reporting, and required approval for all external fork workflow contributors.
- Pinned all workflow actions to exact official commit hashes and disabled persisted checkout credentials. The optional AWS deployment is manual and limited to main. No AWS resources were created.
- Added CI dependency auditing and a full-history secret scan with a pinned scanner archive checksum.
- Added an owner map, security reporting/maintenance policy, production content-security policy, HSTS and opener isolation. Dynamic inline CSS remains permitted for game grids/charts. Browser connections are currently restricted to this origin; a future API/auth deployment needs an explicit CSP update.
- Guest battle packets retain only supported protocol fields when imported or stored.

## Limits

Guest scores remain editable by their owner in browser storage or result links. Without a trusted backend they cannot become cheat-resistant verified scores. This does not grant repository or deployment access. No live backend, AWS or Supabase setup was enabled. Public code can be copied/forked; making it private would change visibility, not guarantee security.

The owner must protect account credentials, enable/check passkeys or 2FA, keep recovery codes offline and review app/token permissions. No automated review can guarantee an unhackable application.
