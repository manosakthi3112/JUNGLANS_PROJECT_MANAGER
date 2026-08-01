import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { exec } from 'child_process';
import { promisify } from 'util';
import log from 'electron-log';
import {
  ProjectTreeNode,
  FileStatsInfo,
  FolderStatsInfo,
  ProjectStorageStats,
  AdvancedFileDetails,
  AuditResults
} from '../src/types/Explorer';

const DEFAULT_IGNORE = [
  'node_modules',
  '.git',
  'dist',
  'dist-electron',
  'build',
  '__pycache__',
  'venv',
  '.venv',
  '.next',
  '.nuxt',
  '.output',
  'target',
  'bin',
  'obj',
  '.idea',
  '.vscode',
  'coverage',
  '.cache',
  '.pm-reports'
];

export class ProjectScannerService {
  /**
   * Recursively scan a folder to build the project explorer tree, storage stats, and list of files/folders.
   */
  scanProject(dirPath: string, includeHidden = false): {
    tree: ProjectTreeNode;
    stats: ProjectStorageStats;
    files: FileStatsInfo[];
    folders: FolderStatsInfo[];
  } {
    if (!fs.existsSync(dirPath)) {
      throw new Error(`Directory does not exist: ${dirPath}`);
    }

    const filesList: FileStatsInfo[] = [];
    const foldersList: FolderStatsInfo[] = [];

    const rootNode = this.walk(dirPath, dirPath, includeHidden, filesList, foldersList);

    // Calculate aggregated stats
    const stats = this.calculateStats(dirPath, filesList, foldersList);

    return {
      tree: rootNode,
      stats,
      files: filesList,
      folders: foldersList
    };
  }

  private walk(
    rootPath: string,
    currentPath: string,
    includeHidden: boolean,
    filesList: FileStatsInfo[],
    foldersList: FolderStatsInfo[]
  ): ProjectTreeNode {
    const name = path.basename(currentPath) || currentPath;
    const relativePath = path.relative(rootPath, currentPath).replace(/\\/g, '/');

    try {
      const stat = fs.statSync(currentPath);

      if (stat.isDirectory()) {
        const entries = fs.readdirSync(currentPath, { withFileTypes: true });
        const children: ProjectTreeNode[] = [];
        let totalSize = 0;
        let fileCount = 0;
        let subfolderCount = 0;
        let largestFileName: string | null = null;
        let largestFileSize = 0;
        const lastModTime = stat.mtime.getTime();

        for (const entry of entries) {
          // Ignore heavy vendor/build folders
          if (DEFAULT_IGNORE.includes(entry.name)) continue;
          // Ignore hidden items if flag is off
          if (!includeHidden && entry.name.startsWith('.')) continue;

          const entryFullPath = path.join(currentPath, entry.name);
          const childNode = this.walk(rootPath, entryFullPath, includeHidden, filesList, foldersList);
          
          children.push(childNode);
          totalSize += childNode.size;

          if (childNode.type === 'file') {
            fileCount++;
            if (childNode.size > largestFileSize) {
              largestFileSize = childNode.size;
              largestFileName = childNode.name;
            }
          } else {
            subfolderCount++;
          }
        }

        // Sort children: folders first, then files, both alphabetically
        children.sort((a, b) => {
          if (a.type !== b.type) {
            return a.type === 'directory' ? -1 : 1;
          }
          return a.name.localeCompare(b.name);
        });

        // Get last modified date of files in this directory
        const folderStats = {
          name,
          path: currentPath,
          relativePath,
          size: totalSize,
          fileCount,
          subfolderCount,
          largestFileName,
          largestFileSize,
          lastModifiedDate: new Date(lastModTime).toISOString()
        };
        foldersList.push(folderStats);

        return {
          name,
          path: currentPath,
          relativePath,
          type: 'directory',
          size: totalSize,
          children
        };
      } else {
        // It's a file
        const ext = path.extname(name).toLowerCase();
        const createdDate = stat.birthtime.toISOString();
        const modifiedDate = stat.mtime.toISOString();

        const fileStats = {
          name,
          path: currentPath,
          relativePath,
          extension: ext,
          size: stat.size,
          createdDate,
          modifiedDate
        };
        filesList.push(fileStats);

        return {
          name,
          path: currentPath,
          relativePath,
          type: 'file',
          size: stat.size
        };
      }
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.warn(`[ProjectScannerService] Failed to walk path ${currentPath}:`, (e as Error).message);
      return {
        name,
        path: currentPath,
        relativePath,
        type: 'file',
        size: 0
      };
    }
  }

