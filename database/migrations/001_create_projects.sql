-- Projects table
CREATE TABLE IF NOT EXISTS projects (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  folder_path  TEXT NOT NULL,
  type         TEXT NOT NULL CHECK(type IN ('webapp', 'desktop', 'mobile', 'api', 'library')),
  github_url   TEXT,
  is_on_github INTEGER DEFAULT 0,
  github_data  TEXT,
  is_hosted    INTEGER DEFAULT 0,
  hosted_url   TEXT,
  tech_stack   TEXT,
  last_health  TEXT,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
