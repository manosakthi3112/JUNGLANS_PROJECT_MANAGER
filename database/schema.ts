export interface ProjectRow {
  id: string;
  name: string;
  folder_path: string;
  type: 'webapp' | 'desktop' | 'mobile' | 'api' | 'library';
  github_url: string | null;
  is_on_github: number; // 0 or 1
  github_data: string | null; // JSON string
  is_hosted: number; // 0 or 1
  hosted_url: string | null;
  status: 'active' | 'completed' | 'on-hold';
  tech_stack: string | null; // JSON array string
  last_health: string | null; // JSON string
  start_date: string | null;
  expected_end_date: string | null;
  actual_end_date: string | null;
  current_phase: string | null; // e.g. 'initiation' | 'planning' | 'execution' | 'monitoring' | 'closing'
  health_indicator: string | null; // e.g. 'on-track' | 'at-risk' | 'critical'
  primary_category: string | null;
  tags: string | null;
  estimated_hours: number | null;
  priority: 'low' | 'medium' | 'high' | 'critical' | null;
  progress_percentage: number | null;
  completion_forecast: string | null;
  custom_phases: string | null;
  archived: number; // 0 or 1
  created_at: string;
  updated_at: string;
}

export interface DocumentRow {
  id: string;
  project_id: string;
  file_path: string;
  file_name: string;
  doc_type: string | null;
  is_ai_generated: number; // 0 or 1
  created_at: string;
}

export interface HealthLogRow {
  id: string;
  project_id: string;
  url: string;
  status_code: number | null;
  response_time: number | null;
  ssl_valid: number | null; // 0 or 1
  ssl_expiry: string | null;
  is_up: number; // 0 or 1
  checked_at: string;
}

export interface ActivityLogRow {
  id: string;
  date: string;
  in_time: string | null;
  out_time: string | null;
  description: string;
  status: 'working' | 'holiday' | 'leave';
  project_id: string | null;
  member_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberRow {
  id: string;
  name: string;
  role: string;
  email: string | null;
  avatar: string | null;
  is_active: number; // 0 or 1
  created_at: string;
  updated_at: string;
}

export interface MilestoneRow {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  start_date: string;
  target_date: string;
  completion_date: string | null;
  status: 'pending' | 'completed' | 'delayed';
  progress: number;
  phase: string;
  responsible_member_id: string | null;
  notes: string | null;
  workflow_status: string;
  priority: 'low' | 'medium' | 'high' | 'critical' | null;
  created_at: string;
  updated_at: string;
}

export interface MilestoneDependencyRow {
  milestone_id: string;
  depends_on_id: string;
}
