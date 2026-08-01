import axios from 'axios';
import tls from 'tls';
import { URL } from 'url';
import { getDatabase } from '../database/db';
import { v4 as uuidv4 } from 'uuid';
import log from 'electron-log';

export interface HealthResult {
  url: string;
  statusCode: number;
  responseTime: number;
  isUp: boolean;
  sslValid: boolean;
  sslExpiry: string | null;
  redirectCount: number;
  finalUrl: string;
  checkedAt: string;
}

export interface SSLResult {
  valid: boolean;
  expiry: string | null;
  issuer: string | null;
  daysRemaining: number | null;
}

export class HealthService {
  async check(url: string): Promise<HealthResult> {
    const startTime = Date.now();
    let statusCode = 0;
    let isUp = false;
    let redirectCount = 0;
    let finalUrl = url;

    try {
      const response = await axios.get(url, {
        timeout: 15000,
        maxRedirects: 10,
        validateStatus: () => true, // Don't throw on any status
        headers: {
          'User-Agent': 'ProjectManager-HealthCheck/1.0',
        },
      });

      statusCode = response.status;
      isUp = statusCode >= 200 && statusCode < 400;
      redirectCount = response.request?._redirectable?._redirectCount || 0;
      finalUrl = response.request?.res?.responseUrl || url;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.warn(`[Health] Check failed for ${url}:`, (error as Error).message);
      statusCode = 0;
      isUp = false;
    }

    const responseTime = Date.now() - startTime;

    // Check SSL
    let sslValid = false;
    let sslExpiry: string | null = null;

    try {
      const sslResult = await this.checkSSL(url);
      sslValid = sslResult.valid;
      sslExpiry = sslResult.expiry;
    } catch {
      // SSL check failed — might be HTTP-only
    }

    const checkedAt = new Date().toISOString();

    const result: HealthResult = {
      url,
      statusCode,
      responseTime,
      isUp,
      sslValid,
      sslExpiry,
      redirectCount,
      finalUrl,
      checkedAt,
    };

    return result;
  }

  async checkSSL(url: string): Promise<SSLResult> {
    const parsedUrl = new URL(url);

    if (parsedUrl.protocol !== 'https:') {
      return { valid: false, expiry: null, issuer: null, daysRemaining: null };
    }

    return new Promise((resolve) => {
      const socket = tls.connect(
        {
          host: parsedUrl.hostname,
          port: parseInt(parsedUrl.port) || 443,
          servername: parsedUrl.hostname,
          timeout: 10000,
        },
        () => {
          const cert = socket.getPeerCertificate();
          socket.destroy();

          if (!cert || !cert.valid_to) {
            resolve({ valid: false, expiry: null, issuer: null, daysRemaining: null });
            return;
          }

          const expiryDate = new Date(cert.valid_to);
          const now = new Date();
          const daysRemaining = Math.floor(
            (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
          );

          resolve({
            valid: daysRemaining > 0,
            expiry: expiryDate.toISOString(),
            issuer: Array.isArray(cert.issuer?.O)
              ? cert.issuer.O.join(', ')
              : (cert.issuer?.O || null),
            daysRemaining,
          });
        }
      );

      socket.on('error', () => {
        socket.destroy();
        resolve({ valid: false, expiry: null, issuer: null, daysRemaining: null });
      });

      socket.setTimeout(10000, () => {
        socket.destroy();
        resolve({ valid: false, expiry: null, issuer: null, daysRemaining: null });
      });
    });
  }

  saveHealthLog(projectId: string, result: HealthResult): void {
    const db = getDatabase();
    const id = uuidv4();

    db.prepare(`
      INSERT INTO health_logs (id, project_id, url, status_code, response_time, ssl_valid, ssl_expiry, is_up, checked_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      projectId,
      result.url,
      result.statusCode,
      result.responseTime,
      result.sslValid ? 1 : 0,
      result.sslExpiry,
      result.isUp ? 1 : 0,
      result.checkedAt
    );

    log.info(`[Health] Saved health log for project ${projectId}`);
  }

  getHealthLogs(projectId: string, limit = 50): HealthResult[] {
    const db = getDatabase();
    const rows = db
      .prepare(
        'SELECT * FROM health_logs WHERE project_id = ? ORDER BY checked_at DESC LIMIT ?'
      )
      .all(projectId, limit) as any[];

    return rows.map((row) => ({
      url: row.url,
      statusCode: row.status_code,
      responseTime: row.response_time,
      isUp: row.is_up === 1,
      sslValid: row.ssl_valid === 1,
      sslExpiry: row.ssl_expiry,
      redirectCount: 0,
      finalUrl: row.url,
      checkedAt: row.checked_at,
    }));
  }

  getHealthStatus(result: HealthResult): 'healthy' | 'degraded' | 'down' {
    if (!result.isUp) return 'down';
    if (result.responseTime > 2000) return 'degraded';
    if (!result.sslValid && result.url.startsWith('https')) return 'degraded';
    return 'healthy';
  }
}

export const healthService = new HealthService();
