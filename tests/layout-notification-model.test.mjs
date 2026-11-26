import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let notificationModel;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  notificationModel = await vite.ssrLoadModule('/src/components/layout/AppLayout.tsx');
});

after(async () => {
  await vite?.close();
});

test('reads notifications from the API response envelope', () => {
  const notifications = [{ id: 1, title: 'Update' }];

  assert.deepEqual(notificationModel.notificationList({ data: { data: notifications } }), notifications);
});

test('reads unread counts from the API response envelope', () => {
  assert.equal(notificationModel.unreadNotificationCount({ data: { unread_count: 3 } }), 3);
  assert.equal(notificationModel.unreadNotificationCount({ data: 2 }), 2);
});

test('rejects invalid unread count responses rather than showing a false zero', () => {
  assert.throws(
    () => notificationModel.unreadNotificationCount({ data: {} }),
    /Invalid unread notification count response/,
  );
});