  private calculateStats(
    dirPath: string,
    files: FileStatsInfo[],
    folders: FolderStatsInfo[]
  ): ProjectStorageStats {
    let totalSize = 0;
    const languages: Record<string, { count: number; size: number; loc: number }> = {};
    const categories: Record<string, number> = {
      'Source Code': 0,
      'Configuration': 0,
      'Database': 0,
      'Documentation': 0,
      'Assets & Media': 0,
      'Archives': 0,
      'Others': 0
    };

    for (const file of files) {
      totalSize += file.size;

      // Group by categories
      const category = this.getFileCategory(file.extension);
      categories[category] = (categories[category] || 0) + file.size;

      // Calculate language distribution for source files
      if (category === 'Source Code') {
        const lang = this.extensionToLanguage(file.extension);
        if (!languages[lang]) {
          languages[lang] = { count: 0, size: 0, loc: 0 };
        }
        languages[lang].count++;
        languages[lang].size += file.size;
        
        // Estimate line count for small files without reading full content if too large
        if (file.size < 500 * 1024) { // under 500KB
          try {
            const content = fs.readFileSync(file.path, 'utf-8');
            const loc = content.split('\n').length;
            languages[lang].loc += loc;
            file.lineCount = loc;
          } catch {
            // ignore reading errors
          }
        }
      }
    }

    // Top 10 largest files
    const largestFiles = [...files]
      .sort((a, b) => b.size - a.size)
      .slice(0, 10);

    // Top 10 largest folders
    const largestFolders = [...folders]
      .sort((a, b) => b.size - a.size)
      .slice(0, 10);

    // Format category heatmap
    const heatmapData = Object.entries(categories).map(([name, size]) => ({
      name,
      size
    }));

    // Format language breakdown
    const languageBreakdown = Object.entries(languages).map(([language, data]) => ({
      language,
      ...data
    })).sort((a, b) => b.size - a.size);

    return {
      totalSize,
      totalFiles: files.length,
      totalFolders: folders.length,
      largestFiles,
      largestFolders,
      heatmapData,
      languageBreakdown
    };
  }

  /**
   * Retrieves advanced file details (Git activity, sha256 hash, lines/functions/classes/imports count).
   */
  async getFileDetails(filePath: string): Promise<AdvancedFileDetails> {
    if (!fs.existsSync(filePath)) {
      throw new Error(`File does not exist: ${filePath}`);
    }

    const stat = await fs.promises.stat(filePath);
    const name = path.basename(filePath);
    const ext = path.extname(name).toLowerCase();
    
    // Hash calculations (only for files under 20MB)
    let sha256 = 'N/A (File too large)';
    if (stat.size < 20 * 1024 * 1024) {
      try {
        const data = await fs.promises.readFile(filePath);
        sha256 = crypto.createHash('sha256').update(data).digest('hex');
      } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
        sha256 = `Error: ${(e as Error).message}`;
      }
    }

    // Determine read/write permissions
    let permissions = 'Read-Only';
    try {
      await fs.promises.access(filePath, fs.constants.W_OK);
      permissions = 'Read-Write';
    } catch {
      // Not writeable
    }

    // Determine owner
    const owner = process.platform === 'win32' ? 'System/User' : `${stat.uid}:${stat.gid}`;

    // Read and parse metrics for text files
    let lineCount = 0;
    let functionCount = 0;
    let classCount = 0;
    let importCount = 0;

