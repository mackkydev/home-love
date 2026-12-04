import { materialIconCatalog } from "./material-icon-catalog";

const reverse = new Map(Object.entries(materialIconCatalog).map(([name, code]) => [code, name]));
export const materialIconNames = Object.keys(materialIconCatalog);

// Accept an icon name, Google's span/i snippet, or its codepoint. Never render pasted HTML.
export function parseMaterialIcon(input: string): string | undefined {
  if (input.length > 2000) return;
  const text = input.trim();
  const snippet = text.match(/^<(span|i)\b[^>]*>\s*([a-z0-9_]+)\s*<\/\1>$/i);
  let name = (snippet?.[2] ?? text.replace(/^material:/, "")).toLowerCase();
  const code = name.match(/^(?:&#x|0x|u\+)?([a-f0-9]{4,6});?$/i);
  if (code && reverse.has(code[1])) name = reverse.get(code[1])!;
  return Object.hasOwn(materialIconCatalog, name) ? name : undefined;
}

export function materialIconGlyph(name: string): string | undefined {
  if (!name.startsWith("material:")) return;
  const key = name.slice(9);
  if (!Object.hasOwn(materialIconCatalog,key)) return;
  const code = materialIconCatalog[key];
  return code ? String.fromCodePoint(Number.parseInt(code, 16)) : undefined;
}

const aliases: Record<string, string[]> = {
  สัตว์: ["pets"], หมา: ["pets"], แมว: ["pets"], บ้าน: ["home", "house", "cottage"], รถ: ["directions_car", "car_repair", "local_car_wash"],
  ยา: ["medication", "medical_services", "local_pharmacy"], สุขภาพ: ["favorite", "health_and_safety", "healing"], อาหาร: ["restaurant", "lunch_dining", "kitchen"],
  เงิน: ["payments", "account_balance", "savings", "account_balance_wallet"], เด็ก: ["child_care", "child_friendly", "family_restroom"], เรียน: ["school", "menu_book"],
  ต้นไม้: ["park", "grass", "eco", "yard"], ดอกไม้: ["local_florist"], กีฬา: ["fitness_center", "sports_soccer", "directions_bike"],
  เดินทาง: ["luggage", "flight", "map", "hotel"], เสื้อ: ["checkroom", "local_laundry_service"], ซ่อม: ["build", "handyman", "plumbing"],
  เอกสาร: ["description", "folder", "article"], ไฟฟ้า: ["electrical_services", "lightbulb", "power"], แจ้งเตือน: ["notifications", "event", "alarm"],
};
const recommended = ["pets", "home", "directions_car", "medication", "favorite", "shopping_cart", "payments", "event", "description", "restaurant", "child_care", "school", "park", "build", "local_laundry_service", "fitness_center", "luggage", "flight", "cake", "card_giftcard"];
export function searchMaterialIcons(query: string): string[] {
  const text = query.trim().toLowerCase();
  if (!text) return [...new Set([...recommended.filter(name => Object.hasOwn(materialIconCatalog,name)), ...materialIconNames])];
  const names = new Set(Object.entries(aliases).filter(([thai]) => thai.includes(text) || text.includes(thai)).flatMap(([, values]) => values));
  const parsed = parseMaterialIcon(text);
  return materialIconNames.filter(name => name.includes(text.replaceAll(" ", "_")) || names.has(name) || name === parsed);
}
