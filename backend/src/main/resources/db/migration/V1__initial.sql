CREATE TABLE players (
 subject varchar(128) PRIMARY KEY,
 display_name varchar(30) NOT NULL DEFAULT 'Player',
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE battles (
 id uuid PRIMARY KEY,
 host_subject varchar(128) NOT NULL REFERENCES players(subject),
 guest_subject varchar(128) REFERENCES players(subject),
 game varchar(12) NOT NULL CHECK (game IN ('chain','gravity','rule')),
 difficulty varchar(8) NOT NULL CHECK (difficulty IN ('easy','medium','hard')),
 seed varchar(120) NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE game_sessions (
 id uuid PRIMARY KEY,
 subject varchar(128) NOT NULL REFERENCES players(subject),
 game varchar(12) NOT NULL CHECK (game IN ('chain','gravity','rule')),
 difficulty varchar(8) NOT NULL CHECK (difficulty IN ('easy','medium','hard')),
 mode varchar(10) NOT NULL CHECK (mode IN ('daily','practice','battle')),
 seed varchar(120) NOT NULL,
 challenge_date date NOT NULL,
 started_at timestamptz NOT NULL DEFAULT now(),
 battle_id uuid REFERENCES battles(id)
);
CREATE UNIQUE INDEX one_battle_session_per_player ON game_sessions(battle_id,subject) WHERE battle_id IS NOT NULL;
CREATE TABLE results (
 id uuid PRIMARY KEY REFERENCES game_sessions(id),
 subject varchar(128) NOT NULL REFERENCES players(subject),
 game varchar(12) NOT NULL,
 difficulty varchar(8) NOT NULL,
 mode varchar(10) NOT NULL,
 challenge_date date NOT NULL,
 won boolean NOT NULL,
 seconds integer NOT NULL CHECK(seconds>=0),
 moves integer NOT NULL CHECK(moves>=0),
 total_moves integer NOT NULL CHECK(total_moves>=moves),
 hints integer NOT NULL CHECK(hints>=0),
 optimal_moves integer NOT NULL,
 points integer NOT NULL CHECK(points BETWEEN 0 AND 1500),
 daily_credit integer NOT NULL DEFAULT 0,
 battle_id uuid REFERENCES battles(id),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX player_result_history ON results(subject,created_at);
CREATE UNIQUE INDEX one_daily_credit ON results(subject,game,difficulty,challenge_date) WHERE daily_credit>0;
CREATE INDEX battle_results ON results(battle_id) WHERE battle_id IS NOT NULL;
