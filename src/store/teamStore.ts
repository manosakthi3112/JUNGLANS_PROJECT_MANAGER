import { create } from 'zustand';
import { TeamMember, TeamMemberPayload } from '../types/Team';

interface TeamState {
  members: TeamMember[];
  isLoading: boolean;
  error: string | null;

  fetchMembers: () => Promise<void>;
  createMember: (payload: TeamMemberPayload) => Promise<TeamMember>;
  updateMember: (id: string, payload: Partial<TeamMemberPayload>) => Promise<TeamMember>;
  deleteMember: (id: string) => Promise<boolean>;
  clearError: () => void;
}

export const useTeamStore = create<TeamState>((set, get) => ({
  members: [],
  isLoading: false,
  error: null,

  fetchMembers: async () => {
    set({ isLoading: true, error: null });
    try {
      const list = await window.api.team.list();
      set({ members: list, isLoading: false });
    } catch (error: unknown) {
      set({ error: (error as Error).message || 'Failed to fetch team members', isLoading: false });
    }
  },

  createMember: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const newMember = await window.api.team.create(payload);
      set({ isLoading: false });
      await get().fetchMembers();
      return newMember;
    } catch (error: unknown) {
      set({ error: (error as Error).message || 'Failed to create team member', isLoading: false });
      throw error;
    }
  },

  updateMember: async (id, payload) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await window.api.team.update(id, payload);
      set({ isLoading: false });
      await get().fetchMembers();
      return updated;
    } catch (error: unknown) {
      set({ error: (error as Error).message || 'Failed to update team member', isLoading: false });
      throw error;
    }
  },

  deleteMember: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const success = await window.api.team.delete(id);
      set({ isLoading: false });
      await get().fetchMembers();
      return success;
    } catch (error: unknown) {
      set({ error: (error as Error).message || 'Failed to delete team member', isLoading: false });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
