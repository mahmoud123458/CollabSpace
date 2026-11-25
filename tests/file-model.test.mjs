import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let fileModel;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  fileModel = await vite.ssrLoadModule('/src/pages/files/fileModel.ts');
});

after(async () => {
  await vite?.close();
});

const files = [
  { id: 1, name: 'Design notes.pdf', project_id: 10 },
  { id: 2, name: 'Scope document.docx', project_id: 20 },
  { id: 3, name: 'Design mockup.png', project_id: 10 },
];

test('filters files by case-insensitive name and project', () => {
  const result = fileModel.filterProjectFiles(files, 'MOCKUP', 10);

  assert.deepEqual(result.map(file => file.id), [3]);
});

test('returns all files when filters are empty', () => {
  const result = fileModel.filterProjectFiles(files, '', undefined);

  assert.deepEqual(result.map(file => file.id), [1, 2, 3]);
});

test('does not mutate the source file list', () => {
  const originalIds = files.map(file => file.id);

  fileModel.filterProjectFiles(files, 'design', 10);

  assert.deepEqual(files.map(file => file.id), originalIds);
});
