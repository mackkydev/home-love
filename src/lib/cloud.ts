import { usageError, type HouseholdEntitlements } from "./usage-limits";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const cloudEnabled = Boolean(url && key);
export const cloud = url && key ? createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
}) : null;

export async function isAppAdmin(): Promise<boolean> {
  if (!cloud) return false;
  const { data, error } = await cloud.rpc("is_app_admin");
  if (error) throw error;
  return data === true;
}

export async function getSignupOpen(): Promise<boolean> {
  if (!cloud) return true;
  const { data, error } = await cloud.rpc("get_signup_open");
  if (error) throw error;
  return data === true;
}

export async function setSignupOpen(open: boolean): Promise<boolean> {
  if (!cloud) throw new Error("Supabase is not configured");
  const { data, error } = await cloud.rpc("set_signup_open", { new_value: open });
  if (error) throw error;
  return data === true;
}

export type SignupMethods = "both" | "password" | "email_link";

export async function getSignupMethods(): Promise<SignupMethods> {
  if (!cloud) return "both";
  const { data, error } = await cloud.rpc("get_signup_methods");
  if (error) throw error;
  return data === "password" || data === "email_link" ? data : "both";
}

export async function setSignupMethods(methods: SignupMethods): Promise<SignupMethods> {
  if (!cloud) throw new Error("Supabase is not configured");
  const { data, error } = await cloud.rpc("set_signup_methods", { new_value: methods });
  if (error) throw error;
  return data as SignupMethods;
}

export async function hasDevicePin(): Promise<boolean> {
  if (!cloud) return false;
  const { data, error } = await cloud.rpc("has_device_pin");
  if (error) throw error;
  return data === true;
}

export async function verifyDevicePin(pin: string): Promise<boolean> {
  if (!cloud) return false;
  const { data, error } = await cloud.rpc("verify_device_pin", { candidate: pin });
  if (error) throw error;
  return data === true;
}

export async function setDevicePin(pin: string, currentPin?: string): Promise<boolean> {
  if (!cloud) return false;
  const { data, error } = await cloud.rpc("set_device_pin", { new_pin: pin, current_pin: currentPin ?? null });
  if (error) throw error;
  return data === true;
}

const profileBucket = "profile-photos";

export async function getProfilePhotoUrl(userId: string): Promise<string> {
  if (!cloud || !userId) return "";
  const { data: userData, error: userError } = await cloud.auth.getUser();
  if (userError || userData.user?.id !== userId) return "";
  const path = userData.user.user_metadata?.profile_photo_path;
  if (typeof path !== "string" || !path.startsWith(`${userId}/`)) return "";
  const { data, error } = await cloud.storage.from(profileBucket).createSignedUrl(path, 86400);
  if (error || !data?.signedUrl) return "";
  return `${data.signedUrl}&v=${Date.now()}`;
}

export async function replaceProfilePhoto(userId: string, photo: Blob): Promise<string> {
  if (!cloud || photo.size > 1024 * 1024 || photo.type !== "image/jpeg") throw new Error("Profile photo must be a JPEG under 1 MB");
  const { data: userData, error: userError } = await cloud.auth.getUser();
  if (userError || userData.user?.id !== userId) throw userError ?? new Error("Please sign in again");
  const oldPath = userData.user.user_metadata?.profile_photo_path;
  const path = `${userId}/avatar.jpg`;
  const { error: uploadError } = await cloud.storage.from(profileBucket).upload(path, photo, { contentType: "image/jpeg", upsert: true, cacheControl: "0" });
  if (uploadError) throw uploadError;
  if (oldPath !== path) {
    const { error: updateError } = await cloud.auth.updateUser({ data: { profile_photo_path: path } });
    if (updateError) throw updateError;
    if (typeof oldPath === "string" && oldPath.startsWith(`${userId}/`)) {
      const { error: deleteError } = await cloud.storage.from(profileBucket).remove([oldPath]);
      if (deleteError) throw deleteError;
    }
  }
  return getProfilePhotoUrl(userId);
}

export type CloudCategory = { name: string; icon: string; color: string };
export class HouseholdSyncConflict extends Error {}
export type Household = { id: string; name: string; role: "owner" | "admin" | "member" };
export type HouseholdPerson = { user_id: string; email: string; display_name: string; role: Household["role"]; joined_at: string };
export type CloudEntry = {
  id: string;
  photos?: string[];
  photo?: string;
  attachments?: { name: string; data: string; type: string }[];
};

export type CloudSnapshot<T extends CloudEntry> = {
  entries: T[];
  categories: CloudCategory[];
  entryVersions: Map<string, string>;
  categoryVersions: Map<string, string>;
};

const assetPaths = new Map<string, string>();
const bucket = "household-files";

