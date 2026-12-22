-- For the admin's dashboard (D81): settings of the whole board, and when somebody last signed in.
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
-- the day only: enough to see that a teacher still looks after the class
ALTER TABLE users ADD COLUMN last_day TEXT;
