import fs from 'fs';
import path from 'path';
import log from 'electron-log';

export interface FileInfo {
  path: string;
  relativePath: string;
  name: string;
  extension: string;
  size: number;
  content?: string;
}

const DEFAULT_IGNORE = [
  'node_modules',
  '.git',
  'dist',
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
  '.vs',
  'coverage',
  '.cache',
  '.parcel-cache',
  '.turbo',
  '.pm-reports',
];

const SOURCE_EXTENSIONS = [
  '.js', '.ts', '.jsx', '.tsx',
  '.py', '.java', '.dart', '.swift', '.kt', '.go', '.rs',
  '.c', '.cpp', '.h', '.hpp', '.cs',
  '.rb', '.php', '.vue', '.svelte',
  '.html', '.css', '.scss', '.sass', '.less',
  '.json', '.yaml', '.yml', '.toml', '.xml',
  '.md', '.txt', '.env', '.sql',
  '.sh', '.bat', '.ps1',
  '.dockerfile', '.gitignore',
];

const PRIORITY_FILES = [
  'README.md',
  'readme.md',
  'README',
  'package.json',
  'requirements.txt',
  'Pipfile',
  'pyproject.toml',
  'Cargo.toml',
  'go.mod',
  'build.gradle',
  'pom.xml',
  'pubspec.yaml',
  'Gemfile',
  'composer.json',
  'tsconfig.json',
  'vite.config.ts',
  'vite.config.js',
  'next.config.js',
  'next.config.mjs',
  'webpack.config.js',
  '.env.example',
  'Dockerfile',
  'docker-compose.yml',
  'docker-compose.yaml',
];

export class FileWalker {
  private ignoreDirs: string[];
  private maxTokens: number;

  constructor(ignoreDirs?: string[], maxTokens = 8000) {
    this.ignoreDirs = ignoreDirs || DEFAULT_IGNORE;
    this.maxTokens = maxTokens;
  }

  walkDirectory(dirPath: string): FileInfo[] {
    const files: FileInfo[] = [];
    this._walk(dirPath, dirPath, files);
    return files;
  }

  private _walk(rootPath: string, currentPath: string, files: FileInfo[]): void {
    try {
      const entries = fs.readdirSync(currentPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        const relativePath = path.relative(rootPath, fullPath);

        if (entry.isDirectory()) {
          if (this.ignoreDirs.includes(entry.name)) continue;
          if (entry.name.startsWith('.') && entry.name !== '.env.example') continue;
          this._walk(rootPath, fullPath, files);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          const isNoExtensionAllowed = !ext && [
            'Preferences',
            'First Run',
            'Local State',
            'Dockerfile',
            'Makefile',
            'LICENSE',
            'config'
          ].includes(entry.name);
          const isSource = SOURCE_EXTENSIONS.includes(ext) || isNoExtensionAllowed;

          if (isSource) {
            try {
              const stat = fs.statSync(fullPath);
              // Skip files larger than 1MB
              if (stat.size > 1024 * 1024) continue;

              files.push({
                path: fullPath,
                relativePath: relativePath.replace(/\\/g, '/'),
                name: entry.name,
                extension: ext,
                size: stat.size,
              });
            } catch {
              // Skip files we can't stat
            }
          }
        }
      }
    } catch (error) {
      log.warn(`[FileWalker] Error reading directory ${currentPath}:`, error);
    }
  }

  buildContext(dirPath: string, maxTokensOverride?: number): string {
    const allFiles = this.walkDirectory(dirPath);
    const limit = maxTokensOverride !== undefined ? maxTokensOverride : this.maxTokens;

    // Separate priority files from regular files
    const priorityFiles: FileInfo[] = [];
    const regularFiles: FileInfo[] = [];

    for (const file of allFiles) {
      if (PRIORITY_FILES.includes(file.name)) {
        priorityFiles.push(file);
      } else {
        regularFiles.push(file);
      }
    }

    // Sort regular files by extension (group by language)
    regularFiles.sort((a, b) => a.extension.localeCompare(b.extension));

    // Build ordered list: priority first, then regular
    const orderedFiles = [...priorityFiles, ...regularFiles];

    let context = '';
    let estimatedTokens = 0;

    // Add file tree overview
    const fileTree = orderedFiles.map((f) => f.relativePath).join('\n');
    context += `## Project File Structure\n\`\`\`\n${fileTree}\n\`\`\`\n\n`;
    estimatedTokens += Math.ceil(fileTree.length / 4);

    // Add file contents
    for (const file of orderedFiles) {
      if (estimatedTokens >= limit) break;

      try {
        let content = fs.readFileSync(file.path, 'utf-8');

        // Truncate individual files if too large
        const maxFileChars = 4000;
        if (content.length > maxFileChars) {
          content = content.slice(0, maxFileChars) + '\n... (truncated)';
        }

        const fileSection = `## ${file.relativePath}\n\`\`\`${file.extension.replace('.', '')}\n${content}\n\`\`\`\n\n`;
        const sectionTokens = Math.ceil(fileSection.length / 4);

        if (estimatedTokens + sectionTokens > limit) {
          // Add a partial section or skip
          const remainingTokens = limit - estimatedTokens;
          const remainingChars = remainingTokens * 4;
          if (remainingChars > 200) {
            context += fileSection.slice(0, remainingChars) + '\n... (context limit reached)\n';
          }
          break;
        }

        context += fileSection;
        estimatedTokens += sectionTokens;
      } catch (error) {
        log.warn(`[FileWalker] Error reading file ${file.path}:`, error);
      }
    }

    log.info(
      `[FileWalker] Built context from ${orderedFiles.length} files, ~${estimatedTokens} tokens`
    );

    return context;
  }

  getProjectStats(dirPath: string): {
    totalFiles: number;
    languages: Record<string, number>;
    totalSize: number;
  } {
    const files = this.walkDirectory(dirPath);
    const languages: Record<string, number> = {};
    let totalSize = 0;

    for (const file of files) {
      const lang = this.extensionToLanguage(file.extension);
      languages[lang] = (languages[lang] || 0) + 1;
      totalSize += file.size;
    }

    return {
      totalFiles: files.length,
      languages,
      totalSize,
    };
  }

  private extensionToLanguage(ext: string): string {
    const map: Record<string, string> = {
      '.js': 'JavaScript',
      '.jsx': 'JavaScript (JSX)',
      '.ts': 'TypeScript',
      '.tsx': 'TypeScript (TSX)',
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
      '.json': 'JSON',
      '.yaml': 'YAML',
      '.yml': 'YAML',
      '.md': 'Markdown',
      '.sql': 'SQL',
    };
    return map[ext] || ext.replace('.', '').toUpperCase();
  }
}

export const fileWalker = new FileWalker();