function entryAssetPaths(entry: CloudEntry, householdId: string): string[] {
  const values = [...(entry.photos ?? []), entry.photo, ...(entry.attachments ?? []).map((file) => file.data)];
  return values.flatMap((value) => value?.startsWith("storage:") && value.slice(8).startsWith(`${householdId}/`) ? [value.slice(8)] : []);
}

async function backupAsset(value: string): Promise<string> {
  if (value.startsWith("data:")) return value;
  const path = value.startsWith("storage:") ? value.slice(8) : assetPaths.get(value);
  let file: Blob;
  if (path) {
    const { data, error } = await cloud!.storage.from(bucket).download(path);
    if (error || !data) throw error ?? new Error("Cannot download backup attachment");
    file = data;
  } else {
    const response = await fetch(value);
    if (!response.ok) throw new Error(`Cannot download backup attachment (${response.status})`);
    file = await response.blob();
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function createPortableBackup<T extends CloudEntry>(entries: T[], categories: CloudCategory[], householdName: string) {
  const portableEntries = await Promise.all(entries.map(async (entry) => {
    const photos = await Promise.all((entry.photos ?? (entry.photo ? [entry.photo] : [])).map(backupAsset));
    const attachments = await Promise.all((entry.attachments ?? []).map(async (file) => ({ ...file, data: await backupAsset(file.data) })));
    return { ...entry, photos, photo: photos[0], attachments };
  }));
  return { format: "home-love-backup-v1", exportedAt: new Date().toISOString(), householdName, categories, entries: portableEntries };
}

async function visibleAsset(path: string) {
  if (!cloud) throw new Error("Supabase is not configured");
  const { data, error } = await cloud.storage.from(bucket).createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) throw error ?? new Error("Cannot open attachment");
  assetPaths.set(data.signedUrl, path);
  return data.signedUrl;
}

async function storedAsset(value: string, pathPrefix: string, fileName: string, mimeType: string, uploaded: string[]) {
  if (!cloud) throw new Error("Supabase is not configured");
  if (value.startsWith("storage:")) return value.slice(8);
  const knownPath = assetPaths.get(value);
  if (knownPath) return knownPath;
  if (!value.startsWith("data:")) throw new Error("Unknown attachment source");
  const blob = await (await fetch(value)).blob();
  const { data: sessionData } = await cloud.auth.getSession();
  if (!sessionData.session) throw new Error("กรุณาเข้าสู่ระบบใหม่");
  const [householdId, entryId] = pathPrefix.split("/");
  const form = new FormData();
  form.set("householdId", householdId); form.set("entryId", entryId);
  form.set("file", new Blob([blob], { type: mimeType }), fileName);
  const response = await fetch("/api/household-files", { method: "POST", headers: { Authorization: "Bearer " + sessionData.session.access_token }, body: form });
  const result = await response.json();
  if (!response.ok || !result.path) throw new Error(result.error || "อัปโหลดไม่สำเร็จ");
  const path = result.path as string;
  uploaded.push(path);
  assetPaths.set(value, path);
  return path;
}

async function prepareEntry<T extends CloudEntry>(entry: T, householdId: string, uploaded: string[]): Promise<T> {
  const data = { ...entry };
  const prefix = `${householdId}/${entry.id}`;
  if (entry.photos?.length) {
    data.photos = [];
    for (const [index, photo] of entry.photos.entries()) data.photos.push("storage:" + await storedAsset(photo, prefix, "photo-" + index + ".jpg", "image/jpeg", uploaded));
    data.photo = data.photos[0];
  } else if (entry.photo) {
    data.photo = `storage:${await storedAsset(entry.photo, prefix, "photo-0.jpg", "image/jpeg", uploaded)}`;
    data.photos = [data.photo];
  }
  if (entry.attachments?.length) {
    data.attachments = [];
    for (const file of entry.attachments) data.attachments.push({ name: file.name, type: file.type, data: "storage:" + await storedAsset(file.data, prefix, file.name, file.type, uploaded) });
  }
  return data;
}

async function displayEntry<T extends CloudEntry>(entry: T): Promise<T> {
  const data = { ...entry };
  if (entry.photos?.length) {
    data.photos = await Promise.all(entry.photos.map((photo) => photo.startsWith("storage:") ? visibleAsset(photo.slice(8)).catch(() => photo) : Promise.resolve(photo)));
    data.photo = data.photos[0];
  } else if (entry.photo?.startsWith("storage:")) {
    data.photo = await visibleAsset(entry.photo.slice(8)).catch(() => entry.photo!);
    data.photos = [data.photo];
  }
  if (entry.attachments?.length) {
    data.attachments = await Promise.all(entry.attachments.map(async (file) => ({
      ...file,
      data: file.data.startsWith("storage:") ? await visibleAsset(file.data.slice(8)).catch(() => file.data) : file.data,
    })));
  }
  return data;
}

export async function listHouseholds(): Promise<Household[]> {
  if (!cloud) throw new Error("Supabase is not configured");
  const { data: userData, error: userError } = await cloud.auth.getUser();
  if (userError || !userData.user) throw userError ?? new Error("Please sign in again");
  const { data: defaultId, error: defaultError } = await cloud.rpc("ensure_personal_household");
  if (defaultError || !defaultId) throw defaultError ?? new Error("Cannot create household");
  const { data: memberships, error: memberError } = await cloud.from("household_members").select("household_id,role").eq("user_id", userData.user.id);
  if (memberError) throw memberError;
  if (!memberships?.length) return [];
  const { data: houses, error: houseError } = await cloud.from("households").select("id,name").in("id", memberships.map((item) => item.household_id));
  if (houseError) throw houseError;
  return (houses ?? []).map((house) => ({
    id: house.id,
    name: house.name,
    role: memberships.find((item) => item.household_id === house.id)!.role as Household["role"],
  })).sort((a, b) => Number(b.id === defaultId) - Number(a.id === defaultId));
}

export async function listHouseholdPeople(householdId: string): Promise<HouseholdPerson[]> {
  if (!cloud) throw new Error("Supabase is not configured");
  const { data, error } = await cloud.rpc("list_household_people", { target_household: householdId });
  if (error) throw new Error(error.message);
  return (data ?? []) as HouseholdPerson[];
}

export async function manageHouseholdPerson(householdId: string, userId: string, role: "admin" | "member" | "remove"): Promise<void> {
  if (!cloud) throw new Error("Supabase is not configured");
  const { error } = await cloud.rpc("manage_household_person", { target_household: householdId, target_user: userId, next_role: role === "remove" ? null : role, remove_person: role === "remove" });
  if (error) throw new Error(error.message);
}

export async function createHouseholdInvite(householdId: string): Promise<string> {
  if (!cloud) throw new Error("Supabase is not configured");
  const { data, error } = await cloud.rpc("create_household_invite", { target_household: householdId });
  if (error || !data) throw error ?? new Error("Cannot create an invitation");
  return data as string;
}

export async function joinHousehold(inviteCode: string): Promise<string> {
  if (!cloud) throw new Error("Supabase is not configured");
  const { data, error } = await cloud.rpc("join_household_by_code", { invite_code: inviteCode.trim() });
  if (error || !data) throw error ?? new Error("Cannot join household");
  return data as string;
}

export async function renameHousehold(householdId: string, name: string): Promise<void> {
  if (!cloud) throw new Error("Supabase is not configured");
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 60) throw new Error("กรุณาตั้งชื่อบ้านไม่เกิน 60 ตัวอักษร");
  const { data, error } = await cloud.from("households").update({ name: trimmed }).eq("id", householdId).select("id").maybeSingle();
  if (error || !data) throw error ?? new Error("ไม่สามารถเปลี่ยนชื่อบ้านได้");
}

