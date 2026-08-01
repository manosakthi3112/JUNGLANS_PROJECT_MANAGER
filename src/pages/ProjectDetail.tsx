import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProjectStore } from '../store/projectStore';
import { useHealthStore } from '../store/healthStore';
import { FileText, PenLine } from 'lucide-react';
import { PROJECT_TYPES, PROJECT_STATUSES, ProjectStatus, ProjectDocument, PRIMARY_CATEGORIES, PREDEFINED_TAGS } from '../types/Project';
import GitHubPanel from '../components/GitHubPanel';
import HealthPanel from '../components/HealthPanel';
import AIPanel from '../components/AIPanel';
import TechStackBadges from '../components/TechStackBadges';
import DocumentList from '../components/DocumentList';
import ExportButtons from '../components/ExportButtons';
import CodebaseCompositionTreemap from '../components/CodebaseCompositionTreemap';
import InteractiveWorkTimeTrend from '../components/InteractiveWorkTimeTrend';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { CommitActivity } from '../types/Analytics';
import type { ActivityLog } from '../types/Activity';
import type { ProjectStorageStats } from '../types/Explorer';
import {
  ArrowLeft,
  FolderOpen,
  GitBranch,
  Globe,
  Activity,
  Sparkles,
  FileDown,
  Trash2,
  Archive,
  RotateCcw,
  Calendar,
  Search,
  AlertTriangle,
  RefreshCw,
  Loader2,
  Settings,
  X,
  Eye,
  GitCommit,
  Clock,
  User,
  HardDrive,
  BarChart3,
  Folder,
  FileCode,
  Star,
  GitFork,
  Shield,
  ExternalLink,
  Info,
  ChevronRight,
  BookTemplate,
} from 'lucide-react';

