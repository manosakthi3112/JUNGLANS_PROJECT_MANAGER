import { ipcMain } from 'electron';
import { timelineService } from '../../services/TimelineService';
import log from 'electron-log';

export function registerTimelineHandlers(): void {
  ipcMain.handle('timeline:listMilestones', async (_event, projectId: string) => {
    try {
      return timelineService.listMilestones(projectId);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] timeline:listMilestones failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('timeline:createMilestone', async (_event, payload) => {
    try {
      return timelineService.createMilestone(payload);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] timeline:createMilestone failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('timeline:updateMilestone', async (_event, id: string, payload) => {
    try {
      return timelineService.updateMilestone(id, payload);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] timeline:updateMilestone failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('timeline:deleteMilestone', async (_event, id: string) => {
    try {
      timelineService.deleteMilestone(id);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] timeline:deleteMilestone failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('timeline:updateProjectPlanning', async (_event, projectId: string, payload) => {
    try {
      timelineService.updateProjectPlanning(projectId, payload);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] timeline:updateProjectPlanning failed:', (error as Error).message);
      throw error;
    }
  });

  ipcMain.handle('timeline:getAnalytics', async (_event, projectId: string) => {
    try {
      return timelineService.getTimelineAnalytics(projectId);
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[IPC] timeline:getAnalytics failed:', (error as Error).message);
      throw error;
    }
  });

  log.info('[IPC] Timeline handlers registered');
}