export async function openHousehold<T extends CloudEntry>(selectedId?: string): Promise<{ householdId: string; snapshot: CloudSnapshot<T> }> {
  if (!cloud) throw new Error("Supabase is not configured");
  const { data: userData, error: userError } = await cloud.auth.getUser();
  if (userError || !userData.user) throw userError ?? new Error("Please sign in again");
  const { data: defaultId, error: householdError } = await cloud.rpc("ensure_personal_household");
  if (householdError || !defaultId) throw householdError ?? new Error("Cannot create household");
  let householdId = defaultId as string;
  if (selectedId && selectedId !== defaultId) {
    const { data: membership, error: memberError } = await cloud.from("household_members").select("household_id").eq("household_id", selectedId).eq("user_id", userData.user.id).maybeSingle();
    if (memberError) throw memberError;
    if (!membership) throw new Error("You are not a member of this household");
    householdId = selectedId;
  }
  return { householdId, snapshot: await readHousehold<T>(householdId) };
}

export async function readHousehold<T extends CloudEntry>(householdId: string): Promise<CloudSnapshot<T>> {
  if (!cloud) throw new Error("Supabase is not configured");
  const client = cloud;
  const [rawEntries, categories] = await Promise.all([
    readPages(async (from, to) => {
      const { data, error } = await client.from("entries").select("id,data").eq("household_id", householdId).order("id").range(from, to);
      if (error) throw error;
      return data.map((row) => row.data as T);
    }),
    readPages(async (from, to) => {
      const { data, error } = await client.from("household_categories").select("name,icon,color").eq("household_id", householdId).order("name").range(from, to);
      if (error) throw error;
      return data;
    }),
  ]);
  return {
    entries: await Promise.all(rawEntries.map(displayEntry)),
    categories,
    entryVersions: new Map(rawEntries.map((entry) => [entry.id, JSON.stringify(entry)])),
    categoryVersions: new Map(categories.map((item) => [item.name, JSON.stringify(item)])),
  };
}

