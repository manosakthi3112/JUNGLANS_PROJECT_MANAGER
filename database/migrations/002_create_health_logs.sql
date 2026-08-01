-- Health logs table
CREATE TABLE IF NOT EXISTS health_logs (
  id              TEXT PRIMARY KEY,
  project_id      TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  url             TEXT NOT NULL,
  status_code     INTEGER,
  response_time   INTEGER,
  ssl_valid       INTEGER,
  ssl_expiry      TEXT,
  is_up           INTEGER DEFAULT 1,
  checked_at      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_health_logs_project ON health_logs(project_id);
CREATE INDEX IF NOT EXISTS idx_health_logs_checked ON health_logs(checked_at);
