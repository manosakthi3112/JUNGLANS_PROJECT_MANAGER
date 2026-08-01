export type ActivityStatus = 'working' | 'holiday' | 'leave';

export interface ActivityLog {
  id: string;
  date: string;
  inTime: string | null;
  outTime: string | null;
  description: string;
  status: ActivityStatus;
  projectId: string | null;
  projectName?: string | null; // Joined project name
  memberId: string | null;
  memberName?: string | null; // Joined member name
  totalHours?: number; // Calculated on-the-fly
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLogPayload {
  date: string;
  inTime: string | null;
  outTime: string | null;
  description: string;
  status: ActivityStatus;
  projectId: string | null;
  memberId?: string | null;
}

export interface WeeklySummary {
  totalHours: number;
  workingDays: number;
  holidayDays: number;
  leaveDays: number;
}
