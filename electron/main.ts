import dotenv from 'dotenv';
// Load environment variables immediately
dotenv.config();

import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import { initDatabase, closeDatabase } from '../database/db';
import { registerProjectHandlers } from './ipc/projectHandlers';
import { registerGitHubHandlers } from './ipc/githubHandlers';
import { registerGitHandlers } from './ipc/gitHandlers';
import { githubService } from '../services/GitHubService';
import { registerHealthHandlers } from './ipc/healthHandlers';
import { registerExportHandlers } from './ipc/exportHandlers';
import { registerActivityHandlers } from './ipc/activityHandlers';
import { registerTeamHandlers } from './ipc/teamHandlers';
import { registerAnalyticsHandlers } from './ipc/analyticsHandlers';
import { registerNotificationHandlers } from './ipc/notificationHandlers';
import { registerTimelineHandlers } from './ipc/timelineHandlers';
import { registerExplorerHandlers } from './ipc/explorerHandlers';
import { registerAiHandlers } from './ipc/aiHandlers';
import { registerDatabaseHandlers } from './ipc/dbHandlers';
import { registerSearchHandlers } from './ipc/searchHandlers';
import { registerTemplateHandlers } from './ipc/templateHandlers';
import { registerNoteHandlers } from './ipc/noteHandlers';
import { notificationService } from '../services/NotificationService';
import log from 'electron-log';

// Configure logging
log.transports.file.level = (process.env.LOG_LEVEL as any) || 'info';
log.transports.console.level = 'debug';

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: 'Junglans Project Manager',
    icon: path.join(__dirname, '../assets/icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    frame: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#ffffff',
      symbolColor: '#1f2937',
      height: 36,
    },
    backgroundColor: '#ffffff',
    show: false,
  });

  // Show window when ready to prevent visual flash
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Load the app
  if (process.env.NODE_ENV === 'development' || process.env.VITE_DEV_SERVER_URL) {
    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
    mainWindow.loadURL(devUrl);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerDialogHandlers(): void {
  ipcMain.handle('dialog:selectFolder', async (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    const result = dialog.showOpenDialogSync(window!, {
      properties: ['openDirectory'],
      title: 'Select Project Folder',
    });
    return result ? result[0] : null;
  });

  ipcMain.handle('dialog:selectFiles', async (event, filters?: { name: string; extensions: string[] }[]) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    const result = dialog.showOpenDialogSync(window!, {
      properties: ['openFile', 'multiSelections'],
      title: 'Select Documents',
      filters: filters || [
        { name: 'Documents', extensions: ['pdf', 'md', 'docx', 'txt'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    return result || null;
  });

  // Window control handlers for frameless window
  ipcMain.handle('window:minimize', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize();
  });

  ipcMain.handle('window:maximize', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win?.isMaximized()) {
      win.unmaximize();
    } else {
      win?.maximize();
    }
  });

  ipcMain.handle('window:close', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close();
  });

  log.info('[IPC] Dialog handlers registered');
}

// App lifecycle
app.whenReady().then(async () => {
  log.info('[App] Starting Junglans Project Manager...');

  // Initialize GitHub token from env
  if (process.env.GITHUB_TOKEN) {
    githubService.setToken(process.env.GITHUB_TOKEN);
    log.info('[GitHub] Token loaded from environment');
  }

  // Initialize database (async — sql.js needs WASM loading)
  await initDatabase();

  // Register all IPC handlers
  registerProjectHandlers();
  registerGitHubHandlers();
  registerGitHandlers();
  registerHealthHandlers();
  registerExportHandlers();
  registerActivityHandlers();
  registerTeamHandlers();
  registerAnalyticsHandlers();
  registerNotificationHandlers();
  registerAiHandlers();
  registerTimelineHandlers();
  registerExplorerHandlers();
  registerDatabaseHandlers();
  registerSearchHandlers();
  registerTemplateHandlers();
  registerNoteHandlers();
  registerDialogHandlers();

  // Start background notification scheduler
  notificationService.startScheduler();

  // Create the main window
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });

  log.info('[App] Junglans Project Manager started successfully');
});

app.on('window-all-closed', () => {
  notificationService.stopScheduler();
  closeDatabase();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  notificationService.stopScheduler();
  closeDatabase();
});
