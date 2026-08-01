import { TeamMember } from './Team';

export interface ProjectMetrics {
  total: number;
  active: number;
  completed: number;
  onHold: number;
  hosted: number;
  githubConnected: number;
  withoutDoc: number;
  attentionRequired: number;
}

export interface TeamMetrics {
  totalMembers: number;
  activeContributors: number;
  weeklyHours: number;
  monthlyHours: number;
  productivityScore: number;
  attendanceCount: number;
  leaveCount: number;
}

export interface CommitActivity {
  hash: string;
  author: string;
  date: string;
  message: string;
  projectName: string;
}

export interface DevMetrics {
  totalCommits: number;
  recentCommits: CommitActivity[];
  documentationCoverage: number; // percentage
  aiReportCoverage: number; // percentage
}

export interface DashboardSummary {
  projectMetrics: ProjectMetrics;
  teamMetrics: TeamMetrics;
  devMetrics: DevMetrics;
  categoryDistribution: Record<string, number>;
  tagDistribution: Record<string, number>;
}

import type { ActivityLog } from './Activity';
import type { ProjectStorageStats } from './Explorer';

export interface ProjectGitStats {
  isRepo: boolean;
  commitCount: number;
  contributorsCount: number;
  recentCommits: CommitActivity[];
  lastCommitDate: string | null;
}

export interface ProjectActivityStats {
  totalHours: number;
  logEntries: number;
  lastActivityDate: string | null;
  recentLogs: ActivityLog[];
}

export interface ProjectAnalytics {
  projectId: string;
  projectName: string;
  git: ProjectGitStats;
  activity: ProjectActivityStats;
  storage: ProjectStorageStats | null;
}
