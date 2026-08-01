import { getDatabase } from '../database/db';
import { ProjectRow, DocumentRow } from '../database/schema';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import log from 'electron-log';

export interface ProjectCreateInput {
  name: string;
  folderPath: string;
  type: 'webapp' | 'desktop' | 'mobile' | 'api' | 'library';
  primaryCategory: string;
  tags?: string[];
  githubUrl?: string;
  isHosted?: boolean;
  hostedUrl?: string;
  status?: 'active' | 'completed' | 'on-hold';
  documents?: string[];
  estimatedHours?: number;
  priority?: 'low' | 'medium' | 'high' | 'critical';
}

export interface ProjectData {
  id: string;
  name: string;
  folderPath: string;
  type: 'webapp' | 'desktop' | 'mobile' | 'api' | 'library';
  primaryCategory: string;
  tags: string[];
  githubUrl: string | null;
  isOnGitHub: boolean;
  githubData: unknown | null;
  isHosted: boolean;
  hostedUrl: string | null;
  status: 'active' | 'completed' | 'on-hold';
  techStack: string[];
  lastHealth: unknown | null;
  startDate: string | null;
  expectedEndDate: string | null;
  actualEndDate: string | null;
  currentPhase: string | null;
  healthIndicator: 'on-track' | 'at-risk' | 'critical' | null;
  documents: DocumentData[];
  estimatedHours: number | null;
  priority: 'low' | 'medium' | 'high' | 'critical' | null;
  progressPercentage: number | null;
  completionForecast: string | null;
  customPhases: string[] | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentData {
  id: string;
  projectId: string;
  filePath: string;
  fileName: string;
  docType: string | null;
  isAiGenerated: boolean;
  createdAt: string;
}

function rowToProject(row: ProjectRow, documents: DocumentRow[] = []): ProjectData {
  return {
    id: row.id,
    name: row.name,
    folderPath: row.folder_path,
    type: row.type,
    primaryCategory: row.primary_category || 'Web Application',
    tags: row.tags ? JSON.parse(row.tags) : [],
    githubUrl: row.github_url,
    isOnGitHub: row.is_on_github === 1,
    githubData: row.github_data ? JSON.parse(row.github_data) : null,
    isHosted: row.is_hosted === 1,
    hostedUrl: row.hosted_url,
    status: row.status || 'active',
    techStack: row.tech_stack ? JSON.parse(row.tech_stack) : [],
    lastHealth: row.last_health ? JSON.parse(row.last_health) : null,
    startDate: row.start_date || null,
    expectedEndDate: row.expected_end_date || null,
    actualEndDate: row.actual_end_date || null,
    currentPhase: row.current_phase || 'planning',
    healthIndicator: (row.health_indicator as any) || 'on-track',
    documents: documents.map(docRowToDocument),
    estimatedHours: row.estimated_hours || null,
    priority: (row.priority as any) || null,
    progressPercentage: row.progress_percentage || null,
    completionForecast: row.completion_forecast || null,
    customPhases: row.custom_phases ? JSON.parse(row.custom_phases) : null,
    archived: row.archived === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function docRowToDocument(row: DocumentRow): DocumentData {
  return {
    id: row.id,
    projectId: row.project_id,
    filePath: row.file_path,
    fileName: row.file_name,
    docType: row.doc_type,
    isAiGenerated: row.is_ai_generated === 1,
    createdAt: row.created_at,
  };
}

export class ProjectManager {
  create(input: ProjectCreateInput): ProjectData {
    const db = getDatabase();
    const now = new Date().toISOString();
    const id = uuidv4();

    // Validate folder path
    if (!fs.existsSync(input.folderPath)) {
      throw new Error(`Folder path does not exist: ${input.folderPath}`);
    }

    const stmt = db.prepare(`
      INSERT INTO projects (id, name, folder_path, type, github_url, is_on_github, is_hosted, hosted_url, status, primary_category, tags, estimated_hours, priority, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      input.name,
      input.folderPath,
      input.type,
      input.githubUrl || null,
      input.githubUrl ? 1 : 0,
      input.isHosted ? 1 : 0,
      input.hostedUrl || null,
      input.status || 'active',
      input.primaryCategory,
      JSON.stringify(input.tags || []),
      input.estimatedHours || null,
      input.priority || null,
      now,
      now
    );

    // Add documents if provided
    if (input.documents && input.documents.length > 0) {
      for (const docPath of input.documents) {
        this.addDocument(id, docPath);
      }
    }

    log.info(`[ProjectManager] Created project: ${input.name} (${id})`);
    return this.getById(id)!;
  }

  list(includeArchived = false): ProjectData[] {
    const db = getDatabase();
    const query = includeArchived
      ? 'SELECT * FROM projects ORDER BY archived ASC, updated_at DESC'
      : "SELECT * FROM projects WHERE archived = 0 ORDER BY updated_at DESC";
    const rows = db.prepare(query).all() as ProjectRow[];

    return rows.map((row) => {
      const docs = db
        .prepare('SELECT * FROM documents WHERE project_id = ? ORDER BY created_at DESC')
        .all(row.id) as DocumentRow[];
      return rowToProject(row, docs);
    });
  }

  getById(id: string): ProjectData | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as ProjectRow | undefined;

    if (!row) return null;

    const docs = db
      .prepare('SELECT * FROM documents WHERE project_id = ? ORDER BY created_at DESC')
      .all(id) as DocumentRow[];

    return rowToProject(row, docs);
  }

  update(id: string, data: Partial<ProjectData>): ProjectData {
    const db = getDatabase();
    const now = new Date().toISOString();

    const existing = this.getById(id);
    if (!existing) throw new Error(`Project not found: ${id}`);

    const updates: string[] = [];
    const values: unknown[] = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      values.push(data.name);
    }
    if (data.folderPath !== undefined) {
      updates.push('folder_path = ?');
      values.push(data.folderPath);
    }
    if (data.type !== undefined) {
      updates.push('type = ?');
      values.push(data.type);
    }
    if (data.githubUrl !== undefined) {
      updates.push('github_url = ?');
      values.push(data.githubUrl);
    }
    if (data.isOnGitHub !== undefined) {
      updates.push('is_on_github = ?');
      values.push(data.isOnGitHub ? 1 : 0);
    }
    if (data.githubData !== undefined) {
      updates.push('github_data = ?');
      values.push(data.githubData ? JSON.stringify(data.githubData) : null);
    }
    if (data.isHosted !== undefined) {
      updates.push('is_hosted = ?');
      values.push(data.isHosted ? 1 : 0);
    }
    if (data.hostedUrl !== undefined) {
      updates.push('hosted_url = ?');
      values.push(data.hostedUrl);
    }
    if (data.status !== undefined) {
      updates.push('status = ?');
      values.push(data.status);
    }
    if (data.techStack !== undefined) {
      updates.push('tech_stack = ?');
      values.push(JSON.stringify(data.techStack));
    }
    if (data.lastHealth !== undefined) {
      updates.push('last_health = ?');
      values.push(data.lastHealth ? JSON.stringify(data.lastHealth) : null);
    }
    if (data.startDate !== undefined) {
      updates.push('start_date = ?');
      values.push(data.startDate);
    }
    if (data.expectedEndDate !== undefined) {
      updates.push('expected_end_date = ?');
      values.push(data.expectedEndDate);
    }
    if (data.actualEndDate !== undefined) {
      updates.push('actual_end_date = ?');
      values.push(data.actualEndDate);
    }
    if (data.currentPhase !== undefined) {
      updates.push('current_phase = ?');
      values.push(data.currentPhase);
    }
    if (data.healthIndicator !== undefined) {
      updates.push('health_indicator = ?');
      values.push(data.healthIndicator);
    }
    if (data.primaryCategory !== undefined) {
      updates.push('primary_category = ?');
      values.push(data.primaryCategory);
    }
    if (data.tags !== undefined) {
      updates.push('tags = ?');
      values.push(JSON.stringify(data.tags));
    }
    if (data.estimatedHours !== undefined) {
      updates.push('estimated_hours = ?');
      values.push(data.estimatedHours);
    }
    if (data.priority !== undefined) {
      updates.push('priority = ?');
      values.push(data.priority);
    }
    if (data.progressPercentage !== undefined) {
      updates.push('progress_percentage = ?');
      values.push(data.progressPercentage);
    }
    if (data.completionForecast !== undefined) {
      updates.push('completion_forecast = ?');
      values.push(data.completionForecast);
    }
    if (data.customPhases !== undefined) {
      updates.push('custom_phases = ?');
      values.push(data.customPhases ? JSON.stringify(data.customPhases) : null);
    }

    updates.push('updated_at = ?');
    values.push(now);
    values.push(id);

    db.prepare(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    log.info(`[ProjectManager] Updated project: ${id}`);
    return this.getById(id)!;
  }

  delete(id: string): void {
    const db = getDatabase();
    db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    log.info(`[ProjectManager] Deleted project: ${id}`);
  }

  archive(id: string): ProjectData {
    const db = getDatabase();
    const now = new Date().toISOString();
    db.prepare('UPDATE projects SET archived = 1, updated_at = ? WHERE id = ?').run(now, id);
    log.info(`[ProjectManager] Archived project: ${id}`);
    return this.getById(id)!;
  }

  restore(id: string): ProjectData {
    const db = getDatabase();
    const now = new Date().toISOString();
    db.prepare('UPDATE projects SET archived = 0, updated_at = ? WHERE id = ?').run(now, id);
    log.info(`[ProjectManager] Restored project: ${id}`);
    return this.getById(id)!;
  }

  hardDelete(id: string): void {
    const db = getDatabase();
    db.prepare('DELETE FROM documents WHERE project_id = ?').run(id);
    db.prepare('DELETE FROM health_logs WHERE project_id = ?').run(id);
    db.prepare('DELETE FROM milestone_dependencies WHERE milestone_id IN (SELECT id FROM milestones WHERE project_id = ?)').run(id);
    db.prepare('DELETE FROM milestones WHERE project_id = ?').run(id);
    db.prepare('DELETE FROM notifications WHERE project_id = ?').run(id);
    db.prepare('UPDATE activity_logs SET project_id = NULL WHERE project_id = ?').run(id);
    db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    log.info(`[ProjectManager] Hard deleted project: ${id}`);
  }

  addDocument(projectId: string, filePath: string, isAiGenerated = false): DocumentData {
    const db = getDatabase();
    const id = uuidv4();
    const now = new Date().toISOString();
    const fileName = path.basename(filePath);
    const ext = path.extname(filePath).toLowerCase().replace('.', '');

    const docType = isAiGenerated ? 'auto-generated' : ext || null;

    db.prepare(`
      INSERT INTO documents (id, project_id, file_path, file_name, doc_type, is_ai_generated, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, projectId, filePath, fileName, docType, isAiGenerated ? 1 : 0, now);

    log.info(`[ProjectManager] Added document to project ${projectId}: ${fileName}`);

    return {
      id,
      projectId,
      filePath,
      fileName,
      docType,
      isAiGenerated,
      createdAt: now,
    };
  }

  removeDocument(documentId: string): void {
    const db = getDatabase();
    const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(documentId) as DocumentRow | undefined;
    
    if (doc) {
      if (doc.is_ai_generated === 1 && fs.existsSync(doc.file_path)) {
        try {
          fs.unlinkSync(doc.file_path);
          log.info(`[ProjectManager] Deleted AI generated report file: ${doc.file_path}`);
        } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
          log.error(`[ProjectManager] Failed to delete file: ${doc.file_path}`, (error as Error).message);
        }
      }
      db.prepare('DELETE FROM documents WHERE id = ?').run(documentId);
      log.info(`[ProjectManager] Removed document: ${documentId}`);
    }
  }

  getDocuments(projectId: string): DocumentData[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT * FROM documents WHERE project_id = ? ORDER BY created_at DESC')
      .all(projectId) as DocumentRow[];
    return rows.map(docRowToDocument);
  }
}

export const projectManager = new ProjectManager();
