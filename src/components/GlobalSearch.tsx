import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { GlobalSearchResult } from '../../electron.d';
import {
  Search,
  FolderOpen,
  Clock,
  Milestone,
  FileText,
  Bell,
  ChevronRight,
  Command,
  ArrowRight,
} from 'lucide-react';

const typeConfig: Record<string, { icon: any; color: string; label: string }> = {
  project: { icon: FolderOpen, color: 'text-indigo-400', label: 'Project' },
  activity: { icon: Clock, color: 'text-emerald-400', label: 'Activity' },
  milestone: { icon: Milestone, color: 'text-amber-400', label: 'Milestone' },
  document: { icon: FileText, color: 'text-blue-400', label: 'Document' },
  notification: { icon: Bell, color: 'text-purple-400', label: 'Notification' },
};

const HISTORY_KEY = 'global_search_history';
const MAX_HISTORY = 10;

function getSearchHistory(): string[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch { return []; }
}

function addToSearchHistory(query: string) {
  const history = getSearchHistory().filter((h) => h !== query);
  history.unshift(query);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
}

export default function GlobalSearch() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GlobalSearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  // Keyboard shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
    if (!isOpen) {
      setQuery('');
      setResults([]);
    }
  }, [isOpen]);

  // Debounced search
  const doSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    setIsLoading(true);
    try {
      const res = await window.api.search.global(q);
      setResults(res);
      setSelectedIndex(0);
    } catch {
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setShowHistory(false);
    debounceRef.current = setTimeout(() => doSearch(query), 200);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, doSearch]);

  const navigateTo = (result: GlobalSearchResult) => {
    addToSearchHistory(query);
    setIsOpen(false);
    navigate(result.route);
  };

  const navigateToHistory = (q: string) => {
    setQuery(q);
    setShowHistory(false);
    inputRef.current?.focus();
  };

  const clearHistory = () => {
    localStorage.removeItem(HISTORY_KEY);
    setShowHistory(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      navigateTo(results[selectedIndex]);
    }
  };

  if (!isOpen) return null;

  const grouped = results.reduce<Record<string, GlobalSearchResult[]>>((acc, r) => {
    if (!acc[r.type]) acc[r.type] = [];
    acc[r.type].push(r);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-xl glass-panel rounded-2xl border border-white/[0.08] shadow-2xl overflow-hidden animate-scale-in">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800">
          <Search className="w-4 h-4 text-zinc-500 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search projects, activity, milestones, documents, notifications..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-sm text-zinc-200 placeholder-zinc-600 outline-none"
          />
          <div className="flex items-center gap-1 text-[10px] text-zinc-600">
            <Command className="w-3 h-3" />K
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="text-[10px] text-zinc-600 bg-zinc-800/50 px-1.5 py-0.5 rounded"
          >
            ESC
          </button>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto">
          {isLoading && query.trim().length >= 2 && (
            <div className="p-6 text-center text-xs text-zinc-500">Searching...</div>
          )}

          {!isLoading && query.trim().length >= 2 && results.length === 0 && (
            <div className="p-6 text-center text-xs text-zinc-500">
              No results found for "{query}"
            </div>
          )}

          {Object.entries(grouped).map(([type, items]) => {
            const config = typeConfig[type] || typeConfig.project;
            const Icon = config.icon;
            return (
              <div key={type}>
                <div className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-600 bg-zinc-900/30 flex items-center gap-2">
                  <Icon className={`w-3 h-3 ${config.color}`} />
                  {config.label}
                  <span className="text-zinc-700 font-normal">({items.length})</span>
                </div>
                {items.map((result, i) => {
                  const globalIndex = results.indexOf(result);
                  const isSelected = globalIndex === selectedIndex;
                  const ResultIcon = typeConfig[result.type]?.icon || FolderOpen;
                  return (
                    <button
                      key={`${result.type}-${result.id}`}
                      onClick={() => navigateTo(result)}
                      onMouseEnter={() => setSelectedIndex(globalIndex)}
                      className={`w-full text-left px-4 py-2.5 flex items-start gap-3 transition ${
                        isSelected ? 'bg-indigo-500/10 border-l-2 border-indigo-400' : 'border-l-2 border-transparent hover:bg-zinc-900/30'
                      }`}
                    >
                      <ResultIcon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${typeConfig[result.type]?.color || 'text-zinc-500'}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-medium truncate ${isSelected ? 'text-zinc-200' : 'text-zinc-300'}`}>
                            {result.title}
                          </span>
                          <span className="text-[9px] text-zinc-600 bg-zinc-800/50 px-1 py-0.5 rounded uppercase flex-shrink-0">
                            {result.matchField}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 truncate mt-0.5">{result.subtitle}</p>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0 text-zinc-600">
                        <ArrowRight className="w-3 h-3" />
                      </div>
                    </button>
                  );
                })}
              </div>
            );
          })}

          {query.trim().length < 2 && (
            <div>
              {/* Search History */}
              {getSearchHistory().length > 0 && (
                <div>
                  <div className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-600 bg-zinc-900/30 flex items-center justify-between">
                    <span>Recent Searches</span>
                    <button onClick={clearHistory} className="text-[9px] text-zinc-700 hover:text-zinc-500">Clear</button>
                  </div>
                  {getSearchHistory().map((h, i) => (
                    <button
                      key={h + i}
                      onClick={() => navigateToHistory(h)}
                      className="w-full text-left px-4 py-2.5 flex items-center gap-3 hover:bg-zinc-900/30 transition"
                    >
                      <Clock className="w-3.5 h-3.5 text-zinc-600" />
                      <span className="text-sm text-zinc-400">{h}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="p-8 text-center text-xs text-zinc-600">
                Type at least 2 characters to search across projects, activity logs, milestones, documents, and notifications
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-zinc-800 flex items-center gap-4 text-[10px] text-zinc-600">
          <span className="flex items-center gap-1"><ChevronRight className="w-3 h-3" /> Navigate</span>
          <span className="flex items-center gap-1">↑↓ Navigate</span>
          <span className="flex items-center gap-1">ESC Close</span>
        </div>
      </div>
    </div>
  );
}
