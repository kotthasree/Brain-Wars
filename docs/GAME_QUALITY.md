# Puzzle quality upgrade (protocol 2)

Findings: Chain Reaction charges most tiles to 3 and its fallback fills the whole board with 3, so a cascade clears nearly everything immediately. Its bounded DFS is not a shortest-path solver. Gravity Shift accepts solutions as short as 2–4 tilts and falls back to an even simpler board. The UI labels an exact reset “Restart” without exposing a fresh puzzle. All three generators run when any game opens. Gravity keyboard handling also captures arrow keys on focused controls.

Plan:
1. Preserve protocol-1 engines and fixtures for existing battles/sessions.
2. Chain: create separated connected clusters with mixed charges, solve each exactly by BFS, require 2–3 moves per easy cluster, 3–4 per medium cluster, 4–7 per hard cluster; use 2/3/4 clusters. Independent components make the sum a proven global minimum. Never fall back to an all-3 board.
3. Gravity: require shortest solutions of at least 4/7/10 tilts, with larger boards/ball counts/walls and tighter allowances. Use an efficient parent-pointer BFS and prevalidated fallback layouts that satisfy the same minimums.
4. Expose a fresh practice puzzle from any daily/practice game. Label resetting as “Retry board” and explain daily seeds. Keep battle seeds fixed. Generate only the selected game, respect keyboard focus and guard rapid input/end-state updates.
5. Propagate protocol versions through client/server, storage and links. Keep old boards and scoring reproducible.
6. Add minimum-depth, solvability, uniqueness, performance, retry/new-puzzle, keyboard and cross-language regression tests. Build, publish to GitHub and verify Vercel.


Implemented and verified:
- 300 Chain boards checked for minimum difficulty and valid optimal solutions; exhaustive one/two-tap checks cover 36 additional boards.
- 240 Gravity boards checked for shortest-path minimums, plus every fallback layout. Fresh-seed diversity is checked for all difficulties.
- 54 legacy and 78 new/fallback fixtures match across TypeScript and Java.
- UI regressions cover reset versus new board, daily-to-practice, stale rapid taps, duplicate guesses, keyboard focus, proof submission/retry and clipboard-denied fallback.
- The runner now limits test discovery to src/ so ignored publishing checkouts cannot introduce duplicate React runtimes into the suite.
- New hints solve within the remaining move budget; terminal input is rejected immediately, before a rerender.
- Retry leases are owned, bounded to unexpired non-battle sessions, and preserve the original seed/version. New practice sessions issue new random seeds.

## Progressive deduction and efficiency scoring (protocol 3)

Rule Hunter runs 3 / 4 / 5 independent rounds on easy / medium / hard. Each round has a different hidden rule. Sequences grow from 3 to 5 positions (hard starts at 4); later rounds draw from advanced rule families. Each round has its own 3-guess warm-up or 2-guess advanced budget. Correct guesses advance immediately; exhausting a round loses the run. Undo works within the current round and never removes its move cost. Retry resets the full ladder.

Hints point toward relevant evidence (positions, repetition counts, symmetry). They never select an answer or display the hidden rule. Clues still contradict every other candidate rule, and exactly one unseen option is accepted.

All three games use the same new scoring policy: quality = round(1000 × min(1, optimalMoves / totalMoves)^1.5 × (0.75 + 0.25 / (1 + seconds / targetSeconds)) / (1 + 0.12 × hints)). Points multiply quality by 1 / 1.25 / 1.5 for difficulty. Losses score zero. Rule Hunter's optimal target is the number of rounds; Chain Reaction and Gravity Shift use exact solver minima. Total moves includes undone actions. Integer rounding means tiny time differences can occasionally tie.

Practice selection compares actual layouts against the last 30 challenges per game and difficulty, with a bounded retry loop. Guest history persists on the device; account history uses server sessions. Daily puzzles intentionally remain stable for the date; Retry intentionally preserves the board; battle invitations preserve their seeded puzzle. Older sessions, links and saved scores retain their original protocol.

Architecture: pure seeded `generateRuleChallenge` assembles rounds; `GameSession` owns per-round UI state and records a chronological proof; Java independently generates and replays the same ladder. Migration V3 allows the new protocol without rewriting old results. TypeScript/Java shared fixtures cover 36 ladders and 36 score combinations across all games.

## Live score and QR invitations

Potential run score is recomputed after every move, hint and timer tick in all games. It assumes a shortest completion from the current board, so wrong guesses and moves that lengthen a solution lower the estimate immediately. It is not earned credit; an unsolvable remaining budget displays zero, and the final outcome/server verification determines the awarded score. Replayed daily wins are retained in guest history/profile with zero additional daily credit.

QR codes are generated locally, encode the seeded invitation plus `play=1`, and open the game automatically after loading (after sign-in for account battles). Finished attempts are never restarted by an invitation. Guest comparisons update on same-browser storage events; separate devices exchange updated result links/QRs. Account battles and leaderboards poll every 3 seconds, resume on focus/visibility, retry failures, and ignore obsolete requests. The leaderboard cache uses a revision namespace invalidated after a result transaction commits, preventing the previous cached standings from persisting after a new result.

## Extended and adaptive practice

Guest practice uses three times the original board move allowance (at least 12 extra moves) for Chain Reaction and Gravity Shift, and four guesses per Rule Hunter round. Daily and battle limits, seeded generators, and scoring remain unchanged. Extra moves do not award extra points: total actions, hints and time still reduce score. The optional server-backed session protocol retains its original validated limits.

Practice records 2,048 compact layout fingerprints per game/difficulty in local storage, including migration of the previous 30-layout history. Different seeds producing the same layout are rejected, with up to 80 candidates per request. New puzzle creates a fresh board; Retry deliberately preserves the current one. This is bounded repeat protection, not an infinite supply guarantee; clearing storage forgets history. Rule Hunter necessarily reuses logical rule families with new examples and options.

Adaptive difficulty is enabled by default for practice and can be disabled. Starting at the selected difficulty, each game promotes independently after at least six of its last eight distinct practice puzzles at that tier, with at least 85% strong solves. A strong solve is a win with at least 75% optimal/actual move efficiency and no more than one hint. Retrying a puzzle replaces its evidence rather than adding another sample. Daily/battle results do not affect promotion. New puzzles use the resulting tier; active sessions retain their starting difficulty. Hard is the cap. Recent weak results can return the recommendation to the selected baseline.
