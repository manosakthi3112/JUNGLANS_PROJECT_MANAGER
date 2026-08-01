CREATE TABLE IF NOT EXISTS activity_logs (
  id           TEXT PRIMARY KEY,
  date         TEXT NOT NULL,
  in_time      TEXT,
  out_time     TEXT,
  description  TEXT NOT NULL,
  status       TEXT NOT NULL, -- 'working', 'holiday', 'leave'
  project_id   TEXT, -- Optional link to a project
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_activity_logs_date ON activity_logs(date);
