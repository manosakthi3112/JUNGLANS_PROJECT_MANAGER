import { ipcMain } from 'electron';
import { getDatabase } from '../../database/db';
import log from 'electron-log';

export interface GlobalSearchResult {
  id: string;
  type: 'project' | 'activity' | 'milestone' | 'document' | 'notification';
  title: string;
  subtitle: string;
  route: string;
  matchField: string;
}

export function registerSearchHandlers(): void {
  ipcMain.handle('search:global', async (_event, query: string) => {
    try {
      if (!query || query.trim().length < 2) return [];

      const q = `%${query.trim()}%`;
      const db = getDatabase();
      const results: GlobalSearchResult[] = [];

      // Search projects
      const projects = db.prepare(`
        SELECT id, name, folder_path, primary_category, tags, tech_stack, archived
        FROM projects WHERE archived = 0 AND (
          name LIKE ? OR folder_path LIKE ? OR primary_category LIKE ? OR tags LIKE ? OR tech_stack LIKE ?
        ) LIMIT 8
      `).all(q, q, q, q, q) as any[];

      projects.forEach((p: any) => {
        const matchField =
          (p.name as string).toLowerCase().includes(query.trim().toLowerCase()) ? 'name' :
          (p.folder_path as string).toLowerCase().includes(query.trim().toLowerCase()) ? 'folder path' :
          (p.primary_category as string)?.toLowerCase().includes(query.trim().toLowerCase()) ? 'category' :
          'tags/tech';
        results.push({
          id: p.id as string,
          type: 'project',
          title: p.name as string,
          subtitle: p.folder_path as string,
          route: `/project/${p.id}`,
          matchField,
        });
      });

      // Search activity logs
      const activities = db.prepare(`
        SELECT al.id, al.date, al.description, al.status, p.name as project_name
        FROM activity_logs al
        LEFT JOIN projects p ON al.project_id = p.id
        WHERE al.description LIKE ? OR al.date LIKE ?
        ORDER BY al.date DESC LIMIT 6
      `).all(q, q) as any[];

      activities.forEach((a: any) => {
        results.push({
          id: a.id as string,
          type: 'activity',
          title: a.description as string,
          subtitle: `${a.date}${a.project_name ? ` — ${a.project_name}` : ''} [${a.status}]`,
          route: '/activity',
          matchField: (a.description as string).toLowerCase().includes(query.trim().toLowerCase()) ? 'description' : 'date',
        });
      });

      // Search milestones
      const milestones = db.prepare(`
        SELECT m.id, m.name, m.status, m.phase, p.name as project_name, m.project_id
        FROM milestones m
        LEFT JOIN projects p ON m.project_id = p.id
        WHERE m.name LIKE ? OR m.description LIKE ? OR m.phase LIKE ?
        ORDER BY m.created_at DESC LIMIT 6
      `).all(q, q, q) as any[];

      milestones.forEach((m: any) => {
        results.push({
          id: m.id as string,
          type: 'milestone',
          title: m.name as string,
          subtitle: `${m.project_name || 'Unknown project'} — ${m.status}`,
          route: `/timeline?project=${m.project_id}`,
          matchField: 'name/phase',
        });
      });

      // Search documents
      const docs = db.prepare(`
        SELECT d.id, d.file_name, d.file_path, d.doc_type, p.name as project_name, d.project_id
        FROM documents d
        LEFT JOIN projects p ON d.project_id = p.id
        WHERE d.file_name LIKE ? OR d.file_path LIKE ?
        ORDER BY d.created_at DESC LIMIT 6
      `).all(q, q) as any[];

      docs.forEach((d: any) => {
        results.push({
          id: d.id as string,
          type: 'document',
          title: d.file_name as string,
          subtitle: `${d.project_name || 'Unknown'} — ${d.doc_type || 'unknown type'}`,
          route: `/project/${d.project_id}`,
          matchField: 'file name',
        });
      });

      // Search notifications
      const notifications = db.prepare(`
        SELECT n.id, n.title, n.message, n.category, n.priority
        FROM notifications n
        WHERE n.title LIKE ? OR n.message LIKE ?
        ORDER BY n.created_at DESC LIMIT 6
      `).all(q, q) as any[];

      notifications.forEach((n: any) => {
        results.push({
          id: n.id as string,
          type: 'notification',
          title: n.title as string,
          subtitle: `${n.message} [${n.priority}]`,
          route: '/notifications',
          matchField: (n.title as string).toLowerCase().includes(query.trim().toLowerCase()) ? 'title' : 'message',
        });
      });

      return results;
    } catch (err: unknown) {
      log.error('[IPC] search:global failed:', (err as Error).message);
      return [];
    }
  });

  log.info('[IPC] Search handlers registered');
}
