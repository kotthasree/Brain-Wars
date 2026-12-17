# API contract (v1)
All /api routes require `Authorization: Bearer <Cognito access token>`. ID tokens are rejected. CORS allowlists exact frontend origins. Identity comes from validated `sub` and is never accepted in request bodies.

| Method | Path | Request / response |
| --- | --- | --- |
| GET | /api/me | `{name}` |
| PATCH | /api/me | `{name}` (1–30 nonblank characters) |
| GET | /api/results | Array of current subject's results, excluding battles |
| POST | /api/sessions | `{game,difficulty,mode,zone,battleId:null}` → `{id,seed,game,difficulty,mode,version:3}` (existing battles may return version 1 or 2) |
| POST | /api/sessions/{id}/retry | New owned, unexpired non-battle lease preserving seed and puzzle version |
| POST | /api/sessions/{id}/finish | `{actions:[{type,value?}]}` → server-verified result |
| GET | /api/leaderboard | Top 50 `{name,points}` rows, cached 30s |
| POST | /api/battles | `{game,difficulty}` → battle detail |
| GET | /api/battles | Latest 50 current-user battles |
| GET | /api/battles/{id} | Battle detail with name, result metrics, canJoin/completed flags |

Games: chain/gravity/rule. Difficulty: easy/medium/hard. Modes: daily/practice; battle mode is assigned from a valid battleId. Zone is an IANA timezone; daily date is computed by the server using that zone. A session expires in 24h. POST sessions with a battleId locks the battle, atomically claims at most one guest and returns the fixed game/difficulty/seed. Reopening an incomplete battle reuses its original session and elapsed server time. Completed battles reject replay submissions via a new session.

Actions: `move` with cell index as string for Chain Reaction or direction up/right/down/left for Gravity Shift; `guess` with the selected hyphen-separated sequence for Rule Hunter; `hint` and `undo` without values. Maximum 1000 actions and 128 KiB body. No-op/illegal moves, invalid guesses, unfinished boards and actions after completion are rejected. Score, elapsed seconds, outcome, solver targets and counters are calculated on the server. Retries of an already-finished owned session return the recorded result.

Result fields: id/game/difficulty/mode/date/won/seconds/moves/totalMoves/hints/optimalMoves/points/dailyCredit/puzzleVersion. Battle entry additionally has name and isYou. Imported old guest results are not accepted through this API. Daily points are credited only once per subject/game/difficulty/date using PostgreSQL locking and a unique constraint.

Statuses: 401 invalid/missing auth; 403 disallowed CORS; 404 missing or non-owned session; 409 full/completed battle; 410 expired session; 413 oversized body; 429 start request limit; 503 session-start service unavailable if Redis is down. Errors include a message for domain validation. No health details or credentials are exposed by the public liveness/readiness endpoints.

New sessions use protocol 3. SQL migrations V2 and V3 preserve the version on existing records. Protocol 3 Rule Hunter advances automatically after each correct guess, uses per-round guess limits, and rejects undo across a completed round. All games use efficiency-led scoring. Practice sessions avoid the last 30 actual layouts for the same account/game/difficulty. The API replays each session using its stored version; old links and in-flight sessions are not silently changed.