async function readPages<T>(read: (from: number, to: number) => Promise<T[]>): Promise<T[]> {
  const rows: T[] = [];
  const size = 500;
  while (true) {
    const page = await read(rows.length, rows.length + size - 1);
    rows.push(...page);
    if (page.length < size) return rows;
  }
}


export async function removeUnusedHouseholdAssets(householdId: string, paths: string[]): Promise<void> {
 if (!cloud) throw new Error("Supabase is not configured");
 const unique = [...new Set(paths)];
 for (let index=0;index<unique.length;index+=100) {
  const { data: unused, error } = await cloud.rpc("unused_household_files", { target_household: householdId, candidate_paths: unique.slice(index,index+100) });
  if (error) throw new Error(usageError(error));
  if (!unused?.length) continue;
  const { error: removeError } = await cloud.storage.from(bucket).remove(unused);
  if (removeError) throw new Error(usageError(removeError));
  const removed = new Set<string>(unused);
  for (const [value,path] of assetPaths) if (removed.has(path)) assetPaths.delete(value);
 }
}
export async function getMyAccess(): Promise<{enabled:boolean;reason:string}> {
 if(!cloud) return {enabled:true,reason:""};
 const {data,error}=await cloud.rpc("get_my_access");
 if(error) throw new Error(usageError(error));
 return data;
}
export async function getHouseholdEntitlements(householdId:string):Promise<HouseholdEntitlements> {
 if(!cloud) throw new Error("Supabase is not configured");
 const {data,error}=await cloud.rpc("get_household_entitlements",{target_household:householdId});
 if(error) throw new Error(usageError(error));
 return data as HouseholdEntitlements;
}
export async function saveHousehold<T extends CloudEntry>(householdId: string, entries: T[], categories: CloudCategory[], previous: CloudSnapshot<T>): Promise<CloudSnapshot<T>> {
  if (!cloud) throw new Error("Supabase is not configured");
  const uploaded: string[] = [];
  try {
    const previousEntries = new Map(previous.entries.map((entry) => [entry.id, entry]));
    const nextEntryVersions = new Map<string, string>();
    const entryChanges: { id: string; before: unknown; after: unknown }[] = [];
    for (const entry of entries) {
      const before = previous.entryVersions.get(entry.id);
      if (before && entry === previousEntries.get(entry.id)) {
        nextEntryVersions.set(entry.id, before);
        continue;
      }
      const after = await prepareEntry(entry, householdId, uploaded);
      nextEntryVersions.set(entry.id, JSON.stringify(after));
      entryChanges.push({ id: entry.id, before: before ? JSON.parse(before) : null, after });
    }
    for (const [id, before] of previous.entryVersions) {
      if (!nextEntryVersions.has(id)) entryChanges.push({ id, before: JSON.parse(before), after: null });
    }

    const nextCategoryVersions = new Map(categories.map((item) => [item.name, JSON.stringify(item)]));
    const categoryChanges: { name: string; before: unknown; after: unknown }[] = [];
    for (const [name, after] of nextCategoryVersions) {
      const before = previous.categoryVersions.get(name);
      if (before !== after) categoryChanges.push({ name, before: before ? JSON.parse(before) : null, after: JSON.parse(after) });
    }
    for (const [name, before] of previous.categoryVersions) {
      if (!nextCategoryVersions.has(name)) categoryChanges.push({ name, before: JSON.parse(before), after: null });
    }

    if (entryChanges.length || categoryChanges.length) {
      const { error } = await cloud.rpc("save_household_changes", {
        target_household: householdId, entry_changes: entryChanges, category_changes: categoryChanges,
      });
      if (error?.message === "HOUSEHOLD_SYNC_CONFLICT") throw new HouseholdSyncConflict(error.message);
      if (error) throw error;
    }

    const oldPaths = new Set(entryChanges.flatMap((change) => change.before ? entryAssetPaths(change.before as T, householdId) : []));
    const retainedPaths = new Set([...nextEntryVersions.values()].flatMap((version) => entryAssetPaths(JSON.parse(version) as T, householdId)));
    const orphanedPaths = [...oldPaths].filter((path) => !retainedPaths.has(path));
    await removeUnusedHouseholdAssets(householdId, orphanedPaths);
    return { entries, categories, entryVersions: nextEntryVersions, categoryVersions: nextCategoryVersions };
  } catch (cause) {
    // Query persisted references before cleanup: a timed-out upsert might have committed.
    try { await removeUnusedHouseholdAssets(householdId, uploaded); }
    catch { throw new Error(usageError(cause) + " · มีไฟล์ค้างที่ต้องคืนพื้นที่ กรุณาลองบันทึกอีกครั้ง"); }
    if (cause instanceof HouseholdSyncConflict) throw cause;
    throw new Error(usageError(cause));
  }
}
