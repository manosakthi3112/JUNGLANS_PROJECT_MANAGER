export type NotificationCategory = 'project' | 'system' | 'github' | 'user';
export type NotificationPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Notification {
  id: string;
  category: NotificationCategory;
  type: string;
  title: string;
  message: string;
  priority: NotificationPriority;
  isRead: boolean;
  projectId: string | null;
  projectName?: string | null;
  createdAt: string;
  metadata: unknown | null;
}

export interface NotificationSimulatePayload {
  category: NotificationCategory;
  type: string;
  title: string;
  message: string;
  priority: NotificationPriority;
  projectId?: string | null;
  metadata?: Record<string, unknown> | null;
}
