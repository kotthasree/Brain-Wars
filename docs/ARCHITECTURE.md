# Brain Wars — implementation blueprint

## Architecture and folders

```mermaid
flowchart TD
    Player([Player]) --> App["src/App.tsx · Dashboard and navigation"]
    App --> Session["components/GameSession.tsx · Shared game UI"]
    App --> Duel["components/ChainDuel.tsx · Campaign and Pass & Play"]
    Duel --> DuelEngine["games/duel.ts · 6×9 capture rules"]
    Duel --> DuelStorage[("Browser-local campaign progress and settings")]
    App --> Battle["components/BrainBattle.tsx · Guest battles"]
    App --> Online["cloud/ · Account sessions and online battles"]
    App --> Profile["components/ · Statistics and Brain Profile"]
    Battle --> Session
    Online --> Session
    Session --> Engine["games/engine.ts · Puzzle registry and transitions"]
    Engine --> Chain["games/chain.ts · Chain Reaction and exact solver"]
    Engine --> Gravity["games/gravity.ts · Gravity Shift"]
    Engine --> Rule["games/ruleHunter.ts · Rule Hunter"]
    Engine --> Legacy["games/legacy.ts · Protocol 1"]
    App --> Practice["games/practice*.ts · Seeds and adaptive difficulty"]
    Session --> Score["scoring.ts · Run scores"]
    Profile --> Score
    App --> Storage[("storage.ts · Browser localStorage")]
    Battle --> Storage
    App --> Auth["auth/Auth.tsx · Cognito login"]
    Auth --> Cognito[AWS Cognito]
    Online --> API["backend/ · Spring Boot REST API"]
    Auth --> API
    API --> Replay["Puzzles.java / QualityPuzzles.java · Generate and replay actions"]
    Replay -. shared fixtures .-> Engine
    API --> Postgres[(PostgreSQL · Results and battles)]
    API --> Redis[(Redis · Leaderboard cache and limits)]
    Infra["infra/ · Terraform / AWS"] -. provisions .-> API
    Infra -. provisions .-> Postgres
    Infra -. provisions .-> Redis
```

React + TypeScript + Vite; Tailwind CSS; Vitest. Pure game engines have no React dependencies. A shared game session provides timing, undo, reset, hints and results. A registry supplies game metadata so new games can be added without changing the dashboard layout.

- src/games/engine.ts: seeded random generation, game transitions, solvers and validation
- src/games/engine.test.ts: independent generation, rule and solver tests
- src/components/GameSession.tsx: accessible playable boards and shared session controls
- src/App.tsx: dashboard, daily/practice selection and persisted statistics
- src/storage.ts: versioned local storage, daily results and streak calculations
- src/index.css: responsive visual system and motion preferences

## Rules and algorithms
### Chain Reaction
The dashboard's Chain Reaction entry opens the 6×9 duel in Campaign or Pass & Play mode. Direct cross-device duel rooms are deferred pending agreement on the existing backend integration. See [Chain Reaction integration](CHAIN_REACTION_INTEGRATION.md).

The original Chain puzzle remains compatible with existing puzzle sessions and battle invitations:

Click an occupied cell to add energy. At four energy it bursts and sends energy to occupied orthogonal neighbors. Protocol 2 uses 5/6/7-wide boards with 2/3/4 independent clusters containing mixed charges. Exact BFS within each cluster gives a globally optimal solution by summing independent costs. Easy/medium/hard require at least 4/9/16 moves, with 3/2/1 spare moves. Never replace a difficult board with a fully charged one. Protocol-1 generation remains frozen for existing invitations and sessions.
### Gravity Shift
Tilt up/right/down/left. All balls slide until stopped by walls or other balls; matching numbered goals capture them. Protocol 2 requires a shortest solution of at least 4/7/10 tilts and uses 2/3/3 balls on 4/5/6-wide boards. BFS stores parent pointers and compact visited keys. Generation rejects trivial/unsolvable boards; a seeded transformation of prevalidated layouts supplies a fallback meeting the same difficulty floor. Allowances add 3/2/1 spare moves. Retry board keeps the puzzle, while New puzzle starts a fresh practice challenge.
### Rule Hunter
Observe accepted and rejected ordered color sequences without seeing rule names. Choose which of four unseen combinations obeys the same rule. Easy/medium/hard use 3/4/5 positions. Hidden predicates cover matching positions, repetition counts, alternation and symmetry. Seeded Fisher–Yates shuffles the finite sequence space. Generation supplies at least two accepted and two rejected examples, then adds counterexamples until every alternative predicate in the generator family is eliminated. Four unique unseen answer choices contain exactly one accepted sequence. Hints give another accepted example; wrong choices are marked rejected. Undo removes the latest guess, and restart restores the original challenge. Color letters and readable labels supplement the colors.

`src/games/ruleHunter.ts` owns this engine; its tests cover the reference example and 450 seeded puzzles across all levels.

