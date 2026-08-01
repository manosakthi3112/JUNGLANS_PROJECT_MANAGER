import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import log from 'electron-log';


let dbPath: string = '';

/**
 * Wrapper around sql.js to provide a better-sqlite3-compatible API.
 * sql.js is a pure WASM SQLite — no native compilation needed.
 */
class DatabaseWrapper {
  private db: SqlJsDatabase;

  constructor(database: SqlJsDatabase) {
    this.db = database;
  }

  prepare(sql: string): StatementWrapper {
    return new StatementWrapper(this.db, sql);
  }

  exec(sql: string): void {
    this.db.exec(sql);
    this.save();
  }

  pragma(pragma: string): void {
    try {
      this.db.exec(`PRAGMA ${pragma}`);
    } catch {
      // Some pragmas may not be supported in WASM
    }
  }

  close(): void {
    this.save();
    this.db.close();
  }

  save(): void {
    if (dbPath) {
      try {
        const data = this.db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(dbPath, buffer);
      } catch (e) {
        log.error('[DB] Failed to save database:', e);
      }
    }
  }

  getRawDb(): SqlJsDatabase {
    return this.db;
  }
}

class StatementWrapper {
  private db: SqlJsDatabase;
  private sql: string;

  constructor(db: SqlJsDatabase, sql: string) {
    this.db = db;
    this.sql = sql;
  }

  run(...params: (number | string | Uint8Array | null)[]): void {
    this.db.run(this.sql, params);
    // Auto-save after writes
    if (dbPath) {
      try {
        const data = this.db.export();
        fs.writeFileSync(dbPath, Buffer.from(data));
      } catch (e) {
        log.error('[DB] Failed to save after run:', e);
      }
    }
  }

  get(...params: (number | string | Uint8Array | null)[]): Record<string, number | string | Uint8Array | null> | undefined {
    const stmt = this.db.prepare(this.sql);
    if (params.length > 0) {
      stmt.bind(params);
    }
    if (stmt.step()) {
      const result = stmt.getAsObject();
      stmt.free();
      return result;
    }
    stmt.free();
    return undefined;
  }

  all(...params: (number | string | Uint8Array | null)[]): Record<string, number | string | Uint8Array | null>[] {
    const results: Record<string, number | string | Uint8Array | null>[] = [];
    const stmt = this.db.prepare(this.sql);
    if (params.length > 0) {
      stmt.bind(params);
    }
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  }
}

let wrapper: DatabaseWrapper | null = null;

export async function initDatabase(): Promise<DatabaseWrapper> {
  if (wrapper) return wrapper;

  const userDataPath = app.getPath('userData');
  dbPath = path.join(userDataPath, 'project-manager.db');

  log.info(`[DB] Opening database at: ${dbPath}`);

  const SQL = await initSqlJs();

  let database: SqlJsDatabase;

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    database = new SQL.Database(fileBuffer);
    log.info('[DB] Loaded existing database');
  } else {
    database = new SQL.Database();
    log.info('[DB] Created new database');
  }

  wrapper = new DatabaseWrapper(database);

  // Enable foreign keys
  wrapper.pragma('foreign_keys = ON');

  // Run migrations
  runMigrations(wrapper);

  log.info('[DB] Database initialized successfully');
  return wrapper;
}

export function getDatabase(): DatabaseWrapper {
  if (!wrapper) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return wrapper;
}