    const isText = this.isTextFile(ext);
    if (isText && stat.size < 2 * 1024 * 1024) { // under 2MB
      try {
        const content = await fs.promises.readFile(filePath, 'utf-8');
        lineCount = content.split('\n').length;

        // Simple regex counters for classes/functions/imports
        const classMatches = content.match(/\b(class|struct|interface|enum)\b/g);
        classCount = classMatches ? classMatches.length : 0;

        // Custom function patterns per language
        const funcPatterns = [
          /\bdef\s+[a-zA-Z0-9_]+\s*\(/g,            // Python
          /\bfunction\s+[a-zA-Z0-9_]*\s*\(/g,       // JS/TS
          /\b(public|private|protected|static|\s)\s+[a-zA-Z0-9_<>]+\s+[a-zA-Z0-9_]+\s*\([^)]*\)\s*\{/g, // C++/Java/C# methods
          /\bfunc\s+[a-zA-Z0-9_]+\s*\(/g,           // Go/Swift
          /\bconst\s+[a-zA-Z0-9_]+\s*=\s*\([^)]*\)\s*=>/g // ES6 Arrow function variables
        ];

        let fnMatches = 0;
        for (const pattern of funcPatterns) {
          const match = content.match(pattern);
          if (match) fnMatches += match.length;
        }
        functionCount = fnMatches;

        // Custom import patterns
        const importPatterns = [
          /^import\s+.*$/gm,                 // ES6 imports / Python imports
          /^from\s+.*\s+import\s+.*$/gm,     // Python from ... import
          /^const\s+.*\s*=\s*require\(.*$/gm,// Node require
          /^#include\s+.*$/gm,               // C/C++ include
          /^using\s+.*$/gm                   // C# using
        ];

        let impMatches = 0;
        for (const pattern of importPatterns) {
          const match = content.match(pattern);
          if (match) impMatches += match.length;
        }
        importCount = impMatches;

      } catch {
        // read failure
      }
    }

    // Git history query
    let gitLastModifiedBy: string | null = null;
    let gitLastCommitDate: string | null = null;
    try {
      const dirOfFile = path.dirname(filePath);
      // Format output: AuthorName|CommitDate
      const execAsync = promisify(exec);
      const { stdout } = await execAsync(`git log -1 --pretty=format:"%an|%ad" -- "${filePath}"`, {
        cwd: dirOfFile,
        timeout: 3000
      });
      const gitOut = stdout.toString().trim();

      if (gitOut) {
        const parts = gitOut.split('|');
        gitLastModifiedBy = parts[0] || null;
        gitLastCommitDate = parts[1] ? new Date(parts[1]).toISOString() : null;
      }
    } catch {
      // not a git repo or git CLI failed
    }

    return {
      name,
      path: filePath,
      relativePath: name, // caller will override relativePath
      extension: ext,
      size: stat.size,
      createdDate: stat.birthtime.toISOString(),
      modifiedDate: stat.mtime.toISOString(),
      accessedDate: stat.atime.toISOString(),
      owner,
      permissions,
      sha256,
      lineCount,
      functionCount,
      classCount,
      importCount,
      language: this.extensionToLanguage(ext),
      gitLastModifiedBy,
      gitLastCommitDate
    };
  }

  /**
   * Scans files inside a directory to locate duplicate files based on size and SHA256 hashes.
   */
  detectDuplicates(dirPath: string): { hash: string; size: number; files: string[] }[] {
    const allFiles: { path: string; size: number }[] = [];
    
    // Fast walk to collect files
    const collectFiles = (p: string) => {
      try {
        const entries = fs.readdirSync(p, { withFileTypes: true });
        for (const entry of entries) {
          if (DEFAULT_IGNORE.includes(entry.name)) continue;
          const fullPath = path.join(p, entry.name);
          if (entry.isDirectory()) {
            collectFiles(fullPath);
          } else if (entry.isFile()) {
            const stat = fs.statSync(fullPath);
            allFiles.push({ path: fullPath, size: stat.size });
          }
        }
      } catch {
        // ignore errors
      }
    };

    collectFiles(dirPath);

    // Group files by size
    const sizeGroups: Record<number, string[]> = {};
    for (const file of allFiles) {
      if (file.size === 0) continue; // Ignore empty files
      if (!sizeGroups[file.size]) {
        sizeGroups[file.size] = [];
      }
      sizeGroups[file.size].push(file.path);
    }

    // Keep groups with size > 0 and count > 1
    const duplicateCandidates = Object.entries(sizeGroups)
      .filter(([_, paths]) => paths.length > 1)
      .map(([size, paths]) => ({ size: Number(size), paths }));

    // Hash matching files in candidate groups
    const duplicateGroups: Record<string, { size: number; files: string[] }> = {};

    for (const group of duplicateCandidates) {
      const hashGroups: Record<string, string[]> = {};
      for (const filePath of group.paths) {
        try {
          const content = fs.readFileSync(filePath);
          const hash = crypto.createHash('sha256').update(content).digest('hex');
          if (!hashGroups[hash]) {
            hashGroups[hash] = [];
          }
          hashGroups[hash].push(filePath);
        } catch {
          // skip read issues
        }
      }

      // Add actual duplicates to list
      for (const [hash, paths] of Object.entries(hashGroups)) {
        if (paths.length > 1) {
          duplicateGroups[hash] = {
            size: group.size,
            files: paths
          };
        }
      }
    }

    return Object.entries(duplicateGroups).map(([hash, data]) => ({
      hash,
      size: data.size,
      files: data.files
    })).sort((a, b) => b.size - a.size);
  }

  /**
   * Scans a directory to locate "dead code" (source code files that have no incoming import links).
   */
  detectDeadFiles(dirPath: string): string[] {
    const sourceFiles: string[] = [];
    const importRefs: Record<string, string[]> = {}; // Map absolute source file path to files it imports

    const extToScan = ['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.go', '.rs', '.cs', '.cpp', '.c'];

    // 1. Walk and collect all source files
    const collectSourceFiles = (p: string) => {
      try {
        const entries = fs.readdirSync(p, { withFileTypes: true });
        for (const entry of entries) {
          if (DEFAULT_IGNORE.includes(entry.name)) continue;
          const fullPath = path.join(p, entry.name);
          if (entry.isDirectory()) {
            collectSourceFiles(fullPath);
          } else if (entry.isFile()) {
            const ext = path.extname(entry.name).toLowerCase();
            if (extToScan.includes(ext)) {
              sourceFiles.push(fullPath);
            }
          }
        }
      } catch {
        // ignore
      }
    };
    collectSourceFiles(dirPath);

    // 2. Scan each file to find its import statements
    for (const filePath of sourceFiles) {
      try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const dir = path.dirname(filePath);
        const imports: string[] = [];

        // Regular expressions to catch relative import targets
        const importRegex = /(?:import|require|from)\s+['"](\.\.?\/[^'"]+)['"]/g;
        let match;
        while ((match = importRegex.exec(content)) !== null) {
          const rawImport = match[1];
          // Resolve relative path to absolute
          const resolved = this.resolveImportPath(dir, rawImport);
          if (resolved) imports.push(resolved);
        }

        importRefs[filePath] = imports;
      } catch {
        importRefs[filePath] = [];
      }
    }

    // 3. Count inward references
    const inwardRefs: Record<string, number> = {};
    for (const filePath of sourceFiles) {
      inwardRefs[filePath] = 0;
    }

    for (const [_, imports] of Object.entries(importRefs)) {
      for (const target of imports) {
        if (inwardRefs[target] !== undefined) {
          inwardRefs[target]++;
        }
      }
    }

    // 4. Identify dead files (0 references, ignoring typical entry points)
    const deadFiles: string[] = [];
    const entryPoints = [
      'index.html', 'main.tsx', 'main.ts', 'index.tsx', 'index.ts', 
      'index.js', 'App.tsx', 'App.jsx', 'App.js', 'server.js', 
      'app.js', 'vite.config.ts', 'vite.config.js', 'tailwind.config.js',
      'postcss.config.js', 'next.config.js'
    ];

    for (const [file, count] of Object.entries(inwardRefs)) {
      const name = path.basename(file);
      if (count === 0 && !entryPoints.includes(name)) {
        deadFiles.push(file);
      }
    }

    return deadFiles;
  }

  private resolveImportPath(currentDir: string, importPath: string): string | null {
    const extensions = ['.ts', '.tsx', '.js', '.jsx', '.json', ''];
    const absolute = path.resolve(currentDir, importPath);

    // Try direct file matching
    for (const ext of extensions) {
      const testFile = absolute + ext;
      if (fs.existsSync(testFile) && fs.statSync(testFile).isFile()) {
        return testFile;
      }
    }

    // Try directory index matching
    for (const ext of extensions) {
      const testIndex = path.join(absolute, 'index' + ext);
      if (fs.existsSync(testIndex) && fs.statSync(testIndex).isFile()) {
        return testIndex;
      }
    }

    return null;
  }

  /**
   * Generates a Mermaid dependency graph string for a given file.
   */
  generateMermaidGraph(filePath: string): string {
    if (!fs.existsSync(filePath)) return '';
    const name = path.basename(filePath);
    const dir = path.dirname(filePath);

    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const importRegex = /(?:import|require|from)\s+['"](\.\.?\/[^'"]+)['"]/g;
      const dependencies: { path: string; name: string }[] = [];

      let match;
      while ((match = importRegex.exec(content)) !== null) {
        const rawImport = match[1];
        const resolved = this.resolveImportPath(dir, rawImport);
        if (resolved) {
          dependencies.push({
            path: resolved,
            name: path.basename(resolved)
          });
        } else {
          // If not resolvable, keep basename
          dependencies.push({
            path: rawImport,
            name: path.basename(rawImport)
          });
        }
      }

      if (dependencies.length === 0) {
        return `graph TD\n  NodeA["${name}"]\n  style NodeA fill:#1e1b4b,stroke:#4f46e5,stroke-width:2px,color:#a5b4fc`;
      }

      const mLines = [`graph TD`];
      mLines.push(`  Root["${name}"]`);
      dependencies.forEach((dep, idx) => {
        mLines.push(`  Root --> Dep${idx}["${dep.name}"]`);
        mLines.push(`  style Dep${idx} fill:#0f172a,stroke:#334155,color:#94a3b8`);
      });
      mLines.push(`  style Root fill:#1e1b4b,stroke:#4f46e5,stroke-width:2px,color:#a5b4fc`);

      return mLines.join('\n');
    } catch {
      return '';
    }
  }

