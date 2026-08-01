import { ipcMain, dialog, BrowserWindow } from 'electron';
import { markdownExporter } from '../../services/MarkdownExporter';
import { ollamaService } from '../../services/OllamaService';
import { projectManager } from '../../services/ProjectManager';
import fs from 'fs';
import log from 'electron-log';

export function registerExportHandlers(): void {
  ipcMain.handle('export:summary', async (_event, projectId: string) => {
    try {
      return markdownExporter.generateSummary(projectId);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] export:summary failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('export:techstack', async (_event, projectId: string) => {
    try {
      return markdownExporter.generateTechStack(projectId);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] export:techstack failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('export:architecture', async (_event, projectId: string) => {
    try {
      return markdownExporter.generateArchitecture(projectId);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] export:architecture failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('export:health', async (_event, projectId: string) => {
    try {
      return markdownExporter.generateHealth(projectId);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] export:health failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('export:full', async (_event, projectId: string) => {
    try {
      return markdownExporter.generateFull(projectId);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] export:full failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('export:save', async (event, content: string, defaultName: string) => {
    try {
      const window = BrowserWindow.fromWebContents(event.sender);
      const result = dialog.showSaveDialogSync(window!, {
        title: 'Save Report',
        defaultPath: defaultName,
        filters: [
          { name: 'Markdown', extensions: ['md'] },
          { name: 'All Files', extensions: ['*'] },
        ],
      });

      if (result) {
        fs.writeFileSync(result, content, 'utf-8');
        log.info(`[Export] File saved to: ${result}`);
        return true;
      }
      return false;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] export:save failed:', (error as Error).message);
      throw error;
    }
  });

  log.info('[IPC] Export handlers registered');
}
