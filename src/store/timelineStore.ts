import { create } from 'zustand';
import { Milestone, TimelineAnalytics } from '../types/Milestone';
import { useProjectStore } from './projectStore';

interface TimelineState {
  milestones: Milestone[];
  analytics: TimelineAnalytics | null;
  isLoading: boolean;
  error: string | null;
  zoomLevel: 'day' | 'week' | 'month' | 'quarter' | 'year';
  filterPhase: string;
  filterStatus: string;
  filterMember: string;

  // Actions
  setZoomLevel: (level: 'day' | 'week' | 'month' | 'quarter' | 'year') => void;
  setFilterPhase: (phase: string) => void;
  setFilterStatus: (status: string) => void;
  setFilterMember: (memberId: string) => void;
  fetchTimeline: (projectId: string) => Promise<void>;
  refreshMilestones: (projectId: string) => Promise<void>;
  createMilestone: (payload: {
    projectId: string;
    name: string;
    description?: string | null;
    startDate: string;
    targetDate: string;
    completionDate?: string | null;
    status?: 'pending' | 'completed' | 'delayed';
    progress?: number;
    phase: string;
    responsibleMemberId?: string | null;
    dependencies?: string[];
    notes?: string | null;
    workflowStatus?: string;
    priority?: 'low' | 'medium' | 'high' | 'critical' | null;
  }) => Promise<void>;
  updateMilestone: (
    projectId: string,
    id: string,
    payload: Partial<{
      name: string;
      description: string | null;
      startDate: string;
      targetDate: string;
      completionDate: string | null;
      status: 'pending' | 'completed' | 'delayed';
      progress: number;
      phase: string;
      responsibleMemberId: string | null;
      dependencies: string[];
      notes: string | null;
      workflowStatus: string;
      priority: 'low' | 'medium' | 'high' | 'critical' | null;
    }>
  ) => Promise<void>;
  deleteMilestone: (projectId: string, id: string) => Promise<void>;
  updateProjectPlanning: (
    projectId: string,
    payload: {
      startDate?: string | null;
      expectedEndDate?: string | null;
      actualEndDate?: string | null;
      currentPhase?: string;
      healthIndicator?: 'on-track' | 'at-risk' | 'critical';
      estimatedHours?: number | null;
      priority?: 'low' | 'medium' | 'high' | 'critical' | null;
    }
  ) => Promise<void>;
  clearError: () => void;
}

export const useTimelineStore = create<TimelineState>((set, get) => ({
  milestones: [],
  analytics: null,
  isLoading: false,
  error: null,
  zoomLevel: 'week',
  filterPhase: 'all',
  filterStatus: 'all',
  filterMember: 'all',

  setZoomLevel: (zoomLevel) => set({ zoomLevel }),
  setFilterPhase: (filterPhase) => set({ filterPhase }),
  setFilterStatus: (filterStatus) => set({ filterStatus }),
  setFilterMember: (filterMember) => set({ filterMember }),

  fetchTimeline: async (projectId) => {
    set({ isLoading: true, error: null });
    try {
      const milestones = await window.api.timeline.listMilestones(projectId);
      set({ milestones, isLoading: false });
    } catch (error: unknown) {
      set({ error: (error as Error).message, isLoading: false });
      return;
    }
    try {
      const analytics = await window.api.timeline.getAnalytics(projectId);
      set({ analytics });
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  refreshMilestones: async (projectId) => {
    try {
      const milestones = await window.api.timeline.listMilestones(projectId);
      set({ milestones });
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
    try {
      const analytics = await window.api.timeline.getAnalytics(projectId);
      set({ analytics });
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  createMilestone: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      await window.api.timeline.createMilestone(payload);
      set({ isLoading: false });
      await get().refreshMilestones(payload.projectId);
    } catch (error: unknown) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  updateMilestone: async (projectId, id, payload) => {
    set({ isLoading: true, error: null });
    try {
      await window.api.timeline.updateMilestone(id, payload);
      set({ isLoading: false });
      await get().refreshMilestones(projectId);
    } catch (error: unknown) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  deleteMilestone: async (projectId, id) => {
    set({ isLoading: true, error: null });
    try {
      await window.api.timeline.deleteMilestone(id);
      set({ isLoading: false });
      await get().refreshMilestones(projectId);
    } catch (error: unknown) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  updateProjectPlanning: async (projectId, payload) => {
    set({ isLoading: true, error: null });
    try {
      await window.api.timeline.updateProjectPlanning(projectId, payload);
      await useProjectStore.getState().fetchProject(projectId);
      set({ isLoading: false });
      await get().refreshMilestones(projectId);
    } catch (error: unknown) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