  private isTextFile(ext: string): boolean {
    const textExts = [
      '.txt', '.md', '.html', '.css', '.scss', '.sass', '.less', '.xml', '.svg',
      '.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.go', '.rs', '.c', '.cpp',
      '.h', '.hpp', '.cs', '.rb', '.php', '.vue', '.svelte', '.json', '.yaml',
      '.yml', '.toml', '.env', '.sql', '.sh', '.bat', '.ps1', '.ini', '.properties',
      '.gradle', '.kts', '.conf', '.dockerfile', '.gitignore'
    ];
    return textExts.includes(ext);
  }

  private getFileCategory(ext: string): string {
    const sourceExts = [
      '.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.c', '.cpp', '.h', '.hpp',
      '.cs', '.go', '.rs', '.rb', '.php', '.vue', '.svelte', '.kt', '.swift',
      '.dart', '.r', '.m', '.pl', '.scala', '.lua', '.sh', '.ps1', '.bat', '.cmd'
    ];
    const configExts = ['.json', '.yaml', '.yml', '.toml', '.ini', '.env', '.properties', '.conf', '.gradle', '.kts'];
    const dbExts = ['.sql', '.db', '.sqlite', '.sqlite3', '.csv', '.tsv', '.parquet'];
    const docExts = ['.md', '.txt', '.pdf', '.docx', '.doc', '.xlsx', '.xls', '.pptx', '.ppt', '.rtf', '.ipynb'];
    const assetExts = [
      '.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.ico', '.svg', '.psd',
      '.mp4', '.avi', '.mkv', '.mov', '.wmv', '.mp3', '.wav', '.ogg', '.flac'
    ];
    const archiveExts = ['.zip', '.rar', '.7z', '.tar', '.gz'];

    if (sourceExts.includes(ext)) return 'Source Code';
    if (configExts.includes(ext)) return 'Configuration';
    if (dbExts.includes(ext)) return 'Database';
    if (docExts.includes(ext)) return 'Documentation';
    if (assetExts.includes(ext)) return 'Assets & Media';
    if (archiveExts.includes(ext)) return 'Archives';
    return 'Others';
  }

