import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let calendar;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  calendar = await vite.ssrLoadModule('/src/pages/meetings/meetingCalendar.ts');
});

after(async () => {
  await vite?.close();
});

test('parseMeetingDate preserves calendar day', () => {
  const parsed = calendar.parseMeetingDate('2025-12-18');

  assert.ok(parsed instanceof Date);
  assert.deepEqual(
    [parsed.getFullYear(), parsed.getMonth(), parsed.getDate()],
    [2025, 11, 18],
  );
  assert.equal(calendar.parseMeetingDate('2025-02-30'), null);
});

test('buildCalendarDays covers week boundaries', () => {
  const days = calendar.buildCalendarDays(new Date(2025, 11, 18), 'week');

  assert.equal(days.length, 7);
  assert.deepEqual(
    [days[0].getFullYear(), days[0].getMonth(), days[0].getDate()],
    [2025, 11, 15],
  );
  assert.deepEqual(
    [days[6].getFullYear(), days[6].getMonth(), days[6].getDate()],
    [2025, 11, 21],
  );
});

test('buildCalendarDays returns complete Monday-first month rows', () => {
  const days = calendar.buildCalendarDays(new Date(2025, 2, 1), 'month');

  assert.equal(days.length % 7, 0);
  assert.equal(days[0].getDay(), 1);
  assert.equal(days[days.length - 1].getDay(), 0);
  assert.deepEqual(
    [days[0].getFullYear(), days[0].getMonth(), days[0].getDate()],
    [2025, 1, 24],
  );
  assert.deepEqual(
    [days[days.length - 1].getFullYear(), days[days.length - 1].getMonth(), days[days.length - 1].getDate()],
    [2025, 3, 6],
  );
});
