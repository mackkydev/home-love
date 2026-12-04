export type CardPresentation = { mode: "icon" | "photo"; photoIndex?: number; icon?: string };
export type CardSource = {
  photo?: string; photos?: string[]; attachments?: { data: string; type: string }[];
  cardPresentation?: CardPresentation;
};

export function cardPhotos(entry: CardSource): string[] {
  return [...new Set([...(entry.photos ?? []), entry.photo, ...(entry.attachments ?? []).filter(file => file.type.startsWith("image/")).map(file => file.data)].filter((photo): photo is string => Boolean(photo)))];
}

export function cardVisual(entry: CardSource, defaultIcon: string): { icon: string; photo?: string } {
  const photos = cardPhotos(entry);
  const presentation = entry.cardPresentation;
  const index = Math.max(0, Math.floor(presentation?.photoIndex ?? 0));
  const photo = photos[index] ?? photos[0];
  return { icon: presentation?.icon || defaultIcon, photo: presentation?.mode === "icon" ? undefined : photo && !photo.startsWith("storage:") ? photo : undefined };
}

export const iconChoices = [
  ["tag", "หมวดหมู่", "Category"], ["home", "บ้าน", "Home"], ["car", "รถ", "Car"],
  ["pill", "ยา", "Medicine"], ["heart", "สุขภาพ", "Health"], ["package", "ของใช้", "Supplies"],
  ["wallet", "การเงิน", "Finance"], ["receipt", "รายจ่าย", "Expenses"], ["spark", "บริการ", "Service"],
  ["file", "เอกสาร", "Document"], ["calendar", "ปฏิทิน", "Calendar"], ["bell", "แจ้งเตือน", "Reminder"],
  ["checklist", "รายการเตรียม", "Checklist"], ["cart", "ซื้อของ", "Shopping"], ["bag", "กระเป๋า", "Bag"],
  ["star", "รายการโปรด", "Favorite"], ["luggage", "เดินทาง", "Travel"], ["map", "แผนที่", "Map"],
  ["lock", "รหัสผ่าน", "Password"], ["user", "สมาชิก", "Person"], ["utensils", "อาหาร", "Food"],
  ["cup", "เครื่องดื่ม", "Drinks"], ["laptop", "คอมพิวเตอร์", "Computer"], ["music", "ดนตรี", "Music"],
  ["camera", "รูปภาพ", "Photo"], ["shield", "ประกัน", "Insurance"], ["clock", "เวลา", "Time"], ["mountain", "ท่องเที่ยว", "Outdoors"],
  ["paw", "สัตว์เลี้ยง", "Pets"], ["dog", "สุนัข", "Dog"], ["cat", "แมว", "Cat"], ["fish", "ปลา", "Fish"],
  ["plant", "ต้นไม้", "Plants"], ["flower", "สวนและดอกไม้", "Garden"], ["baby", "เด็กและครอบครัว", "Baby"], ["book", "การเรียนและหนังสือ", "Books"],
  ["shirt", "เสื้อผ้า", "Clothes"], ["washing-machine", "ซักผ้า", "Laundry"], ["broom", "ทำความสะอาด", "Cleaning"], ["tools", "งานซ่อม", "Repairs"],
  ["dumbbell", "ออกกำลังกาย", "Fitness"], ["bike", "จักรยาน", "Bicycle"], ["gift", "ของขวัญ", "Gifts"], ["cake", "วันเกิด", "Birthday"],
] as const;
