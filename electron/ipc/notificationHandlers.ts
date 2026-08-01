import { ipcMain } from 'electron';
import { notificationService, NotificationCategory, NotificationPriority } from '../../services/NotificationService';
import log from 'electron-log';

export function registerNotificationHandlers(): void {
  ipcMain.handle('notification:list', async (_event, filters?: { category?: string; isRead?: number; priority?: string }) => {
    try {
      return notificationService.list(filters);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] notification:list failed:', (error as Error).message);
      return [];
    }
  });

  ipcMain.handle('notification:markRead', async (_event, id: string, isRead?: boolean) => {
    try {
      return notificationService.markRead(id, isRead);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] notification:markRead failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('notification:markAllRead', async () => {
    try {
      notificationService.markAllRead();
      return true;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] notification:markAllRead failed:', (error as Error).message);
      return false;
    }
  });

  ipcMain.handle('notification:delete', async (_event, id: string) => {
    try {
      notificationService.delete(id);
      return true;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] notification:delete failed:', (error as Error).message);
      return false;
    }
  });

  ipcMain.handle('notification:clearAll', async () => {
    try {
      notificationService.clearAll();
      return true;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] notification:clearAll failed:', (error as Error).message);
      return false;
    }
  });

  ipcMain.handle(
    'notification:simulate',
    async (
      _event,
      payload: {
        category: NotificationCategory;
        type: string;
        title: string;
        message: string;
        priority: NotificationPriority;
        projectId?: string | null;
        metadata?: unknown | null;
      }
    ) => {
      try {
        return notificationService.create(payload);
      } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
        log.error('[IPC] notification:simulate failed:', (error as Error).message);
        throw error;
      }
    }
  );

  log.info('[IPC] Notification handlers registered');
}
