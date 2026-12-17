# Brain Wars — implementation blueprint

## Architecture and folders
React + TypeScript + Vite; Tailwind CSS; Vitest. Pure game engines have no React dependencies. A shared game session provides timing, undo, reset, hints and results. A registry supplies game metadata so new games can be added without changing the dashboard layout.

- src/games/engine.ts: seeded random generation, game transitions, solvers and validation
- src/games/engine.test.ts: independent generation, rule and solver tests
- src/components/GameSession.tsx: accessible playable boards and shared session controls
- src/App.tsx: dashboard, daily/practice selection and persisted statistics
- src/storage.ts: versioned local storage, daily results and streak calculations
- src/index.css: responsive visual system and motion preferences

## Rules and algorithms
### Chain Reaction
Click an occupied cell to add one energy. At four energy it bursts, disappears and adds one energy to each occupied orthogonal neighbor. Cascades resolve until stable. Clear all cells within the move allowance. Easy/medium/hard boards use 3/4/5 cells per side and increasing occupancy. Generation starts with sparse cells at three energy, then reduces energy on up to three seeded cells. Connected components introduce independent triggers, and lower energy cells require planning the cascade. A bounded search supplies hints and confirms solvability; a fully charged board is the guaranteed fallback.
### Gravity Shift
Tilt up/right/down/left. All colored balls slide until stopped by a wall, another ball, or a matching destination. Matching destinations capture balls; wrong destinations behave as ordinary floor. Solve within the move allowance. Generate random walls, balls and colored targets; breadth-first search rejects unsolvable or trivial boards and provides shortest solutions. Difficulty controls board size and minimum solution depth. A known solvable fallback guarantees generation terminates.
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

Optional `totalMoves` and `optimalMoves` fields extend existing v1 result records without a migration. New sessions count every effective move/guess including undone moves; old records fall back to final moves and fixed per-game move benchmarks. The Chain Reaction target is its bounded solver's solution length, not a guarantee of the globally shortest path. Daily wins remain idempotent, and all score views derive from persisted results rather than separately stored totals.

`src/components/BrainProfile.tsx` renders dashboard totals, accessible profile bars, sample counts, a brain type and the complete scoring explanation. Run cards and share text include run points. Scoring, old-result compatibility, persistence, duplicate handling, empty data and category calculations are covered in `src/scoring.test.ts`.


## Brain Battle
`src/battles.ts` defines a versioned two-player challenge packet (game, difficulty, exact seed, host identity) and compact result metrics. Invitation and return links carry base64url JSON in the URL fragment; no board, solution or input sequence is transmitted. Generator/scoring compatibility is represented by protocol version 1; future rule changes must increment the version and either retain old generators or reject old links.

`src/components/BrainBattle.tsx` provides creation, display names, invitation copy, pasted result imports, saved battles, shared puzzle sessions and a comparison table. Direct links open the Battle tab via their fragment. Both sides regenerate the same board. Import merges results by player ID without replacing the first local completion, rejects a third player or mismatched challenge, and recomputes points using local solver targets rather than accepting transmitted point totals. Successful clears outrank losses; score, time, then total moves break ties; two losses draw. Undo remains available and counts toward total moves; restart is disabled in battle sessions. Closing an incomplete attempt does not submit a result.

Battle history and stable local player identity use separate localStorage keys (`brain-wars:battles:v1` and `brain-wars:battle-player`). Battle sessions never call the normal result persistence path, so they do not affect Brain Score, Profile or daily streaks. No live synchronization or authenticated leaderboard is implied: participants exchange updated links, and displayed results are explicitly self-reported. Same-device tabs share identity; use a separate browser profile for a second local player. Real friends require the app on a shared deployed origin; a localhost notice explains this constraint.

Tests cover link round trips, Unicode names, malformed/versioned input, bounded metrics, same-seed generation across games/difficulties, result merging, duplicate/third-player handling, tie breaks, score recomputation and persistence.

## Full-stack extension
The local implementation above remains the guest path. Cognito/PKCE, Spring Boot, PostgreSQL, Redis, online sessions and persistent battles now implement the cloud path. See FULL_STACK_PLAN.md and DEPLOYMENT.md for API boundaries, environment setup, validation and infrastructure. Guest localStorage data is never submitted as ranked account data. Online time uses server wall clock rather than the guest timer's visibility pause. The current boards retain their accessible HTML controls and CSS transitions; SVG/Canvas rendering and Framer Motion are not added merely to replace working controls.
