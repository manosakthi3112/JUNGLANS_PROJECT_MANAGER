import { ipcMain } from 'electron';
import { gitService } from '../../services/GitService';
import log from 'electron-log';

export function registerGitHandlers(): void {
  ipcMain.handle('git:isRepo', async (_event, folderPath: string) => {
    try {
      return gitService.isGitRepository(folderPath);
    } catch (err: unknown) {
      log.error('[IPC] git:isRepo failed:', (err as Error).message);
      return false;
    }
  });

  ipcMain.handle('git:commitCount', async (_event, folderPath: string) => {
    try {
      return gitService.getCommitCount(folderPath);
    } catch (err: unknown) {
      log.error('[IPC] git:commitCount failed:', (err as Error).message);
      return 0;
    }
  });

  ipcMain.handle('git:recentCommits', async (_event, folderPath: string, projectName: string, limit?: number) => {
    try {
      return gitService.getRecentCommits(folderPath, projectName, limit);
    } catch (err: unknown) {
      log.error('[IPC] git:recentCommits failed:', (err as Error).message);
      return [];
    }
  });

  ipcMain.handle('git:contributorsCount', async (_event, folderPath: string) => {
    try {
      return gitService.getContributorsCount(folderPath);
    } catch (err: unknown) {
      log.error('[IPC] git:contributorsCount failed:', (err as Error).message);
      return 0;
    }
  });

  log.info('[IPC] Git handlers registered');
}
