"use client";
import ErrorFeedback from "./ErrorFeedback";
import PushPermissionBanner from "./PushPermissionBanner";
import ProductPricesPage, { ProductPriceEditor, ProductPriceDetail } from "./ProductPricesPage";
import { productPriceCategory, isProductPriceRecord, type ProductPriceInfo, type ProductPriceRecord } from "@/lib/product-prices";
import MemberNoticeBanner from "./MemberNoticeBanner";
import ContactPanel from "./ContactPanel";
import { useMemberMessages } from "./useMemberMessages";
import type { MemberNotice } from "@/lib/member-messages";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createPortal } from "react-dom";
import { cloud, cloudEnabled, HouseholdSyncConflict, createHouseholdInvite, createPortableBackup, getProfilePhotoUrl, isAppAdmin, joinHousehold, listHouseholdPeople, listHouseholds, openHousehold, readHousehold, renameHousehold, saveHousehold, type CloudSnapshot, type Household, type HouseholdPerson } from "@/lib/cloud";
import CloudAuth from "./CloudAuth";
import NotificationSettings from "./NotificationSettings";
import ClearReadNotificationsButton from "./ClearReadNotificationsButton";
import { useNotificationInbox } from "./useNotificationInbox";
import { usePhoneNotifications } from "./usePhoneNotifications";
import { bangkokDate } from "@/lib/notification-reminders";
import SettingsPage from "./SettingsPage";
import MediaPreview from "./MediaPreview";
import { defaultMedicineSettings, readMedicineSettings, withMedicineDefaults, type MedicineSettings } from "@/lib/medicine-settings";
import AdminPanel from "./AdminPanel";
import PinLock from "./PinLock";
import TravelPage from "./TravelPage";
import PreparationsPage from "./PreparationsPage";
import { preparationCategory, preparationRemovalIds, type PreparationInfo } from "@/lib/preparations";
import PasswordVault from "./PasswordVault";
import Icon from "./Icon";
import DropdownOptionsProvider, { useDropdownOptions } from "./DropdownOptionsProvider";
import { entryDropdownOptions, optionKey, optionLabel, uniqueOptions, type DropdownGroup } from "@/lib/dropdown-options";
import MoreMenuDrawer from "./MoreMenuDrawer";
import { useToast } from "./ToastProvider";
import { compressPhoto } from "@/lib/image-upload";
import PurchaseEditor from "./PurchaseEditor";
import ConfirmationPopup from "./ConfirmationPopup";
import { useAppStartup, useStartupLoading } from "./AppStartupGate";
import { purchaseHistory, updatePurchaseDetails, purchaseUnitPrices, type Purchase } from "@/lib/purchases";
import { datePickerPosition } from "@/lib/date-picker-position";
import { recordPerson, recordPeople } from "@/lib/record-people";
import PlacesPage, { PlaceDetail, PlaceEditor, PlaceRow } from "./PlacesPage";
import { isPlaceRecord, placesCategory, type PlaceGroup, type PlaceInfo, type PlaceRecord } from "@/lib/places";
import { currentTravelEntries, isInTrip, travelSelection, type CalendarInfo, type TravelInfo, type TravelRecord, type TravelSelection } from "@/lib/travel";
import { calendarOccursOn, calendarOccurrenceDates, calendarWeekday, calendarDateAtOrBefore, calendarHasPastOccurrence, calendarSeriesFinished, type CalendarRecurrence } from "@/lib/calendar-recurrence";

import AssetsPage, { AssetDetail, AssetEditor, AssetRow, type AssetEditorTarget } from "./AssetsPage";
import RecordReminderFields from "./RecordReminderFields";
import FinancePage from "./FinancePage";
import EmptyState from "./EmptyState";
import NotesPage, {NoteEditor,NoteDetail} from "./NotesPage";
import {notesCategory,type NoteRecord} from "@/lib/notes";
import TransferPage, {TransferEditor,TransferDetail,TransferRow} from "./TransferPage";
import {transferCategory,transferDuplicate,type TransferInfo,type TransferRecord} from "@/lib/transfers";
import {usePrivateTransfers} from "./usePrivateTransfers";
import RecordListCard, { RecordPeopleProvider } from "./RecordListCard";
import RecordAppearance, { IconPicker } from "./RecordAppearance";
import type { CardPresentation } from "@/lib/card-presentation";
import { categoryDeletionState, renameCategoryRecords } from "@/lib/custom-categories";
import { assetCategories, assetRemovalIds, reminderTimestamp, recordReminderKey, type AssetInfo, type AssetTopic, type AssetRecord, type RecordReminder } from "@/lib/household-assets";

type Tab = "product-prices" | "notes" | "transfers" | "vehicles" | "houses" | "preparations" | "home" | "items" | "services" | "calendar" | "travel" | "vault" | "places" | "history" | "settings";
type AppTheme = "light" | "dark" | "system";
type Accent = "blue" | "violet" | "green" | "rose" | "pink" | "gray" | "gold" | "custom";
type PaletteMode = "normal" | "pastel";
type Language = "th" | "en";
type InstallPlatform = "ios" | "android" | null;
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Payment = { paidAt: string; startAt: string; amount: number; quantity: number; carriedQuantity?: number; note?: string };
type ServiceAutoUse = { amount: number; everyDays: number; anchorDate: string; baseRemaining: number };
type Attachment = { name: string; data: string; type: string };
type PackagingInfo = { baseUnit: string; innerUnit: string; unitsPerInner: number; outerUnit?: string; innersPerOuter?: number };
type ShoppingInfo = { linkedEntryId?: string; targetCategory: string; dueDate: string; quantity: number; unit: string; completedAt?: string };
type InAppAlert = { key: string; entryId: string; occurrenceDate?: string; kind: "record" | "stock" | "medicine" | "appointment" | "contract" | "shopping"; title: string; body: string; occurredAt: number };
type Entry = {
  id: string;
  name: string;
  category: string;
  kind: "item" | "service" | "note" | "calendar" | "shopping" | "place" | "preparation";
  transaction?: "income" | "expense";
  price?: number;
  remaining?: number;
  total?: number;
  unit?: string;
  date: string;
  actor: string;
  note?: string;
  store?: string;
  forPerson?: string;
  medicine?: MedicineInstructions;
  photo?: string;
  photos?: string[];
  attachments?: Attachment[];
  progressStyle?: "bar" | "circle";
  stock?: StockInfo;
  paidDate?: string;
  startDate?: string;
  payments?: Payment[];
  events?: { at: string; actor: string; action: string }[];
  serviceAuto?: ServiceAutoUse;
  purchases?: Purchase[];
  productPrice?: ProductPriceInfo;
  preparation?: PreparationInfo;
  calendar?: CalendarInfo;
  travel?: TravelInfo;
  place?: PlaceInfo;
  shopping?: ShoppingInfo;
  transfer?: TransferInfo;
  cardPresentation?: CardPresentation;
  packaging?: PackagingInfo;
  asset?: AssetInfo;
  assetTopic?: AssetTopic;
  reminder?: RecordReminder;
};
type MedicineInstructions = { meals: string[]; foodTiming: string; frequencyHours: string; dose: string; doseUnit: string; details: string; purpose?: string; reminders?: { meal: string; time: string; message: string }[]; recipientIds?: string[]; disabledMeals?: string[] };
type StockInfo = { quantity: number; dailyUse: number; unit: string; alertDays?: number; autoDeduct?: boolean; updatedAt?: string; events?: { at: string; amount: number; actor: string }[] };

function isPastAppointment(entry: Entry): boolean {
  if (entry.kind !== "calendar" || entry.calendar?.type !== "appointment" || !entry.calendar.start) return false;
  return calendarSeriesFinished(entry.calendar);
}

function isPastOccurrence(entry: Entry, date: string): boolean {
  return entry.calendar?.type === "appointment" && calendarDateAtOrBefore(date, entry.calendar.time);
}

function calendarEntryOccursOn(entry: Entry, date: string): boolean {
  const calendar = entry.calendar;
  return Boolean(calendar && (calendar.type === "appointment" ? calendarOccursOn(calendar, date) : calendar.start === date || calendar.end === date));
}

function recurrenceLabel(repeat: CalendarRecurrence | undefined, language: Language): string {
  if (!repeat) return language === "en" ? "Does not repeat" : "ไม่ทำซ้ำ";
  const n = Math.max(1, repeat.interval || 1);
  const unit = repeat.frequency === "daily" ? ["วัน", "day"] : repeat.frequency === "weekly" ? ["สัปดาห์", "week"] : repeat.frequency === "monthly" ? ["เดือน", "month"] : ["ปี", "year"];
  let label = language === "en" ? `Every ${n} ${unit[1]}${n > 1 ? "s" : ""}` : `ทุก ${n} ${unit[0]}`;
  if (repeat.frequency === "weekly") {
    const days = language === "en" ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"];
    label += ` · ${(repeat.weekdays ?? []).map((day) => days[day]).filter(Boolean).join(", ")}`;
  }
  if (repeat.frequency === "monthly" && repeat.monthlyDay) label += repeat.monthlyDay === "last" ? (language === "en" ? " · Last day" : " · วันสุดท้าย") : ` · ${language === "en" ? "day" : "วันที่"} ${repeat.monthlyDay}`;
  if (repeat.until) label += ` · ${language === "en" ? "until" : "ถึง"} ${dateLabel(repeat.until, language)}`;
  return label;
}

function safeLocationUrl(value?: string): string | null {
  if (!value) return null;
  try { const url = new URL(value.trim()); return url.protocol === "https:" || url.protocol === "http:" ? url.href : null; }
  catch { return null; }
}

function scheduledAlerts(entries: Entry[], nowMs: number, language: Language, userId: string): InAppAlert[] {
  if (!nowMs) return [];
  const midnight = Date.parse(`${bangkokDate(nowMs)}T00:00:00+07:00`);
  const dateAt = (offsetDays: number) => bangkokDate(midnight + offsetDays * 86_400_000);
  const oldest = nowMs - 14 * 86_400_000;
  const result: InAppAlert[] = [];
  for (const entry of currentTravelEntries(entries)) {
    if (entry.reminder) {
      const occurredAt = reminderTimestamp(entry.reminder);
      if (Number.isFinite(occurredAt) && occurredAt >= oldest && occurredAt <= nowMs) result.push({ key: recordReminderKey(entry.id, entry.reminder), entryId: entry.id, kind: "record", title: entry.name, body: entry.reminder.message || (language === "en" ? "Scheduled reminder" : "ถึงวันแจ้งเตือนที่กำหนด"), occurredAt });
    }
    for (const reminder of entry.medicine?.reminders ?? []) {
      if (entry.medicine?.recipientIds && !entry.medicine.recipientIds.includes(userId)) continue;
      if (!/^\d{2}:\d{2}$/.test(reminder.time)) continue;
      for (let offset = -14; offset <= 0; offset += 1) {
        const date = dateAt(offset);
        const occurredAt = new Date(`${date}T${reminder.time}:00+07:00`).getTime();
        if (occurredAt < oldest || occurredAt > nowMs) continue;
        result.push({ key: `${entry.id}:medicine:${reminder.meal}:${date}`, entryId: entry.id, kind: "medicine", title: language === "en" ? `Medicine: ${entry.name}` : `ถึงเวลากิน: ${entry.name}`, body: reminder.message || (language === "en" ? `${reminder.meal} reminder` : `เวลากินยา ${reminder.meal}`), occurredAt });
      }
    }
    if (entry.kind !== "calendar" || !entry.calendar) continue;
    const event = entry.calendar;
    if (event.recipientIds && !event.recipientIds.includes(userId)) continue;
    const dates = event.type === "contract" ? [event.end || event.start] : calendarOccurrenceDates(event, dateAt(-14), dateAt(7));
    for (const date of dates) {
      const occurredAt = new Date(`${date}T${event.time || "09:00"}:00+07:00`).getTime() - Math.max(0, event.remindMinutes || 0) * 60_000;
      if (!Number.isFinite(occurredAt) || occurredAt < oldest || occurredAt > nowMs) continue;
      result.push({ key: `${entry.id}:calendar:${date}:${event.time}`, entryId: entry.id, occurrenceDate: date, kind: event.type, title: entry.name, body: event.message || (entry.travel ? language === "en" ? "Travel reminder" : "แจ้งเตือนแผนเดินทาง" : event.type === "contract" ? language === "en" ? "Contract ending" : "สัญญากำลังสิ้นสุด" : language === "en" ? "Appointment reminder" : "แจ้งเตือนนัดหมาย"), occurredAt });
    }
  }
  return result;
}

const initialEntries: Entry[] = [
  { id: "a1", name: "วิตามินซี 1000 มก.", category: "ยาและสุขภาพ", kind: "item", price: 289, date: "2026-10-08", actor: "แม่", forPerson: "แม่", store: "ร้านขายยาใกล้บ้าน" },
  { id: "a2", name: "ซักผ้า 10 ครั้ง", category: "บริการ", kind: "service", price: 450, remaining: 7, total: 10, unit: "ครั้ง", date: "2026-10-02", paidDate: "2026-10-02", startDate: "2026-10-03", payments: [{ paidAt: "2026-10-02", startAt: "2026-10-03", amount: 450, quantity: 10 }], actor: "พ่อ", events: [{ at: "2026-10-08", actor: "แม่", action: "ใช้บริการ 1 ครั้ง" }, { at: "2026-10-06", actor: "พ่อ", action: "ใช้บริการ 1 ครั้ง" }, { at: "2026-10-03", actor: "แม่", action: "ใช้บริการ 1 ครั้ง" }] },
  { id: "a3", name: "น้ำยาล้างจาน", category: "ของใช้ในบ้าน", kind: "item", price: 79, date: "2026-10-01", actor: "แม่", forPerson: "ส่วนกลาง", store: "ซูเปอร์มาร์เก็ต", note: "แพ็กคู่" },
  { id: "a4", name: "ล้างแอร์ 2 เครื่อง", category: "บริการ", kind: "service", price: 1200, remaining: 1, total: 2, unit: "เครื่อง", date: "2026-09-24", paidDate: "2026-09-22", startDate: "2026-09-24", payments: [{ paidAt: "2026-09-22", startAt: "2026-09-24", amount: 1200, quantity: 2 }], actor: "พ่อ", events: [{ at: "2026-10-04", actor: "พ่อ", action: "ใช้บริการ 1 เครื่อง" }] },
  { id: "a5", name: "ประกันเครื่องซักผ้า", category: "เอกสาร", kind: "note", date: "2026-09-20", actor: "พ่อ", note: "หมดอายุ 20 ก.ย. 2570" },
];

const categories = [
  { name: "ทั้งหมด", icon: "grid", color: "blue" },
  { name: "ยาและสุขภาพ", icon: "pill", color: "rose" },
  { name: preparationCategory, icon: "checklist", color: "teal" },
  { name: "ของใช้ในบ้าน", icon: "home", color: "amber" },
  { name: "รายรับ-รายจ่าย", icon: "wallet", color: "teal" },
  { name: productPriceCategory, icon: "tag", color: "teal" },
  { name: transferCategory, icon: "transfer", color: "teal" },
  { name: "บริการ", icon: "spark", color: "violet" },
  { name: placesCategory, icon: "star", color: "amber" },
  { name: "บันทึกแจ้งเตือน", icon: "calendar", color: "violet" },
  { name: "รายการที่ต้องซื้อ", icon: "cart", color: "amber" },
  { name: "เอกสาร", icon: "file", color: "teal" },
  { name: notesCategory, icon: "file", color: "amber" },
  { name: assetCategories.vehicle, icon: "car", color: "blue" },
  { name: assetCategories.house, icon: "home", color: "rose" },
];

function HomePriorityPanel({ tone, icon, title, count, moreLabel, onMore }: {
  tone: "shopping" | "stock"; icon: string; title: string; count: number;
  moreLabel: string; onMore: () => void;
}) {
  return <section className={`home-priority-panel ${tone}${tone === "stock" && count > 0 ? " has-low-stock" : ""}`}>
    <header className="home-priority-heading">
      <span className="home-priority-icon"><Icon name={icon} size={21}/></span>
      <h2>{title}</h2>
    </header>
    <footer className="home-priority-footer"><button type="button" className="home-priority-more" onClick={onMore}>{moreLabel}<Icon name="arrow" size={16}/></button><span className="home-priority-count">{count}</span></footer>
  </section>;
}

function LowStockRow({ entry, pending, language, onOpen, onShopping }: {
  entry: Entry; pending?: Entry; language: Language; onOpen: () => void; onShopping: () => void;
}) {
  const en = language === "en";
  const runout = stockRunoutDate(entry.stock);
  return <RecordListCard entry={entry} title={entry.name} icon="package" owner={entry.forPerson} category={en ? "Running low" : "กำลังจะหมด"} lines={[{icon:"package",text:(en ? "Left " : "เหลือ ") + currency(stockRemaining(entry.stock!)) + " " + entry.stock?.unit}, {icon:"calendar",text:(en ? "Usable until " : "ใช้งานได้ถึง ") + (runout ? dateLabel(runout,language) : en ? "Unknown" : "ไม่ทราบ")}]} language={language} onOpen={onOpen}><button type="button" className="consume-button add-shopping-button" onClick={onShopping}><Icon name="cart" size={16}/>{pending ? en ? "On list" : "อยู่ในรายการ" : en ? "Add to list" : "เพิ่มรายการซื้อ"}</button></RecordListCard>;
}

function RecordFormHeading({ icon, title, description }: { icon: string; title: string; description?: string }) {
  return <div className="record-form-heading">
    <span><Icon name={icon} size={17}/></span>
    <div><h3>{title}</h3>{description && <p>{description}</p>}</div>
  </div>;
}

