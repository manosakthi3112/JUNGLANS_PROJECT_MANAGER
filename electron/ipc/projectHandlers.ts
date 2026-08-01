import { ipcMain } from 'electron';
import { projectManager } from '../../services/ProjectManager';
import log from 'electron-log';
import fs from 'fs';

export function registerProjectHandlers(): void {
  ipcMain.handle('project:create', async (_event, payload) => {
    try {
      return projectManager.create(payload);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] project:create failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('project:list', async (_event, includeArchived?: boolean) => {
    try {
      return projectManager.list(includeArchived);
    } catch (err: unknown) {
      log.error('[IPC] project:list failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('project:get', async (_event, id: string) => {
    try {
      return projectManager.getById(id);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] project:get failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('project:update', async (_event, id: string, data: unknown) => {
    try {
      return projectManager.update(id, data);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] project:update failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('project:delete', async (_event, id: string) => {
    try {
      projectManager.delete(id);
    } catch (err: unknown) {
      log.error('[IPC] project:delete failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('project:archive', async (_event, id: string) => {
    try {
      return projectManager.archive(id);
    } catch (err: unknown) {
      log.error('[IPC] project:archive failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('project:restore', async (_event, id: string) => {
    try {
      return projectManager.restore(id);
    } catch (err: unknown) {
      log.error('[IPC] project:restore failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('project:hardDelete', async (_event, id: string) => {
    try {
      projectManager.hardDelete(id);
    } catch (err: unknown) {
      log.error('[IPC] project:hardDelete failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('project:addDocument', async (_event, projectId: string, filePath: string) => {
    try {
      return projectManager.addDocument(projectId, filePath);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] project:addDocument failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('project:removeDocument', async (_event, documentId: string) => {
    try {
      return projectManager.removeDocument(documentId);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] project:removeDocument failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('project:readDocument', async (_event, filePath: string) => {
    try {
      if (!fs.existsSync(filePath)) {
        throw new Error(`File does not exist: ${filePath}`);
      }
      return fs.readFileSync(filePath, 'utf-8');
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] project:readDocument failed:', (error as Error).message);
      throw error;
    }
  });

  log.info('[IPC] Project handlers registered');
}