  private extensionToLanguage(ext: string): string {
    const map: Record<string, string> = {
      '.js': 'JavaScript',
      '.jsx': 'React JS (JSX)',
      '.ts': 'TypeScript',
      '.tsx': 'React TS (TSX)',
      '.py': 'Python',
      '.java': 'Java',
      '.dart': 'Dart',
      '.swift': 'Swift',
      '.kt': 'Kotlin',
      '.go': 'Go',
      '.rs': 'Rust',
      '.c': 'C',
      '.cpp': 'C++',
      '.h': 'C/C++ Header',
      '.hpp': 'C++ Header',
      '.cs': 'C#',
      '.rb': 'Ruby',
      '.php': 'PHP',
      '.vue': 'Vue',
      '.svelte': 'Svelte',
      '.html': 'HTML',
      '.css': 'CSS',
      '.scss': 'SCSS',
      '.sass': 'SASS',
      '.less': 'LESS',
      '.json': 'JSON',
      '.yaml': 'YAML',
      '.yml': 'YAML',
      '.toml': 'TOML',
      '.xml': 'XML',
      '.md': 'Markdown',
      '.sql': 'SQL',
      '.sh': 'Shell Script',
      '.ps1': 'PowerShell',
      '.bat': 'Batch File',
      '.cmd': 'Batch File',
      '.dockerfile': 'Dockerfile'
    };
    return map[ext] || ext.replace('.', '').toUpperCase() || 'Text';
  }
}

export const projectScannerService = new ProjectScannerService();
