# Chain Reaction integration plan

## Current release

Campaign and Pass & Play run entirely in the browser from the Brain Wars dashboard. Both modes use the same duel engine for moves, captures and cascade waves. Campaign difficulty, stars, settings and match statistics are browser-local. Direct online and nearby duel rooms are deferred.

```mermaid
flowchart TD
    V[Vercel static frontend] --> A[Brain Wars dashboard]
    A --> C[ChainDuel.tsx]
    C --> P[Campaign / computer]
    C --> L[Pass & Play]
    P --> D[duel.ts · 6×9 rules and AI]
    L --> D
    D --> C
    C --> S[(Browser storage · campaign and settings)]
    A --> G[Gravity Shift]
    A --> R[Rule Hunter]
    A --> B[Existing Brain Battle]
    B -. legacy and account game contracts .-> E[Existing puzzle engine]
```

Existing puzzle sessions and battle invitations use their original protocols. The new duel is independent of the existing daily scoring and ranked result verification.

## Existing backend architecture

```mermaid
flowchart LR
    F[React frontend] -->|Account API| API[Spring Boot API · ECS Fargate]
    F -->|Sign-in| A[AWS Cognito]
    API -->|Validate access tokens| A
    API --> DB[(PostgreSQL · results and battles)]
    API --> R[(Redis · leaderboard cache and start rate limits)]
    T[Terraform] -. describes .-> API
    T -. describes .-> DB
    T -. describes .-> R
```

Repository configuration supports Redis 7.4 in Docker for local development and private AWS ElastiCache for the AWS deployment. The repository describes the infrastructure but does not establish whether AWS resources have been provisioned. The production backend connects to Redis via host, port, TLS and authentication. The earlier standalone room service required a separate Redis REST endpoint on Vercel; that prototype is preserved in Git history.

## Proposed multiplayer integration for discussion

```mermaid
flowchart LR
    A[Player A · Chain Reaction UI] -->|Create / move| API[Spring Boot duel API]
    B[Player B · Chain Reaction UI] -->|Join / move| API
    API --> E[Authoritative duel rules · validate and apply turns]
    E --> R[(Existing Redis · room keys and expiry)]
    API -. optional completed results .-> P[(PostgreSQL)]
    API -->|Board and cascade waves| A
    API -->|Board and cascade waves| B
```

The server should own the board, player seats, turn order and move version. Room joins and moves must update atomically. The client can continue rendering cascade waves by receiving the authoritative move result. The room key namespace and expiration policy should be agreed with the maintainers. TypeScript and Java duel rules should have shared parity cases before multiplayer is enabled.

## Questions for the maintainers

- Is the Spring Boot backend deployed today? If so, which Redis provider is actually running and how is the API reached from Vercel?
- Should duel rooms require Cognito sign-in or support guests with room codes? How should guest seats expire and reconnect?
- Should room state be temporary Redis data, and should completed duels contribute to PostgreSQL history, Brain Score or rankings?
- Does online duel play belong under the existing Brain Battle experience or the Chain Reaction game?
- Can the maintainers provide a development or staging API for verification of two simultaneous players before enabling the feature publicly?

Once these decisions are agreed, implement the shared server contract, verify local and preview deployments, and only then enable room creation in the UI.
