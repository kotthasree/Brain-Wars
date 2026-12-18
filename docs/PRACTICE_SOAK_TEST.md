# Continuous practice verification

Run the reproducible automated audit with Node 24+ and pnpm 11.25:

```sh
pnpm install --frozen-lockfile
pnpm test:practice
```

The soak suite also runs in the normal `pnpm test` GitHub CI job.

## Method

Each game runs three independent, accelerated sessions: consistently accurate play, mixed accuracy, and recovery after early mistakes. Every session represents at least two hours of accumulated play time, with individual attempts assigned 30–90 seconds. No wall-clock sleeps are used. Each session generates 121 puzzles over 7,266 simulated seconds: 1,089 generated and solved challenges across nine sessions (more than 18 simulated hours in total).

For every challenge the test uses the production practice selector, records the actual layout, checks it has not appeared earlier in that session, and replays a legal solution to completion. Rule Hunter verifies exactly one accepted option per round. The test then stores a result, reloads saved history, and selects the next difficulty. Mixed-quality result metadata models extra moves/hints for progression and scoring; the solver replay separately verifies the underlying puzzle. Periodic deliberate reuse of a previous seed exercises rejection rather than relying only on random uniqueness.

Assertions cover:

- Distinct full challenge layouts throughout every simulated session.
- Valid Chain Reaction cascades, Gravity Shift paths and Rule Hunter options.
- Expanded practice budgets and scores that decrease with inefficient moves/hints.
- Accurate players advance Easy → Medium after six strong solves, then Hard after six at Medium.
- Mixed-accuracy players remain at the baseline; improving players eventually advance.
- Results persist across reloads and each game's progression remains independent.

Fifteen additional application integration tests check all three games at the UI boundary: insufficient history, promotion to Medium, promotion to Hard, disabling adaptive mode, and daily challenges ignoring practice promotion. These use isolated browser storage in jsdom; production player history is never modified.

## Results and limits

Initial audit on 18 December 2026: all nine soak scenarios and fifteen application integration scenarios passed. The full frontend suite and production build are also checked before publication.

This is accelerated functional coverage, not a real-time two-hour browser endurance or memory-leak measurement. The tests use deterministic seeds so failures can be reproduced. Passing them does not prove that no future seed can repeat. Production repeat protection remembers 2,048 layouts per game/difficulty in that browser; clearing or blocking storage removes that persistence. Retry deliberately repeats the current board, and Rule Hunter reuses logical rule families with different examples/options. The optional, undeployed server-backed practice protocol is outside this guest-mode audit.
