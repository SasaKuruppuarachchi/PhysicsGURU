-- Results a student chose to share with the class teacher, and the teacher's feedback (D79).
-- Nothing is here for a student who has not switched sharing on (users.share_from is null).
ALTER TABLE users ADD COLUMN share_from TEXT;

CREATE TABLE results (
  student_id TEXT NOT NULL REFERENCES users (id),
  -- the attempt's own id on the device: sending it twice stores it once
  id TEXT NOT NULL,
  exp TEXT NOT NULL,
  finished_at TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('practice', 'exam')),
  -- JSON: skill -> 0..1
  scores TEXT NOT NULL,
  PRIMARY KEY (student_id, id)
);

CREATE TABLE feedback (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users (id),
  teacher_id TEXT NOT NULL REFERENCES users (id),
  -- both are asked for: what went well, and one thing to do next
  good TEXT NOT NULL,
  next TEXT NOT NULL,
  created_at TEXT NOT NULL,
  seen INTEGER NOT NULL DEFAULT 0,
  -- the student showed it to the admin
  reported INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX feedback_student ON feedback (student_id, created_at);
