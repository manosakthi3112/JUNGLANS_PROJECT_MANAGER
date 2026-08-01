import { getDatabase } from '../database/db';
import { v4 as uuidv4 } from 'uuid';
import { app, BrowserWindow, Notification as ElectronNotification } from 'electron';
import log from 'electron-log';
import axios from 'axios';
import tls from 'tls';
import { URL } from 'url';

export type NotificationCategory = 'project' | 'system' | 'github' | 'user';
export type NotificationPriority = 'low' | 'medium' | 'high' | 'critical';

export interface NotificationData {
  id: string;
  category: NotificationCategory;
  type: string;
  title: string;
  message: string;
  priority: NotificationPriority;
  isRead: boolean;
  projectId: string | null;
  projectName?: string | null;
  createdAt: string;
  metadata: unknown | null;
}

export class NotificationService {
  private checkInterval: NodeJS.Timeout | null = null;

  private updateAppBadge(): void {
    try {
      const db = getDatabase();
      const result = db.prepare('SELECT COUNT(*) as count FROM notifications WHERE is_read = 0').get() as { count: number };
      const unread = result ? result.count : 0;
      
      // Update badge count on macOS/Linux dock icon
      if (app && typeof app.setBadgeCount === 'function') {
        app.setBadgeCount(unread);
      }
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.warn('[NotificationService] Failed to update badge count:', (e as Error).message);
    }
  }

