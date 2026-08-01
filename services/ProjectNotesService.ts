import { getDatabase } from '../database/db';

export interface ProjectNote {
  id: string;
  projectId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export const ProjectNotesService = {
  get(projectId: string): ProjectNote | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM project_notes WHERE project_id = ?').get(projectId) as any;
    return row ? rowToNote(row) : null;
  },

  upsert(projectId: string, content: string): ProjectNote {
    const db = getDatabase();
    const now = new Date().toISOString();
    const existing = db.prepare('SELECT id FROM project_notes WHERE project_id = ?').get(projectId) as any;
    if (existing) {
      db.prepare('UPDATE project_notes SET content = ?, updated_at = ? WHERE project_id = ?').run(content, now, projectId);
    } else {
      db.prepare('INSERT INTO project_notes (id, project_id, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?)').run(
        crypto.randomUUID(),
        projectId,
        content,
        now,
        now,
      );
    }
    return this.get(projectId)!;
  },

  delete(projectId: string): void {
    const db = getDatabase();
    db.prepare('DELETE FROM project_notes WHERE project_id = ?').run(projectId);
  },
};

function rowToNote(row: any): ProjectNote {
  return {
    id: row.id as string,
    projectId: row.project_id as string,
    content: row.content as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}
