-- Add status to projects table
ALTER TABLE projects ADD COLUMN status TEXT DEFAULT 'active';

-- Create team members table
CREATE TABLE IF NOT EXISTS team_members (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  role       TEXT NOT NULL,
  email      TEXT,
  avatar     TEXT, -- color or initial
  is_active  INTEGER DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Link activity_logs to team_members
ALTER TABLE activity_logs ADD COLUMN member_id TEXT REFERENCES team_members(id) ON DELETE SET NULL;
