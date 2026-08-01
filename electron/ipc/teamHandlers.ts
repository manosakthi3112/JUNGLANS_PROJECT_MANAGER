import { ipcMain } from 'electron';
import { teamService } from '../../services/TeamService';
import log from 'electron-log';

export function registerTeamHandlers(): void {
  ipcMain.handle('team:list', async () => {
    try {
      return teamService.list();
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] team:list failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('team:create', async (_event, payload: unknown) => {
    try {
      return teamService.create(payload);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] team:create failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('team:update', async (_event, id: string, payload: unknown) => {
    try {
      return teamService.update(id, payload);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] team:update failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('team:delete', async (_event, id: string) => {
    try {
      return teamService.delete(id);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] team:delete failed:', (error as Error).message);
      throw error;
    }
  });

  log.info('[IPC] Team handlers registered');
}
