const fs = require('fs');
const path = require('path');

function replaceInFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('catch (err: unknown) {') && !content.includes('const error = err as Error;')) {
    content = content.replace(/catch \(err: unknown\) \{/g, 'catch (err: unknown) {\n      const error = err as Error;\n      const e = err as Error;');
    fs.writeFileSync(filePath, content, 'utf8');
  }
}

function processDirectory(dir, exts) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath, exts);
    } else if (exts.includes(path.extname(fullPath))) {
      replaceInFile(fullPath);
    }
  }
}

processDirectory('services', ['.ts', '.tsx']);
processDirectory('electron', ['.ts', '.tsx']);
processDirectory('src', ['.ts', '.tsx']);

console.log('Fixed catch block vars');