function today() { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
function currency(value = 0) { return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(value); }
function dateLabel(value: string, language: Language = "th") { return new Date(`${value}T00:00:00`).toLocaleDateString(language === "en" ? "en-GB" : "th-TH", { day: "numeric", month: "short", year: "numeric" }); }
function isMedicineCategory(category: string) { return /ยา|สุขภาพ|อาหารเสริม/.test(category); }
function isMedicineEntry(category: string, name: string) { return isMedicineCategory(category) || /(^|\s)(ยา|วิตามิน|อาหารเสริม)|supplement|medicine/i.test(name); }
function isIncomeEntry(entry: Pick<Entry, "category" | "transaction">) { return entry.transaction === "income" || entry.category === "รายรับ"; }
function isFinanceCategory(category: string) { return ["การเงิน", "รายรับ-รายจ่าย", "รายรับ", "รายจ่าย", "รายจ่ายในครัวเรือน"].includes(category); }
function isFinanceRecord(entry: Entry) { return (Boolean(entry.transfer) && entry.transfer?.direction !== "internal") || entry.kind === "item" && (isIncomeEntry(entry) || isFinanceCategory(entry.category) && !entry.purchases?.length); }
function categoryIconStyle(color?: string) { return color && /^#[a-f0-9]{6}$/i.test(color) ? {color, backgroundColor: `color-mix(in srgb,${color} 11%,var(--surface))`} : undefined; }
function categoryLabel(category: string, language: Language) {
  if (category === "การเงิน" || category === "รายรับ-รายจ่าย") return language === "en" ? "Income & expenses" : "รายรับ-รายจ่าย";
  if(category===productPriceCategory)return language==="en"?"Product prices":productPriceCategory;
  if(category===notesCategory)return language==="en"?"Notes":notesCategory;
  if (language === "th") return category;
  return ({ [transferCategory]: "Transfers", [preparationCategory]: "Things to prepare", "ทั้งหมด": "All", "ยาและสุขภาพ": "Health & medicine", "ของใช้ในบ้าน": "Household items", "รายรับ-รายจ่าย": "Finance", "รายรับ": "Income", "รายจ่าย": "Expenses", "รายจ่ายในครัวเรือน": "Expenses", "บริการ": "Services", "เอกสาร": "Documents", "ข้อมูลรถ": "Vehicles", "ข้อมูลบ้าน": "House information", [placesCategory]: "Starred places", "บันทึกแจ้งเตือน": "Calendar", "รายการที่ต้องซื้อ": "Shopping list", "อื่น ๆ": "Other" } as Record<string, string>)[category] ?? category;
}
function elapsedDays(from: string) { const result = Math.floor((Date.parse(`${today()}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000); return Number.isFinite(result) ? Math.max(0, result) : 0; }
function stockRemaining(stock: StockInfo) { const elapsed = stock.autoDeduct === false || !stock.updatedAt ? 0 : elapsedDays(stock.updatedAt); return Math.max(0, stock.quantity - stock.dailyUse * elapsed); }
function stockDaysLeft(stock?: StockInfo) { return stock && stock.dailyUse > 0 ? Math.ceil(stockRemaining(stock) / stock.dailyUse) : null; }
function addCalendarDays(value: string, days: number) { const date = new Date(`${value}T00:00:00Z`); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10); }
function stockRunoutDate(stock?: StockInfo) { return stock && stock.dailyUse > 0 ? addCalendarDays(today(), Math.ceil(stockRemaining(stock) / stock.dailyUse)) : null; }
function packagingForEntry(entry?: Entry): PackagingInfo | undefined {
  if (!entry) return undefined;
  if (entry.packaging) return entry.packaging;
  if (!isMedicineEntry(entry.category, entry.name)) return undefined;
  return { baseUnit: entry.stock?.unit || "เม็ด", innerUnit: "แผง", unitsPerInner: 10, outerUnit: "กล่อง", innersPerOuter: 6 };
}
function packagingStockAmount(entry: Entry | undefined, quantity: number, unit: string): number | null {
  const packaging = packagingForEntry(entry);
  if (!packaging || !Number.isFinite(quantity) || quantity < 0) return null;
  if (unit === packaging.baseUnit) return quantity;
  if (unit === packaging.innerUnit) return quantity * packaging.unitsPerInner;
  if (packaging.outerUnit && unit === packaging.outerUnit) return quantity * packaging.unitsPerInner * Math.max(1, packaging.innersPerOuter ?? 1);
  return null;
}
function stockFromForm(form: { stockQuantity: string; stockDailyUse: string; stockUnit: string; alertDays: string; stockAutoDeduct: boolean }, events: StockInfo["events"] = []): StockInfo { return { quantity: Math.max(0, Number(form.stockQuantity) || 0), dailyUse: Math.max(0.01, Number(form.stockDailyUse) || 0.01), unit: form.stockUnit, alertDays: form.alertDays.trim() === "" ? undefined : Math.max(0, Number(form.alertDays) || 0), autoDeduct: form.stockAutoDeduct, updatedAt: today(), events }; }
function autoServiceUsed(entry: Entry) { const auto = entry.serviceAuto; if (!auto || auto.everyDays < 1 || auto.amount <= 0) return 0; return Math.min(auto.baseRemaining, Math.floor(elapsedDays(auto.anchorDate) / auto.everyDays) * auto.amount); }
function serviceRemaining(entry: Entry) { return entry.serviceAuto ? Math.max(0, entry.serviceAuto.baseRemaining - autoServiceUsed(entry)) : Math.max(0, entry.remaining ?? 0); }
function servicePayments(entry: Entry): Payment[] {
  return entry.payments?.length ? entry.payments : [{ paidAt: entry.paidDate ?? entry.date, startAt: entry.startDate ?? entry.date, amount: entry.price ?? 0, quantity: entry.total ?? 0 }];
}
function startServiceRound(entry: Entry, payment: Payment): Entry {
  const carriedQuantity = serviceRemaining(entry);
  const total = payment.quantity + carriedQuantity;
  const auto = entry.serviceAuto;
  return {
    ...entry,
    total,
    remaining: total,
    date: payment.startAt,
    startDate: payment.startAt,
    paidDate: payment.paidAt,
    price: (entry.price ?? 0) + payment.amount,
    payments: [...servicePayments(entry), { ...payment, carriedQuantity }],
    serviceAuto: auto && { ...auto, anchorDate: payment.startAt > today() ? payment.startAt : today(), baseRemaining: total },
    events: auto ? [...serviceAutoHistory(entry), ...(entry.events ?? [])] : entry.events,
  };
}
function serviceAutoHistory(entry: Entry) { const auto = entry.serviceAuto; if (!auto || auto.amount <= 0) return []; const latestCycle = Math.min(Math.floor(elapsedDays(auto.anchorDate) / auto.everyDays), Math.ceil(auto.baseRemaining / auto.amount)); const count = Math.min(30, latestCycle); return Array.from({ length: count }, (_, index) => { const cycle = latestCycle - index; const at = addCalendarDays(auto.anchorDate, cycle * auto.everyDays); const amount = Math.min(auto.amount, Math.max(0, auto.baseRemaining - (cycle - 1) * auto.amount)); return { at, actor: "อัตโนมัติ", action: `หักอัตโนมัติ ${amount} ${entry.unit ?? "ครั้ง"}` }; }); }
function stockRunoutLabel(days: number, language: Language, runoutDate?: string | null) {
  const relative = days <= 0 ? (language === "en" ? "Estimated to be empty" : "คาดว่าหมดแล้ว") : days === 1 ? (language === "en" ? "Estimated to run out tomorrow" : "คาดว่าจะหมดพรุ่งนี้") : language === "en" ? `Estimated to run out in ${days} days` : `คาดว่าจะหมดในอีก ${days} วัน`;
  return runoutDate ? `${relative} · ${dateLabel(runoutDate, language)}` : relative;
}
function adjustHex(hex: string, amount: number) { const value = hex.replace("#", ""); if (!/^[0-9a-f]{6}$/i.test(value)) return "#244fe0"; const channels = [0, 2, 4].map((index) => Math.max(0, Math.min(255, parseInt(value.slice(index, index + 2), 16) + amount))); return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`; }
function hasMedicineInstructions(form: { medMeals: string[]; medFoodTiming: string; medFrequencyHours: string; medDose: string; medDetails: string; medPurpose: string; medReminders: MedicineInstructions["reminders"] }) { return form.medMeals.length > 0 || Boolean(form.medFoodTiming || form.medFrequencyHours || form.medDose || form.medDetails.trim() || form.medPurpose.trim() || form.medReminders?.length); }
function medicineFromForm(form: { medMeals: string[]; medFoodTiming: string; medFrequencyHours: string; medDose: string; medDoseUnit: string; medDetails: string; medPurpose: string; medReminders: MedicineInstructions["reminders"] }): MedicineInstructions {
  return { meals: form.medMeals, foodTiming: form.medFoodTiming, frequencyHours: form.medFrequencyHours, dose: form.medDose, doseUnit: form.medDoseUnit, details: form.medDetails.trim(), purpose: form.medPurpose.trim() || undefined, reminders: form.medReminders, disabledMeals: form.medMeals.filter((meal) => !form.medReminders?.some((reminder) => reminder.meal === meal)) };
}
async function documentAttachment(file: File): Promise<Attachment> {
  if (file.type.startsWith("image/")) return { name: file.name || "photo.jpg", data: await compressPhoto(file), type: "image/jpeg" };
  if (file.size > 1024 * 1024) throw new Error("ไฟล์ใหญ่เกิน 1 MB");
  return { name: file.name, data: await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(file); }), type: file.type || "application/octet-stream" };
}

async function withHouseholdTimeout<T>(task: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([task, new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error("โหลดข้อมูลบ้านใช้เวลานานเกินไป กรุณาลองอีกครั้ง")), 25_000);
    })]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("home");
  const [showMore, setShowMore] = useState(false);
  const [assetEditor, setAssetEditor] = useState<AssetEditorTarget | null>(null);
  const [newCategoryIcon, setNewCategoryIcon] = useState("tag");
  const [newCategoryColor,setNewCategoryColor]=useState("#3565f6");
  const [transferEditor,setTransferEditor]=useState<{entry?:TransferRecord;householdId:string;scope:string}|null>(null);
  const [chooseCategoryFirst,setChooseCategoryFirst]=useState(false);
  const [priceEditor,setPriceEditor]=useState<{entry?:ProductPriceRecord;scope:string}|null>(null);
  const [noteEditor,setNoteEditor]=useState<{entry?:NoteRecord;scope:string}|null>(null);
  const [editingCategory,setEditingCategory]=useState<{name:string;householdId:string}|null>(null);
  const [categoryDeleteTarget, setCategoryDeleteTarget] = useState<{ name: string; householdId: string } | null>(null);
  const [categoryDeletionBusy, setCategoryDeletionBusy] = useState(false);
  const [documentReminder, setDocumentReminder] = useState<RecordReminder | undefined>();
  const [placeEditor, setPlaceEditor] = useState<{ entry?: PlaceRecord; group?: PlaceGroup; householdId: string } | null>(null);
  const [travelTarget, setTravelTarget] = useState<TravelSelection | null>(null);
  const [calendarFocusDate, setCalendarFocusDate] = useState<string | null>(null);
  const [entries, setEntries] = useState<Entry[]>(initialEntries);
  const savedDropdownOptions = useMemo(() => entryDropdownOptions(entries), [entries]);
  const [ready, setReady] = useState(false);
  const [authStatus, setAuthStatus] = useState<"checking" | "signed-out" | "signed-in">(cloudEnabled ? "checking" : "signed-in");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudError, setCloudError] = useState("");
  const [cloudSaving, setCloudSaving] = useState(false);
  const [pendingLocalImport, setPendingLocalImport] = useState<{ entries: Entry[]; categories: { name: string; icon: string; color: string }[] } | null>(null);
  const [householdId, setHouseholdId] = useState("");
  const [defaultHouseholdId, setDefaultHouseholdId] = useState("");
  const [households, setHouseholds] = useState<Household[]>([]);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [appAdmin, setAppAdmin] = useState(false);
  const [deviceLocked, setDeviceLocked] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [householdBusy, setHouseholdBusy] = useState(false);
  const [householdError, setHouseholdError] = useState("");
  const cloudSnapshot = useRef<CloudSnapshot<Entry> | null>(null);
  const cloudQueue = useRef<Promise<void>>(Promise.resolve());
  const activeHouseholdRef = useRef("");
  const switchingHouseholdRef = useRef(false);
  const loadedUser = useRef("");
  const [signedInUserId, setSignedInUserId] = useState("");
  const transferScope=`${signedInUserId||"local"}:${householdId||"local"}`;
  const privateStore=usePrivateTransfers(transferScope);
  const privateTransfers: Entry[]=privateStore.records;
  const editorOpenRef = useRef(false);
  const childEditorOpenRef = useRef(false);
  const latestView = useRef<{ entries: Entry[]; categories: CloudSnapshot<Entry>['categories'] } | null>(null);
  const householdEpoch = useRef(0);
  const syncLanguage = useRef<string>('th');
  const remoteRefreshRunningRef = useRef(false);
  const remoteRefreshPendingRef = useRef(false);

  const mediaPickerOpen = useRef(false);
  const filterChipsRef = useRef<HTMLDivElement>(null);
  const [todayValue, setTodayValue] = useState("2026-10-09");
  const [hour, setHour] = useState(12);
  const [modal, setModal] = useState<"item" | "service" | "note" | "category" | "edit" | "renew" | "purchase" | null>(null);
  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Entry | null>(null);
  const [deletePastAppointmentsOpen, setDeletePastAppointmentsOpen] = useState(false);
  const [deleteOccurrenceTarget, setDeleteOccurrenceTarget] = useState<{ entry: Entry; date: string } | null>(null);
  const [calendarEditId, setCalendarEditId] = useState<string | null>(null);
  const [calendarAddRequest, setCalendarAddRequest] = useState(0);
  const [photoDeleteTarget, setPhotoDeleteTarget] = useState<{ kind: "form"; index: number } | { kind: "attachment"; index: number } | { kind: "entry"; entryId: string; index: number } | null>(null);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [selectedOccurrenceDate, setSelectedOccurrenceDate] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [extraCategories, setExtraCategories] = useState<{ name: string; icon: string; color: string }[]>([]);
  const [search, setSearch] = useState("");
  const [userDisplayName, setUserDisplayName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [medicineSettings, setMedicineSettings] = useState<MedicineSettings>(defaultMedicineSettings);
  const [notificationPreferences, setNotificationPreferences] = useState<Record<string, boolean>>({});
  const [category, setCategory] = useState("ทั้งหมด");
  const [endingSoon, setEndingSoon] = useState(false);
  const [personFilter, setPersonFilter] = useState<string | null>(null);
  const setNotice = useToast();
  const [recordPresentation, setRecordPresentation] = useState<CardPresentation | undefined>(undefined);
  const [form, setForm] = useState({ name: "", category: "ของใช้ในบ้าน", transaction: "expense" as "income" | "expense", price: "", purchaseQuantity: "1", purchaseUnit: "ชิ้น", stockAddedQuantity: "", total: "", unit: "ครั้ง", note: "", store: "", forPerson: "", paidDate: "", startDate: "", medMeals: [] as string[], medFoodTiming: "", medFrequencyHours: "", medDose: "", medDoseUnit: "เม็ด", medDetails: "", medPurpose: "", packageBaseUnit: "เม็ด", packageInnerUnit: "แผง", packageUnitsPerInner: "10", packageOuterUnit: "กล่อง", packageInnersPerOuter: "6", medReminders: [] as NonNullable<MedicineInstructions["reminders"]>, useReminders: false, photos: [] as string[], attachments: [] as Attachment[], trackStock: false, stockQuantity: "", stockDailyUse: "", stockUnit: "เม็ด", stockAutoDeduct: false, alertDays: "3", serviceAutoDeduct: false, serviceAutoAmount: "1", serviceAutoEveryDays: "1" });
  const [purchaseEditTarget, setPurchaseEditTarget] = useState<{ entryId: string; purchaseId: string } | null>(null);
  const [shoppingDialog, setShoppingDialog] = useState<"add" | "edit" | null>(null);
  const [shoppingTargetId, setShoppingTargetId] = useState("");
  const [shoppingForm, setShoppingForm] = useState({ name: "", linkedEntryId: "", targetCategory: "ของใช้ในบ้าน", dueDate: "", quantity: "1", unit: "ชิ้น", store: "", price: "", date: "", note: "", stockAddedQuantity: "" });
  const [shoppingView, setShoppingView] = useState<"pending" | "completed">("pending");
  const [shoppingHistorySearch, setShoppingHistorySearch] = useState("");
  const [shoppingHistoryDate, setShoppingHistoryDate] = useState("");
  const [householdPeople, setHouseholdPeople] = useState<HouseholdPerson[]>([]);
  const [householdPeopleError, setHouseholdPeopleError] = useState("");
  const [medicineRecipientMode, setMedicineRecipientMode] = useState<"all" | "selected">("all");
  const [medicineRecipientIds, setMedicineRecipientIds] = useState<string[]>([]);
  const [showAlerts, setShowAlerts] = useState(false);
  const [notificationNow, setNotificationNow] = useState(0);

  const [theme, setTheme] = useState<AppTheme>("light");
  const [systemDark, setSystemDark] = useState(false);
  const [accent, setAccent] = useState<Accent>("blue");
  const [paletteMode, setPaletteMode] = useState<PaletteMode>("normal");
  const [customColor, setCustomColor] = useState("#3565f6");
  const [language, setLanguage] = useState<Language>("th");
  const notificationInbox = useNotificationInbox(signedInUserId, householdId, ready, language);
  const { read: readAlertKeys, dismissed: dismissedAlertKeys, markRead: markAlertsRead } = notificationInbox;
  const phoneNotifications = usePhoneNotifications(signedInUserId, ready, language === "en", setNotice);
  const { permission: notificationPermission, pushReady, enablePush } = phoneNotifications;
  const [installPlatform, setInstallPlatform] = useState<InstallPlatform>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const startup = useAppStartup();
  const memberMessages = useMemberMessages(signedInUserId);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactThread, setContactThread] = useState("");
  const openStartupUpdate = startup?.openUpdate;
  const openMemberNotice = async (notice: MemberNotice) => {
    if (!await memberMessages.markRead(notice.id)) return;
    setShowAlerts(false);
    if (notice.kind === "update") { void navigator.serviceWorker?.getRegistration().then(registration => registration?.update()).catch(() => undefined); startup?.openUpdate(); }
    else if (notice.thread_id) { setContactThread(notice.thread_id); setContactOpen(true); }
  };
  const clearAllRead = async () => {
    try { await memberMessages.clearRead(); await notificationInbox.clearRead(); }
    catch (error) { setNotice(error, "error"); }
  };
  useEffect(() => {
    const initial = setTimeout(() => {
    if (!signedInUserId) { setContactOpen(false); setContactThread(""); return; }
    const url = new URL(window.location.href);
    const thread = url.searchParams.get("contact");
    if (thread && /^[0-9a-f-]{36}$/i.test(thread)) { setContactThread(thread); setContactOpen(true); }
    if (url.searchParams.get("appUpdate") === "1") openStartupUpdate?.();
    if (thread || url.searchParams.has("appUpdate")) { url.searchParams.delete("contact"); url.searchParams.delete("appUpdate"); window.history.replaceState(null, "", url); }
    }, 0);
    return () => clearTimeout(initial);
  }, [signedInUserId, openStartupUpdate]);
  const appUpdateReady = startup?.updateReady ?? false;
  const updateToastShown = useRef(false);
  useStartupLoading(!ready, language);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    const ios = /iPad|iPhone|iPod/i.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    const android = /Android/i.test(navigator.userAgent);
    const mobileOrTablet = ios || android || navigator.maxTouchPoints > 0 && window.innerWidth <= 1024;
    if (standalone) { localStorage.setItem("home-love-pwa-installed", "1"); return; }
    if (localStorage.getItem("home-love-pwa-installed") === "1" || !mobileOrTablet || sessionStorage.getItem("home-love-install-dismissed") === "1") return;
    setInstallPlatform(ios ? "ios" : android ? "android" : null);
    setShowInstallBanner(true);
    const beforeInstall = (event: Event) => { event.preventDefault(); setInstallPrompt(event as BeforeInstallPromptEvent); setShowInstallBanner(true); };
    const installed = () => { localStorage.setItem("home-love-pwa-installed", "1"); setShowInstallBanner(false); setShowInstallGuide(false); setInstallPrompt(null); };
    window.addEventListener("beforeinstallprompt", beforeInstall);
    window.addEventListener("appinstalled", installed);
    return () => { window.removeEventListener("beforeinstallprompt", beforeInstall); window.removeEventListener("appinstalled", installed); };
  }, []);

  useEffect(() => {
    setTodayValue(today());
    setHour(new Date().getHours());
    const saved = localStorage.getItem("baanjai-entries-v1");
    const savedCategories = localStorage.getItem("baanjai-categories-v1");
    const savedTheme = localStorage.getItem("baanjai-theme") as AppTheme | null;
    const savedAccent = localStorage.getItem("baanjai-accent") as Accent | null;
    const savedPalette = localStorage.getItem("baanjai-palette") as PaletteMode | null;
    const savedCustomColor = localStorage.getItem("baanjai-custom-color");
    const savedLanguage = localStorage.getItem("baanjai-language") as Language | null;
    if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") setTheme(savedTheme);
    if (["blue", "violet", "green", "rose", "pink", "gray", "gold", "custom"].includes(savedAccent ?? "")) setAccent(savedAccent!);
    if (savedPalette === "normal" || savedPalette === "pastel") setPaletteMode(savedPalette);
    if (savedCustomColor && /^#[0-9a-f]{6}$/i.test(savedCustomColor)) setCustomColor(savedCustomColor);
    if (savedLanguage === "th" || savedLanguage === "en") setLanguage(savedLanguage);
    if (!cloudEnabled && savedCategories) { try { setExtraCategories(JSON.parse(savedCategories) as { name: string; icon: string; color: string }[]); } catch { localStorage.removeItem("baanjai-categories-v1"); } }
    if (!cloudEnabled && saved) {
      try { setEntries(JSON.parse(saved) as Entry[]); } catch { localStorage.removeItem("baanjai-entries-v1"); }
    }
    if (!cloudEnabled) { try { setMedicineSettings(readMedicineSettings(JSON.parse(localStorage.getItem("home-love-medicine-settings") || "null"))); setNotificationPreferences(JSON.parse(localStorage.getItem("home-love-notification-preferences") || "{}")); } catch { /* Use defaults if local settings are invalid. */ } }
    setReady(true);
  }, []);
  useEffect(() => { const media = window.matchMedia("(prefers-color-scheme: dark)"); const updateSystemTheme = () => setSystemDark(media.matches); updateSystemTheme(); media.addEventListener("change", updateSystemTheme); return () => media.removeEventListener("change", updateSystemTheme); }, []);
  useEffect(() => { if (!ready) return; const root = document.documentElement; root.dataset.theme = theme === "system" ? (systemDark ? "dark" : "light") : theme; root.dataset.accent = accent; root.dataset.palette = paletteMode; root.lang = language === "th" ? "th" : "en"; if (accent === "custom") { root.style.setProperty("--blue", customColor); root.style.setProperty("--blue-dark", adjustHex(customColor, -35)); } else { root.style.removeProperty("--blue"); root.style.removeProperty("--blue-dark"); } document.querySelector('meta[name="theme-color"]')?.setAttribute("content", root.dataset.theme === "dark" ? "#151f35" : getComputedStyle(root).getPropertyValue("--blue").trim() || "#3565f6"); if (ready) { localStorage.setItem("baanjai-theme", theme); localStorage.setItem("baanjai-accent", accent); localStorage.setItem("baanjai-palette", paletteMode); localStorage.setItem("baanjai-custom-color", customColor); localStorage.setItem("baanjai-language", language); } }, [theme, systemDark, accent, paletteMode, customColor, language, ready]);
  useEffect(() => { const timer = setInterval(() => { setTodayValue(today()); setHour(new Date().getHours()); }, 60_000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const container = filterChipsRef.current;
      const selected = container?.querySelector<HTMLElement>(".filter-chip.selected");
      if (!container || !selected) return;
      container.scrollTo({ left: selected.offsetLeft - (container.clientWidth - selected.offsetWidth) / 2, behavior: "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [category, endingSoon, tab]);
  useEffect(() => {
    const installed = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const orientation = screen.orientation as ScreenOrientation & { lock?: (value: string) => Promise<void> };
    if (installed && typeof orientation?.lock === "function") void orientation.lock("portrait-primary").catch(() => undefined);
  }, []);
  useEffect(() => { if (!ready || cloudEnabled) return; try { localStorage.setItem("baanjai-entries-v1", JSON.stringify(entries)); } catch { setNotice(ui("พื้นที่บันทึกรูปเต็ม กรุณาสำรองข้อมูลหรือลบรูปเก่าก่อน","Photo storage is full. Back up your data or remove old photos."), "error"); } }, [entries, ready, setNotice]);
  useEffect(() => { if (ready && !cloudEnabled) localStorage.setItem("baanjai-categories-v1", JSON.stringify(extraCategories)); }, [extraCategories, ready]);
  const loadHouseholdData = useCallback(async (requestedId?: string, userId = loadedUser.current) => {
    if (!userId) return;
    setCloudError("");
    const epoch = ++householdEpoch.current;
    const list = await withHouseholdTimeout(listHouseholds());
    if (userId !== loadedUser.current || epoch !== householdEpoch.current) return;
    const storageKey = `baanjai-active-household-${userId}`;
    const defaultKey = `baanjai-default-household-${userId}`;
    const savedDefaultId = localStorage.getItem(defaultKey);
    const savedActiveId = localStorage.getItem(storageKey);
    const resolvedDefaultId = list.find((house) => house.id === savedDefaultId)?.id ?? list.find((house) => house.id === savedActiveId)?.id ?? list[0]?.id;
    const preferredId = requestedId ?? resolvedDefaultId;
    if (requestedId && !list.some((house) => house.id === requestedId)) throw new Error("ยังไม่พบสิทธิ์เข้าถึงบ้านนี้ กรุณาลองอีกครั้ง");
    const selectedId = list.find((house) => house.id === preferredId)?.id ?? list[0]?.id;
    if (!selectedId) throw new Error("No household is available");
    const { householdId: id, snapshot } = await withHouseholdTimeout(openHousehold<Entry>(selectedId));
    if (userId !== loadedUser.current || epoch !== householdEpoch.current) return;
    localStorage.setItem(storageKey, id);
    if (resolvedDefaultId) localStorage.setItem(defaultKey, resolvedDefaultId);
    setDefaultHouseholdId(resolvedDefaultId ?? "");
    remoteRefreshPendingRef.current = false;
    cloudSnapshot.current = snapshot;
    activeHouseholdRef.current = id;
    setHouseholds(list);
    setHouseholdId(id);
    setPersonFilter(null);
    const savedEntries = localStorage.getItem("baanjai-entries-v1");
    const savedCategories = localStorage.getItem("baanjai-categories-v1");
    let localEntries: Entry[] = [];
    let localCategories: { name: string; icon: string; color: string }[] = [];
    try { if (savedEntries) localEntries = JSON.parse(savedEntries) as Entry[]; } catch { /* Keep cloud data available if an old backup is invalid. */ }
    try { if (savedCategories) localCategories = JSON.parse(savedCategories) as { name: string; icon: string; color: string }[]; } catch { /* Keep cloud data available if an old backup is invalid. */ }
    const hasRealLocalData = JSON.stringify(localEntries) !== JSON.stringify(initialEntries);
    setPendingLocalImport(snapshot.entries.length === 0 && hasRealLocalData && localEntries.length > 0 ? { entries: localEntries, categories: localCategories } : null);
    setEntries(snapshot.entries.sort((a, b) => b.date.localeCompare(a.date)));
    setExtraCategories(snapshot.categories);
    setCloudReady(true);
  }, []);
  const hasLocalChanges = useCallback(() => {
    const view = latestView.current;
    const saved = cloudSnapshot.current;
    return Boolean(view && saved && (view.entries !== saved.entries || view.categories !== saved.categories));
  }, []);
  const adoptCloudSnapshot = useCallback((snapshot: CloudSnapshot<Entry>) => {
    // Commit the baseline and its displayed records together before another queued save can start.
    flushSync(() => {
      cloudSnapshot.current = snapshot;
      setEntries(snapshot.entries.sort((a, b) => b.date.localeCompare(a.date)));
      setExtraCategories(snapshot.categories);
    });
  }, []);
  const editorIsOpen = useCallback(() => editorOpenRef.current || childEditorOpenRef.current, []);
  const refreshCurrentHousehold = useCallback(async function refresh() {
    const currentHouse = activeHouseholdRef.current;
    const epoch = householdEpoch.current;
    const baseline = cloudSnapshot.current;
    const sameScope = () => currentHouse === activeHouseholdRef.current && epoch === householdEpoch.current;
    if (!cloud || !currentHouse || !baseline) return;
    if (switchingHouseholdRef.current || editorIsOpen() || hasLocalChanges() || remoteRefreshRunningRef.current) {
      remoteRefreshPendingRef.current = true;
      return;
    }
    remoteRefreshRunningRef.current = true;
    remoteRefreshPendingRef.current = false;
    try {
      const snapshot = await withHouseholdTimeout(readHousehold<Entry>(currentHouse));
      if (!sameScope()) return;
      if (cloudSnapshot.current !== baseline || switchingHouseholdRef.current || editorIsOpen() || hasLocalChanges()) {
        remoteRefreshPendingRef.current = true;
        return;
      }
      adoptCloudSnapshot(snapshot);
      setCloudError("");
    } catch (cause) {
      if (sameScope() && !hasLocalChanges()) setCloudError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      remoteRefreshRunningRef.current = false;
      if (remoteRefreshPendingRef.current && !switchingHouseholdRef.current && !editorIsOpen() && !hasLocalChanges()) void refresh();
    }
  }, [adoptCloudSnapshot, editorIsOpen, hasLocalChanges]);
  const persistCurrentHousehold = useCallback(() => {
    const house = activeHouseholdRef.current;
    const epoch = householdEpoch.current;
    const sameScope = () => house === activeHouseholdRef.current && epoch === householdEpoch.current;
    const saving = cloudQueue.current.catch(() => undefined).then(async () => {
      const view = latestView.current;
      const baseline = cloudSnapshot.current;
      if (!house || !sameScope() || !view || !baseline || !hasLocalChanges()) return;
      setCloudSaving(true);
      try {
        const snapshot = await saveHousehold(house, view.entries, view.categories, baseline);
        if (!sameScope()) return;
        cloudSnapshot.current = snapshot;
        setCloudError("");
        remoteRefreshPendingRef.current = true;
        void refreshCurrentHousehold();
      } catch (error) {
        if (sameScope() && error instanceof HouseholdSyncConflict) {
          const message = syncLanguage.current === "en" ? "A household member changed this data first. Review the latest records before saving again." : "สมาชิกในบ้านแก้ข้อมูลนี้ก่อน กรุณาตรวจรายการล่าสุดแล้วบันทึกอีกครั้ง";
          setCloudError(message);
          if (latestView.current === view && !editorIsOpen()) {
            const latest = await withHouseholdTimeout(readHousehold<Entry>(house)).catch(() => null);
            if (latest && sameScope() && latestView.current === view && !editorIsOpen()) {
              adoptCloudSnapshot(latest);
              setNotice(message, "error");
            }
          }
          throw new Error(message);
        }
        if (sameScope()) setCloudError(error instanceof Error ? error.message : "บันทึกข้อมูลออนไลน์ไม่สำเร็จ");
        throw error;
      } finally {
        setCloudSaving(false);
      }
    });
    cloudQueue.current = saving;
    return saving;
  }, [adoptCloudSnapshot, editorIsOpen, hasLocalChanges, refreshCurrentHousehold, setNotice]);
  const onChildEditorChange = useCallback((open: boolean) => {
    childEditorOpenRef.current = open;
    if (!open && remoteRefreshPendingRef.current) queueMicrotask(() => void refreshCurrentHousehold());
  }, [refreshCurrentHousehold]);
  useEffect(() => {
    if (!cloud) return;
    let active = true;
    const { data } = cloud.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY") setRecoveryMode(true);
      setAuthStatus(session ? "signed-in" : "signed-out");
      setUserDisplayName(session ? String(session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email?.split("@")[0] || "").trim() : "");
      setUserEmail(session?.user.email ?? "");
      setNotificationPreferences(session?.user.user_metadata?.notification_preferences ?? {});
      setMedicineSettings(readMedicineSettings(session?.user.user_metadata?.medicine_notification_settings));
      if (session && loadedUser.current !== session.user.id) { ++householdEpoch.current; setCloudReady(false); cloudSnapshot.current = null; activeHouseholdRef.current = ""; loadedUser.current = session.user.id; setSignedInUserId(session.user.id); void getProfilePhotoUrl(session.user.id).then((url) => { if (active) setProfilePhotoUrl(url); }); setDeviceLocked(event === "INITIAL_SESSION" && localStorage.getItem(`baanjai-pin-device-${session.user.id}`) === "enabled"); setTimeout(() => { if (active) { void loadHouseholdData(undefined, session.user.id).catch((error) => setCloudError(error instanceof Error ? error.message : "เชื่อมต่อ Supabase ไม่สำเร็จ")); void isAppAdmin().then((value) => { if (active && loadedUser.current === session.user.id) setAppAdmin(value); }).catch(() => setAppAdmin(false)); } }, 0); }
      if (!session) { ++householdEpoch.current; loadedUser.current = ""; setSignedInUserId(""); setDeviceLocked(false); setProfilePhotoUrl(""); setAppAdmin(false); setShowAdmin(false); setRecoveryMode(false); setCloudReady(false); setCloudError(""); setHouseholdId(""); setDefaultHouseholdId(""); setHouseholds([]); setPendingLocalImport(null); cloudSnapshot.current = null; activeHouseholdRef.current = ""; }
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [loadHouseholdData]);
  useEffect(() => {
    const client = cloud;
    if (!client || !cloudReady || !householdId) return;
    const currentHouse = householdId;
    const currentUser = loadedUser.current;
    let active = true;
    let checking = false;
    const checkMembership = async () => {
      if (!active || checking || document.visibilityState !== "visible") return;
      checking = true;
      try {
        const { data, error } = await client.from("household_members").select("role").eq("household_id", currentHouse).eq("user_id", currentUser).maybeSingle();
        if (!error && !data && active && loadedUser.current === currentUser && activeHouseholdRef.current === currentHouse) {
          setCloudReady(false); cloudSnapshot.current = null; activeHouseholdRef.current = ""; setEntries([]); setHouseholdId("");
          void loadHouseholdData(undefined, currentUser).catch((cause) => setCloudError(cause instanceof Error ? cause.message : String(cause)));
        }
      } finally { checking = false; }
    };
    const timer = setInterval(() => { void checkMembership(); }, 45_000);
    document.addEventListener("visibilitychange", checkMembership);
    return () => { active = false; clearInterval(timer); document.removeEventListener("visibilitychange", checkMembership); };
  }, [cloudReady, householdId, loadHouseholdData]);
  useEffect(() => {
    let wasHidden = false;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") wasHidden = true;
      else {
        if (mediaPickerOpen.current) mediaPickerOpen.current = false;
        else if (wasHidden && loadedUser.current && localStorage.getItem(`baanjai-pin-device-${loadedUser.current}`) === "enabled") setDeviceLocked(true);
        wasHidden = false;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
  useLayoutEffect(() => {
    if (latestView.current?.entries !== entries || latestView.current.categories !== extraCategories) latestView.current = { entries, categories: extraCategories };
    syncLanguage.current = language;
    editorOpenRef.current = Boolean(priceEditor || noteEditor || transferEditor || assetEditor || placeEditor || modal || purchaseEditTarget || shoppingDialog || calendarEditId || deleteTarget || deleteOccurrenceTarget || photoDeleteTarget);
  }, [entries, extraCategories, language, priceEditor, noteEditor, transferEditor, assetEditor, placeEditor, modal, purchaseEditTarget, shoppingDialog, calendarEditId, deleteTarget, deleteOccurrenceTarget, photoDeleteTarget]);

  useEffect(() => {
    if (!cloudReady || !householdId) return;
    const timer = setTimeout(() => {
      if (switchingHouseholdRef.current) return;
      if (hasLocalChanges()) void persistCurrentHousehold().catch(() => undefined);
      else if (remoteRefreshPendingRef.current) void refreshCurrentHousehold();
    }, 0);
    return () => clearTimeout(timer);
  }, [entries, extraCategories, cloudReady, householdId, hasLocalChanges, persistCurrentHousehold, refreshCurrentHousehold]);

  useEffect(() => {
    if (remoteRefreshPendingRef.current && !editorOpenRef.current) void refreshCurrentHousehold();
  }, [priceEditor, noteEditor, transferEditor, assetEditor, placeEditor, modal, purchaseEditTarget, shoppingDialog, calendarEditId, deleteTarget, deleteOccurrenceTarget, photoDeleteTarget, refreshCurrentHousehold]);

  useEffect(() => {
    const client = cloud;
    if (!client || !cloudReady || !householdId) return;
    let active = true;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = () => {
      if (!active || refreshTimer) return;
      refreshTimer = setTimeout(() => {
        refreshTimer = undefined;
        void refreshCurrentHousehold();
      }, 150);
    };
    const channel = client.channel(`household-live-${householdId}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "household_sync", filter: `household_id=eq.${householdId}` }, scheduleRefresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "household_sync", filter: `household_id=eq.${householdId}` }, scheduleRefresh)
      .subscribe((status) => { if (status === "SUBSCRIBED") scheduleRefresh(); });
    const onVisible = () => { if (document.visibilityState === "visible") scheduleRefresh(); };
    const onOnline = () => {
      if (hasLocalChanges()) void persistCurrentHousehold().catch(() => undefined);
      else scheduleRefresh();
    };
    const fallbackTimer = setInterval(onVisible, 15_000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      active = false;
      clearTimeout(refreshTimer);
      clearInterval(fallbackTimer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("online", onOnline);
      void client.removeChannel(channel);
    };
  }, [cloudReady, householdId, signedInUserId, hasLocalChanges, persistCurrentHousehold, refreshCurrentHousehold]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const now = Date.now();
      setNotificationNow(now);
      // All reminder inputs use minutes. Align to the next minute rather than app-open time.
      timer = setTimeout(tick, 60_000 - now % 60_000 + 10);
    };
    const visible = () => { if (document.visibilityState === "visible") tick(); };
    tick(); window.addEventListener("focus", visible); document.addEventListener("visibilitychange", visible);
    return () => { clearTimeout(timer); window.removeEventListener("focus", visible); document.removeEventListener("visibilitychange", visible); };
  }, []);
  useEffect(() => {
    if (!householdId || !cloudReady) { setHouseholdPeople([]); return; }
    let current = true;
    listHouseholdPeople(householdId).then((people) => { if (current) { setHouseholdPeople(people); setHouseholdPeopleError(""); } }).catch((cause) => { if (current) { setHouseholdPeople([]); setHouseholdPeopleError(cause instanceof Error ? cause.message : String(cause)); } });
    return () => { current = false; };
  }, [householdId, cloudReady]);
  useEffect(() => {
    const syncDetail = () => { const params = new URL(window.location.href).searchParams; setSelectedEntryId(params.get("item")); setSelectedOccurrenceDate(params.get("occurrence")); };
    syncDetail();
    window.addEventListener("popstate", syncDetail);
    return () => window.removeEventListener("popstate", syncDetail);
  }, []);

  const effectiveEntries = useMemo(() => [...entries,...privateTransfers].map((entry) => withMedicineDefaults(entry, medicineSettings)), [entries, privateTransfers, medicineSettings]);
  const filteredEntries = useMemo(() => effectiveEntries.filter((entry) => entry.kind !== "calendar" && entry.kind !== "preparation" && !entry.assetTopic && (search.trim() || category === "ทั้งหมด" || entry.category === category || category === "รายรับ-รายจ่าย" && isFinanceRecord(entry)) && (!endingSoon || (entry.stock && stockDaysLeft(entry.stock) !== null && stockDaysLeft(entry.stock)! <= (entry.stock.alertDays ?? 3))) && `${entry.name} ${entry.category} ${entry.note ?? ""} ${entry.store ?? ""} ${entry.forPerson ?? ""} ${entry.place?.details ?? ""} ${entry.place?.phone ?? ""} ${(entry.purchases ?? []).map((purchase) => purchase.store).join(" ")}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())), [effectiveEntries, category, endingSoon, search, todayValue]);
  const headerDate = new Date(`${todayValue}T00:00:00`).toLocaleDateString(language === "en" ? "en-GB" : "th-TH", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const activeServiceCount = entries.filter((entry) => entry.kind === "service" && serviceRemaining(entry) > 0).length;
  const copy = language === "en" ? { home: "Home", items: "Items", services: "Services", history: "History", add: "Add record", hello: "Hello, family", intro: "Keep every home detail in one place.", categories: "Categories", recent: "Recent records", viewAll: "View all", viewHistory: "View history", synced: "Saved on this device", preferences: "Display settings", appearance: "Appearance", light: "Light", dark: "Dark", color: "Accent color", language: "Language", close: "Close" } : { home: "หน้าหลัก", items: "รายการ", services: "สิทธิ์บริการ", history: "ประวัติ", add: "เพิ่มบันทึก", hello: "สวัสดี สมาชิกบ้านเรา", intro: "วันนี้มีอะไรอยากจดบันทึกไหม?", categories: "หมวดหมู่", recent: "รายการล่าสุด", viewAll: "ดูทั้งหมด", viewHistory: "ดูประวัติ", synced: "บันทึกในอุปกรณ์นี้", preferences: "การแสดงผล", appearance: "โหมดสี", light: "สว่าง", dark: "มืด", color: "โทนสีหลัก", language: "ภาษา", close: "ปิด" };
  const ui = (th: string, en: string) => language === "en" ? en : th;
  const recordKind = modal === "edit" ? editingEntry?.kind
    : modal === "service" || modal === "renew" || (modal === "item" && form.category === "บริการ") ? "service"
    : modal === "note" || (modal === "item" && form.category === "เอกสาร") ? "note"
    : modal === "item" ? "item" : undefined;
  const transaction = form.category === "รายรับ-รายจ่าย" ? form.transaction : form.category === "รายรับ" || (!isFinanceCategory(form.category) && editingEntry && isIncomeEntry(editingEntry)) ? "income" : "expense";
  const financeForm = recordKind === "item" && (transaction === "income" || isFinanceCategory(form.category) && !editingEntry?.purchases?.length);
  const productForm = recordKind === "item" && !financeForm;
  const medicineForm = productForm && (isMedicineEntry(form.category, form.name) || form.useReminders);
  const recordCategoryOptions = [...new Set([
    ...categories.slice(1).map((item) => item.name), ...extraCategories.map((item) => item.name), "อื่น ๆ",
    ...(form.category ? [form.category] : []),
  ])].filter((name) => name !== "บันทึกแจ้งเตือน" && name !== preparationCategory && name !== "รายการที่ต้องซื้อ" && name !== placesCategory && !Object.values(assetCategories).includes(name)
    && (modal !== "edit" || (name !== "บริการ" && name !== "เอกสาร" && isFinanceCategory(name) === isFinanceCategory(form.category))));
  const recordTitle = modal === "edit" ? ui("แก้ไขรายการ", "Edit record")
    : modal === "renew" ? ui("ซื้อบริการรอบใหม่", "Start a new service round")
    : modal === "purchase" ? ui("บันทึกการซื้อ", "Record purchase")
    : modal === "category" ? editingCategory ? ui("แก้ไขหมวดหมู่", "Edit category") : ui("สร้างหมวดหมู่", "Create category")
    : recordKind === "service" ? ui("เพิ่มสิทธิ์หรือบริการ", "Add a service")
    : recordKind === "note" ? ui("เพิ่มเอกสาร", "Add a document")
    : financeForm ? ui("เพิ่มรายรับ-รายจ่าย", "Add a transaction")
    : medicineForm ? ui("เพิ่มยาและสุขภาพ", "Add medicine")
    : ui("เพิ่มรายการในบ้าน", "Add a household item");
  const recordPlaceholder = recordKind === "service" ? ui("เช่น ซักผ้า", "e.g. Laundry")
    : recordKind === "note" ? ui("เช่น กรมธรรม์ประกันบ้าน", "e.g. Home insurance policy")
    : financeForm ? ui("เช่น ค่าไฟเดือนนี้", "e.g. Electricity bill")
    : medicineForm ? ui("เช่น วิตามินซี", "e.g. Vitamin C")
    : ui("เช่น น้ำยาล้างจาน", "e.g. Dish soap");
  const carryPreview = modal === "renew" && editingEntry ? serviceRemaining(entries.find((entry) => entry.id === editingEntry.id) ?? editingEntry) : 0;
  const formStockDays = form.stockQuantity !== "" && Number(form.stockDailyUse) > 0 ? Math.ceil(Number(form.stockQuantity) / Number(form.stockDailyUse)) : null;
  const formStockDate = formStockDays !== null ? addCalendarDays(todayValue, formStockDays) : null;
  const stockAlerts = useMemo(() => effectiveEntries.flatMap((entry) => { const days = stockDaysLeft(entry.stock); return entry.stock && days !== null && days <= (entry.stock.alertDays ?? 3) ? [{ entry, days, quantity: stockRemaining(entry.stock) }] : []; }).sort((a, b) => a.days - b.days), [effectiveEntries, todayValue]);
  const shoppingDue = entries.filter((entry) => entry.kind === "shopping" && !entry.shopping?.completedAt)
    .sort((a, b) => (a.shopping?.dueDate || todayValue).localeCompare(b.shopping?.dueDate || todayValue));
  const pendingShoppingByItem = new Map(entries.flatMap((entry) => entry.kind === "shopping" && entry.shopping?.linkedEntryId && !entry.shopping.completedAt
    ? [[entry.shopping.linkedEntryId, entry] as const] : []));
  const inAppAlerts = useMemo(() => {
    if (!notificationNow) return [];
    const stock: InAppAlert[] = stockAlerts.map(({ entry, days, quantity }) => ({
      key: `${entry.id}:stock:${stockRunoutDate(entry.stock) ?? "low"}`, entryId: entry.id, kind: "stock", title: language === "en" ? `Running low: ${entry.name}` : `ใกล้หมด: ${entry.name}`,
      body: language === "en" ? `${currency(quantity)} ${entry.stock?.unit ?? ""} left · ${days} days remaining` : `เหลือประมาณ ${currency(quantity)} ${entry.stock?.unit ?? ""} · ${stockRunoutLabel(days, language, stockRunoutDate(entry.stock))}`,
      occurredAt: notificationNow,
    }));
    const shopping: InAppAlert[] = entries.filter((entry) => entry.kind === "shopping" && !entry.shopping?.completedAt && (entry.shopping?.dueDate ?? "") <= today()).map((entry) => ({ key: `${entry.id}:shopping:${entry.shopping?.dueDate}`, entryId: entry.id, kind: "shopping", title: language === "en" ? `Buy: ${entry.name}` : `ต้องซื้อ: ${entry.name}`, body: language === "en" ? `Planned for ${dateLabel(entry.shopping?.dueDate ?? today(), language)}` : `กำหนดซื้อ ${dateLabel(entry.shopping?.dueDate ?? today(), language)}`, occurredAt: notificationNow }));
    return [...stock, ...shopping, ...scheduledAlerts(effectiveEntries, notificationNow, language, loadedUser.current)].filter((alert) => { const entry = entries.find((item) => item.id === alert.entryId); return !dismissedAlertKeys.has(alert.key) && (!entry || notificationPreferences[entry.category] !== false); }).sort((a, b) => b.occurredAt - a.occurredAt).slice(0, 80);
  }, [entries, effectiveEntries, stockAlerts, notificationNow, language, authStatus, notificationPreferences, dismissedAlertKeys]);
  const unreadAlertCount = inAppAlerts.filter((alert) => !readAlertKeys.has(alert.key)).length + memberMessages.unread;
  const signOut = async () => {
    if (!cloud) return;
    try { await persistCurrentHousehold(); } catch { return; }
    try {
      if ("serviceWorker" in navigator) {
        const subscription = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
        if (subscription) { await cloud.from("push_subscriptions").delete().eq("endpoint", subscription.endpoint); await subscription.unsubscribe(); }
      }
    } catch { /* The server removes expired endpoints if the browser cannot unsubscribe. */ }
    phoneNotifications.clearDeviceState();
    await cloud.auth.signOut();
  };
  useEffect(() => {
    if (!ready || notificationPermission !== "granted" || stockAlerts.length === 0) return;
    for (const { entry, days, quantity } of stockAlerts) {
      if (notificationPreferences[entry.category] === false) continue;
      const key = `baanjai-stock-alert-${entry.id}-${today()}`;
      if (localStorage.getItem(key)) continue;
      const title = `ใกล้หมด: ${entry.name}`;
      const body = `เหลือประมาณ ${currency(quantity)} ${entry.stock?.unit} · ${stockRunoutLabel(days, language, stockRunoutDate(entry.stock))}`;
      try {
        const registrationPromise = "serviceWorker" in navigator ? navigator.serviceWorker.getRegistration() : Promise.resolve(undefined);
        void registrationPromise.then((registration) => registration?.showNotification ? registration.showNotification(title, { body, tag: key, icon: "/icon-192.png" }) : Promise.resolve().then(() => { new Notification(title, { body, tag: key }); })).then(() => localStorage.setItem(key, "shown")).catch(() => undefined);
      } catch { /* Browser notifications are optional; the in-app alert remains available. */ }
    }
  }, [ready, notificationPermission, stockAlerts, notificationPreferences]);
  const recordStockUse = (entry: Entry) => {
    if (!entry.stock || entry.stock.autoDeduct !== false) return;
    const amount = Math.min(stockRemaining(entry.stock), entry.stock.dailyUse);
    const event = { at: today(), amount, actor: "คุณ" };
    setEntries((prev) => prev.map((item) => item.id === entry.id && item.stock ? { ...item, stock: { ...item.stock, quantity: Math.max(0, stockRemaining(item.stock) - amount), updatedAt: today(), events: [event, ...(item.stock.events ?? [])] } } : item));
    setNotice(ui(`หัก ${amount} ${entry.stock.unit} จาก ${entry.name} แล้ว`, `Deducted ${amount} ${entry.stock.unit} from ${entry.name}`), "success");
  };
  const consumed = (entry: Entry) => {
    if (entry.serviceAuto || serviceRemaining(entry) <= 0) return;
    const event = { at: today(), actor: "คุณ", action: `ใช้บริการ 1 ${entry.unit ?? "ครั้ง"}` };
    setEntries((prev) => prev.map((item) => item.id === entry.id && !item.serviceAuto && serviceRemaining(item) > 0 ? { ...item, remaining: Math.max(0, serviceRemaining(item) - 1), events: [event, ...(item.events ?? [])] } : item));
    setNotice(ui(`บันทึกการใช้ ${entry.name} แล้ว`, `Usage recorded for ${entry.name}`), "success");
  };
  const openModal = (kind: "item" | "service" | "note") => {
    setChooseCategoryFirst(tab === "home");
    setRecordPresentation(undefined);
    setDocumentReminder(undefined);
    setEditingEntry(null);
    setMedicineRecipientMode("all"); setMedicineRecipientIds([]);
    setForm({ name: "", category: tab === "home" ? "" : kind === "item" ? (tab === "items" && category !== "ทั้งหมด" && category !== "บริการ" && category !== "บันทึกแจ้งเตือน" ? category : "ของใช้ในบ้าน") : kind === "service" ? "บริการ" : "เอกสาร", transaction: "expense", price: "", purchaseQuantity: "1", purchaseUnit: isMedicineCategory(category) ? "เม็ด" : "ชิ้น", stockAddedQuantity: "", total: "", unit: "ครั้ง", note: "", store: "", forPerson: "", paidDate: today(), startDate: today(), medMeals: [], medFoodTiming: "", medFrequencyHours: "", medDose: "", medDoseUnit: "เม็ด", medDetails: "", medPurpose: "", packageBaseUnit: "เม็ด", packageInnerUnit: "แผง", packageUnitsPerInner: "10", packageOuterUnit: "กล่อง", packageInnersPerOuter: "6", medReminders: [], useReminders: false, photos: [], attachments: [], trackStock: false, stockQuantity: "", stockDailyUse: "", stockUnit: isMedicineCategory(category) ? "เม็ด" : "ชิ้น", stockAutoDeduct: false, alertDays: "", serviceAutoDeduct: false, serviceAutoAmount: "1", serviceAutoEveryDays: "1" });
    setModal(kind);
  };
  const editEntry = (entry: Entry) => {
    if(isProductPriceRecord(entry)){setPriceEditor({scope:transferScope,entry:entry as ProductPriceRecord});return;}
    if(entry.category===notesCategory){setNoteEditor({scope:transferScope,entry:entry as NoteRecord});return;}
    if(entry.transfer){setTransferEditor({scope:transferScope,entry:entry as TransferRecord,householdId});return;}
    setChooseCategoryFirst(false);
    setRecordPresentation(entry.cardPresentation);
    setDocumentReminder(entry.reminder);
    setEditingEntry(entry);
    setMedicineRecipientMode(entry.medicine?.recipientIds ? "selected" : "all"); setMedicineRecipientIds(entry.medicine?.recipientIds ?? []);
    const latestPurchase = entry.purchases?.at(-1);
    const purchaseQuantity = latestPurchase?.quantity && latestPurchase.quantity > 0 ? latestPurchase.quantity : 1;
    const unitPrice = latestPurchase ? latestPurchase.price / purchaseQuantity : entry.price ?? 0;
    setForm({ name: entry.name, category: isFinanceCategory(entry.category)?"รายรับ-รายจ่าย":entry.category, transaction: isIncomeEntry(entry) ? "income" : "expense", price: entry.kind === "item" && !isFinanceRecord(entry) ? unitPrice.toString() : entry.price?.toString() ?? "", purchaseQuantity: purchaseQuantity.toString(), purchaseUnit: latestPurchase?.unit ?? (isMedicineEntry(entry.category, entry.name) ? "เม็ด" : "ชิ้น"), stockAddedQuantity: "", total: entry.total?.toString() ?? "", unit: entry.unit ?? "ครั้ง", note: entry.note ?? "", store: latestPurchase?.store || entry.store || "", forPerson: entry.forPerson ?? "", paidDate: latestPurchase?.date ?? entry.paidDate ?? entry.date, startDate: entry.startDate ?? entry.date, medMeals: entry.medicine?.meals ?? [], medFoodTiming: entry.medicine?.foodTiming ?? "", medFrequencyHours: entry.medicine?.frequencyHours ?? "", medDose: entry.medicine?.dose ?? "", medDoseUnit: entry.medicine?.doseUnit ?? "เม็ด", medDetails: entry.medicine?.details ?? "", medPurpose: entry.medicine?.purpose ?? "", packageBaseUnit: entry.packaging?.baseUnit ?? "เม็ด", packageInnerUnit: entry.packaging?.innerUnit ?? "แผง", packageUnitsPerInner: entry.packaging?.unitsPerInner.toString() ?? "10", packageOuterUnit: entry.packaging?.outerUnit ?? "กล่อง", packageInnersPerOuter: entry.packaging?.innersPerOuter?.toString() ?? "6", medReminders: entry.medicine?.reminders ?? [], useReminders: Boolean(entry.medicine), photos: entry.photos ?? (entry.photo ? [entry.photo] : []), attachments: entry.attachments ?? [], trackStock: Boolean(entry.stock), stockQuantity: entry.stock ? stockRemaining(entry.stock).toString() : "", stockDailyUse: entry.stock?.dailyUse.toString() ?? "", stockUnit: entry.stock?.unit ?? (isMedicineEntry(entry.category, entry.name) ? "เม็ด" : "ชิ้น"), stockAutoDeduct: entry.stock?.autoDeduct !== false, alertDays: entry.stock?.alertDays?.toString() ?? "", serviceAutoDeduct: Boolean(entry.serviceAuto), serviceAutoAmount: entry.serviceAuto?.amount.toString() ?? "1", serviceAutoEveryDays: entry.serviceAuto?.everyDays.toString() ?? "1" });
    setModal("edit");
  };
  const renewService = (entry: Entry) => {
    setEditingEntry(entry);
    setMedicineRecipientMode("all"); setMedicineRecipientIds([]);
    setForm({ name: entry.name, category: entry.category, transaction: "expense", price: "", purchaseQuantity: "1", purchaseUnit: "ชิ้น", stockAddedQuantity: "", total: "", unit: entry.unit ?? "ครั้ง", note: "", store: entry.store ?? "", forPerson: entry.forPerson ?? "", paidDate: today(), startDate: today(), medMeals: [], medFoodTiming: "", medFrequencyHours: "", medDose: "", medDoseUnit: "เม็ด", medDetails: "", medPurpose: "", packageBaseUnit: "เม็ด", packageInnerUnit: "แผง", packageUnitsPerInner: "10", packageOuterUnit: "กล่อง", packageInnersPerOuter: "6", medReminders: [], useReminders: false, photos: [], attachments: [], trackStock: false, stockQuantity: "", stockDailyUse: "", stockUnit: "เม็ด", stockAutoDeduct: false, alertDays: "3", serviceAutoDeduct: Boolean(entry.serviceAuto), serviceAutoAmount: entry.serviceAuto?.amount.toString() ?? "1", serviceAutoEveryDays: entry.serviceAuto?.everyDays.toString() ?? "1" });
    setModal("renew");
  };
  const editPurchase = (entry: Entry, purchase: Purchase) => setPurchaseEditTarget({ entryId: entry.id, purchaseId: purchase.id });
  const savePurchaseEdit = (store: string, price: number) => {
    if (!purchaseEditTarget) return;
    const { entryId, purchaseId } = purchaseEditTarget;
    const current = entries.find((entry) => entry.id === entryId);
    if (!current || !purchaseHistory(current).some((purchase) => purchase.id === purchaseId)) {
      setPurchaseEditTarget(null); setNotice(ui("ไม่พบประวัติการซื้อนี้ กรุณาเปิดรายการใหม่", "Purchase no longer exists. Reopen the record."), "error"); return;
    }
    setEntries((previous) => updatePurchaseDetails(previous, entryId, purchaseId, store, price));
    setPurchaseEditTarget(null); setNotice(ui("แก้ไขประวัติการซื้อแล้ว", "Purchase updated"), "success");
  };
  const buyAgain = (entry: Entry) => {

    setShoppingTargetId("");
    setEditingEntry(entry);
    setForm((current) => ({ ...current, name: entry.name, category: entry.category, store: "", price: "", purchaseQuantity: "1", purchaseUnit: entry.purchases?.at(-1)?.unit ?? (isMedicineEntry(entry.category, entry.name) ? "เม็ด" : "ชิ้น"), stockAddedQuantity: "", paidDate: today() }));
    setModal("purchase");
  };
  const addToShopping = (entry: Entry) => {
    setShoppingTargetId("");
    setShoppingForm({ name: entry.name, linkedEntryId: entry.id, targetCategory: entry.category, dueDate: today(), quantity: "1", unit: entry.purchases?.at(-1)?.unit ?? (isMedicineEntry(entry.category, entry.name) ? "เม็ด" : "ชิ้น"), store: "", price: "", date: today(), note: "", stockAddedQuantity: "" });
    setShoppingDialog("add");
  };
  const saveEntry = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!modal) return;
    if (["item","service","note","edit"].includes(modal) && !form.category.trim()) { setChooseCategoryFirst(true); setNotice(ui("กรุณาเลือกหมวดหมู่ก่อนบันทึก", "Choose a category before saving"),"error");return; }
    if(!form.name.trim())return;
    if (recordKind === "note" && documentReminder && !Number.isFinite(reminderTimestamp(documentReminder))) { setNotice(ui("กรุณาระบุวันที่และเวลาแจ้งเตือนให้ถูกต้อง", "Choose a valid reminder date and time"), "error"); return; }
    if (productForm && form.trackStock && (form.stockQuantity === "" || form.stockDailyUse === "" || Number(form.stockDailyUse) <= 0)) { setNotice(ui("กรุณาระบุจำนวนคงเหลือและจำนวนที่ใช้ต่อวัน","Enter the remaining quantity and daily use."), "error"); return; }
    if (medicineForm && form.medReminders.length > 0 && medicineRecipientMode === "selected" && !medicineRecipientIds.some((id) => householdPeople.some((person) => person.user_id === id))) { setNotice(ui("เลือกสมาชิกที่จะรับแจ้งเตือนอย่างน้อย 1 คน", "Select at least one family member to notify."), "error"); return; }
    if (form.serviceAutoDeduct && recordKind === "service" && modal !== "renew" && (!Number.isInteger(Number(form.serviceAutoAmount)) || Number(form.serviceAutoAmount) < 1 || !Number.isInteger(Number(form.serviceAutoEveryDays)) || Number(form.serviceAutoEveryDays) < 1)) { setNotice(ui("กรุณาระบุจำนวนที่หักและรอบวันเป็นจำนวนเต็มมากกว่า 0","Enter a whole-number amount and interval greater than zero."), "error"); return; }
    if (modal === "category") {
      const nextName=form.name.trim(),oldName=editingCategory?.name;
      if(editingCategory&&editingCategory.householdId!==householdId){setModal(null);return;}
      if (categories.some(item=>optionKey(item.name)===optionKey(nextName)) || optionKey(nextName)===optionKey("รายรับ-รายจ่าย") || extraCategories.some(item=>optionKey(item.name)!==optionKey(oldName??"")&&optionKey(item.name)===optionKey(nextName))) { setNotice(ui("มีหมวดหมู่นี้แล้ว","This category already exists."), "error"); return; }
      if(oldName){
        if(!extraCategories.some(item=>optionKey(item.name)===optionKey(oldName))){setNotice(ui("ไม่พบหมวดหมู่นี้แล้ว","Category no longer exists"),"error");return;}
        setExtraCategories(current=>current.map(item=>optionKey(item.name)===optionKey(oldName)?{...item,name:nextName,icon:newCategoryIcon,color:newCategoryColor}:item));
        setEntries(current=>renameCategoryRecords(current,oldName,nextName));
        if(optionKey(category)===optionKey(oldName))setCategory(nextName);
      } else setExtraCategories(current=>[...current,{name:nextName,icon:newCategoryIcon,color:newCategoryColor}]);
      setEditingCategory(null);setModal(null);setNotice(oldName?ui("แก้ไขหมวดหมู่แล้ว","Category updated"):ui("เพิ่มหมวดหมู่แล้ว","Category added"),"success");return;
    }
    if (modal === "purchase") {
      if (!form.store.trim()) { setNotice(ui("กรุณาเลือกร้านก่อนบันทึกการซื้อ", "Choose a store before saving"), "error"); return; }
      const quantity = Number(form.purchaseQuantity);
      const price = Number(form.price);
      const shopping = entries.find((entry) => entry.id === shoppingTargetId && entry.kind === "shopping");
      const purchaseTarget = editingEntry?.kind === "item" && !isFinanceRecord(editingEntry) ? editingEntry : undefined;
      if (!purchaseTarget && !shopping) return;
      if (!form.price || !Number.isFinite(price) || price < 0) { setNotice(ui("กรุณาระบุราคา", "Enter a valid price"), "error"); return; }
      if (!Number.isFinite(quantity) || quantity <= 0 || (!shopping && !Number.isInteger(quantity))) {
        setNotice(shopping ? ui("กรุณาระบุจำนวนที่ซื้อมากกว่า 0", "Enter a quantity greater than zero") : ui("กรุณาระบุจำนวนที่ซื้อเป็นจำนวนเต็มมากกว่า 0", "Enter a whole-number quantity greater than zero"), "error");
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.paidDate)) { setNotice(ui("กรุณาระบุวันที่ซื้อ", "Enter the purchase date"), "error"); return; }
      const stockAdded = packagingStockAmount(purchaseTarget, quantity, form.purchaseUnit) ?? (form.stockAddedQuantity.trim() === "" ? 0 : Number(form.stockAddedQuantity));
      if (!Number.isFinite(stockAdded) || stockAdded < 0) { setNotice(ui("กรุณาระบุจำนวนเพิ่มคงเหลือให้ถูกต้อง", "Enter a valid stock amount"), "error"); return; }
      const purchase: Purchase = { id: crypto.randomUUID(), date: form.paidDate, store: form.store.trim(), price: quantity * price, quantity, unit: form.purchaseUnit.trim() || "ชิ้น" };
      const newItemId = shopping && !purchaseTarget ? crypto.randomUUID() : "";
      setEntries((previous) => {
        if (shopping && !previous.some((entry) => entry.id === shopping.id && entry.kind === "shopping" && !entry.shopping?.completedAt)) return previous;
        const completed = previous.map((entry) => shopping && entry.id === shopping.id ? { ...entry, shopping: { ...entry.shopping!, completedAt: purchase.date }, purchases: [purchase] } : purchaseTarget && entry.id === purchaseTarget.id ? { ...entry, store: purchase.store || entry.store, price: purchase.price, date: purchase.date > entry.date ? purchase.date : entry.date, purchases: [...purchaseHistory(entry), purchase], stock: entry.stock ? { ...entry.stock, quantity: stockRemaining(entry.stock) + stockAdded, updatedAt: today() } : undefined } : entry);
        if (purchaseTarget || !shopping) return completed;
        const newItem: Entry = { id: newItemId, name: shopping.name, category: shopping.shopping?.targetCategory ?? "ของใช้ในบ้าน", kind: "item", transaction: "expense", date: purchase.date, actor: "คุณ", store: purchase.store, price: purchase.price, note: shopping.note, purchases: [purchase] };
        return [newItem, ...completed];
      });
      setModal(null); setEditingEntry(null); setShoppingTargetId(""); setNotice(ui("บันทึกการซื้อแล้ว", "Purchase saved"), "success"); return;
    }
    if (modal === "edit") {
      if (!editingEntry) return;
      const updated = { ...editingEntry, cardPresentation: recordPresentation, name: form.name.trim(), category: form.category.trim() || editingEntry.category, transaction: isFinanceCategory(form.category) ? transaction : editingEntry.transaction, note: form.note.trim() || undefined, attachments: form.attachments };
      if (recordKind === "note") updated.reminder = documentReminder;
      if (productForm) {
        updated.store = form.store.trim() || undefined; updated.forPerson = form.forPerson.trim() || undefined;
      }
      if (productForm) { updated.medicine = medicineForm && hasMedicineInstructions(form) ? { ...medicineFromForm(form), recipientIds: medicineRecipientMode === "selected" ? medicineRecipientIds.filter((id) => householdPeople.some((person) => person.user_id === id)) : undefined } : undefined; updated.photos = form.photos; updated.photo = form.photos[0] || undefined; updated.packaging = isMedicineEntry(form.category, form.name) && Number(form.packageUnitsPerInner) > 0 ? { baseUnit: form.packageBaseUnit.trim() || "เม็ด", innerUnit: form.packageInnerUnit.trim() || "แผง", unitsPerInner: Number(form.packageUnitsPerInner), outerUnit: form.packageOuterUnit.trim() || undefined, innersPerOuter: Number(form.packageInnersPerOuter) > 0 ? Number(form.packageInnersPerOuter) : undefined } : undefined; }
      if (productForm) updated.stock = form.trackStock ? stockFromForm(form, editingEntry.stock?.events) : undefined;
      if (financeForm || editingEntry.kind === "service") updated.price = form.price ? Number(form.price) : undefined;
      if (financeForm) updated.date = form.paidDate || editingEntry.date;
      if (editingEntry.kind === "service") {
        const newTotal = Number(form.total) || editingEntry.total || 1;
        const nextRemaining = Math.max(0, serviceRemaining(editingEntry) + newTotal - (editingEntry.total ?? 0));
        const sameSchedule = editingEntry.serviceAuto && form.serviceAutoDeduct && editingEntry.serviceAuto.amount === Number(form.serviceAutoAmount) && editingEntry.serviceAuto.everyDays === Number(form.serviceAutoEveryDays);
        updated.total = newTotal; updated.remaining = nextRemaining; updated.unit = form.unit || editingEntry.unit;
        if (sameSchedule && editingEntry.serviceAuto) updated.serviceAuto = { ...editingEntry.serviceAuto, baseRemaining: Math.max(0, editingEntry.serviceAuto.baseRemaining + newTotal - (editingEntry.total ?? 0)) };
        else {
          if (editingEntry.serviceAuto) updated.events = [...serviceAutoHistory(editingEntry), ...(editingEntry.events ?? [])];
          updated.serviceAuto = form.serviceAutoDeduct ? { amount: Number(form.serviceAutoAmount), everyDays: Number(form.serviceAutoEveryDays), anchorDate: today(), baseRemaining: nextRemaining } : undefined;
        }
        updated.paidDate = form.paidDate || editingEntry.paidDate || editingEntry.date;
        updated.startDate = form.startDate || editingEntry.startDate || editingEntry.date;
        updated.date = updated.startDate;
      }
      setEntries((prev) => prev.map((entry) => entry.id === editingEntry.id ? updated : entry));
      setModal(null); setEditingEntry(null); setNotice(ui("แก้ไขรายการแล้ว","Record updated"), "success"); return;
    }
    if (modal === "renew") {
      if (editingEntry?.kind !== "service") return;
      const quantity = Math.max(1, Number(form.total) || 1);
      const amount = Math.max(0, Number(form.price) || 0);
      const payment: Payment = { paidAt: form.paidDate || today(), startAt: form.startDate || today(), amount, quantity, note: form.note.trim() || undefined };
      setEntries((prev) => prev.map((entry) => entry.id === editingEntry.id ? startServiceRound(entry, payment) : entry));
      setModal(null); setEditingEntry(null); setNotice(ui(`เพิ่ม ${quantity} ${form.unit} ให้ ${editingEntry.name} แล้ว`, `Added ${quantity} ${form.unit} to ${editingEntry.name}`), "success"); return;
    }
    if (!recordKind || recordKind === "calendar" || recordKind === "shopping") return;
    const entryKind = recordKind;
    const newEntry: Entry = {
      id: crypto.randomUUID(), cardPresentation: recordPresentation, name: form.name.trim(), category: form.category.trim() || "อื่น ๆ", kind: entryKind,
      transaction, date: (entryKind === "service" ? form.startDate : financeForm ? form.paidDate : "") || today(),
      actor: "คุณ", note: form.note.trim() || undefined,
    };
    if (entryKind === "note") { newEntry.attachments = form.attachments; newEntry.reminder = documentReminder; }
    if ((financeForm || entryKind === "service") && form.price) newEntry.price = Number(form.price);
    if (productForm) {
      newEntry.forPerson = form.forPerson.trim() || undefined;
      newEntry.photos = form.photos;
      newEntry.photo = form.photos[0] || undefined;
      if (form.trackStock) newEntry.stock = stockFromForm(form);
      if (medicineForm && hasMedicineInstructions(form)) newEntry.medicine = { ...medicineFromForm(form), recipientIds: medicineRecipientMode === "selected" ? medicineRecipientIds.filter((id) => householdPeople.some((person) => person.user_id === id)) : undefined };
      if (isMedicineEntry(form.category, form.name) && Number(form.packageUnitsPerInner) > 0) newEntry.packaging = { baseUnit: form.packageBaseUnit.trim() || "เม็ด", innerUnit: form.packageInnerUnit.trim() || "แผง", unitsPerInner: Number(form.packageUnitsPerInner), outerUnit: form.packageOuterUnit.trim() || undefined, innersPerOuter: Number(form.packageInnersPerOuter) > 0 ? Number(form.packageInnersPerOuter) : undefined };
    }
    if (entryKind === "service") { const quantity = Number(form.total) || 1; const amount = Number(form.price) || 0; const payment: Payment = { paidAt: form.paidDate || today(), startAt: form.startDate || today(), amount, quantity }; newEntry.total = quantity; newEntry.remaining = quantity; newEntry.unit = form.unit || "ครั้ง"; newEntry.paidDate = payment.paidAt; newEntry.startDate = payment.startAt; newEntry.payments = [{ ...payment, carriedQuantity: 0 }]; newEntry.events = []; if (form.serviceAutoDeduct) newEntry.serviceAuto = { amount: Number(form.serviceAutoAmount), everyDays: Number(form.serviceAutoEveryDays), anchorDate: payment.startAt, baseRemaining: quantity }; }
    setEntries((prev) => [newEntry, ...prev]); setModal(null); openCategory(newEntry.category); setNotice(ui("เพิ่มรายการเรียบร้อยแล้ว","Record added"), "success");
  };
  const removeEntry = (entry: Entry) => setDeleteTarget(entry);
  const removeCalendarOccurrence = (entry: Entry, date: string) => {
    if (entry.travel) return;
    if (entry.calendar?.recurrence) setDeleteOccurrenceTarget({ entry, date });
    else removeEntry(entry);
  };
  const confirmRemoveOccurrence = () => {
    if (!deleteOccurrenceTarget) return;
    const { entry, date } = deleteOccurrenceTarget;
    setEntries((current) => current.map((item) => item.id === entry.id && item.calendar?.recurrence ? { ...item, calendar: { ...item.calendar, recurrence: { ...item.calendar.recurrence, excludedDates: [...new Set([...(item.calendar.recurrence.excludedDates ?? []), date])] } } } : item));
    setDeleteOccurrenceTarget(null);
    if (selectedEntryId === entry.id) closeDetail();
    setNotice(ui("ลบนัดหมายครั้งนี้แล้ว", "This occurrence was deleted"), "success");
  };
  const confirmRemove = () => {
    if (!deleteTarget) return;
    if(privateTransfers.some(entry=>entry.id===deleteTarget.id)){try{privateStore.remove(deleteTarget.id);}catch{setNotice(ui("ลบข้อมูลส่วนตัวไม่สำเร็จ", "Could not remove the private record"),"error");return;}if(selectedEntryId===deleteTarget.id)closeDetail();setDeleteTarget(null);setNotice(ui("ลบรายการแล้ว", "Record deleted"),"success");return;}
    const removedIds = assetRemovalIds(entries, deleteTarget.id);
    setEntries((prev) => prev.filter((item) => !removedIds.has(item.id)));
    if (selectedEntryId && removedIds.has(selectedEntryId)) { setSelectedEntryId(null); const url = new URL(window.location.href); url.searchParams.delete("item"); window.history.replaceState(null, "", url); }
    setNotice(ui("ลบรายการแล้ว","Record deleted"), "success");
    setDeleteTarget(null);
  };
  const confirmRemovePastAppointments = () => {
    const currentDay = today();
    const tomorrow = new Date(Date.parse(`${currentDay}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    const pastIds = new Set(entries.filter((entry) => !entry.travel && isPastAppointment(entry)).map((entry) => entry.id));
    setEntries((current) => current.filter((entry) => !pastIds.has(entry.id)).map((entry) => {
      if (entry.travel || entry.calendar?.type !== "appointment" || !entry.calendar.recurrence || !calendarHasPastOccurrence(entry.calendar)) return entry;
      const cutoff = calendarOccursOn(entry.calendar, currentDay) && isPastOccurrence(entry, currentDay) ? tomorrow : currentDay;
      return { ...entry, calendar: { ...entry.calendar, recurrence: { ...entry.calendar.recurrence, excludedBefore: cutoff } } };
    }));
    if (selectedEntryId && pastIds.has(selectedEntryId)) {
      setSelectedEntryId(null);
      const url = new URL(window.location.href);
      url.searchParams.delete("item");
      window.history.replaceState(null, "", url);
    }
    setDeletePastAppointmentsOpen(false);
    setNotice(ui("ลบนัดหมายที่ผ่านไปแล้ว", "Past appointments deleted"), "success");
  };
  const confirmPhotoRemove = () => {
    if (!photoDeleteTarget) return;
    const index = photoDeleteTarget.index;
    if (photoDeleteTarget.kind === "form") setForm((current) => ({ ...current, photos: current.photos.filter((_, photoIndex) => photoIndex !== index) }));
    else if (photoDeleteTarget.kind === "attachment") setForm((current) => ({ ...current, attachments: current.attachments.filter((_, fileIndex) => fileIndex !== index) }));
    else {
      const entryId = photoDeleteTarget.entryId;
      setEntries((current) => current.map((entry) => {
        if (entry.id !== entryId) return entry;
        const photos = (entry.photos ?? (entry.photo ? [entry.photo] : [])).filter((_, photoIndex) => photoIndex !== index);
        return { ...entry, photos, photo: photos[0] };
      }));
    }
    setPhotoDeleteTarget(null);
    setNotice(photoDeleteTarget.kind === "attachment" ? ui("ลบไฟล์แนบแล้ว", "Attachment removed") : ui("ลบรูปภาพแล้ว", "Photo removed"), "success");
  };
  const exportData = async () => {
    if (backupBusy) return;
    setBackupBusy(true);
    try {
      const backup = await createPortableBackup(entries, extraCategories, households.find((house) => house.id === householdId)?.name ?? "บ้านของเรา");
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const filename = `home-love-backup-${today()}.json`;
      if (window.matchMedia("(max-width: 760px)").matches && navigator.canShare?.({ files: [new File([blob], filename, { type: "application/json" })] })) {
        try {
          await navigator.share({ files: [new File([blob], filename, { type: "application/json" })], title: ui("ข้อมูลสำรองบ้านของเรา", "Our Home backup") });
          setNotice(ui("ส่งไฟล์สำรองแล้ว", "Backup shared"), "success");
          return;
        } catch (cause) { if (cause instanceof DOMException && cause.name === "AbortError") return; }
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = filename;
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      setNotice(ui("ดาวน์โหลดข้อมูลสำรองพร้อมรูปและเอกสารแล้ว", "Backup downloaded with photos and documents"), "success");
    } catch (cause) { setNotice(ui("สำรองข้อมูลไม่สำเร็จ: ", "Backup failed: ") + (cause instanceof Error ? cause.message : String(cause)), "error"); }
    finally { setBackupBusy(false); }
  };
  const openDetail = (id: string, occurrenceDate?: string) => { const url = new URL(window.location.href); url.searchParams.set("item", id); if (occurrenceDate) url.searchParams.set("occurrence", occurrenceDate); else url.searchParams.delete("occurrence"); window.history.pushState({ homeLoveDetail: true }, "", url); setSelectedEntryId(id); setSelectedOccurrenceDate(occurrenceDate ?? null); };
  const closeDetail = () => { if (window.history.state?.homeLoveDetail) window.history.back(); else { const url = new URL(window.location.href); url.searchParams.delete("item"); url.searchParams.delete("occurrence"); window.history.replaceState(null, "", url); setSelectedEntryId(null); setSelectedOccurrenceDate(null); } };

  const flushCurrentHousehold = async () => {
    switchingHouseholdRef.current = true;
    await persistCurrentHousehold();
  };
  const switchHousehold = async (id: string): Promise<boolean> => {
    if (id === householdId) { setTab("home"); return true; }
    setHouseholdBusy(true);
    setHouseholdError("");
    try {
      await flushCurrentHousehold();
      await loadHouseholdData(id);
      setInviteCode("");
      setTab("home");
      return true;
    } catch (error) {
      setHouseholdError(error instanceof Error ? error.message : "เปลี่ยนบ้านไม่สำเร็จ");
      return false;
    } finally {
      switchingHouseholdRef.current = false;
      setHouseholdBusy(false);
    }
  };
  const makeDefaultHousehold = async (id: string) => {
    if (!households.some((house) => house.id === id)) return;
    if (!await switchHousehold(id)) return;
    localStorage.setItem(`baanjai-default-household-${loadedUser.current}`, id);
    setDefaultHouseholdId(id);
    setNotice(language === "en" ? "Default home saved" : "ตั้งเป็นบ้านหลักแล้ว", "success");
  };
  const createInvite = async () => {
    setHouseholdBusy(true);
    setHouseholdError("");
    try { setInviteCode(await createHouseholdInvite(householdId)); setNotice(ui("สร้างรหัสเชิญแล้ว", "Invite code created"), "success"); }
    catch (error) { setHouseholdError(error instanceof Error ? error.message : "สร้างรหัสเชิญไม่สำเร็จ"); }
    finally { setHouseholdBusy(false); }
  };
  const renameCurrentHousehold = async (id: string, name: string): Promise<boolean> => {
    setHouseholdBusy(true);
    setHouseholdError("");
    try {
      await renameHousehold(id, name);
      setHouseholds((current) => current.map((house) => house.id === id ? { ...house, name: name.trim() } : house));
      setNotice(language === "en" ? "Home name saved" : "บันทึกชื่อบ้านแล้ว", "success");
      return true;
    } catch (error) {
      setHouseholdError(error instanceof Error ? error.message : "เปลี่ยนชื่อบ้านไม่สำเร็จ");
      return false;
    } finally {
      setHouseholdBusy(false);
    }
  };
  const joinWithCode = async (code: string) => {
    setHouseholdBusy(true);
    setHouseholdError("");
    let joinedId = "";
    try {
      await flushCurrentHousehold();
      joinedId = await joinHousehold(code);
      await loadHouseholdData(joinedId);
      setInviteCode("");
      setTab("home");
      setNotice(language === "en" ? "Joined the household" : "เข้าร่วมบ้านแล้ว", "success");
    } catch (error) {
      if (joinedId) {
        const list = await withHouseholdTimeout(listHouseholds()).catch(() => null);
        if (list) setHouseholds(list);
        setHouseholdError((language === "en" ? "You joined the home, but its data could not load. Select it again to retry: " : "เข้าร่วมบ้านแล้ว แต่โหลดข้อมูลไม่สำเร็จ ลองเลือกบ้านนั้นอีกครั้ง: ") + (error instanceof Error ? error.message : String(error)));
      } else {
        setHouseholdError(error instanceof Error ? error.message : "เข้าร่วมบ้านไม่สำเร็จ");
      }
    } finally {
      switchingHouseholdRef.current = false;
      setHouseholdBusy(false);
    }
  };

  const displaySettings = <section className="preferences-popover settings-display-controls" aria-label={copy.preferences}><div className="preferences-heading"><strong>{copy.preferences}</strong></div><div className="preference-group"><span>{copy.appearance}</span><div className="theme-options appearance-options"><button type="button" className={theme === "light" ? "selected" : ""} onClick={() => setTheme("light")}><Icon name="sun" size={17}/>{copy.light}</button><button type="button" className={theme === "dark" ? "selected" : ""} onClick={() => setTheme("dark")}><Icon name="moon" size={17}/>{copy.dark}</button><button type="button" className={theme === "system" ? "selected" : ""} onClick={() => setTheme("system")}><Icon name="contrast" size={17}/>{language === "en" ? "System" : "ตามระบบ"}</button></div></div><div className="preference-group"><span>{language === "en" ? "Color style" : "รูปแบบโทนสี"}</span><div className="theme-options"><button type="button" className={paletteMode === "normal" ? "selected" : ""} onClick={() => setPaletteMode("normal")}>{language === "en" ? "Normal" : "ปกติ"}</button><button type="button" className={paletteMode === "pastel" ? "selected" : ""} onClick={() => setPaletteMode("pastel")}>{language === "en" ? "Pastel" : "พาสเทล"}</button></div></div><div className="preference-group"><span>{copy.color}</span><div className="accent-options">{(["blue", "violet", "green", "rose", "pink", "gray", "gold"] as Accent[]).map((color) => <button type="button" key={color} className={`${color} ${accent === color ? "selected" : ""}`} onClick={() => setAccent(color)} aria-label={color}/>)}</div></div><div className="preference-group custom-color-group"><span>{language === "en" ? "Custom color" : "เลือกสีเอง"}</span><label><input type="color" value={customColor} onChange={(event) => { setCustomColor(event.target.value); setAccent("custom"); }}/><i style={{ background: customColor }}/><strong>{customColor.toUpperCase()}</strong></label></div><button type="button" className="preferences-backup" disabled={backupBusy} onClick={() => void exportData()}><Icon name="download" size={18}/>{backupBusy ? ui("กำลังเตรียมไฟล์สำรอง...", "Preparing backup...") : ui("สำรองข้อมูลพร้อมรูปภาพ", "Back up data with photos")}</button></section>;
  const openShoppingAdd = () => { setRecordPresentation(undefined); setShoppingTargetId(""); setShoppingForm({ name: "", linkedEntryId: "", targetCategory: "ของใช้ในบ้าน", dueDate: today(), quantity: "1", unit: "ชิ้น", store: "", price: "", date: today(), note: "", stockAddedQuantity: "" }); setShoppingDialog("add"); };
  const openShoppingEdit = (entry: Entry) => {
    setRecordPresentation(entry.cardPresentation);
    if (!entry.shopping) return;
    if (entry.shopping.completedAt) { const purchase = entry.purchases?.[0]; if (purchase) editPurchase(entry, purchase); return; }
    setShoppingTargetId(entry.id);
    setShoppingForm({ name: entry.name, linkedEntryId: entry.shopping.linkedEntryId ?? "", targetCategory: entry.shopping.targetCategory, dueDate: entry.shopping.dueDate, quantity: String(entry.shopping.quantity), unit: entry.shopping.unit, store: "", price: "", date: today(), note: entry.note ?? "", stockAddedQuantity: "" });
    setShoppingDialog("edit");
  };
  const openShoppingBuy = (entry: Entry) => {

    const linked = entries.find((item) => item.id === entry.shopping?.linkedEntryId && item.kind === "item" && !isFinanceRecord(item));
    setShoppingTargetId(entry.id);
    setEditingEntry(linked ?? null);
    setForm((current) => ({ ...current, name: entry.name, category: linked?.category ?? entry.shopping?.targetCategory ?? "ของใช้ในบ้าน", store: "", price: "", purchaseQuantity: String(entry.shopping?.quantity ?? 1), purchaseUnit: entry.shopping?.unit ?? linked?.purchases?.at(-1)?.unit ?? "ชิ้น", stockAddedQuantity: "", paidDate: today() }));
    setModal("purchase");
  };
  const saveShopping = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = shoppingForm.name.trim(); const quantity = Number(shoppingForm.quantity);
    if (!name || !Number.isFinite(quantity) || quantity <= 0) return;
    const linked = entries.find((entry) => entry.id === shoppingForm.linkedEntryId && entry.kind === "item");
    const newEntry: Entry = { id: crypto.randomUUID(), cardPresentation: recordPresentation, name, category: "รายการที่ต้องซื้อ", kind: "shopping", date: today(), actor: "คุณ", note: shoppingForm.note.trim() || undefined, shopping: { linkedEntryId: linked?.id, targetCategory: linked?.category ?? shoppingForm.targetCategory, dueDate: shoppingForm.dueDate || today(), quantity, unit: shoppingForm.unit.trim() || "ชิ้น" } };
    if (shoppingDialog === "edit") {
      const target = entries.find((entry) => entry.id === shoppingTargetId && entry.kind === "shopping" && !entry.shopping?.completedAt);
      if (!target) { setNotice(ui("รายการนี้ถูกซื้อหรือลบแล้ว กรุณาเปิดรายการใหม่", "This item was purchased or removed. Reopen the list."), "error"); return; }
      setEntries((previous) => previous.map((entry) => entry.id === target.id && !entry.shopping?.completedAt
        ? { ...entry, name, cardPresentation: recordPresentation, note: newEntry.note, shopping: { ...entry.shopping, ...newEntry.shopping! } } : entry));
    } else {
      setEntries((previous) => [newEntry, ...previous]);
    }
    setShoppingDialog(null); setShoppingTargetId("");
    setNotice(shoppingDialog === "edit" ? ui("บันทึกการแก้ไขแล้ว", "Changes saved") : ui("เพิ่มในรายการที่ต้องซื้อแล้ว", "Added to shopping list"), "success");
  };
  const changeNotificationPreference = async (name: string, enabled: boolean) => {
    if (!cloud) { const next = { ...notificationPreferences, [name]: enabled }; localStorage.setItem("home-love-notification-preferences", JSON.stringify(next)); setNotificationPreferences(next); return; }
    const next = { ...notificationPreferences, [name]: enabled };
    const { error } = await cloud.auth.updateUser({ data: { notification_preferences: next } });
    if (error) { setNotice(ui("บันทึกการตั้งค่าแจ้งเตือนไม่สำเร็จ", "Could not save notification settings"), "error"); return; }
    setNotificationPreferences(next);
    setNotice(ui("บันทึกการตั้งค่าแล้ว", "Settings saved"), "success");
  };
  const changeMedicineSettings = async (value: MedicineSettings) => {
    const next = readMedicineSettings(value);
    if (cloud) {
      const { error } = await cloud.auth.updateUser({ data: { medicine_notification_settings: next } });
      if (error) { setNotice(ui("บันทึกการตั้งค่าแจ้งเตือนไม่สำเร็จ", "Could not save notification settings"), "error"); return false; }
    } else localStorage.setItem("home-love-medicine-settings", JSON.stringify(next));
    setMedicineSettings(next); return true;
  };
  const navItems: { id: Tab; label: string; icon: string }[] = [
    { id: "home", label: copy.home, icon: "home" },
    { id: "items", label: copy.items, icon: "bag" },
    { id: "notes", label: ui(notesCategory,"Notes"), icon: "file" },
    { id: "product-prices", label: ui(productPriceCategory,"Product prices"), icon: "tag" },
    { id: "transfers", label: ui(transferCategory,"Transfers"), icon: "transfer" },
    { id: "services", label: copy.services, icon: "spark" },
    { id: "travel", label: ui("แผนเดินทาง", "Travel planner"), icon: "luggage" },
    { id: "vault", label: ui("คลังรหัสผ่าน", "Password vault"), icon: "lock" },
    { id: "settings", label: ui("ตั้งค่า", "Settings"), icon: "settings" },
  ];
  const categoryRecordCount = (name: string) => [...entries,...privateTransfers].filter(entry => {
    if(name===transferCategory)return Boolean(entry.transfer);
    if (name === assetCategories.vehicle) return entry.asset?.type === "vehicle";
    if (name === assetCategories.house) return entry.asset?.type === "house";
    if (name === preparationCategory) return entry.kind === "preparation" && Boolean(entry.preparation) && !entry.preparation?.listId;
    if (name === placesCategory) return isPlaceRecord(entry);
    if (name === "แผนเดินทาง") return entry.travel?.kind === "trip";
    if (name === "บันทึกแจ้งเตือน") return entry.kind === "calendar" && !entry.travel;
    if (name === "บริการ") return entry.kind === "service";
    if (name === "รายรับ-รายจ่าย") return isFinanceRecord(entry);
    return entry.category === name && entry.kind !== "shopping";
  }).length;
  const categoryBadge = (name: string) => { const count=categoryRecordCount(name); return count > 0 ? <span className="category-count" aria-label={ui(count + " รายการ", count + " records")}>{count > 99 ? "99+" : count}</span> : null; };
  const navigationCategories = [...categories.slice(1), ...extraCategories].filter((item, index, all) => item.name !== "รายการที่ต้องซื้อ" && all.findIndex((other) => optionKey(other.name) === optionKey(item.name)) === index);
  const shoppingEntries = filteredEntries.filter((entry) => entry.kind === "shopping" && (shoppingView === "completed" ? Boolean(entry.shopping?.completedAt) : !entry.shopping?.completedAt) && (shoppingView !== "completed" || (!shoppingHistoryDate || entry.shopping?.completedAt === shoppingHistoryDate) && `${entry.name} ${entry.note ?? ""} ${(entry.purchases ?? []).map((purchase) => `${purchase.store} ${purchase.unit}`).join(" ")}`.toLocaleLowerCase().includes(shoppingHistorySearch.trim().toLocaleLowerCase())));
  const listEntries = category === "รายการที่ต้องซื้อ" ? shoppingEntries : search.trim() ? filteredEntries : tab === "services" ? filteredEntries.filter((entry) => entry.kind === "service") : tab === "items" ? filteredEntries.filter((entry) => entry.kind === "item" || entry.kind === "note" || entry.kind === "shopping" || isPlaceRecord(entry)) : tab === "history" ? filteredEntries : [];
  const peopleScope = entries.filter((entry) => entry.kind !== "calendar" && entry.kind !== "preparation"
    && (category === "รายการที่ต้องซื้อ" ? entry.kind === "shopping" : search.trim() || category === "ทั้งหมด" || entry.category === category || category === "รายรับ-รายจ่าย" && isFinanceRecord(entry))
    && (tab !== "services" || entry.kind === "service"));
  const peopleOptions = recordPeople(peopleScope, entries);
  const hasPeople = peopleOptions.some(([person]) => person !== "");
  const activePerson = hasPeople && peopleOptions.some(([person]) => person === personFilter) ? personFilter : null;
  const displayEntries = activePerson === null ? listEntries : listEntries.filter((entry) => recordPerson(entry, entries) === activePerson);
  const activeCategory = [...categories, ...extraCategories].find((item) => item.name === category) ?? categories[0];
  const purchaseEditEntry = entries.find((entry) => entry.id === purchaseEditTarget?.entryId);
  const purchaseToEdit = purchaseEditEntry ? purchaseHistory(purchaseEditEntry).find((purchase) => purchase.id === purchaseEditTarget?.purchaseId) : undefined;
  const purchaseTargetEntry = editingEntry?.kind === "item" ? editingEntry : entries.find((entry) => entry.id === entries.find((item) => item.id === shoppingTargetId)?.shopping?.linkedEntryId && entry.kind === "item");
  const purchasePackaging = packagingForEntry(purchaseTargetEntry);
  const purchaseUnitOptions = [...new Set(["เม็ด", "แผง", "ขวด", "ถุง", "ชุด", "ชิ้น", "แพ็ก", "กล่อง", ...(purchasePackaging ? [purchasePackaging.baseUnit, purchasePackaging.innerUnit, purchasePackaging.outerUnit ?? ""] : []), ...entries.flatMap((entry) => (entry.purchases ?? []).map((purchase) => purchase.unit ?? ""))])].filter(Boolean);
  const formPurchaseTotal = Math.max(0, Number(form.purchaseQuantity) || 0) * Math.max(0, Number(form.price) || 0);
  const formCalculatedStock = packagingStockAmount(purchaseTargetEntry, Number(form.purchaseQuantity), form.purchaseUnit);
  const selectedPurchaseTotal = shoppingHistoryDate ? shoppingEntries.reduce((sum, entry) => sum + (entry.purchases?.[0]?.price ?? 0), 0) : 0;
  const openCategory = (name: string) => { if(name===productPriceCategory){openTab("product-prices");return;} if(name===notesCategory){setShowMore(false);setCategory(notesCategory);setTab("notes");return;} if(name===transferCategory){setShowMore(false);setCategory(transferCategory);setTab("transfers");return;} if (name === preparationCategory) { setShowMore(false); setCategory(preparationCategory); setTab("preparations"); return; } setPersonFilter(null); setSearch(""); setEndingSoon(false); if (name === "รายการที่ต้องซื้อ") { setShoppingView("pending"); setShoppingHistorySearch(""); setShoppingHistoryDate(""); } setCategory(name); setTab(name === assetCategories.vehicle ? "vehicles" : name === assetCategories.house ? "houses" : name === "บันทึกแจ้งเตือน" ? "calendar" : name === "บริการ" ? "services" : name === placesCategory ? "places" : "items"); };
  const openTab = (next: Tab) => {
    setPersonFilter(null);
    setShowMore(false);
    setSearch("");
    setEndingSoon(false);
    setCategory(next === "product-prices" ? productPriceCategory : next === "notes" ? notesCategory : next === "transfers" ? transferCategory : next === "vehicles" ? assetCategories.vehicle : next === "houses" ? assetCategories.house : next === "preparations" ? preparationCategory : next === "services" ? "บริการ" : next === "items" ? "ยาและสุขภาพ" : "ทั้งหมด");
    if (next !== "calendar") { setCalendarFocusDate(null); setCalendarAddRequest(0); }
    setTab(next);
  };
  const categoryDeletionMessage = (count: number) => ui(
    `หมวดหมู่นี้ยังมีข้อมูลหรือรายการซื้อที่อ้างอิง ${count} รายการ กรุณาลบข้อมูลในหมวดนี้ทั้งหมดก่อนลบหมวดหมู่`,
    `This category still has ${count} records or shopping references. Delete those records before deleting the category.`);
  const openCategoryEdit = (name:string) => {
    const item=extraCategories.find(item=>optionKey(item.name)===optionKey(name));if(!item)return;
    setEditingCategory({name:item.name,householdId});setForm(current=>({...current,name:item.name}));setNewCategoryIcon(item.icon);setNewCategoryColor(/^#[a-f0-9]{6}$/i.test(item.color)?item.color:"#3565f6");setModal("category");
  };
  const requestCategoryDeletion = (name: string) => {
    const state = categoryDeletionState(extraCategories,entries,name);
    if (!state.isCustom) return;
    if (!state.canDelete) { setNotice(categoryDeletionMessage(state.count), "error"); return; }
    setCategoryDeleteTarget({name,householdId});
  };
  const confirmCategoryDeletion = async () => {
    const target=categoryDeleteTarget;
    if (!target || categoryDeletionBusy || target.householdId !== householdId) return;
    const local=categoryDeletionState(extraCategories,entries,target.name);
    if (!local.isCustom) { setCategoryDeleteTarget(null); return; }
    if (!local.canDelete) { setCategoryDeleteTarget(null); setNotice(categoryDeletionMessage(local.count), "error"); return; }
    setCategoryDeletionBusy(true);
    try {
      if (cloud && target.householdId) {
        const remote=await withHouseholdTimeout(openHousehold<Entry>(target.householdId));
        if (activeHouseholdRef.current !== target.householdId) return;
        const latest=categoryDeletionState(extraCategories,remote.snapshot.entries,target.name);
        if (latest.count) { setCategoryDeleteTarget(null); setNotice(categoryDeletionMessage(latest.count), "error"); void refreshCurrentHousehold(); return; }
      }
      setExtraCategories(current=>current.filter(item=>optionKey(item.name)!==optionKey(target.name)));
      if (optionKey(category)===optionKey(target.name)) openTab("home");
      setCategoryDeleteTarget(null);
      setNotice(ui("ลบหมวดหมู่แล้ว", "Category deleted"),"success");
    } catch (cause) { setNotice(cause,"error"); }
    finally { setCategoryDeletionBusy(false); }
  };
  const openTravelFromCalendar = (entry: Entry, occurrence?: string) => {
    setTravelTarget(travelSelection(entry, occurrence));
    openTab("travel");
    closeDetail();
  };
  const openTravelCalendar = (date: string) => {
    setCalendarFocusDate(date);
    setCalendarAddRequest(0);
    openTab("calendar");
  };
  const saveTravelRecord = (record: TravelRecord) => {
    const travel = record.travel;
    if (travel.kind === "stop" && !isInTrip(record.date, entries.find((entry) => entry.id === travel.tripId && entry.travel?.kind === "trip")?.calendar)) return;
    setEntries((current) => {
      if (travel.kind === "stop" && !isInTrip(record.date, current.find((entry) => entry.id === travel.tripId && entry.travel?.kind === "trip")?.calendar)) return current;
      return current.some((entry) => entry.id === record.id)
        ? current.map((entry) => entry.id === record.id ? record : entry)
        : [record, ...current];
    });
    setNotice(ui("บันทึกแผนเดินทางแล้ว", "Travel plan saved"), "success");
  };
  const removeTravelRecord = (record: TravelRecord) => {
    setEntries((current) => current.filter((entry) => entry.id !== record.id
      && !(record.travel.kind === "trip" && entry.travel?.kind === "stop" && entry.travel.tripId === record.id)));
  };
  const openPlaceEditor = (group?: PlaceGroup, entry?: PlaceRecord) => setPlaceEditor({ group, entry, householdId });
  const savePlace = (record: PlaceRecord) => {
    const editing = Boolean(placeEditor?.entry);
    setEntries((current) => editing
      ? current.map((entry) => entry.id === record.id && isPlaceRecord(entry)
        ? { ...record, place: { ...record.place, starred: entry.place.starred } }
        : entry)
      : [record, ...current]);
    setPlaceEditor(null);
    setNotice(ui("บันทึกสถานที่แล้ว", "Place saved"), "success");
  };
  const togglePlaceStar = (id: string) => {
    setEntries((current) => current.map((entry) => entry.id === id && isPlaceRecord(entry)
      ? { ...entry, place: { ...entry.place, starred: !entry.place.starred } }
      : entry));
  };
  const openAssetEditor = (type: "vehicle" | "house", entry?: AssetRecord, parentId?: string) => setAssetEditor({ type, entry, parentId, householdId });
  const saveAssetRecord = (record: AssetRecord) => {
    if (assetEditor?.householdId !== householdId) return;
    if (record.assetTopic && !entries.some(entry => entry.id === record.assetTopic!.parentId && entry.asset)) { setNotice(ui("ไม่พบรายการหลัก กรุณาเปิดข้อมูลใหม่", "Parent profile no longer exists"), "error"); return; }
    setEntries(current => current.some(entry => entry.id === record.id) ? current.map(entry => entry.id === record.id ? record : entry) : [record, ...current]);
    setAssetEditor(null); setNotice(ui("บันทึกข้อมูลแล้ว", "Information saved"), "success");
  };
  const saveTransferRecord = async (record:TransferRecord):Promise<boolean> => {
    if(!transferEditor || transferEditor.householdId!==householdId || transferEditor.scope!==transferScope)return false;
    if(transferDuplicate([...entries,...privateTransfers],record)){setNotice(ui("มีสลิปหรือเลขอ้างอิงนี้แล้ว", "This slip or reference is already recorded"),"error");return false;}
    try {
      const shared=entries.find(entry=>entry.id===record.id&&entry.transfer);
      if(shared&&record.transfer.visibility!=="household"){setNotice(ui("รายการนี้แชร์ในบ้านแล้ว ให้ลบรายการที่แชร์ก่อนเปลี่ยนเป็นส่วนตัว", "Delete the shared record before making it private"),"error");return false;}
      if(record.transfer.visibility==="household"){
        if(!cloudEnabled||!householdId){setNotice(ui("กรุณาเข้าสู่ระบบและเลือกบ้านก่อนแชร์รายการ", "Sign in and select a household before sharing"),"error");return false;}
        await persistCurrentHousehold();
        const epoch = householdEpoch.current;
        const sameScope = () => activeHouseholdRef.current === householdId && loadedUser.current === signedInUserId && householdEpoch.current === epoch;
        const saving = cloudQueue.current.catch(() => undefined).then(async () => {
          if (!sameScope()) return false;
          const remote = await withHouseholdTimeout(readHousehold<Entry>(householdId));
          if (!sameScope()) return false;
          if (transferDuplicate(remote.entries, record)) {
            setNotice(ui("มีเลขอ้างอิงนี้ในบ้านแล้ว", "This transfer reference is already shared"), "error");
            return false;
          }
          const next = [record, ...remote.entries.filter(entry => entry.id !== record.id)];
          const saved = await saveHousehold(householdId, next, remote.categories, remote);
          if (!sameScope() || !cloudSnapshot.current) return false;
          const baseline = cloudSnapshot.current;
          const withRecord = (current: Entry[]) => [record, ...current.filter(entry => entry.id !== record.id)];
          const savedVersion = saved.entryVersions.get(record.id)!;
          const savedEntries = withRecord(baseline.entries);
          flushSync(() => {
            cloudSnapshot.current = {
              ...baseline,
              entries: savedEntries,
              entryVersions: new Map(baseline.entryVersions).set(record.id, savedVersion),
            };
            setEntries(current => current === baseline.entries ? savedEntries : withRecord(current));
          });
          remoteRefreshPendingRef.current = true;
          return true;
        });
        cloudQueue.current = saving.then(() => undefined, () => undefined);
        if (!await saving) return false;
        if(privateTransfers.some(entry=>entry.id===record.id))privateStore.remove(record.id);
      }else privateStore.save(record);
      setTransferEditor(null);setNotice(ui("บันทึกรายการโอนแล้ว", "Transfer saved"),"success");return true;
    } catch (error) {
      const duplicate = error instanceof Error && error.message === "HOUSEHOLD_DUPLICATE_TRANSFER";
      const message = duplicate
        ? ui("มีสลิปหรือเลขอ้างอิงนี้ในบ้านแล้ว", "This slip or reference is already shared")
        : record.transfer.visibility === "household"
          ? ui("บันทึกรายการโอนในบ้านไม่สำเร็จ กรุณาลองอีกครั้ง", "Could not save the shared transfer. Please try again.")
          : ui("บันทึกข้อมูลส่วนตัวไม่สำเร็จ พื้นที่อุปกรณ์อาจเต็ม", "Could not store the private record. Device storage may be full.");
      setNotice(message, "error");
      return false;
    }
  };
  const openCurrentForm = () => {
    if(tab==="product-prices"){setPriceEditor({scope:transferScope});return;}
    if(tab==="notes"){setNoteEditor({scope:transferScope});return;}
    if(tab==="transfers"){setTransferEditor({scope:transferScope,householdId});return;}
    if (["preparations", "travel", "vault"].includes(tab)) { window.dispatchEvent(new Event("home-love:add")); return; }
    if (tab === "vehicles" || tab === "houses") { openAssetEditor(tab === "vehicles" ? "vehicle" : "house"); return; }
    if (tab === "calendar") setCalendarAddRequest((current) => current + 1);
    else if (tab === "places") openPlaceEditor();
    else if (category === "รายการที่ต้องซื้อ") openShoppingAdd();
    else openModal(tab === "services" ? "service" : tab === "items" && category === "เอกสาร" ? "note" : "item");
  };
  const installPwa = async () => {
    if (installPlatform === "android" && installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (choice.outcome === "accepted") { localStorage.setItem("home-love-pwa-installed", "1"); setShowInstallBanner(false); }
      return;
    }
    setShowInstallGuide(true);
  };
  const dismissInstallBanner = () => { sessionStorage.setItem("home-love-install-dismissed", "1"); setShowInstallBanner(false); setShowInstallGuide(false); };
  useEffect(() => {
    if (!appUpdateReady) { updateToastShown.current = false; return; }
    if (startup?.showingSplash) return;
    if (updateToastShown.current) return;
    updateToastShown.current = true;
    setNotice(language === "en" ? "A new app version is ready" : "มีแอปเวอร์ชันใหม่พร้อมอัปเดต", "info", { action: {
      label: language === "en" ? "Update now" : "อัปเดตตอนนี้",
      onClick: () => startup?.openUpdate(),
    } });
  }, [appUpdateReady, language, setNotice, startup]);
  const greetingIcon = hour < 11 ? "sunrise" : hour < 16 ? "sun" : hour < 19 ? "sunset" : "moon";

  if (!ready) return null;
  if (cloudEnabled && (recoveryMode || !cloudReady || authStatus !== "signed-in")) return <CloudAuth checking={authStatus === "checking" || (authStatus === "signed-in" && !cloudReady)} recoveryMode={recoveryMode} language={language} cloudError={cloudError} onRetry={() => void loadHouseholdData().catch((error) => setCloudError(error instanceof Error ? error.message : "เชื่อมต่อ Supabase ไม่สำเร็จ"))} onRecoveryComplete={() => setRecoveryMode(false)}/>;
  if (cloudEnabled && deviceLocked) return <PinLock language={language} onUnlock={() => setDeviceLocked(false)}/>;

  const selectedEntry = effectiveEntries.find((entry) => entry.id === selectedEntryId);
  const calendarEditTarget = entries.find((entry) => entry.id === calendarEditId);
  const pastAppointmentCount = entries.filter((entry) => !entry.travel && entry.calendar?.type === "appointment" && calendarHasPastOccurrence(entry.calendar)).length;
  return <RecordPeopleProvider people={peopleOptions.map(([person]) => person)}><DropdownOptionsProvider key={`${signedInUserId}:${householdId}`} scope={`${signedInUserId}:${householdId}`} saved={savedDropdownOptions}><main className={`app-shell reference-ui ${tab === "home" ? "is-home-view" : ""} ${["items", "services", "calendar", "history"].includes(tab) ? "is-list-view" : ""} ${tab === "calendar" ? "is-calendar-view" : ""}`}>
    <aside className="sidebar">
      <a className="brand" href="#home" onClick={() => openTab("home")}><span className="brand-mark"><Icon name="home" size={21}/></span><span><strong>บ้านของเรา</strong><small>HOME ORGANIZER</small></span></a>
      <button type="button" className="house-switch" disabled={!cloudEnabled} onClick={() => setTab("settings")}><div className="house-avatar">บ</div><div className="house-details"><span>{ui("พื้นที่ครอบครัว", "Family space")}</span><strong>{households.find((house) => house.id === householdId)?.name ?? ui("บ้านของเรา", "Our home")}</strong></div><Icon name="chevron" size={16}/></button>
      <span className="nav-caption">{ui("เมนูหลัก", "Main menu")}</span>
      <nav className="side-nav">{navItems.map((item) => <button key={item.id} className={`nav-link ${tab === item.id ? "active" : ""}`} onClick={() => openTab(item.id)}><Icon name={item.icon === "ticket" ? "spark" : item.icon}/><span>{item.label}</span>{item.id === "services" && <small>{activeServiceCount}</small>}</button>)}</nav>
      <span className="nav-caption category-caption">{copy.categories}</span>
      <nav className="side-nav category-nav">{navigationCategories.map((item) => <button key={item.name} className={`nav-link ${(item.name === "รายการที่ต้องซื้อ" ? tab === "travel" : category === item.name) ? "active" : ""}`} onClick={() => item.name === "รายการที่ต้องซื้อ" ? openTab("travel") : openCategory(category === item.name ? "ทั้งหมด" : item.name)}><span className={`category-dot ${item.color}`}></span><span>{item.name === "รายการที่ต้องซื้อ" ? ui("แผนเดินทาง", "Travel planner") : categoryLabel(item.name, language)}</span></button>)}<button className="add-category" onClick={() => { setEditingCategory(null); setForm({ ...form, name: "" }); setNewCategoryIcon("tag"); setNewCategoryColor("#3565f6"); setModal("category"); }}><Icon name="plus" size={21}/> {ui("เพิ่มหมวดหมู่", "Add category")}</button></nav>
      <div className="sidebar-spacer"/><div className="tip-card"><span className="tip-icon"><Icon name="shield" size={17}/></span><strong>{cloudEnabled ? ui("ข้อมูลบันทึกออนไลน์", "Data saved online") : ui("ข้อมูลอยู่ในเครื่องนี้", "Data stays on this device")}</strong><p>{ui("สำรองข้อมูลเพิ่มเติมไว้ได้ทุกเมื่อ", "You can export an extra backup anytime.")}</p><button onClick={() => void exportData()} disabled={backupBusy}>{backupBusy ? ui("กำลังสำรอง...", "Preparing backup...") : ui("สำรองข้อมูล", "Back up data")} <Icon name="arrow" size={14}/></button></div>
      <button className="profile-row" onClick={() => cloudEnabled && setTab("settings")}><span className="avatar">{profilePhotoUrl ? <img src={profilePhotoUrl} alt=""/> : "ค"}</span><span className="profile-copy"><strong>{ui("คุณ", "You")}</strong><small>{cloudEnabled ? ui("จัดการบัญชีและบ้าน", "Account and household") : ui("สมาชิกครอบครัว", "Family member")}</small></span><Icon name="dots" size={18}/></button>
    </aside>

    <section className="main-column" id="home">
      <header className="topbar">{tab !== "home" && <button type="button" className="menu-back-button" onClick={() => openTab("home")} aria-label={ui("กลับหน้าหลัก", "Back to home")}><Icon name="back" size={20}/></button>}<div className="breadcrumb"><button type="button" className="breadcrumb-house" onClick={() => cloudEnabled && setTab("settings")}>{households.find((house) => house.id === householdId)?.name ?? ui("บ้านของเรา", "Our home")}</button><Icon name="chevron" size={15}/><strong>{(navItems.find((item) => item.id === tab)?.label ?? (tab === "transfers" ? ui(transferCategory,"Transfers") : tab === "vehicles" ? categoryLabel(assetCategories.vehicle, language) : tab === "houses" ? categoryLabel(assetCategories.house, language) : tab === "preparations" ? ui(preparationCategory, "Things to prepare") : tab === "calendar" ? ui("บันทึกแจ้งเตือน", "Calendar") : tab === "places" ? categoryLabel(placesCategory, language) : copy.history))}</strong></div><div className="top-actions"><span className={`sync-status ${cloudError ? "sync-error" : cloudSaving ? "sync-saving" : ""}`} role="status" title={cloudEnabled ? cloudError ? ui("ซิงก์มีปัญหา", "Sync issue") : cloudSaving ? ui("กำลังบันทึก", "Saving") : ui("บันทึกแล้ว", "Saved") : copy.synced} aria-label={cloudEnabled ? cloudError ? ui("ซิงก์มีปัญหา", "Sync issue") : cloudSaving ? ui("กำลังบันทึก", "Saving") : ui("บันทึกแล้ว", "Saved") : copy.synced}><i/></span><button type="button" className="language-toggle" onClick={() => setLanguage((current) => current === "th" ? "en" : "th")} aria-label={language === "th" ? "เปลี่ยนภาษาเป็นอังกฤษ" : "Switch language to Thai"} title={language === "th" ? "English" : "ไทย"}>{language.toUpperCase()}</button><button className="icon-button notification-button" aria-label={ui(`การแจ้งเตือนที่ยังไม่อ่าน ${unreadAlertCount} รายการ`, `${unreadAlertCount} unread notifications`)} aria-expanded={showAlerts} onClick={() => setShowAlerts((value) => !value)}><Icon name="bell"/>{unreadAlertCount > 0 && <span className="notification-count">{unreadAlertCount > 99 ? "99+" : unreadAlertCount}</span>}</button><button className="avatar top-avatar" aria-label={ui("จัดการบัญชีและบ้าน", "Account and household")} onClick={() => setTab("settings")}>{profilePhotoUrl ? <img src={profilePhotoUrl} alt=""/> : "ค"}</button></div></header>
      {cloudError && <div className="cloud-sync-error"><ErrorFeedback message={cloudError}/><button type="button" onClick={() => { if (hasLocalChanges()) void persistCurrentHousehold().catch(() => undefined); else void refreshCurrentHousehold(); }}>{ui("ลองอีกครั้ง", "Retry")}</button></div>}
      {pendingLocalImport && <div className="cloud-import-banner"><span>{ui(`พบบันทึกเดิม ${pendingLocalImport.entries.length} รายการในเครื่องนี้`, `Found ${pendingLocalImport.entries.length} local records on this device`)}</span><button type="button" onClick={() => { setEntries(pendingLocalImport.entries); setExtraCategories(pendingLocalImport.categories); setPendingLocalImport(null); setNotice(ui("กำลังนำข้อมูลเดิมเข้าบัญชี", "Importing local records"), "info"); }}>{ui("นำเข้าบัญชี", "Import")}</button><button type="button" onClick={() => setPendingLocalImport(null)}>{ui("ภายหลัง", "Later")}</button></div>}
      {showAlerts && <ConfirmationPopup anchorSelector=".notification-button" labelledBy="notification-popup-title" onCancel={() => setShowAlerts(false)}><section className="alerts-popover" aria-label={ui("รายการแจ้งเตือน", "Notifications")}><div className="alerts-heading"><div><strong id="notification-popup-title">{ui("การแจ้งเตือน", "Notifications")}</strong><small>{ui(`${unreadAlertCount} รายการที่ยังไม่อ่าน`, `${unreadAlertCount} unread`)}</small></div><button type="button" aria-label={ui("ปิดการแจ้งเตือน", "Close notifications")} onClick={() => setShowAlerts(false)}><Icon name="close" size={16}/></button></div>{memberMessages.items.length > 0 && <ul>{memberMessages.items.map(notice => <li key={notice.id} className={notice.read_at ? "is-read" : "is-unread"}><span className="alert-dot"/><div><strong>{notice.title}</strong><small>{notice.body}</small></div><button type="button" onClick={() => void openMemberNotice(notice)}>{notice.kind === "update" ? ui("อัปเดต", "Update") : ui("อ่าน", "Read")}</button></li>)}</ul>}{inAppAlerts.length ? <><ul>{inAppAlerts.map((alert) => <li key={alert.key} className={readAlertKeys.has(alert.key) ? "is-read" : "is-unread"}><span className="alert-dot"/><div><strong>{alert.title}</strong><small>{alert.body}</small><small>{new Date(alert.occurredAt).toLocaleString(language === "en" ? "en-GB" : "th-TH", { dateStyle: "medium", timeStyle: "short" })}</small></div><button type="button" disabled={notificationInbox.busy || !notificationInbox.loaded} onClick={() => { void markAlertsRead([alert.key]); setShowAlerts(false); openDetail(alert.entryId, alert.occurrenceDate); }}>{ui("ดู", "View")}</button></li>)}</ul></> : <p className="alerts-empty">{memberMessages.items.length ? "" : ui("ยังไม่มีการแจ้งเตือน", "No notifications yet")}</p>}<div className="notification-action-row"><button className="alerts-mark-all" type="button" disabled={!unreadAlertCount || notificationInbox.busy || !notificationInbox.loaded} title={ui("ทำเครื่องหมายว่าอ่านทั้งหมด", "Mark all as read")} onClick={() => void markAlertsRead(inAppAlerts.map((alert) => alert.key))}><Icon name="check" size={17}/>{ui("อ่านทั้งหมด", "Mark all read")}</button><ClearReadNotificationsButton compact language={language} disabled={!notificationInbox.loaded || !(notificationInbox.readCount + memberMessages.readCount)} busy={notificationInbox.busy} onClear={() => void clearAllRead()}/>{notificationPermission !== "denied" && !pushReady && <button className="enable-notifications" type="button" disabled={phoneNotifications.busy} onClick={() => void enablePush()}>{ui("เปิดแจ้งเตือนบนโทรศัพท์", "Enable phone notifications")}</button>}</div>{pushReady && <p className="notification-help">{ui("เปิดเว็บพุชแล้ว", "Web Push enabled")}</p>}{notificationPermission === "denied" && <p className="notification-help">{ui("การแจ้งเตือนถูกปิดไว้ เปิดสิทธิ์ได้ในการตั้งค่าเว็บไซต์", "Notifications are blocked in site settings")}</p>}{notificationPermission === "unsupported" && <p className="notification-help">{ui("เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน", "This browser does not support notifications")}</p>}</section></ConfirmationPopup>}

      <div className="content-area">
        <div className="notification-banners">
          {signedInUserId && phoneNotifications.checked && <PushPermissionBanner language={language} enabled={pushReady} permission={notificationPermission} hint={phoneNotifications.hint} busy={phoneNotifications.busy} onEnable={() => void enablePush()}/>}
          <MemberNoticeBanner language={language} items={memberMessages.items} onRead={notice => void openMemberNotice(notice)}/>
        </div>
        {tab === "product-prices" ? <ProductPricesPage key={transferScope} entries={entries.filter(isProductPriceRecord) as ProductPriceRecord[]} language={language} onAdd={openCurrentForm} onOpen={openDetail} onEdit={entry=>setPriceEditor({entry,scope:transferScope})} onRemove={removeEntry}/> : tab === "notes" ? <NotesPage key={transferScope} entries={entries.filter(entry=>entry.category===notesCategory) as NoteRecord[]} language={language} onAdd={openCurrentForm} onOpen={openDetail} onEdit={entry=>setNoteEditor({scope:transferScope,entry})} onRemove={removeEntry}/> : tab === "items" && isFinanceCategory(category) ? <FinancePage key={householdId+signedInUserId} entries={effectiveEntries.filter(isFinanceRecord)} language={language} onAdd={openCurrentForm} onOpen={openDetail} onEdit={editEntry} onRemove={removeEntry}/> : tab === "transfers" ? <TransferPage key={householdId+signedInUserId} entries={[...entries,...privateTransfers]} language={language} onAdd={openCurrentForm} onOpen={openDetail} onEdit={entry=>setTransferEditor({scope:transferScope,entry,householdId})} onRemove={removeEntry}/> : tab === "vehicles" || tab === "houses" ? <AssetsPage key={householdId + tab} type={tab === "vehicles" ? "vehicle" : "house"} entries={entries} language={language} onAdd={openCurrentForm} onOpen={openDetail} onEdit={entry => openAssetEditor(entry.asset?.type ?? "house", entry)} onRemove={removeEntry}/>
        : tab === "preparations" ? <PreparationsPage onEditorChange={onChildEditorChange} key={householdId} entries={entries} language={language} today={todayValue} onSave={(updated) => { setEntries((current) => current.some((entry) => entry.id === updated.id) ? current.map((entry) => entry.id === updated.id ? updated : entry) : [updated, ...current]); setNotice(ui("บันทึกสิ่งที่ต้องเตรียมแล้ว", "Checklist saved"), "success"); }} onRemoveList={(removed) => { setEntries((current) => { const ids = preparationRemovalIds(current, removed.id); return current.filter((entry) => !ids.has(entry.id)); }); setNotice(ui("ลบชุดรายการแล้ว", "Checklist deleted"), "success"); }} onRemove={(removed) => { setEntries((current) => current.filter((entry) => entry.id !== removed.id)); setNotice(ui("ลบรายการแล้ว", "Item deleted"), "success"); }}/> : tab === "travel" ? <TravelPage onEditorChange={onChildEditorChange} key={householdId} entries={entries} language={language} today={todayValue} selection={travelTarget} onSelect={setTravelTarget}
          onSave={saveTravelRecord} onRemove={removeTravelRecord} onCalendar={openTravelCalendar}/>
        : tab === "places" ? <PlacesPage key={householdId} entries={entries} language={language} onAdd={openPlaceEditor} onOpen={openDetail} onStar={togglePlaceStar}/>
        : tab === "vault" ? <PasswordVault key={loadedUser.current || "local"} scope={loadedUser.current || "local"} language={language}/>
        : tab === "settings" ? <SettingsPage houses={households} activeId={householdId} defaultHouseholdId={defaultHouseholdId} inviteCode={inviteCode} busy={householdBusy} error={householdError} language={language} userId={loadedUser.current} userEmail={userEmail} isAdmin={appAdmin} profilePhotoUrl={profilePhotoUrl} userDisplayName={userDisplayName} onDisplayNameChange={async (name) => { if (!cloud) return false; const { error } = await cloud.auth.updateUser({ data: { full_name: name } }); if (error) return false; setUserDisplayName(name); return true; }} displaySettings={displaySettings} phoneNotifications={<NotificationSettings language={language} permission={notificationPermission} hint={phoneNotifications.hint} enabled={pushReady} busy={phoneNotifications.busy} onEnable={() => void enablePush()} clearDisabled={!notificationInbox.loaded || !(notificationInbox.readCount + memberMessages.readCount)} clearBusy={notificationInbox.busy} onClearRead={() => void clearAllRead()}/>} medicineSettings={medicineSettings} onMedicineSettingsChange={changeMedicineSettings} notificationPreferences={notificationPreferences} onNotificationPreferenceChange={(name, enabled) => void changeNotificationPreference(name, enabled)} onPhotoChanged={setProfilePhotoUrl} onMediaPickerStart={() => { mediaPickerOpen.current = true; }} onMediaPickerEnd={() => { mediaPickerOpen.current = false; }} onOpenContact={() => { setContactThread(""); setContactOpen(true); }} onOpenAdmin={() => setShowAdmin(true)} onOpenHistory={() => { setCategory("ทั้งหมด"); setTab("history"); }} onSwitch={(id) => void switchHousehold(id)} onMakeDefault={(id) => void makeDefaultHousehold(id)} onRename={(id, name) => renameCurrentHousehold(id, name)} onInvite={() => void createInvite()} onJoin={(code) => void joinWithCode(code)} onSignOut={() => void signOut()}/> : <>
        {(tab === "home" || tab === "calendar") && <section className="welcome-row">{tab === "home" ? <div className="welcome-inline"><div className="eyebrow"><span className="greeting-time-icon" aria-hidden="true"><Icon name={greetingIcon} size={17}/></span>{headerDate}</div><h1>{ui("สวัสดี", "Hello")} {userDisplayName || ui("คุณ", "you")}</h1></div> : <div><div className="eyebrow">{headerDate}</div><h1>{ui("บันทึกแจ้งเตือน", "Calendar")}</h1></div>}<button className="primary-button desktop-add" onClick={openCurrentForm}><Icon name="plus" size={20}/>{copy.add}</button></section>}

        {tab === "calendar" ? <CalendarPage onEditorChange={onChildEditorChange} key={calendarFocusDate ?? "calendar"} focusDate={calendarFocusDate} entries={entries} language={language} householdId={householdId} editTarget={calendarEditTarget} openRequest={calendarAddRequest} onEditDone={() => setCalendarEditId(null)} onSave={(entry) => { setEntries((previous) => [entry, ...previous]); setNotice(ui("บันทึกการแจ้งเตือนแล้ว", "Reminder saved"), "success"); }} onUpdate={(updated) => { setEntries((previous) => previous.map((entry) => entry.id === updated.id ? updated : entry)); setNotice(ui("บันทึกการแก้ไขแล้ว", "Changes saved"), "success"); }} onDelete={removeCalendarOccurrence} onDeletePast={() => setDeletePastAppointmentsOpen(true)} onOpenEntry={openDetail}/> : tab === "home" ? <>
          <div className="home-priorities"><HomePriorityPanel tone="shopping" icon="cart" title={ui("รายการที่ต้องซื้อ", "Shopping list")} count={shoppingDue.length} moreLabel={ui("ดูรายการ", "View list")} onMore={() => openCategory("รายการที่ต้องซื้อ")}/><HomePriorityPanel tone="stock" icon="package" title={ui("กำลังจะหมด", "Running low")} count={stockAlerts.length} moreLabel={ui("ดูรายการ", "View list")} onMore={() => { openTab("items"); setEndingSoon(true); }}/></div>
          <section className="section-block category-block"><div className="section-heading"><div><h2>{copy.categories}</h2></div><button className="text-button" onClick={() => openCategory("ทั้งหมด")}>{copy.viewAll}<Icon name="arrow" size={15}/></button></div>
            <div className="category-cards">
              {navigationCategories.map(item => <button type="button" className="category-card" key={item.name} onClick={() => openCategory(item.name)}><span className={`category-icon ${item.color}`} style={categoryIconStyle(item.color)}><Icon name={item.icon} size={30}/>{categoryBadge(item.name)}</span><span className="category-info"><strong>{categoryLabel(item.name, language)}</strong></span></button>)}
              {navItems.filter(item=>item.id==="travel"||item.id==="vault").map(item => <button type="button" className="category-card" key={item.id} onClick={() => openTab(item.id)}><span className="category-icon violet"><Icon name={item.icon} size={30}/>{item.id === "travel" && categoryBadge("แผนเดินทาง")}</span><span className="category-info"><strong>{item.label}</strong></span></button>)}
              <button type="button" className="category-card add-category-card" onClick={() => { setEditingCategory(null); setForm({ ...form, name: "" }); setNewCategoryIcon("tag"); setNewCategoryColor("#3565f6"); setModal("category"); }}><span className="category-icon"><Icon name="plus" size={30}/></span><span className="category-info"><strong>{ui("เพิ่มหมวดหมู่", "Add category")}</strong></span></button>
            </div>
          </section>
        </> : <>
          {category === "รายการที่ต้องซื้อ" && shoppingView === "completed" && shoppingHistoryDate && <div className="shopping-day-total"><span>{ui(`ยอดซื้อรวมวันที่ ${dateLabel(shoppingHistoryDate, language)}`, `Total purchased on ${dateLabel(shoppingHistoryDate, language)}`)}</span><strong>฿{currency(selectedPurchaseTotal)}</strong></div>}
          <section className="list-category-title has-category-add" aria-label={ui("หมวดหมู่ที่กำลังดู", "Current category")}><span className="list-category-title-icon" style={categoryIconStyle(activeCategory.color)}><Icon name={activeCategory.icon} size={20}/></span><span><strong>{categoryLabel(activeCategory.name, language)}</strong></span><button type="button" className="primary-button" onClick={openCurrentForm}><Icon name="plus" size={16}/>{ui("เพิ่ม", "Add")}</button>{extraCategories.some(item=>optionKey(item.name)===optionKey(category)) && <><button type="button" className="category-edit-button" title={ui("แก้ไขหมวดหมู่", "Edit category")} aria-label={ui("แก้ไขหมวดหมู่ ", "Edit category ")+category} onClick={()=>openCategoryEdit(category)}><Icon name="edit" size={18}/></button><button type="button" className="category-delete-button" title={ui("ลบหมวดหมู่", "Delete category")} aria-label={ui("ลบหมวดหมู่ ", "Delete category ")+category} onClick={()=>requestCategoryDeletion(category)}><Icon name="trash" size={18}/></button></>}</section>
          {category !== "รายการที่ต้องซื้อ" && <><div className="filter-chips" ref={filterChipsRef}><button type="button" className={`filter-chip ${endingSoon ? "selected" : ""}`} aria-pressed={endingSoon} onClick={() => { setEndingSoon((current) => !current); if (tab === "services") setTab("items"); }}><Icon name="bell" size={14}/> {ui("กำลังจะหมด", "Running out soon")}</button>{[...categories, ...extraCategories].map(({ name, icon }) => <button type="button" key={name} className={`filter-chip ${category === name ? "selected" : ""}`} aria-pressed={category === name} onClick={() => openCategory(name)}><Icon name={icon} size={14}/> {categoryLabel(name, language)}</button>)}</div></>}
          {hasPeople && <section className="person-filter" aria-label={ui("กรองตามคนใช้", "Filter by person")}>
            <strong>{ui("คนใช้", "For whom")}</strong>
            <div className="person-filter-tabs" role="group" aria-label={ui("เลือกคนใช้", "Choose a person")}>
              <button type="button" className={activePerson === null ? "selected" : ""} aria-pressed={activePerson === null} onClick={() => setPersonFilter(null)}>{ui("ทั้งหมด", "All")}</button>
              {peopleOptions.map(([person, count], index) => <button type="button" data-person-color={index % 6} key={person} className={activePerson === person ? "selected" : ""} aria-pressed={activePerson === person} onClick={() => setPersonFilter(person)}>{person || ui("ไม่ระบุคนใช้", "Unassigned")}<span>{count}</span></button>)}
            </div>
          </section>}
          <section className="section-block list-page"><div className="section-heading"><div><h2>{category === "รายการที่ต้องซื้อ" ? ui("รายการที่ต้องซื้อ", "Shopping list") : endingSoon ? ui("รายการที่กำลังจะหมด", "Running low") : tab === "services" ? ui("สิทธิ์และบริการ", "Services") : tab === "items" ? ui("รายการของในบ้าน", "Household records") : ui("ประวัติทั้งหมด", "All history")}</h2><p>{ui("พบ", "Found")} {displayEntries.length} {ui("รายการ", "records")}</p></div>{category === "รายการที่ต้องซื้อ" ? <button type="button" className="primary-button" onClick={openShoppingAdd}><Icon name="plus" size={16}/>{ui("เพิ่มที่ต้องซื้อ", "Add to buy")}</button> : <button type="button" className="primary-button" onClick={openCurrentForm}><Icon name="plus" size={16}/>{copy.add}</button>}</div>{category === "รายการที่ต้องซื้อ" && <><div className="shopping-list-tabs" role="tablist" aria-label={ui("สถานะรายการที่ต้องซื้อ", "Shopping list status")}><button type="button" role="tab" aria-selected={shoppingView === "pending"} className={shoppingView === "pending" ? "selected" : ""} onClick={() => setShoppingView("pending")}>{ui("ยังไม่ได้ซื้อ", "To buy")}<span>{entries.filter((entry) => entry.kind === "shopping" && !entry.shopping?.completedAt).length}</span></button><button type="button" role="tab" aria-selected={shoppingView === "completed"} className={shoppingView === "completed" ? "selected" : ""} onClick={() => setShoppingView("completed")}>{ui("ซื้อแล้ว", "Purchased")}<span>{entries.filter((entry) => entry.kind === "shopping" && entry.shopping?.completedAt).length}</span></button></div>{shoppingView === "completed" && <div className="shopping-history-filters"><label className="search-field"><Icon name="search" size={18}/><input value={shoppingHistorySearch} onChange={(event) => setShoppingHistorySearch(event.target.value)} placeholder={ui("ค้นหาชื่อสินค้า ร้าน หรือหน่วย...", "Search item, store, or unit...")}/></label><div className="shopping-history-date"><DatePicker value={shoppingHistoryDate} onChange={setShoppingHistoryDate} language={language} placeholder={ui("เลือกวันที่ซื้อ", "Purchase date")}/></div>{(shoppingHistorySearch || shoppingHistoryDate) && <button type="button" className="shopping-filter-clear" onClick={() => { setShoppingHistorySearch(""); setShoppingHistoryDate(""); }}>{ui("ล้าง", "Clear")}</button>}</div>}</>}<div className="recent-list">{displayEntries.length ? displayEntries.map((entry) => endingSoon && entry.stock ? <LowStockRow key={entry.id} entry={entry} language={language} pending={pendingShoppingByItem.get(entry.id)} onOpen={() => openDetail(entry.id)} onShopping={() => { const pending = pendingShoppingByItem.get(entry.id); if (pending) openDetail(pending.id); else addToShopping(entry); }}/> : entry.transfer ? <TransferRow key={entry.id} entry={entry as TransferRecord} language={language} onOpen={()=>openDetail(entry.id)} onEdit={()=>setTransferEditor({scope:transferScope,entry:entry as TransferRecord,householdId})} onRemove={()=>removeEntry(entry)}/> : entry.asset || entry.assetTopic ? <AssetRow key={entry.id} entry={entry} language={language} onOpen={openDetail}/> : isPlaceRecord(entry) ? <PlaceRow key={entry.id} entry={entry} language={language} onOpen={openDetail} onStar={togglePlaceStar}/> : entry.kind === "shopping" ? <ShoppingRow key={entry.id} entry={entry} language={language} onOpen={() => openDetail(entry.id)} onBuy={() => openShoppingBuy(entry)} onEdit={() => openShoppingEdit(entry)} onRemove={() => removeEntry(entry)}/> : <EntryRow key={entry.id} categoryIcon={extraCategories.find((category) => category.name === entry.category)?.icon} entry={entry} language={language} onOpen={() => openDetail(entry.id)} onConsume={() => consumed(entry)} onStockUse={() => recordStockUse(entry)} onEdit={() => editEntry(entry)} onRenew={() => renewService(entry)} onAddToShopping={() => addToShopping(entry)} onBuyAgain={() => buyAgain(entry)} onRemove={() => removeEntry(entry)} onProgressStyle={(style) => setEntries((prev) => prev.map((item) => item.id === entry.id ? { ...item, progressStyle: style } : item))}/>) : <div className="empty-state"><span><Icon name={category === "รายการที่ต้องซื้อ" ? "cart" : "package"} size={27}/></span><strong>{category === "รายการที่ต้องซื้อ" ? shoppingView === "completed" ? ui("ยังไม่มีรายการที่ซื้อแล้ว", "No purchased items yet") : ui("ยังไม่มีรายการที่ต้องซื้อ", "Shopping list is empty") : endingSoon ? ui("ยังไม่มีรายการที่กำลังจะหมด", "Nothing is running out soon") : ui("ยังไม่มีรายการในหมวดนี้", "No records in this category")}</strong><p>{category === "รายการที่ต้องซื้อ" ? shoppingView === "completed" ? ui("ประวัติจะปรากฏหลังจากกดซื้อแล้ว", "Purchased items will appear here") : ui("เพิ่มสินค้าเพื่อเตรียมรายการซื้อครั้งถัดไป", "Add an item for your next shopping trip") : endingSoon ? ui("รายการจะปรากฏเมื่ออยู่ในช่วงวันที่ตั้งแจ้งเตือน", "Records appear when they reach their alert window.") : ui("ลองเพิ่มบันทึกใหม่ หรือเลือกหมวดหมู่อื่น", "Add a record or choose another category.")}</p>{(category !== "รายการที่ต้องซื้อ" || shoppingView === "pending") && <button className="primary-button" onClick={openCurrentForm}><Icon name="plus" size={16}/>{ui("เพิ่มรายการ", "Add record")}</button>}</div>}</div></section>
        </>}
        </>}
        {tab !== "settings" && <footer className="page-footer"><span>บ้านของเรา <i>•</i> พื้นที่เล็ก ๆ สำหรับทุกเรื่องในบ้าน</span><button onClick={() => void exportData()} disabled={backupBusy}><Icon name="download" size={14}/> {backupBusy ? ui("กำลังสำรอง...", "Preparing...") : ui("สำรองข้อมูล", "Back up data")}</button></footer>}
      </div>
      {showInstallBanner && <aside className="pwa-install-tab" aria-label={ui("ติดตั้งแอป", "Install app")}><span className="pwa-install-icon"><Icon name="download" size={23}/></span><span className="pwa-install-copy"><strong>{language === "th" ? "ติดตั้ง (Install)" : "Install"}</strong><small>{installPlatform === "ios" ? ui("เพิ่มไว้บนหน้าจอโฮมของ iPhone หรือ iPad", "Add to your iPhone or iPad Home Screen") : ui("เปิดใช้งานแบบแอปเต็มหน้าจอ", "Use it like a full-screen app")}</small></span><button type="button" className="pwa-install-button" onClick={() => void installPwa()}>{ui("ติดตั้ง", "Install")}</button><button type="button" className="pwa-install-close" aria-label={ui("ซ่อนแถบติดตั้ง", "Hide install prompt")} onClick={dismissInstallBanner}><Icon name="close" size={15}/></button></aside>}
      {showInstallGuide && <div className="modal-backdrop pwa-install-guide-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowInstallGuide(false); }}><section className="pwa-install-guide" role="dialog" aria-modal="true" aria-labelledby="pwa-install-title"><button type="button" className="icon-button pwa-guide-close" aria-label={ui("ปิด", "Close")} onClick={() => setShowInstallGuide(false)}><Icon name="close" size={18}/></button><span className="pwa-guide-icon"><Icon name="download" size={28}/></span><h2 id="pwa-install-title">{installPlatform === "ios" ? ui("ติดตั้งบน iPhone หรือ iPad", "Install on iPhone or iPad") : ui("ติดตั้งบน Android", "Install on Android")}</h2><p>{ui("ติดตั้งแล้วจะเปิดจากหน้าจอโฮม ใช้งานเต็มจอ และให้ความรู้สึกเหมือนแอป", "Open it from your Home Screen in a full-screen app experience.")}</p>{installPlatform === "ios" ? <ol><li>{ui("เปิดหน้านี้ด้วย Safari", "Open this page in Safari.")}</li><li>{ui("แตะปุ่ม แชร์ ที่แถบเครื่องมือ", "Tap the Share button in the toolbar.")}</li><li>{ui("เลือก เพิ่มไปยังหน้าจอโฮม", "Choose Add to Home Screen.")}</li><li>{ui("แตะ เพิ่ม เพื่อยืนยัน", "Tap Add to confirm.")}</li></ol> : <ol><li>{ui("แตะเมนู ⋮ ของเบราว์เซอร์", "Tap the browser menu ⋮.")}</li><li>{ui("เลือก ติดตั้งแอป หรือ เพิ่มไปยังหน้าจอหลัก", "Choose Install app or Add to Home screen.")}</li><li>{ui("แตะ ติดตั้ง เพื่อยืนยัน", "Tap Install to confirm.")}</li></ol>}<button type="button" className="primary-button pwa-guide-done" onClick={() => setShowInstallGuide(false)}>{ui("เข้าใจแล้ว", "Got it")}</button></section></div>}
      {showMore && <MoreMenuDrawer language={language} activeId={tab} onClose={() => setShowMore(false)} onNavigate={(id) => openTab(id as Tab)}
        items={[{id:"notes",label:ui(notesCategory,"Notes"),icon:"file"},{ id: "vehicles", label: categoryLabel(assetCategories.vehicle, language), icon: "car" }, { id: "houses", label: categoryLabel(assetCategories.house, language), icon: "home" }, { id: "preparations", label: ui(preparationCategory, "Things to prepare"), icon: "checklist" }, {id:"product-prices",label:ui(productPriceCategory,"Product prices"),icon:"tag"},{id:"transfers",label:ui(transferCategory,"Transfers"),icon:"transfer"}, ...navItems.filter(item=>item.id==="travel"||item.id==="vault"), { id: "calendar", label: ui("ปฏิทิน", "Calendar"), icon: "calendar" }, navItems.find(item=>item.id==="settings")!]}/>}
      <nav className="mobile-nav">
        {navItems.slice(0, 2).map((item) => <button type="button" key={item.id} className={tab === item.id ? "selected" : ""} onClick={() => openTab(item.id)}><Icon name={item.icon} size={21}/><span>{item.id === "home" ? ui("หน้าแรก", "Home") : item.label}</span></button>)}
        <button type="button" className="mobile-add" onClick={openCurrentForm} aria-label={copy.add}><span className="mobile-add-disc"><Icon name="plus" size={32}/></span><b>{ui("เพิ่ม", "Add")}</b></button>
        <button type="button" className={tab === "services" ? "selected" : ""} onClick={() => openTab("services")}><Icon name="spark" size={21}/><span>{ui("บริการ", "Services")}</span></button>
        <button type="button" className={showMore || ["vehicles", "houses", "travel", "vault", "calendar", "settings"].includes(tab) ? "selected" : ""} aria-expanded={showMore} aria-controls={showMore ? "mobile-more-menu" : undefined} onClick={() => setShowMore((current) => !current)}><Icon name="dots" size={21}/><span>{ui("เพิ่มเติม", "More")}</span></button>
      </nav>
    </section>

    {selectedEntryId && <section className="detail-page" aria-label={ui("รายละเอียด", "Details")}>
      <header className="detail-page-header"><button type="button" className="detail-back-button" onClick={closeDetail} aria-label={ui("กลับ", "Back")}><Icon name="chevron" size={20}/></button><div><small>{ui("รายละเอียด", "Details")}</small><strong>{selectedEntry?.name ?? ui("ไม่พบรายการ", "Record not found")}</strong></div></header>
      <div className="detail-page-body">{selectedEntry ? <>{isProductPriceRecord(selectedEntry) ? <ProductPriceDetail entry={selectedEntry as ProductPriceRecord} language={language} onEdit={()=>setPriceEditor({scope:transferScope,entry:selectedEntry as ProductPriceRecord})} onRemove={()=>removeEntry(selectedEntry)}/> : selectedEntry.category===notesCategory ? <NoteDetail entry={selectedEntry as NoteRecord} language={language} onEdit={()=>setNoteEditor({scope:transferScope,entry:selectedEntry as NoteRecord})} onRemove={()=>removeEntry(selectedEntry)}/> : selectedEntry.transfer ? <TransferDetail entry={selectedEntry as TransferRecord} language={language} onEdit={()=>setTransferEditor({scope:transferScope,entry:selectedEntry as TransferRecord,householdId})} onRemove={()=>removeEntry(selectedEntry)}/> : selectedEntry.asset || selectedEntry.assetTopic ? <AssetDetail entry={selectedEntry as AssetRecord} entries={entries} language={language} onOpen={openDetail} onEdit={() => openAssetEditor(selectedEntry.asset?.type ?? entries.find(entry => entry.id === selectedEntry.assetTopic?.parentId)?.asset?.type ?? "house", selectedEntry as AssetRecord)} onAddTopic={() => openAssetEditor(selectedEntry.asset?.type ?? "house", undefined, selectedEntry.id)} onDelete={() => removeEntry(selectedEntry)}/> : isPlaceRecord(selectedEntry) ? <PlaceDetail entry={selectedEntry} language={language} onEdit={() => openPlaceEditor(undefined, selectedEntry)} onDelete={() => removeEntry(selectedEntry)} onStar={togglePlaceStar}/> : selectedEntry.kind === "calendar" && selectedEntry.calendar ? <CalendarDetail entry={selectedEntry} entries={entries} language={language} occurrenceDate={selectedOccurrenceDate ?? selectedEntry.calendar.start} onOpenEntry={openDetail} onOpenTravel={() => openTravelFromCalendar(selectedEntry, selectedOccurrenceDate ?? undefined)} onEdit={() => { if (!isPastOccurrence(selectedEntry, selectedOccurrenceDate ?? selectedEntry.calendar!.start)) { setCalendarEditId(selectedEntry.id); closeDetail(); } }} onDelete={() => removeCalendarOccurrence(selectedEntry, selectedOccurrenceDate ?? selectedEntry.calendar!.start)}/> : selectedEntry.kind === "shopping" ? <ShoppingRow entry={selectedEntry} linkedEntry={entries.find((entry) => entry.id === selectedEntry.shopping?.linkedEntryId)} language={language} detailMode onOpen={() => {}} onOpenLinked={openDetail} onBuy={() => openShoppingBuy(selectedEntry)} onEdit={() => openShoppingEdit(selectedEntry)} onRemove={() => removeEntry(selectedEntry)}/> : <EntryRow categoryIcon={extraCategories.find((category) => category.name === selectedEntry.category)?.icon} entry={selectedEntry} language={language} detailMode onDeletePhoto={(index) => setPhotoDeleteTarget({ kind: "entry", entryId: selectedEntry.id, index })} onConsume={() => consumed(selectedEntry)} onStockUse={() => recordStockUse(selectedEntry)} onEdit={() => editEntry(selectedEntry)} onRenew={() => renewService(selectedEntry)} onAddToShopping={() => addToShopping(selectedEntry)} onBuyAgain={() => buyAgain(selectedEntry)} onRemove={() => removeEntry(selectedEntry)} onProgressStyle={(style) => setEntries((prev) => prev.map((entry) => entry.id === selectedEntry.id ? { ...entry, progressStyle: style } : entry))}/>}<RecordAppearance entry={selectedEntry.kind === "shopping" && selectedEntry.shopping?.linkedEntryId ? { ...selectedEntry, photos: (() => { const linked = entries.find(entry => entry.id === selectedEntry.shopping?.linkedEntryId); return linked?.photos?.length ? linked.photos : linked?.photo ? [linked.photo] : selectedEntry.photos; })() } : selectedEntry} icon={selectedEntry.asset?.type === "vehicle" ? "car" : selectedEntry.asset ? "home" : categories.find(item => item.name === selectedEntry.category)?.icon ?? extraCategories.find(item => item.name === selectedEntry.category)?.icon ?? "file"} language={language} onChange={cardPresentation => { if(selectedEntry.transfer&&privateTransfers.some(entry=>entry.id===selectedEntry.id)){try{privateStore.save({...selectedEntry,cardPresentation} as TransferRecord);setNotice(ui("บันทึกการแสดงรายการแล้ว","List appearance saved"),"success");}catch{setNotice(ui("บันทึกข้อมูลส่วนตัวไม่สำเร็จ","Could not save private record"),"error");}return;} setEntries(current => current.map(entry => entry.id === selectedEntry.id ? { ...entry, cardPresentation } : entry)); setNotice(ui("บันทึกการแสดงรายการแล้ว", "List appearance saved"), "success"); }}/>{Boolean(selectedEntry.medicine?.reminders?.length) && <section className="purchase-history"><div className="section-heading"><h2>{ui("เวลาแจ้งเตือน", "Reminder times")}</h2></div>{selectedEntry.medicine?.reminders?.map((reminder) => <div className="purchase-history-row" key={reminder.meal}><span>{reminder.meal} · {reminder.message || `${ui("ถึงเวลากิน", "Time for")} ${selectedEntry.name}`}</span><strong>{reminder.time}</strong></div>)}</section>}{selectedEntry.kind === "item" && !isFinanceRecord(selectedEntry) && <PurchaseHistory entry={selectedEntry} language={language} onAddToShopping={() => addToShopping(selectedEntry)} onBuyAgain={() => buyAgain(selectedEntry)} onEdit={(purchase) => editPurchase(selectedEntry, purchase)}/>}</> : <div className="empty-state"><strong>{ui("ไม่พบรายการนี้", "Record not found")}</strong><button type="button" className="primary-button" onClick={closeDetail}>{ui("กลับ", "Back")}</button></div>}</div>
    </section>}

    {contactOpen && <ConfirmationPopup labelledBy="contact-dialog-title" onCancel={() => setContactOpen(false)}><section className="contact-modal" role="dialog" aria-modal="true" aria-labelledby="contact-dialog-title"><header className="section-heading"><h2 id="contact-dialog-title">{ui("ติดต่อ", "Contact")}</h2><button type="button" className="secondary-button" onClick={() => setContactOpen(false)}><Icon name="back" size={16}/>{ui("กลับ", "Back")}</button></header><ContactPanel key={contactThread || "new"} language={language} userId={signedInUserId} admin={appAdmin} initialThread={contactThread}/></section></ConfirmationPopup>}
    {cloudEnabled && appAdmin && showAdmin && <AdminPanel language={language} onClose={() => setShowAdmin(false)}/>}

    {transferEditor && transferEditor.householdId===householdId && transferEditor.scope===transferScope && <TransferEditor key={householdId+":"+(transferEditor.entry?.id??"new")} entry={transferEditor.entry} entries={[...entries,...privateTransfers]} ownerId={signedInUserId||"local"} sharingAvailable={cloudEnabled&&cloudReady&&Boolean(householdId)} language={language} today={todayValue} onSave={saveTransferRecord} onCancel={()=>setTransferEditor(null)}/>}
    {assetEditor && assetEditor.householdId === householdId && <AssetEditor key={`${householdId}:${assetEditor.entry?.id ?? assetEditor.parentId ?? assetEditor.type}`} target={assetEditor} language={language} today={todayValue} onSave={saveAssetRecord} onCancel={() => setAssetEditor(null)}/>}

    {placeEditor && placeEditor.householdId === householdId && <PlaceEditor entry={placeEditor.entry} initialGroup={placeEditor.group} language={language}
      today={todayValue} onSave={savePlace} onCancel={() => setPlaceEditor(null)}/>}

    {purchaseEditEntry && purchaseToEdit && <PurchaseEditor key={purchaseEditEntry.id + purchaseToEdit.id} name={purchaseEditEntry.name} purchase={purchaseToEdit} language={language}
      stores={[...new Set(entries.flatMap((entry) => [entry.store ?? "", ...(entry.purchases ?? []).map((purchase) => purchase.store)]).filter(Boolean))]}
      onSave={savePurchaseEdit} onCancel={() => setPurchaseEditTarget(null)}/>}
    {shoppingDialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShoppingDialog(null); }}>
      <form className="entry-modal shopping-modal" onSubmit={saveShopping}>
        <div className="modal-top"><div><span className="modal-kicker">{ui("รายการที่ต้องซื้อ", "Shopping list")}</span><h2>{shoppingDialog === "add" ? ui("เพิ่มรายการที่ต้องซื้อ", "Add to shopping list") : ui("แก้ไขรายการที่ต้องซื้อ", "Edit shopping item")}</h2></div><button type="button" className="icon-button" onClick={() => setShoppingDialog(null)} aria-label={ui("ปิด", "Close")}><Icon name="close"/></button></div>
        <><div className="form-label">{ui("ชื่อสินค้า หรือเลือกรายการเดิม", "Product or existing record")}<CategorySelect value={shoppingForm.name} memoryGroup="products" options={entries.filter((entry) => entry.kind === "item" && !isFinanceRecord(entry)).map((entry) => entry.name)} allowCreate language={language} placeholder={ui("ค้นหาหรือพิมพ์ชื่อใหม่", "Search or enter a new name")} onChange={(name) => { const linked = entries.find((entry) => entry.kind === "item" && !isFinanceRecord(entry) && optionKey(entry.name) === optionKey(name)); setShoppingForm((current) => ({ ...current, name, linkedEntryId: linked?.id ?? "", targetCategory: linked?.category ?? current.targetCategory, unit: linked?.purchases?.at(-1)?.unit ?? current.unit })); }}/></div>{!shoppingForm.linkedEntryId && <div className="form-label">{ui("หมวดหมู่เมื่อซื้อแล้ว", "Category after purchase")}<CategorySelect value={shoppingForm.targetCategory} options={["ของใช้ในบ้าน", "ยาและสุขภาพ", ...extraCategories.map((item) => item.name)]} allowCreate language={language} onChange={(value) => setShoppingForm((current) => ({ ...current, targetCategory: value }))}/></div>}<div className="form-row"><label className="form-label">{ui("จำนวนที่ต้องซื้อ", "Quantity to buy")}<input type="number" min="0.01" step="any" required value={shoppingForm.quantity} onChange={(event) => setShoppingForm((current) => ({ ...current, quantity: event.target.value }))}/></label><div className="form-label">{ui("หน่วยที่ซื้อ", "Purchase unit")}<CategorySelect value={shoppingForm.unit} memoryGroup="units" options={purchaseUnitOptions} allowCreate language={language} onChange={(value) => setShoppingForm((current) => ({ ...current, unit: value }))}/></div></div><div className="form-label">{ui("วันที่ต้องซื้อ", "Buy by date")}<DatePicker value={shoppingForm.dueDate} onChange={(value) => setShoppingForm((current) => ({ ...current, dueDate: value }))} language={language}/></div></>
        <label className="form-label">{ui("รายละเอียดเพิ่มเติม", "Details")}<textarea value={shoppingForm.note} onChange={(event) => setShoppingForm((current) => ({ ...current, note: event.target.value }))}/></label>
        <RecordAppearance initiallyOpen entry={{ photo:entries.find(entry=>entry.id===shoppingForm.linkedEntryId)?.photo, photos:entries.find(entry=>entry.id===shoppingForm.linkedEntryId)?.photos, cardPresentation: recordPresentation }} icon="cart" language={language} onChange={setRecordPresentation}/><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShoppingDialog(null)}>{ui("ยกเลิก", "Cancel")}</button><button className="primary-button" type="submit">{shoppingDialog === "add" ? ui("เพิ่มรายการ", "Add item") : ui("บันทึกการแก้ไข", "Save changes")}</button></div>
      </form>
    </div>}

    {modal && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) { setModal(null); setEditingEntry(null); } }}>
      <form className="entry-modal record-form" onSubmit={saveEntry} aria-labelledby="record-form-title">
        <div className="modal-top"><div><span className="modal-kicker">{modal === "category" ? ui("หมวดหมู่", "Categories") : categoryLabel(form.category, language)}</span><h2 id="record-form-title">{recordTitle}</h2></div><button type="button" className="icon-button" onClick={() => { setModal(null); setEditingEntry(null); }} aria-label="ปิด"><Icon name="close"/></button></div>
        {modal === "purchase" && <><label className="form-label">{ui("รายการ", "Item")}<input value={form.name} readOnly/></label><div className="form-label">{ui("ซื้อจากร้าน *", "Store *")}<CategorySelect value={form.store} memoryGroup="stores" options={[...new Set(entries.flatMap((entry) => [entry.store ?? "", ...(entry.purchases ?? []).map((purchase) => purchase.store)]).filter(Boolean))]} allowCreate language={language} placeholder={ui("ค้นหาหรือเพิ่มร้าน", "Search or add a store")} onChange={(value) => { setForm({ ...form, store: value }); }}/></div><label className="form-label">{ui("ราคาต่อหน่วย (บาท)", "Unit price (THB)")}<input type="number" min="0" step="0.01" required value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })}/></label><div className="purchase-total-preview"><span>{ui("รายจ่ายรวม", "Total expense")}</span><strong>฿{currency(formPurchaseTotal)}</strong><small>{form.purchaseQuantity || "0"} × ฿{currency(Number(form.price) || 0)}</small></div><div className="form-row"><label className="form-label">{ui("จำนวนที่ซื้อ", "Quantity purchased")}<input type="number" min={shoppingTargetId ? "0.01" : "1"} step={shoppingTargetId ? "any" : "1"} required value={form.purchaseQuantity} onChange={(event) => setForm({ ...form, purchaseQuantity: event.target.value })}/></label><div className="form-label">{ui("หน่วยที่ซื้อ", "Purchase unit")}<CategorySelect value={form.purchaseUnit} memoryGroup="units" options={purchaseUnitOptions} allowCreate language={language} onChange={(value) => setForm({ ...form, purchaseUnit: value })}/></div></div>{form.price.trim() && purchaseTargetEntry?.packaging && <div className="purchase-history-card-details">{purchaseUnitPrices({price:formPurchaseTotal,quantity:Number(form.purchaseQuantity),unit:form.purchaseUnit},purchaseTargetEntry.packaging).map(item=><span key={item.unit}><small>{ui("ราคาต่อ","Price per ")}{item.unit}</small><strong>฿{currency(item.price)}</strong></span>)}</div>}{purchasePackaging && <p className="purchase-unit-note">{ui(`ข้อมูลบรรจุ: 1 ${purchasePackaging.innerUnit} = ${purchasePackaging.unitsPerInner} ${purchasePackaging.baseUnit}${purchasePackaging.outerUnit ? ` · 1 ${purchasePackaging.outerUnit} = ${(purchasePackaging.innersPerOuter ?? 1) * purchasePackaging.unitsPerInner} ${purchasePackaging.baseUnit}` : ""} · ซื้อ ${form.purchaseQuantity || 0} ${form.purchaseUnit} = เพิ่ม ${formCalculatedStock ?? 0} ${purchasePackaging.baseUnit}`, "Package conversion and calculated stock are applied automatically")}</p>}<div className="form-label">{ui("วันที่ซื้อ", "Purchase date")}<DatePicker value={form.paidDate} onChange={(value) => setForm({ ...form, paidDate: value })} placeholder={ui("เลือกวันที่ซื้อ", "Choose purchase date")}/></div>{purchaseTargetEntry?.stock && <label className="form-label">{ui(`จำนวนที่เพิ่มเข้า (${purchaseTargetEntry.stock.unit})`, `Quantity added (${purchaseTargetEntry.stock.unit})`)}<input className="calculated-stock-input" type="number" min="0" step="any" placeholder="0" readOnly={formCalculatedStock !== null} value={formCalculatedStock !== null ? String(formCalculatedStock) : form.stockAddedQuantity} onChange={(event) => setForm({ ...form, stockAddedQuantity: event.target.value })}/>{formCalculatedStock !== null && <small className="calculated-stock-note">{ui("อ่านอย่างเดียว · คำนวณจากขนาดบรรจุ × จำนวนที่ซื้อ", "Read only · package size × purchase quantity")}</small>}</label>}</>}
        {modal === "category" ? <label className="form-label">{ui("ชื่อหมวดหมู่", "Category name")}
          <input autoFocus required placeholder={ui("เช่น ของใช้สัตว์เลี้ยง", "e.g. Pet supplies")} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })}/>
        </label> : modal !== "purchase" && <section className="record-form-section">
          <RecordFormHeading icon={recordKind === "service" ? "spark" : recordKind === "note" ? "file" : financeForm ? "wallet" : "tag"} title={ui("ข้อมูลพื้นฐาน", "Record details")}/>
          {modal !== "item" && !(modal === "edit" && recordKind === "item") && <div className="record-category-choice"><small>{ui("กำลังเพิ่มในหมวด", "Adding to category")}</small><strong>{categoryLabel(form.category,language)}</strong></div>}
          {modal === "item" || (modal === "edit" && recordKind === "item") ? <div className={`form-label record-category-choice${chooseCategoryFirst&&!form.category?" needs-category":""}`}>{ui("หมวดหมู่", "Category")}<small>{form.category?ui("กำลังเพิ่มในหมวด ","Adding to ")+categoryLabel(form.category,language):ui("ยังไม่เลือกหมวดหมู่ — กรุณาเลือกก่อน", "No category selected — choose one first")}</small>
            <CategorySelect focusOnMount={chooseCategoryFirst&&!form.category} placeholder={ui("ยังไม่เลือกหมวดหมู่","No category selected")} value={form.category} options={recordCategoryOptions} language={language} allowCreate={modal === "item" || !financeForm} onChange={(value) => {
              if(value===productPriceCategory){setModal(null);setChooseCategoryFirst(false);openTab("product-prices");setPriceEditor({scope:transferScope});return;}
              if(value===notesCategory){setModal(null);setChooseCategoryFirst(false);setCategory(notesCategory);setTab("notes");setNoteEditor({scope:transferScope});return;}
              if(value===transferCategory){setModal(null);setChooseCategoryFirst(false);setCategory(transferCategory);setTab("transfers");setTransferEditor({scope:transferScope,householdId});return;}
              setChooseCategoryFirst(false);
              if (["ทั้งหมด", "บันทึกแจ้งเตือน", "รายการที่ต้องซื้อ", placesCategory].includes(value) || (modal === "edit" && (["บริการ", "เอกสาร"].includes(value) || isFinanceCategory(value) !== isFinanceCategory(form.category)))) return;
              if (!categories.some((item) => item.name === value) && !isFinanceCategory(value) && !extraCategories.some((item) => item.name === value) && value !== "อื่น ๆ") {
                setExtraCategories((current) => [...current, { name: value, icon: "tag", color: "blue" }]);
              }
              setForm({ ...form, category: value, stockUnit: form.stockQuantity === "" ? isMedicineCategory(value) ? "เม็ด" : "ชิ้น" : form.stockUnit });
            }}/>
          </div> : null}
          <label className="form-label">{recordKind === "service" ? ui("ชื่อบริการ", "Service name") : recordKind === "note" ? ui("ชื่อเอกสาร", "Document name") : financeForm ? ui("ชื่อรายการเงิน", "Transaction name") : medicineForm ? ui("ชื่อยา / อาหารเสริม", "Medicine or supplement name") : ui("ชื่อสิ่งของ", "Item name")}
            <input autoFocus={modal !== "renew" && !chooseCategoryFirst} disabled={!form.category} required readOnly={modal === "renew"} placeholder={recordPlaceholder} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })}/>
          </label>
          {productForm && <div className="form-label">{ui("สำหรับใคร", "For whom")} <span className="optional">{ui("ไม่บังคับ", "Optional")}</span>
            <CategorySelect value={form.forPerson} memoryGroup="people" options={["ตัวเอง", "แม่", "พ่อ", "ลูก", "ส่วนกลาง"]} allowCreate language={language}
              placeholder={ui("เลือกหรือพิมพ์ชื่อ", "Choose or enter a name")} onChange={(value) => setForm({ ...form, forPerson: value })}/>
          </div>}
        </section>}
        {financeForm && <section className="record-form-section">
          <RecordFormHeading icon="wallet" title={ui("รายละเอียดรายรับ-รายจ่าย", "Transaction details")}/>
          {form.category === "รายรับ-รายจ่าย" && <fieldset className="transfer-direction"><legend>{ui("ประเภทรายการ", "Transaction type")}</legend>{(["income","expense"] as const).map(type=><label key={type}><input type="radio" name="finance-transaction" checked={form.transaction===type} onChange={()=>setForm({...form,transaction:type})}/>{type==="income"?ui("รายรับ","Income"):ui("รายจ่าย","Expense")}</label>)}</fieldset>}
          <div className="form-row">
            <label className="form-label">{transaction === "income" ? ui("รายรับ (บาท)", "Income (THB)") : ui("รายจ่าย (บาท)", "Expense (THB)")}
              <input type="number" min="0" step="0.01" required={modal !== "edit" || editingEntry?.price != null} placeholder="0.00" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })}/>
            </label>
            <div className="form-label">{ui("วันที่ทำรายการ", "Transaction date")}
              <DatePicker value={form.paidDate} onChange={(value) => setForm({ ...form, paidDate: value })} language={language}/>
            </div>
          </div>
        </section>}
        {productForm && !isMedicineEntry(form.category, form.name) && <label className="stock-toggle"><input type="checkbox" checked={form.useReminders} onChange={(event) => setForm({ ...form, useReminders: event.target.checked })}/><span className="stock-toggle-mark"><Icon name="check" size={13}/></span><span><strong>{ui("ต้องแจ้งเตือนเวลากินหรือใช้งาน", "Remind me when to eat or use this")}</strong><small>{ui("ตั้งเวลาแยกตามช่วงของวันได้", "Set a time for each part of the day")}</small></span></label>}
        {medicineForm && <section className="record-form-section medicine-form-section">
          <RecordFormHeading icon="clock" title={ui("วิธีใช้ยา / อาหารเสริม", "Medicine instructions")} description={ui("บันทึกตามฉลากหรือคำแนะนำจากผู้เชี่ยวชาญ", "Follow the label or guidance from a professional")}/>
          <label className="form-label">{ui("ใช้สำหรับ / แก้อะไร", "Purpose / condition")} <span className="optional">{ui("ไม่บังคับ", "Optional")}</span><input placeholder={ui("เช่น ลดไข้ แก้แพ้ หรือบำรุงประสาท", "e.g. fever, allergy, nerve support")} value={form.medPurpose} onChange={(event) => setForm({ ...form, medPurpose: event.target.value })}/></label>
          <fieldset className="meal-picker"><legend>รับประทานช่วงไหน</legend><div className="meal-options">{["เช้า", "กลางวัน", "เย็น", "ก่อนนอน"].map((meal) => <label key={meal} className={`meal-option ${form.medMeals.includes(meal) ? "selected" : ""}`}><input type="checkbox" checked={form.medMeals.includes(meal)} onChange={() => setForm((current) => ({ ...current, medMeals: current.medMeals.includes(meal) ? current.medMeals.filter((item) => item !== meal) : [...current.medMeals, meal], medReminders: current.medMeals.includes(meal) ? current.medReminders.filter((item) => item.meal !== meal) : [...current.medReminders, { meal, time: medicineSettings.times[meal] ?? "08:00", message: "" }] }))}/><span>{meal}</span></label>)}</div></fieldset>
          <div className="form-row"><label className="form-label">สัมพันธ์กับอาหาร<select value={form.medFoodTiming} onChange={(event) => setForm({ ...form, medFoodTiming: event.target.value })}><option value="">ไม่ระบุ</option><option>ก่อนอาหาร</option><option>หลังอาหาร</option><option>พร้อมอาหาร</option><option>ไม่เกี่ยวกับอาหาร</option></select></label><label className="form-label">รับประทานทุก ๆ <span className="optional">ไม่บังคับ</span><div className="input-with-unit"><input type="number" min="1" placeholder="เช่น 8" value={form.medFrequencyHours} onChange={(event) => setForm({ ...form, medFrequencyHours: event.target.value })}/><span>ชั่วโมง</span></div></label></div>
          <div className="form-row"><label className="form-label">ครั้งละเท่าไร<input type="number" min="0" step="any" placeholder="เช่น 1" value={form.medDose} onChange={(event) => setForm({ ...form, medDose: event.target.value })}/></label><div className="form-label">หน่วย<CategorySelect value={form.medDoseUnit} memoryGroup="units" options={["เม็ด", "แคปซูล", "ช้อนชา", "ช้อนโต๊ะ", "มิลลิลิตร", "หยด", "ซอง", "ครั้ง", "อื่น ๆ"]} allowCreate placeholder="ค้นหาหรือเพิ่มหน่วย" onChange={(value) => setForm({ ...form, medDoseUnit: value })}/></div></div>
          <label className="form-label">รายละเอียดเพิ่มเติม <span className="optional">ไม่บังคับ</span><textarea rows={2} placeholder="เช่น ดื่มน้ำตาม 1 แก้ว หรือคำแนะนำจากฉลากยา" value={form.medDetails} onChange={(event) => setForm({ ...form, medDetails: event.target.value })}/></label>
        </section>}
        {medicineForm && <section className="record-form-section">
          <RecordFormHeading icon="package" title={ui("บรรจุภัณฑ์และรูปยา", "Packaging and photos")}/>
          <section className="packaging-form-section"><div className="medicine-form-heading"><span className="medicine-form-icon"><Icon name="package" size={16}/></span><div><strong>{ui("รูปแบบบรรจุ", "Package conversion")}</strong><small>{ui("ใช้คำนวณจำนวนคงเหลืออัตโนมัติเมื่อบันทึกการซื้อ", "Used to calculate stock automatically when recording a purchase")}</small></div></div><div className="packaging-equation"><div className="form-label">{ui("หน่วยย่อย", "Base unit")}<CategorySelect value={form.packageBaseUnit} memoryGroup="units" options={["เม็ด", "แคปซูล", "ซอง", "มล.", "กรัม"]} allowCreate onChange={(value) => setForm({ ...form, packageBaseUnit: value, stockUnit: value })}/></div><div className="packaging-pair"><label className="form-label">{ui(`จำนวน${form.packageBaseUnit || "หน่วย"}ต่อ${form.packageInnerUnit || "บรรจุภัณฑ์"}`, "Base units per inner package")}<input type="number" min="1" step="1" value={form.packageUnitsPerInner} onChange={(event) => setForm({ ...form, packageUnitsPerInner: event.target.value })}/></label><div className="form-label">{ui("หน่วยบรรจุชั้นที่ 1", "Inner package")}<CategorySelect value={form.packageInnerUnit} memoryGroup="units" options={["แผง", "ขวด", "ซอง", "หลอด"]} allowCreate onChange={(value) => setForm({ ...form, packageInnerUnit: value })}/></div></div><div className="packaging-pair"><label className="form-label">{ui(`จำนวน${form.packageInnerUnit || "หน่วย"}ต่อ${form.packageOuterUnit || "บรรจุภัณฑ์"}`, "Inner packages per outer package")}<input type="number" min="1" step="1" value={form.packageInnersPerOuter} onChange={(event) => setForm({ ...form, packageInnersPerOuter: event.target.value })}/></label><div className="form-label">{ui("หน่วยบรรจุชั้นที่ 2", "Outer package")}<CategorySelect value={form.packageOuterUnit} memoryGroup="units" options={["กล่อง", "แพ็ก", "ชุด"]} allowCreate onChange={(value) => setForm({ ...form, packageOuterUnit: value })}/></div></div></div><p>{ui(`ตัวอย่าง: 1 ${form.packageInnerUnit || "แผง"} = ${form.packageUnitsPerInner || 0} ${form.packageBaseUnit || "เม็ด"} · 1 ${form.packageOuterUnit || "กล่อง"} = ${(Number(form.packageUnitsPerInner) || 0) * (Number(form.packageInnersPerOuter) || 0)} ${form.packageBaseUnit || "เม็ด"}`, `Example: 1 ${form.packageInnerUnit} = ${form.packageUnitsPerInner} ${form.packageBaseUnit}`)}</p></section>
          <div className="medicine-photo-field"><span className="medicine-photo-label">รูปถ่ายยา <small>เพิ่มได้สูงสุด 3 รูป · รูปละไม่เกิน 1 MB</small></span><div className="medicine-photo-grid">{form.photos.map((photo, index) => <div className="medicine-photo-preview" key={photo}><img src={photo} alt={`รูปยาที่แนบ ${index + 1}`}/><button type="button" className="photo-cover-choice" aria-label={ui(`ใช้รูปที่ ${index + 1} แสดงในรายการ`, `Use photo ${index + 1} on the list`)} aria-pressed={recordPresentation?.mode !== "icon" && (recordPresentation?.photoIndex ?? 0) === index} onClick={()=>setRecordPresentation(current=>({...current,mode:"photo",photoIndex:index}))}><Icon name="check" size={13}/>{ui("แสดงหน้ารายการ", "List photo")}</button><button type="button" className="medicine-photo-remove" aria-label={`ลบรูปที่ ${index + 1}`} onClick={() => setPhotoDeleteTarget({ kind: "form", index })}><Icon name="trash" size={14}/></button></div>)}{form.photos.length < 3 && <><label className="medicine-photo-button"><Icon name="camera" size={18}/><span><strong>ถ่ายรูป</strong><small>เปิดกล้องหลัง</small></span><input type="file" accept="image/*" capture="environment" onChange={async (event) => { const input = event.currentTarget; const file = input.files?.[0]; if (!file) return; try { const photo = await compressPhoto(file); setForm((current) => current.photos.length < 3 ? { ...current, photos: [...current.photos, photo] } : current); } catch { setNotice(ui("รูปต้องย่อให้เหลือไม่เกิน 1 MB","Photos must be reduced to 1 MB or less."), "error"); } finally { input.value = ""; } }}/></label><label className="medicine-photo-button"><Icon name="package" size={18}/><span><strong>เลือกรูป</strong><small>เลือกได้หลายรูป</small></span><input type="file" accept="image/*" multiple onChange={async (event) => { const input = event.currentTarget; const files = Array.from(input.files ?? []).slice(0, 3); if (!files.length) return; try { const photos = await Promise.all(files.map((file) => compressPhoto(file))); setForm((current) => ({ ...current, photos: [...current.photos, ...photos].slice(0, 3) })); if (files.length > 3) setNotice(ui("เลือกได้สูงสุด 3 รูป","Choose up to 3 photos."), "error"); } catch { setNotice(ui("มีรูปที่ย่อให้เหลือไม่เกิน 1 MB ไม่สำเร็จ","Some photos could not be reduced to 1 MB or less."), "error"); } finally { input.value = ""; } }}/></label></>}</div></div>
        </section>}
        {medicineForm && form.medMeals.length > 0 && <section className="record-form-section medicine-reminder-group">
          <section className="medicine-reminder-fields"><div className="medicine-form-heading"><span className="medicine-form-icon"><Icon name="bell" size={16}/></span><div><strong>{ui("เวลาแจ้งเตือน", "Reminder times")}</strong><small>{ui("ตั้งเวลาและข้อความสำหรับแต่ละมื้อ", "Set a time and message for each meal")}</small></div></div>{form.medMeals.map((meal) => { const reminder = form.medReminders.find((item) => item.meal === meal); const defaultTime = medicineSettings.times[meal] ?? "08:00"; return <div className="reminder-meal-row" key={meal}><label className="stock-toggle"><input type="checkbox" checked={Boolean(reminder)} onChange={(event) => setForm((current) => ({ ...current, medReminders: event.target.checked ? [...current.medReminders, { meal, time: defaultTime, message: "" }] : current.medReminders.filter((item) => item.meal !== meal) }))}/><span>{meal}</span></label>{reminder && <div className="form-row"><label className="form-label">{ui("เวลา", "Time")}<input type="time" value={reminder.time} onChange={(event) => setForm((current) => ({ ...current, medReminders: current.medReminders.map((item) => item.meal === meal ? { ...item, time: event.target.value } : item) }))}/></label><label className="form-label">{ui("ข้อความแจ้งเตือน", "Reminder text")}<input placeholder={ui(`ได้เวลากิน ${form.name || "ยา"}`, `Time for ${form.name || "medicine"}`)} value={reminder.message} onChange={(event) => setForm((current) => ({ ...current, medReminders: current.medReminders.map((item) => item.meal === meal ? { ...item, message: event.target.value } : item) }))}/></label></div>}</div>; })}</section>
          {form.medReminders.length > 0 && <section className="calendar-recipient-fields"><strong>{ui("ผู้รับแจ้งเตือนยารายการนี้", "Medicine reminder recipients")}</strong><div className="calendar-recipient-modes"><button type="button" className={medicineRecipientMode === "all" ? "selected" : ""} aria-pressed={medicineRecipientMode === "all"} onClick={() => setMedicineRecipientMode("all")}>{ui("ทุกคนในบ้าน", "Everyone at home")}</button><button type="button" className={medicineRecipientMode === "selected" ? "selected" : ""} aria-pressed={medicineRecipientMode === "selected"} onClick={() => setMedicineRecipientMode("selected")}>{ui("เลือกเป็นรายคน", "Choose people")}</button></div>{medicineRecipientMode === "selected" && <div className="calendar-recipient-list">{householdPeople.map((person) => <label key={person.user_id}><input type="checkbox" checked={medicineRecipientIds.includes(person.user_id)} onChange={(event) => setMedicineRecipientIds((current) => event.target.checked ? [...current, person.user_id] : current.filter((id) => id !== person.user_id))}/><span><strong>{person.display_name || person.email}</strong><small>{person.email}</small></span></label>)}{householdPeopleError && <ErrorFeedback message={householdPeopleError}/>}{!householdPeople.length && !householdPeopleError && <p>{ui("กำลังโหลดสมาชิก...", "Loading members...")}</p>}</div>}</section>}
        </section>}
        {productForm && <section className="record-form-section stock-form-section">
          <RecordFormHeading icon="package" title={ui("จำนวนคงเหลือ", "Stock on hand")}/>
          <label className="stock-toggle"><input type="checkbox" checked={form.trackStock} onChange={(event) => setForm({ ...form, trackStock: event.target.checked })}/><span className="stock-toggle-mark"><Icon name="check" size={13}/></span><span><strong>คำนวณจำนวนวันที่ใช้ได้ถึง</strong><small>คำนวณจากจำนวนคงเหลือ ÷ จำนวนที่ใช้ต่อวัน</small></span></label>
          {form.trackStock && <div className="stock-fields"><div className="form-row"><label className="form-label">จำนวนที่มีอยู่<input type="number" min="0" step="any" placeholder="เช่น 30" value={form.stockQuantity} onChange={(event) => setForm({ ...form, stockQuantity: event.target.value })}/></label><div className="form-label">หน่วย<CategorySelect value={form.stockUnit} memoryGroup="units" options={["เม็ด", "แคปซูล", "ชิ้น", "ขวด", "กล่อง", "ซอง", "มล.", "กรัม", "ครั้ง"]} allowCreate placeholder="ค้นหาหรือเพิ่มหน่วย" onChange={(value) => setForm({ ...form, stockUnit: value })}/></div></div><div className="form-row"><label className="form-label">ใช้เฉลี่ยต่อวัน<input type="number" min="0.01" step="any" placeholder="เช่น 2" value={form.stockDailyUse} onChange={(event) => setForm({ ...form, stockDailyUse: event.target.value })}/></label><label className="form-label">แจ้งเตือนก่อนหมด (วัน)<input type="number" min="0" max="365" step="1" placeholder={String(medicineSettings.alertDays)} value={form.alertDays} onChange={(event) => setForm({ ...form, alertDays: event.target.value })}/></label></div><p className="stock-preview">{formStockDays !== null && formStockDate ? <><strong>{stockRunoutLabel(formStockDays, language, formStockDate)}</strong> · {language === "en" ? "Alert" : "แจ้งเตือนก่อนหมด"} {form.alertDays || medicineSettings.alertDays} {language === "en" ? "days early" : "วัน"}</> : (language === "en" ? "Enter quantity and daily use to calculate the estimated date." : "ระบุจำนวนที่มีและจำนวนที่ใช้ต่อวันเพื่อคำนวณวันหมด")}</p></div>}
          {form.trackStock && <label className="stock-toggle auto-use-toggle"><input type="checkbox" checked={form.stockAutoDeduct} onChange={(event) => setForm({ ...form, stockAutoDeduct: event.target.checked })}/><span className="stock-toggle-mark"><Icon name="check" size={13}/></span><span><strong>{ui("หักจำนวนอัตโนมัติ", "Deduct automatically")}</strong><small>{ui("หักตามจำนวนที่ใช้เฉลี่ยทุกวัน หากปิดให้กดบันทึกการใช้เอง", "Deduct the daily use each day. Turn off to record use manually.")}</small></span></label>}
        </section>}
        {recordKind === "service" && <section className="record-form-section">
          <RecordFormHeading icon="spark" title={modal === "renew" ? ui("รายละเอียดรอบใหม่", "New round details") : ui("จำนวนสิทธิ์และการชำระเงิน", "Service allowance and payment")}/>
          <label className="form-label">{modal === "edit" ? ui("ยอดที่จ่ายสะสม (บาท)", "Total paid (THB)") : ui("ยอดที่จ่ายรอบนี้ (บาท)", "Paid this round (THB)")}
            <input type="number" min="0" step="0.01" placeholder="0.00" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })}/>
          </label>
          <div className="form-row"><label className="form-label">{modal === "renew" ? ui("จำนวนที่ซื้อรอบนี้", "Purchased this round") : ui("สิทธิ์ทั้งหมดในรอบนี้", "Total allowance this round")}<input type="number" min="1" required placeholder="10" value={form.total} onChange={(event) => setForm({ ...form, total: event.target.value })}/></label><div className="form-label">{ui("หน่วย", "Unit")}{modal === "renew" ? <input value={form.unit} readOnly/> : <CategorySelect value={form.unit} memoryGroup="units" options={["ครั้ง", "ชั่วโมง", "เครื่อง", "ใบ"]} allowCreate placeholder="ค้นหาหรือเพิ่มหน่วย" onChange={(value) => setForm({ ...form, unit: value })}/>}</div></div>
          <div className="form-row"><div className="form-label">วันที่จ่าย<DatePicker value={form.paidDate} onChange={(value) => setForm({ ...form, paidDate: value })} placeholder="เลือกวันที่จ่าย"/></div><div className="form-label">วันที่เริ่มต้น<DatePicker value={form.startDate} onChange={(value) => setForm({ ...form, startDate: value })} placeholder="เลือกวันเริ่มต้น"/></div></div>
          {modal === "renew" && <div className="service-round-preview">
            <span>{ui("ยกมาจากรอบก่อน", "Carried over")} <strong>{currency(carryPreview)} {form.unit}</strong></span>
            <span>{ui("ใช้ได้ในรอบใหม่", "New round allowance")} <strong>{currency(carryPreview + Math.max(0, Number(form.total) || 0))} {form.unit}</strong></span>
          </div>}
          {modal !== "renew" && <section className="stock-form-section"><label className="stock-toggle"><input type="checkbox" checked={form.serviceAutoDeduct} onChange={(event) => setForm({ ...form, serviceAutoDeduct: event.target.checked })}/><span className="stock-toggle-mark"><Icon name="check" size={13}/></span><span><strong>{ui("หักสิทธิ์อัตโนมัติ", "Deduct service uses automatically")}</strong><small>{ui("เริ่มนับจากวันที่เริ่มต้น และหักเมื่อครบแต่ละรอบ", "Count from the start date and deduct after each interval.")}</small></span></label>{form.serviceAutoDeduct && <div className="stock-fields"><div className="form-row"><label className="form-label">{ui("หักครั้งละ", "Deduct each time")}<input type="number" min="1" step="1" required value={form.serviceAutoAmount} onChange={(event) => setForm({ ...form, serviceAutoAmount: event.target.value })}/></label><label className="form-label">{ui("ทุกกี่วัน", "Every how many days")}<input type="number" min="1" step="1" required value={form.serviceAutoEveryDays} onChange={(event) => setForm({ ...form, serviceAutoEveryDays: event.target.value })}/></label></div></div>}</section>}
        </section>}
        {recordKind === "note" && <section className="record-form-section document-form-section"><span className="medicine-photo-label">ไฟล์เอกสาร <small>ไฟล์ละไม่เกิน 1 MB</small></span><div className="medicine-photo-grid">{form.attachments.map((attachment, index) => <div className="medicine-photo-preview document-preview" key={attachment.data}><Icon name="file" size={21}/><small>{attachment.name}</small><button type="button" className="medicine-photo-remove" aria-label={`ลบไฟล์ที่ ${index + 1}`} onClick={() => setPhotoDeleteTarget({ kind: "attachment", index })}><Icon name="trash" size={14}/></button></div>)}{form.attachments.length < 3 && <><label className="medicine-photo-button"><Icon name="camera" size={18}/><span><strong>ถ่ายรูป</strong><small>ย่ออัตโนมัติ</small></span><input type="file" accept="image/*" capture="environment" onChange={async (event) => { const input = event.currentTarget; const file = input.files?.[0]; if (!file) return; try { const attachment = await documentAttachment(file); setForm((current) => ({ ...current, attachments: [...current.attachments, attachment].slice(0, 3) })); } catch { setNotice(ui("ไฟล์ต้องมีขนาดไม่เกิน 1 MB","Files must be 1 MB or less."), "error"); } finally { input.value = ""; } }}/></label><label className="medicine-photo-button"><Icon name="file" size={18}/><span><strong>อัปโหลดไฟล์</strong><small>รูปภาพหรือ PDF</small></span><input type="file" accept="image/*,application/pdf" onChange={async (event) => { const input = event.currentTarget; const file = input.files?.[0]; if (!file) return; try { const attachment = await documentAttachment(file); setForm((current) => ({ ...current, attachments: [...current.attachments, attachment].slice(0, 3) })); } catch { setNotice(ui("ไฟล์ต้องมีขนาดไม่เกิน 1 MB","Files must be 1 MB or less."), "error"); } finally { input.value = ""; } }}/></label></>}</div></section>}
        {modal === "category" && <section className="record-form-section"><RecordFormHeading icon={newCategoryIcon} title={ui("เลือกไอคอนหมวดหมู่", "Category icon")}/><IconPicker value={newCategoryIcon} onChange={setNewCategoryIcon} language={language}/><fieldset className="category-color-picker"><legend>{ui("สีไอคอน", "Icon color")}</legend><div>{["#3565f6","#9b6bd3","#d96583","#299b82","#c99634","#df7446","#487d9b","#687386"].map(color=><button type="button" key={color} style={{backgroundColor:color}} aria-label={ui("สี ","Color ")+color} aria-pressed={newCategoryColor===color} onClick={()=>setNewCategoryColor(color)}><Icon name={newCategoryIcon} size={23}/>{newCategoryColor===color&&<Icon name="check" size={12}/>}</button>)}</div><label>{ui("เลือกสีอื่น", "Custom color")}<input type="color" value={newCategoryColor} onChange={event=>setNewCategoryColor(event.target.value)}/><span>{newCategoryColor}</span></label></fieldset></section>}
        {recordKind === "note" && <RecordReminderFields value={documentReminder} onChange={setDocumentReminder} language={language}/>}
        {modal !== "category" && modal !== "purchase" && modal !== "renew" && <RecordAppearance initiallyOpen entry={{ photos: form.photos, attachments: form.attachments, cardPresentation: recordPresentation }} icon={[...categories,...extraCategories].find(item=>item.name===form.category)?.icon ?? "tag"} language={language} onChange={setRecordPresentation}/>}
        {modal !== "category" && modal !== "purchase" && <label className="form-label">{recordKind === "note" ? ui("รายละเอียดเอกสาร", "Document details") : ui("หมายเหตุ", "Notes")} <span className="optional">{ui("ไม่บังคับ", "Optional")}</span><textarea rows={3} placeholder={ui("เพิ่มรายละเอียดที่อยากจำ...", "Add details...")} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })}/></label>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => { setModal(null); setEditingEntry(null); }}>{ui("ยกเลิก", "Cancel")}</button><button type="submit" disabled={modal!=="category"&&modal!=="purchase"&&!form.category} className="primary-button"><Icon name="check" size={17}/> {modal === "category" ? editingCategory ? ui("บันทึกการแก้ไข", "Save changes") : ui("สร้างหมวดหมู่", "Create category") : modal === "renew" ? "บันทึกการซื้อเพิ่ม" : modal === "purchase" ? ui("บันทึกการซื้อ", "Save purchase") : modal === "edit" ? "บันทึกการแก้ไข" : "บันทึกข้อมูล"}</button></div>
        <p className="local-note"><Icon name="shield" size={14}/> {cloudEnabled ? ui("ข้อมูลจะบันทึกออนไลน์ในบ้านนี้", "Saved online to this household") : ui("ข้อมูลจะบันทึกในอุปกรณ์นี้", "Saved on this device")}</p>
      </form>
    </div>}
    {priceEditor&&priceEditor.scope===transferScope&&<ProductPriceEditor key={priceEditor.entry?.id??"new-price"} entry={priceEditor.entry} entries={entries.filter(isProductPriceRecord) as ProductPriceRecord[]} language={language} today={todayValue} actor={userDisplayName||ui("คุณ","You")} onCancel={()=>setPriceEditor(null)} onSave={entry=>{if(priceEditor.scope!==transferScope)return;setEntries(current=>current.some(item=>item.id===entry.id)?current.map(item=>item.id===entry.id?entry:item):[entry,...current]);setPriceEditor(null);setNotice(ui("บันทึกราคาสินค้าแล้ว","Product price saved"),"success");}}/>}
    {noteEditor&&noteEditor.scope===transferScope&&<NoteEditor key={noteEditor.entry?.id??"new-note"} entry={noteEditor.entry} language={language} today={todayValue} actor={userDisplayName||ui("คุณ","You")} onCancel={()=>setNoteEditor(null)} onSave={entry=>{if(noteEditor.scope!==transferScope)return;setEntries(current=>current.some(item=>item.id===entry.id)?current.map(item=>item.id===entry.id?entry:item):[entry,...current]);setNoteEditor(null);setNotice(ui("บันทึกโน้ตแล้ว","Note saved"),"success");}}/>}
    {categoryDeleteTarget && categoryDeleteTarget.householdId === householdId && <ConfirmationPopup labelledBy="delete-category-title" onCancel={()=>{if(!categoryDeletionBusy)setCategoryDeleteTarget(null);}}><section className="confirm-modal" role="alertdialog" aria-labelledby="delete-category-title"><span className="confirm-icon"><Icon name="trash" size={22}/></span><h2 id="delete-category-title">{ui("ลบหมวดหมู่นี้?", "Delete this category?")}</h2><p><strong>{categoryDeleteTarget.name}</strong></p><p>{ui("ลบได้เฉพาะหมวดหมู่ที่สร้างเองและไม่มีข้อมูลอยู่ภายใน", "Only an empty custom category can be deleted.")}</p><div className="confirm-actions"><button type="button" className="secondary-button" disabled={categoryDeletionBusy} onClick={()=>setCategoryDeleteTarget(null)}>{ui("ยกเลิก", "Cancel")}</button><button type="button" className="danger-button" disabled={categoryDeletionBusy} onClick={()=>void confirmCategoryDeletion()}><Icon name="trash" size={16}/>{categoryDeletionBusy ? ui("กำลังตรวจสอบ…", "Checking…") : ui("ลบหมวดหมู่", "Delete category")}</button></div></section></ConfirmationPopup>}
    {deleteTarget && (!deleteTarget.transfer || effectiveEntries.some(entry=>entry.id===deleteTarget.id)) && <ConfirmationPopup labelledBy="delete-title" onCancel={() => setDeleteTarget(null)}><section className="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-description"><span className="confirm-icon"><Icon name="trash" size={22}/></span><h2 id="delete-title">ลบรายการนี้?</h2><p id="delete-description">ต้องการลบ <strong>“{deleteTarget.name}”</strong> ใช่ไหม<br/>{deleteTarget.asset ? ui("หัวข้อย่อยและการแจ้งเตือนของรายการนี้จะถูกลบด้วย", "All topics and reminders for this profile will also be deleted.") : ui("การลบนี้ไม่สามารถย้อนกลับได้", "This cannot be undone.")}</p><div className="confirm-actions"><button className="secondary-button" onClick={() => setDeleteTarget(null)}>ยกเลิก</button><button className="danger-button" onClick={confirmRemove}><Icon name="trash" size={16}/> ลบรายการ</button></div></section></ConfirmationPopup>}
    {deleteOccurrenceTarget && <ConfirmationPopup labelledBy="delete-occurrence-title" onCancel={() => setDeleteOccurrenceTarget(null)}><section className="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-occurrence-title"><span className="confirm-icon"><Icon name="trash" size={22}/></span><h2 id="delete-occurrence-title">{ui("ลบนัดหมายที่ทำซ้ำ?", "Delete recurring appointment?")}</h2><p><strong>“{deleteOccurrenceTarget.entry.name}”</strong> · {dateLabel(deleteOccurrenceTarget.date, language)}</p><div className="confirm-actions"><button type="button" className="secondary-button" onClick={() => setDeleteOccurrenceTarget(null)}>{ui("ยกเลิก", "Cancel")}</button><button type="button" className="danger-button" onClick={confirmRemoveOccurrence}>{ui("ลบเฉพาะครั้งนี้", "This occurrence")}</button><button type="button" className="danger-button" onClick={() => { const entry = deleteOccurrenceTarget.entry; setDeleteOccurrenceTarget(null); removeEntry(entry); }}>{ui("ลบทั้งชุด", "Entire series")}</button></div></section></ConfirmationPopup>}
    {deletePastAppointmentsOpen && <ConfirmationPopup labelledBy="delete-past-title" onCancel={() => setDeletePastAppointmentsOpen(false)}><section className="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-past-title" aria-describedby="delete-past-description"><span className="confirm-icon"><Icon name="trash" size={22}/></span><h2 id="delete-past-title">{ui("ลบนัดหมายที่ผ่านไปแล้ว?", "Delete past appointments?")}</h2><p id="delete-past-description">{ui(`จะลบนัดหมายที่ผ่านไปแล้ว ${pastAppointmentCount} รายการ การลบนี้ไม่สามารถย้อนกลับได้`, `This will delete ${pastAppointmentCount} past appointments. This cannot be undone.`)}</p><div className="confirm-actions"><button type="button" className="secondary-button" onClick={() => setDeletePastAppointmentsOpen(false)}>{ui("ยกเลิก", "Cancel")}</button><button type="button" className="danger-button" disabled={pastAppointmentCount === 0} onClick={confirmRemovePastAppointments}><Icon name="trash" size={16}/>{ui("ลบทั้งหมด", "Delete all")}</button></div></section></ConfirmationPopup>}
    {photoDeleteTarget && <ConfirmationPopup labelledBy="photo-delete-title" onCancel={() => setPhotoDeleteTarget(null)}><section className="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="photo-delete-title" aria-describedby="photo-delete-description"><span className="confirm-icon"><Icon name="trash" size={22}/></span><h2 id="photo-delete-title">{photoDeleteTarget.kind === "attachment" ? ui("ลบไฟล์แนบนี้?", "Delete this attachment?") : ui("ลบรูปภาพนี้?", "Delete this photo?")}</h2><p id="photo-delete-description">{ui("ไฟล์ที่ลบจากรายการจะถูกลบจากที่เก็บออนไลน์หลังบันทึกข้อมูล", "The file will also be removed from online storage after the record is saved.")}</p><div className="confirm-actions"><button type="button" className="secondary-button" onClick={() => setPhotoDeleteTarget(null)}>{ui("ยกเลิก", "Cancel")}</button><button type="button" className="danger-button" onClick={confirmPhotoRemove}><Icon name="trash" size={16}/>{ui("ลบไฟล์", "Delete file")}</button></div></section></ConfirmationPopup>}
  </main></DropdownOptionsProvider></RecordPeopleProvider>;
}

function CalendarPage({ entries, language, householdId, focusDate, editTarget, openRequest, onEditDone, onSave, onUpdate, onDelete, onDeletePast, onOpenEntry, onEditorChange }: {
  onEditorChange: (open: boolean) => void;
  entries: Entry[]; language: Language; householdId: string; focusDate: string | null; editTarget?: Entry; openRequest: number; onEditDone: () => void;
  onSave: (entry: Entry) => void; onUpdate: (entry: Entry) => void;
  onDelete: (entry: Entry, occurrenceDate: string) => void; onDeletePast: () => void; onOpenEntry: (id: string, occurrenceDate?: string) => void;
}) {
  const ui = (th: string, en: string) => language === "en" ? en : th;
  const [month, setMonth] = useState(() => new Date(`${(focusDate ?? today()).slice(0, 7)}-01T00:00:00`));
  const [selected, setSelected] = useState(() => focusDate ?? today());
  const [showForm, setShowForm] = useState(false);
  useLayoutEffect(() => {
    onEditorChange(showForm);
    return () => onEditorChange(false);
  }, [showForm, onEditorChange]);
  const [name, setName] = useState("");
  const [type, setType] = useState<"appointment" | "contract">("appointment");
  const [start, setStart] = useState(today());
  const [end, setEnd] = useState("");
  const [duration, setDuration] = useState("1");
  const [durationUnit, setDurationUnit] = useState<"days" | "months" | "years">("years");
  const [time, setTime] = useState("09:00");
  const [remindMinutes, setRemindMinutes] = useState("60");
  const [message, setMessage] = useState("");
  const [linkedEntryId, setLinkedEntryId] = useState("");
  const [locationUrl, setLocationUrl] = useState("");
  const [repeatFrequency, setRepeatFrequency] = useState<"none" | CalendarRecurrence["frequency"]>("none");
  const [repeatInterval, setRepeatInterval] = useState("1");
  const [repeatWeekdays, setRepeatWeekdays] = useState<number[]>([calendarWeekday(today())]);
  const [repeatMonthlyDay, setRepeatMonthlyDay] = useState("start");
  const [repeatUntil, setRepeatUntil] = useState("");
  const [formError, setFormError] = useState("");
  const [people, setPeople] = useState<HouseholdPerson[]>([]);
  const [peopleError, setPeopleError] = useState("");
  const [recipientMode, setRecipientMode] = useState<"all" | "selected">("all");
  const [recipientIds, setRecipientIds] = useState<string[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [calendarPresentation, setCalendarPresentation] = useState<CardPresentation | undefined>(undefined);

  useEffect(() => {
    if (!householdId) { setPeople([]); return; }
    let current = true;
    listHouseholdPeople(householdId).then((items) => { if (current) { setPeople(items); setPeopleError(""); } }).catch((cause) => { if (current) { setPeople([]); setPeopleError(cause instanceof Error ? cause.message : String(cause)); } });
    return () => { current = false; };
  }, [householdId]);

  useEffect(() => {
    if (!editTarget?.calendar) return;
    const calendar = editTarget.calendar;
    setName(editTarget.name);
    setType(calendar.type);
    setStart(calendar.start);
    setEnd(calendar.end ?? "");
    setTime(calendar.time || "09:00");
    setRemindMinutes(String(calendar.remindMinutes ?? 0));
    setMessage(calendar.message ?? "");
    setLinkedEntryId(calendar.linkedEntryId ?? "");
    setLocationUrl(calendar.locationUrl ?? "");
    setRepeatFrequency(calendar.recurrence?.frequency ?? "none");
    setRepeatInterval(String(calendar.recurrence?.interval ?? 1));
    setRepeatWeekdays(calendar.recurrence?.weekdays ?? [calendarWeekday(calendar.start)]);
    setRepeatMonthlyDay(String(calendar.recurrence?.monthlyDay ?? "start"));
    setRepeatUntil(calendar.recurrence?.until ?? "");
    setRecipientMode(calendar.recipientIds ? "selected" : "all");
    setRecipientIds(calendar.recipientIds ?? []);
    setCalendarPresentation(editTarget.cardPresentation);
    setPhotos(editTarget.photos ?? (editTarget.photo ? [editTarget.photo] : []));
    setFormError("");
    setShowForm(true);
  }, [editTarget?.id]);

  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const firstWeekday = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  const iso = (day: number) => `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const calendarEntries = currentTravelEntries(entries).filter((entry) => entry.kind === "calendar" && entry.calendar);
  const pastAppointments = calendarEntries.filter((entry) => !entry.travel && entry.calendar?.type === "appointment" && calendarHasPastOccurrence(entry.calendar));
  const dayEntries = calendarEntries.filter((entry) => calendarEntryOccursOn(entry, selected)).sort((a, b) => (a.calendar?.time ?? "").localeCompare(b.calendar?.time ?? ""));
  const calculatedEnd = (() => {
    if (!start || !Number(duration)) return "";
    const date = new Date(`${start}T00:00:00`);
    const count = Math.max(1, Number(duration));
    if (durationUnit === "years") date.setFullYear(date.getFullYear() + count);
    else if (durationUnit === "months") date.setMonth(date.getMonth() + count);
    else date.setDate(date.getDate() + count);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  })();
  const closeForm = () => { setShowForm(false); setFormError(""); onEditDone(); };
  const openNew = () => {
    setCalendarPresentation(undefined);
    onEditDone();
    setName(""); setType("appointment"); setStart(selected); setEnd(""); setDuration("1");
    setDurationUnit("years"); setTime("09:00"); setRemindMinutes("60");
    setMessage(""); setLinkedEntryId(""); setLocationUrl(""); setRepeatFrequency("none"); setRepeatInterval("1"); setRepeatWeekdays([calendarWeekday(selected)]); setRepeatMonthlyDay("start"); setRepeatUntil(""); setRecipientMode("all"); setRecipientIds([]); setPhotos([]); setFormError(""); setShowForm(true);
  };
  useEffect(() => { if (openRequest > 0) openNew(); }, [openRequest]);
  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !start) return;
    if (editTarget && isPastAppointment(editTarget)) {
      setFormError(ui("นัดหมายนี้ผ่านไปแล้ว แก้ไขไม่ได้", "This appointment has passed and cannot be edited."));
      return;
    }
    const interval = Number(repeatInterval);
    if (type === "appointment" && repeatFrequency !== "none" && (!Number.isInteger(interval) || interval < 1 || interval > 365)) { setFormError(ui("ระบุรอบทำซ้ำเป็นจำนวนเต็ม 1–365", "Enter a repeat interval from 1 to 365.")); return; }
    if (type === "appointment" && repeatFrequency === "weekly" && repeatWeekdays.length === 0) { setFormError(ui("เลือกอย่างน้อย 1 วันในสัปดาห์", "Select at least one weekday.")); return; }
    if (type === "appointment" && repeatFrequency !== "none" && repeatUntil && repeatUntil < start) { setFormError(ui("วันสิ้นสุดการทำซ้ำต้องไม่ก่อนวันเริ่มต้น", "Repeat end date must not be before the start date.")); return; }
    if (editTarget && type === "appointment" && repeatFrequency === "none" && calendarDateAtOrBefore(start, time)) { setFormError(ui("กรุณาเลือกวันและเวลาที่ยังไม่ผ่านไป", "Choose a future date and time.")); return; }
    const location = type === "appointment" ? locationUrl.trim() : "";
    if (location && !safeLocationUrl(location)) {
      setFormError(ui("กรุณาใส่ลิงก์สถานที่ที่ขึ้นต้นด้วย https:// หรือ http://", "Enter a location link starting with https:// or http://"));
      return;
    }
    if (recipientMode === "selected" && !recipientIds.some((id) => people.some((person) => person.user_id === id))) { setFormError(ui("เลือกสมาชิกที่จะรับแจ้งเตือนอย่างน้อย 1 คน", "Select at least one family member to notify.")); return; }
    const calendar: CalendarInfo = {
      type, start, end: type === "contract" ? (end || calculatedEnd) : undefined,
      time, remindMinutes: Number(remindMinutes), message: message.trim(),
      linkedEntryId: linkedEntryId || undefined,
      locationUrl: location ? safeLocationUrl(location)! : undefined,
      recipientIds: recipientMode === "selected" ? recipientIds.filter((id) => people.some((person) => person.user_id === id)) : undefined,
      recurrence: type === "appointment" && repeatFrequency !== "none" ? {
        frequency: repeatFrequency, interval,
        weekdays: repeatFrequency === "weekly" ? [...repeatWeekdays].sort((a, b) => a - b) : undefined,
        monthlyDay: repeatFrequency === "monthly" ? repeatMonthlyDay === "last" ? "last" : repeatMonthlyDay === "start" ? Number(start.slice(8, 10)) : Number(repeatMonthlyDay) : undefined,
        until: repeatUntil || undefined,
        excludedDates: editTarget?.calendar?.recurrence?.excludedDates,
        excludedBefore: editTarget?.calendar?.recurrence?.excludedBefore,
      } : undefined,
    };
    if (editTarget) onUpdate({ ...editTarget, name: name.trim(), date: start, calendar, photos, photo: photos[0], cardPresentation: calendarPresentation });
    else onSave({ id: crypto.randomUUID(), name: name.trim(), category: "บันทึกแจ้งเตือน", kind: "calendar", date: start, actor: "คุณ", calendar, photos, photo: photos[0], cardPresentation: calendarPresentation });
    setSelected(start);
    setMonth(new Date(`${start}T00:00:00`));
    closeForm();
  };

  return <section className="calendar-page">
    <div className="calendar-toolbar"><button type="button" className="calendar-clear-past" disabled={!pastAppointments.length} onClick={onDeletePast}><Icon name="trash" size={16}/>{ui(`ลบนัดหมายที่ผ่านไปแล้วทั้งหมด (${pastAppointments.length})`, `Delete all past appointments (${pastAppointments.length})`)}</button><button className="primary-button" type="button" onClick={openNew}><Icon name="plus" size={16}/>{ui("เพิ่มลงปฏิทิน", "Add event")}</button></div>
    <div className="calendar-layout">
      <section className="calendar-panel">
        <div className="calendar-month-header"><button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label={ui("เดือนก่อน", "Previous month")}><Icon name="back" size={18}/></button><strong>{month.toLocaleDateString(language === "en" ? "en-GB" : "th-TH", { month: "long", year: "numeric" })}</strong><button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label={ui("เดือนถัดไป", "Next month")}><Icon name="chevron" size={18}/></button></div>
        <div className="calendar-grid">
          {(language === "en" ? ["M", "T", "W", "T", "F", "S", "S"] : ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"]).map((label, index) => <span className="calendar-weekday" key={`${label}-${index}`}>{label}</span>)}
          {Array.from({ length: firstWeekday }, (_, index) => <span key={`empty-${index}`}/>)}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const date = iso(index + 1);
            const dayEvents = calendarEntries.filter((entry) => calendarEntryOccursOn(entry, date));
            const onlyPastAppointments = dayEvents.length > 0 && dayEvents.every((entry) => isPastOccurrence(entry, date));
            return <button type="button" key={date} className={`calendar-cell ${date === selected ? "selected" : ""} ${date === today() ? "today" : ""} ${onlyPastAppointments ? "past" : ""}`} onClick={() => setSelected(date)}><span>{index + 1}</span>{dayEvents.length > 0 && <i/>}</button>;
          })}
        </div>
      </section>
      <section className="calendar-agenda"><h3>{dateLabel(selected, language)}</h3>
        {dayEntries.length ? dayEntries.map((entry) => {
          const past = isPastOccurrence(entry, selected);
          const travel = entry.travel;
          const label = travel?.kind === "trip" ? ui("วันเดินทาง", "Trip day") : travel ? ui("จุดแวะ", "Trip stop")
            : entry.calendar?.type === "contract" ? ui("สัญญา", "Contract") : ui("นัดหมาย", "Appointment");
          return <RecordListCard key={entry.id} entry={entry} title={entry.name} icon={entry.travel ? "luggage" : entry.calendar?.type === "contract" ? "file" : "calendar"} category={label} owner={entry.forPerson} lines={[{icon:"clock",text:(entry.calendar?.time ?? "") + (past ? " · " + ui("ผ่านไปแล้ว", "Past event") : "")}, ...(entry.calendar?.message ? [{icon:"file",text:entry.calendar.message}] : [])]} language={language} onOpen={() => onOpenEntry(entry.id, selected)}>{!entry.travel && <button type="button" className="row-icon-button delete-icon-button" onClick={() => onDelete(entry, selected)} aria-label={ui("ลบ", "Delete")} title={ui("ลบ", "Delete")}><Icon name="trash" size={16}/></button>}</RecordListCard>;
        }) : <EmptyState icon="calendar" title={ui("ไม่มีรายการในวันนี้", "No events today")} action={ui("เพิ่มแจ้งเตือน", "Add reminder")} onAction={openNew}/>}
      </section>
    </div>
    {showForm && typeof document !== "undefined" && createPortal(<div className="modal-backdrop calendar-form-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }}><form className="entry-modal calendar-form" onSubmit={save}><div className="modal-top"><div><span className="modal-kicker">{ui("บันทึกแจ้งเตือน", "Reminder")}</span><h2>{editTarget ? ui("แก้ไขนัดหมาย", "Edit appointment") : ui("เพิ่มลงปฏิทิน", "Add to calendar")}</h2></div><button type="button" className="icon-button" onClick={closeForm} aria-label={ui("ปิด", "Close")}><Icon name="close"/></button></div>
      {formError && <ErrorFeedback message={formError}/>}
      <label className="form-label">{ui("ชื่อรายการ", "Title")}<input required value={name} onChange={(event) => setName(event.target.value)}/></label>
      <label className="form-label">{ui("ประเภท", "Type")}<select value={type} onChange={(event) => setType(event.target.value as "appointment" | "contract")} disabled={Boolean(editTarget)}><option value="appointment">{ui("นัดหมาย", "Appointment")}</option><option value="contract">{ui("สัญญา", "Contract")}</option></select></label>
      <div className="form-row"><label className="form-label">{ui("วันเริ่มต้น", "Start date")}<input type="date" required value={start} onChange={(event) => { const next = event.target.value; if (repeatWeekdays.length === 1 && repeatWeekdays[0] === calendarWeekday(start)) setRepeatWeekdays([calendarWeekday(next)]); setStart(next); }}/></label><label className="form-label">{ui("เวลา", "Time")}<input type="time" value={time} onChange={(event) => setTime(event.target.value)}/></label></div>
      {type === "contract" && <><div className="form-row"><label className="form-label">{ui("ระยะเวลา", "Duration")}<input type="number" min="1" value={duration} onChange={(event) => setDuration(event.target.value)}/></label><label className="form-label">{ui("หน่วย", "Unit")}<select value={durationUnit} onChange={(event) => setDurationUnit(event.target.value as "days" | "months" | "years")}><option value="years">{ui("ปี", "Years")}</option><option value="months">{ui("เดือน", "Months")}</option><option value="days">{ui("วัน", "Days")}</option></select></label></div><label className="form-label">{ui("วันสิ้นสุด (แก้ไขได้)", "End date (editable)")}<input type="date" value={end || calculatedEnd} onChange={(event) => setEnd(event.target.value)}/></label></>}
      {type === "appointment" && <label className="form-label">{ui("ลิงก์สถานที่ (Location)", "Location link")}<input type="url" inputMode="url" value={locationUrl} onChange={(event) => setLocationUrl(event.target.value)} placeholder="https://maps.google.com/..."/></label>}
      {type === "appointment" && <section className="calendar-repeat-fields"><label className="form-label">{ui("ทำซ้ำ", "Repeat")}<select value={repeatFrequency} onChange={(event) => setRepeatFrequency(event.target.value as typeof repeatFrequency)}><option value="none">{ui("ไม่ทำซ้ำ", "Does not repeat")}</option><option value="daily">{ui("ทุกวัน", "Daily")}</option><option value="weekly">{ui("ทุกสัปดาห์", "Weekly")}</option><option value="monthly">{ui("ทุกเดือน", "Monthly")}</option><option value="yearly">{ui("ทุกปี", "Yearly")}</option></select></label>
        {repeatFrequency !== "none" && <><div className="form-row"><label className="form-label">{ui("ทุกกี่", "Every how many")} {repeatFrequency === "daily" ? ui("วัน", "days") : repeatFrequency === "weekly" ? ui("สัปดาห์", "weeks") : repeatFrequency === "monthly" ? ui("เดือน", "months") : ui("ปี", "years")}<input type="number" min="1" max="365" step="1" required value={repeatInterval} onChange={(event) => setRepeatInterval(event.target.value)}/></label><label className="form-label">{ui("สิ้นสุดการทำซ้ำ (ไม่บังคับ)", "Repeat until (optional)")}<input type="date" min={start} value={repeatUntil} onChange={(event) => setRepeatUntil(event.target.value)}/></label></div>
          {repeatFrequency === "weekly" && <div className="calendar-repeat-weekdays"><span>{ui("วันที่ทำซ้ำ", "Repeat on")}</span><div>{[6, 0, 1, 2, 3, 4, 5].map((day) => <button key={day} type="button" aria-pressed={repeatWeekdays.includes(day)} className={repeatWeekdays.includes(day) ? "selected" : ""} onClick={() => setRepeatWeekdays((current) => current.includes(day) ? current.filter((value) => value !== day) : [...current, day])}>{(language === "en" ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"])[day]}</button>)}</div></div>}
          {repeatFrequency === "monthly" && <label className="form-label">{ui("วันที่ของทุกเดือน", "Day of each month")}<select value={repeatMonthlyDay} onChange={(event) => setRepeatMonthlyDay(event.target.value)}><option value="start">{ui(`ตรงกับวันเริ่มต้น (วันที่ ${Number(start.slice(8, 10)) || 1})`, `Same as start date (day ${Number(start.slice(8, 10)) || 1})`)}</option>{Array.from({ length: 31 }, (_, index) => <option key={index + 1} value={index + 1}>{ui("วันที่", "Day")} {index + 1}</option>)}<option value="last">{ui("วันสุดท้ายของเดือน", "Last day of month")}</option></select><small>{ui("เดือนที่ไม่มีวันที่เลือก จะใช้วันสุดท้ายของเดือน", "Shorter months use their last day.")}</small></label>}
          <p className="calendar-repeat-hint">{ui("หากไม่กำหนดวันสิ้นสุด จะทำซ้ำต่อไปทุกครั้ง และแจ้งเตือนตามรอบที่เลือก", "Without an end date, events and reminders continue on the selected schedule.")}</p></>}
      </section>}
      <section className="calendar-recipient-fields"><strong>{ui("ส่งแจ้งเตือนถึง", "Notify")}</strong><div className="calendar-recipient-modes"><button type="button" className={recipientMode === "all" ? "selected" : ""} aria-pressed={recipientMode === "all"} onClick={() => setRecipientMode("all")}>{ui("ทุกคนในบ้าน", "Everyone at home")}</button><button type="button" className={recipientMode === "selected" ? "selected" : ""} aria-pressed={recipientMode === "selected"} onClick={() => setRecipientMode("selected")}>{ui("เลือกเป็นรายคน", "Choose people")}</button></div>{recipientMode === "selected" && <div className="calendar-recipient-list">{people.map((person) => <label key={person.user_id}><input type="checkbox" checked={recipientIds.includes(person.user_id)} onChange={(event) => setRecipientIds((current) => event.target.checked ? [...current, person.user_id] : current.filter((id) => id !== person.user_id))}/><span><strong>{person.display_name || person.email}</strong><small>{person.email}</small></span></label>)}{peopleError && <ErrorFeedback message={peopleError}/>}{!people.length && !peopleError && <p>{ui("กำลังโหลดสมาชิก...", "Loading members...")}</p>}</div>}</section>
      <div className="form-row"><label className="form-label">{ui("แจ้งเตือนก่อน", "Remind before")}<select value={remindMinutes} onChange={(event) => setRemindMinutes(event.target.value)}><option value="0">{ui("เมื่อถึงเวลา", "At event time")}</option><option value="15">15 {ui("นาที", "minutes")}</option><option value="60">1 {ui("ชั่วโมง", "hour")}</option><option value="1440">1 {ui("วัน", "day")}</option><option value="4320">3 {ui("วัน", "days")}</option><option value="10080">7 {ui("วัน", "days")}</option></select></label><label className="form-label">{ui("เชื่อมกับรายการ", "Linked record")}<select value={linkedEntryId} onChange={(event) => setLinkedEntryId(event.target.value)}><option value="">{ui("ไม่เชื่อม", "None")}</option>{entries.filter((entry) => entry.kind !== "calendar").map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label></div>
      <label className="form-label">{ui("ข้อความแจ้งเตือน", "Reminder text")}<input value={message} onChange={(event) => setMessage(event.target.value)} placeholder={ui("เช่น อย่าลืมเตรียมเอกสาร", "e.g. Bring the documents")}/></label>
      <section className="medicine-photo-field calendar-photo-field"><span className="medicine-photo-label">{ui("รูปประกอบการแจ้งเตือน", "Reminder photos")} <small>{ui("สูงสุด 3 รูป · รูปละไม่เกิน 1 MB", "Up to 3 photos · 1 MB each")}</small></span><div className="medicine-photo-grid">{photos.map((photo, index) => <div className="medicine-photo-preview" key={photo}><img src={photo} alt={ui(`รูปประกอบ ${index + 1}`, `Reminder photo ${index + 1}`)}/><button type="button" className="medicine-photo-remove" aria-label={ui(`ลบรูปที่ ${index + 1}`, `Remove photo ${index + 1}`)} onClick={() => setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index))}><Icon name="trash" size={14}/></button></div>)}{photos.length < 3 && <label className="medicine-photo-button"><Icon name="camera" size={19}/><span><strong>{ui("ถ่ายหรือเลือกรูป", "Take or choose photos")}</strong><small>{ui("เลือกได้หลายรูป", "Multiple photos allowed")}</small></span><input type="file" accept="image/*" multiple onChange={async (event) => { const input = event.currentTarget; const available = Math.max(0, 3 - photos.length); const files = Array.from(input.files ?? []).slice(0, available); if (!files.length) return; try { const nextPhotos = await Promise.all(files.map((file) => compressPhoto(file))); setPhotos((current) => [...current, ...nextPhotos].slice(0, 3)); setFormError(""); } catch { setFormError(ui("มีรูปที่ย่อให้เหลือไม่เกิน 1 MB ไม่สำเร็จ", "A photo could not be compressed below 1 MB.")); } finally { input.value = ""; } }}/></label>}</div></section>
      <RecordAppearance initiallyOpen entry={{photos,cardPresentation:calendarPresentation}} icon="calendar" language={language} onChange={setCalendarPresentation}/>
      <div className="modal-actions"><button type="button" className="secondary-button" onClick={closeForm}>{ui("ยกเลิก", "Cancel")}</button><button type="submit" className="primary-button">{editTarget ? ui("บันทึกการแก้ไข", "Save changes") : ui("บันทึก", "Save")}</button></div>
    </form></div>, document.body)}
  </section>;
}
function CalendarDetail({ entry, entries, language, occurrenceDate, onOpenEntry, onOpenTravel, onEdit, onDelete }: { entry: Entry; entries: Entry[]; language: Language; occurrenceDate: string; onOpenEntry: (id: string) => void; onOpenTravel: () => void; onEdit: () => void; onDelete: () => void }) {
  const calendar = entry.calendar!;
  const trip = entry.travel?.kind === "trip" ? entry.travel : undefined;
  const stop = entry.travel?.kind === "stop" ? entry.travel : undefined;
  const ui = (th: string, en: string) => language === "en" ? en : th;
  const linkedEntry = entries.find((item) => item.id === calendar.linkedEntryId);
  const past = isPastOccurrence(entry, occurrenceDate);
  const location = safeLocationUrl(calendar.locationUrl);
  const minutes = calendar.remindMinutes ?? 0;
  const reminder = minutes === 0 ? ui("เมื่อถึงเวลา", "At event time") : minutes % 1440 === 0 ? `${minutes / 1440} ${ui("วันก่อน", "days before")}` : minutes % 60 === 0 ? `${minutes / 60} ${ui("ชั่วโมงก่อน", "hours before")}` : `${minutes} ${ui("นาทีก่อน", "minutes before")}`;
  return <section className={`calendar-detail-card ${past ? "past" : ""}`}>
    <span className="calendar-detail-kind">{entry.travel ? ui("แผนเดินทาง", "Travel plan") : calendar.type === "contract" ? ui("สัญญา", "Contract") : ui("นัดหมาย", "Appointment")}</span>
    {past && <span className="calendar-detail-past">{ui("ผ่านไปแล้ว", "Past appointment")}</span>}
    <h2>{entry.name}</h2>
    {Boolean(entry.photos?.length || entry.photo) && <div className="calendar-detail-photos">{(entry.photos ?? (entry.photo ? [entry.photo] : [])).map((photo, index) => <img src={photo} alt={ui(`รูปประกอบ ${entry.name} ${index + 1}`, `${entry.name} photo ${index + 1}`)} key={photo}/>)}</div>}
    <dl>
      <div><dt>{ui("วันเริ่มต้น", "Start date")}</dt><dd>{dateLabel(calendar.start, language)}</dd></div>
      {calendar.recurrence && <><div><dt>{ui("วันที่ของครั้งนี้", "This occurrence")}</dt><dd>{dateLabel(occurrenceDate, language)}</dd></div><div><dt>{ui("ทำซ้ำ", "Repeat")}</dt><dd>{recurrenceLabel(calendar.recurrence, language)}</dd></div></>}
      {calendar.end && <div><dt>{ui("วันสิ้นสุด", "End date")}</dt><dd>{dateLabel(calendar.end, language)}</dd></div>}
      {trip?.startTime && <div><dt>{ui("เวลาเริ่มเดินทาง", "Trip start time")}</dt><dd>{trip.startTime}</dd></div>}
      {trip?.endTime && <div><dt>{ui("เวลาสิ้นสุดการเดินทาง", "Trip end time")}</dt><dd>{trip.endTime}</dd></div>}
      <div><dt>{trip ? ui("เวลาแจ้งเตือนแต่ละวัน", "Daily reminder time") : ui("เวลา", "Time")}</dt><dd>{calendar.time || ui("ไม่ระบุ", "Not set")}{stop?.endTime && " – " + stop.endTime}</dd></div>
      {entry.travel?.details && <div><dt>{trip ? ui("รายละเอียดการเดินทาง", "Trip details") : ui("รายละเอียดสถานที่", "Place details")}</dt><dd>{entry.travel.details}</dd></div>}
      {stop?.contact && <div><dt>{ui("ข้อมูลติดต่อ", "Contact information")}</dt><dd>{stop.contact}</dd></div>}
      <div><dt>{ui("แจ้งเตือนก่อน", "Reminder")}</dt><dd>{reminder}</dd></div>
      <div><dt>{ui("ผู้รับแจ้งเตือน", "Recipients")}</dt><dd>{calendar.recipientIds ? ui(`${calendar.recipientIds.length} คนที่เลือก`, `${calendar.recipientIds.length} selected people`) : ui("ทุกคนในบ้าน", "Everyone at home")}</dd></div>
      {calendar.message && <div><dt>{ui("ข้อความแจ้งเตือน", "Reminder text")}</dt><dd>{calendar.message}</dd></div>}
      {location && <div><dt>{ui("สถานที่", "Location")}</dt><dd><a href={location} target="_blank" rel="noopener noreferrer">{ui("เปิดลิงก์สถานที่", "Open location link")}<Icon name="external" size={14}/></a></dd></div>}
      {linkedEntry && <div><dt>{ui("รายการที่เกี่ยวข้อง", "Linked record")}</dt><dd>{linkedEntry.name}</dd></div>}
    </dl>
    <div className="calendar-detail-actions">
      {linkedEntry && <button type="button" className="secondary-button" onClick={() => onOpenEntry(linkedEntry.id)}>{ui("ดูรายการที่เกี่ยวข้อง", "View linked record")}</button>}
      {entry.travel ? <button type="button" className="secondary-button" onClick={onOpenTravel}>{ui("เปิดแผนเดินทาง", "Open travel plan")}</button>
        : <div className="calendar-detail-manage-actions">{calendar.type === "appointment" && !past && <button type="button" className="secondary-button" onClick={onEdit}><Icon name="edit" size={16}/> {ui("แก้ไขนัดหมาย", "Edit appointment")}</button>}<button type="button" className="danger-button" onClick={onDelete}><Icon name="trash" size={16}/> {calendar.recurrence ? ui("ลบนัดหมาย", "Delete occurrence") : ui("ลบรายการ", "Delete event")}</button></div>}
    </div>
  </section>;
}

function CategorySelect({ value, options, language = "th", placeholder, allowCreate = false, memoryGroup, focusOnMount = false, onChange }: { value: string; options: string[]; language?: Language; placeholder?: string; allowCreate?: boolean; memoryGroup?: DropdownGroup; focusOnMount?: boolean; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(focusOnMount);
  const [query, setQuery] = useState("");
  const remembered = useDropdownOptions(memoryGroup);
  const allOptions = uniqueOptions([...options, ...remembered.options, ...(allowCreate ? [value] : [])]);
  const rootRef = useRef<HTMLDivElement>(null);
  const normalizedQuery = optionKey(query);
  const existingOption = allOptions.find((option) => optionKey(option) === normalizedQuery);
  const choose = (candidate: string) => {
    const next = allOptions.find((option) => optionKey(option) === optionKey(candidate)) ?? optionLabel(candidate);
    if (!next) return;
    if (allowCreate) remembered.remember(next);
    onChange(next); setOpen(false); setQuery("");
  };
  const words = normalizedQuery.split(/\s+/).filter(Boolean);
  const filteredOptions = allOptions.filter((option) => {
    const name = optionKey(option);
    return words.every((word) => name.includes(word));
  }).sort((a, b) => {
    const score = (name: string) => optionKey(name).startsWith(normalizedQuery) ? 0 : optionKey(name).includes(normalizedQuery) ? 1 : 2;
    return score(a) - score(b) || a.localeCompare(b, language === "th" ? "th" : "en");
  });

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); setQuery(""); }
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return <div className={`category-select ${open ? "is-open" : ""}`} ref={rootRef}>
    <button type="button" className="category-select-trigger" role="combobox" aria-haspopup="listbox" aria-expanded={open} onClick={() => { setOpen((current) => !current); setQuery(""); }}>
      <span>{value ? categoryLabel(value, language) : placeholder ?? (language === "en" ? "Select category" : "เลือกหมวดหมู่")}</span><Icon name="chevron" size={16}/>
    </button>
    {open && <div className="category-select-menu">
      <label className="category-select-search"><Icon name="search" size={16}/><input autoFocus type="search" placeholder={placeholder ?? (language === "en" ? "Search categories..." : "ค้นหาหมวดหมู่...")} value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); event.stopPropagation(); if (!event.nativeEvent.isComposing && query.trim() && (allowCreate || existingOption)) choose(existingOption ?? query); } }}/></label>
      <div className="category-select-options" role="listbox" aria-label={language === "en" ? "Select category" : "เลือกหมวดหมู่"}>
        {filteredOptions.map((option) => <button type="button" role="option" aria-selected={optionKey(value) === optionKey(option)} className={`category-select-option ${optionKey(value) === optionKey(option) ? "selected" : ""}`} key={optionKey(option)} onClick={() => choose(option)}><span>{categoryLabel(option, language)}</span>{optionKey(value) === optionKey(option) && <Icon name="check" size={16}/>}</button>)}
        {!filteredOptions.length && (!allowCreate || !query.trim()) && <p className="category-select-empty">{language === "en" ? "No matching options" : "ไม่พบรายการ"}</p>}
        {allowCreate && query.trim() && !existingOption && <button type="button" className="category-select-option category-select-create" onClick={() => choose(query)}><span><Icon name="plus" size={16}/>{language === "en" ? `Add “${optionLabel(query)}”` : `เพิ่ม “${optionLabel(query)}”`}</span></button>}
      </div>
    </div>}
  </div>;
}

function DatePicker({ value, onChange, placeholder = "เลือกวันที่", language = "th" }: { value: string; onChange: (value: string) => void; placeholder?: string; language?: Language }) {
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(2026, 9, 1));
  const rootRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selectedDate = value ? new Date(`${value}T00:00:00`) : null;
  const todayDate = new Date();

  useLayoutEffect(() => {
    if (!open) return;
    const position = () => {
      const anchor = rootRef.current, popover = popoverRef.current;
      if (!anchor || !popover) return;
      const viewport = window.visualViewport;
      const bounds = datePickerPosition(anchor.getBoundingClientRect(), popover.scrollHeight + 2, {
        left: viewport?.offsetLeft ?? 0, top: viewport?.offsetTop ?? 0,
        width: viewport?.width ?? document.documentElement.clientWidth,
        height: viewport?.height ?? window.innerHeight,
      });
      Object.assign(popover.style, { left: `${bounds.left}px`, top: `${bounds.top}px`, width: `${bounds.width}px`, maxHeight: `${bounds.maxHeight}px` });
    };
    position();
    const observer = new ResizeObserver(position);
    if (popoverRef.current) observer.observe(popoverRef.current);
    const onScroll = (event: Event) => { if (!popoverRef.current?.contains(event.target as Node)) position(); };
    window.addEventListener("resize", position);
    document.addEventListener("scroll", onScroll, true);
    window.visualViewport?.addEventListener("resize", position);
    window.visualViewport?.addEventListener("scroll", position);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
      document.removeEventListener("scroll", onScroll, true);
      window.visualViewport?.removeEventListener("resize", position);
      window.visualViewport?.removeEventListener("scroll", position);
    };
  }, [open, visibleMonth]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node) && !popoverRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); triggerRef.current?.focus(); } };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = visibleMonth.toLocaleDateString(language === "en" ? "en-GB" : "th-TH", { month: "long", year: "numeric" });
  const isoDate = (day: number) => `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const openPicker = () => {
    const base = selectedDate ?? todayDate;
    setVisibleMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    setOpen((current) => !current);
  };

  return <div className={`date-picker ${open ? "is-open" : ""}`} ref={rootRef}>
    <button ref={triggerRef} type="button" className="date-picker-trigger" aria-haspopup="dialog" aria-expanded={open} onClick={openPicker}><Icon name="calendar" size={16}/><span className={value ? "has-value" : "placeholder"}>{value ? dateLabel(value, language) : placeholder}</span><span className="date-picker-chevron"><Icon name="chevron" size={15}/></span></button>
    {open && createPortal(<div ref={popoverRef} className="date-picker-popover date-picker-floating" role="dialog" aria-label={language === "en" ? "Choose a date" : "เลือกวันที่"}>
      <div className="date-picker-header"><button type="button" aria-label="เดือนก่อน" onClick={() => setVisibleMonth(new Date(year, month - 1, 1))}><Icon name="chevron" size={17}/></button><strong>{monthLabel}</strong><button type="button" aria-label="เดือนถัดไป" onClick={() => setVisibleMonth(new Date(year, month + 1, 1))}><Icon name="chevron" size={17}/></button></div>
      <div className="calendar-weekdays">{["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div>
      <div className="calendar-days">{Array.from({ length: firstWeekday }, (_, index) => <span className="calendar-empty" key={`blank-${index}`}/>)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = isoDate(day); const selected = value === date; const today = todayDate.getFullYear() === year && todayDate.getMonth() === month && todayDate.getDate() === day; return <button type="button" key={date} className={`calendar-day ${selected ? "selected" : ""} ${today ? "today" : ""}`} aria-pressed={selected} onClick={() => { onChange(date); setOpen(false); triggerRef.current?.focus(); }}>{day}</button>; })}</div>
      {value && <button type="button" className="date-picker-clear" onClick={() => { onChange(""); setOpen(false); triggerRef.current?.focus(); }}>{language === "en" ? "Clear date" : "ล้างวันที่"}</button>}
    </div>, document.body)}
  </div>;
}

function ShoppingRow({ entry, linkedEntry, language, onOpen, onOpenLinked, onBuy, onEdit, onRemove, detailMode = false }: {
  entry: Entry; linkedEntry?: Entry; language: Language; onOpen: () => void; onOpenLinked?: (id: string) => void;
  onBuy: () => void; onEdit: () => void; onRemove: () => void; detailMode?: boolean;
}) {
  const en = language === "en";
  const completed = Boolean(entry.shopping?.completedAt);
  const photos = linkedEntry?.photos?.length ? linkedEntry.photos : linkedEntry?.photo ? [linkedEntry.photo] : entry.photos?.length ? entry.photos : entry.photo ? [entry.photo] : [];
  if (!detailMode) return <RecordListCard entry={{ ...entry, photos }} title={entry.name} icon="cart" owner={linkedEntry?.forPerson ?? entry.forPerson} category={en ? "Shopping list" : "รายการที่ต้องซื้อ"} lines={[{icon:"cart",text: (entry.shopping?.quantity ?? 1) + " " + (entry.shopping?.unit ?? "ชิ้น")}, {icon:"calendar",text:(completed ? en ? "Bought " : "ซื้อแล้ว " : en ? "Buy by " : "ซื้อภายใน ") + dateLabel(entry.shopping?.completedAt ?? entry.shopping?.dueDate ?? entry.date,language)}]} language={language} onOpen={onOpen}>{!completed && <button type="button" className="consume-button" onClick={onBuy}><Icon name="check" size={16}/>{en ? "Bought" : "ซื้อแล้ว"}</button>}<div className="record-management"><button type="button" className="row-icon-button edit-icon-button" onClick={onEdit} aria-label={en ? "Edit" : "แก้ไข"} title={en ? "Edit" : "แก้ไข"}><Icon name="edit" size={16}/></button><button type="button" className="row-icon-button delete-icon-button" onClick={onRemove} aria-label={en ? "Delete" : "ลบ"} title={en ? "Delete" : "ลบ"}><Icon name="trash" size={16}/></button></div></RecordListCard>;
  const summary = <><span className="shopping-row-icon"><Icon name="cart" size={20}/></span><span><strong>{entry.name}</strong><small>{entry.shopping?.quantity ?? 1} {entry.shopping?.unit ?? "ชิ้น"} · {en ? "Buy by" : "ซื้อภายใน"} {dateLabel(entry.shopping?.dueDate ?? entry.date, language)}</small></span>{!detailMode && <Icon name="chevron" size={17}/>}</>;
  return <article className={`shopping-row ${completed ? "completed" : ""} ${detailMode ? "shopping-detail" : ""}`}>
    {detailMode ? <div className="shopping-row-main">{summary}</div> : <button type="button" className="shopping-row-main" onClick={onOpen}>{summary}</button>}
    <div className="shopping-row-actions">
      {completed ? <><button type="button" className="row-icon-button edit-icon-button" onClick={onEdit} aria-label={en ? "Edit purchase" : "แก้ไขประวัติการซื้อ"}><Icon name="edit" size={17}/></button><span className="shopping-completed"><Icon name="check" size={15}/>{en ? "Bought" : "ซื้อแล้ว"} · {dateLabel(entry.shopping!.completedAt!, language)}</span></> : <>
        <button type="button" className="row-icon-button" onClick={onEdit} aria-label={(en ? "Edit shopping item: " : "แก้ไขรายการซื้อ: ") + entry.name}><Icon name="edit" size={17}/></button>
        <button type="button" className="primary-button" onClick={onBuy}><Icon name="check" size={15}/>{en ? "Bought" : "ซื้อแล้ว"}</button>
      </>}
      <button type="button" className="row-icon-button delete-icon-button" onClick={onRemove} aria-label={en ? "Delete" : "ลบ"}><Icon name="trash" size={16}/></button>
    </div>
    {detailMode && <div className="shopping-row-detail">
      {photos.length > 0 ? <div className="shopping-product-photos">{photos.map((photo, index) => <img key={index} src={photo} alt={entry.name + " " + (index + 1)}/>)}</div> : <p>{en ? "No product photo" : "ยังไม่มีรูปสินค้า"}</p>}
      <dl className="shopping-product-info">
        <div><dt>{en ? "Quantity to buy" : "จำนวนที่ต้องซื้อ"}</dt><dd>{entry.shopping?.quantity ?? 1} {entry.shopping?.unit ?? "ชิ้น"}</dd></div>
        <div><dt>{en ? "Stock remaining" : "จำนวนคงเหลือ"}</dt><dd>{linkedEntry?.stock ? currency(stockRemaining(linkedEntry.stock)) + " " + linkedEntry.stock.unit : (en ? "No stock recorded" : "ยังไม่มีข้อมูลคงเหลือ")}</dd></div>
        {linkedEntry?.stock && stockRunoutDate(linkedEntry.stock) && <div><dt>{en ? "Usable until" : "ใช้งานได้ถึง"}</dt><dd>{dateLabel(stockRunoutDate(linkedEntry.stock)!, language)}</dd></div>}
        <div><dt>{en ? "Category" : "หมวดหมู่"}</dt><dd>{categoryLabel(entry.shopping?.targetCategory ?? entry.category, language)}</dd></div>
      </dl>
      {entry.note && <p className="shopping-note">{entry.note}</p>}
      {linkedEntry && <button type="button" className="text-button" onClick={() => onOpenLinked?.(linkedEntry.id)}>{en ? "View product details" : "ดูรายละเอียดสินค้า"}<Icon name="arrow" size={16}/></button>}
      {entry.purchases?.[0] && <div><strong>{en ? "Purchased for" : "ซื้อในราคา"} ฿{currency(entry.purchases[0].price)}</strong><p>{en ? "Store" : "ร้าน"}: {entry.purchases[0].store || (en ? "Not specified" : "ไม่ระบุ")} · {entry.purchases[0].quantity} {entry.purchases[0].unit}</p></div>}
    </div>}
  </article>;
}

function PurchaseHistory({ entry, language, onAddToShopping, onBuyAgain, onEdit }: { entry: Entry; language: Language; onAddToShopping: () => void; onBuyAgain: () => void; onEdit: (purchase: Purchase) => void }) {
  const [showAllPurchases, setShowAllPurchases] = useState(false);
  const purchases = purchaseHistory(entry).slice().reverse().sort((a, b) => b.date.localeCompare(a.date));
  const en = language === "en";
  return <section className="purchase-history" aria-label={en ? "Purchase history" : "ประวัติการซื้อ"}>
    <div className="section-heading"><div><h2>{en ? "Purchase history" : "ประวัติการซื้อ"}</h2><p>{purchases.length} {en ? "purchases" : "ครั้ง"}</p></div><div className="purchase-history-actions"><button type="button" className="consume-button add-shopping-button" onClick={onAddToShopping}><Icon name="cart" size={16}/>{en ? "Add to shopping list" : "เพิ่มรายการซื้อ"}</button><button type="button" className="primary-button" onClick={onBuyAgain}><Icon name="plus" size={16}/>{en ? "Record purchase" : "ซื้อเพิ่ม"}</button></div></div>
    {purchases.length ? <div className="purchase-history-list">{(showAllPurchases ? purchases : purchases.slice(0, 1)).map((purchase) => <article className="purchase-history-card" key={purchase.id}>
      <div className="purchase-history-card-head"><span><Icon name="calendar" size={15}/>{dateLabel(purchase.date, language)}</span><div className="purchase-history-price"><strong>฿{currency(purchase.price)}</strong><button type="button" className="row-icon-button edit-icon-button" aria-label={(en ? "Edit purchase on " : "แก้ไขการซื้อวันที่ ") + dateLabel(purchase.date, language)} onClick={() => onEdit(purchase)}><Icon name="edit" size={16}/></button></div></div>
      <div className="purchase-history-card-details"><span><small>{en ? "Store" : "ร้านที่ซื้อ"}</small><strong>{purchase.store || (en ? "Not specified" : "ไม่ระบุร้าน")}</strong></span><span><small>{en ? "Quantity" : "จำนวน"}</small><strong>{purchase.quantity > 0 ? `${currency(purchase.quantity)} ${purchase.unit ?? ""}` : (en ? "Not recorded" : "ไม่ได้บันทึก")}</strong></span></div>
      {purchaseUnitPrices(purchase, entry.packaging).length > 0 && <div className="purchase-history-card-details">{purchaseUnitPrices(purchase, entry.packaging).map(item=><span key={item.unit}><small>{en ? "Price per " : "ราคาต่อ"}{item.unit}</small><strong>฿{currency(item.price)}</strong></span>)}</div>}
    </article>)}</div> : <p className="purchase-history-empty">{en ? "No purchases recorded yet." : "ยังไม่มีประวัติการซื้อ"}</p>}
    {purchases.length > 1 && <button type="button" className="secondary-button purchase-history-toggle" aria-expanded={showAllPurchases} onClick={() => setShowAllPurchases((value) => !value)}><Icon name="clock" size={16}/>{showAllPurchases ? (en ? "Show latest only" : "ย่อเหลือรายการล่าสุด") : (en ? `View all ${purchases.length} purchases` : `ดูประวัติทั้งหมด ${purchases.length} ครั้ง`)}</button>}
  </section>;
}

function EntryRow({ entry, language, detailMode = false, onOpen, onDeletePhoto, onConsume, onStockUse, onEdit, onRenew, onAddToShopping, onBuyAgain, onRemove, onProgressStyle, categoryIcon }: { entry: Entry; categoryIcon?: string; language: Language; detailMode?: boolean; onOpen?: () => void; onDeletePhoto?: (index: number) => void; onConsume: () => void; onStockUse: () => void; onEdit: () => void; onRenew: () => void; onAddToShopping: () => void; onBuyAgain: () => void; onRemove: () => void; onProgressStyle: (style: "bar" | "circle") => void }) {
  const detailForPerson = entry.forPerson;
  if (detailMode && entry.kind === "item") entry = { ...entry, store: undefined, forPerson: undefined };
  const expanded = detailMode;
  const income = isIncomeEntry(entry);
  const householdExpense = isFinanceCategory(entry.category) && !income;
  const financeRecord = isFinanceRecord(entry);
  const icon = entry.kind === "service" ? "spark" : entry.kind === "note" ? "file" : income ? "wallet" : householdExpense ? "receipt" : isMedicineEntry(entry.category, entry.name) ? "pill" : categoryIcon ?? categories.find((category) => category.name === entry.category)?.icon ?? "tag";
  const color = entry.kind === "service" ? "violet" : entry.kind === "note" ? "teal" : income ? "teal" : entry.category === "ยาและสุขภาพ" || householdExpense ? "rose" : "amber";
  const payments = entry.kind === "service" ? servicePayments(entry) : [];
  const remaining = serviceRemaining(entry);
  const total = entry.total ?? 0;
  const entryPhotos = entry.photos ?? (entry.photo ? [entry.photo] : []);
  const used = Math.max(0, total - remaining);
  const progress = total > 0 ? Math.max(0, Math.min(1, used / total)) : 0;
  if (!detailMode) {
    const en = language === "en";
    const lines: { icon: string; text: string }[] = [];
    if (entry.medicine) lines.push({ icon: "clock", text: [entry.medicine.meals.join(" · "), entry.medicine.foodTiming, entry.medicine.frequencyHours ? (en ? "Every " : "ทุก ") + entry.medicine.frequencyHours + (en ? " hours" : " ชม.") : "", entry.medicine.dose ? (en ? "Dose " : "ครั้งละ ") + entry.medicine.dose + " " + entry.medicine.doseUnit : "", entry.medicine.details].filter(Boolean).join(" · ") });
    if (entry.stock) { lines.push({ icon: "package", text: (en ? "About " : "เหลือประมาณ ") + currency(stockRemaining(entry.stock)) + " " + entry.stock.unit }); const runout = stockRunoutDate(entry.stock); if (runout) lines.push({ icon: "calendar", text: (en ? "Runs out " : "หมด ") + dateLabel(runout,language) }); }
    if (entry.kind === "service") lines.push({ icon: "spark", text: (en ? "Remaining " : "คงเหลือ ") + remaining + " / " + total + " " + (entry.unit ?? "ครั้ง") });
    if (entry.note) lines.push({ icon: "file", text: entry.note });
    if (entry.reminder) lines.push({ icon: "bell", text: dateLabel(entry.reminder.date,language) + " · " + entry.reminder.time });
    if (entry.price != null && (financeRecord || entry.kind === "service")) lines.push({ icon: "wallet", text: "฿" + currency(entry.price) });
    if (entry.stock) lines.push({ icon: "clock", text: (entry.stock.autoDeduct === false ? en ? "Manual use" : "หักจำนวนเอง" : en ? "Automatic use" : "หักอัตโนมัติ") + " · " + entry.stock.dailyUse + " " + entry.stock.unit + (en ? " / day" : " / วัน") });
    if (entry.serviceAuto) lines.push({ icon: "clock", text: (en ? "Automatic use " : "หักอัตโนมัติ ") + entry.serviceAuto.amount + " / " + entry.serviceAuto.everyDays + (en ? " days" : " วัน") });
    if (entry.store) lines.push({ icon: "bag", text: entry.store });
    lines.push({ icon: "calendar", text: dateLabel(entry.date,language) + " · " + entry.actor });
    return <RecordListCard entry={entry} title={entry.name} icon={icon} category={categoryLabel(entry.category,language)} owner={entry.forPerson} lines={lines} language={language} onOpen={() => onOpen?.()}>
      {entry.kind === "service" && <button type="button" className="renew-button" onClick={onRenew}><Icon name="plus" size={16}/>{en ? "Buy more" : "ซื้อเพิ่ม"}</button>}
      {entry.kind === "item" && !financeRecord && <button type="button" className="renew-button" onClick={onBuyAgain}><Icon name="plus" size={16}/>{en ? "Buy more" : "ซื้อเพิ่ม"}</button>}
      <div className="record-management">{entry.stock?.autoDeduct === false && stockRemaining(entry.stock) > 0 && <button type="button" className="consume-button" onClick={onStockUse}><Icon name="check" size={16}/>{en ? "Use today" : "ใช้วันนี้"}</button>}{entry.kind === "service" && !entry.serviceAuto && remaining > 0 && <button type="button" className="consume-button" onClick={onConsume}><Icon name="check" size={16}/>{en ? "Use one" : "ใช้ 1 " + (entry.unit ?? "ครั้ง")}</button>}{entry.kind === "item" && !financeRecord && <button type="button" className="consume-button add-shopping-button" onClick={onAddToShopping}><Icon name="cart" size={16}/>{en ? "Add to list" : "เพิ่มรายการซื้อ"}</button>}<button type="button" className="row-icon-button edit-icon-button" onClick={onEdit} aria-label={en ? "Edit" : "แก้ไข"} title={en ? "Edit" : "แก้ไข"}><Icon name="edit" size={16}/></button><button type="button" className="row-icon-button delete-icon-button" onClick={onRemove} aria-label={en ? "Delete" : "ลบ"} title={en ? "Delete" : "ลบ"}><Icon name="trash" size={16}/></button></div>
    </RecordListCard>;
  }
  const handleRowClick = (event: React.MouseEvent<HTMLElement>) => { if (!detailMode && !(event.target as HTMLElement).closest("button")) onOpen?.(); };
  const handleRowKeyDown = (event: React.KeyboardEvent<HTMLElement>) => { if (!detailMode && event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onOpen?.(); } };
  return <div className="entry-card-wrap">
    <article className={`entry-row ${expanded ? "is-expanded" : ""}`} onClick={handleRowClick} onKeyDown={handleRowKeyDown} tabIndex={detailMode ? -1 : 0} aria-label={`${detailMode ? "รายละเอียด" : "เปิดรายละเอียด"} ${entry.name}`}>
      <span className={`entry-icon ${color}`}>{!detailMode && entryPhotos[0] ? <img src={entryPhotos[0]} alt=""/> : <Icon name={icon} size={34}/>}</span>
      <div className="entry-main"><div className="entry-title-line"><strong>{entry.name}</strong><span className={`entry-tag ${color}`}>{categoryLabel(entry.category, language)}</span></div>
        {entry.kind === "item" && !financeRecord ? entry.forPerson && <p className="entry-for-person"><Icon name="heart" size={13}/>{language === "en" ? "For " : "สำหรับ "}{entry.forPerson}</p> : <div className="entry-meta"><span><Icon name="calendar" size={13}/>{dateLabel(entry.date, language)}</span><i/><span title={language === "en" ? "Recorded by" : "ผู้บันทึกรายการ"}><Icon name="user" size={13}/>{entry.actor}</span>{entry.forPerson && <><i/><span title={language === "en" ? "For" : "สำหรับผู้ใช้"}><Icon name="heart" size={13}/>{language === "en" ? "For " : "สำหรับ "}{entry.forPerson}</span></>}{entry.note && <><i/><span className="entry-note">{entry.note}</span></>}</div>}
        {entry.reminder && <p className="record-reminder-badge"><Icon name="bell" size={14}/>{dateLabel(entry.reminder.date, language)} · {entry.reminder.time}{detailMode && entry.reminder.message ? ` · ${entry.reminder.message}` : ""}</p>}
        {entry.medicine && <p className="medicine-summary"><Icon name="clock" size={13}/><span>{[entry.medicine.meals.length ? entry.medicine.meals.join(" · ") : "", entry.medicine.foodTiming, entry.medicine.frequencyHours ? `ทุก ${entry.medicine.frequencyHours} ชม.` : "", entry.medicine.dose ? `ครั้งละ ${entry.medicine.dose} ${entry.medicine.doseUnit}` : "", entry.medicine.details].filter(Boolean).join(" · ")}</span></p>}
        {entry.kind === "service" && <div className="service-progress"><span className="progress-track"><i style={{ width: `${progress * 100}%` }}/></span><small>ใช้แล้ว <strong>{used}</strong>/{total} · เหลือ {remaining}{entry.serviceAuto ? ` · ${language === "en" ? "Auto" : "หักอัตโนมัติ"} ${entry.serviceAuto.amount}/${entry.serviceAuto.everyDays} ${language === "en" ? "days" : "วัน"}` : ""}</small></div>}
        {entry.stock && <div className={`stock-summary ${stockDaysLeft(entry.stock) !== null && stockDaysLeft(entry.stock)! <= (entry.stock.alertDays ?? 3) ? "near-empty" : ""}`}>
          <p className="stock-quantity-line"><Icon name="package" size={13}/><span>{language === "en" ? "About " : "เหลือประมาณ "}{currency(stockRemaining(entry.stock))} {entry.stock.unit}</span><span className="stock-auto-badge">{entry.stock.autoDeduct === false ? (language === "en" ? "Manual" : "หักเอง") : (language === "en" ? "Auto deduct" : "หักอัตโนมัติ")}</span></p>
          {stockDaysLeft(entry.stock) !== null && <p className="stock-runout-line"><Icon name="calendar" size={13}/><span>{language === "en" ? "Runs out " : "หมด "}{stockRunoutDate(entry.stock) ? dateLabel(stockRunoutDate(entry.stock)!, language) : ""}<small> · {stockRunoutLabel(stockDaysLeft(entry.stock)!, language)}</small></span></p>}
        </div>}
        {!detailMode && <button type="button" className="detail-toggle" onClick={onOpen}><Icon name="chevron" size={14}/>{language === "en" ? "View details" : "ดูรายละเอียด"}</button>}
      </div>
      {(entry.kind !== "item" || financeRecord) && <div className={`entry-value ${income ? "income-value" : ""}`}>{entry.price != null ? <strong>{income ? "+" : "-"}฿{currency(entry.price)}</strong> : <span className="no-price">บันทึกไว้</span>}<small>{entry.kind === "service" ? "จ่ายสะสม" : entry.kind === "note" ? "บันทึก" : income ? "รายรับ" : "รายจ่าย"}</small></div>}
      <div className="entry-actions">{entry.stock && entry.stock.autoDeduct === false && stockRemaining(entry.stock) > 0 && <button type="button" className="consume-button stock-consume-button" onClick={onStockUse}><Icon name="check" size={14}/> ใช้วันนี้</button>}{entry.kind === "service" && !entry.serviceAuto && remaining > 0 && <button type="button" className="consume-button" onClick={onConsume}><Icon name="check" size={14}/> ใช้ 1 {entry.unit ?? "ครั้ง"}</button>}{entry.kind === "service" && <button type="button" className="renew-button" onClick={onRenew}><Icon name="plus" size={14}/> ซื้อเพิ่ม</button>}{!detailMode && entry.kind === "item" && !financeRecord && <><button type="button" className="consume-button add-shopping-button" onClick={onAddToShopping} aria-label={`${language === "en" ? "Add to shopping list" : "เพิ่มรายการซื้อ"} ${entry.name}`}><Icon name="cart" size={14}/> {language === "en" ? "Add to list" : "เพิ่มรายการซื้อ"}</button><button type="button" className="renew-button" onClick={onBuyAgain} aria-label={`${language === "en" ? "Record purchase" : "ซื้อเพิ่ม"} ${entry.name}`}><Icon name="plus" size={14}/> {language === "en" ? "Buy more" : "ซื้อเพิ่ม"}</button></>}<div className="entry-manage-actions"><button type="button" className="row-icon-button edit-icon-button" title={language === "en" ? "Edit record" : "แก้ไขรายการ"} aria-label={`${language === "en" ? "Edit" : "แก้ไข"} ${entry.name}`} onClick={onEdit}><Icon name="edit" size={17}/></button><button type="button" className="row-icon-button delete-icon-button" title={language === "en" ? "Delete record" : "ลบรายการ"} aria-label={`${language === "en" ? "Delete" : "ลบ"} ${entry.name}`} onClick={onRemove}><Icon name="trash" size={17}/></button></div></div>
    </article>
    {detailMode && entry.kind === "item" && <section className="detail-product-profile"><div><span className={`entry-icon ${color}`}><Icon name={icon} size={19}/></span><p><small>{language === "en" ? "Category" : "หมวดหมู่"}</small><strong>{categoryLabel(entry.category, language)}</strong></p></div><div className="detail-profile-grid">{detailForPerson && <p><small>{language === "en" ? "For" : "สำหรับใคร"}</small><strong>{detailForPerson}</strong></p>}{entry.medicine && <><p><small>{language === "en" ? "Medicine" : "ชื่อยา"}</small><strong>{entry.name}</strong></p>{entry.medicine.purpose && <p><small>{language === "en" ? "Purpose" : "ใช้สำหรับ / แก้อะไร"}</small><strong>{entry.medicine.purpose}</strong></p>}{entry.packaging && <><p><small>{language === "en" ? "Inner package" : "รูปแบบบรรจุ"}</small><strong>1 {entry.packaging.innerUnit} = {currency(entry.packaging.unitsPerInner)} {entry.packaging.baseUnit}</strong></p>{entry.packaging.outerUnit && <p><small>{language === "en" ? "Outer package" : "บรรจุชั้นนอก"}</small><strong>1 {entry.packaging.outerUnit} = {currency((entry.packaging.innersPerOuter ?? 1) * entry.packaging.unitsPerInner)} {entry.packaging.baseUnit}</strong></p>}</>}</>}</div></section>}
    {expanded && <section className="service-details entry-details" aria-label={`รายละเอียด ${entry.name}`} onClick={(event) => event.stopPropagation()}>
      {entry.kind === "service" ? <>
        <div className="service-progress-detail"><div className="progress-detail-heading"><div><strong>{language === "en" ? "Usage this round" : "การใช้รอบปัจจุบัน"}</strong><small>ใช้แล้ว {used} จาก {total} {entry.unit ?? "ครั้ง"} · คงเหลือ {remaining} {entry.unit ?? "ครั้ง"}</small></div><div className="progress-style-switch" aria-label="รูปแบบแถบความคืบหน้า"><button type="button" className={(entry.progressStyle ?? "bar") === "bar" ? "selected" : ""} aria-pressed={(entry.progressStyle ?? "bar") === "bar"} onClick={() => onProgressStyle("bar")}>แท่ง</button><button type="button" className={entry.progressStyle === "circle" ? "selected" : ""} aria-pressed={entry.progressStyle === "circle" ? "true" : "false"} onClick={() => onProgressStyle("circle")}>วงกลม</button></div></div>
          {(entry.progressStyle ?? "bar") === "bar" ? <div className="progress-bar-detail"><div className="progress-bar-track"><i style={{ width: `${progress * 100}%` }}/></div><div className="progress-bar-labels"><span>ใช้แล้ว {used} {entry.unit ?? "ครั้ง"}</span><strong>เหลือ {remaining} {entry.unit ?? "ครั้ง"}</strong></div></div> : <div className="progress-circle-layout"><div className="progress-circle" role="img" aria-label={`ใช้แล้ว ${used} จาก ${total} ${entry.unit ?? "ครั้ง"}`}><svg viewBox="0 0 64 64" aria-hidden="true"><circle className="progress-circle-bg" cx="32" cy="32" r="27"/><circle className="progress-circle-fill" cx="32" cy="32" r="27" style={{ strokeDasharray: `${Math.PI * 54}`, strokeDashoffset: `${Math.PI * 54 * (1 - progress)}` }}/></svg><span><strong>{used}<small>/{total}</small></strong><small>ใช้แล้ว</small></span></div><div className="progress-circle-copy"><strong>คงเหลือ {remaining} {entry.unit ?? "ครั้ง"}</strong><small>{Math.round(progress * 100)}% ของสิทธิ์ที่ใช้ไป</small></div></div>}
        </div>
        <div className="service-dates"><div><span><Icon name="calendar" size={15}/> วันที่เริ่มต้น</span><strong>{dateLabel(entry.startDate ?? payments[0]?.startAt ?? entry.date)}</strong></div><div><span><Icon name="wallet" size={15}/> วันที่จ่ายล่าสุด</span><strong>{dateLabel(entry.paidDate ?? payments[payments.length - 1]?.paidAt ?? entry.date)}</strong></div></div>
        <div className="detail-columns"><div className="detail-history"><h4><Icon name="clock" size={15}/> ประวัติการใช้</h4>{entry.serviceAuto && <p className="stock-estimate-note">{language === "en" ? `Auto deduct ${entry.serviceAuto.amount} every ${entry.serviceAuto.everyDays} days` : `หักอัตโนมัติ ${entry.serviceAuto.amount} ${entry.unit ?? "ครั้ง"} ทุก ${entry.serviceAuto.everyDays} วัน`}</p>}{(entry.events?.length || serviceAutoHistory(entry).length) ? <ul>{[...serviceAutoHistory(entry), ...(entry.events ?? [])].sort((a, b) => b.at.localeCompare(a.at)).map((event, index) => <li key={`${event.at}-${index}`}><span className="timeline-dot"/><div><strong>{event.action}</strong><small>{dateLabel(event.at, language)} · {event.actor}</small></div></li>)}</ul> : <p className="detail-empty">ยังไม่มีประวัติการใช้</p>}</div><div className="detail-history payment-history"><h4><Icon name="wallet" size={15}/> {language === "en" ? "Purchase rounds" : "ประวัติรอบบริการ"}</h4><ul>{payments.map((payment, index) => <li key={`${payment.paidAt}-${index}`}><span className="timeline-dot payment-dot"/><div><strong>{language === "en" ? "Round" : "รอบที่"} {index + 1} · ฿{currency(payment.amount)}</strong><small>{language === "en" ? "Purchased" : "ซื้อ"} {payment.quantity} {entry.unit ?? "ครั้ง"}{Boolean(payment.carriedQuantity) && (language === "en" ? " · Carried over " : " · ยกมา ") + payment.carriedQuantity}</small><small>{language === "en" ? "Paid" : "จ่าย"} {dateLabel(payment.paidAt, language)} · {language === "en" ? "Start" : "เริ่ม"} {dateLabel(payment.startAt, language)}</small>{payment.note && <small>{payment.note}</small>}</div></li>)}</ul></div></div>
      </> : <div className="item-detail-grid">{entryPhotos.length > 0 && <div className="entry-photo-gallery">{entryPhotos.map((photo, index) => <figure className="entry-photo" key={photo}><MediaPreview source={photo} name={`รูป ${entry.name} ${index + 1}`} language={language}/>{onDeletePhoto && <button type="button" className="entry-photo-delete" aria-label={`${language === "en" ? "Delete photo" : "ลบรูปภาพ"} ${index + 1}`} onClick={() => onDeletePhoto(index)}><Icon name="trash" size={16}/></button>}{index === 0 && <figcaption>รูปถ่ายยา / บรรจุภัณฑ์</figcaption>}</figure>)}</div>}<div className="item-detail-info">{entry.stock && <><h4><Icon name="package" size={15}/> จำนวนคงเหลือ</h4><p><span>คงเหลือโดยประมาณ</span><strong>{currency(stockRemaining(entry.stock))} {entry.stock.unit}</strong></p><p><span>ใช้เฉลี่ยต่อวัน</span><strong>{entry.stock.dailyUse} {entry.stock.unit}</strong></p><p><span>{language === "en" ? "Estimated time remaining" : "คาดว่าจะหมดภายใน"}</span><strong>{stockDaysLeft(entry.stock) !== null ? stockRunoutLabel(stockDaysLeft(entry.stock)!, language) : (language === "en" ? "Unknown" : "ไม่ทราบ")}</strong></p><p><span>{language === "en" ? "Estimated runout date" : "วันที่คาดว่าจะหมด"}</span><strong>{stockRunoutDate(entry.stock) ? dateLabel(stockRunoutDate(entry.stock)!, language) : (language === "en" ? "Unknown" : "ไม่ทราบ")}</strong></p><p><span>แจ้งเตือนล่วงหน้า</span><strong>{entry.stock.alertDays ?? 3} วัน</strong></p><small className="stock-estimate-note">{entry.stock.autoDeduct === false ? (language === "en" ? "Manual deduction: record each use yourself." : "หักจำนวนด้วยการกดบันทึกการใช้เอง") : (language === "en" ? "Automatically deducted each day at the average rate." : "หักจำนวนอัตโนมัติทุกวันตามอัตราใช้เฉลี่ย")}</small>{entry.stock.events?.length ? <div className="stock-use-history"><strong>ประวัติการใช้</strong>{entry.stock.events.slice(0, 5).map((event, index) => <small key={`${event.at}-${index}`}>ใช้ {event.amount} {entry.stock?.unit} · {dateLabel(event.at, language)} · {event.actor}</small>)}</div> : null}</>}{entry.store && <p><span>ซื้อจากร้าน</span><strong>{entry.store}</strong></p>}{entry.forPerson && <p><span>สำหรับ</span><strong>{entry.forPerson}</strong></p>}{entry.medicine && <><h4><Icon name="clock" size={15}/> วิธีใช้ยา / อาหารเสริม</h4>{entry.medicine.meals.length > 0 && <p><span>ช่วงเวลา</span><strong>{entry.medicine.meals.join(" · ")}</strong></p>}{entry.medicine.foodTiming && <p><span>สัมพันธ์กับอาหาร</span><strong>{entry.medicine.foodTiming}</strong></p>}{entry.medicine.frequencyHours && <p><span>ความถี่</span><strong>ทุก {entry.medicine.frequencyHours} ชั่วโมง</strong></p>}{entry.medicine.dose && <p><span>ปริมาณต่อครั้ง</span><strong>{entry.medicine.dose} {entry.medicine.doseUnit}</strong></p>}{entry.medicine.details && <p><span>รายละเอียดเพิ่ม</span><strong>{entry.medicine.details}</strong></p>}</>}{entry.attachments?.length ? <section className="detail-attachments"><h4><Icon name="file" size={15}/>{language === "en" ? "Attachments" : "ไฟล์แนบ"}</h4>{entry.attachments.map((attachment) => <MediaPreview key={attachment.data} source={attachment.data} name={attachment.name} type={attachment.type} language={language} className={attachment.type.startsWith("image/") ? "attachment-image" : "attachment-file"}/>)}</section> : null}{entry.note && <p><span>หมายเหตุ</span><strong>{entry.note}</strong></p>}{entryPhotos.length === 0 && !entry.store && !entry.forPerson && !entry.medicine && !entry.stock && !entry.note && !(entry.attachments?.length) && <p className="detail-empty">ยังไม่มีรายละเอียดเพิ่มเติม</p>}</div></div>}
    </section>}
  </div>;
}
