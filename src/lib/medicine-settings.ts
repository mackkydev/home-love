export const medicineMeals = ["เช้า", "กลางวัน", "เย็น", "ก่อนนอน"] as const;
export type MedicineSettings = { times: Record<string, string>; alertDays: number };
export const defaultMedicineSettings: MedicineSettings = {
  times: { "เช้า": "08:00", "กลางวัน": "12:00", "เย็น": "18:00", "ก่อนนอน": "21:00" }, alertDays: 3,
};

export function readMedicineSettings(value: unknown): MedicineSettings {
  const data = (value && typeof value === "object" ? value : {}) as Partial<MedicineSettings>;
  return {
    times: Object.fromEntries(medicineMeals.map((meal) => [meal, typeof data.times?.[meal] === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(data.times[meal]) ? data.times[meal] : defaultMedicineSettings.times[meal]])),
    alertDays: Number.isInteger(data.alertDays) && Number(data.alertDays) >= 0 && Number(data.alertDays) <= 365 ? Number(data.alertDays) : 3,
  };
}

type MedicineEntry = {
  category?: string;
  medicine?: { meals?: string[]; reminders?: { meal: string; time: string; message: string }[]; disabledMeals?: string[] };
  stock?: { alertDays?: number };
};

// Defaults fill only missing values. A record's explicit time, zero days, or disabled meal wins.
export function withMedicineDefaults<T extends MedicineEntry>(entry: T, settings: MedicineSettings): T {
  if (!entry.medicine && !/ยา|สุขภาพ|อาหารเสริม/.test(entry.category ?? "")) return entry;
  const reminders = [...(entry.medicine?.reminders ?? [])];
  for (const meal of entry.medicine?.meals ?? []) {
    if (!entry.medicine?.disabledMeals?.includes(meal) && !reminders.some((reminder) => reminder.meal === meal) && settings.times[meal]) {
      reminders.push({ meal, time: settings.times[meal], message: "" });
    }
  }
  return { ...entry, medicine: entry.medicine ? { ...entry.medicine, reminders } : undefined,
    stock: entry.stock ? { ...entry.stock, alertDays: entry.stock.alertDays ?? settings.alertDays } : undefined };
}
