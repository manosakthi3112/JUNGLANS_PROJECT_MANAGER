import { create } from 'zustand';
import { useProjectStore } from './projectStore';
import { useSettingsStore } from './settingsStore';

interface ReportState {
  streamingContent: string;
  isGenerating: boolean;
  selectedGeminiModel: string;
  availableGeminiModels: string[];
  selectedOpenRouterModel: string;
  availableOpenRouterModels: string[];
  aiEngine: 'openrouter' | 'gemini' | 'ollama';
  error: string | null;
  isOllamaAvailable: boolean;
  availableOllamaModels: string[];
  selectedOllamaModel: string;

  // Actions
  generateReport: (projectId: string, folderPath: string) => Promise<string>;
  cancelGeneration: () => void;
  setSelectedGeminiModel: (model: string) => void;
  setSelectedOpenRouterModel: (model: string) => void;
  setAiEngine: (engine: 'openrouter' | 'gemini' | 'ollama') => void;
  clearStream: () => void;
  clearError: () => void;
  checkOllama: () => Promise<void>;
  setSelectedOllamaModel: (model: string) => void;
}

export const useReportStore = create<ReportState>((set, get) => ({
  streamingContent: '',
  isGenerating: false,
  selectedGeminiModel: 'gemini-3.5-flash',
  availableGeminiModels: ['gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-2.5-pro'],
  selectedOpenRouterModel: 'openai/gpt-4o-mini',
  availableOpenRouterModels: [
    'openai/gpt-4o-mini',
    'anthropic/claude-3-haiku',
    'meta-llama/llama-3-8b-instruct'
  ],
  aiEngine: 'gemini',
  error: null,
  isOllamaAvailable: false,
  availableOllamaModels: [],
  selectedOllamaModel: '',

  generateReport: async (projectId, folderPath) => {
    set({ isGenerating: true, streamingContent: '', error: null });

    const settings = useSettingsStore.getState();

    // Setup listener
    window.api.ai.onChunk((chunk: string) => {
      set((state) => ({
        streamingContent: state.streamingContent + chunk,
      }));
    });

    try {
      const { selectedGeminiModel, selectedOpenRouterModel, aiEngine } = get();
      let report = '';
      
      if (aiEngine === 'gemini') {
        if (!settings.geminiApiKey) throw new Error('Gemini API key is not configured in Settings.');
        report = await window.api.ai.generateGeminiReport(projectId, folderPath, selectedGeminiModel, settings.geminiApiKey);
      } else if (aiEngine === 'openrouter') {
        if (!settings.openRouterApiKey) throw new Error('OpenRouter API key is not configured in Settings.');
        report = await window.api.ai.generateOpenRouterReport(projectId, folderPath, selectedOpenRouterModel, settings.openRouterApiKey);
      } else if (aiEngine === 'ollama') {
        const { selectedOllamaModel } = get();
        report = await window.api.ai.generateOllamaReport(projectId, folderPath, selectedOllamaModel);
      }

      // Auto-refresh project details
      try {
        await useProjectStore.getState().fetchProject(projectId);
      } catch (err) {
        console.error('Failed to auto-refresh project after report generation:', err);
      }

      set({ isGenerating: false, streamingContent: report });
      return report;
    } catch (error: unknown) {
      set({ isGenerating: false, error: (error as Error).message });
      throw error;
    } finally {
      window.api.ai.removeChunkListener();
    }
  },

  cancelGeneration: () => {
    window.api.ai.cancelStream();
    window.api.ai.removeChunkListener();
    set({ isGenerating: false });
  },

  setSelectedGeminiModel: (model) => set({ selectedGeminiModel: model }),
  setSelectedOpenRouterModel: (model) => set({ selectedOpenRouterModel: model }),
  setAiEngine: (engine) => set({ aiEngine: engine }),
  clearStream: () => set({ streamingContent: '' }),
  clearError: () => set({ error: null }),
  checkOllama: async () => {
    try {
      const isAvailable = await window.api.ai.checkOllama();
      set({ isOllamaAvailable: isAvailable });
      if (isAvailable) {
        const models = await window.api.ai.listOllamaModels();
        set({ availableOllamaModels: models, selectedOllamaModel: models[0] || '' });
      }
    } catch (err) {
      set({ isOllamaAvailable: false, availableOllamaModels: [] });
    }
  },
  setSelectedOllamaModel: (model) => set({ selectedOllamaModel: model }),
}));
