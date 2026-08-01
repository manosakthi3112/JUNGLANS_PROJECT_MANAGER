import { ipcMain, dialog, BrowserWindow } from 'electron';
import { analyticsService } from '../../services/AnalyticsService';
import log from 'electron-log';

export function registerAnalyticsHandlers(): void {
  ipcMain.handle('analytics:getSummary', async (_event, startDate?: string, endDate?: string) => {
    try {
      return await analyticsService.getSummary(startDate, endDate);
    } catch (err: unknown) {
      log.error('[IPC] analytics:getSummary failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('analytics:getProjectAnalytics', async (_event, projectId: string) => {
    try {
      return await analyticsService.getProjectAnalytics(projectId);
    } catch (err: unknown) {
      log.error('[IPC] analytics:getProjectAnalytics failed:', (err as Error).message);
      return null;
    }
  });

  ipcMain.handle('analytics:export', async (event, startDate?: string, endDate?: string) => {
    try {
      const window = BrowserWindow.fromWebContents(event.sender);
      const todayStr = new Date().toISOString().split('T')[0];
      const defaultName = `Analytics_Report_${startDate || todayStr}_to_${endDate || todayStr}.xlsx`;

      const result = await dialog.showSaveDialog(window!, {
        title: 'Export Analytics Report',
        defaultPath: defaultName,
        filters: [
          { name: 'Excel Worksheet', extensions: ['xlsx'] },
          { name: 'All Files', extensions: ['*'] }
        ]
      });

      if (result.filePath) {
        // Fallback dates if empty
        const sDate = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const eDate = endDate || todayStr;
        return await analyticsService.exportAnalyticsExcel(sDate, eDate, result.filePath);
      }
      return false;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] analytics:export failed:', (error as Error).message);
      throw error;
    }
  });

  log.info('[IPC] Analytics handlers registered');
}
