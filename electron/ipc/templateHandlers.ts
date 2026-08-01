import { ipcMain } from 'electron';
import { ProjectTemplateManager } from '../../services/ProjectTemplateManager';
import log from 'electron-log';

export function registerTemplateHandlers(): void {
  ipcMain.handle('template:list', async () => {
    try {
      return ProjectTemplateManager.list();
    } catch (err: unknown) {
      log.error('[IPC] template:list failed:', (err as Error).message);
      return [];
    }
  });

  ipcMain.handle('template:get', async (_event, id: string) => {
    try {
      return ProjectTemplateManager.get(id);
    } catch (err: unknown) {
      log.error('[IPC] template:get failed:', (err as Error).message);
      return null;
    }
  });

  ipcMain.handle('template:create', async (_event, payload: any) => {
    try {
      return ProjectTemplateManager.create(payload);
    } catch (err: unknown) {
      log.error('[IPC] template:create failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('template:delete', async (_event, id: string) => {
    try {
      ProjectTemplateManager.delete(id);
    } catch (err: unknown) {
      log.error('[IPC] template:delete failed:', (err as Error).message);
      throw err;
    }
  });

  log.info('[IPC] Template handlers registered');
}
