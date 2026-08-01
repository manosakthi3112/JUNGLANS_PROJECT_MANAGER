import { create } from 'zustand';
import { Project, ProjectCreatePayload } from '../types/Project';

interface ProjectState {
  projects: Project[];
  selectedProject: Project | null;
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  filterType: string | null;
  showArchived: boolean;

  // Actions
  setSearchQuery: (query: string) => void;
  setFilterType: (type: string | null) => void;
  setSelectedProject: (project: Project | null) => void;
  setShowArchived: (show: boolean) => void;
  fetchProjects: (includeArchived?: boolean) => Promise<void>;
  fetchProject: (id: string) => Promise<void>;
  createProject: (payload: ProjectCreatePayload) => Promise<Project>;
  updateProject: (id: string, data: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  archiveProject: (id: string) => Promise<void>;
  restoreProject: (id: string) => Promise<void>;
  hardDeleteProject: (id: string) => Promise<void>;
  addDocument: (projectId: string, filePath: string) => Promise<void>;
  removeDocument: (projectId: string, documentId: string) => Promise<void>;
  clearError: () => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  selectedProject: null,
  isLoading: false,
  error: null,
  searchQuery: '',
  filterType: null,
  showArchived: false,

  setSearchQuery: (query) => set({ searchQuery: query }),
  setFilterType: (type) => set({ filterType: type }),
  setSelectedProject: (project) => set({ selectedProject: project }),
  setShowArchived: (show) => set({ showArchived: show }),

  fetchProjects: async (includeArchived) => {
    set({ isLoading: true, error: null });
    try {
      const projects = await window.api.project.list(includeArchived);
      set({ projects, isLoading: false });
    } catch (error: unknown) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  fetchProject: async (id) => {
    try {
      const project = await window.api.project.get(id);
      if (project) {
        set({ selectedProject: project });
        // Also update in list
        set((state) => ({
          projects: state.projects.map((p) => (p.id === id ? project : p)),
        }));
      }
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  createProject: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const project = await window.api.project.create(payload);
      set((state) => ({
        projects: [project, ...state.projects],
        isLoading: false,
      }));
      return project;
    } catch (error: unknown) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  updateProject: async (id, data) => {
    try {
      const updated = await window.api.project.update(id, data);
      set((state) => ({
        projects: state.projects.map((p) => (p.id === id ? updated : p)),
        selectedProject: state.selectedProject?.id === id ? updated : state.selectedProject,
      }));
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  deleteProject: async (id) => {
    try {
      await window.api.project.delete(id);
      set((state) => ({
        projects: state.projects.filter((p) => p.id !== id),
        selectedProject: state.selectedProject?.id === id ? null : state.selectedProject,
      }));
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  archiveProject: async (id) => {
    try {
      const updated = await window.api.project.archive(id);
      set((state) => ({
        projects: state.projects.filter((p) => p.id !== id),
        selectedProject: state.selectedProject?.id === id ? updated : state.selectedProject,
      }));
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  restoreProject: async (id) => {
    try {
      const updated = await window.api.project.restore(id);
      set((state) => ({
        projects: state.showArchived
          ? state.projects.map((p) => (p.id === id ? updated : p))
          : state.projects.filter((p) => p.id !== id),
        selectedProject: state.selectedProject?.id === id ? updated : state.selectedProject,
      }));
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  hardDeleteProject: async (id) => {
    try {
      await window.api.project.hardDelete(id);
      set((state) => ({
        projects: state.projects.filter((p) => p.id !== id),
        selectedProject: state.selectedProject?.id === id ? null : state.selectedProject,
      }));
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  addDocument: async (projectId, filePath) => {
    try {
      await window.api.project.addDocument(projectId, filePath);
      // Refresh the project
      await get().fetchProject(projectId);
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  removeDocument: async (projectId, documentId) => {
    try {
      await window.api.project.removeDocument(documentId);
      // Refresh the project
      await get().fetchProject(projectId);
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  clearError: () => set({ error: null }),
}));
