import { create } from 'zustand';
import { HealthResult, AnalysisResult } from '../types/Health';

interface HealthState {
  healthResults: Record<string, HealthResult>;
  analysisResults: Record<string, AnalysisResult>;
  healthLogs: Record<string, HealthResult[]>;
  isChecking: Record<string, boolean>;
  isAnalyzing: Record<string, boolean>;
  error: string | null;

  // Actions
  checkHealth: (url: string, projectId: string) => Promise<HealthResult>;
  analyzeWebpage: (url: string, projectId: string) => Promise<AnalysisResult>;
  fetchHealthLogs: (projectId: string) => Promise<void>;
  clearError: () => void;
}

export const useHealthStore = create<HealthState>((set, get) => ({
  healthResults: {},
  analysisResults: {},
  healthLogs: {},
  isChecking: {},
  isAnalyzing: {},
  error: null,

  checkHealth: async (url, projectId) => {
    set((state) => ({
      isChecking: { ...state.isChecking, [projectId]: true },
      error: null,
    }));

    try {
      const result = await window.api.health.check(url, projectId);
      set((state) => ({
        healthResults: { ...state.healthResults, [projectId]: result },
        isChecking: { ...state.isChecking, [projectId]: false },
      }));
      return result;
    } catch (error: unknown) {
      set((state) => ({
        isChecking: { ...state.isChecking, [projectId]: false },
        error: (error as Error).message,
      }));
      throw error;
    }
  },

  analyzeWebpage: async (url, projectId) => {
    set((state) => ({
      isAnalyzing: { ...state.isAnalyzing, [projectId]: true },
      error: null,
    }));

    try {
      const result = await window.api.health.analyze(url);
      set((state) => ({
        analysisResults: { ...state.analysisResults, [projectId]: result },
        isAnalyzing: { ...state.isAnalyzing, [projectId]: false },
      }));
      return result;
    } catch (error: unknown) {
      set((state) => ({
        isAnalyzing: { ...state.isAnalyzing, [projectId]: false },
        error: (error as Error).message,
      }));
      throw error;
    }
  },

  fetchHealthLogs: async (projectId) => {
    try {
      const logs = await window.api.health.getLogs(projectId);
      set((state) => ({
        healthLogs: { ...state.healthLogs, [projectId]: logs },
      }));
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  clearError: () => set({ error: null }),
}));