  create(input: {
    category: NotificationCategory;
    type: string;
    title: string;
    message: string;
    priority: NotificationPriority;
    projectId?: string | null;
    metadata?: unknown | null;
  }): NotificationData {
    const db = getDatabase();
    const id = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO notifications (id, category, type, title, message, priority, is_read, project_id, created_at, metadata)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
    `).run(
      id,
      input.category,
      input.type,
      input.title,
      input.message,
      input.priority,
      input.projectId || null,
      now,
      input.metadata ? JSON.stringify(input.metadata) : null
    );

    const notification = this.getById(id)!;
    this.broadcast(notification);
    
    // Show real OS native desktop notification overlay
    if (ElectronNotification.isSupported()) {
      try {
        const nativeNotification = new ElectronNotification({
          title: notification.title,
          body: notification.message,
          silent: false, // Play native sound cue
        });
        nativeNotification.show();
      } catch (err_err: unknown) {
      const err = err_err as Error;
        log.warn('[NotificationService] Failed to show native notification:', (err as Error).message);
      }
    }

    // Flash taskbar to alert the user visually
    try {
      const windows = BrowserWindow.getAllWindows();
      for (const win of windows) {
        if (!win.isDestroyed()) {
          win.flashFrame(true);
        }
      }
    } catch (err_err: unknown) {
      const err = err_err as Error;
      log.warn('[NotificationService] Failed to flash frame:', (err as Error).message);
    }

    log.info(`[Notification] Created notification: [${input.priority.toUpperCase()}] ${input.title}`);
    this.updateAppBadge();
    return notification;
  }

  getById(id: string): NotificationData | null {
    const db = getDatabase();
    const row = db.prepare(`
      SELECT n.*, p.name as project_name 
      FROM notifications n
      LEFT JOIN projects p ON n.project_id = p.id
      WHERE n.id = ?
    `).get(id) as any;

    if (!row) return null;
    return this.rowToData(row);
  }

  list(filters?: { category?: string; isRead?: number; priority?: string }): NotificationData[] {
    const db = getDatabase();
    let query = `
      SELECT n.*, p.name as project_name 
      FROM notifications n
      LEFT JOIN projects p ON n.project_id = p.id
    `;
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (filters) {
      if (filters.category) {
        conditions.push('n.category = ?');
        values.push(filters.category);
      }
      if (filters.isRead !== undefined) {
        conditions.push('n.is_read = ?');
        values.push(filters.isRead);
      }
      if (filters.priority) {
        conditions.push('n.priority = ?');
        values.push(filters.priority);
      }
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY n.created_at DESC';

    const rows = db.prepare(query).all(...values) as any[];
    return rows.map(row => this.rowToData(row));
  }

  markRead(id: string, isRead = true): NotificationData {
    const db = getDatabase();
    db.prepare('UPDATE notifications SET is_read = ? WHERE id = ?').run(isRead ? 1 : 0, id);
    this.updateAppBadge();
    return this.getById(id)!;
  }

  markAllRead(): void {
    const db = getDatabase();
    db.prepare('UPDATE notifications SET is_read = 1 WHERE is_read = 0').run();
    this.updateAppBadge();
  }

  delete(id: string): void {
    const db = getDatabase();
    db.prepare('DELETE FROM notifications WHERE id = ?').run(id);
    this.updateAppBadge();
  }

  clearAll(): void {
    const db = getDatabase();
    db.prepare('DELETE FROM notifications').run();
    this.updateAppBadge();
  }

  private rowToData(row: unknown): NotificationData {
    return {
      id: row.id,
      category: row.category as NotificationCategory,
      type: row.type,
      title: row.title,
      message: row.message,
      priority: row.priority as NotificationPriority,
      isRead: row.is_read === 1,
      projectId: row.project_id,
      projectName: row.project_name,
      createdAt: row.created_at,
      metadata: row.metadata ? JSON.parse(row.metadata) : null,
    };
  }

  private broadcast(notification: NotificationData): void {
    const windows = BrowserWindow.getAllWindows();
    for (const win of windows) {
      if (!win.isDestroyed()) {
        win.webContents.send('notification:received', notification);
      }
    }
  }

  startScheduler(intervalMs = 300000): void { // Default 5 minutes
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }

    log.info('[NotificationService] Starting background checks scheduler...');

    // Run initial checks after 5 seconds to let the application boot up smoothly
    setTimeout(() => {
      this.runAllChecks();
    }, 5000);

    // Schedule regular checks
    this.checkInterval = setInterval(() => {
      this.runAllChecks();
    }, intervalMs);
  }

  stopScheduler(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
      log.info('[NotificationService] Background checks scheduler stopped.');
    }
  }

  async runAllChecks(): Promise<void> {
    log.info('[NotificationService] Running periodic background checks...');
    try {
      await this.checkWebHealthAndSSL();
      await this.checkGitHubActivity();
      await this.checkActivityLogReminders();
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[NotificationService] Error running background checks:', (e as Error).message);
    }
  }

  /**
   * Check health and SSL validity for all hosted projects.
   */
  private async checkWebHealthAndSSL(): Promise<void> {
    const db = getDatabase();
    // Fetch all hosted projects
    const projects = db.prepare('SELECT id, name, hosted_url FROM projects WHERE is_hosted = 1').all() as any[];

    for (const project of projects) {
      if (!project.hosted_url) continue;

      try {
        const url = project.hosted_url;
        const startTime = Date.now();
        let statusCode = 0;
        let isUp = false;

        // Perform health check request
        try {
          const response = await axios.get(url, {
            timeout: 8000,
            validateStatus: () => true,
            headers: { 'User-Agent': 'ProjectManager-HealthCheck/1.0' }
          });
          statusCode = response.status;
          isUp = statusCode >= 200 && statusCode < 400;
        } catch {
          isUp = false;
        }

        const responseTime = Date.now() - startTime;
        const checkedAt = new Date().toISOString();

        // Save health log
        const logId = uuidv4();
        db.prepare(`
          INSERT INTO health_logs (id, project_id, url, status_code, response_time, ssl_valid, ssl_expiry, is_up, checked_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(logId, project.id, url, statusCode || null, responseTime || null, null, null, isUp ? 1 : 0, checkedAt);

        // Update project last health field
        const lastHealth = { url, statusCode, responseTime, isUp, checkedAt };
        db.prepare('UPDATE projects SET last_health = ? WHERE id = ?').run(JSON.stringify(lastHealth), project.id);

        if (!isUp) {
          // Check if we already alerted about this website downtime within the last 15 minutes to avoid spamming
          const recentAlert = db.prepare(`
            SELECT COUNT(*) as count FROM notifications 
            WHERE project_id = ? AND type = 'downtime' AND category = 'system' 
            AND datetime(created_at) > datetime('now', '-15 minutes')
          `).get() as any;

          if (!recentAlert || recentAlert.count === 0) {
            this.create({
              category: 'system',
              type: 'downtime',
              title: `Downtime Alert: ${project.name}`,
              message: `The project website ${url} appears to be down (Response status: ${statusCode || 'Timeout'}).`,
              priority: 'critical',
              projectId: project.id,
              metadata: { url, statusCode }
            });
          }
        }

        // Perform SSL check
        if (url.startsWith('https://')) {
          const ssl = await this.checkSSLDetails(url);
          if (ssl && ssl.daysRemaining !== null) {
            if (ssl.daysRemaining <= 0) {
              const recentAlert = db.prepare(`
                SELECT COUNT(*) as count FROM notifications 
                WHERE project_id = ? AND type = 'ssl_expired' AND datetime(created_at) > datetime('now', '-1 day')
              `).get() as any;

              if (!recentAlert || recentAlert.count === 0) {
                this.create({
                  category: 'system',
                  type: 'ssl_expired',
                  title: `SSL Certificate Expired: ${project.name}`,
                  message: `The SSL certificate for ${url} has expired! Users will see security warnings.`,
                  priority: 'critical',
                  projectId: project.id,
                  metadata: { url, daysRemaining: ssl.daysRemaining }
                });
              }
            } else if (ssl.daysRemaining <= 10) {
              const recentAlert = db.prepare(`
                SELECT COUNT(*) as count FROM notifications 
                WHERE project_id = ? AND type = 'ssl_expiry_warning' AND datetime(created_at) > datetime('now', '-3 days')
              `).get() as any;

              if (!recentAlert || recentAlert.count === 0) {
                this.create({
                  category: 'system',
                  type: 'ssl_expiry_warning',
                  title: `SSL Certificate Expiring Soon: ${project.name}`,
                  message: `The SSL certificate for ${url} expires in ${ssl.daysRemaining} days. Please renew it.`,
                  priority: 'high',
                  projectId: project.id,
                  metadata: { url, daysRemaining: ssl.daysRemaining, expiry: ssl.expiry }
                });
              }
            }
          }
        }

      } catch (err_err: unknown) {
      const err = err_err as Error;
        log.warn(`[NotificationService] Health/SSL check failed for project ${project.name}:`, (err as Error).message);
      }
    }
  }

  private checkSSLDetails(urlStr: string): Promise<{ expiry: string; daysRemaining: number } | null> {
    return new Promise((resolve) => {
      try {
        const parsedUrl = new URL(urlStr);
        const socket = tls.connect({
          host: parsedUrl.hostname,
          port: 443,
          servername: parsedUrl.hostname,
          timeout: 6000
        }, () => {
          const cert = socket.getPeerCertificate();
          socket.destroy();

          if (!cert || !cert.valid_to) {
            resolve(null);
            return;
          }

          const expiryDate = new Date(cert.valid_to);
          const now = new Date();
          const daysRemaining = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

          resolve({
            expiry: expiryDate.toISOString(),
            daysRemaining
          });
        });

        socket.on('error', () => {
          socket.destroy();
          resolve(null);
        });
      } catch {
        resolve(null);
      }
    });
  }

  /**
   * Check for GitHub activity updates. Since this can hit rate-limits easily,
   * we will only check repository info (last push, stars, open issues) and notify when it changes.
   */
  private async checkGitHubActivity(): Promise<void> {
    const db = getDatabase();
    const projects = db.prepare('SELECT id, name, github_url, github_data FROM projects WHERE github_url IS NOT NULL').all() as any[];

    for (const project of projects) {
      try {
        const url = project.github_url;
        // Parse owner and repo
        const match = url.match(/github\.com\/([^/]+)\/([^/]+)/);
        if (!match) continue;

        const [, owner, repoName] = match;
        // Strip trailing .git
        const repo = repoName.replace(/\.git$/, '');

        // Fetch latest repo details
        const response = await axios.get(`https://api.github.com/repos/${owner}/${repo}`, {
          timeout: 5000,
          headers: { 'User-Agent': 'ProjectManager-Agent/1.0' }
        });

        const repoData = response.data;
        const newPushedAt = repoData.pushed_at;
        const newIssues = repoData.open_issues_count;
        const stars = repoData.stargazers_count;

        let oldData: unknown = {};
        if (project.github_data) {
          try {
            oldData = JSON.parse(project.github_data);
          } catch {
            // Ignore
          }
        }

        // Save updated GitHub data to project
        db.prepare('UPDATE projects SET github_data = ? WHERE id = ?').run(JSON.stringify(repoData), project.id);

        // Check if there was new push activity
        if (oldData.pushed_at && oldData.pushed_at !== newPushedAt) {
          this.create({
            category: 'github',
            type: 'pushed',
            title: `New GitHub Activity: ${project.name}`,
            message: `New commits were pushed to the repository. (Branch: ${repoData.default_branch || 'main'}).`,
            priority: 'medium',
            projectId: project.id,
            metadata: { defaultBranch: repoData.default_branch, pushedAt: newPushedAt }
          });
        }

        // Check if new issues were opened
        if (oldData.open_issues_count !== undefined && newIssues > oldData.open_issues_count) {
          const diff = newIssues - oldData.open_issues_count;
          this.create({
            category: 'github',
            type: 'issue_created',
            title: `New Issue Opened in ${project.name}`,
            message: `${diff} new issue(s) have been opened on the GitHub repository.`,
            priority: 'medium',
            projectId: project.id,
            metadata: { openIssues: newIssues }
          });
        }
      } catch (err_err: unknown) {
      const err = err_err as Error;
        log.warn(`[NotificationService] GitHub check failed for project ${project.name}:`, (err as Error).message);
      }
    }
  }

  /**
   * Alert if it's past 5:00 PM and the user has not logged any working hours today.
   */
  private async checkActivityLogReminders(): Promise<void> {
    const db = getDatabase();
    const now = new Date();
    const currentHour = now.getHours();

    // Check only in the evening (e.g. >= 17:00 / 5 PM)
    if (currentHour >= 17) {
      const todayStr = now.toISOString().slice(0, 10); // YYYY-MM-DD
      const logToday = db.prepare('SELECT COUNT(*) as count FROM activity_logs WHERE date = ? AND status = "working"').get(todayStr) as any;

      if (!logToday || logToday.count === 0) {
        // Check if reminder was already fired today
        const recentReminder = db.prepare(`
          SELECT COUNT(*) as count FROM notifications 
          WHERE type = 'daily_reminder' AND date(created_at) = date('now')
        `).get() as any;

        if (!recentReminder || recentReminder.count === 0) {
          this.create({
            category: 'user',
            type: 'daily_reminder',
            title: 'Daily Activity Reminder',
            message: 'Don\'t forget to log your work activities and hours for today before clocking out.',
            priority: 'medium'
          });
        }
      }
    }
  }
}

export const notificationService = new NotificationService();
