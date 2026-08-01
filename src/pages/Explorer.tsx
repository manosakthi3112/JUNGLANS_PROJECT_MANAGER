import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useProjectStore } from '../store/projectStore';
import { useExplorerStore } from '../store/explorerStore';
import { useReportStore } from '../store/reportStore';
import DependencyGraph from '../components/DependencyGraph';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Folder,
  File,
  Search,
  Settings,
  X,
  FileCode,
  HardDrive,
  BarChart3,
  ShieldAlert,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Info,
  Clock,
  User,
  Hash,
  Download,
  AlertTriangle,
  Sparkles,
  GitBranch,
  RefreshCw,
  FolderOpen,
  Copy,
  Eye,
  FileText
} from 'lucide-react';

// Extension to icon helper
const getFileIcon = (ext: string) => {
  const codeExts = ['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.c', '.cpp', '.cs', '.go', '.rs', '.rb', '.php', '.swift', '.kt', '.dart', '.scala', '.sh', '.ps1'];
  const configExts = ['.json', '.yaml', '.yml', '.toml', '.ini', '.env', '.properties', '.conf', '.gradle', '.kts'];
  const dbExts = ['.sql', '.db', '.sqlite', '.sqlite3', '.csv', '.tsv', '.parquet'];
  const docExts = ['.md', '.txt', '.pdf', '.docx', '.doc', '.xlsx', '.xls', '.pptx', '.ppt', '.rtf', '.ipynb'];
  const imgExts = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.ico', '.svg', '.psd'];
  const zipExts = ['.zip', '.rar', '.7z', '.tar', '.gz'];

  if (codeExts.includes(ext)) return <FileCode className="w-4 h-4 text-indigo-400" />;
  if (configExts.includes(ext)) return <Settings className="w-4 h-4 text-zinc-500" />;
  if (dbExts.includes(ext)) return <HardDrive className="w-4 h-4 text-emerald-400" />;
  if (docExts.includes(ext)) return <FileText className="w-4 h-4 text-sky-400" />;
  if (imgExts.includes(ext)) return <Eye className="w-4 h-4 text-purple-400" />;
  if (zipExts.includes(ext)) return <Download className="w-4 h-4 text-amber-500" />;
  return <File className="w-4 h-4 text-zinc-400" />;
};

const formatSize = (bytes: number) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

// Client-side path helper replacements
const getBasename = (filePath: string) => {
  if (!filePath) return '';
  return filePath.split(/[/\\]/).pop() || filePath;
};

const getRelativePath = (rootPath: string, filePath: string) => {
  if (!filePath) return '';
  if (filePath.startsWith(rootPath)) {
    let rel = filePath.substring(rootPath.length);
    if (rel.startsWith('/') || rel.startsWith('\\')) {
      rel = rel.substring(1);
    }
    return rel.replace(/\\/g, '/');
  }
  return filePath;
};

