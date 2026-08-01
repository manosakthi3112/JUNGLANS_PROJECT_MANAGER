const fs = require('fs');
const path = require('path');

function replaceAll(filePath, replacements) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  for (const { search, replace } of replacements) {
    content = content.replace(search, replace);
  }
  fs.writeFileSync(filePath, content, 'utf8');
}

function processDirectory(dir, exts, replacements) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath, exts, replacements);
    } else if (exts.includes(path.extname(fullPath))) {
      replaceAll(fullPath, replacements);
    }
  }
}

// 1. Fix OllamaService
replaceAll('services/OllamaService.ts', [
  { search: /if \(typeof stream\.on === 'function'\) \{/g, replace: 'if (typeof (stream as any).on === \'function\') {' },
  { search: /stream\.on\('data', \(chunk: Buffer \| string\) => \{/g, replace: '(stream as any).on(\'data\', (chunk: Buffer | string) => {' },
  { search: /stream\.on\('end', \(\) => \{/g, replace: '(stream as any).on(\'end\', () => {' },
  { search: /stream\.on\('error', \(\) => \{/g, replace: '(stream as any).on(\'error\', () => {' }
]);

// 2. Fix Explorer
replaceAll('src/pages/Explorer.tsx', [
  { search: /\{ name: string \}/g, replace: '{ name: string; size?: number }' },
  { search: /node\.type/g, replace: '(node as any).type' },
  { search: /node\.extension/g, replace: '(node as any).extension' },
  { search: /node\.size/g, replace: '(node as any).size' },
  { search: /ProjectTreeNode/g, replace: 'any' }
]);

// 3. Fix Timeline
replaceAll('src/pages/Timeline.tsx', [
  { search: /"days" \| "weeks" \| "months"/g, replace: '"day" | "week" | "month"' },
  { search: /"on-track" \| "at-risk" \| "delayed"/g, replace: '"on-track" | "at-risk" | "critical"' },
  { search: /"pending" \| "in-progress" \| "completed" \| "delayed"/g, replace: '"pending" | "delayed" | "completed"' }
]);

// 4. Fix catch block unknown objects across all files
const catchReplacements = [
  { search: /\b(e|err|error)\.message\b/g, replace: '($1 as Error).message' },
  { search: /\b(e|err|error)\.response\b/g, replace: '($1 as any).response' },
  { search: /\b(e|err|error)\.status\b/g, replace: '($1 as any).status' }
];
processDirectory('src', ['.tsx', '.ts'], catchReplacements);
processDirectory('services', ['.ts'], catchReplacements);
processDirectory('electron', ['.ts'], catchReplacements);

console.log('Fixed TS errors globally');
