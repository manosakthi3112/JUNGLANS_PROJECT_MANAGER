import { create } from 'zustand';
import { useSettingsStore } from './settingsStore';
import {
  ProjectTreeNode,
  ProjectStorageStats,
  AdvancedFileDetails,
  AuditResults
} from '../types/Explorer';

interface ExplorerState {
  tree: ProjectTreeNode | null;
  stats: ProjectStorageStats | null;
  files: unknown[];
  folders: unknown[];
  selectedFilePath: string | null;
  selectedFileContent: string | null;
  selectedFileDetails: AdvancedFileDetails | null;
  selectedFileMermaid: string | null;
  aiExplanation: string | null;
  auditResults: AuditResults | null;
  includeHidden: boolean;
  isLoading: boolean;
  isDetailsLoading: boolean;
  isAiLoading: boolean;
  error: string | null;

  // Actions
  setIncludeHidden: (val: boolean) => void;
  fetchScan: (dirPath: string) => Promise<void>;
  fetchFileDetails: (filePath: string) => Promise<void>;
  explainFile: (filePath: string, provider: 'gemini' | 'openrouter', model?: string) => Promise<void>;
  runAudits: (dirPath: string) => Promise<void>;
  clearSelectedFile: () => void;
  clearError: () => void;
}

export const useExplorerStore = create<ExplorerState>((set, get) => ({
  tree: null,
  stats: null,
  files: [],
  folders: [],
  selectedFilePath: null,
  selectedFileContent: null,
  selectedFileDetails: null,
  selectedFileMermaid: null,
  aiExplanation: null,
  auditResults: null,
  includeHidden: false,
  isLoading: false,
  isDetailsLoading: false,
  isAiLoading: false,
  error: null,

  setIncludeHidden: (includeHidden) => set({ includeHidden }),

  fetchScan: async (dirPath) => {
    set({ isLoading: true, error: null });
    try {
      const includeHidden = get().includeHidden;
      const result = await window.api.explorer.scanProject(dirPath, includeHidden);
      set({
        tree: result.tree,
        stats: result.stats,
        files: result.files,
        folders: result.folders,
        isLoading: false
      });
    } catch (err: unknown) {
      set({ error: (err as Error).message || 'Scanning directory failed', isLoading: false });
    }
  },

  fetchFileDetails: async (filePath) => {
    set({ isDetailsLoading: true, selectedFilePath: filePath, selectedFileContent: null, selectedFileDetails: null, selectedFileMermaid: null, aiExplanation: null });
    try {
      const details = await window.api.explorer.getFileDetails(filePath);
      
      // Attempt to read content if under 2MB and not a binary format
      let content = '[Binary or Unreadable File Format]';
      const binaryExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.pdf', '.docx', '.zip', '.rar', '.7z', '.mp3', '.mp4', '.wav', '.avi'];
      if (!binaryExtensions.includes(details.extension)) {
        try {
          content = await window.api.project.readDocument(filePath);
        } catch {
          content = '[Failed to read text file contents]';
        }
      }

      const mermaid = await window.api.explorer.getDependencies(filePath);

      set({
        selectedFileDetails: details,
        selectedFileContent: content,
        selectedFileMermaid: mermaid || null,
        isDetailsLoading: false
      });
    } catch (err: unknown) {
      set({ error: (err as Error).message || 'Failed to load file details', isDetailsLoading: false });
    }
  },

  explainFile: async (filePath, provider, model) => {
    set({ isAiLoading: true, aiExplanation: null });
    const settings = useSettingsStore.getState();
    try {
      const apiKey = provider === 'gemini' ? settings.geminiApiKey : settings.openRouterApiKey;
      if (!apiKey) throw new Error(`${provider} API key is not configured in Settings.`);
      const explanation = await window.api.explorer.explainFile(filePath, provider, apiKey, model);
      set({ aiExplanation: explanation, isAiLoading: false });
    } catch (err: unknown) {
      set({ aiExplanation: `Failed to generate explanation: ${(err as Error).message}`, isAiLoading: false });
    }
  },

  runAudits: async (dirPath) => {
    set({ isLoading: true, error: null });
    try {
      const results = await window.api.explorer.auditProject(dirPath);
      set({ auditResults: results, isLoading: false });
    } catch (err: unknown) {
      set({ error: (err as Error).message || 'Failed to execute codebase audits', isLoading: false });
    }
  },

  clearSelectedFile: () => set({
    selectedFilePath: null,
    selectedFileContent: null,
    selectedFileDetails: null,
    selectedFileMermaid: null,
    aiExplanation: null
  }),

  clearError: () => set({ error: null }),
}));
