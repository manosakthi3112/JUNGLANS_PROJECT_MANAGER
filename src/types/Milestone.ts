export interface Milestone {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  startDate: string;
  targetDate: string;
  completionDate: string | null;
  status: 'pending' | 'completed' | 'delayed';
  progress: number;
  phase: string;
  responsibleMemberId: string | null;
  responsibleMemberName: string | null;
  responsibleMemberRole: string | null;
  dependencies: string[];
  notes: string | null;
  workflowStatus: string;
  priority: 'low' | 'medium' | 'high' | 'critical' | null;
  createdAt: string;
  updatedAt: string;
}

export interface TimelineAnalytics {
  overallCompletion: number;
  phaseCompletion: number;
  delayedCount: number;
  upcomingCount: number;
  delayedMilestones: Milestone[];
  upcomingMilestones: Milestone[];
  calculatedHealth: 'on-track' | 'at-risk' | 'critical';
  durationDays: number;
}
