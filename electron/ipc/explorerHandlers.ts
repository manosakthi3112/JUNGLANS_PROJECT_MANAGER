import { ipcMain } from 'electron';
import { projectScannerService } from '../../services/ProjectScannerService';
import { geminiService } from '../../services/GeminiService';
import { openRouterService } from '../../services/OpenRouterService';
import log from 'electron-log';
import fs from 'fs';

export function registerExplorerHandlers(): void {
  ipcMain.handle('explorer:scanProject', async (_event, dirPath: string, includeHidden?: boolean) => {
    try {
      return projectScannerService.scanProject(dirPath, includeHidden || false);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] explorer:scanProject failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('explorer:getFileDetails', async (_event, filePath: string) => {
    try {
      return projectScannerService.getFileDetails(filePath);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] explorer:getFileDetails failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('explorer:explainFile', async (_event, filePath: string, provider: 'gemini' | 'openrouter', apiKey: string, model?: string) => {
    try {
      if (!fs.existsSync(filePath)) {
        throw new Error(`File does not exist: ${filePath}`);
      }
      
      const content = fs.readFileSync(filePath, 'utf-8');
      
      if (provider === 'gemini') {
        return await geminiService.explainFile(filePath, content, apiKey);
      } else {
        return await openRouterService.explainFile(filePath, content, apiKey);
      }
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] explorer:explainFile failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('explorer:auditProject', async (_event, dirPath: string) => {
    try {
      const duplicates = projectScannerService.detectDuplicates(dirPath);
      const deadFiles = projectScannerService.detectDeadFiles(dirPath);
      return { duplicates, deadFiles };
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] explorer:auditProject failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('explorer:getDependencies', async (_event, filePath: string) => {
    try {
      return projectScannerService.generateMermaidGraph(filePath);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] explorer:getDependencies failed:', (error as Error).message);
      throw error;
    }
  });

  log.info('[IPC] Explorer handlers registered');
}
