-- Tester reports from the 🐞 button (Phase 0 human tests, D64). One row per report; `report` is
-- the whole JSON as sent, the other columns are copies for quick queries.
CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  received_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  kind TEXT NOT NULL,
  text TEXT NOT NULL,
  nickname TEXT,
  app_version TEXT NOT NULL,
  lang TEXT NOT NULL,
  screen TEXT NOT NULL,
  exp TEXT,
  stage TEXT,
  report TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_received ON feedback (received_at);
