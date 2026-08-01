import { ipcMain, dialog, BrowserWindow } from 'electron';
import { activityService } from '../../services/ActivityService';
import log from 'electron-log';

export function registerActivityHandlers(): void {
  ipcMain.handle('activity:list', async (_event, startDate?: string, endDate?: string) => {
    try {
      return activityService.getLogs(startDate, endDate);
    } catch (err: unknown) {
      log.error('[IPC] activity:list failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('activity:getByProject', async (_event, projectId: string, limit?: number) => {
    try {
      return activityService.getLogsByProject(projectId, limit);
    } catch (err: unknown) {
      log.error('[IPC] activity:getByProject failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('activity:getTotalHoursByProject', async (_event, projectId: string) => {
    try {
      return activityService.getTotalHoursByProject(projectId);
    } catch (err: unknown) {
      log.error('[IPC] activity:getTotalHoursByProject failed:', (err as Error).message);
      return 0;
    }
  });

  ipcMain.handle('activity:create', async (_event, payload: unknown) => {
    try {
      return activityService.create(payload);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] activity:create failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('activity:update', async (_event, id: string, payload: unknown) => {
    try {
      return activityService.update(id, payload);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] activity:update failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('activity:delete', async (_event, id: string) => {
    try {
      return activityService.delete(id);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] activity:delete failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('activity:exportWeekly', async (event, startDate: string, endDate: string) => {
    try {
      const window = BrowserWindow.fromWebContents(event.sender);
      const defaultName = `Weekly_Activity_Log_${startDate}_to_${endDate}.xlsx`;
      
      const result = await dialog.showSaveDialog(window!, {
        title: 'Export Weekly Activity Log',
        defaultPath: defaultName,
        filters: [
          { name: 'Excel Worksheet', extensions: ['xlsx'] },
          { name: 'All Files', extensions: ['*'] }
        ]
      });

      if (result.filePath) {
        return await activityService.exportWeeklyExcel(startDate, endDate, result.filePath);
      }
      return false;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] activity:exportWeekly failed:', (error as Error).message);
      throw error;
    }
  });

  log.info('[IPC] Activity handlers registered');
}
