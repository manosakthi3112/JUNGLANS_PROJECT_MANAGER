import { ipcMain } from 'electron';
import { ProjectNotesService } from '../../services/ProjectNotesService';
import log from 'electron-log';

export function registerNoteHandlers(): void {
  ipcMain.handle('note:get', async (_event, projectId: string) => {
    try {
      return ProjectNotesService.get(projectId);
    } catch (err: unknown) {
      log.error('[IPC] note:get failed:', (err as Error).message);
      return null;
    }
  });

  ipcMain.handle('note:upsert', async (_event, projectId: string, content: string) => {
    try {
      return ProjectNotesService.upsert(projectId, content);
    } catch (err: unknown) {
      log.error('[IPC] note:upsert failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('note:delete', async (_event, projectId: string) => {
    try {
      ProjectNotesService.delete(projectId);
    } catch (err: unknown) {
      log.error('[IPC] note:delete failed:', (err as Error).message);
      throw err;
    }
  });

  log.info('[IPC] Note handlers registered');
}
