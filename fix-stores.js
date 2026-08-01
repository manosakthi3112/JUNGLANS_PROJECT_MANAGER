const fs = require('fs');
const path = require('path');

function replaceInFile(filePath, replacements) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  for (const r of replacements) {
    content = content.replace(r.search, r.replace);
  }
  fs.writeFileSync(filePath, content, 'utf8');
}

function processDirectory(dir, exts, replacements) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath, exts, replacements);
    } else if (exts.includes(path.extname(fullPath))) {
      replaceInFile(fullPath, replacements);
    }
  }
}

// Fix stores unused 'e'
processDirectory('src/store', ['.ts'], [
  { search: /const e = err as Error;/g, replace: 'const _e = err as Error;' }
]);

// Fix types
replaceInFile('src/types/Project.ts', [
  { search: /github_data\?: any/g, replace: 'github_data?: Record<string, unknown>' },
  { search: /tech_stack\?: any\[\]/g, replace: 'tech_stack?: string[]' }
]);

replaceInFile('src/types/Notification.ts', [
  { search: /metadata\?: any/g, replace: 'metadata?: Record<string, unknown>' },
  { search: /data: any/g, replace: 'data: Record<string, unknown>' }
]);

// Remove unused Lucide icons from components/pages
// This regex tries to safely remove unused imports, but it's safer to just replace them with empty string if we know them.
// Let's just fix specific ones from the log.
replaceInFile('src/pages/Notifications.tsx', [
  { search: /Play, ArrowRight, Info, ChevronRight, /g, replace: '' },
  { search: /, Sparkles/g, replace: '' },
  { search: /const projects = useProjectStore\(state => state\.projects\);/g, replace: '// unused projects store' } // 'projects' is assigned but never used
]);

replaceInFile('src/pages/ProjectDetail.tsx', [
  { search: /Eye, /g, replace: '' }
]);

replaceInFile('src/pages/AnalyticsDashboard.tsx', [
  { search: /Users, BarChart3, Plus, Edit2, Trash2, UserPlus, X, Search, BookOpen, /g, replace: '' },
  { search: /PROJECT_STATUSES, /g, replace: '' },
  { search: /const day = date\.toLocaleDateString\('en-US', \{ weekday: 'short' \}\);/g, replace: 'date.toLocaleDateString(\'en-US\', { weekday: \'short\' }); // unused day' }
]);

console.log('Fixed stores and types');
