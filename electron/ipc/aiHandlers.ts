import { ipcMain, BrowserWindow } from 'electron';
import { geminiService } from '../../services/GeminiService';
import { openRouterService } from '../../services/OpenRouterService';
import { ollamaService } from '../../services/OllamaService';
import { getDatabase } from '../../database/db';
import log from 'electron-log';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';

let isCancelled = false;

const SYSTEM_PROMPT = `You are a senior technical writer and software architect analyzing a local codebase.
Generate a comprehensive Project Architecture Report in Markdown.
Structure your report with:
1. Executive Summary
2. Core Technologies Used
3. High-Level Architecture
4. Component Details
5. Development Setup & Notes`;

export function registerAiHandlers(): void {
  ipcMain.handle('ai:generateGeminiReport', async (event, projectId: string, folderPath: string, model: string, apiKey: string) => {
    isCancelled = false;
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return;

    try {
      const report = await geminiService.generateReportStream(
        folderPath,
        model,
        SYSTEM_PROMPT,
        apiKey,
        (chunk) => {
          if (!isCancelled) {
            window.webContents.send('ai:chunk', chunk);
          }
        }
      );

      if (isCancelled) {
        log.info('[AI IPC] Report generation cancelled');
        return 'Generation cancelled by user.';
      }

      await saveReport(projectId, report);
      return report;
    } catch (error: unknown) {
      log.error('[AI IPC] Gemini report error:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('ai:generateOpenRouterReport', async (event, projectId: string, folderPath: string, model: string, apiKey: string) => {
    isCancelled = false;
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return;

    try {
      const report = await openRouterService.generateReportStream(
        folderPath,
        model,
        SYSTEM_PROMPT,
        apiKey,
        (chunk) => {
          if (!isCancelled) {
            window.webContents.send('ai:chunk', chunk);
          }
        }
      );

      if (isCancelled) {
        log.info('[AI IPC] Report generation cancelled');
        return 'Generation cancelled by user.';
      }

      await saveReport(projectId, report);
      return report;
    } catch (error: unknown) {
      log.error('[AI IPC] OpenRouter report error:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('ai:generateOllamaReport', async (event, projectId: string, folderPath: string, model: string) => {
    isCancelled = false;
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return;

    try {
      const report = await ollamaService.generateReportStream(
        folderPath,
        model,
        SYSTEM_PROMPT,
        (chunk) => {
          if (!isCancelled) {
            window.webContents.send('ai:chunk', chunk);
          }
        }
      );

      if (isCancelled) {
        log.info('[AI IPC] Report generation cancelled');
        return 'Generation cancelled by user.';
      }

      await saveReport(projectId, report);
      return report;
    } catch (error: unknown) {
      log.error('[AI IPC] Ollama report error:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('ai:checkOllama', async () => {
    try {
      return await ollamaService.isAvailable();
    } catch {
      return false;
    }
  });

  ipcMain.handle('ai:listOllamaModels', async () => {
    try {
      return await ollamaService.listModels();
    } catch {
      return [];
    }
  });

  ipcMain.handle('ai:cancelStream', () => {
    isCancelled = true;
  });
}

async function saveReport(projectId: string, reportContent: string) {
  const db = getDatabase();
  const dbRecord = db.prepare('SELECT folder_path, name FROM projects WHERE id = ?').get(projectId) as { folder_path: string; name: string } | undefined;
  if (!dbRecord) {
    throw new Error('Project not found');
  }

  const reportsDir = path.join(dbRecord.folder_path, '.junglans', 'reports');
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `Architecture_Report_${timestamp}.md`;
  const filePath = path.join(reportsDir, fileName);

  fs.writeFileSync(filePath, reportContent, 'utf-8');

  // Register in DB
  const docId = `doc_${uuidv4()}`;
  db.prepare(`
    INSERT INTO documents (id, project_id, file_path, file_name, doc_type, is_ai_generated, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    docId,
    projectId,
    filePath,
    fileName,
    'markdown',
    1,
    new Date().toISOString()
  );
}
