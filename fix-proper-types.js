const fs = require('fs');

function replaceAll(filePath, replacements) {
  let content = fs.readFileSync(filePath, 'utf8');
  for (const { search, replace } of replacements) {
    content = content.replace(search, replace);
  }
  fs.writeFileSync(filePath, content, 'utf8');
}

// AnalyticsDashboard
replaceAll('src/pages/AnalyticsDashboard.tsx', [
  { search: /const day = date\.toLocaleDateString\('en-US', \{ weekday: 'short' \}\);/g, replace: 'const _day = date.toLocaleDateString(\'en-US\', { weekday: \'short\' });' },
  { search: /payload\.map\(\(entry: any, index: number\) => \{/g, replace: 'payload.map((entry: { name: string; value: number; color: string }, index: number) => {' },
  { search: /payload\.map\(\(entry: any, index: number\) => \{/g, replace: 'payload.map((entry: { name: string; value: number; color: string }, index: number) => {' }
]);

// Explorer
replaceAll('src/pages/Explorer.tsx', [
  { search: /const renderTree = \(node: any, depth = 0\) => \{/g, replace: 'interface ExplorerNode { name: string; path: string; isDir: boolean; children?: ExplorerNode[]; }\n  const renderTree = (node: ExplorerNode, depth = 0) => {' },
  { search: /node\.children\.map\(\(child: any\) => renderTree\(child, depth \+ 1\)\)/g, replace: 'node.children.map((child: ExplorerNode) => renderTree(child, depth + 1))' },
  { search: /ollamaModels\.map\(\(m: any\) => \(/g, replace: 'ollamaModels.map((m: { name: string }) => (' }
]);

// Notifications
replaceAll('src/pages/Notifications.tsx', [
  { search: /onClick=\{\(\) => setFilterCategory\(cat\.value as any\)\}/g, replace: 'onClick={() => setFilterCategory(cat.value as "all" | "project" | "system" | "github" | "user")}' },
  { search: /onClick=\{\(\) => setFilterPriority\(prio\.value as any\)\}/g, replace: 'onClick={() => setFilterPriority(prio.value as "all" | "low" | "medium" | "high" | "critical")}' }
]);

// ProjectDetail
replaceAll('src/pages/ProjectDetail.tsx', [
  { search: /icon: any \}\[\] = \[/g, replace: 'icon: React.ElementType }[] = [' }
]);

// Timeline
replaceAll('src/pages/Timeline.tsx', [
  { search: /priority: \(milestonePriority as any\) \|\| null/g, replace: 'priority: (milestonePriority as "low" | "medium" | "high" | "critical") || null' },
  { search: /onClick=\{\(\) => setZoomLevel\(z as any\)\}/g, replace: 'onClick={() => setZoomLevel(z as "days" | "weeks" | "months")}' },
  { search: /onChange=\{\(e\) => setPlanPriority\(e\.target\.value as any\)\}/g, replace: 'onChange={(e) => setPlanPriority(e.target.value as "low" | "medium" | "high" | "critical")}' },
  { search: /onChange=\{\(e\) => setPlanHealth\(e\.target\.value as any\)\}/g, replace: 'onChange={(e) => setPlanHealth(e.target.value as "on-track" | "at-risk" | "delayed")}' },
  { search: /onChange=\{\(e\) => setMilestoneStatus\(e\.target\.value as any\)\}/g, replace: 'onChange={(e) => setMilestoneStatus(e.target.value as "pending" | "in-progress" | "completed" | "delayed")}' },
  { search: /onChange=\{\(e\) => setMilestonePriority\(e\.target\.value as any\)\}/g, replace: 'onChange={(e) => setMilestonePriority(e.target.value as "low" | "medium" | "high" | "critical")}' }
]);

// Notification types
replaceAll('src/types/Notification.ts', [
  { search: /metadata\?: any/g, replace: 'metadata?: Record<string, unknown>' },
  { search: /data: any/g, replace: 'data: Record<string, unknown>' }
]);

console.log('Fixed proper types');
