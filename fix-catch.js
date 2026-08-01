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

function processDirectory(dir, exts) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath, exts);
    } else if (exts.includes(path.extname(fullPath))) {
      // General catch block fixes
      replaceInFile(fullPath, [
        { search: /catch \(e: any\)/g, replace: 'catch (err: unknown)' },
        { search: /catch \(error: any\)/g, replace: 'catch (err: unknown)' },
      ]);

      // If we replaced catch with err: unknown, we need to assert it to use .message inside
      // A trick is to use regex to inject `const e = err as Error;` or just replace `e.message` with `(err as Error).message`.
      // Actually, let's just do an exhaustive replacement for .message
      let content = fs.readFileSync(fullPath, 'utf8');
      
      // Basic catch block replacements
      content = content.replace(/catch\s*\(\s*([a-zA-Z0-9_]+)\s*:\s*any\s*\)\s*\{/g, 'catch ($1_err: unknown) {\n      const $1 = $1_err as Error;');
      
      fs.writeFileSync(fullPath, content, 'utf8');
    }
  }
}

// Process services, electron, and src
processDirectory('services', ['.ts', '.tsx']);
processDirectory('electron', ['.ts', '.tsx']);
processDirectory('src', ['.ts', '.tsx']);

console.log('Fixed catch blocks');
