const fs = require('fs');
const data = JSON.parse(fs.readFileSync('lint-results.json', 'utf8'));
const issues = data.filter(d => d.errorCount > 0 || d.warningCount > 0).map(d => ({
  file: d.filePath,
  anyCount: d.messages.filter(m => m.ruleId === '@typescript-eslint/no-explicit-any').length,
  unusedCount: d.messages.filter(m => m.ruleId === '@typescript-eslint/no-unused-vars').length
}));
console.log(JSON.stringify(issues, null, 2));
