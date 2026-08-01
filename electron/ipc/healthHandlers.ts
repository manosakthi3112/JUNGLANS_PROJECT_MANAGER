import { ipcMain } from 'electron';
import { healthService } from '../../services/HealthService';
import { analysisService } from '../../services/AnalysisService';
import { projectManager } from '../../services/ProjectManager';
import log from 'electron-log';

export function registerHealthHandlers(): void {
  ipcMain.handle('health:check', async (_event, url: string, projectId?: string) => {
    try {
      const result = await healthService.check(url);

      // Save to health logs if projectId provided
      if (projectId) {
        healthService.saveHealthLog(projectId, result);
        // Update project's last health
        projectManager.update(projectId, { lastHealth: result } as any);
      }

      return result;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] health:check failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('health:ssl', async (_event, url: string) => {
    try {
      const result = await healthService.checkSSL(url);
      return { valid: result.valid, expiry: result.expiry };
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] health:ssl failed:', (error as Error).message);
      return { valid: false, expiry: null };
    }
  });

  ipcMain.handle('health:analyze', async (_event, url: string) => {
    try {
      return await analysisService.analyze(url);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] health:analyze failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('health:getLogs', async (_event, projectId: string, limit?: number) => {
    try {
      return healthService.getHealthLogs(projectId, limit);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] health:getLogs failed:', (error as Error).message);
      return [];
    }
  });

  log.info('[IPC] Health handlers registered');
}
