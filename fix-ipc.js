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

// 1. IPC Handlers in electron/ipc
processDirectory('electron/ipc', ['.ts'], [
  { search: /event: any/g, replace: 'event: Electron.IpcMainInvokeEvent' },
  { search: /args: any/g, replace: 'args: unknown' },
  { search: /payload: any/g, replace: 'payload: unknown' },
  { search: /data: any/g, replace: 'data: unknown' },
  { search: /member: any/g, replace: 'member: unknown' }
]);

// 2. Main electron file
replaceInFile('electron/main.ts', [
  { search: /details: any/g, replace: 'details: Electron.HandlerDetails' }
]);

// 3. Preload file
replaceInFile('electron/preload.ts', [
  { search: /\(channel: string, data: any\)/g, replace: '(channel: string, data: unknown)' },
  { search: /\(\.\.\.args: any\[\]\)/g, replace: '(...args: unknown[])' },
  { search: /args: any/g, replace: 'args: unknown' },
  { search: /data: any/g, replace: 'data: unknown' },
  { search: /payload: any/g, replace: 'payload: unknown' },
  { search: /project: any/g, replace: 'project: unknown' },
  { search: /log: any/g, replace: 'log: unknown' },
  { search: /member: any/g, replace: 'member: unknown' },
  { search: /milestone: any/g, replace: 'milestone: unknown' },
  { search: /dependency: any/g, replace: 'dependency: unknown' },
  { search: /notification: any/g, replace: 'notification: unknown' }
]);

// 4. Stores in src/store
processDirectory('src/store', ['.ts'], [
  { search: /state: any/g, replace: 'state: any' }, // will fix manually or use unknown
  { search: /set: \(\w+: any\) => void/g, replace: 'set: any' },
  { search: /get: \(\) => any/g, replace: 'get: any' },
  { search: /const \{ [\w\s,]+ \} = get\(\);/g, replace: '' }
]);

console.log('Fixed electron IPC & preload types');
