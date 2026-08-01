import React, { useState, useEffect } from 'react';
import { useSettingsStore } from '../store/settingsStore';
import { Settings as SettingsIcon, Github, Bot, Save, KeyRound, CalendarDays, Database, Download, Upload, AlertTriangle, CheckCircle } from 'lucide-react';

export default function Settings() {
  const store = useSettingsStore();

  const [githubToken, setGithubToken] = useState('');
  const [githubTokenExpiry, setGithubTokenExpiry] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [openRouterApiKey, setOpenRouterApiKey] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    // Load from store on mount
    setGithubToken(store.githubToken);
    setGithubTokenExpiry(store.githubTokenExpiry);
    setGeminiApiKey(store.geminiApiKey);
    setOpenRouterApiKey(store.openRouterApiKey);
  }, [store]);

  const handleSave = async () => {
    store.setGithubToken(githubToken, githubTokenExpiry);
    store.setGeminiApiKey(geminiApiKey);
    store.setOpenRouterApiKey(openRouterApiKey);
    // Sync GitHub token to backend
    await window.api.github.setToken(githubToken);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto animate-fade-in">
      <div className="mb-8 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center glow-indigo">
          <SettingsIcon className="w-5 h-5 text-indigo-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Settings</h1>
          <p className="text-sm text-zinc-500">
            Manage your API keys and integrations
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {/* GitHub Integration */}
        <section className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Github className="w-5 h-5 text-zinc-300" />
            <h2 className="text-lg font-semibold text-zinc-100">GitHub Integration</h2>
          </div>
          <p className="text-xs text-zinc-500 mb-6">
            Add your personal access token to fetch repositories and metadata directly from GitHub.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="input-label flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" />
                Personal Access Token
              </label>
              <input
                type="password"
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                value={githubToken}
                onChange={(e) => setGithubToken(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="input-label flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5" />
                Token Expiry Date
              </label>
              <input
                type="date"
                value={githubTokenExpiry}
                onChange={(e) => setGithubTokenExpiry(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
        </section>

        {/* AI Models */}
        <section className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Bot className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-semibold text-zinc-100">AI Models for Analysis</h2>
          </div>
          <p className="text-xs text-zinc-500 mb-6">
            Configure API keys for external models (like Gemini or OpenRouter) used for generating project documentation and reports.
          </p>
          
          <div className="space-y-4">
            <div>
              <label className="input-label">Gemini API Key</label>
              <input
                type="password"
                placeholder="AIzaSy..."
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="input-label">OpenRouter API Key</label>
              <input
                type="password"
                placeholder="sk-or-v1-..."
                value={openRouterApiKey}
                onChange={(e) => setOpenRouterApiKey(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
        </section>

        {/* Database Backup & Restore */}
        <section className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-semibold text-zinc-100">Database Backup & Restore</h2>
          </div>
          <p className="text-xs text-zinc-500 mb-6">
            Back up your entire project database or restore from a previous backup. Restoring will overwrite all current data and restart the application.
          </p>

          <div className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/[0.06] rounded-xl">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-zinc-300">Backup Database</p>
              <p className="text-[10px] text-zinc-600">Create a timestamped copy of your project database</p>
            </div>
            <button
              onClick={async () => {
                const result = await window.api.database.backup();
                if (result.success) {
                  alert(`Backup created successfully!\nPath: ${result.path}\nSize: ${result.size}B`);
                } else {
                  alert('Failed to create backup.');
                }
              }}
              className="btn-primary text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Create Backup
            </button>
          </div>

          <div className="flex items-center justify-between p-4 bg-amber-500/[0.03] border border-amber-500/10 rounded-xl mt-3">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-amber-300">Restore Database</p>
              <p className="text-[10px] text-zinc-600">Replace current database with a backup file. The app will restart automatically.</p>
            </div>
            <button
              onClick={async () => {
                if (!confirm('Restoring will replace ALL current data and restart the application. Are you sure?')) return;
                if (!confirm('This action CANNOT be undone. Proceed with restore?')) return;
                const result = await window.api.database.restore();
                if (result.success) {
                  alert('Database restored. The application will now restart.');
                } else {
                  alert('Restore cancelled or failed.');
                }
              }}
              className="btn-secondary text-xs flex items-center gap-1.5 border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
            >
              <Upload className="w-3.5 h-3.5" />
              Restore from Backup
            </button>
          </div>
        </section>

        {/* Save Button */}
        <div className="flex justify-end pt-4">
          <button
            onClick={handleSave}
            className={`btn-primary flex items-center gap-2 transition-all duration-300 ${
              isSaved ? 'bg-emerald-500 hover:bg-emerald-600 border-emerald-400 text-white' : ''
            }`}
          >
            <Save className="w-4 h-4" />
            {isSaved ? 'Settings Saved!' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
