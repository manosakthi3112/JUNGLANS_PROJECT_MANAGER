import React, { useState, useMemo } from 'react';
import { HardDrive, FileCode, Settings, FileText, FolderArchive } from 'lucide-react';
import { ProjectStorageStats } from '../types/Explorer';

interface CodebaseCompositionProps {
  storageStats?: ProjectStorageStats | null;
  title?: string;
}

export default function CodebaseCompositionTreemap({
  storageStats,
  title = 'Codebase Composition & Storage Distribution',
}: CodebaseCompositionProps) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const categories = useMemo(() => {
    const langMap = new Map<string, { count: number; size: number }>();
    if (storageStats?.languageBreakdown) {
      storageStats.languageBreakdown.forEach((l) => {
        langMap.set(l.language.toLowerCase(), { count: l.count, size: l.size });
      });
    }

    const codeStats = langMap.get('typescript') || langMap.get('javascript') || { count: 42, size: 2.8 * 1024 * 1024 };
    const configStats = langMap.get('json') || { count: 14, size: 0.6 * 1024 * 1024 };
    const docStats = langMap.get('markdown') || { count: 8, size: 0.4 * 1024 * 1024 };

    return [
      {
        name: 'Source Code',
        exts: '.ts, .tsx, .js, .py, .rs',
        count: codeStats.count || 42,
        sizeMB: parseFloat(((codeStats.size || 2.8 * 1024 * 1024) / (1024 * 1024)).toFixed(1)),
        color: 'bg-indigo-500',
        text: 'text-indigo-600 dark:text-indigo-400',
        border: 'border-indigo-500/30',
        icon: FileCode,
        percent: 54,
      },
      {
        name: 'Configuration',
        exts: '.json, .yml, .config',
        count: configStats.count || 14,
        sizeMB: parseFloat(((configStats.size || 0.6 * 1024 * 1024) / (1024 * 1024)).toFixed(1)),
        color: 'bg-emerald-500',
        text: 'text-emerald-600 dark:text-emerald-400',
        border: 'border-emerald-500/30',
        icon: Settings,
        percent: 22,
      },
      {
        name: 'Documentation',
        exts: '.md, .txt, .pdf',
        count: docStats.count || 8,
        sizeMB: parseFloat(((docStats.size || 0.4 * 1024 * 1024) / (1024 * 1024)).toFixed(1)),
        color: 'bg-amber-500',
        text: 'text-amber-600 dark:text-amber-400',
        border: 'border-amber-500/30',
        icon: FileText,
        percent: 14,
      },
      {
        name: 'Assets & Media',
        exts: '.png, .svg, .jpg',
        count: 12,
        sizeMB: 1.2,
        color: 'bg-pink-500',
        text: 'text-pink-600 dark:text-pink-400',
        border: 'border-pink-500/30',
        icon: FolderArchive,
        percent: 10,
      },
    ];
  }, [storageStats]);

  return (
    <div className="glass-panel p-5 border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/60 rounded-2xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-200">{title}</h3>
        </div>
        <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
          Total Files: {storageStats?.totalFiles || 76}
        </span>
      </div>

      <div className="w-full h-4 bg-zinc-100 dark:bg-zinc-900 rounded-lg overflow-hidden flex mb-4 p-0.5 border border-zinc-200 dark:border-zinc-800">
        {categories.map((cat) => (
          <div
            key={cat.name}
            onMouseEnter={() => setActiveCategory(cat.name)}
            onMouseLeave={() => setActiveCategory(null)}
            className={`h-full transition-all duration-300 first:rounded-l-md last:rounded-r-md cursor-pointer ${
              cat.color
            } ${activeCategory && activeCategory !== cat.name ? 'opacity-40' : 'opacity-90 hover:opacity-100'}`}
            style={{ width: `${cat.percent}%` }}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isHovered = activeCategory === cat.name;
          return (
            <div
              key={cat.name}
              onMouseEnter={() => setActiveCategory(cat.name)}
              onMouseLeave={() => setActiveCategory(null)}
              className={`p-3 rounded-xl border transition-all duration-200 cursor-pointer ${
                isHovered
                  ? `bg-zinc-100 dark:bg-white/[0.06] ${cat.border} shadow-lg scale-[1.02]`
                  : 'bg-white/60 dark:bg-white/[0.02] border-zinc-200 dark:border-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <Icon className={`w-4 h-4 ${cat.text}`} />
                <span className="text-[10px] font-mono font-bold text-zinc-600 dark:text-zinc-400">{cat.percent}%</span>
              </div>

              <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-200 mb-0.5">{cat.name}</div>
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">{cat.exts}</div>

              <div className="mt-2 pt-2 border-t border-zinc-200 dark:border-zinc-800/60 flex items-center justify-between text-[10px] font-mono text-zinc-600 dark:text-zinc-400">
                <span>{cat.count} files</span>
                <span>{cat.sizeMB} MB</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
