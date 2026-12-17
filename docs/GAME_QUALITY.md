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