export default function Explorer() {
  const { projects, fetchProjects, selectedProject } = useProjectStore();
  const {
    tree,
    stats,
    files,
    folders,
    selectedFilePath,
    selectedFileContent,
    selectedFileDetails,
    selectedFileMermaid,
    aiExplanation,
    auditResults,
    includeHidden,
    isLoading,
    isDetailsLoading,
    isAiLoading,
    error,
    setIncludeHidden,
    fetchScan,
    fetchFileDetails,
    explainFile,
    runAudits,
    clearSelectedFile
  } = useExplorerStore();

  const { availableOpenRouterModels } = useReportStore();

  // Selected tab: 'explorer' | 'storage' | 'audits'
  const [activeTab, setActiveTab] = useState<'explorer' | 'storage' | 'audits' | 'deps'>('explorer');

  // Search tree queries
  const [treeSearchQuery, setTreeSearchQuery] = useState('');
  // Search within opened code file
  const [codeSearchQuery, setCodeSearchQuery] = useState('');

  // Folder expanded toggle states
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});

  // AI config choices
  const [aiProvider, setAiProvider] = useState<'gemini' | 'openrouter'>('gemini');
  const [selectedOpenRouterModel, setSelectedOpenRouterModel] = useState('');

  useEffect(() => {
    fetchProjects();
  }, []);

  // Set default selected project if none is active
  useEffect(() => {
    if (projects.length > 0 && !selectedProject) {
      const firstActive = projects.find((p) => p.status === 'active') || projects[0];
      useProjectStore.getState().setSelectedProject(firstActive);
    }
  }, [projects, selectedProject]);

  // Scan project when selection or hidden toggle changes
  useEffect(() => {
    if (selectedProject) {
      fetchScan(selectedProject.folderPath);
      clearSelectedFile();
      // Expand root directory by default
      setExpandedFolders({ [selectedProject.folderPath]: true });
    }
  }, [selectedProject, includeHidden]);

  // Load audit lists when audit tab is focused
  useEffect(() => {
    if (activeTab === 'audits' && selectedProject) {
      runAudits(selectedProject.folderPath);
    }
  }, [activeTab, selectedProject]);

  const handleProjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const proj = projects.find((p) => p.id === e.target.value);
    if (proj) {
      useProjectStore.getState().setSelectedProject(proj);
    }
  };

  const handleToggleFolder = (folderPath: string) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [folderPath]: !prev[folderPath]
    }));
  };

  // Helper to copy values to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  // Code search matching index highlight
  const filteredCodeLines = useMemo(() => {
    if (!selectedFileContent) return [];
    const lines = selectedFileContent.split('\n');
    return lines;
  }, [selectedFileContent]);

  // Filtered Tree mapping
  const filteredTree = useMemo(() => {
    if (!tree) return null;
    if (!treeSearchQuery) return tree;

    const filterNode = (node: typeof tree): typeof tree | null => {
      const matches = node.name.toLowerCase().includes(treeSearchQuery.toLowerCase());
      
      if (node.type === 'file') {
        return matches ? node : null;
      }

      // Directory search
      const filteredChildren: typeof tree[] = [];
      if (node.children) {
        for (const child of node.children) {
          const res = filterNode(child);
          if (res) filteredChildren.push(res);
        }
      }

      if (matches || filteredChildren.length > 0) {
        // Auto-expand folder showing matched items
        if (node.type === 'directory') {
          expandedFolders[node.path] = true;
        }

        return {
          ...node,
          children: filteredChildren
        };
      }

      return null;
    };

    return filterNode(tree);
  }, [tree, treeSearchQuery]);

  // AI explanation trigger
  const handleExplainFile = () => {
    if (!selectedFilePath) return;
    const model = aiProvider === 'openrouter' ? selectedOpenRouterModel || undefined : undefined;
    explainFile(selectedFilePath, aiProvider, model);
  };

  // Export reports to file
  const handleExportReport = async () => {
    if (!selectedProject || !stats) return;

    let md = `# Storage & Codebase Analysis Report - ${selectedProject.name}\n\n`;
    md += `**Project Root**: \`${selectedProject.folderPath}\`  \n`;
    md += `**Date of Audit**: ${new Date().toLocaleDateString()}  \n`;
    md += `**Total Codebase Size**: ${formatSize(stats.totalSize)}  \n`;
    md += `**Total File Count**: ${stats.totalFiles}  \n`;
    md += `**Total Folder Count**: ${stats.totalFolders}  \n\n`;

    md += `## Language Distribution\n\n`;
    md += `| Language | Files Count | Size | LOC Estimate |\n`;
    md += `| :--- | :--- | :--- | :--- |\n`;
    stats.languageBreakdown.forEach((l) => {
      md += `| ${l.language} | ${l.count} | ${formatSize(l.size)} | ${l.loc} |\n`;
    });

    md += `\n## Top 10 Largest Files\n\n`;
    md += `| File Name | Extension | Size | Full Path |\n`;
    md += `| :--- | :--- | :--- | :--- |\n`;
    stats.largestFiles.forEach((f) => {
      md += `| ${f.name} | ${f.extension} | ${formatSize(f.size)} | \`${f.path}\` |\n`;
    });

    if (auditResults) {
      md += `\n## Duplicate Files Groups\n\n`;
      if (auditResults.duplicates.length === 0) {
        md += `*No identical duplicates found.*  \n`;
      } else {
        auditResults.duplicates.forEach((g, idx) => {
          md += `### Group ${idx + 1} (${formatSize(g.size)} per file)\n`;
          g.files.forEach((f) => {
            md += `- \`${f}\`\n`;
          });
          md += `\n`;
        });
      }

      md += `\n## Unused / Dead Files\n\n`;
      if (auditResults.deadFiles.length === 0) {
        md += `*No dead code files detected.*  \n`;
      } else {
        auditResults.deadFiles.forEach((f) => {
          md += `- \`${f}\`\n`;
        });
      }
    }

    try {
      const success = await window.api.export.save(md, `${selectedProject.name}-storage-audit.md`);
      if (success) alert('Report exported successfully!');
    } catch (err) {
      console.error(err);
    }
  };

  // Render tree node component recursively
  const renderTree = (node: any, depth = 0) => {
    const isDir = node.type === 'directory';
    const isExpanded = expandedFolders[node.path] || false;
    const isSelected = selectedFilePath === node.path;

    return (
      <div key={node.path} className="select-none text-left">
        <div
          onClick={() => {
            if (isDir) {
              handleToggleFolder(node.path);
            } else {
              fetchFileDetails(node.path);
            }
          }}
          style={{ paddingLeft: `${depth * 14 + 10}px` }}
          className={`flex items-center justify-between py-1.5 pr-2.5 rounded-lg text-xs font-medium cursor-pointer transition select-none ${
            isSelected
              ? 'bg-indigo-500/10 text-indigo-400 font-bold'
              : 'text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-200'
          }`}
        >
          <div className="flex items-center gap-2 truncate">
            {isDir ? (
              <>
                <span className="text-zinc-500 flex-shrink-0">
                  {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </span>
                <Folder className="w-4 h-4 text-indigo-500 flex-shrink-0 fill-indigo-500/10" />
              </>
            ) : (
              <>
                <span className="w-3.5" /> {/* spacing spacer */}
                {getFileIcon(node.extension || '')}
              </>
            )}
            <span className="truncate">{node.name}</span>
          </div>

          <span className="text-[10px] text-zinc-600 font-semibold flex-shrink-0">
            {node.size > 0 && formatSize(node.size)}
          </span>
        </div>

        {isDir && isExpanded && node.children && (
          <div className="mt-0.5">
            {node.children.map((child: any) => renderTree(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1550px] mx-auto space-y-6 animate-fade-in pb-16">
      
      {/* Top Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.06] pb-5">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-100 flex items-center gap-3">
            <FolderOpen className="w-8 h-8 text-indigo-400" />
            <span>Project Explorer & Storage Analytics</span>
          </h1>
          <p className="text-sm text-zinc-500 mt-1.5">
            Safely preview project source code read-only, track disk usage details, and analyze dependency relationships.
          </p>
        </div>

        {/* Project Selector & Actions */}
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <label className="text-[10px] uppercase font-bold text-zinc-500 mb-1 tracking-wider">Select Project</label>
            <select
              value={selectedProject?.id || ''}
              onChange={handleProjectChange}
              className="bg-[#12121a] border border-white/[0.08] hover:border-white/[0.15] text-sm text-zinc-300 font-semibold px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500/40"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#0c0c12]">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleExportReport}
            className="btn-secondary h-[38px] px-3.5 mt-4.5 flex items-center gap-2 text-xs font-semibold"
            disabled={!selectedProject || !stats}
            title="Export Markdown Storage Report"
          >
            <Download className="w-4 h-4 text-indigo-400" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {selectedProject ? (
        <>
          {/* Main Module Tabs */}
          <div className="flex items-center gap-0 border-b border-white/[0.06]">
            <button
              onClick={() => setActiveTab('explorer')}
              className={`tab-item flex items-center gap-2 font-bold ${activeTab === 'explorer' ? 'active font-black' : ''}`}
            >
              <FolderOpen className="w-4 h-4" />
              <span>Explorer & Viewer</span>
            </button>
            <button
              onClick={() => setActiveTab('storage')}
              className={`tab-item flex items-center gap-2 font-bold ${activeTab === 'storage' ? 'active font-black' : ''}`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Storage Dashboard</span>
            </button>
            <button
              onClick={() => setActiveTab('audits')}
              className={`tab-item flex items-center gap-2 font-bold ${activeTab === 'audits' ? 'active font-black' : ''}`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Codebase Audits</span>
            </button>
            <button
              onClick={() => setActiveTab('deps')}
              className={`tab-item flex items-center gap-2 font-bold ${activeTab === 'deps' ? 'active font-black' : ''}`}
            >
              <GitBranch className="w-4 h-4" />
              <span>Dependency Graph</span>
            </button>
          </div>

          {/* TAB 1: Explorer & Read-Only Code Viewer */}
          {activeTab === 'explorer' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-230px)] min-h-[500px]">
              
              {/* Left Column: Recursive Files Explorer Tree */}
              <div className="lg:col-span-3 glass-panel flex flex-col h-full overflow-hidden p-4 space-y-4">
                
                {/* Search Tree Input */}
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search file name..."
                    value={treeSearchQuery}
                    onChange={(e) => setTreeSearchQuery(e.target.value)}
                    className="bg-[#0e0e14] border border-white/[0.06] text-xs px-2.5 py-2 pl-8 rounded-lg w-full focus:outline-none focus:border-indigo-500/30 text-zinc-300"
                  />
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
                </div>

                {/* Show Hidden Files Toggle */}
                <div className="flex items-center justify-between bg-zinc-950 border border-zinc-800 p-2 rounded-lg">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Show Hidden Files</span>
                  <button
                    onClick={() => setIncludeHidden(!includeHidden)}
                    className={`toggle-switch ${includeHidden ? 'active' : ''}`}
                    title={includeHidden ? "Hide Hidden Files" : "Show Hidden Files"}
                  >
                    <span className="toggle-switch-knob" />
                  </button>
                </div>

                {/* Scrollable Tree wrapper */}
                <div className="flex-1 overflow-y-auto pr-1 space-y-1.5">
                  {isLoading ? (
                    <div className="text-center py-10 space-y-2">
                      <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin mx-auto" />
                      <p className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">Scanning Tree...</p>
                    </div>
                  ) : filteredTree ? (
                    renderTree(filteredTree)
                  ) : (
                    <p className="text-zinc-600 text-xs text-center py-12">Empty Tree</p>
                  )}
                </div>
              </div>

              {/* Middle Column: Read-Only Source Code Previewer */}
              <div className="lg:col-span-6 glass-panel flex flex-col h-full overflow-hidden">
                {selectedFilePath ? (
                  isDetailsLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center space-y-3">
                      <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin" />
                      <p className="text-xs text-zinc-500">Reading file contents...</p>
                    </div>
                  ) : (
                    <>
                      {/* Code Viewer Header */}
                      <div className="px-4 py-3 border-b border-white/[0.04] bg-white/[0.01] flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-zinc-200 truncate">{getBasename(selectedFilePath)}</h4>
                          <p className="text-[9px] text-zinc-500 font-mono truncate mt-0.5">{selectedFilePath}</p>
                        </div>

                        {/* Search Inside Code Input */}
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <input
                              type="text"
                              placeholder="Find in file..."
                              value={codeSearchQuery}
                              onChange={(e) => setCodeSearchQuery(e.target.value)}
                              className="bg-[#0e0e14] border border-white/[0.06] text-[10px] px-2 py-1 pl-6 rounded w-36 focus:outline-none focus:border-indigo-500/30 text-zinc-300"
                            />
                            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-2.5 h-2.5 text-zinc-600" />
                          </div>

                          <button
                            onClick={() => copyToClipboard(selectedFileContent || '')}
                            className="p-1.5 hover:bg-white/[0.05] rounded text-zinc-500 hover:text-zinc-300 transition"
                            title="Copy File Content"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Code Block display */}
                      <div className="flex-1 overflow-auto bg-[#040406]/60 p-4 font-mono text-xs text-left leading-relaxed">
                        <table className="w-full border-collapse">
                          <tbody>
                            {filteredCodeLines.map((line, idx) => {
                              const isMatch = codeSearchQuery && line.toLowerCase().includes(codeSearchQuery.toLowerCase());
                              return (
                                <tr key={idx} className={isMatch ? 'bg-yellow-500/10' : ''}>
                                  {/* Line Numbers */}
                                  <td className="w-8 select-none text-right pr-4 text-zinc-700 align-top font-mono text-[10px]">
                                    {idx + 1}
                                  </td>
                                  {/* Code Text */}
                                  <td className="font-mono whitespace-pre text-zinc-300 select-text break-all">
                                    {isMatch ? (
                                      <span>
                                        {/* Highlight matched query inside line */}
                                        {line.split(new RegExp(`(${codeSearchQuery})`, 'gi')).map((part, pIdx) => {
                                          const matches = part.toLowerCase() === codeSearchQuery.toLowerCase();
                                          return matches ? (
                                            <mark key={pIdx} className="bg-yellow-500/30 text-yellow-200 px-0.5 rounded">
                                              {part}
                                            </mark>
                                          ) : (
                                            part
                                          );
                                        })}
                                      </span>
                                    ) : (
                                      line || ' '
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-zinc-500">
                    <FolderOpen className="w-12 h-12 text-zinc-700 mb-4" />
                    <h3 className="text-zinc-300 font-bold text-sm mb-1">Preview Source Code</h3>
                    <p className="text-xs text-zinc-600 max-w-sm">
                      Select any code or documentation file from the left explorer tree to view its contents in a read-only browser.
                    </p>
                  </div>
                )}
              </div>

              {/* Right Column: Advanced Analytics & AI Explanation Panel */}
              <div className="lg:col-span-3 glass-panel flex flex-col h-full overflow-hidden p-4 space-y-4">
                {selectedFileDetails ? (
                  <div className="flex flex-col h-full overflow-hidden divide-y divide-white/[0.04] pr-1">
                    
                    {/* Panel section 1: General Stats */}
                    <div className="pb-3 text-left space-y-2">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5 text-indigo-400" />
                        <span>File Information</span>
                      </h4>
                      <div className="text-[11px] space-y-1.5 font-medium text-zinc-400">
                        <div className="flex justify-between"><span className="text-zinc-600">Extension:</span><span className="font-bold text-zinc-300 uppercase">{selectedFileDetails.extension || 'None'}</span></div>
                        <div className="flex justify-between"><span className="text-zinc-600">Size:</span><span className="font-bold text-zinc-300">{formatSize(selectedFileDetails.size)}</span></div>
                        <div className="flex justify-between"><span className="text-zinc-600">Owner:</span><span className="font-mono text-zinc-300">{selectedFileDetails.owner}</span></div>
                        <div className="flex justify-between"><span className="text-zinc-600">Permissions:</span><span className="font-bold text-zinc-300">{selectedFileDetails.permissions}</span></div>
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-zinc-600 flex-shrink-0">SHA256:</span>
                          <span className="font-mono text-[9px] text-zinc-500 truncate select-all">{selectedFileDetails.sha256}</span>
                        </div>
                      </div>
                    </div>

                    {/* Panel section 2: Git Details */}
                    {selectedFileDetails.gitLastModifiedBy && (
                      <div className="py-3 text-left space-y-2">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                          <GitBranch className="w-3.5 h-3.5 text-purple-400" />
                          <span>Git Repository Info</span>
                        </h4>
                        <div className="text-[11px] space-y-1.5 font-medium text-zinc-400">
                          <div className="flex justify-between"><span className="text-zinc-600">Last Modified By:</span><span className="font-bold text-zinc-300 flex items-center gap-1"><User className="w-3 h-3" /> {selectedFileDetails.gitLastModifiedBy}</span></div>
                          <div className="flex justify-between"><span className="text-zinc-600">Commit Date:</span><span className="font-bold text-zinc-300 flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(selectedFileDetails.gitLastCommitDate!).toLocaleDateString()}</span></div>
                        </div>
                      </div>
                    )}

                    {/* Panel section 3: Code Metrics */}
                    {selectedFileDetails.lineCount > 0 && (
                      <div className="py-3 text-left space-y-2">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                          <Hash className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Code Complexity Metrics</span>
                        </h4>
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="bg-white/[0.01] border border-white/[0.04] p-1.5 rounded">
                            <p className="text-sm font-bold text-zinc-200">{selectedFileDetails.lineCount}</p>
                            <p className="text-[8px] uppercase tracking-wider text-zinc-600 font-bold">Lines</p>
                          </div>
                          <div className="bg-white/[0.01] border border-white/[0.04] p-1.5 rounded">
                            <p className="text-sm font-bold text-zinc-200">{selectedFileDetails.functionCount}</p>
                            <p className="text-[8px] uppercase tracking-wider text-zinc-600 font-bold">Functions</p>
                          </div>
                          <div className="bg-white/[0.01] border border-white/[0.04] p-1.5 rounded">
                            <p className="text-sm font-bold text-zinc-200">{selectedFileDetails.classCount}</p>
                            <p className="text-[8px] uppercase tracking-wider text-zinc-600 font-bold">Classes</p>
                          </div>
                          <div className="bg-white/[0.01] border border-white/[0.04] p-1.5 rounded">
                            <p className="text-sm font-bold text-zinc-200">{selectedFileDetails.importCount}</p>
                            <p className="text-[8px] uppercase tracking-wider text-zinc-600 font-bold">Imports</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Panel section 4: AI Powered Explanations */}
                    <div className="py-3 flex-1 flex flex-col overflow-hidden text-left space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                          <span>AI Explanation</span>
                        </h4>
                        
                        {/* Selector */}
                        <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase">
                          <button
                            onClick={() => setAiProvider('gemini')}
                            className={`px-1.5 py-0.5 rounded transition ${aiProvider === 'gemini' ? 'bg-indigo-600/20 text-indigo-400' : 'text-zinc-600'}`}
                          >
                            Gemini
                          </button>
                          <button
                            onClick={() => setAiProvider('openrouter')}
                            className={`px-1.5 py-0.5 rounded transition ${aiProvider === 'openrouter' ? 'bg-indigo-600/20 text-indigo-400' : 'text-zinc-600'}`}
                          >
                            OpenRouter
                          </button>
                        </div>
                      </div>

                      {/* OpenRouter Model selector */}
                      {aiProvider === 'openrouter' && (
                        <select
                          value={selectedOpenRouterModel}
                          onChange={(e) => setSelectedOpenRouterModel(e.target.value)}
                          className="bg-[#0e0e14] border border-white/[0.06] text-[10px] px-2 py-1 rounded focus:outline-none focus:border-indigo-500/30 text-zinc-400 w-full"
                        >
                          <option value="">Select OpenRouter Model</option>
                          {availableOpenRouterModels && availableOpenRouterModels.map((m: any) => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                      )}

                      {/* Explain trigger button */}
                      {!aiExplanation && (
                        <button
                          onClick={handleExplainFile}
                          disabled={isAiLoading}
                          className="w-full text-center text-xs py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition font-medium flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          {isAiLoading ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Analyzing File...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Explain with AI</span>
                            </>
                          )}
                        </button>
                      )}

                      {/* AI Content output */}
                      {aiExplanation && (
                        <div className="flex-1 overflow-y-auto bg-black/25 border border-white/[0.04] p-3 rounded-lg text-xs leading-relaxed text-zinc-400 prose prose-invert prose-sm max-w-none">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {aiExplanation}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>

                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-zinc-600 text-xs">
                    <Info className="w-8 h-8 text-zinc-700 mb-2" />
                    <span>No File Selected</span>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 2: Storage Analysis Dashboard */}
          {activeTab === 'storage' && stats && (
            <div className="space-y-6 animate-fade-in text-left">
              
              {/* Storage Overview Counters */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                
                <div className="glass-panel p-4 flex flex-col justify-between h-[125px] hover:border-white/[0.08] transition">
                  <div className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Total Project Size</div>
                  <div className="text-2xl font-extrabold text-zinc-200 mt-2">{formatSize(stats.totalSize)}</div>
                  <p className="text-[10px] text-zinc-600 mt-1">Aggregated files content weight</p>
                </div>

                <div className="glass-panel p-4 flex flex-col justify-between h-[125px] hover:border-white/[0.08] transition">
                  <div className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Total Files</div>
                  <div className="text-2xl font-extrabold text-zinc-200 mt-2">{stats.totalFiles}</div>
                  <p className="text-[10px] text-zinc-600 mt-1">Total counted files across project tree</p>
                </div>

                <div className="glass-panel p-4 flex flex-col justify-between h-[125px] hover:border-white/[0.08] transition">
                  <div className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Total Folders</div>
                  <div className="text-2xl font-extrabold text-zinc-200 mt-2">{stats.totalFolders}</div>
                  <p className="text-[10px] text-zinc-600 mt-1">Total directory nodes mapped</p>
                </div>

                <div className="glass-panel p-4 flex flex-col justify-between h-[125px] hover:border-white/[0.08] transition">
                  <div className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Language Count</div>
                  <div className="text-2xl font-extrabold text-zinc-200 mt-2">{stats.languageBreakdown.length}</div>
                  <p className="text-[10px] text-zinc-600 mt-1">Languages active in codebase</p>
                </div>
              </div>

              {/* Heatmap & language distribution */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                
                {/* Left: Storage Distribution Heatmap */}
                <div className="lg:col-span-5 glass-panel p-5 flex flex-col space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Disk Storage Heatmap</h3>
                  <div className="flex-1 flex flex-col justify-center space-y-3">
                    {/* Visual Segment Bar */}
                    <div className="h-6 w-full rounded-lg overflow-hidden flex bg-zinc-800">
                      {stats.heatmapData.map((seg, idx) => {
                        const pct = stats.totalSize > 0 ? (seg.size / stats.totalSize) * 100 : 0;
                        const colors = ['bg-indigo-500', 'bg-emerald-500', 'bg-blue-500', 'bg-purple-500', 'bg-amber-500', 'bg-pink-500', 'bg-zinc-600'];
                        return pct > 0 ? (
                          <div
                            key={seg.name}
                            style={{ width: `${pct}%` }}
                            className={`${colors[idx % colors.length]} h-full`}
                            title={`${seg.name}: ${formatSize(seg.size)} (${pct.toFixed(1)}%)`}
                          />
                        ) : null;
                      })}
                    </div>

                    {/* Legend */}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-4">
                      {stats.heatmapData.map((seg, idx) => {
                        const pct = stats.totalSize > 0 ? (seg.size / stats.totalSize) * 100 : 0;
                        const colors = ['bg-indigo-500', 'bg-emerald-500', 'bg-blue-500', 'bg-purple-500', 'bg-amber-500', 'bg-pink-500', 'bg-zinc-600'];
                        return (
                          <div key={seg.name} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2 text-zinc-400 font-semibold truncate">
                              <span className={`w-2.5 h-2.5 rounded-sm ${colors[idx % colors.length]}`} />
                              <span className="truncate">{seg.name}</span>
                            </div>
                            <span className="text-[10px] text-zinc-600 font-bold">{formatSize(seg.size)} ({pct.toFixed(1)}%)</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right: Language distribution table */}
                <div className="lg:col-span-7 glass-panel p-5 flex flex-col space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Language distribution</h3>
                  <div className="overflow-x-auto pr-1">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/[0.04] text-zinc-500 uppercase font-extrabold tracking-wider text-[9px] pb-2">
                          <th className="pb-2">Language</th>
                          <th className="pb-2">Files</th>
                          <th className="pb-2">Disk Size</th>
                          <th className="pb-2 text-right">LOC Estimate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.02] text-zinc-300">
                        {stats.languageBreakdown.map((lang) => (
                          <tr key={lang.language} className="hover:bg-white/[0.01] transition">
                            <td className="py-2.5 font-bold text-zinc-200">{lang.language}</td>
                            <td className="py-2.5 text-zinc-400 font-medium">{lang.count}</td>
                            <td className="py-2.5 text-zinc-400 font-medium">{formatSize(lang.size)}</td>
                            <td className="py-2.5 text-zinc-400 font-bold text-right">{lang.loc || 'N/A'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>

              {/* Largest Files and folders tables */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                
                {/* Largest Files */}
                <div className="glass-panel p-5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span>Largest Files (Top 10)</span>
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/[0.04] text-zinc-500 uppercase font-extrabold tracking-wider text-[9px] pb-2">
                          <th className="pb-2">File</th>
                          <th className="pb-2">Extension</th>
                          <th className="pb-2 text-right">Size</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.02] text-zinc-300">
                        {stats.largestFiles.map((file) => (
                          <tr key={file.path} className="hover:bg-white/[0.01] transition">
                            <td className="py-2.5 pr-2 max-w-[280px]">
                              <p className="font-bold text-zinc-200 truncate">{file.name}</p>
                              <p className="text-[9px] text-zinc-500 font-mono truncate mt-0.5">{file.relativePath}</p>
                            </td>
                            <td className="py-2.5 text-zinc-500 uppercase font-bold">{file.extension || 'None'}</td>
                            <td className="py-2.5 text-zinc-200 font-extrabold text-right">{formatSize(file.size)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Largest Folders */}
                <div className="glass-panel p-5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                    <Folder className="w-4 h-4 text-indigo-400" />
                    <span>Largest Folders (Top 10)</span>
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/[0.04] text-zinc-500 uppercase font-extrabold tracking-wider text-[9px] pb-2">
                          <th className="pb-2">Folder Name</th>
                          <th className="pb-2">Subfolders / Files</th>
                          <th className="pb-2 text-right">Total Size</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.02] text-zinc-300">
                        {stats.largestFolders.map((folder) => (
                          <tr key={folder.path} className="hover:bg-white/[0.01] transition">
                            <td className="py-2.5 pr-2 max-w-[280px]">
                              <p className="font-bold text-zinc-200 truncate">{folder.name}</p>
                              <p className="text-[9px] text-zinc-500 font-mono truncate mt-0.5">{folder.relativePath || '/'}</p>
                            </td>
                            <td className="py-2.5 text-zinc-400 font-medium">
                              {folder.subfolderCount} subfolders • {folder.fileCount} files
                            </td>
                            <td className="py-2.5 text-zinc-200 font-extrabold text-right">{formatSize(folder.size)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 3: Codebase Audits */}
          {activeTab === 'audits' && (
            <div className="space-y-6 animate-fade-in text-left">
              
              {/* Audits controls */}
              <div className="glass-panel p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
                    <ShieldAlert className="w-4.5 h-4.5 text-indigo-400" />
                    <span>Audit Diagnostic Tools</span>
                  </h3>
                  <p className="text-xs text-zinc-500 mt-1">
                    Detect duplicate content, audit unused files, check dependencies, and clean code paths.
                  </p>
                </div>

                <button
                  onClick={() => runAudits(selectedProject.folderPath)}
                  className="btn-primary py-2 px-4 text-xs font-semibold flex items-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Run Audit Diagnostics</span>
                </button>
              </div>

              {/* Diagnostic lists */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                
                {/* Duplicate Content Audits */}
                <div className="glass-panel p-5 space-y-4">
                  <div className="border-b border-white/[0.04] pb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                      <span>Duplicate Files ({auditResults?.duplicates.length || 0})</span>
                    </h3>
                    <p className="text-[10px] text-zinc-600 mt-0.5">Identified identical files matching size and SHA256 hashes.</p>
                  </div>

                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                    {auditResults ? (
                      auditResults.duplicates.length === 0 ? (
                        <p className="text-zinc-600 text-xs text-center py-10">No duplicate files found in this project.</p>
                      ) : (
                        auditResults.duplicates.map((group, idx) => (
                          <div key={idx} className="bg-white/[0.01] border border-white/[0.04] p-3 rounded-lg space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black text-amber-400 uppercase tracking-wider">Duplicate Group #{idx + 1}</span>
                              <span className="text-[10px] font-bold text-zinc-500">{formatSize(group.size)} per file</span>
                            </div>
                            <div className="space-y-1">
                              {group.files.map((file) => (
                                <p key={file} className="text-[10px] text-zinc-400 font-mono truncate select-all">
                                  📄 {getRelativePath(selectedProject.folderPath, file)}
                                </p>
                              ))}
                            </div>
                          </div>
                        ))
                      )
                    ) : (
                      <p className="text-zinc-500 text-xs text-center py-10">Run audit to gather duplicates.</p>
                    )}
                  </div>
                </div>

                {/* Dead Files / Unused Code Audits */}
                <div className="glass-panel p-5 space-y-4">
                  <div className="border-b border-white/[0.04] pb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-red-400" />
                      <span>Potential Dead Files ({auditResults?.deadFiles.length || 0})</span>
                    </h3>
                    <p className="text-[10px] text-zinc-600 mt-0.5">Source files with 0 incoming reference imports (ignoring root index entrypoints).</p>
                  </div>

                  <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                    {auditResults ? (
                      auditResults.deadFiles.length === 0 ? (
                        <p className="text-zinc-600 text-xs text-center py-10">No dead files found. All source files are referenced.</p>
                      ) : (
                        auditResults.deadFiles.map((file) => {
                          const rel = getRelativePath(selectedProject.folderPath, file);
                          return (
                            <div
                              key={file}
                              className="bg-white/[0.01] border border-white/[0.04] p-2.5 rounded-lg flex items-center justify-between text-xs"
                            >
                              <span className="font-mono text-[10px] text-zinc-400 truncate pr-4">{rel}</span>
                              <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase bg-red-500/10 text-red-400 border border-red-500/20">Unreferenced</span>
                            </div>
                          );
                        })
                      )
                    ) : (
                      <p className="text-zinc-500 text-xs text-center py-10">Run audit to check for unreferenced code.</p>
                    )}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 4: Dependency Graph */}
          {activeTab === 'deps' && (
            <DependencyGraph
              selectedProject={selectedProject}
              fileTree={tree}
              onSelectFile={(path: string) => {
                fetchFileDetails(path);
                setActiveTab('explorer');
              }}
            />
          )}
        </>
      ) : (
        /* Empty State: No project is selected */
        <div className="glass-panel p-16 text-center max-w-md mx-auto flex flex-col items-center justify-center">
          <FolderOpen className="w-12 h-12 text-zinc-600 mb-4" />
          <h3 className="text-zinc-300 font-bold text-lg mb-1">Select a Project</h3>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Please select a project to analyze code files and folders.
          </p>
        </div>
      )}

    </div>
  );
}
