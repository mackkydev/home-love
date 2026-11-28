import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';

const settings = loadTs('src/lib/medicine-settings.ts', {});
const recurrence = loadTs('src/lib/calendar-recurrence.ts', {});
const { dueFor } = loadTs('src/lib/notification-reminders.ts', { './calendar-recurrence': recurrence, './medicine-settings': settings });

test('missing times use the recipient settings while explicit times and disabled meals win', () => {
  const original = { category: 'ยาและสุขภาพ', medicine: { meals: ['เช้า', 'กลางวัน', 'เย็น'], disabledMeals: ['เย็น'], reminders: [{ meal: 'เช้า', time: '07:30', message: 'custom' }] }, stock: { quantity: 10 } };
  const result = settings.withMedicineDefaults(original, settings.readMedicineSettings({ times: { 'เช้า': '09:00', 'กลางวัน': '12:30' }, alertDays: 7 }));
  assert.deepEqual(result.medicine.reminders, [{ meal: 'เช้า', time: '07:30', message: 'custom' }, { meal: 'กลางวัน', time: '12:30', message: '' }]);
  assert.equal(result.stock.alertDays, 7);
  assert.equal(original.medicine.reminders.length, 1);
  assert.equal(original.stock.alertDays, undefined);
});

test('zero days is an explicit setting and household stock is left unchanged', () => {
  assert.equal(settings.withMedicineDefaults({ medicine: {}, stock: { alertDays: 0 } }, settings.defaultMedicineSettings).stock.alertDays, 0);
  const soap = { category: 'ของใช้ในบ้าน', stock: { quantity: 10 } };
  assert.equal(settings.withMedicineDefaults(soap, settings.defaultMedicineSettings), soap);
});

test('invalid times and warning days normalize to valid defaults', () => {
  const invalid = settings.readMedicineSettings({ times: { 'เช้า': '99:99', 'เย็น': '18:15' }, alertDays: -1 });
  assert.equal(invalid.times['เช้า'], '08:00');
  assert.equal(invalid.times['เย็น'], '18:15');
  assert.equal(invalid.alertDays, 3);
});

test('the same shared medicine alerts different recipients at their selected time', () => {
  const entry = { id: 'vitamin', name: 'Vitamin', kind: 'item', medicine: { meals: ['เช้า'] } };
  const early = settings.readMedicineSettings({ times: { 'เช้า': '07:30' } });
  const late = settings.readMedicineSettings({ times: { 'เช้า': '08:00' } });
  const now = new Date('2026-11-29T00:30:00Z');
  assert.equal(dueFor(entry, now, early).length, 1);
  assert.equal(dueFor(entry, now, late).length, 0);
  assert.equal(dueFor(entry, new Date('2026-11-29T01:00:00Z'), late).length, 1);
});

test('missing runout threshold uses defaults while a record override is respected', () => {
  const entry = { id: 'vitamin', category: 'ยาและสุขภาพ', name: 'Vitamin', kind: 'item', stock: { quantity: 6, dailyUse: 1, unit: 'tablets' } };
  const now = new Date('2026-11-29T02:00:00Z');
  assert.equal(dueFor(entry, now, settings.readMedicineSettings({ alertDays: 7 })).length, 1);
  assert.equal(dueFor({ ...entry, stock: { ...entry.stock, alertDays: 2 } }, now, settings.readMedicineSettings({ alertDays: 7 })).length, 0);
});
