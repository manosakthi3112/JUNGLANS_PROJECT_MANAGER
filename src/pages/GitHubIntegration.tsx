import React, { useEffect, useState, useCallback } from 'react';
import type { GitHubTokenScope, GitHubRepo, GitHubBranch, GitHubCommit, GitHubFileEntry } from '../types/GitHub';
import {
  Github,
  Shield,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  ExternalLink,
  ChevronRight,
  Folder,
  FolderOpen,
  FileCode,
  GitBranch,
  GitCommit,
  Star,
  GitFork,
  AlertCircle,
  Clock,
  User,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  BookOpen,
  Eye,
  Key,
  Globe,
  Users,
  Database,
  Bell,
  Lock,
  Unlock,
  Server,
  Code2,
  List,
} from 'lucide-react';

type ViewMode = 'scopes' | 'repos' | 'repo-detail';

export default function GitHubIntegration() {
  const [tokenScope, setTokenScope] = useState<GitHubTokenScope | null>(null);
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null);
  const [branches, setBranches] = useState<GitHubBranch[]>([]);
  const [commits, setCommits] = useState<GitHubCommit[]>([]);
  const [files, setFiles] = useState<GitHubFileEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('scopes');
  const [activeTab, setActiveTab] = useState<'files' | 'commits' | 'branches'>('files');
  const [selectedBranch, setSelectedBranch] = useState<string>('');
  const [dirStack, setDirStack] = useState<string[]>([]);
  const [repoSearch, setRepoSearch] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadTokenScopes();
    loadRepos();
  }, []);

  const loadTokenScopes = async () => {
    try {
      const scopes = await window.api.github.checkTokenScopes();
      setTokenScope(scopes);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const loadRepos = async () => {
    setLoading(true);
    try {
      const data = await window.api.github.getUserRepos();
      setRepos(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const selectRepo = async (repo: GitHubRepo) => {
    setSelectedRepo(repo);
    setViewMode('repo-detail');
    setActiveTab('files');
    setDirStack([]);
    setSelectedBranch(repo.defaultBranch);
    setLoading(true);
    try {
      const [branchData, commitData, fileData] = await Promise.all([
        window.api.github.getBranches(repo.owner.login, repo.name),
        window.api.github.getCommits(repo.owner.login, repo.name, repo.defaultBranch),
        window.api.github.getFileTree(repo.owner.login, repo.name, repo.defaultBranch),
      ]);
      setBranches(branchData);
      setCommits(commitData);
      setFiles(fileData);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const switchBranch = async (branch: string) => {
    if (!selectedRepo) return;
    setSelectedBranch(branch);
    setLoading(true);
    setDirStack([]);
    try {
      const [commitData, fileData] = await Promise.all([
        window.api.github.getCommits(selectedRepo.owner.login, selectedRepo.name, branch),
        window.api.github.getFileTree(selectedRepo.owner.login, selectedRepo.name, branch),
      ]);
      setCommits(commitData);
      setFiles(fileData);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const openDir = async (path: string) => {
    if (!selectedRepo) return;
    setDirStack((prev) => [...prev, path]);
    setLoading(true);
    try {
      const data = await window.api.github.getDirContents(
        selectedRepo.owner.login,
        selectedRepo.name,
        path,
        selectedBranch
      );
      setFiles(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const goBackDir = () => {
    if (!selectedRepo || dirStack.length === 0) return;
    const newStack = [...dirStack];
    newStack.pop();
    setDirStack(newStack);
    const parentPath = newStack.length > 0 ? newStack[newStack.length - 1] : '';
    loadFilesForPath(parentPath);
  };

  const loadFilesForPath = async (path: string) => {
    if (!selectedRepo) return;
    setLoading(true);
    try {
      const data = path
        ? await window.api.github.getDirContents(selectedRepo.owner.login, selectedRepo.name, path, selectedBranch)
        : await window.api.github.getFileTree(selectedRepo.owner.login, selectedRepo.name, selectedBranch);
      setFiles(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const goBackToRepos = () => {
    setViewMode('repos');
    setSelectedRepo(null);
    setBranches([]);
    setCommits([]);
    setFiles([]);
    setDirStack([]);
  };

  const filteredRepos = repos.filter(
    (r) =>
      r.name.toLowerCase().includes(repoSearch.toLowerCase()) ||
      (r.description && r.description.toLowerCase().includes(repoSearch.toLowerCase()))
  );

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
        ' ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return dateStr;
    }
  };

  const getTimeAgo = (dateStr: string) => {
    try {
      const diff = Date.now() - new Date(dateStr).getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return 'just now';
      if (mins < 60) return `${mins}m ago`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours}h ago`;
      const days = Math.floor(hours / 24);
      if (days < 30) return `${days}d ago`;
      return formatDate(dateStr);
    } catch {
      return dateStr;
    }
  };

  const copyToken = () => {
    if (tokenScope?.token) {
      navigator.clipboard.writeText(tokenScope.token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getScopesHelp = () => {
    const scopeDocs: Record<string, string> = {
      repo: 'Full control of private repositories. Grants read/write access to code, commits, branches, issues, and pull requests.',
      'repo:status': 'Access commit status. Allows read/write access to commit statuses without full repo access.',
      'repo_deployment': 'Access deployment status. Allows read/write access to deployment statuses.',
      'public_repo': 'Read/write access to public repositories only. Can also star repositories.',
      'repo:invite': 'Access repository invitations. Allows accepting/declining repo invitations.',
      'security_events': 'Read/write access to security events like code scanning alerts.',
      'admin:repo_hooks': 'Read/write access to repository hooks. Manage webhooks and services.',
      'write:repo_hooks': 'Write access to repository hooks.',
      'read:repo_hooks': 'Read access to repository hooks.',
      admin: 'Full control of everything - all resources including organizations, teams, and billing.',
      'delete_repo': 'Delete repositories. Grants ability to delete any repository the token has access to.',
      'admin:org': 'Full control of organizations. Manage org settings, members, teams, and webhooks.',
      'write:org': 'Read/write access to organization membership and team membership.',
      'read:org': 'Read access to organization membership and team membership.',
      'admin:public_key': 'Full control of deploy keys. Manage SSH deploy keys for repositories.',
      'write:public_key': 'Write access to deploy keys.',
      'read:public_key': 'Read access to deploy keys.',
      'admin:org_hook': 'Full control of organization hooks. Manage organization webhooks.',
      'gist': 'Create and manage gists. Allows creating, editing, and deleting gists.',
      'notifications': 'Access notifications. Read and mark notifications as read.',
      'user': 'Read/write access to profile data. Name, email, bio, and avatar.',
      'read:user': 'Read access to profile data.',
      'user:email': 'Access email addresses. Read access to verified email addresses.',
      'user:follow': 'Follow and unfollow other users.',
      'project': 'Read/write access to projects (classic Projects).',
      'read:project': 'Read access to projects.',
      'delete:packages': 'Delete packages on GitHub Packages.',
      'read:packages': 'Read access to packages on GitHub Packages.',
      'write:packages': 'Write access to packages on GitHub Packages.',
      'admin:gpg_key': 'Full control of GPG keys.',
      'write:gpg_key': 'Write access to GPG keys.',
      'read:gpg_key': 'Read access to GPG keys.',
      'codespace': 'Full control of codespaces. Create, manage, and connect to codespaces.',
      'admin:ssh_signing_key': 'Full control of SSH signing keys.',
      'write:ssh_signing_key': 'Write access to SSH signing keys.',
      'read:ssh_signing_key': 'Read access to SSH signing keys.',
      'audit_log': 'Read access to audit log for organizations.',
      'admin:enterprise': 'Full control of enterprise. Manage enterprise settings, orgs, and teams.',
    };

    if (!tokenScope?.scopes || tokenScope.scopes.length === 0) return [];
    return tokenScope.scopes.map((scope) => ({
      scope,
      description: scopeDocs[scope] || `Custom scope: ${scope} (no description available)`,
    }));
  };

  const scopesHelp = getScopesHelp();

  // Permission to Access matrix
  const permissionGroups = [
    {
      title: 'Repository Access',
      icon: Code2,
      color: 'text-blue-400',
      bg: 'bg-blue-500/5',
      border: 'border-blue-500/15',
      scopes: ['repo', 'public_repo', 'repo:status', 'repo_deployment', 'repo:invite', 'security_events'],
      features: [
        { scope: 'repo', label: 'Private repos', description: 'Browse files, commits, branches in private repositories' },
        { scope: 'public_repo', label: 'Public repos', description: 'Browse files, commits, branches in public repositories' },
        { scope: 'repo:status', label: 'Commit statuses', description: 'View commit check status and CI results' },
      ],
    },
    {
      title: 'Profile & Identity',
      icon: User,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/5',
      border: 'border-emerald-500/15',
      scopes: ['user', 'read:user', 'user:email', 'user:follow'],
      features: [
        { scope: 'user', label: 'Your profile', description: 'Show your name, avatar, bio, and follower count' },
        { scope: 'read:user', label: 'Basic profile', description: 'Read your username and avatar' },
        { scope: 'user:email', label: 'Email address', description: 'Access your verified email addresses' },
      ],
    },
    {
      title: 'Organizations',
      icon: Users,
      color: 'text-purple-400',
      bg: 'bg-purple-500/5',
      border: 'border-purple-500/15',
      scopes: ['read:org', 'write:org', 'admin:org'],
      features: [
        { scope: 'read:org', label: 'View orgs', description: 'See which organizations you belong to and their teams' },
        { scope: 'write:org', label: 'Manage orgs', description: 'Update organization settings and team membership' },
      ],
    },
    {
      title: 'Notifications',
      icon: Bell,
      color: 'text-amber-400',
      bg: 'bg-amber-500/5',
      border: 'border-amber-500/15',
      scopes: ['notifications'],
      features: [
        { scope: 'notifications', label: 'View notifications', description: 'Read and manage your GitHub notifications from the app' },
      ],
    },
    {
      title: 'Repository Hooks & Webhooks',
      icon: Globe,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/5',
      border: 'border-cyan-500/15',
      scopes: ['admin:repo_hooks', 'write:repo_hooks', 'read:repo_hooks'],
      features: [
        { scope: 'admin:repo_hooks', label: 'Manage webhooks', description: 'Create, edit, and delete repository webhooks' },
        { scope: 'read:repo_hooks', label: 'View webhooks', description: 'List and read repository webhook configurations' },
      ],
    },
    {
      title: 'Security & Administration',
      icon: Shield,
      color: 'text-red-400',
      bg: 'bg-red-500/5',
      border: 'border-red-500/15',
      scopes: ['admin', 'delete_repo', 'audit_log', 'security_events'],
      features: [
        { scope: 'admin', label: 'Full control', description: 'Complete access to all resources and settings' },
        { scope: 'delete_repo', label: 'Delete repos', description: 'Delete repositories from your account' },
        { scope: 'audit_log', label: 'Audit log', description: 'View organization audit log entries' },
      ],
    },
    {
      title: 'Gists & Packages',
      icon: Database,
      color: 'text-pink-400',
      bg: 'bg-pink-500/5',
      border: 'border-pink-500/15',
      scopes: ['gist', 'read:packages', 'write:packages', 'delete:packages'],
      features: [
        { scope: 'gist', label: 'Manage gists', description: 'Create, edit, and delete code snippets as gists' },
        { scope: 'read:packages', label: 'View packages', description: 'Browse packages published on GitHub Packages' },
      ],
    },
    {
      title: 'Codespaces & Keys',
      icon: Server,
      color: 'text-orange-400',
      bg: 'bg-orange-500/5',
      border: 'border-orange-500/15',
      scopes: ['codespace', 'admin:gpg_key', 'admin:ssh_signing_key', 'admin:public_key'],
      features: [
        { scope: 'codespace', label: 'Manage codespaces', description: 'Create and manage cloud development environments' },
        { scope: 'admin:gpg_key', label: 'GPG keys', description: 'Manage GPG signing keys for commit verification' },
      ],
    },
  ];

  const userScopes = new Set(tokenScope?.scopes || []);

  // Calculate what features the user can access
  const getAccessSummary = () => {
    const granted: string[] = [];
    const missing: string[] = [];

    if (userScopes.has('repo') || userScopes.has('public_repo')) {
      granted.push('Browse repository files, commits, and branches');
    } else {
      missing.push('Browse code in repositories (add repo or public_repo scope)');
    }

    if (userScopes.has('user') || userScopes.has('read:user')) {
      granted.push('View your GitHub profile information');
    } else {
      missing.push('View your profile info (add user scope)');
    }

    if (userScopes.has('read:org')) {
      granted.push('View your organization memberships');
    } else {
      missing.push('View organization data (add read:org scope)');
    }

    if (userScopes.has('notifications')) {
      granted.push('Receive and manage GitHub notifications');
    } else {
      missing.push('Get notification alerts (add notifications scope)');
    }

    return { granted, missing };
  };

  const accessSummary = getAccessSummary();

  const getFileIcon = (entry: GitHubFileEntry) => {
    if (entry.type === 'dir') return <Folder className="w-4 h-4 text-amber-400" />;
    const ext = entry.name.split('.').pop()?.toLowerCase();
    const iconColor = ext === 'ts' || ext === 'tsx' ? 'text-blue-400' :
      ext === 'js' || ext === 'jsx' ? 'text-yellow-400' :
      ext === 'json' ? 'text-emerald-400' :
      ext === 'md' ? 'text-indigo-400' :
      ext === 'css' || ext === 'scss' ? 'text-pink-400' :
      ext === 'html' ? 'text-orange-400' :
      ext === 'py' ? 'text-blue-300' :
      ext === 'rs' ? 'text-orange-300' :
      ext === 'go' ? 'text-cyan-400' :
      'text-zinc-400';
    return <FileCode className={`w-4 h-4 ${iconColor}`} />;
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center glow-indigo">
            <Github className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-zinc-100">GitHub Integration</h1>
            <p className="text-sm text-zinc-500">
              Browse repositories, commits, branches, and files from your GitHub account
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { loadTokenScopes(); loadRepos(); }}
            className="btn-secondary text-xs h-9 px-3 flex items-center gap-1.5"
            disabled={loading}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="glass-panel p-4 mb-6 border-red-500/30 bg-red-500/5">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Breadcrumb */}
      {viewMode === 'repo-detail' && selectedRepo && (
        <div className="flex items-center gap-1.5 text-sm text-zinc-400 mb-4">
          <button onClick={goBackToRepos} className="hover:text-zinc-200 transition">Repositories</button>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
          <span className="text-zinc-200 font-medium">{selectedRepo.name}</span>
          {dirStack.length > 0 && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
              {dirStack.map((dir, i) => (
                <React.Fragment key={dir}>
                  <button
                    onClick={() => {
                      const newStack = dirStack.slice(0, i + 1);
                      setDirStack(newStack);
                      loadFilesForPath(newStack.join('/'));
                    }}
                    className="hover:text-zinc-200 transition"
                  >
                    {dir}
                  </button>
                  {i < dirStack.length - 1 && <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />}
                </React.Fragment>
              ))}
            </>
          )}
        </div>
      )}

      {/* Main Content */}
      {viewMode === 'scopes' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Token Status Card */}
          <div className="lg:col-span-1 space-y-6">
            <div className="glass-panel p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-4 flex items-center gap-2">
                <KeyRound className="w-3.5 h-3.5" />
                Token Status
              </h2>
              {tokenScope ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    {tokenScope.isValid ? (
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <ShieldAlert className="w-5 h-5 text-red-400" />
                    )}
                    <span className={`text-sm font-bold ${tokenScope.isValid ? 'text-emerald-400' : 'text-red-400'}`}>
                      {tokenScope.isValid ? 'Valid Token' : 'Invalid / Expired Token'}
                    </span>
                  </div>
                  {tokenScope.token && (
                    <div className="flex items-center gap-2 text-xs text-zinc-500 bg-zinc-900/50 rounded-lg p-2">
                      <code className="flex-1 truncate">{tokenScope.token}</code>
                      <button onClick={copyToken} className="p-1 hover:text-zinc-200 transition">
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}
                  <div className="text-xs text-zinc-500">
                    <span className="text-zinc-400 font-medium">Rate Limit:</span>{' '}
                    {tokenScope.rateLimit.remaining} / {tokenScope.rateLimit.limit} remaining
                  </div>
                  {tokenScope.user && (
                    <div className="flex items-center gap-3 pt-2 border-t border-zinc-800">
                      <img
                        src={tokenScope.user.avatarUrl}
                        alt={tokenScope.user.login}
                        className="w-8 h-8 rounded-full"
                      />
                      <div>
                        <p className="text-sm font-medium text-zinc-200">{tokenScope.user.name || tokenScope.user.login}</p>
                        <p className="text-xs text-zinc-500">@{tokenScope.user.login}</p>
                      </div>
                    </div>
                  )}
                  <button
                    onClick={() => setViewMode('repos')}
                    className="btn-primary text-xs w-full mt-2"
                  >
                    Browse Repositories
                  </button>
                </div>
              ) : (
                <div className="text-sm text-zinc-500">Loading token scopes...</div>
              )}
            </div>

            {/* Quick Stats */}
            {tokenScope?.user && (
              <div className="glass-panel p-5 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Account Stats</h2>
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center p-2 bg-zinc-900/30 rounded-lg">
                    <p className="text-lg font-bold text-zinc-200">{tokenScope.user.publicRepos}</p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Public Repos</p>
                  </div>
                  <div className="text-center p-2 bg-zinc-900/30 rounded-lg">
                    <p className="text-lg font-bold text-zinc-200">{tokenScope.user.followers}</p>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase">Followers</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Scopes Help Card */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-panel p-5">
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="w-4 h-4 text-indigo-400" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {tokenScope?.scopes?.length ? 'Token Permissions' : 'Setting Up Your Token'}
                </h2>
              </div>

              {!tokenScope?.isValid && (
                <div className="space-y-4">
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    To use GitHub integration, you need a personal access token. Generate one in your GitHub settings and add it in <strong className="text-zinc-200">Settings</strong>.
                  </p>
                  <a
                    href="https://github.com/settings/tokens"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary text-xs inline-flex items-center gap-2"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Generate Token on GitHub
                  </a>
                  <div className="glass-panel p-4 space-y-2 text-xs text-zinc-400">
                    <p className="font-medium text-zinc-300">Required scopes for full functionality:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li><code className="text-emerald-400">repo</code> — Access private repositories</li>
                      <li><code className="text-blue-400">read:org</code> — Read organization membership</li>
                      <li><code className="text-amber-400">user</code> — Read profile information</li>
                    </ul>
                  </div>
                </div>
              )}

              {scopesHelp.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-zinc-500 mb-3">
                    Your token has the following {scopesHelp.length} permission{scopesHelp.length !== 1 ? 's' : ''}:
                  </p>
                  {scopesHelp.map(({ scope, description }) => (
                    <div key={scope} className="glass-card p-3 hover:bg-zinc-900/50">
                      <div className="flex items-start gap-3">
                        <Shield className="w-4 h-4 text-indigo-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <code className="text-sm font-bold text-zinc-200">{scope}</code>
                          <p className="text-xs text-zinc-500 mt-0.5">{description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Permission to Access Matrix */}
            <div className="glass-panel p-5">
              <div className="flex items-center gap-2 mb-4">
                <List className="w-4 h-4 text-indigo-400" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Permission to Access
                </h2>
              </div>
              <p className="text-xs text-zinc-500 mb-4">
                Each GitHub scope unlocks specific features in the app. Below shows what you can access with your current permissions.
              </p>

              {/* Access Summary */}
              {tokenScope?.isValid && (
                <div className="mb-5 space-y-2">
                  <div className="glass-card p-3 border-emerald-500/20 bg-emerald-500/5">
                    <h4 className="text-xs font-bold text-emerald-400 mb-1.5 flex items-center gap-1.5">
                      <Unlock className="w-3 h-3" />
                      You can:
                    </h4>
                    <ul className="space-y-1">
                      {accessSummary.granted.map((item, i) => (
                        <li key={i} className="text-xs text-emerald-300 flex items-start gap-2">
                          <Check className="w-3 h-3 mt-0.5 flex-shrink-0" />
                          {item}
                        </li>
                      ))}
                      {accessSummary.granted.length === 0 && (
                        <li className="text-xs text-zinc-500 italic">No features currently available</li>
                      )}
                    </ul>
                  </div>
                  {accessSummary.missing.length > 0 && (
                    <div className="glass-card p-3 border-amber-500/20 bg-amber-500/5">
                      <h4 className="text-xs font-bold text-amber-400 mb-1.5 flex items-center gap-1.5">
                        <Lock className="w-3 h-3" />
                        To unlock more:
                      </h4>
                      <ul className="space-y-1">
                        {accessSummary.missing.map((item, i) => (
                          <li key={i} className="text-xs text-amber-300 flex items-start gap-2">
                            <ExternalLink className="w-3 h-3 mt-0.5 flex-shrink-0" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Permission Groups */}
              <div className="space-y-3">
                {permissionGroups.map((group) => {
                  const hasAny = group.scopes.some((s) => userScopes.has(s));
                  const grantedScopes = group.scopes.filter((s) => userScopes.has(s));
                  return (
                    <div
                      key={group.title}
                      className={`glass-card p-3 transition ${
                        hasAny
                          ? 'border-l-4'
                          : 'opacity-50 border-zinc-800'
                      }`}
                      style={hasAny ? { borderLeftColor: 'var(--indigo-400)' } : {}}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-lg ${group.bg} ${group.border} border flex items-center justify-center flex-shrink-0`}>
                          <group.icon className={`w-4 h-4 ${group.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="text-sm font-bold text-zinc-200">{group.title}</h4>
                            {hasAny && (
                              <span className="text-[10px] font-medium text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full border border-emerald-500/20">
                                {grantedScopes.length} active
                              </span>
                            )}
                            {!hasAny && (
                              <span className="text-[10px] font-medium text-zinc-500">locked</span>
                            )}
                          </div>
                          <div className="space-y-1.5">
                            {group.features.map((feature) => {
                              const isGranted = userScopes.has(feature.scope);
                              return (
                                <div key={feature.scope} className="flex items-start gap-2">
                                  {isGranted ? (
                                    <Unlock className="w-3 h-3 text-emerald-400 mt-0.5 flex-shrink-0" />
                                  ) : (
                                    <Lock className="w-3 h-3 text-zinc-600 mt-0.5 flex-shrink-0" />
                                  )}
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <span className={`text-xs font-medium ${isGranted ? 'text-zinc-200' : 'text-zinc-600'}`}>
                                        {feature.label}
                                      </span>
                                      <code className="text-[9px] font-mono text-zinc-600">{feature.scope}</code>
                                    </div>
                                    <p className={`text-[10px] ${isGranted ? 'text-zinc-500' : 'text-zinc-700'}`}>
                                      {feature.description}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          {hasAny ? (
                            <ShieldCheck className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <ShieldAlert className="w-4 h-4 text-zinc-600" />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'repos' && (
        <div className="space-y-4">
          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search repositories..."
              value={repoSearch}
              onChange={(e) => setRepoSearch(e.target.value)}
              className="input-field pl-9 text-sm"
            />
          </div>

          {/* Repo Grid */}
          {loading ? (
            <div className="text-center py-12 text-zinc-500">Loading repositories...</div>
          ) : filteredRepos.length === 0 ? (
            <div className="text-center py-12 text-zinc-500">
              {repoSearch ? 'No repositories match your search.' : 'No repositories found.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredRepos.map((repo) => (
                <button
                  key={repo.id}
                  onClick={() => selectRepo(repo)}
                  className="glass-card p-4 text-left hover:border-indigo-500/50 transition-all text-sm"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-bold text-zinc-200 truncate">{repo.name}</h3>
                    {repo.private && (
                      <span className="text-[10px] font-medium text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-full border border-amber-500/20 flex-shrink-0">
                        Private
                      </span>
                    )}
                  </div>
                  {repo.description && (
                    <p className="text-xs text-zinc-500 line-clamp-2 mb-3">{repo.description}</p>
                  )}
                  <div className="flex items-center gap-3 text-xs text-zinc-500">
                    {repo.language && (
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-blue-400" />
                        {repo.language}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Star className="w-3 h-3" />
                      {repo.stargazersCount}
                    </span>
                    <span className="flex items-center gap-1">
                      <GitFork className="w-3 h-3" />
                      {repo.forksCount}
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-600 mt-2">
                    Updated {getTimeAgo(repo.pushedAt)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {viewMode === 'repo-detail' && selectedRepo && (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          {/* Sidebar: Repo Info + Branches */}
          <div className="xl:col-span-1 space-y-4">
            {/* Repo Info */}
            <div className="glass-panel p-4 space-y-3">
              <h3 className="font-bold text-zinc-200 text-sm truncate">{selectedRepo.fullName}</h3>
              {selectedRepo.description && (
                <p className="text-xs text-zinc-500">{selectedRepo.description}</p>
              )}
              <div className="flex flex-wrap gap-2 text-xs text-zinc-500">
                {selectedRepo.language && (
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-400" />
                    {selectedRepo.language}
                  </span>
                )}
                <span className="flex items-center gap-1"><Star className="w-3 h-3" />{selectedRepo.stargazersCount}</span>
                <span className="flex items-center gap-1"><GitFork className="w-3 h-3" />{selectedRepo.forksCount}</span>
                <span className="flex items-center gap-1"><AlertCircle className="w-3 h-3" />{selectedRepo.openIssuesCount}</span>
              </div>
              <a
                href={selectedRepo.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-xs w-full flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3 h-3" />
                Open on GitHub
              </a>
            </div>

            {/* Branch Selector */}
            <div className="glass-panel p-4">
              <h4 className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-3 flex items-center gap-1.5">
                <GitBranch className="w-3 h-3" />
                Branches ({branches.length})
              </h4>
              <div className="space-y-1 max-h-60 overflow-y-auto">
                {branches.map((branch) => (
                  <button
                    key={branch.name}
                    onClick={() => switchBranch(branch.name)}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition ${
                      selectedBranch === branch.name
                        ? 'bg-indigo-500/10 text-indigo-400 font-bold border border-indigo-500/20'
                        : 'text-zinc-400 hover:bg-zinc-900/50 hover:text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <GitBranch className="w-3 h-3 flex-shrink-0" />
                      <span className="truncate">{branch.name}</span>
                      {branch.protected && (
                        <Shield className="w-2.5 h-2.5 text-emerald-400 flex-shrink-0" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content: Tabs */}
          <div className="xl:col-span-3">
            <div className="glass-panel overflow-hidden">
              {/* Tab Bar */}
              <div className="flex border-b border-zinc-800">
                {(['files', 'commits', 'branches'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-4 py-2.5 text-xs font-medium border-b-2 transition ${
                      activeTab === tab
                        ? 'border-indigo-400 text-zinc-200'
                        : 'border-transparent text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {tab === 'files' && <><FolderOpen className="w-3.5 h-3.5 inline mr-1.5" />Files</>}
                    {tab === 'commits' && <><GitCommit className="w-3.5 h-3.5 inline mr-1.5" />Commits ({commits.length})</>}
                    {tab === 'branches' && <><GitBranch className="w-3.5 h-3.5 inline mr-1.5" />Branches ({branches.length})</>}
                  </button>
                ))}
              </div>

              {/* Content */}
              <div className="p-4">
                {loading ? (
                  <div className="text-center py-12 text-zinc-500 text-sm">Loading...</div>
                ) : activeTab === 'files' ? (
                  <div className="space-y-1">
                    {dirStack.length > 0 && (
                      <button
                        onClick={goBackDir}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-400 hover:bg-zinc-900/50 hover:text-zinc-200 transition flex items-center gap-2"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                        ..
                      </button>
                    )}
                    {files.map((entry) => (
                      entry.type === 'dir' ? (
                        <button
                          key={entry.path}
                          onClick={() => openDir(entry.path)}
                          className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-300 hover:bg-zinc-900/50 transition flex items-center gap-2"
                        >
                          {getFileIcon(entry)}
                          <span className="font-medium">{entry.name}</span>
                        </button>
                      ) : (
                        <a
                          key={entry.path}
                          href={entry.htmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-400 hover:bg-zinc-900/50 hover:text-zinc-200 transition flex items-center gap-2"
                        >
                          {getFileIcon(entry)}
                          <span>{entry.name}</span>
                          {entry.size > 0 && (
                            <span className="ml-auto text-[10px] text-zinc-600">
                              {entry.size > 1024 ? `${(entry.size / 1024).toFixed(1)} KB` : `${entry.size} B`}
                            </span>
                          )}
                        </a>
                      )
                    ))}
                    {files.length === 0 && (
                      <div className="text-center py-8 text-zinc-500 text-sm">This directory is empty.</div>
                    )}
                  </div>
                ) : activeTab === 'commits' ? (
                  <div className="space-y-2">
                    {commits.map((commit) => (
                      <div key={commit.sha} className="glass-card p-3 hover:bg-zinc-900/50 transition">
                        <div className="flex items-start gap-3">
                          {commit.authorAvatar ? (
                            <img src={commit.authorAvatar} alt="" className="w-6 h-6 rounded-full mt-0.5 flex-shrink-0" />
                          ) : (
                            <User className="w-5 h-5 text-zinc-500 mt-0.5 flex-shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-zinc-200 font-medium truncate">{commit.message.split('\n')[0]}</p>
                            <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-500">
                              <span className="font-medium text-zinc-400">{commit.author?.name || 'Unknown'}</span>
                              <span>{getTimeAgo(commit.committer?.date || commit.author?.date || '')}</span>
                              <code className="text-[10px] text-zinc-600 font-mono">{commit.sha.slice(0, 7)}</code>
                            </div>
                          </div>
                          <a
                            href={commit.htmlUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-shrink-0 p-1.5 text-zinc-500 hover:text-zinc-300 transition"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    ))}
                    {commits.length === 0 && (
                      <div className="text-center py-8 text-zinc-500 text-sm">No commits found.</div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    {branches.map((branch) => (
                      <button
                        key={branch.name}
                        onClick={() => { switchBranch(branch.name); setActiveTab('files'); }}
                        className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition flex items-center gap-3 ${
                          selectedBranch === branch.name
                            ? 'bg-indigo-500/10 border border-indigo-500/20'
                            : 'hover:bg-zinc-900/50'
                        }`}
                      >
                        <GitBranch className={`w-4 h-4 ${selectedBranch === branch.name ? 'text-indigo-400' : 'text-zinc-500'}`} />
                        <div className="flex-1">
                          <span className={`font-medium ${selectedBranch === branch.name ? 'text-indigo-400' : 'text-zinc-200'}`}>
                            {branch.name}
                          </span>
                          <code className="ml-2 text-[10px] text-zinc-600 font-mono">{branch.commit.sha.slice(0, 7)}</code>
                        </div>
                        {branch.protected && (
                          <Shield className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