function runMigrations(database: DatabaseWrapper): void {
  // Create migrations tracking table
  database.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL
    );
  `);

  const migrations = [
    {
      name: '001_create_projects.sql',
      sql: `
        CREATE TABLE IF NOT EXISTS projects (
          id           TEXT PRIMARY KEY,
          name         TEXT NOT NULL,
          folder_path  TEXT NOT NULL,
          type         TEXT NOT NULL,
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
      `,
    },
    {
      name: '002_create_health_logs.sql',
      sql: `
        CREATE TABLE IF NOT EXISTS health_logs (
          id              TEXT PRIMARY KEY,
          project_id      TEXT NOT NULL,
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
      `,
    },
    {
      name: '003_create_documents.sql',
      sql: `
        CREATE TABLE IF NOT EXISTS documents (
          id              TEXT PRIMARY KEY,
          project_id      TEXT NOT NULL,
          file_path       TEXT NOT NULL,
          file_name       TEXT NOT NULL,
          doc_type        TEXT,
          is_ai_generated INTEGER DEFAULT 0,
          created_at      TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_documents_project ON documents(project_id);
      `,
    },
    {
      name: '004_create_activity_logs.sql',
      sql: `
        CREATE TABLE IF NOT EXISTS activity_logs (
          id           TEXT PRIMARY KEY,
          date         TEXT NOT NULL,
          in_time      TEXT,
          out_time     TEXT,
          description  TEXT NOT NULL,
          status       TEXT NOT NULL,
          project_id   TEXT,
          created_at   TEXT NOT NULL,
          updated_at   TEXT NOT NULL,
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
        );
        CREATE INDEX IF NOT EXISTS idx_activity_logs_date ON activity_logs(date);
      `,
    },
    {
      name: '005_add_project_status_and_team_members.sql',
      sql: `
        -- Add status to projects table
        ALTER TABLE projects ADD COLUMN status TEXT DEFAULT 'active';

        -- Create team members table
        CREATE TABLE IF NOT EXISTS team_members (
          id         TEXT PRIMARY KEY,
          name       TEXT NOT NULL,
          role       TEXT NOT NULL,
          email      TEXT,
          avatar     TEXT,
          is_active  INTEGER DEFAULT 1,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        -- Link activity_logs to team_members
        ALTER TABLE activity_logs ADD COLUMN member_id TEXT REFERENCES team_members(id) ON DELETE SET NULL;
      `,
    },
    {
      name: '006_create_notifications.sql',
      sql: `
        CREATE TABLE IF NOT EXISTS notifications (
          id          TEXT PRIMARY KEY,
          category    TEXT NOT NULL,
          type        TEXT NOT NULL,
          title       TEXT NOT NULL,
          message     TEXT NOT NULL,
          priority    TEXT NOT NULL,
          is_read     INTEGER DEFAULT 0,
          project_id  TEXT,
          created_at  TEXT NOT NULL,
          metadata    TEXT,
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_notifications_category ON notifications(category);
        CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
        CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at);
      `,
    },
    {
      name: '007_create_milestones_and_timelines.sql',
      sql: `
        -- Add planning columns to projects table
        ALTER TABLE projects ADD COLUMN start_date TEXT;
        ALTER TABLE projects ADD COLUMN expected_end_date TEXT;
        ALTER TABLE projects ADD COLUMN actual_end_date TEXT;
        ALTER TABLE projects ADD COLUMN current_phase TEXT DEFAULT 'planning';
        ALTER TABLE projects ADD COLUMN health_indicator TEXT DEFAULT 'on-track';

        -- Create milestones table
        CREATE TABLE IF NOT EXISTS milestones (
          id                     TEXT PRIMARY KEY,
          project_id             TEXT NOT NULL,
          name                   TEXT NOT NULL,
          description            TEXT,
          start_date             TEXT NOT NULL,
          target_date            TEXT NOT NULL,
          completion_date        TEXT,
          status                 TEXT NOT NULL DEFAULT 'pending',
          progress               INTEGER NOT NULL DEFAULT 0,
          phase                  TEXT NOT NULL DEFAULT 'planning',
          responsible_member_id  TEXT,
          created_at             TEXT NOT NULL,
          updated_at             TEXT NOT NULL,
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
          FOREIGN KEY (responsible_member_id) REFERENCES team_members(id) ON DELETE SET NULL
        );

        -- Create milestone dependencies table
        CREATE TABLE IF NOT EXISTS milestone_dependencies (
          milestone_id           TEXT NOT NULL,
          depends_on_id          TEXT NOT NULL,
          PRIMARY KEY (milestone_id, depends_on_id),
          FOREIGN KEY (milestone_id) REFERENCES milestones(id) ON DELETE CASCADE,
          FOREIGN KEY (depends_on_id) REFERENCES milestones(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_milestones_project ON milestones(project_id);
      `,
    },
    {
      name: '008_project_classification.sql',
      sql: `
        -- Add primary_category and tags columns to projects table
        ALTER TABLE projects ADD COLUMN primary_category TEXT;
        ALTER TABLE projects ADD COLUMN tags TEXT DEFAULT '[]';

        -- Map existing projects to new primary categories based on their type
        UPDATE projects SET primary_category = 'Web Application' WHERE type = 'webapp';
        UPDATE projects SET primary_category = 'Desktop Application' WHERE type = 'desktop';
        UPDATE projects SET primary_category = 'Mobile Application' WHERE type = 'mobile';
        UPDATE projects SET primary_category = 'Backend & Cloud Service' WHERE type = 'api';
        UPDATE projects SET primary_category = 'Embedded & Specialized Systems' WHERE type = 'library';
        UPDATE projects SET primary_category = 'Web Application' WHERE primary_category IS NULL;
      `,
    },
    {
      name: '009_advanced_planning.sql',
      sql: `
        ALTER TABLE projects ADD COLUMN estimated_hours INTEGER;
        ALTER TABLE projects ADD COLUMN priority TEXT;
        ALTER TABLE projects ADD COLUMN progress_percentage INTEGER;
        ALTER TABLE projects ADD COLUMN completion_forecast TEXT;
        ALTER TABLE projects ADD COLUMN custom_phases TEXT;

        ALTER TABLE milestones ADD COLUMN notes TEXT;
        ALTER TABLE milestones ADD COLUMN workflow_status TEXT DEFAULT 'Backlog';
        ALTER TABLE milestones ADD COLUMN priority TEXT;
      `,
    },
    {
      name: '010_remove_dummy_data.sql',
      sql: `
        DELETE FROM milestone_dependencies WHERE milestone_id IN (SELECT id FROM milestones WHERE project_id IN ('p_1', 'p_2', 'p_3'));
        DELETE FROM milestones WHERE project_id IN ('p_1', 'p_2', 'p_3');
        DELETE FROM notifications WHERE project_id IN ('p_1', 'p_2', 'p_3') OR id IN ('n_1', 'n_2', 'n_3', 'n_4', 'n_5');
        DELETE FROM activity_logs WHERE project_id IN ('p_1', 'p_2', 'p_3') OR member_id IN ('tm_1', 'tm_2', 'tm_3', 'tm_4') OR id = 'holiday_seed';
        DELETE FROM team_members WHERE id IN ('tm_1', 'tm_2', 'tm_3', 'tm_4');
        DELETE FROM projects WHERE id IN ('p_1', 'p_2', 'p_3');
      `,
    },
    {
      name: '011_add_archived_to_projects.sql',
      sql: `
        ALTER TABLE projects ADD COLUMN archived INTEGER DEFAULT 0;
        CREATE INDEX IF NOT EXISTS idx_projects_archived ON projects(archived);
      `,
    },
    {
      name: '012_create_project_templates.sql',
      sql: `
        CREATE TABLE IF NOT EXISTS project_templates (
          id                TEXT PRIMARY KEY,
          name              TEXT NOT NULL,
          description       TEXT,
          type              TEXT NOT NULL,
          primary_category  TEXT NOT NULL,
          tags              TEXT DEFAULT '[]',
          tech_stack        TEXT DEFAULT '[]',
          milestones        TEXT DEFAULT '[]',
          created_at        TEXT NOT NULL,
          updated_at        TEXT NOT NULL
        );
      `,
    },
    {
      name: '013_create_project_notes.sql',
      sql: `
        CREATE TABLE IF NOT EXISTS project_notes (
          id          TEXT PRIMARY KEY,
          project_id  TEXT NOT NULL UNIQUE,
          content     TEXT NOT NULL DEFAULT '',
          created_at  TEXT NOT NULL,
          updated_at  TEXT NOT NULL,
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_project_notes_project ON project_notes(project_id);
      `,
    },
  ];

  // Get applied migrations
  const applied = database
    .prepare('SELECT name FROM _migrations')
    .all()
    .map((row: Record<string, number | string | Uint8Array | null>) => row.name);

  for (const migration of migrations) {
    if (applied.includes(migration.name)) continue;
    log.info(`[DB] Applying migration: ${migration.name}`);
    database.exec(migration.sql);
    database
      .prepare('INSERT INTO _migrations (name, applied_at) VALUES (?, ?)')
      .run(migration.name, new Date().toISOString());
  }

  // Seed default team members if empty
  try {
    const memberCount = database.prepare('SELECT COUNT(*) as count FROM team_members').get() as { count: number };
    if (false) {
      log.info('[DB] Seeding default team members...');
      const now = new Date().toISOString();
      const defaults = [
        { id: 'tm_1', name: 'John Doe', role: 'Project Manager', email: 'john@example.com', avatar: 'indigo' },
        { id: 'tm_2', name: 'Jane Smith', role: 'Senior Developer', email: 'jane@example.com', avatar: 'emerald' },
        { id: 'tm_3', name: 'Mike Ross', role: 'Developer', email: 'mike@example.com', avatar: 'blue' },
        { id: 'tm_4', name: 'Rachel Zane', role: 'QA Engineer', email: 'rachel@example.com', avatar: 'purple' },
      ];
      for (const member of defaults) {
        database.prepare(`
          INSERT INTO team_members (id, name, role, email, avatar, is_active, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, 1, ?, ?)
        `).run(member.id, member.name, member.role, member.email, member.avatar, now, now);
      }
      log.info('[DB] Seeded 4 default team members.');
    }
  } catch (e: unknown) {
    if (e instanceof Error) {
      log.error('[DB] Error:', e.message);
    } else {
      log.error('[DB] Unknown error:', e);
    }
  }

  // Seed default projects if empty
  try {
    const projectCount = database.prepare('SELECT COUNT(*) as count FROM projects').get() as { count: number };
    if (false) {
      log.info('[DB] Seeding default projects...');
      const now = new Date().toISOString();
      const projectSeeds = [
        {
          id: 'p_1',
          name: 'WhatsApp Pro',
          folder_path: 'C:/Users/manos/Videos/PROJECT_MANAGEMENT/mock_projects/whatsapp-pro',
          type: 'webapp',
          github_url: 'https://github.com/manos/whatsapp-pro',
          is_on_github: 1,
          github_data: JSON.stringify({ name: 'whatsapp-pro', stargazers_count: 42, open_issues_count: 3, pushed_at: now }),
          is_hosted: 1,
          hosted_url: 'https://whatsapp-pro.vercel.app',
          tech_stack: JSON.stringify(['React', 'TypeScript', 'TailwindCSS', 'Vite']),
          status: 'active',
          last_health: JSON.stringify({ url: 'https://whatsapp-pro.vercel.app', statusCode: 200, responseTime: 120, isUp: true, checkedAt: now })
        },
        {
          id: 'p_2',
          name: 'Analytics Gateway',
          folder_path: 'C:/Users/manos/Videos/PROJECT_MANAGEMENT/mock_projects/analytics-gateway',
          type: 'api',
          github_url: 'https://github.com/manos/analytics-gateway',
          is_on_github: 1,
          github_data: JSON.stringify({ name: 'analytics-gateway', stargazers_count: 15, open_issues_count: 0, pushed_at: now }),
          is_hosted: 1,
          hosted_url: 'https://api.analytics-gateway.com/health',
          tech_stack: JSON.stringify(['NodeJS', 'Express', 'SQLite', 'Docker']),
          status: 'completed',
          last_health: JSON.stringify({ url: 'https://api.analytics-gateway.com/health', statusCode: 200, responseTime: 85, isUp: true, checkedAt: now })
        },
        {
          id: 'p_3',
          name: 'Profile Manager',
          folder_path: 'C:/Users/manos/Videos/PROJECT_MANAGEMENT/mock_projects/profile-manager',
          type: 'desktop',
          github_url: null,
          is_on_github: 0,
          github_data: null,
          is_hosted: 0,
          hosted_url: null,
          tech_stack: JSON.stringify(['Electron', 'React', 'TypeScript', 'Webpack']),
          status: 'on-hold',
          last_health: null
        }
      ];

      for (const p of projectSeeds) {
        // Ensure folder path exists so validation doesn't fail
        try {
          if (!fs.existsSync(p.folder_path)) {
            fs.mkdirSync(p.folder_path, { recursive: true });
          }
          const indexFile = path.join(p.folder_path, 'index.tsx');
          const packageFile = path.join(p.folder_path, 'package.json');
          if (!fs.existsSync(indexFile)) {
            fs.writeFileSync(indexFile, '// Mock file\n', 'utf-8');
          }
          if (!fs.existsSync(packageFile)) {
            fs.writeFileSync(packageFile, '{"name": "mock"}', 'utf-8');
          }
        } catch (dirErr) {
          log.warn('[DB] Failed to create mock directory:', dirErr);
        }

        database.prepare(`
          INSERT INTO projects (id, name, folder_path, type, github_url, is_on_github, github_data, is_hosted, hosted_url, tech_stack, last_health, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          p.id,
          p.name,
          p.folder_path,
          p.type,
          p.github_url,
          p.is_on_github,
          p.github_data,
          p.is_hosted,
          p.hosted_url,
          p.tech_stack,
          p.last_health,
          p.status,
          now,
          now
        );
      }
      log.info('[DB] Seeded 3 default projects.');
    }
  } catch (e: unknown) {
    if (e instanceof Error) {
      log.error('[DB] Seeding projects failed:', e.message);
    } else {
      log.error('[DB] Seeding projects failed:', e);
    }
  }

  // Seed default activity logs if empty
  try {
    const logCount = database.prepare('SELECT COUNT(*) as count FROM activity_logs').get() as { count: number };
    if (false) {
      log.info('[DB] Seeding default activity logs...');
      const now = new Date();
      const seedStatements: { sql: string; params: (number | string | Uint8Array | null)[] }[] = [];

      // Generate logs for the last 30 days
      const members = ['tm_1', 'tm_2', 'tm_3', 'tm_4'];
      const projects = ['p_1', 'p_2', 'p_1', 'p_3']; // project mapping for members
      
      const p1Descriptions = [
        'Implemented core navigation structure and tab layouts',
        'Configured Tailwind CSS design tokens and custom utility classes',
        'Designed glassmorphic card component for project status',
        'Integrated recharts for visual analytics rendering',
        'Debugged React rendering loops in timesheet page',
        'Optimized bundle size by lazy loading modal overlays',
        'Implemented manual refresh trigger on details header',
        'Conducted regression testing on project list UI elements',
      ];

      const p2Descriptions = [
        'Configured Express server and registered IPC routing channels',
        'Created SQLite schema migrations and tracking tables',
        'Wrote helper wrapper to make sql.js support better-sqlite3 API',
        'Designed authentication controllers and CORS configurations',
        'Wrote integration tests for database services',
        'Configured github api connector and rate limit buffers',
        'Optimized SQL query indexes for activity logs query',
      ];

      const p3Descriptions = [
        'Initialized Electron main process and preload script hooks',
        'Configured window creation parameter presets',
        'Set up communication bridge via contextBridge',
        'Reviewed technical design documents and architectural layouts',
        'Wrote developer onboarding guide markdown file',
      ];

      for (let i = 30; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(now.getDate() - i);
        const dayOfWeek = date.getDay(); // 0 = Sun, 6 = Sat
        const dateStr = date.toISOString().split('T')[0];

        // Skip weekends for general logs (except occasional weekend work)
        if (dayOfWeek === 0 || dayOfWeek === 6) {
          continue;
        }

        // Loop over each member
        members.forEach((mId, mIdx) => {
          // 8% chance of being on leave
          const isLeave = Math.random() < 0.08;
          const projId = projects[mIdx];
          
          let status: 'working' | 'leave' = 'working';
          let inTime: string | null = '09:00';
          // randomize out time between 17:00 and 18:30
          const outTimes = ['17:00', '17:30', '18:00', '18:15', '18:30'];
          let outTime: string | null = outTimes[Math.floor(Math.random() * outTimes.length)];
          let desc = '';

          if (isLeave) {
            status = 'leave';
            inTime = null;
            outTime = null;
            desc = Math.random() > 0.5 ? 'Vacation / Annual Leave' : 'Medical Appointment / Sick Leave';
          } else {
            // Pick description based on project
            if (projId === 'p_1') {
              desc = p1Descriptions[Math.floor(Math.random() * p1Descriptions.length)];
            } else if (projId === 'p_2') {
              desc = p2Descriptions[Math.floor(Math.random() * p2Descriptions.length)];
            } else {
              desc = p3Descriptions[Math.floor(Math.random() * p3Descriptions.length)];
            }
          }

          const logId = `al_seed_${i}_${mId}`;
          const logNow = new Date().toISOString();

          seedStatements.push({
            sql: `
              INSERT INTO activity_logs (id, date, in_time, out_time, description, status, project_id, member_id, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            params: [logId, dateStr, inTime, outTime, desc, status, projId, mId, logNow, logNow]
          });
        });
        
        // Also add a system holiday check
        if (i === 15) { // Seed one common holiday 15 days ago
          const holidayId = `holiday_seed`;
          const logNow = new Date().toISOString();
          seedStatements.push({
            sql: `
              INSERT INTO activity_logs (id, date, in_time, out_time, description, status, project_id, member_id, created_at, updated_at)
              VALUES (?, ?, null, null, 'Public Holiday', 'holiday', null, null, ?, ?)
            `,
            params: [holidayId, dateStr, logNow, logNow]
          });
        }
      }

      // Execute all inserts sequentially
      for (const stmt of seedStatements) {
        database.prepare(stmt.sql).run(...stmt.params);
      }
      log.info(`[DB] Seeded ${seedStatements.length} activity logs.`);
    }
  } catch (e: unknown) {
    if (e instanceof Error) {
      log.error('[DB] Seeding activity logs failed:', e.message);
    } else {
      log.error('[DB] Seeding activity logs failed:', e);
    }
  }

  // Seed default notifications if empty
  try {
    const notifyCount = database.prepare('SELECT COUNT(*) as count FROM notifications').get() as { count: number };
    if (false) {
      log.info('[DB] Seeding default notifications...');
      const now = new Date();
      const notifySeeds = [
        {
          id: 'n_1',
          category: 'system',
          type: 'downtime',
          title: 'Downtime Alert: WhatsApp Pro',
          message: 'The hosted endpoint https://whatsapp-pro.vercel.app returned 502 Bad Gateway during periodic ping.',
          priority: 'critical',
          project_id: 'p_1',
          created_at: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
          metadata: JSON.stringify({ url: 'https://whatsapp-pro.vercel.app', statusCode: 502 })
        },
        {
          id: 'n_2',
          category: 'github',
          type: 'pushed',
          title: 'New GitHub Activity: WhatsApp Pro',
          message: 'Branch "main" was updated by senior developer Jane Smith with 4 new commits.',
          priority: 'medium',
          project_id: 'p_1',
          created_at: new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
          metadata: JSON.stringify({ defaultBranch: 'main', commitCount: 4 })
        },
        {
          id: 'n_3',
          category: 'system',
          type: 'ssl_expiry_warning',
          title: 'SSL Certificate Expiring: Analytics Gateway',
          message: 'The SSL certificate for https://api.analytics-gateway.com expires in 8 days. Please renew soon.',
          priority: 'high',
          project_id: 'p_2',
          created_at: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
          metadata: JSON.stringify({ url: 'https://api.analytics-gateway.com/health', daysRemaining: 8 })
        },
        {
          id: 'n_4',
          category: 'user',
          type: 'daily_reminder',
          title: 'Daily Activity Reminder',
          message: 'Don\'t forget to log your work activities and hours for today before clocking out.',
          priority: 'low',
          project_id: null,
          created_at: new Date(now.getTime() - 18 * 60 * 60 * 1000).toISOString(), // 18 hours ago
          metadata: null
        },
        {
          id: 'n_5',
          category: 'github',
          type: 'issue_created',
          title: 'New Issue Opened: Analytics Gateway',
          message: 'Issue #18 "CORS error on local connection" was opened by external contributor.',
          priority: 'medium',
          project_id: 'p_2',
          created_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
          metadata: JSON.stringify({ issueNumber: 18 })
        }
      ];

      for (const n of notifySeeds) {
        database.prepare(`
          INSERT INTO notifications (id, category, type, title, message, priority, is_read, project_id, created_at, metadata)
          VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
        `).run(n.id, n.category, n.type, n.title, n.message, n.priority, n.project_id, n.created_at, n.metadata);
      }
      log.info('[DB] Seeded 5 default notifications.');
    }
  } catch (e: unknown) {
    if (e instanceof Error) {
      log.error('[DB] Seeding notifications failed:', e.message);
    } else {
      log.error('[DB] Seeding notifications failed:', e);
    }
  }

  // Seed default milestones if empty
  try {
    const milestoneCount = database.prepare('SELECT COUNT(*) as count FROM milestones').get() as { count: number };
    if (false) {
      log.info('[DB] Seeding default milestones and project planning dates...');
      const now = new Date().toISOString();

      // 1. Update project planning dates
      database.prepare(`
        UPDATE projects SET start_date = '2026-05-01', expected_end_date = '2026-07-15', current_phase = 'execution', health_indicator = 'on-track' WHERE id = 'p_1'
      `).run();
      database.prepare(`
        UPDATE projects SET start_date = '2026-04-01', expected_end_date = '2026-05-15', actual_end_date = '2026-05-14', current_phase = 'closing', health_indicator = 'on-track' WHERE id = 'p_2'
      `).run();
      database.prepare(`
        UPDATE projects SET start_date = '2026-05-10', expected_end_date = '2026-06-30', current_phase = 'initiation', health_indicator = 'at-risk' WHERE id = 'p_3'
      `).run();

      // 2. Insert milestones
      const milestones = [
        // p_1 WhatsApp Pro Milestones
        { id: 'm_1_1', project_id: 'p_1', name: 'Project Kickoff & Requirements Specification', description: 'Kickoff meeting with stakeholders, documentation of API contracts and requirements.', start_date: '2026-05-01', target_date: '2026-05-05', completion_date: '2026-05-05', status: 'completed', progress: 100, phase: 'initiation', responsible_member_id: 'tm_1' },
        { id: 'm_1_2', project_id: 'p_1', name: 'Database Architecture & Backend Setup', description: 'Design SQLite relational schema and launch dev database instance.', start_date: '2026-05-06', target_date: '2026-05-15', completion_date: '2026-05-14', status: 'completed', progress: 100, phase: 'planning', responsible_member_id: 'tm_2' },
        { id: 'm_1_3', project_id: 'p_1', name: 'Core Chat UI Development', description: 'Build component tree for chat bubbles, sidebar list, and screen responsiveness.', start_date: '2026-05-16', target_date: '2026-06-10', completion_date: null, status: 'pending', progress: 60, phase: 'execution', responsible_member_id: 'tm_3' },
        { id: 'm_1_4', project_id: 'p_1', name: 'Push Notifications & Offline Support', description: 'Integrate browser service workers and push notifications trigger hooks.', start_date: '2026-06-05', target_date: '2026-06-25', completion_date: null, status: 'pending', progress: 0, phase: 'execution', responsible_member_id: 'tm_2' },
        { id: 'm_1_5', project_id: 'p_1', name: 'QA Validation & User Testing', description: 'Manual end-to-end regression testing and fixing performance bottlenecks.', start_date: '2026-06-26', target_date: '2026-07-10', completion_date: null, status: 'pending', progress: 0, phase: 'monitoring', responsible_member_id: 'tm_4' },

        // p_2 Analytics Gateway Milestones
        { id: 'm_2_1', project_id: 'p_2', name: 'API Schema Design & Endpoint Mapping', description: 'Establish data formats, headers, and rate limiting thresholds.', start_date: '2026-04-01', target_date: '2026-04-10', completion_date: '2026-04-09', status: 'completed', progress: 100, phase: 'planning', responsible_member_id: 'tm_2' },
        { id: 'm_2_2', project_id: 'p_2', name: 'Gateway Routing & Rate Limiting', description: 'Configure reverse proxy routes and implement token bucket rate limiter.', start_date: '2026-04-11', target_date: '2026-05-01', completion_date: '2026-04-30', status: 'completed', progress: 100, phase: 'execution', responsible_member_id: 'tm_3' },
        { id: 'm_2_3', project_id: 'p_2', name: 'Production Deployment & Monitoring Setup', description: 'Deploy docker containers to AWS ECS and configure CloudWatch metrics dashboards.', start_date: '2026-05-02', target_date: '2026-05-15', completion_date: '2026-05-14', status: 'completed', progress: 100, phase: 'closing', responsible_member_id: 'tm_1' },

        // p_3 Profile Manager Milestones (On Hold & Delayed)
        { id: 'm_3_1', project_id: 'p_3', name: 'UI Mockups & Design Approval', description: 'Create Figma interactive designs and obtain client signature.', start_date: '2026-05-10', target_date: '2026-05-20', completion_date: null, status: 'delayed', progress: 40, phase: 'initiation', responsible_member_id: 'tm_1' },
        { id: 'm_3_2', project_id: 'p_3', name: 'Local Storage Database Migration', description: 'Implement migration schemas and write data adapters.', start_date: '2026-05-21', target_date: '2026-06-05', completion_date: null, status: 'pending', progress: 0, phase: 'planning', responsible_member_id: 'tm_3' }
      ];

      for (const m of milestones) {
        database.prepare(`
          INSERT INTO milestones (id, project_id, name, description, start_date, target_date, completion_date, status, progress, phase, responsible_member_id, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(m.id, m.project_id, m.name, m.description, m.start_date, m.target_date, m.completion_date, m.status, m.progress, m.phase, m.responsible_member_id, now, now);
      }

      // 3. Insert milestone dependencies
      const dependencies = [
        { milestone_id: 'm_1_2', depends_on_id: 'm_1_1' },
        { milestone_id: 'm_1_3', depends_on_id: 'm_1_2' },
        { milestone_id: 'm_1_4', depends_on_id: 'm_1_3' },
        { milestone_id: 'm_1_5', depends_on_id: 'm_1_4' },
        { milestone_id: 'm_2_2', depends_on_id: 'm_2_1' },
        { milestone_id: 'm_2_3', depends_on_id: 'm_2_2' },
        { milestone_id: 'm_3_2', depends_on_id: 'm_3_1' }
      ];

      for (const d of dependencies) {
        database.prepare(`
          INSERT INTO milestone_dependencies (milestone_id, depends_on_id)
          VALUES (?, ?)
        `).run(d.milestone_id, d.depends_on_id);
      }

      log.info('[DB] Seeded milestones and dependencies.');
    }
  } catch (e: unknown) {
    if (e instanceof Error) {
      log.error('[DB] Seeding milestones failed:', e.message);
    } else {
      log.error('[DB] Seeding milestones failed:', e);
    }
  }
}

export function closeDatabase(): void {
  if (wrapper) {
    wrapper.close();
    wrapper = null;
    log.info('[DB] Database closed');
  }
}
