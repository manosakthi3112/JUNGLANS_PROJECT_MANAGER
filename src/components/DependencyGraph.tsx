import React, { useEffect, useState } from 'react';
import { Project } from '../types/Project';
import { GitBranch, Loader2, AlertTriangle, ExternalLink, FileCode, FileText, Settings, HardDrive } from 'lucide-react';

interface DependencyGraphProps {
  selectedProject: Project | null;
  fileTree: any;
  onSelectFile: (path: string) => void;
}

interface FileNode {
  path: string;
  name: string;
  extension: string;
  size: number;
  importCount: number;
  lineCount: number;
}

const extCategory = (ext: string): { icon: any; label: string; color: string } => {
  const code = ['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.c', '.cpp', '.go', '.rs', '.rb', '.php', '.swift', '.kt', '.dart'];
  if (code.includes(ext)) return { icon: FileCode, label: 'Code', color: 'text-indigo-400 bg-indigo-500/10' };
  if (['.json', '.yaml', '.yml', '.toml', '.xml', '.config'].includes(ext)) return { icon: Settings, label: 'Config', color: 'text-zinc-400 bg-zinc-500/10' };
  if (['.md', '.txt', '.pdf', '.docx'].includes(ext)) return { icon: FileText, label: 'Doc', color: 'text-sky-400 bg-sky-500/10' };
  if (['.sql', '.db', '.csv'].includes(ext)) return { icon: HardDrive, label: 'Data', color: 'text-emerald-400 bg-emerald-500/10' };
  return { icon: FileCode, label: 'Other', color: 'text-zinc-500 bg-zinc-500/10' };
};

export default function DependencyGraph({ selectedProject, onSelectFile }: DependencyGraphProps) {
  const [files, setFiles] = useState<FileNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [mermaid, setMermaid] = useState<string | null>(null);
  const [mermaidLoading, setMermaidLoading] = useState(false);

  useEffect(() => {
    if (!selectedProject?.folderPath) return;
    setLoading(true);
    setError(null);
    const load = async () => {
      try {
        const result = await window.api.explorer.scanProject(selectedProject.folderPath, false);
        const rawFiles = (result.files as any[]) || [];
        // Sort by size desc, take top 80
        const top = rawFiles.sort((a: any, b: any) => (b.size || 0) - (a.size || 0)).slice(0, 80);
        const nodes: FileNode[] = [];
        for (const f of top) {
          try {
            const d = await window.api.explorer.getFileDetails(f.path);
            if (d) {
              nodes.push({
                path: f.path,
                name: f.name || f.path.split(/[/\\]/).pop() || '?',
                extension: d.extension,
                size: d.size,
                importCount: d.importCount,
                lineCount: d.lineCount,
              });
            }
          } catch {}
        }
        setFiles(nodes);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [selectedProject?.folderPath]);

  const loadMermaid = async (filePath: string) => {
    setMermaidLoading(true);
    setSelectedPath(filePath);
    try {
      const graph = await window.api.explorer.getDependencies(filePath);
      setMermaid(graph || null);
    } catch {
      setMermaid(null);
    } finally {
      setMermaidLoading(false);
    }
  };

  if (!selectedProject) {
    return (
      <div className="glass-panel p-12 text-center">
        <GitBranch className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
        <h3 className="text-sm font-semibold text-zinc-500">Select a project to view its file graph</h3>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="glass-panel p-12 text-center">
        <Loader2 className="w-6 h-6 text-indigo-400 animate-spin mx-auto" />
        <p className="text-xs text-zinc-500 mt-3">Scanning project files...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-panel p-12 text-center">
        <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto mb-2" />
        <p className="text-xs text-zinc-500">{error}</p>
      </div>
    );
  }

  const grouped = files.reduce<Record<string, FileNode[]>>((acc, f) => {
    const cat = extCategory(f.extension).label;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(f);
    return acc;
  }, {});

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100vh-230px)] min-h-[500px]">
      {/* Files by Type */}
      <div className="lg:col-span-2 glass-panel overflow-hidden flex flex-col">
        <div className="px-4 py-3 border-b border-zinc-800">
          <h3 className="text-xs font-semibold text-zinc-400 flex items-center gap-2">
            <GitBranch className="w-3.5 h-3.5" />
            Files by Type ({files.length})
          </h3>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {Object.entries(grouped).map(([cat, items]) => {
            const catInfo = extCategory(items[0]?.extension || '');
            return (
              <div key={cat}>
                <h4 className="text-[10px] font-semibold uppercase tracking-wider text-zinc-600 mb-2 flex items-center gap-1.5">
                  {React.createElement(catInfo.icon, { className: 'w-3 h-3' })}
                  {cat}
                  <span className="text-zinc-700 font-normal">({items.length})</span>
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((f) => (
                    <button
                      key={f.path}
                      onClick={() => loadMermaid(f.path)}
                      className={`text-left px-2.5 py-1.5 rounded-lg border text-[10px] transition-all ${
                        selectedPath === f.path
                          ? 'bg-indigo-500/15 border-indigo-500/30 ring-1 ring-indigo-500/20'
                          : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.05]'
                      }`}
                    >
                      <p className="font-medium text-zinc-300 truncate max-w-[140px]">{f.name}</p>
                      <div className="flex items-center gap-2 mt-0.5 text-[9px] text-zinc-600">
                        <span>{f.importCount} imports</span>
                        <span>{f.lineCount} lines</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detail Panel */}
      <div className="glass-panel overflow-hidden flex flex-col">
        <div className="px-4 py-3 border-b border-zinc-800">
          <h3 className="text-xs font-semibold text-zinc-400">Dependency Graph</h3>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {!selectedPath ? (
            <div className="text-center py-12 text-xs text-zinc-600">
              Click a file to view its dependency graph
            </div>
          ) : mermaidLoading ? (
            <div className="text-center py-12">
              <Loader2 className="w-5 h-5 text-indigo-400 animate-spin mx-auto" />
              <p className="text-xs text-zinc-500 mt-2">Generating graph...</p>
            </div>
          ) : mermaid ? (
            <div className="space-y-4">
              <p className="text-[11px] text-zinc-400 font-mono whitespace-pre-wrap leading-relaxed">{mermaid}</p>
              <p className="text-[9px] text-zinc-600 italic">This is a Mermaid.js dependency graph. Copy it into a Mermaid renderer to visualize.</p>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(mermaid);
                }}
                className="btn-secondary text-[10px] w-full"
              >
                Copy Mermaid
              </button>
            </div>
          ) : (
            <div className="text-center py-12 text-xs text-zinc-600">
              No dependency data available for this file.
            </div>
          )}

          {selectedPath && (
            <button
              onClick={() => onSelectFile(selectedPath)}
              className="btn-secondary text-xs w-full flex items-center gap-1.5 justify-center mt-3"
            >
              <ExternalLink className="w-3 h-3" />
              Open in Explorer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
