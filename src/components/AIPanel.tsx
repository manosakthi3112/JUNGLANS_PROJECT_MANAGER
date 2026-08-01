import React, { useEffect } from 'react';
import { useReportStore } from '../store/reportStore';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Sparkles, Play, Square, Cloud, Save, ChevronDown, Network, Cpu } from 'lucide-react';

interface AIPanelProps {
  projectId: string;
  folderPath: string;
}

export default function AIPanel({ projectId, folderPath }: AIPanelProps) {
  const {
    streamingContent,
    isGenerating,
    aiEngine,
    error,
    selectedGeminiModel,
    availableGeminiModels,
    selectedOpenRouterModel,
    availableOpenRouterModels,
    isOllamaAvailable,
    availableOllamaModels,
    selectedOllamaModel,
    generateReport,
    cancelGeneration,
    setAiEngine,
    setSelectedGeminiModel,
    setSelectedOpenRouterModel,
    setSelectedOllamaModel,
    clearStream,
    checkOllama,
  } = useReportStore();

  useEffect(() => {
    checkOllama();
  }, [checkOllama]);

  const handleGenerate = async () => {
    clearStream();
    try {
      await generateReport(projectId, folderPath);
    } catch (e) {
      // Error handled by store
    }
  };

  const handleSaveToCustomLocation = async () => {
    if (!streamingContent) return;
    try {
      await window.api.export.save(streamingContent, 'auto-report.md');
    } catch (e: unknown) {
      console.error('Failed to save report:', (e as Error).message);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Engine Toggle Selector */}
      <div className="flex gap-2 p-1 bg-white/[0.02] border border-white/[0.04] rounded-lg">
        <button
          onClick={() => setAiEngine('gemini')}
          disabled={isGenerating}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition ${
            aiEngine === 'gemini'
              ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20'
              : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
          }`}
        >
          <Cloud className="w-3.5 h-3.5" />
          <span>Google Gemini</span>
        </button>
        <button
          onClick={() => setAiEngine('openrouter')}
          disabled={isGenerating}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition ${
            aiEngine === 'openrouter'
              ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20'
              : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
          }`}
        >
          <Network className="w-3.5 h-3.5" />
          <span>OpenRouter</span>
        </button>
        <button
          onClick={() => setAiEngine('ollama')}
          disabled={isGenerating || !isOllamaAvailable}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition ${
            aiEngine === 'ollama'
              ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20'
              : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
          } ${!isOllamaAvailable ? 'opacity-50 cursor-not-allowed' : ''}`}
          title={!isOllamaAvailable ? 'Ollama is not running locally' : ''}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>Local (Ollama)</span>
        </button>
      </div>

      {/* Control Area */}
      <div className="flex items-center gap-3 animate-fade-in">
        <div className="flex-1">
          {aiEngine === 'gemini' ? (
            <>
              <label className="input-label">Gemini Model</label>
              <div className="relative">
                <select
                  value={selectedGeminiModel}
                  onChange={(e) => setSelectedGeminiModel(e.target.value)}
                  disabled={isGenerating}
                  className="input-field appearance-none pr-8 cursor-pointer"
                >
                  {availableGeminiModels.map((model) => (
                    <option key={model} value={model}>
                      {model === 'gemini-3.5-flash' ? `${model} (Recommended)` : model}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </>
          ) : aiEngine === 'openrouter' ? (
            <>
              <label className="input-label">OpenRouter Model</label>
              <div className="relative">
                <select
                  value={selectedOpenRouterModel}
                  onChange={(e) => setSelectedOpenRouterModel(e.target.value)}
                  disabled={isGenerating}
                  className="input-field appearance-none pr-8 cursor-pointer"
                >
                  {availableOpenRouterModels.map((model) => (
                    <option key={model} value={model}>
                      {model}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </>
          ) : (
            <>
              <label className="input-label">Ollama Model</label>
              <div className="relative">
                <select
                  value={selectedOllamaModel}
                  onChange={(e) => setSelectedOllamaModel(e.target.value)}
                  disabled={isGenerating || availableOllamaModels.length === 0}
                  className="input-field appearance-none pr-8 cursor-pointer"
                >
                  {availableOllamaModels.length === 0 ? (
                    <option value="">No models found</option>
                  ) : (
                    availableOllamaModels.map((model) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))
                  )}
                </select>
                <ChevronDown className="w-4 h-4 text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </>
          )}
        </div>
        <div className="pt-6">
          {isGenerating ? (
            <button onClick={cancelGeneration} className="btn-danger text-sm">
              <Square className="w-4 h-4" />
              Stop
            </button>
          ) : (
            <button onClick={handleGenerate} className="btn-primary text-sm">
              <Sparkles className="w-4 h-4" />
              Generate Report
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Streaming indicator */}
      {isGenerating && (
        <div className="flex items-center gap-2 text-sm text-indigo-400">
          <div className="flex gap-1">
            <div className="pulse-dot" style={{ animationDelay: '0ms' }} />
            <div className="pulse-dot" style={{ animationDelay: '200ms' }} />
            <div className="pulse-dot" style={{ animationDelay: '400ms' }} />
          </div>
          <span className="text-xs">Generating report...</span>
        </div>
      )}

      {/* Report Content */}
      {streamingContent && (
        <div className="space-y-2 animate-slide-up">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
              Generated Report
            </h4>
            {!isGenerating && (
              <button
                onClick={handleSaveToCustomLocation}
                className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
                title="Save Report to Custom Location"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save to Disk</span>
              </button>
            )}
          </div>
          <div className="glass-panel p-5 max-h-[500px] overflow-y-auto">
            <div className="prose prose-invert prose-sm max-w-none
                            prose-headings:text-zinc-200
                            prose-p:text-zinc-400
                            prose-a:text-indigo-400
                            prose-strong:text-zinc-300
                            prose-code:text-indigo-400 prose-code:bg-indigo-500/10 prose-code:px-1 prose-code:py-0.5 prose-code:rounded
                            prose-pre:bg-white/[0.03] prose-pre:border prose-pre:border-white/[0.06]
                            prose-li:text-zinc-400
                            prose-th:text-zinc-300 prose-td:text-zinc-400">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamingContent}</ReactMarkdown>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
