import { create } from 'zustand';
import { ActivityLog, ActivityLogPayload, WeeklySummary } from '../types/Activity';

interface ActivityState {
  logs: ActivityLog[];
  isLoading: boolean;
  error: string | null;
  selectedWeekStart: string; // YYYY-MM-DD
  selectedWeekEnd: string;   // YYYY-MM-DD

  // Actions
  setWeekRange: (start: string, end: string) => void;
  fetchWeeklyLogs: () => Promise<void>;
  createLog: (payload: ActivityLogPayload) => Promise<ActivityLog>;
  updateLog: (id: string, payload: Partial<ActivityLogPayload>) => Promise<ActivityLog>;
  deleteLog: (id: string) => Promise<void>;
  exportWeeklyExcel: () => Promise<boolean>;
  clearError: () => void;
  getWeeklySummary: () => WeeklySummary;
}

// Date helpers
export function getWeekRange(date: Date) {
  const currentDay = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
  
  const monday = new Date(date);
  monday.setDate(date.getDate() + distanceToMonday);
  
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  
  return {
    start: formatDate(monday),
    end: formatDate(sunday),
  };
}

export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const initialRange = getWeekRange(new Date());

export const useActivityStore = create<ActivityState>((set, get) => ({
  logs: [],
  isLoading: false,
  error: null,
  selectedWeekStart: initialRange.start,
  selectedWeekEnd: initialRange.end,

  setWeekRange: (start, end) => {
    set({ selectedWeekStart: start, selectedWeekEnd: end });
  },

  fetchWeeklyLogs: async () => {
    set({ isLoading: true, error: null });
    try {
      const { selectedWeekStart, selectedWeekEnd } = get();
      const result = await window.api.activity.list(selectedWeekStart, selectedWeekEnd);
      set({ logs: result, isLoading: false });
    } catch (error: unknown) {
      set({ error: (error as Error).message || 'Failed to fetch weekly logs', isLoading: false });
    }
  },

  createLog: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const newLog = await window.api.activity.create(payload);
      set({ isLoading: false });
      // Refresh list to keep sorting and project joins correct
      await get().fetchWeeklyLogs();
      return newLog;
    } catch (error: unknown) {
      set({ error: (error as Error).message || 'Failed to create log entry', isLoading: false });
      throw error;
    }
  },

  updateLog: async (id, payload) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await window.api.activity.update(id, payload);
      set({ isLoading: false });
      await get().fetchWeeklyLogs();
      return updated;
    } catch (error: unknown) {
      set({ error: (error as Error).message || 'Failed to update log entry', isLoading: false });
      throw error;
    }
  },

  deleteLog: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await window.api.activity.delete(id);
      set((state) => ({
        logs: state.logs.filter((l) => l.id !== id),
        isLoading: false,
      }));
    } catch (error: unknown) {
      set({ error: (error as Error).message || 'Failed to delete log entry', isLoading: false });
      throw error;
    }
  },

  exportWeeklyExcel: async () => {
    set({ isLoading: true, error: null });
    try {
      const { selectedWeekStart, selectedWeekEnd } = get();
      const success = await window.api.activity.exportWeekly(selectedWeekStart, selectedWeekEnd);
      set({ isLoading: false });
      return success;
    } catch (error: unknown) {
      set({ error: (error as Error).message || 'Failed to export Excel report', isLoading: false });
      return false;
    }
  },

  clearError: () => set({ error: null }),

  getWeeklySummary: () => {
    const { logs } = get();
    let totalHours = 0;
    
    // Group status per date to avoid double counting
    const dateStatusMap = new Map<string, Set<string>>();
    logs.forEach((log) => {
      if (!dateStatusMap.has(log.date)) {
        dateStatusMap.set(log.date, new Set());
      }
      dateStatusMap.get(log.date)!.add(log.status);
      if (log.status === 'working') {
        totalHours += log.totalHours || 0;
      }
    });

    let workingDays = 0;
    let holidayDays = 0;
    let leaveDays = 0;

    dateStatusMap.forEach((statuses) => {
      // Priority: working > holiday > leave
      if (statuses.has('working')) {
        workingDays++;
      } else if (statuses.has('holiday')) {
        holidayDays++;
      } else if (statuses.has('leave')) {
        leaveDays++;
      }
    });

    return {
      totalHours: parseFloat(totalHours.toFixed(2)),
      workingDays,
      holidayDays,
      leaveDays,
    };
  },
}));
