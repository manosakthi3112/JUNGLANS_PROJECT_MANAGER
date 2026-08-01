import { getDatabase } from '../database/db';
import { MilestoneRow, MilestoneDependencyRow } from '../database/schema';
import { v4 as uuidv4 } from 'uuid';
import log from 'electron-log';

export interface MilestoneData {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  startDate: string;
  targetDate: string;
  completionDate: string | null;
  status: 'pending' | 'completed' | 'delayed';
  progress: number;
  phase: string;
  responsibleMemberId: string | null;
  responsibleMemberName: string | null;
  responsibleMemberRole: string | null;
  dependencies: string[];
  notes: string | null;
  workflowStatus: string;
  priority: 'low' | 'medium' | 'high' | 'critical' | null;
  createdAt: string;
  updatedAt: string;
}

export interface TimelineAnalytics {
  overallCompletion: number;
  phaseCompletion: number;
  delayedCount: number;
  upcomingCount: number;
  delayedMilestones: MilestoneData[];
  upcomingMilestones: MilestoneData[];
  calculatedHealth: 'on-track' | 'at-risk' | 'critical';
  durationDays: number;
}

export class TimelineService {
  getById(id: string): MilestoneData | null {
    const db = getDatabase();
    const row = db.prepare(`
      SELECT m.*, t.name as member_name, t.role as member_role 
      FROM milestones m 
      LEFT JOIN team_members t ON m.responsible_member_id = t.id 
      WHERE m.id = ?
    `).get(id) as (MilestoneRow & { member_name: string | null; member_role: string | null }) | undefined;

    if (!row) return null;

    const deps = db.prepare(`
      SELECT depends_on_id 
      FROM milestone_dependencies 
      WHERE milestone_id = ?
    `).all(id) as { depends_on_id: string }[];

    return {
      id: row.id,
      projectId: row.project_id,
      name: row.name,
      description: row.description,
      startDate: row.start_date,
      targetDate: row.target_date,
      completionDate: row.completion_date,
      status: row.status,
      progress: row.progress,
      phase: row.phase,
      responsibleMemberId: row.responsible_member_id,
      responsibleMemberName: row.member_name,
      responsibleMemberRole: row.member_role,
      dependencies: deps.map((d) => d.depends_on_id),
      notes: row.notes || null,
      workflowStatus: row.workflow_status || 'Backlog',
      priority: (row.priority as any) || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  listMilestones(projectId: string): MilestoneData[] {
    const db = getDatabase();
    const rows = db.prepare(`
      SELECT m.*, t.name as member_name, t.role as member_role 
      FROM milestones m 
      LEFT JOIN team_members t ON m.responsible_member_id = t.id 
      WHERE m.project_id = ? 
      ORDER BY m.target_date ASC
    `).all(projectId) as (MilestoneRow & { member_name: string | null; member_role: string | null })[];

    return rows.map((row) => {
      const deps = db.prepare(`
        SELECT depends_on_id 
        FROM milestone_dependencies 
        WHERE milestone_id = ?
      `).all(row.id) as { depends_on_id: string }[];

      return {
        id: row.id,
        projectId: row.project_id,
        name: row.name,
        description: row.description,
        startDate: row.start_date,
        targetDate: row.target_date,
        completionDate: row.completion_date,
        status: row.status,
        progress: row.progress,
        phase: row.phase,
        responsibleMemberId: row.responsible_member_id,
        responsibleMemberName: row.member_name,
        responsibleMemberRole: row.member_role,
        dependencies: deps.map((d) => d.depends_on_id),
        notes: row.notes || null,
        workflowStatus: row.workflow_status || 'Backlog',
        priority: (row.priority as any) || null,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    });
  }

  createMilestone(payload: {
    projectId: string;
    name: string;
    description?: string | null;
    startDate: string;
    targetDate: string;
    completionDate?: string | null;
    status?: 'pending' | 'completed' | 'delayed';
    progress?: number;
    phase: string;
    responsibleMemberId?: string | null;
    dependencies?: string[];
    notes?: string | null;
    workflowStatus?: string;
    priority?: 'low' | 'medium' | 'high' | 'critical' | null;
  }): MilestoneData {
    const db = getDatabase();
    const id = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO milestones (id, project_id, name, description, start_date, target_date, completion_date, status, progress, phase, responsible_member_id, notes, workflow_status, priority, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      payload.projectId,
      payload.name,
      payload.description || null,
      payload.startDate,
      payload.targetDate,
      payload.completionDate || null,
      payload.status || 'pending',
      payload.progress ?? 0,
      payload.phase,
      payload.responsibleMemberId || null,
      payload.notes || null,
      payload.workflowStatus || 'Backlog',
      payload.priority || null,
      now,
      now
    );

    if (payload.dependencies && payload.dependencies.length > 0) {
      for (const depId of payload.dependencies) {
        db.prepare(`
          INSERT INTO milestone_dependencies (milestone_id, depends_on_id)
          VALUES (?, ?)
        `).run(id, depId);
      }
    }

    log.info(`[TimelineService] Created milestone: ${payload.name} (${id})`);
    return this.getById(id)!;
  }

  updateMilestone(
    id: string,
    payload: Partial<{
      name: string;
      description: string | null;
      startDate: string;
      targetDate: string;
      completionDate: string | null;
      status: 'pending' | 'completed' | 'delayed';
      progress: number;
      phase: string;
      responsibleMemberId: string | null;
      dependencies: string[];
      notes: string | null;
      workflowStatus: string;
      priority: 'low' | 'medium' | 'high' | 'critical' | null;
    }>
  ): MilestoneData {
    const db = getDatabase();
    const now = new Date().toISOString();

    const existing = this.getById(id);
    if (!existing) throw new Error(`Milestone not found: ${id}`);

    const updates: string[] = [];
    const values: unknown[] = [];

    if (payload.name !== undefined) {
      updates.push('name = ?');
      values.push(payload.name);
    }
    if (payload.description !== undefined) {
      updates.push('description = ?');
      values.push(payload.description);
    }
    if (payload.startDate !== undefined) {
      updates.push('start_date = ?');
      values.push(payload.startDate);
    }
    if (payload.targetDate !== undefined) {
      updates.push('target_date = ?');
      values.push(payload.targetDate);
    }
    if (payload.completionDate !== undefined) {
      updates.push('completion_date = ?');
      values.push(payload.completionDate);
    }
    if (payload.status !== undefined) {
      updates.push('status = ?');
      values.push(payload.status);
    }
    if (payload.progress !== undefined) {
      updates.push('progress = ?');
      values.push(payload.progress);
    }
    if (payload.phase !== undefined) {
      updates.push('phase = ?');
      values.push(payload.phase);
    }
    if (payload.responsibleMemberId !== undefined) {
      updates.push('responsible_member_id = ?');
      values.push(payload.responsibleMemberId);
    }
    if (payload.notes !== undefined) {
      updates.push('notes = ?');
      values.push(payload.notes);
    }
    if (payload.workflowStatus !== undefined) {
      updates.push('workflow_status = ?');
      values.push(payload.workflowStatus);
    }
    if (payload.priority !== undefined) {
      updates.push('priority = ?');
      values.push(payload.priority);
    }

    updates.push('updated_at = ?');
    values.push(now);
    values.push(id);

    db.prepare(`UPDATE milestones SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    // Update dependencies if provided
    if (payload.dependencies !== undefined) {
      db.prepare('DELETE FROM milestone_dependencies WHERE milestone_id = ?').run(id);
      for (const depId of payload.dependencies) {
        db.prepare(`
          INSERT INTO milestone_dependencies (milestone_id, depends_on_id)
          VALUES (?, ?)
        `).run(id, depId);
      }
    }

    log.info(`[TimelineService] Updated milestone: ${id}`);
    return this.getById(id)!;
  }

  deleteMilestone(id: string): void {
    const db = getDatabase();
    db.prepare('DELETE FROM milestones WHERE id = ?').run(id);
    log.info(`[TimelineService] Deleted milestone: ${id}`);
  }

  updateProjectPlanning(
    projectId: string,
    payload: {
      startDate?: string | null;
      expectedEndDate?: string | null;
      actualEndDate?: string | null;
      currentPhase?: string;
      healthIndicator?: 'on-track' | 'at-risk' | 'critical';
      estimatedHours?: number | null;
      priority?: 'low' | 'medium' | 'high' | 'critical' | null;
    }
  ): void {
    const db = getDatabase();
    const now = new Date().toISOString();

    const updates: string[] = [];
    const values: unknown[] = [];

    if (payload.startDate !== undefined) {
      updates.push('start_date = ?');
      values.push(payload.startDate);
    }
    if (payload.expectedEndDate !== undefined) {
      updates.push('expected_end_date = ?');
      values.push(payload.expectedEndDate);
    }
    if (payload.actualEndDate !== undefined) {
      updates.push('actual_end_date = ?');
      values.push(payload.actualEndDate);
    }
    if (payload.currentPhase !== undefined) {
      updates.push('current_phase = ?');
      values.push(payload.currentPhase);
    }
    if (payload.healthIndicator !== undefined) {
      updates.push('health_indicator = ?');
      values.push(payload.healthIndicator);
    }
    if (payload.estimatedHours !== undefined) {
      updates.push('estimated_hours = ?');
      values.push(payload.estimatedHours);
    }
    if (payload.priority !== undefined) {
      updates.push('priority = ?');
      values.push(payload.priority);
    }

    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(now);
      values.push(projectId);

      db.prepare(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`).run(...values);
      log.info(`[TimelineService] Updated project planning details for: ${projectId}`);
    }
  }

  getTimelineAnalytics(projectId: string): TimelineAnalytics {
    const db = getDatabase();
    const todayStr = new Date().toISOString().split('T')[0];

    // Get project row
    const project = db.prepare('SELECT start_date, expected_end_date, actual_end_date, current_phase, health_indicator FROM projects WHERE id = ?').get(projectId) as {
      start_date: string | null;
      expected_end_date: string | null;
      actual_end_date: string | null;
      current_phase: string | null;
      health_indicator: string | null;
    } | undefined;

    const milestones = this.listMilestones(projectId);

    // Calculate overall completion
    let overallCompletion = 0;
    if (milestones.length > 0) {
      const sumProgress = milestones.reduce((sum, m) => sum + m.progress, 0);
      overallCompletion = Math.round(sumProgress / milestones.length);
    }

    // Calculate phase completion
    const currentPhase = project?.current_phase || 'planning';
    const phaseMilestones = milestones.filter((m) => m.phase === currentPhase);
    let phaseCompletion = 0;
    if (phaseMilestones.length > 0) {
      const sumPhaseProgress = phaseMilestones.reduce((sum, m) => sum + m.progress, 0);
      phaseCompletion = Math.round(sumPhaseProgress / phaseMilestones.length);
    }

    // Identify delayed milestones
    const delayedMilestones = milestones.filter((m) => {
      // It's delayed if status is not completed and target date is in the past
      return m.status !== 'completed' && m.targetDate < todayStr;
    });

    // Identify upcoming milestones
    const upcomingMilestones = milestones.filter((m) => {
      return m.status !== 'completed' && m.targetDate >= todayStr;
    });

    // Auto calculate health indicator
    let calculatedHealth: 'on-track' | 'at-risk' | 'critical' = 'on-track';
    if (delayedMilestones.length > 2) {
      calculatedHealth = 'critical';
    } else if (delayedMilestones.length > 0) {
      calculatedHealth = 'at-risk';
    } else if (project?.expected_end_date && project.expected_end_date < todayStr && !project.actual_end_date) {
      calculatedHealth = 'critical';
    }

    // Calculate duration in days
    let durationDays = 0;
    if (project?.start_date && project?.expected_end_date) {
      const start = new Date(project.start_date);
      const end = project.actual_end_date ? new Date(project.actual_end_date) : new Date(project.expected_end_date);
      const diffMs = end.getTime() - start.getTime();
      durationDays = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    }

    return {
      overallCompletion,
      phaseCompletion,
      delayedCount: delayedMilestones.length,
      upcomingCount: upcomingMilestones.length,
      delayedMilestones,
      upcomingMilestones,
      calculatedHealth,
      durationDays,
    };
  }
}

export const timelineService = new TimelineService();
