import React, { useState } from 'react';
import { EXPORT_TYPES, ExportType } from '../types/Report';
import {
  Download,
  FileDown,
  Check,
  Loader2,
} from 'lucide-react';

interface ExportButtonsProps {
  projectId: string;
  projectName: string;
}

export default function ExportButtons({ projectId, projectName }: ExportButtonsProps) {
  const [isExporting, setIsExporting] = useState<ExportType | null>(null);
  const [exported, setExported] = useState<ExportType | null>(null);

  const handleExport = async (type: ExportType) => {
    setIsExporting(type);
    try {
      let content: string;
      switch (type) {
        case 'summary':
          content = await window.api.export.summary(projectId);
          break;
        case 'techstack':
          content = await window.api.export.techstack(projectId);
          break;
        case 'architecture':
          content = await window.api.export.architecture(projectId);
          break;
        case 'health':
          content = await window.api.export.health(projectId);
          break;
        case 'full':
          content = await window.api.export.full(projectId);
          break;
        case 'ai-generated':
          content = await window.api.export['ai-generated'](projectId);
          break;
        default:
          return;
      }

      const defaultName = `${projectName.toLowerCase().replace(/\s+/g, '-')}-${type}.md`;
      const saved = await window.api.export.save(content, defaultName);

      if (saved) {
        setExported(type);
        setTimeout(() => setExported(null), 3000);
      }
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <div className="space-y-3 animate-fade-in">
      <div className="flex items-center gap-2 mb-4">
        <Download className="w-4 h-4 text-indigo-400" />
        <h4 className="text-sm font-medium text-zinc-400">Export Reports</h4>
      </div>

      <div className="grid gap-2">
        {EXPORT_TYPES.map(({ value, label, description }) => (
          <button
            key={value}
            onClick={() => handleExport(value)}
            disabled={isExporting !== null}
            className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.04] hover:border-white/[0.08] transition-all text-left group"
          >
            <div className="w-9 h-9 rounded-lg bg-indigo-500/10 flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-500/20 transition-colors">
              {isExporting === value ? (
                <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
              ) : exported === value ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <FileDown className="w-4 h-4 text-indigo-400" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-zinc-300 font-medium">{label}</p>
              <p className="text-[11px] text-zinc-600">{description}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
