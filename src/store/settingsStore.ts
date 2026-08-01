import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  githubToken: string;
  githubTokenExpiry: string;
  geminiApiKey: string;
  openRouterApiKey: string;
  setGithubToken: (token: string, expiry: string) => void;
  setGeminiApiKey: (key: string) => void;
  setOpenRouterApiKey: (key: string) => void;
  clearSettings: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      githubToken: '',
      githubTokenExpiry: '',
      geminiApiKey: '',
      openRouterApiKey: '',

      setGithubToken: (token, expiry) =>
        set({ githubToken: token, githubTokenExpiry: expiry }),

      setGeminiApiKey: (key) =>
        set({ geminiApiKey: key }),

      setOpenRouterApiKey: (key) =>
        set({ openRouterApiKey: key }),

      clearSettings: () =>
        set({
          githubToken: '',
          githubTokenExpiry: '',
          geminiApiKey: '',
          openRouterApiKey: '',
        }),
    }),
    {
      name: 'junglans-settings',
    }
  )
);
