-- Keep existing sessions and results on their original rules and scoring.
ALTER TABLE game_sessions DROP CONSTRAINT game_sessions_protocol_version_check;
ALTER TABLE game_sessions ADD CONSTRAINT game_sessions_protocol_version_check CHECK (protocol_version IN (1,2,3));
ALTER TABLE battles DROP CONSTRAINT battles_protocol_version_check;
ALTER TABLE battles ADD CONSTRAINT battles_protocol_version_check CHECK (protocol_version IN (1,2,3));
ALTER TABLE results DROP CONSTRAINT results_protocol_version_check;
ALTER TABLE results ADD CONSTRAINT results_protocol_version_check CHECK (protocol_version IN (1,2,3));
