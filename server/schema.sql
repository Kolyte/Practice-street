-- Practice Street tutor mode. Anonymous on purpose:
-- no names, no emails, no IP addresses. A learner is just a random ID that
-- their phone makes up, and everything is deleted when the room is closed
-- or after 24 hours.

CREATE TABLE IF NOT EXISTS rooms (
  code        TEXT PRIMARY KEY,              -- what learners type, e.g. PEAR-27
  tutor_key   TEXT NOT NULL,                 -- secret only the tutor's screen knows
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS learners (
  room_code   TEXT NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,
  learner_id  TEXT NOT NULL,                 -- random, made by the learner's phone
  joined_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (room_code, learner_id)
);

CREATE TABLE IF NOT EXISTS completions (
  room_code   TEXT NOT NULL,
  learner_id  TEXT NOT NULL,
  lesson_id   TEXT NOT NULL,                 -- e.g. 'signup', 'scamCall'
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (room_code, learner_id, lesson_id),
  FOREIGN KEY (room_code, learner_id) REFERENCES learners(room_code, learner_id) ON DELETE CASCADE
);
