import { ipcMain } from 'electron';
import { githubService } from '../../services/GitHubService';
import log from 'electron-log';

export function registerGitHubHandlers(): void {
  ipcMain.handle('github:validateRepo', async (_event, url: string) => {
    try {
      return await githubService.validateRepo(url);
    } catch (err: unknown) {
      log.error('[IPC] github:validateRepo failed:', (err as Error).message);
      return false;
    }
  });

  ipcMain.handle('github:getMetadata', async (_event, url: string) => {
    try {
      return await githubService.getMetadata(url);
    } catch (err: unknown) {
      log.error('[IPC] github:getMetadata failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('github:detectPages', async (_event, url: string) => {
    try {
      return await githubService.detectPages(url);
    } catch (err: unknown) {
      log.error('[IPC] github:detectPages failed:', (err as Error).message);
      return { hasPages: false };
    }
  });

  // --- New handlers ---

  ipcMain.handle('github:setToken', async (_event, token: string) => {
    try {
      githubService.setToken(token);
      return true;
    } catch (err: unknown) {
      log.error('[IPC] github:setToken failed:', (err as Error).message);
      return false;
    }
  });

  ipcMain.handle('github:checkTokenScopes', async () => {
    try {
      return await githubService.checkTokenScopes();
    } catch (err: unknown) {
      log.error('[IPC] github:checkTokenScopes failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('github:getUser', async () => {
    try {
      return await githubService.getUser();
    } catch (err: unknown) {
      log.error('[IPC] github:getUser failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('github:getUserRepos', async (_event, page?: number, perPage?: number) => {
    try {
      return await githubService.getUserRepos(page, perPage);
    } catch (err: unknown) {
      log.error('[IPC] github:getUserRepos failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle('github:getBranches', async (_event, owner: string, repo: string) => {
    try {
      return await githubService.getBranches(owner, repo);
    } catch (err: unknown) {
      log.error('[IPC] github:getBranches failed:', (err as Error).message);
      throw err;
    }
  });

  ipcMain.handle(
    'github:getCommits',
    async (_event, owner: string, repo: string, branch?: string, page?: number) => {
      try {
        return await githubService.getCommits(owner, repo, branch, page);
      } catch (err: unknown) {
        log.error('[IPC] github:getCommits failed:', (err as Error).message);
        throw err;
      }
    }
  );

  ipcMain.handle(
    'github:getFileTree',
    async (_event, owner: string, repo: string, branch?: string) => {
      try {
        return await githubService.getFileTree(owner, repo, branch);
      } catch (err: unknown) {
        log.error('[IPC] github:getFileTree failed:', (err as Error).message);
        throw err;
      }
    }
  );

  ipcMain.handle(
    'github:getDirContents',
    async (_event, owner: string, repo: string, path: string, branch?: string) => {
      try {
        return await githubService.getDirContents(owner, repo, path, branch);
      } catch (err: unknown) {
        log.error('[IPC] github:getDirContents failed:', (err as Error).message);
        throw err;
      }
    }
  );

  ipcMain.handle(
    'github:getFileContent',
    async (_event, owner: string, repo: string, path: string, branch?: string) => {
      try {
        return await githubService.getFileContent(owner, repo, path, branch);
      } catch (err: unknown) {
        log.error('[IPC] github:getFileContent failed:', (err as Error).message);
        throw err;
      }
    }
  );

  log.info('[IPC] GitHub handlers registered');
}
