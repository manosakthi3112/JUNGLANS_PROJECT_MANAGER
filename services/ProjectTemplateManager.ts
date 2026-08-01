import { v4 as uuid } from 'uuid';
import { getDatabase } from '../database/db';

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string | null;
  type: string;
  primaryCategory: string;
  tags: string[];
  techStack: string[];
  milestones: {
    name: string;
    phase: string;
    description: string | null;
  }[];
  createdAt: string;
  updatedAt: string;
}

export const ProjectTemplateManager = {
  list(): ProjectTemplate[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM project_templates ORDER BY name ASC').all() as any[];
    return rows.map(rowToTemplate);
  },

  get(id: string): ProjectTemplate | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM project_templates WHERE id = ?').get(id) as any;
    return row ? rowToTemplate(row) : null;
  },

  create(payload: {
    name: string;
    description?: string | null;
    type: string;
    primaryCategory: string;
    tags?: string[];
    techStack?: string[];
    milestones?: { name: string; phase: string; description?: string | null }[];
  }): ProjectTemplate {
    const db = getDatabase();
    const id = uuid();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO project_templates (id, name, description, type, primary_category, tags, tech_stack, milestones, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      payload.name,
      payload.description || null,
      payload.type,
      payload.primaryCategory,
      JSON.stringify(payload.tags || []),
      JSON.stringify(payload.techStack || []),
      JSON.stringify(payload.milestones || []),
      now,
      now,
    );
    return this.get(id)!;
  },

  update(id: string, payload: Partial<{
    name: string;
    description: string | null;
    type: string;
    primaryCategory: string;
    tags: string[];
    techStack: string[];
    milestones: { name: string; phase: string; description: string | null }[];
  }>): ProjectTemplate {
    const db = getDatabase();
    const now = new Date().toISOString();
    const existing = this.get(id);
    if (!existing) throw new Error('Template not found');
    db.prepare(`
      UPDATE project_templates SET name=?, description=?, type=?, primary_category=?, tags=?, tech_stack=?, milestones=?, updated_at=?
      WHERE id=?
    `).run(
      payload.name ?? existing.name,
      payload.description !== undefined ? payload.description : existing.description,
      payload.type ?? existing.type,
      payload.primaryCategory ?? existing.primaryCategory,
      payload.tags ? JSON.stringify(payload.tags) : JSON.stringify(existing.tags),
      payload.techStack ? JSON.stringify(payload.techStack) : JSON.stringify(existing.techStack),
      payload.milestones ? JSON.stringify(payload.milestones) : JSON.stringify(existing.milestones),
      now,
      id,
    );
    return this.get(id)!;
  },

  delete(id: string): void {
    const db = getDatabase();
    db.prepare('DELETE FROM project_templates WHERE id = ?').run(id);
  },
};

function rowToTemplate(row: any): ProjectTemplate {
  return {
    id: row.id as string,
    name: row.name as string,
    description: row.description as string | null,
    type: row.type as string,
    primaryCategory: row.primary_category as string,
    tags: JSON.parse((row.tags as string) || '[]'),
    techStack: JSON.parse((row.tech_stack as string) || '[]'),
    milestones: JSON.parse((row.milestones as string) || '[]'),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}
