import { ipcMain, dialog, BrowserWindow, app } from 'electron';
import fs from 'fs';
import path from 'path';
import log from 'electron-log';

export function registerDatabaseHandlers(): void {
  ipcMain.handle('db:getInfo', async () => {
    try {
      const userDataPath = app.getPath('userData');
      const dbPath = path.join(userDataPath, 'project-manager.db');
      if (!fs.existsSync(dbPath)) {
        return { path: dbPath, exists: false, size: 0, lastModified: null };
      }
      const stats = fs.statSync(dbPath);
      return {
        path: dbPath,
        exists: true,
        size: stats.size,
        lastModified: stats.mtime.toISOString(),
      };
    } catch (err: unknown) {
      log.error('[IPC] db:getInfo failed:', (err as Error).message);
      return { path: '', exists: false, size: 0, lastModified: null };
    }
  });

  ipcMain.handle('db:backup', async (event) => {
    try {
      const userDataPath = app.getPath('userData');
      const dbPath = path.join(userDataPath, 'project-manager.db');
      if (!fs.existsSync(dbPath)) {
        throw new Error('Database file not found');
      }

      const window = BrowserWindow.fromWebContents(event.sender);
      const defaultName = `junglans-backup-${new Date().toISOString().split('T')[0]}.db`;
      const result = await dialog.showSaveDialog(window!, {
        title: 'Backup Database',
        defaultPath: defaultName,
        filters: [
          { name: 'SQLite Database', extensions: ['db'] },
          { name: 'All Files', extensions: ['*'] },
        ],
      });

      if (result.filePath) {
        fs.copyFileSync(dbPath, result.filePath);
        const stats = fs.statSync(result.filePath);
        log.info(`[DB] Backup saved to ${result.filePath} (${stats.size} bytes)`);
        return { success: true, path: result.filePath, size: stats.size };
      }
      return { success: false };
    } catch (err: unknown) {
      log.error('[IPC] db:backup failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('db:restore', async (event) => {
    try {
      const window = BrowserWindow.fromWebContents(event.sender);
      const result = await dialog.showOpenDialogSync(window!, {
        title: 'Restore Database from Backup',
        filters: [
          { name: 'SQLite Database', extensions: ['db'] },
          { name: 'All Files', extensions: ['*'] },
        ],
        properties: ['openFile'],
      });

      if (result && result.length > 0) {
        const backupPath = result[0];
        if (!fs.existsSync(backupPath)) {
          throw new Error('Selected backup file does not exist');
        }

        const userDataPath = app.getPath('userData');
        const dbPath = path.join(userDataPath, 'project-manager.db');

        // Create a backup of current db before restoring
        const preRestoreBackup = dbPath + '.pre-restore-backup';
        if (fs.existsSync(dbPath)) {
          fs.copyFileSync(dbPath, preRestoreBackup);
        }

        // Copy the backup over the current db
        fs.copyFileSync(backupPath, dbPath);
        const stats = fs.statSync(backupPath);

        log.info(`[DB] Database restored from ${backupPath}`);
        return {
          success: true,
          path: backupPath,
          size: stats.size,
          note: 'App will restart to load the restored database. A pre-restore backup was saved.',
        };
      }
      return { success: false };
    } catch (err: unknown) {
      log.error('[IPC] db:restore failed:', (err as Error).message);
      throw err;
    }
  });

  log.info('[IPC] Database handlers registered');
}
