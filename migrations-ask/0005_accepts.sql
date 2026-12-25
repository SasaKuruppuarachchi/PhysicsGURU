-- A teacher the admin lets accept or reject new teachers (D93). Only the admin sets it.
ALTER TABLE users ADD COLUMN can_accept INTEGER NOT NULL DEFAULT 0;
