import { create } from 'zustand';
import { DashboardSummary } from '../types/Analytics';

interface AnalyticsState {
  summary: DashboardSummary | null;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  isLoading: boolean;
  error: string | null;

  setDates: (start: string, end: string) => void;
  fetchSummary: () => Promise<void>;
  exportExcel: () => Promise<boolean>;
  clearError: () => void;
}

// Default range: last 30 days
const getInitialRange = () => {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 30);
  
  const formatDate = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };
  
  return {
    start: formatDate(start),
    end: formatDate(end)
  };
};

const initialRange = getInitialRange();

export const useAnalyticsStore = create<AnalyticsState>((set, get) => ({
  summary: null,
  startDate: initialRange.start,
  endDate: initialRange.end,
  isLoading: false,
  error: null,

  setDates: (start, end) => {
    set({ startDate: start, endDate: end });
  },

  fetchSummary: async () => {
    set({ isLoading: true, error: null });
    try {
      const { startDate, endDate } = get();
      const result = await window.api.analytics.getSummary(startDate, endDate);
      set({ summary: result, isLoading: false });
    } catch (error: unknown) {
      set({ error: (error as Error).message || 'Failed to fetch analytics summary', isLoading: false });
    }
  },

  exportExcel: async () => {
    set({ isLoading: true, error: null });
    try {
      const { startDate, endDate } = get();
      const success = await window.api.analytics.export(startDate, endDate);
      set({ isLoading: false });
      return success;
    } catch (error: unknown) {
      set({ error: (error as Error).message || 'Failed to export analytics report', isLoading: false });
      return false;
    }
  },

  clearError: () => set({ error: null }),
}));
