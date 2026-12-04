import type { CardPresentation } from "./card-presentation";
export type AssetType = "vehicle" | "house";
export type RecordReminder = { date: string; time: string; message?: string };
export type AssetInfo = { type: AssetType; fields: { id: string; title: string; detail: string }[] };
export type AssetTopic = { parentId: string };
export type AssetRecord = {
  id: string; kind: "note"; category: string; name: string; date: string; actor: string;
  cardPresentation?: CardPresentation;
  note?: string; photo?: string; photos?: string[]; asset?: AssetInfo; assetTopic?: AssetTopic; reminder?: RecordReminder;
};

export const assetCategories = { vehicle: "ข้อมูลรถ", house: "ข้อมูลบ้าน" };
export function reminderTimestamp(reminder?: RecordReminder): number {
  if (!reminder || !/^\d{4}-\d{2}-\d{2}$/.test(reminder.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminder.time)) return NaN;
  const timestamp = Date.parse(`${reminder.date}T${reminder.time}:00+07:00`);
  return Number.isFinite(timestamp) && new Date(timestamp + 7 * 3600000).toISOString().slice(0, 10) === reminder.date ? timestamp : NaN;
}
export function recordReminderKey(id: string, reminder: RecordReminder): string {
  return `${id}:record:${reminder.date}:${reminder.time}`;
}
export function assetRemovalIds(entries: { id: string; assetTopic?: AssetTopic }[], id: string): Set<string> {
  return new Set([id, ...entries.filter(entry => entry.assetTopic?.parentId === id).map(entry => entry.id)]);
}
