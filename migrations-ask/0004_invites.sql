-- One-time invite codes for students under 16 (D90): the teacher makes one after a parent's written
-- consent is in hand. A student under 16 cannot sign up without it, so nothing about a child is
-- stored before the consent. The row goes when the code is used.
CREATE TABLE invites (
  code TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES users (id),
  -- when the teacher confirmed the consent: copied to the student's account
  consent_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX invites_teacher ON invites (teacher_id);
