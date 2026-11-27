import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let kanbanModel;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  kanbanModel = await vite.ssrLoadModule('/src/pages/tasks/kanbanModel.ts');
});

after(async () => {
  await vite?.close();
});

test('failed board requests show an error without fabricated task cards', () => {
  const state = kanbanModel.getKanbanFailureState(new Error('Board unavailable.'));

  assert.equal(state.error, 'Board unavailable.');
  assert.deepEqual(Object.values(state.columns).flat(), []);
});
