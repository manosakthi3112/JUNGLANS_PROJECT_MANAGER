export interface Report {
  id: string;
  projectId: string;
  content: string;
  type: 'summary' | 'techstack' | 'architecture' | 'health' | 'full' | 'ai-generated';
  createdAt: string;
}

export type ExportType = 'summary' | 'techstack' | 'architecture' | 'health' | 'full' | 'ai-generated';

export const EXPORT_TYPES: { value: ExportType; label: string; description: string }[] = [
  { value: 'summary', label: 'Project Summary', description: 'Metadata, GitHub info, hosting status' },
  { value: 'techstack', label: 'Tech Stack Report', description: 'Detected technologies with versions' },
  { value: 'architecture', label: 'Architecture Doc', description: 'Full architecture with diagrams' },
  { value: 'health', label: 'Health Report', description: 'Web health metrics snapshot' },
  { value: 'full', label: 'Full Bundle', description: 'All of the above combined' },
  { value: 'ai-generated', label: 'AI Report (Qwen)', description: 'Generated using Qwen 2.5:3b' },
];
