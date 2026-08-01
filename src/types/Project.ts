export type ProjectType = 'webapp' | 'desktop' | 'mobile' | 'api' | 'library';
export type ProjectStatus = 'active' | 'completed' | 'on-hold';

export const PRIMARY_CATEGORIES = [
  'Web Application',
  'Desktop Application',
  'Mobile Application',
  'AI & Data Project',
  'Backend & Cloud Service',
  'Embedded & Specialized Systems'
] as const;

export type PrimaryCategory = typeof PRIMARY_CATEGORIES[number];

export const PREDEFINED_TAGS = {
  'Technology': ['Python', 'Java', 'JavaScript', 'TypeScript', 'Dart', 'C++', 'C#', 'Go', 'Rust'],
  'Framework': ['React', 'Angular', 'Vue', 'Next.js', 'Flutter', 'FastAPI', 'Django', 'Flask', 'Spring Boot', '.NET'],
  'Database': ['MySQL', 'PostgreSQL', 'MongoDB', 'SQLite', 'Firebase', 'Redis'],
  'AI / ML': ['Machine Learning', 'Deep Learning', 'Computer Vision', 'NLP', 'Generative AI', 'RAG', 'AI Agent'],
  'Infrastructure': ['Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'CI/CD'],
  'Project Context': ['Final Year Project', 'Research', 'Open Source', 'Internal Tool', 'Prototype', 'Production', 'SaaS', 'Full Stack']
} as const;

export interface Project {
  id: string;
  name: string;
  folderPath: string;
  type: ProjectType;
  primaryCategory: string;
  tags: string[];
  githubUrl: string | null;
  isOnGitHub: boolean;
  githubData: unknown | null;
  isHosted: boolean;
  hostedUrl: string | null;
  status: ProjectStatus;
  techStack: string[];
  lastHealth: unknown | null;
  startDate: string | null;
  expectedEndDate: string | null;
  actualEndDate: string | null;
  currentPhase: string | null;
  healthIndicator: 'on-track' | 'at-risk' | 'critical' | null;
  documents: ProjectDocument[];
  estimatedHours: number | null;
  priority: 'low' | 'medium' | 'high' | 'critical' | null;
  progressPercentage: number | null;
  completionForecast: string | null;
  customPhases: string[] | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDocument {
  id: string;
  projectId: string;
  filePath: string;
  fileName: string;
  docType: string | null;
  isAiGenerated: boolean;
  createdAt: string;
}

export interface ProjectCreatePayload {
  name: string;
  folderPath: string;
  type: ProjectType;
  primaryCategory: string;
  tags?: string[];
  githubUrl?: string;
  isHosted?: boolean;
  hostedUrl?: string;
  status?: ProjectStatus;
  documents?: string[];
  estimatedHours?: number;
  priority?: 'low' | 'medium' | 'high' | 'critical';
}

export const PROJECT_TYPES: { value: ProjectType; label: string; icon: string }[] = [
  { value: 'webapp', label: 'Web App', icon: '🌐' },
  { value: 'desktop', label: 'Desktop', icon: '🖥️' },
  { value: 'mobile', label: 'Mobile', icon: '📱' },
  { value: 'api', label: 'API', icon: '⚡' },
  { value: 'library', label: 'Library', icon: '📦' },
];

export const PROJECT_STATUSES: { value: ProjectStatus; label: string; color: string }[] = [
  { value: 'active', label: 'Active', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  { value: 'completed', label: 'Completed', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  { value: 'on-hold', label: 'On Hold', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
];
