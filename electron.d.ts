import type { Project, ProjectCreatePayload } from './src/types/Project';
import type { GitHubMetadata, GitHubUser, GitHubTokenScope, GitHubRepo, GitHubBranch, GitHubCommit, GitHubFileEntry } from './src/types/GitHub';
import type { ProjectAnalytics, CommitActivity } from './src/types/Analytics';
import type { ActivityLog } from './src/types/Activity';
import type { ProjectStorageStats } from './src/types/Explorer';

export interface GlobalSearchResult {
  id: string;
  type: 'project' | 'activity' | 'milestone' | 'document' | 'notification';
  title: string;
  subtitle: string;
  route: string;
  matchField: string;
}

export interface DbInfo {
  path: string;
  exists: boolean;
  size: number;
  lastModified: string | null;
}
import type { HealthResult, AnalysisResult } from './src/types/Health';
import type { ActivityLog, ActivityLogPayload } from './src/types/Activity';
import type { TeamMember, TeamMemberPayload } from './src/types/Team';
import type { DashboardSummary } from './src/types/Analytics';
import type { Notification, NotificationSimulatePayload } from './src/types/Notification';
import type { Milestone, TimelineAnalytics } from './src/types/Milestone';
import type {
  ProjectTreeNode,
  ProjectStorageStats,
  AdvancedFileDetails,
  AuditResults
} from './src/types/Explorer';

export interface ElectronAPI {
  explorer: {
    scanProject: (dirPath: string, includeHidden?: boolean) => Promise<{
      tree: ProjectTreeNode;
      stats: ProjectStorageStats;
      files: any[];
      folders: any[];
    }>;
    getFileDetails: (filePath: string) => Promise<AdvancedFileDetails>;
    explainFile: (filePath: string, provider: 'gemini' | 'openrouter', apiKey: string, model?: string) => Promise<string>;
    auditProject: (dirPath: string) => Promise<AuditResults>;
    getDependencies: (filePath: string) => Promise<string>;
  };
  search: {
    global: (query: string) => Promise<GlobalSearchResult[]>;
  };

  database: {
    getInfo: () => Promise<DbInfo>;
    backup: () => Promise<{ success: boolean; path?: string; size?: number }>;
    restore: () => Promise<{ success: boolean; path?: string; size?: number; note?: string }>;
  };

  timeline: {
    listMilestones: (projectId: string) => Promise<Milestone[]>;
    createMilestone: (payload: {
      projectId: string;
      name: string;
      description?: string | null;
      startDate: string;
      targetDate: string;
      completionDate?: string | null;
      status?: 'pending' | 'completed' | 'delayed';
      progress?: number;
      phase: string;
      responsibleMemberId?: string | null;
      dependencies?: string[];
    }) => Promise<Milestone>;
    updateMilestone: (id: string, payload: Partial<{
      name: string;
      description: string | null;
      startDate: string;
      targetDate: string;
      completionDate: string | null;
      status: 'pending' | 'completed' | 'delayed';
      progress: number;
      phase: string;
      responsibleMemberId: string | null;
      dependencies: string[];
    }>) => Promise<Milestone>;
    deleteMilestone: (id: string) => Promise<void>;
    updateProjectPlanning: (projectId: string, payload: {
      startDate?: string | null;
      expectedEndDate?: string | null;
      actualEndDate?: string | null;
      currentPhase?: string;
      healthIndicator?: 'on-track' | 'at-risk' | 'critical';
    }) => Promise<void>;
    getAnalytics: (projectId: string) => Promise<TimelineAnalytics>;
  };
  git: {
    isRepo: (folderPath: string) => Promise<boolean>;
    commitCount: (folderPath: string) => Promise<number>;
    recentCommits: (folderPath: string, projectName: string, limit?: number) => Promise<CommitActivity[]>;
    contributorsCount: (folderPath: string) => Promise<number>;
  };

