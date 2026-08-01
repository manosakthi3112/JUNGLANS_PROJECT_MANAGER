export interface ProjectTreeNode {
  name: string;
  path: string;
  relativePath: string;
  type: 'file' | 'directory';
  size: number;
  children?: ProjectTreeNode[];
}

export interface FileStatsInfo {
  name: string;
  path: string;
  relativePath: string;
  extension: string;
  size: number;
  createdDate: string;
  modifiedDate: string;
  lineCount?: number;
}

export interface FolderStatsInfo {
  name: string;
  path: string;
  relativePath: string;
  size: number;
  fileCount: number;
  subfolderCount: number;
  largestFileName: string | null;
  largestFileSize: number;
  lastModifiedDate: string;
}

export interface ProjectStorageStats {
  totalSize: number;
  totalFiles: number;
  totalFolders: number;
  largestFiles: FileStatsInfo[];
  largestFolders: FolderStatsInfo[];
  heatmapData: { name: string; size: number }[]; // grouped by categories
  languageBreakdown: { language: string; count: number; size: number; loc: number }[];
}

export interface AdvancedFileDetails {
  name: string;
  path: string;
  relativePath: string;
  extension: string;
  size: number;
  createdDate: string;
  modifiedDate: string;
  accessedDate: string;
  owner: string;
  permissions: string;
  sha256: string;
  lineCount: number;
  functionCount: number;
  classCount: number;
  importCount: number;
  language: string;
  gitLastModifiedBy: string | null;
  gitLastCommitDate: string | null;
}

export interface AuditResults {
  duplicates: { hash: string; size: number; files: string[] }[];
  deadFiles: string[];
}
