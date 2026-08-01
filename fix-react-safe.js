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
  if (!fs.existsSync(dir)) return;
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

// 1. Fix types in src/types/Project.ts
replaceInFile('src/types/Project.ts', [
  { search: /any/g, replace: 'unknown' } 
]);
replaceInFile('src/store/explorerStore.ts', [
  { search: /any/g, replace: 'unknown' }
]);
replaceInFile('src/store/notificationStore.ts', [
  { search: /any/g, replace: 'unknown' }
]);

// 2. Fix React event types and stores any
const reactReplacements = [
  { search: /\(e: any\)/g, replace: '(e: unknown)' },
  { search: /\(e: any, /g, replace: '(e: unknown, ' },
  { search: /value: any/g, replace: 'value: unknown' },
  { search: /data: any/g, replace: 'data: unknown' },
  { search: /item: any/g, replace: 'item: unknown' },
  { search: /row: any/g, replace: 'row: unknown' },
  { search: /project: any/g, replace: 'project: unknown' },
  { search: /member: any/g, replace: 'member: unknown' },
  { search: /log: any/g, replace: 'log: unknown' },
  { search: /err: any/g, replace: 'err: unknown' },
  { search: /error: any/g, replace: 'error: unknown' },
  { search: /res: any/g, replace: 'res: unknown' },
  { search: /_: any/g, replace: '_: unknown' }
];

processDirectory('src', ['.tsx', '.ts'], reactReplacements);

// 3. Fix catch blocks (we restored src, so we lost the catch fixes)
const catchReplacements = [
  { search: /catch\s*\(\s*([a-zA-Z0-9_]+)\s*:\s*any\s*\)\s*\{/g, replace: 'catch ($1_err: unknown) {\n      const $1 = $1_err as Error;' }
];
processDirectory('src', ['.tsx', '.ts'], catchReplacements);

console.log('Fixed react files safely');