  project: {
    create: (payload: ProjectCreatePayload) => Promise<Project>;
    list: (includeArchived?: boolean) => Promise<Project[]>;
    get: (id: string) => Promise<Project | null>;
    update: (id: string, data: Partial<Project>) => Promise<Project>;
    delete: (id: string) => Promise<void>;
    archive: (id: string) => Promise<Project>;
    restore: (id: string) => Promise<Project>;
    hardDelete: (id: string) => Promise<void>;
    addDocument: (projectId: string, filePath: string) => Promise<void>;
    removeDocument: (documentId: string) => Promise<void>;
    readDocument: (filePath: string) => Promise<string>;
  };
  github: {
    validateRepo: (url: string) => Promise<boolean>;
    getMetadata: (url: string) => Promise<GitHubMetadata>;
    detectPages: (url: string) => Promise<{ hasPages: boolean; pagesUrl?: string }>;
    setToken: (token: string) => Promise<boolean>;
    checkTokenScopes: () => Promise<GitHubTokenScope>;
    getUser: () => Promise<GitHubUser>;
    getUserRepos: (page?: number, perPage?: number) => Promise<GitHubRepo[]>;
    getBranches: (owner: string, repo: string) => Promise<GitHubBranch[]>;
    getCommits: (owner: string, repo: string, branch?: string, page?: number) => Promise<GitHubCommit[]>;
    getFileTree: (owner: string, repo: string, branch?: string) => Promise<GitHubFileEntry[]>;
    getDirContents: (owner: string, repo: string, path: string, branch?: string) => Promise<GitHubFileEntry[]>;
    getFileContent: (owner: string, repo: string, path: string, branch?: string) => Promise<string>;
  };
  health: {
    check: (url: string, projectId?: string) => Promise<HealthResult>;
    ssl: (url: string) => Promise<{ valid: boolean; expiry: string | null }>;
    analyze: (url: string) => Promise<AnalysisResult>;
    getLogs: (projectId: string, limit?: number) => Promise<HealthResult[]>;
  };
  ai: {
    generateGeminiReport: (projectId: string, folderPath: string, model: string, apiKey: string) => Promise<string>;
    generateOpenRouterReport: (projectId: string, folderPath: string, model: string, apiKey: string) => Promise<string>;
    generateOllamaReport: (projectId: string, folderPath: string, model: string) => Promise<string>;
    checkOllama: () => Promise<boolean>;
    listOllamaModels: () => Promise<string[]>;
    cancelStream: () => Promise<void>;
    onChunk: (callback: (chunk: string) => void) => void;
    removeChunkListener: () => void;
  };
  export: {
    summary: (projectId: string) => Promise<string>;
    techstack: (projectId: string) => Promise<string>;
    architecture: (projectId: string) => Promise<string>;
    health: (projectId: string) => Promise<string>;
    full: (projectId: string) => Promise<string>;
    'ai-generated': (projectId: string) => Promise<string>;
    save: (content: string, defaultName: string) => Promise<boolean>;
  };
  dialog: {
    selectFolder: () => Promise<string | null>;
    selectFiles: (filters?: { name: string; extensions: string[] }[]) => Promise<string[] | null>;
  };
  activity: {
    list: (startDate?: string, endDate?: string) => Promise<ActivityLog[]>;
    getByProject: (projectId: string, limit?: number) => Promise<ActivityLog[]>;
    getTotalHoursByProject: (projectId: string) => Promise<number>;
    create: (payload: ActivityLogPayload) => Promise<ActivityLog>;
    update: (id: string, payload: Partial<ActivityLogPayload>) => Promise<ActivityLog>;
    delete: (id: string) => Promise<boolean>;
    exportWeekly: (startDate: string, endDate: string) => Promise<boolean>;
  };
  team: {
    list: () => Promise<TeamMember[]>;
    create: (payload: TeamMemberPayload) => Promise<TeamMember>;
    update: (id: string, payload: Partial<TeamMemberPayload>) => Promise<TeamMember>;
    delete: (id: string) => Promise<boolean>;
  };
  analytics: {
    getSummary: (startDate?: string, endDate?: string) => Promise<DashboardSummary>;
    getProjectAnalytics: (projectId: string) => Promise<ProjectAnalytics | null>;
    export: (startDate?: string, endDate?: string) => Promise<boolean>;
  };
  notification: {
    list: (filters?: { category?: string; isRead?: number; priority?: string }) => Promise<Notification[]>;
    markRead: (id: string, isRead?: boolean) => Promise<Notification>;
    markAllRead: () => Promise<boolean>;
    delete: (id: string) => Promise<boolean>;
    clearAll: () => Promise<boolean>;
    simulate: (payload: NotificationSimulatePayload) => Promise<Notification>;
    onNotificationReceived: (callback: (notif: Notification) => void) => void;
    removeNotificationListener: () => void;
  };

  template: {
    list: () => Promise<ProjectTemplate[]>;
    get: (id: string) => Promise<ProjectTemplate | null>;
    create: (payload: {
      name: string;
      description?: string | null;
      type: string;
      primaryCategory: string;
      tags?: string[];
      techStack?: string[];
      milestones?: { name: string; phase: string; description?: string | null }[];
    }) => Promise<ProjectTemplate>;
    delete: (id: string) => Promise<void>;
  };

  note: {
    get: (projectId: string) => Promise<ProjectNote | null>;
    upsert: (projectId: string, content: string) => Promise<ProjectNote>;
    delete: (projectId: string) => Promise<void>;
  };
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string | null;
  type: string;
  primaryCategory: string;
  tags: string[];
  techStack: string[];
  milestones: { name: string; phase: string; description: string | null }[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectNote {
  id: string;
  projectId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

declare global {
  interface Window {
    api: ElectronAPI;
  }
}
