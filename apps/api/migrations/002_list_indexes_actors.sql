-- 002: keep list screens fast as history grows, and record who did what.
-- ALTER TABLE ADD COLUMN is used so existing rows are kept untouched (actors stay NULL for them).

-- Requisitions are the only table that grows with history: page and filter them by index.
-- idx_req_status is replaced by (status, created_at), which also serves status-only lookups.
DROP INDEX IF EXISTS idx_req_status;
CREATE INDEX IF NOT EXISTS idx_req_status_created ON requisitions(status, created_at);
CREATE INDEX IF NOT EXISTS idx_req_created ON requisitions(created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- Actor fields on each requisition.
ALTER TABLE requisitions ADD COLUMN created_by TEXT REFERENCES users(id);
ALTER TABLE requisitions ADD COLUMN approved_by TEXT REFERENCES users(id);
ALTER TABLE requisitions ADD COLUMN approved_at TEXT;
ALTER TABLE requisitions ADD COLUMN rejected_by TEXT REFERENCES users(id);
ALTER TABLE requisitions ADD COLUMN rejected_at TEXT;
ALTER TABLE requisitions ADD COLUMN issued_by TEXT REFERENCES users(id);
ALTER TABLE requisitions ADD COLUMN issued_at TEXT;

-- Accounts are deactivated instead of deleted, so history keeps its actors.
ALTER TABLE users ADD COLUMN disabled INTEGER NOT NULL DEFAULT 0;

-- Append-only trail of business actions (who, what, when). Never updated or deleted by the app.
CREATE TABLE IF NOT EXISTS audit_log (
  id          INTEGER PRIMARY KEY,
  at          TEXT NOT NULL DEFAULT (datetime('now')),
  user_id     TEXT REFERENCES users(id),
  action      TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  detail      TEXT
);

CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_at ON audit_log(at);

-- Small key/value store for facts about this database (for example: contains demo data).
CREATE TABLE IF NOT EXISTS app_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
