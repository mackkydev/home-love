export const productPriceCategory = "บันทึกราคาสินค้า";
export type ProductPriceInfo = { store: string; type: string; price: number; unit: string };
export type ProductPriceRecord = { id: string; kind: "note"; category: string; name: string; date: string; actor: string; productPrice: ProductPriceInfo };

export function isProductPriceRecord<T extends {category: string; productPrice?: ProductPriceInfo}>(entry: T): entry is T & {productPrice: ProductPriceInfo} {
  return entry.category === productPriceCategory && Boolean(entry.productPrice);
}
export function filterProductPrices(entries: readonly ProductPriceRecord[], query: string, type: string) {
  const term = query.trim().toLocaleLowerCase();
  return entries.filter(entry => (!type || entry.productPrice.type === type) && [entry.name, entry.productPrice.store, entry.productPrice.type, entry.productPrice.unit].join(" ").toLocaleLowerCase().includes(term)).sort((a,b)=>b.date.localeCompare(a.date));
}
