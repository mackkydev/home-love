import { optionKey } from "./dropdown-options";

type CategoryRecord = { category: string; shopping?: { targetCategory: string } };
export function categoryDeletionState(categories: readonly { name: string }[], entries: readonly CategoryRecord[], name: string) {
  const key = optionKey(name);
  const isCustom = Boolean(key) && categories.some(category => optionKey(category.name) === key);
  const count = entries.filter(entry => optionKey(entry.category) === key || entry.shopping && optionKey(entry.shopping.targetCategory) === key).length;
  return { isCustom, count, canDelete: isCustom && count === 0 };
}

export function renameCategoryRecords<T extends CategoryRecord>(entries: readonly T[], previousName: string, nextName: string): T[] {
  const key=optionKey(previousName);
  return entries.map(entry=>({...entry,
    category:optionKey(entry.category)===key?nextName:entry.category,
    ...(entry.shopping&&optionKey(entry.shopping.targetCategory)===key?{shopping:{...entry.shopping,targetCategory:nextName}}:{}),
  }));
}
