import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';

const { reminderTimestamp, recordReminderKey, assetRemovalIds } = loadTs('src/lib/household-assets.ts', {});

test('record reminders use Thai time and reject missing or invalid dates and times', () => {
  assert.equal(reminderTimestamp({ date: '2026-12-04', time: '09:15' }), Date.parse('2026-12-04T02:15:00Z'));
  for (const value of [undefined, { date: '', time: '09:00' }, { date: '2026-02-30', time: '09:00' }, { date: '2026-12-04', time: '24:00' }, { date: '2026-12-04', time: '09:60' }]) assert.ok(Number.isNaN(reminderTimestamp(value)));
  assert.equal(recordReminderKey('topic', { date: '2026-12-04', time: '09:15', message: 'Renew' }), 'topic:record:2026-12-04:09:15');
});

test('deleting a profile removes only its topics and preserves other profiles and records', () => {
  const entries = [{ id: 'vehicle' }, { id: 'vehicle-tax', assetTopic: { parentId: 'vehicle' } }, { id: 'house' }, { id: 'house-insurance', assetTopic: { parentId: 'house' } }, { id: 'document' }];
  assert.deepEqual([...assetRemovalIds(entries, 'vehicle')], ['vehicle', 'vehicle-tax']);
  assert.deepEqual([...assetRemovalIds(entries, 'vehicle-tax')], ['vehicle-tax']);
});
