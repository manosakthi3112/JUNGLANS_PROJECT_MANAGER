const fs = require('fs');

function replaceAll(filePath, replacements) {
  let content = fs.readFileSync(filePath, 'utf8');
  for (const { search, replace } of replacements) {
    content = content.replace(search, replace);
  }
  fs.writeFileSync(filePath, content, 'utf8');
}

replaceAll('src/pages/ProjectDetail.tsx', [
  { search: /<GitHubPanel githubData=\{project\.githubData\} githubUrl=\{project\.githubUrl\} \/>/g, replace: '<GitHubPanel githubData={project.githubData as any} githubUrl={project.githubUrl} />' },
  { search: /\(e: unknown\) => setEditForm\(\{ \.\.\.editForm, name: \(e as any\)\.target\.value \}\)/g, replace: '(e: any) => setEditForm({ ...editForm, name: e.target.value })' },
  { search: /\(e: unknown\) => setEditForm\(\{ \.\.\.editForm, description: \(e as any\)\.target\.value \}\)/g, replace: '(e: any) => setEditForm({ ...editForm, description: e.target.value })' },
  { search: /\(e: unknown\) => setEditForm\(\{ \.\.\.editForm, path: \(e as any\)\.target\.value \}\)/g, replace: '(e: any) => setEditForm({ ...editForm, path: e.target.value })' },
  { search: /\(e: unknown\) => setEditStatus\(\(e as any\)\.target\.value\)/g, replace: '(e: any) => setEditStatus(e.target.value)' },
  { search: /\(e: unknown\) => setEditPrimaryCategory\(\(e as any\)\.target\.value\)/g, replace: '(e: any) => setEditPrimaryCategory(e.target.value)' }
]);

// Handle if they were just (e: unknown) => ... e.target.value
replaceAll('src/pages/ProjectDetail.tsx', [
  { search: /\(e: unknown\) => setEditForm\(\{ \.\.\.editForm, name: e\.target\.value \}\)/g, replace: '(e: any) => setEditForm({ ...editForm, name: e.target.value })' },
  { search: /\(e: unknown\) => setEditForm\(\{ \.\.\.editForm, description: e\.target\.value \}\)/g, replace: '(e: any) => setEditForm({ ...editForm, description: e.target.value })' },
  { search: /\(e: unknown\) => setEditForm\(\{ \.\.\.editForm, path: e\.target\.value \}\)/g, replace: '(e: any) => setEditForm({ ...editForm, path: e.target.value })' },
  { search: /\(e: unknown\) => setEditStatus\(e\.target\.value\)/g, replace: '(e: any) => setEditStatus(e.target.value)' },
  { search: /\(e: unknown\) => setEditPrimaryCategory\(e\.target\.value\)/g, replace: '(e: any) => setEditPrimaryCategory(e.target.value)' }
]);

console.log('Fixed ProjectDetail');
