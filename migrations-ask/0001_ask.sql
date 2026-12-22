-- "Ask a teacher" (D77): accounts for admin, teachers and students, one class per teacher, and the
-- moderated question board. No email or real name of a student is asked for or stored.
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
  username TEXT NOT NULL,
  -- the username as compared: lower case, no joiners
  username_key TEXT NOT NULL UNIQUE,
  secret TEXT NOT NULL,
  -- teacher: pending until the admin accepts; student: always active (the class decides)
  status TEXT NOT NULL CHECK (status IN ('pending', 'active', 'blocked')),
  created_at TEXT NOT NULL,
  -- teacher: what the admin needs to check who this is
  full_name TEXT,
  school TEXT,
  contact TEXT,
  -- student: at most one class
  teacher_id TEXT REFERENCES users (id),
  class_status TEXT CHECK (class_status IN ('pending', 'active')),
  under16 INTEGER NOT NULL DEFAULT 0,
  -- when the teacher confirmed that a parent or guardian agreed (needed when under16)
  consent_at TEXT
);
CREATE INDEX users_teacher ON users (teacher_id);

CREATE TABLE classes (
  teacher_id TEXT PRIMARY KEY REFERENCES users (id),
  code TEXT NOT NULL UNIQUE
);

CREATE TABLE sessions (
  -- SHA-256 of the cookie's token: a copy of the table does not open a session
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id),
  expires_at TEXT NOT NULL
);
CREATE INDEX sessions_user ON sessions (user_id);

-- wrong sign-ins in a row, by username (no IP address is kept)
CREATE TABLE tries (
  key TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  until TEXT NOT NULL
);

CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  -- null once the student has deleted the account
  author_id TEXT REFERENCES users (id),
  teacher_id TEXT NOT NULL REFERENCES users (id),
  exp TEXT NOT NULL,
  stage TEXT,
  step INTEGER,
  -- as the student wrote it: seen by the student, the class teacher and the admin only
  text TEXT NOT NULL,
  -- as published (the teacher may shorten it or take out personal details)
  public_text TEXT,
  answer TEXT,
  status TEXT NOT NULL CHECK (status IN ('waiting', 'published', 'declined', 'hidden', 'removed')),
  decline_reason TEXT,
  urgent INTEGER NOT NULL DEFAULT 0,
  -- a report no longer hides it: an adult has looked at it again
  checked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  answered_at TEXT
);
CREATE INDEX questions_board ON questions (exp, status);
CREATE INDEX questions_teacher ON questions (teacher_id, status);
CREATE INDEX questions_author ON questions (author_id);

CREATE TABLE votes (
  question_id TEXT NOT NULL REFERENCES questions (id),
  user_id TEXT NOT NULL REFERENCES users (id),
  PRIMARY KEY (question_id, user_id)
);

CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  question_id TEXT NOT NULL REFERENCES questions (id),
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL,
  open INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX reports_question ON reports (question_id, open);

-- every action of a teacher or the admin; ids only, so a deleted student leaves no name here
CREATE TABLE audit (
  n INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT,
  detail TEXT
);
