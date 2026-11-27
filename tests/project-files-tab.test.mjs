import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const componentPath = fileURLToPath(new URL('../src/pages/projects/ProjectFilesTab.tsx', import.meta.url));
const componentSource = existsSync(componentPath) ? readFileSync(componentPath, 'utf8') : '';

test('scopes file actions to the selected project and refreshes after successful upload', () => {
  assert.match(componentSource, /api\.getFiles\(\{\s*project_id:\s*projectId\s*\}\)/);
  assert.match(componentSource, /formData\.append\(['"]file['"],/);
  assert.match(componentSource, /formData\.append\(['"]project_id['"],/);
  assert.match(componentSource, /await api\.uploadFile\(formData\)/);
  assert.match(componentSource, /await loadFiles\(\)/);
  assert.match(componentSource, /downloadFile\(file\.id,/);
});

test('keeps the selected file on upload failure and reports the error', () => {
  assert.match(componentSource, /await api\.uploadFile\(formData\);[\s\S]{0,300}setSelectedFile\(null\)/);
  assert.match(componentSource, /catch[\s\S]{0,200}setUploadError\(/);
  assert.match(componentSource, /role="alert"/);
});