## Daily and practice
A local calendar date + game + difficulty seed yields reproducible daily puzzles. Practice uses fresh random seeds. Daily first wins are recorded once; streaks count consecutive local dates with a daily completion. Statistics count completed runs, wins and best times. Results share only game, mode, difficulty, moves, time and hints, never the board or rule.

## Implementation sequence
1. Write this blueprint.
2. Implement pure engines and deterministic generation; test each game independently.
3. Build shared session controls and boards.
4. Integrate dashboard, local persistence and share results.
5. Run unit tests, TypeScript and production build; inspect responsive UI where available.

## Keyboard and accessibility
Use native buttons, visible focus rings, textual color labels and symbols. Gravity uses arrow keys; boards and rule choices support Tab/Enter. Dialog uses Escape, focuses its heading and restores trigger focus. Reduced-motion preferences disable decorative movement. Timers pause when the document is hidden.


## Screenshot references received later
The ordered-sequence Rule Hunter example supersedes the original written-rule selection interaction. The suggested Java/AWS stack and additional Boss Battle and adaptive difficulty features are reference ideas, not implemented scope. React, TypeScript, Vite, Tailwind and local persistence remain the current stack.


## Brain Score and Brain Profile
`src/scoring.ts` computes run scores and profiles as pure functions. Winning quality = 400 base + 200 accuracy + 200 move efficiency + 150 speed + 50 hint independence. Accuracy is 1/total guesses for Rule Hunter and 1 for other successful games. Efficiency is min(1, solver target / total moves). Speed is min(1, fixed seconds target / elapsed seconds). Hint independence is 1/(1+hints). A loss earns zero. Quality is rounded, then multiplied by easy 1 / medium 1.25 / hard 1.5 and rounded for points.

Brain Score sums first daily wins by local date/game/difficulty, excluding practice and duplicate daily wins. Profile bars average quality / 10 per mapped category, with losses contributing zero. Speed averages speed percentages; unplayed categories have null values and no displayed percentage. Logical reasoning and pattern recognition both map to Rule Hunter; strategy to Chain Reaction; spatial to Gravity Shift. Brain type comes from the strongest nonzero primary category, with ties labeled All-Rounder. No invented baseline or population comparisons are used.

Optional `totalMoves` and `optimalMoves` fields extend existing v1 result records without a migration. New sessions count every effective move/guess including undone moves; old records fall back to final moves and fixed per-game move benchmarks. Protocol-2 Chain Reaction uses a proven shortest solution; protocol-1 historical targets retain their original bounded-solver meaning. Daily wins remain idempotent, and all score views derive from persisted results rather than separately stored totals.

`src/components/BrainProfile.tsx` renders dashboard totals, accessible profile bars, sample counts, a brain type and the complete scoring explanation. Run cards and share text include run points. Scoring, old-result compatibility, persistence, duplicate handling, empty data and category calculations are covered in `src/scoring.test.ts`.


## Brain Battle
`src/battles.ts` defines a versioned two-player challenge packet (game, difficulty, exact seed, host identity) and compact result metrics. Invitation and return links carry base64url JSON in the URL fragment; no board, solution or input sequence is transmitted. New invitations use protocol 2, while protocol-1 invitations regenerate their original boards and scoring targets. Any future rule changes must be versioned.

`src/components/BrainBattle.tsx` provides creation, display names, invitation copy, pasted result imports, saved battles, shared puzzle sessions and a comparison table. Direct links open the Battle tab via their fragment. Both sides regenerate the same board. Import merges results by player ID without replacing the first local completion, rejects a third player or mismatched challenge, and recomputes points using local solver targets rather than accepting transmitted point totals. Successful clears outrank losses; score, time, then total moves break ties; two losses draw. Undo remains available and counts toward total moves; restart is disabled in battle sessions. Closing an incomplete attempt does not submit a result.

Battle history and stable local player identity use separate localStorage keys (`brain-wars:battles:v1` and `brain-wars:battle-player`). Battle sessions never call the normal result persistence path, so they do not affect Brain Score, Profile or daily streaks. No live synchronization or authenticated leaderboard is implied: participants exchange updated links, and displayed results are explicitly self-reported. Same-device tabs share identity; use a separate browser profile for a second local player. Real friends require the app on a shared deployed origin; a localhost notice explains this constraint.

Tests cover link round trips, Unicode names, malformed/versioned input, bounded metrics, same-seed generation across games/difficulties, result merging, duplicate/third-player handling, tie breaks, score recomputation and persistence.

## Full-stack extension
The local implementation above remains the guest path. Cognito/PKCE, Spring Boot, PostgreSQL, Redis, online sessions and persistent battles now implement the cloud path. See FULL_STACK_PLAN.md and DEPLOYMENT.md for API boundaries, environment setup, validation and infrastructure. Guest localStorage data is never submitted as ranked account data. Online time uses server wall clock rather than the guest timer's visibility pause. The current boards retain their accessible HTML controls and CSS transitions; SVG/Canvas rendering and Framer Motion are not added merely to replace working controls.