type Tab = 'overview' | 'git' | 'worktime' | 'storage' | 'health' | 'analysis' | 'ai-report' | 'export' | 'notes';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { selectedProject, fetchProject, deleteProject, archiveProject, restoreProject, hardDeleteProject, updateProject, addDocument, removeDocument } =
    useProjectStore();
  const { analyzeWebpage, analysisResults, isAnalyzing } = useHealthStore();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isFetchingGH, setIsFetchingGH] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Read document state
  const [readingDoc, setReadingDoc] = useState<ProjectDocument | null>(null);
  const [readingContent, setReadingContent] = useState<string>('');
  const [isReadingLoading, setIsReadingLoading] = useState(false);

  // Template save state
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templateName, setTemplateName] = useState('');

  // Quick Notes state
  const [noteContent, setNoteContent] = useState('');
  const [noteLoading, setNoteLoading] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const noteDebounce = useRef<ReturnType<typeof setTimeout>>();

  // Git data state
  const [gitIsRepo, setGitIsRepo] = useState(false);
  const [gitCommitCount, setGitCommitCount] = useState(0);
  const [gitContributors, setGitContributors] = useState(0);
  const [gitCommits, setGitCommits] = useState<CommitActivity[]>([]);
  const [gitLoading, setGitLoading] = useState(false);

  // Activity data state
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [totalHours, setTotalHours] = useState(0);
  const [activityLoading, setActivityLoading] = useState(false);

  // Storage data state
  const [storageStats, setStorageStats] = useState<ProjectStorageStats | null>(null);
  const [storageLoading, setStorageLoading] = useState(false);

  // Load git data
  const loadGitData = useCallback(async () => {
    if (!selectedProject?.folderPath) return;
    setGitLoading(true);
    try {
      const isRepo = await window.api.git.isRepo(selectedProject.folderPath);
      setGitIsRepo(isRepo);
      if (isRepo) {
        const [count, contributors, commits] = await Promise.all([
          window.api.git.commitCount(selectedProject.folderPath),
          window.api.git.contributorsCount(selectedProject.folderPath),
          window.api.git.recentCommits(selectedProject.folderPath, selectedProject.name, 10),
        ]);
        setGitCommitCount(count);
        setGitContributors(contributors);
        setGitCommits(commits);
      }
    } catch (e) {
      console.error('Failed to load git data:', e);
    } finally {
      setGitLoading(false);
    }
  }, [selectedProject?.folderPath, selectedProject?.name]);

  // Load activity data
  const loadActivityData = useCallback(async () => {
    if (!selectedProject?.id) return;
    setActivityLoading(true);
    try {
      const [logs, hours] = await Promise.all([
        window.api.activity.getByProject(selectedProject.id, 10),
        window.api.activity.getTotalHoursByProject(selectedProject.id),
      ]);
      setActivityLogs(logs);
      setTotalHours(hours);
    } catch (e) {
      console.error('Failed to load activity data:', e);
    } finally {
      setActivityLoading(false);
    }
  }, [selectedProject?.id]);

  // Load storage data
  const loadStorageData = useCallback(async () => {
    if (!selectedProject?.folderPath) return;
    setStorageLoading(true);
    try {
      const analytics = await window.api.analytics.getProjectAnalytics(selectedProject.id);
      if (analytics?.storage) {
        setStorageStats(analytics.storage);
      }
    } catch (e) {
      console.error('Failed to load storage data:', e);
    } finally {
      setStorageLoading(false);
    }
  }, [selectedProject?.folderPath, selectedProject?.id]);

  // Load data when tab changes
  useEffect(() => {
    if (activeTab === 'git') loadGitData();
    if (activeTab === 'worktime') loadActivityData();
    if (activeTab === 'storage') loadStorageData();
  }, [activeTab, loadGitData, loadActivityData, loadStorageData]);

  // Edit states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<'webapp' | 'desktop' | 'mobile' | 'api' | 'library'>('webapp');
  const [editStatus, setEditStatus] = useState<ProjectStatus>('active');
  const [editGithubUrl, setEditGithubUrl] = useState('');
  const [editHostedUrl, setEditHostedUrl] = useState('');
  const [editIsHosted, setEditIsHosted] = useState(false);
  const [editPrimaryCategory, setEditPrimaryCategory] = useState('Web Application');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [editCustomTagInput, setEditCustomTagInput] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (id) fetchProject(id);
  }, [id]);

  useEffect(() => {
    if (selectedProject) {
      setEditName(selectedProject.name);
      setEditType(selectedProject.type);
      setEditStatus(selectedProject.status);
      setEditGithubUrl(selectedProject.githubUrl || '');
      setEditHostedUrl(selectedProject.hostedUrl || '');
      setEditIsHosted(selectedProject.isHosted);
      setEditPrimaryCategory(selectedProject.primaryCategory || 'Web Application');
      setEditTags(selectedProject.tags || []);
      setEditCustomTagInput('');
    }
  }, [selectedProject]);

  // Load notes when tab changes
  useEffect(() => {
    if (activeTab === 'notes' && selectedProject) {
      setNoteLoading(true);
      window.api.note.get(selectedProject.id).then((note) => {
        setNoteContent(note?.content || '');
        setNoteLoading(false);
      }).catch(() => setNoteLoading(false));
    }
  }, [activeTab, selectedProject?.id]);

  // Auto-save notes with debounce
  useEffect(() => {
    if (activeTab !== 'notes' || !selectedProject) return;
    if (noteDebounce.current) clearTimeout(noteDebounce.current);
    noteDebounce.current = setTimeout(async () => {
      try {
        await window.api.note.upsert(selectedProject.id, noteContent);
        setNoteSaved(true);
        setTimeout(() => setNoteSaved(false), 1500);
      } catch {}
    }, 1000);
    return () => {
      if (noteDebounce.current) clearTimeout(noteDebounce.current);
    };
  }, [noteContent, activeTab, selectedProject?.id]);

  if (!selectedProject) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center animate-fade-in">
          <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mx-auto mb-3" />
          <p className="text-sm text-zinc-500">Loading project...</p>
        </div>
      </div>
    );
  }

  const project = selectedProject;
  const typeInfo = PROJECT_TYPES.find((t) => t.value === project.type);
  const statusInfo = PROJECT_STATUSES.find((s) => s.value === project.status);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      // 1. Fetch project database details/documents
      await fetchProject(project.id);
      
      // 2. If project has a GitHub URL, refresh the GitHub metadata as well
      if (project.githubUrl) {
        try {
          const isValid = await window.api.github.validateRepo(project.githubUrl);
          if (isValid) {
            const metadata = await window.api.github.getMetadata(project.githubUrl);
            await updateProject(project.id, {
              isOnGitHub: true,
              githubData: metadata,
            });
          }
        } catch (ghErr) {
          console.error('Failed to auto-refresh GitHub metadata:', ghErr);
        }
      }

      // 3. Refresh current tab data
      if (activeTab === 'git') loadGitData();
      if (activeTab === 'worktime') loadActivityData();
      if (activeTab === 'storage') loadStorageData();

      // 4. Final fetch to ensure the React component gets the latest state updates
      await fetchProject(project.id);
    } catch (err: any) {
      console.error('Failed to refresh project:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleArchive = async () => {
    setIsDeleting(true);
    await archiveProject(selectedProject.id);
    navigate('/');
  };

  const handleRestore = async () => {
    setIsDeleting(true);
    await restoreProject(selectedProject.id);
    navigate('/');
  };

  const handleHardDelete = async () => {
    if (!confirm('Permanently delete this project? This will remove all data from the database and CANNOT be undone.')) return;
    setIsDeleting(true);
    await hardDeleteProject(selectedProject.id);
    navigate('/');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);
    if (!editName.trim()) {
      setEditError('Project name is required');
      return;
    }
    try {
      await updateProject(project.id, {
        name: editName.trim(),
        type: editType,
        status: editStatus,
        githubUrl: editGithubUrl.trim() || null,
        isHosted: editIsHosted,
        hostedUrl: editIsHosted ? editHostedUrl.trim() : null,
        primaryCategory: editPrimaryCategory,
        tags: editTags,
      });
      setIsEditModalOpen(false);
      fetchProject(project.id);
    } catch (err: any) {
      setEditError(err.message || 'Failed to update project');
    }
  };

  const handleFetchGitHub = async () => {
    if (!project.githubUrl) return;
    setIsFetchingGH(true);
    try {
      const isValid = await window.api.github.validateRepo(project.githubUrl);
      if (isValid) {
        const metadata = await window.api.github.getMetadata(project.githubUrl);
        await updateProject(project.id, {
          isOnGitHub: true,
          githubData: metadata,
          techStack: metadata.language
            ? [...new Set([...(project.techStack || []), metadata.language])]
            : (project.techStack || []),
        });
        // Check for pages
        const pages = await window.api.github.detectPages(project.githubUrl);
        if (pages.hasPages && pages.pagesUrl) {
          await updateProject(project.id, {
            isHosted: true,
            hostedUrl: pages.pagesUrl,
          });
        }
        // Refresh
        fetchProject(project.id);
      }
    } catch (e) {
      console.error('GitHub fetch failed:', e);
    } finally {
      setIsFetchingGH(false);
    }
  };

  const handleAddDocument = async () => {
    const files = await window.api.dialog.selectFiles();
    if (files) {
      for (const file of files) {
        await addDocument(project.id, file);
      }
    }
  };

  const handleRemoveDocument = async (docId: string) => {
    if (!confirm('Are you sure you want to delete this document? This will permanently delete the database record and any auto-generated report file.')) return;
    try {
      await removeDocument(project.id, docId);
    } catch (e) {
      console.error('Failed to remove document:', e);
    }
  };

  const handleReadDocument = async (doc: ProjectDocument) => {
    setIsReadingLoading(true);
    setReadingDoc(doc);
    setReadingContent('');
    try {
      const content = await window.api.project.readDocument(doc.filePath);
      setReadingContent(content);
    } catch (err: any) {
      console.error('Failed to read document:', err);
      setReadingContent(`Error: Failed to read file content.\n\n${err.message}`);
    } finally {
      setIsReadingLoading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!project.hostedUrl) return;
    try {
      const result = await analyzeWebpage(project.hostedUrl, project.id);
      if (result.techStack.length > 0) {
        await updateProject(project.id, {
          techStack: [...new Set([...project.techStack, ...result.techStack])],
        });
        fetchProject(project.id);
      }
    } catch (e) {
      console.error('Analysis failed:', e);
    }
  };

  const analysis = analysisResults[project.id];
  const isRunningAnalysis = isAnalyzing[project.id] || false;

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'overview', label: 'Overview', icon: FolderOpen },
    { id: 'git', label: 'Git', icon: GitBranch },
    { id: 'worktime', label: 'Work Time', icon: Clock },
    { id: 'storage', label: 'Storage', icon: HardDrive },
    { id: 'health', label: 'Health', icon: Activity },
    { id: 'analysis', label: 'Analysis', icon: Search },
    { id: 'notes', label: 'Notes', icon: PenLine },
    { id: 'ai-report', label: 'AI Report', icon: Sparkles },
    { id: 'export', label: 'Export', icon: FileDown },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-4xl">
      {/* Archived Banner */}
      {project.archived && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-2.5 animate-fade-in">
          <Archive className="w-4 h-4 text-amber-400" />
          <span className="text-xs text-amber-300 font-medium">This project is archived.</span>
          <button
            onClick={handleRestore}
            disabled={isDeleting}
            className="ml-auto text-xs text-emerald-400 hover:text-emerald-300 font-semibold underline underline-offset-2"
          >
            Restore
          </button>
        </div>
      )}

      {/* Back Button */}
      <button onClick={() => navigate('/')} className="btn-ghost text-xs mb-4">
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Dashboard
      </button>

      {/* Project Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between animate-fade-in">
          <div>
            <div className="flex items-center gap-3 mb-1 flex-wrap">
              <h1 className="text-2xl font-bold text-zinc-100">{project.name}</h1>
              <span className={`type-badge type-${project.type}`}>
                {typeInfo?.icon} {typeInfo?.label}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusInfo?.color || 'bg-blue-500/10 text-blue-400 border-blue-500/25'}`}>
                {statusInfo?.label || 'Active'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                📁 {project.primaryCategory}
              </span>
            </div>
            <p className="text-xs text-zinc-600 font-mono">{project.folderPath}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setTemplateName(project.name);
                setShowTemplateModal(true);
              }}
              className="btn-ghost text-zinc-400 hover:text-emerald-400"
              title="Save as Template"
            >
              <BookTemplate className="w-4 h-4" />
            </button>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="btn-ghost text-zinc-400 hover:text-indigo-400"
              title="Refresh Project Details"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="btn-ghost text-zinc-400 hover:text-indigo-400"
              title="Project Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
            {project.archived ? (
              <>
                <button
                  onClick={handleRestore}
                  disabled={isDeleting}
                  className="btn-ghost text-zinc-600 hover:text-emerald-400"
                  title="Restore Project"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={handleHardDelete}
                  disabled={isDeleting}
                  className="btn-ghost text-zinc-600 hover:text-red-400"
                  title="Permanently Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                onClick={handleArchive}
                disabled={isDeleting}
                className="btn-ghost text-zinc-600 hover:text-amber-400"
                title="Archive Project"
              >
                <Archive className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Quick Info Row */}
        <div className="flex items-center gap-4 mt-3 text-xs text-zinc-600">
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            Created {new Date(project.createdAt).toLocaleDateString()}
          </span>
          {project.isOnGitHub && (
            <span className="flex items-center gap-1 text-zinc-400">
              <GitBranch className="w-3 h-3" /> GitHub
            </span>
          )}
          {project.isHosted && (
            <span className="flex items-center gap-1 text-cyan-400">
              <Globe className="w-3 h-3" /> Hosted
            </span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-0 border-b border-white/[0.06] mb-6 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`tab-item flex items-center gap-2 whitespace-nowrap ${
              activeTab === tab.id ? 'active' : ''
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="pb-8">
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-fade-in">
            {/* GitHub Section */}
            {project.githubUrl && (
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-zinc-400 flex items-center gap-2">
                    <GitBranch className="w-4 h-4" /> GitHub Repository
                  </h3>
                  {!project.githubData && (
                    <button
                      onClick={handleFetchGitHub}
                      disabled={isFetchingGH}
                      className="btn-ghost text-xs"
                    >
                      {isFetchingGH ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      {isFetchingGH ? 'Fetching...' : 'Fetch Metadata'}
                    </button>
                  )}
                </div>
                {project.githubData ? (
                  <GitHubPanel githubData={project.githubData as any} githubUrl={project.githubUrl} />
                ) : (
                  <div className="glass-panel p-4 text-center">
                    <p className="text-xs text-zinc-600">
                      Click "Fetch Metadata" to pull repository information from GitHub.
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* Project Tags */}
            {project.tags && project.tags.length > 0 && (
              <section>
                <h3 className="text-sm font-medium text-zinc-400 mb-3">Project Tags</h3>
                <div className="flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 text-xs font-semibold rounded-full bg-zinc-500/10 text-zinc-300 border border-white/[0.05]"
                    >
                      🏷️ {tag}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Tech Stack */}
            {(project.techStack || []).length > 0 && (
              <section>
                <h3 className="text-sm font-medium text-zinc-400 mb-3">Tech Stack</h3>
                <TechStackBadges techStack={project.techStack || []} />
              </section>
            )}

            {/* Documents */}
            <section>
              <DocumentList
                documents={project.documents || []}
                projectId={project.id}
                onAddDocument={handleAddDocument}
                onRemoveDocument={handleRemoveDocument}
                onReadDocument={handleReadDocument}
              />
            </section>
          </div>
        )}

        {/* --- GIT TAB --- */}
        {activeTab === 'git' && (
          <div className="space-y-4 animate-fade-in">
            {gitLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
              </div>
            ) : !gitIsRepo ? (
              <div className="glass-panel p-8 text-center">
                <GitBranch className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-zinc-300 mb-1">Not a Git Repository</h3>
                <p className="text-xs text-zinc-600">
                  The project folder <code className="text-zinc-400">{project.folderPath}</code> is not a git repository.
                </p>
              </div>
            ) : (
              <>
                {/* Git Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="glass-panel p-4 text-center">
                    <GitCommit className="w-5 h-5 mx-auto mb-1.5 text-indigo-400" />
                    <p className="text-xl font-bold text-zinc-200">{gitCommitCount}</p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Total Commits</p>
                  </div>
                  <div className="glass-panel p-4 text-center">
                    <User className="w-5 h-5 mx-auto mb-1.5 text-emerald-400" />
                    <p className="text-xl font-bold text-zinc-200">{gitContributors}</p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Contributors</p>
                  </div>
                  <div className="glass-panel p-4 text-center">
                    <GitBranch className="w-5 h-5 mx-auto mb-1.5 text-amber-400" />
                    <p className="text-xl font-bold text-zinc-200">{gitCommits.length > 0 ? gitCommits[0].hash.slice(0, 7) : '-'}</p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Latest Commit</p>
                  </div>
                  <div className="glass-panel p-4 text-center">
                    <Calendar className="w-5 h-5 mx-auto mb-1.5 text-blue-400" />
                    <p className="text-xl font-bold text-zinc-200">
                      {gitCommits.length > 0
                        ? new Date(gitCommits[0].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                        : '-'}
                    </p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Last Commit</p>
                  </div>
                </div>

                {/* Recent Commits */}
                <div className="glass-panel">
                  <div className="px-4 py-3 border-b border-zinc-800">
                    <h3 className="text-xs font-semibold text-zinc-400 flex items-center gap-2">
                      <GitCommit className="w-3.5 h-3.5" />
                      Recent Commits
                    </h3>
                  </div>
                  <div className="p-4 space-y-2">
                    {gitCommits.map((commit, i) => (
                      <div key={commit.hash + i} className="glass-card p-3 hover:bg-zinc-900/50 transition">
                        <div className="flex items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-zinc-200 font-medium truncate">{commit.message.split('\n')[0]}</p>
                            <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-500">
                              <span className="font-medium text-zinc-400">{commit.author}</span>
                              <span>{new Date(commit.date).toLocaleDateString('en-US', {
                                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                              })}</span>
                              <code className="text-[10px] text-zinc-600 font-mono">{commit.hash}</code>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {gitCommits.length === 0 && (
                      <p className="text-xs text-zinc-500 text-center py-4">No commits found.</p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* --- WORK TIME TAB --- */}
        {activeTab === 'worktime' && (
          <div className="space-y-4 animate-fade-in">
            {activityLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
              </div>
            ) : (
              <>
                {/* Time Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="glass-panel p-4 text-center">
                    <Clock className="w-5 h-5 mx-auto mb-1.5 text-indigo-400" />
                    <p className="text-xl font-bold text-zinc-200">{totalHours}h</p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Total Hours Logged</p>
                  </div>
                  <div className="glass-panel p-4 text-center">
                    <Calendar className="w-5 h-5 mx-auto mb-1.5 text-emerald-400" />
                    <p className="text-xl font-bold text-zinc-200">{activityLogs.length}</p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Log Entries</p>
                  </div>
                  <div className="glass-panel p-4 text-center">
                    <Activity className="w-5 h-5 mx-auto mb-1.5 text-amber-400" />
                    <p className="text-xl font-bold text-zinc-200">
                      {activityLogs.length > 0
                        ? new Date(activityLogs[0].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                        : 'N/A'}
                    </p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Last Activity</p>
                  </div>
                </div>

                {/* Interactive Productivity Trend */}
                <InteractiveWorkTimeTrend
                  logs={activityLogs}
                  title="Project Hours & Commit Velocity Trend"
                />

                {/* Recent Activity Logs */}
                <div className="glass-panel">
                  <div className="px-4 py-3 border-b border-zinc-800">
                    <h3 className="text-xs font-semibold text-zinc-400 flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5" />
                      Recent Activity
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-zinc-800 text-zinc-500">
                          <th className="text-left px-4 py-2 font-medium">Date</th>
                          <th className="text-left px-4 py-2 font-medium">In</th>
                          <th className="text-left px-4 py-2 font-medium">Out</th>
                          <th className="text-left px-4 py-2 font-medium">Hours</th>
                          <th className="text-left px-4 py-2 font-medium">Member</th>
                          <th className="text-left px-4 py-2 font-medium">Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activityLogs.map((log) => (
                          <tr key={log.id} className="border-b border-zinc-800/50 hover:bg-zinc-900/30 transition">
                            <td className="px-4 py-2.5 text-zinc-300">{log.date}</td>
                            <td className="px-4 py-2.5 text-zinc-400">{log.inTime || '-'}</td>
                            <td className="px-4 py-2.5 text-zinc-400">{log.outTime || '-'}</td>
                            <td className="px-4 py-2.5">
                              <span className={`font-medium ${log.status === 'working' ? 'text-emerald-400' : 'text-zinc-500'}`}>
                                {log.status === 'working' ? (log.totalHours || 0).toFixed(1) : log.status}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-zinc-400">{log.memberName || 'General'}</td>
                            <td className="px-4 py-2.5 text-zinc-500 max-w-[200px] truncate">{log.description || '-'}</td>
                          </tr>
                        ))}
                        {activityLogs.length === 0 && (
                          <tr>
                            <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                              No activity logged for this project yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* --- STORAGE TAB --- */}
        {activeTab === 'storage' && (
          <div className="space-y-4 animate-fade-in">
            {storageLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
              </div>
            ) : !storageStats ? (
              <div className="glass-panel p-8 text-center">
                <HardDrive className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-zinc-300 mb-1">No Storage Data</h3>
                <p className="text-xs text-zinc-600">
                  Unable to scan the project folder for storage information.
                </p>
              </div>
            ) : (
              <>
                {/* Storage Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="glass-panel p-4 text-center">
                    <HardDrive className="w-5 h-5 mx-auto mb-1.5 text-indigo-400" />
                    <p className="text-xl font-bold text-zinc-200">{formatBytes(storageStats.totalSize)}</p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Total Size</p>
                  </div>
                  <div className="glass-panel p-4 text-center">
                    <FileCode className="w-5 h-5 mx-auto mb-1.5 text-blue-400" />
                    <p className="text-xl font-bold text-zinc-200">{storageStats.totalFiles}</p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Files</p>
                  </div>
                  <div className="glass-panel p-4 text-center">
                    <Folder className="w-5 h-5 mx-auto mb-1.5 text-amber-400" />
                    <p className="text-xl font-bold text-zinc-200">{storageStats.totalFolders}</p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Folders</p>
                  </div>
                  <div className="glass-panel p-4 text-center">
                    <BarChart3 className="w-5 h-5 mx-auto mb-1.5 text-emerald-400" />
                    <p className="text-xl font-bold text-zinc-200">{storageStats.languageBreakdown?.length || 0}</p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Languages</p>
                  </div>
                </div>

                {/* Interactive Codebase Composition & Storage Treemap */}
                <CodebaseCompositionTreemap storageStats={storageStats} />

                {/* Language Breakdown */}
                {storageStats.languageBreakdown && storageStats.languageBreakdown.length > 0 && (
                  <div className="glass-panel">
                    <div className="px-4 py-3 border-b border-zinc-800">
                      <h3 className="text-xs font-semibold text-zinc-400 flex items-center gap-2">
                        <FileCode className="w-3.5 h-3.5" />
                        Language Breakdown
                      </h3>
                    </div>
                    <div className="p-4 space-y-2">
                      {storageStats.languageBreakdown.map((lang: any) => (
                        <div key={lang.language || lang.name} className="flex items-center justify-between py-1.5">
                          <span className="text-sm text-zinc-300 font-medium">{lang.language || lang.name}</span>
                          <div className="flex items-center gap-4 text-xs text-zinc-500">
                            <span>{lang.count || 0} files</span>
                            <span className="w-16 text-right">{formatBytes(lang.size || 0)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Largest Files */}
                {storageStats.largestFiles && storageStats.largestFiles.length > 0 && (
                  <div className="glass-panel">
                    <div className="px-4 py-3 border-b border-zinc-800">
                      <h3 className="text-xs font-semibold text-zinc-400 flex items-center gap-2">
                        <FileCode className="w-3.5 h-3.5" />
                        Largest Files
                      </h3>
                    </div>
                    <div className="p-4 space-y-1">
                      {storageStats.largestFiles.map((file: any, i: number) => (
                        <div key={i} className="flex items-center justify-between py-1.5 border-b border-zinc-800/30 last:border-0">
                          <span className="text-sm text-zinc-300 truncate flex-1">{file.name || file.path}</span>
                          <span className="text-xs text-zinc-500 ml-4">{formatBytes(file.size || 0)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'health' && (
          <>
            {project.isHosted && project.hostedUrl ? (
              <HealthPanel
                projectId={project.id}
                hostedUrl={project.hostedUrl}
                lastHealth={project.lastHealth}
              />
            ) : (
              <div className="glass-panel p-8 text-center animate-fade-in">
                <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-zinc-300 mb-1">Not Hosted</h3>
                <p className="text-xs text-zinc-600">
                  This project doesn't have a hosted URL. Add one in the project settings to enable health monitoring.
                </p>
              </div>
            )}
          </>
        )}

        {activeTab === 'analysis' && (
          <div className="space-y-4 animate-fade-in">
            {project.isHosted && project.hostedUrl ? (
              <>
                <button
                  onClick={handleAnalyze}
                  disabled={isRunningAnalysis}
                  className="btn-primary text-sm w-full"
                >
                  {isRunningAnalysis ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  {isRunningAnalysis ? 'Analyzing...' : 'Analyze Webpage'}
                </button>

                {analysis && (
                  <div className="space-y-4 animate-slide-up">
                    {/* Performance */}
                    <div className="glass-panel p-4">
                      <h4 className="text-xs font-medium text-zinc-400 mb-3 uppercase tracking-wider">Performance</h4>
                      <div className="grid grid-cols-3 gap-3">
                        <MetricCard label="Load Time" value={`${analysis.performance.loadTime}ms`} />
                        <MetricCard label="JS Size" value={formatBytes(analysis.performance.totalJsSize)} />
                        <MetricCard label="CSS Size" value={formatBytes(analysis.performance.totalCssSize)} />
                      </div>
                    </div>

                    {/* SEO */}
                    <div className="glass-panel p-4">
                      <h4 className="text-xs font-medium text-zinc-400 mb-3 uppercase tracking-wider">SEO</h4>
                      <div className="space-y-2 text-xs">
                        <InfoRow label="Title" value={analysis.seo.title || '(none)'} />
                        <InfoRow label="Description" value={analysis.seo.description || '(none)'} />
                        <InfoRow label="H1 Tags" value={String(analysis.seo.h1Count)} />
                        <InfoRow label="robots.txt" value={analysis.seo.hasRobotsTxt ? '✅ Found' : '❌ Missing'} />
                        <InfoRow label="Sitemap" value={analysis.seo.hasSitemap ? '✅ Found' : '❌ Missing'} />
                      </div>
                    </div>

                    {/* Tech Stack */}
                    {analysis.techStack.length > 0 && (
                      <div className="glass-panel p-4">
                        <h4 className="text-xs font-medium text-zinc-400 mb-3 uppercase tracking-wider">Detected Technologies</h4>
                        <TechStackBadges techStack={analysis.techStack} />
                      </div>
                    )}

                    {/* Links & Images */}
                    <div className="glass-panel p-4">
                      <h4 className="text-xs font-medium text-zinc-400 mb-3 uppercase tracking-wider">Content</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <MetricCard label="Internal Links" value={String(analysis.links.internal)} />
                        <MetricCard label="External Links" value={String(analysis.links.external)} />
                        <MetricCard label="Images" value={String(analysis.imageCount)} />
                        <MetricCard label="Missing Alt" value={String(analysis.imagesWithoutAlt)} />
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="glass-panel p-8 text-center">
                <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-zinc-300 mb-1">Not Hosted</h3>
                <p className="text-xs text-zinc-600">
                  Add a hosted URL to enable webpage analysis.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="animate-fade-in">
            <div className="glass-panel">
              <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-zinc-400 flex items-center gap-2">
                  <PenLine className="w-3.5 h-3.5" />
                  Quick Notes
                </h3>
                <span className={`text-[9px] px-1.5 py-0.5 rounded transition-all ${
                  noteSaved ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-600'
                }`}>
                  {noteSaved ? 'Saved' : 'Auto-saves'}
                </span>
              </div>
              <div className="p-4">
                {noteLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                  </div>
                ) : (
                  <textarea
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Write your notes here... Markdown supported. Auto-saves every second."
                    className="w-full h-[400px] bg-transparent text-sm text-zinc-300 placeholder-zinc-600 outline-none resize-none font-mono leading-relaxed"
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ai-report' && (
          <AIPanel projectId={project.id} folderPath={project.folderPath} />
        )}

        {activeTab === 'export' && (
          <ExportButtons projectId={project.id} projectName={project.name} />
        )}
      </div>

      {/* Edit Settings Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel w-full max-w-md p-6 rounded-2xl border border-white/[0.08] shadow-2xl animate-scale-in">
            <h2 className="text-lg font-bold text-zinc-100 mb-4">Edit Project Settings</h2>
            
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="input-label">Project Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="input-field animate-fade-in"
                  maxLength={100}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Project Type</label>
                  <select
                    value={editType}
                    onChange={(e: any) => setEditType(e.target.value)}
                    className="input-field"
                  >
                    {PROJECT_TYPES.map((t) => (
                      <option key={t.value} value={t.value} className="bg-[#0a0a0f] text-zinc-300">
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="input-label">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e: any) => setEditStatus(e.target.value)}
                    className="input-field"
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s.value} value={s.value} className="bg-[#0a0a0f] text-zinc-300">
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="input-label">Primary Category</label>
                <select
                  value={editPrimaryCategory}
                  onChange={(e: any) => setEditPrimaryCategory(e.target.value)}
                  className="input-field py-[11px] cursor-pointer"
                >
                  {PRIMARY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#0a0a0f] text-zinc-300">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="input-label flex items-center justify-between text-xs">
                  <span>Tags</span>
                </label>
                
                {/* Custom tag input */}
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Add custom tag"
                    value={editCustomTagInput}
                    onChange={(e) => setEditCustomTagInput(e.target.value)}
                    className="input-field py-1 text-xs flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = editCustomTagInput.trim();
                      if (trimmed && !editTags.includes(trimmed)) {
                        setEditTags((prev) => [...prev, trimmed]);
                        setEditCustomTagInput('');
                      }
                    }}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Add
                  </button>
                </div>

                {/* Edit Tags list */}
                {editTags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2 p-2 bg-white/[0.01] border border-white/[0.04] rounded-lg">
                    {editTags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center gap-1 animate-scale-in"
                      >
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() => setEditTags((prev) => prev.filter((t) => t !== tag))}
                          className="text-indigo-400 hover:text-red-400 transition"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Preset tags grid */}
                <div className="p-2 border border-white/[0.04] rounded-lg max-h-32 overflow-y-auto bg-white/[0.01]">
                  <div className="flex flex-wrap gap-1">
                    {Object.values(PREDEFINED_TAGS).flat().map((tag) => {
                      const isSelected = editTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            setEditTags((prev) =>
                              prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                            );
                          }}
                          className={`px-1.5 py-0.5 text-[9px] font-medium rounded transition ${
                            isSelected
                              ? 'bg-indigo-500/25 border border-indigo-500/40 text-indigo-400 font-semibold'
                              : 'bg-white/[0.02] border border-white/[0.05] text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-300'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <label className="input-label">GitHub URL</label>
                <input
                  type="text"
                  value={editGithubUrl}
                  onChange={(e) => setEditGithubUrl(e.target.value)}
                  placeholder="https://github.com/user/repo"
                  className="input-field"
                />
              </div>

              <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-400">Is Hosted?</label>
                  <button
                    type="button"
                    onClick={() => setEditIsHosted(!editIsHosted)}
                    className={`toggle-switch ${editIsHosted ? 'active' : ''}`}
                    title={editIsHosted ? "Hosted" : "Not Hosted"}
                  >
                    <span className="toggle-switch-knob" />
                  </button>
                </div>

                {editIsHosted && (
                  <div className="mt-2 animate-slide-up">
                    <label className="input-label text-[10px]">Hosted URL</label>
                    <input
                      type="text"
                      value={editHostedUrl}
                      onChange={(e) => setEditHostedUrl(e.target.value)}
                      placeholder="https://myapp.vercel.app"
                      className="input-field text-xs py-1 animate-fade-in"
                    />
                  </div>
                )}
              </div>

              {editError && (
                <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-2.5 rounded-lg">
                  {editError}
                </div>
              )}

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary text-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Reader Modal */}
      {readingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
          <div className="glass-panel w-full max-w-4xl h-[80vh] flex flex-col rounded-2xl border border-white/[0.08] shadow-2xl animate-scale-in overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06] bg-white/[0.01]">
              <div className="min-w-0 flex-1 mr-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg flex-shrink-0">📝</span>
                  <h2 className="text-base font-bold text-zinc-100 truncate">
                    {readingDoc.fileName}
                  </h2>
                  {readingDoc.isAiGenerated && (
                    <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 flex-shrink-0">
                      AI Generated
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-zinc-600 font-mono truncate mt-0.5">
                  {readingDoc.filePath}
                </p>
              </div>
              <button
                onClick={() => setReadingDoc(null)}
                className="p-1.5 rounded-lg hover:bg-white/[0.05] text-zinc-400 hover:text-zinc-200 transition-colors flex-shrink-0"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 bg-[#040406]/30">
              {isReadingLoading ? (
                <div className="flex flex-col items-center justify-center h-full gap-2">
                  <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                  <p className="text-xs text-zinc-500 font-medium">Reading file content...</p>
                </div>
              ) : (
                <div className="prose prose-invert prose-sm max-w-none
                                prose-headings:text-zinc-200
                                prose-p:text-zinc-400
                                prose-a:text-indigo-400
                                prose-strong:text-zinc-300
                                prose-code:text-indigo-400 prose-code:bg-indigo-500/10 prose-code:px-1 prose-code:py-0.5 prose-code:rounded
                                prose-pre:bg-white/[0.03] prose-pre:border prose-pre:border-white/[0.06]
                                prose-li:text-zinc-400
                                prose-th:text-zinc-300 prose-td:text-zinc-400">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {readingContent || '*No content found in this file.*'}
                  </ReactMarkdown>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 border-t border-white/[0.06] bg-white/[0.01] flex justify-end">
              <button
                onClick={() => setReadingDoc(null)}
                className="btn-secondary text-xs py-1.5 px-4"
              >
                Close Reader
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Template Save Modal */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel w-full max-w-sm p-6 rounded-2xl border border-white/[0.08] shadow-2xl animate-scale-in">
            <h3 className="text-sm font-bold text-zinc-100 mb-4">Save as Template</h3>
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="Template name"
              className="input-field w-full mb-4"
              autoFocus
              onKeyDown={async (e) => {
                if (e.key === 'Enter' && templateName.trim()) {
                  setShowTemplateModal(false);
                  try {
                    await window.api.template.create({
                      name: templateName.trim(),
                      description: `Created from project "${project.name}"`,
                      type: project.type,
                      primaryCategory: project.primaryCategory || 'Web Application',
                      tags: project.tags || [],
                      techStack: project.techStack || [],
                      milestones: [],
                    });
                    alert('Template saved!');
                  } catch (e: any) {
                    alert('Failed to save template: ' + e.message);
                  }
                }
              }}
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowTemplateModal(false)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!templateName.trim()) return;
                  setShowTemplateModal(false);
                  try {
                    await window.api.template.create({
                      name: templateName.trim(),
                      description: `Created from project "${project.name}"`,
                      type: project.type,
                      primaryCategory: project.primaryCategory || 'Web Application',
                      tags: project.tags || [],
                      techStack: project.techStack || [],
                      milestones: [],
                    });
                    alert('Template saved!');
                  } catch (e: any) {
                    alert('Failed to save template: ' + e.message);
                  }
                }}
                className="btn-primary text-xs"
                disabled={!templateName.trim()}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center p-2 rounded-lg bg-white/[0.02]">
      <p className="text-base font-bold text-zinc-200">{value}</p>
      <p className="text-[10px] text-zinc-600 font-medium uppercase tracking-wider">{label}</p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between py-1.5 border-b border-white/[0.03] last:border-0">
      <span className="text-zinc-500 font-medium">{label}</span>
      <span className="text-zinc-300 text-right max-w-[60%] truncate">{value}</span>
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
