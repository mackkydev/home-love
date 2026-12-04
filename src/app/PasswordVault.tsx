"use client";
import ErrorFeedback from "./ErrorFeedback";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createVault, maxVaultFileBytes, maxVaultLogoBytes, readVaultFile, sealVault, unlockVault, type VaultRecord } from "@/lib/password-vault";
import { externalWebUrl } from "@/lib/web-url";
import Icon from "./Icon";
import { useToast } from "./ToastProvider";
import ConfirmDialog from "./ConfirmDialog";
import { passwordClipboard, type ClipboardState } from "@/lib/password-clipboard";
import PhotoCropField from "./PhotoCropField";
import { clipboardFeedback } from "@/lib/clipboard-feedback";

type Session = Awaited<ReturnType<typeof unlockVault>>;
const emptyRecord = { id: "", name: "", username: "", password: "", link: "" };
const idleLimit = 2 * 60_000;
const minimumPassphraseLength = 16;
const subscribeMaskSupport = () => () => {};
const readMaskSupport = () => CSS.supports("-webkit-text-security", "disc");
const noMaskSupport = () => false;
const emptyClipboardState: ClipboardState = { status: "idle", expiresAt: 0 };
const subscribeClipboard = (listener: () => void) => passwordClipboard().subscribe(listener);
const clipboardSnapshot = () => passwordClipboard().getState();
const serverClipboardSnapshot = () => emptyClipboardState;
const characterSegmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

function passphraseLength(value: string) {
  const text = value.trim();
  return characterSegmenter ? Array.from(characterSegmenter.segment(text)).length : Array.from(text).length;
}

function PasswordField({ label, value, onChange, autoComplete, maxLength, showCount = false, language }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  maxLength: number;
  showCount?: boolean;
  language: "th" | "en";
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const textMask = useSyncExternalStore(subscribeMaskSupport, readMaskSupport, noMaskSupport);
  if (!value && visible) setVisible(false);
  const count = showCount ? passphraseLength(value) : null;
  const toggleLabel = language === "en" ? (visible ? "Hide typed password" : "Show typed password") : (visible ? "ซ่อนรหัสที่พิมพ์" : "แสดงรหัสที่พิมพ์");

  return <div className="form-label">
    <div className="vault-password-label">
      <label htmlFor={id}>{label}</label>
      {count !== null && <span id={id + "-count"} className={`vault-password-count ${count >= minimumPassphraseLength ? "complete" : ""}`}>{count}/{minimumPassphraseLength}</span>}
    </div>
    <div className="vault-password-input">
      <input id={id} type={textMask || visible && value ? "text" : "password"} style={{ WebkitTextSecurity: visible && value ? "none" : "disc" } as React.CSSProperties} data-lpignore="true" data-1p-ignore="true" required value={value} maxLength={maxLength} autoComplete="off" data-vault-purpose={autoComplete}
        autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-describedby={showCount ? id + "-count" : undefined} onChange={(event) => onChange(event.target.value)}/>
      <button type="button" className="vault-password-toggle" aria-label={toggleLabel + " (" + label + ")"} aria-controls={id} disabled={!value}
        onClick={() => setVisible((current) => !current)}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/>
          <circle cx="12" cy="12" r="2.5"/>
          {visible && <path d="m3 3 18 18"/>}
        </svg>
      </button>
    </div>
  </div>;
}

export default function PasswordVault({ scope, language }: { scope: string; language: "th" | "en" }) {
  const ui = (th: string, en: string) => language === "en" ? en : th;
  const notify = useToast();
  const storageKey = `home-love-private-vault-v1:${scope}`;
  const [saved, setSaved] = useState<string | null>();
  const [session, setSession] = useState<Session | null>(null);
  const [backup, setBackup] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [draft, setDraft] = useState<VaultRecord | null>(null);
  const [revealed, setRevealed] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [available, setAvailable] = useState(true);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetPassphrase, setResetPassphrase] = useState("");
  const [resetConfirmation, setResetConfirmation] = useState("");
  const [resetError, setResetError] = useState("");
  const revision = useRef(0);
  const clipboardState = useSyncExternalStore(subscribeClipboard, clipboardSnapshot, serverClipboardSnapshot);
  const [copyBusy, setCopyBusy] = useState(false);
  useEffect(() => {
    const feedback = clipboardFeedback(clipboardState, language);
    if (!feedback) return;
    notify(feedback.message, feedback.kind, feedback.canClear ? { action: {
      label: language === "en" ? "Clear clipboard" : "ล้างคลิปบอร์ด",
      onClick: () => passwordClipboard().clear(),
    } } : undefined);
  }, [clipboardState, language, notify]);
  useEffect(() => {
    if (!revealed) return;
    const timer = setTimeout(() => setRevealed(null), 60_000);
    return () => clearTimeout(timer);
  }, [revealed]);
  const copyPassword = async (value: string) => {
    setCopyBusy(true);
    try { await passwordClipboard().copy(value); }
    finally { setCopyBusy(false); }
  };

  const lock = useCallback(() => {
    revision.current += 1;
    setSession(null);
    setPassphrase("");
    setConfirmation("");
    setDraft(null);
    setRevealed(null);
    setRemoveId(null);
    setBusy(false);
    setError("");
    setResetOpen(false);
    setResetPassphrase("");
    setResetConfirmation("");
    setResetError("");
  }, []);

  useEffect(() => {
    const refresh = () => {
      try {
        setSaved(localStorage.getItem(storageKey));
        setAvailable(Boolean(window.crypto?.subtle));
      } catch {
        setAvailable(false);
        setSaved(null);
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) { lock(); refresh(); }
    };
    const onVisibility = () => { if (document.hidden) lock(); };
    refresh();
    window.addEventListener("storage", onStorage);
    window.addEventListener("pagehide", lock);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      revision.current += 1;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pagehide", lock);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [lock, storageKey]);

  useEffect(() => {
    if (!session) return;
    let timeout: ReturnType<typeof setTimeout>;
    const onActivity = () => { clearTimeout(timeout); timeout = setTimeout(lock, idleLimit); };
    onActivity();
    window.addEventListener("pointerdown", onActivity);
    window.addEventListener("keydown", onActivity);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
    };
  }, [session, lock]);

  const persist = async (encrypted: string, current: number) => {
    const write = () => {
      if (revision.current !== current || document.hidden) return false;
      if (localStorage.getItem(storageKey) !== saved) {
        lock();
        setSaved(localStorage.getItem(storageKey));
        setError(ui("คลังมีการเปลี่ยนแปลงจากอีกแท็บ กรุณาปลดล็อกใหม่", "The vault changed in another tab. Unlock it again."));
        return false;
      }
      localStorage.setItem(storageKey, encrypted);
      setSaved(encrypted);
      return true;
    };
    return navigator.locks ? navigator.locks.request(storageKey, write) : write();
  };

  const open = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !available) return;
    const file = backup || saved;
    if (!file && (passphraseLength(passphrase) < minimumPassphraseLength || passphrase !== confirmation)) {
      setError(ui("ตั้งรหัสหลักอย่างน้อย 16 ตัวอักษรและยืนยันให้ตรงกัน", "Use at least 16 characters and enter the same passphrase twice."));
      return;
    }
    const current = ++revision.current;
    setBusy(true);
    setError("");
    try {
      let opened: Session;
      try {
        opened = file ? await unlockVault(file, passphrase) : { ...await createVault(passphrase), records: [] };
      } catch {
        if (revision.current === current) setError(ui("ปลดล็อกไม่ได้ กรุณาตรวจรหัสหลักและไฟล์", "Could not unlock the vault. Check the passphrase and file."));
        return;
      }
      if (revision.current !== current || document.hidden) return;
      if ((backup || !saved) && !await persist(file || await sealVault(opened.records, opened), current)) return;
      if (revision.current !== current || document.hidden) return;
      setSession(opened);
      notify(backup ? ui("นำเข้าคลังรหัสผ่านสำเร็จ", "Vault restored successfully") : !saved ? ui("สร้างคลังรหัสผ่านสำเร็จ", "Vault created successfully") : ui("ปลดล็อกคลังรหัสผ่านแล้ว", "Vault unlocked"), "success");
      setBackup("");
    } catch {
      if (revision.current === current) setError(ui("บันทึกคลังเข้ารหัสในเบราว์เซอร์ไม่สำเร็จ", "Could not save the encrypted vault in this browser."));
    } finally {
      if (revision.current === current) {
        setPassphrase("");
        setConfirmation("");
        setBusy(false);
      }
    }
  };

  const update = async (records: VaultRecord[]) => {
    if (!session || busy) return;
    const current = ++revision.current;
    setBusy(true);
    setError("");
    try {
      if (!await persist(await sealVault(records, session), current) || revision.current !== current) return;
      setSession({ ...session, records });
      notify(ui("บันทึกคลังรหัสผ่านแล้ว", "Vault saved"), "success");
      setDraft(null);
      setRevealed(null);
      setRemoveId(null);
    } catch {
      if (revision.current === current) setError(ui("บันทึกไม่สำเร็จ คลังอาจเต็มหรือเบราว์เซอร์ปิดการจัดเก็บข้อมูล", "Could not save. The vault may be full or browser storage unavailable."));
    } finally {
      if (revision.current === current) setBusy(false);
    }
  };

  const loadBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file || busy) return;
    const current = ++revision.current;
    setBusy(true);
    setError("");
    setBackup("");
    try {
      if (file.size > maxVaultFileBytes) throw new Error("File too large");
      const contents = await file.text();
      readVaultFile(contents);
      if (revision.current === current) { setBackup(contents); setPassphrase(""); setConfirmation(""); }
    } catch {
      if (revision.current === current) setError(ui("เลือกไฟล์คลังรหัสผ่านที่ส่งออกจากแอปนี้", "Choose an encrypted vault file exported by this app."));
    } finally {
      if (revision.current === current) setBusy(false);
    }
  };

  const download = () => {
    if (!saved) return;
    const url = URL.createObjectURL(new Blob([saved], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "home-love.vault.json";
    link.click();
    notify(ui("เริ่มดาวน์โหลดไฟล์สำรองคลังแล้ว", "Vault backup download started"), "success");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const saveRecord = (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft?.name.trim() || !draft.username.trim() || !draft.password || !session) return;
    const record = { ...draft, id: draft.id || crypto.randomUUID(), name: draft.name.trim(), username: draft.username.trim(), link: draft.link.trim() };
    void update(draft.id ? session.records.map((item) => item.id === record.id ? record : item) : [record, ...session.records]);
  };
  const resetVault = async () => {
    if (busy || !available) return;
    if (passphraseLength(resetPassphrase) < minimumPassphraseLength || resetPassphrase !== resetConfirmation) {
      setResetError(ui("ใช้รหัสใหม่อย่างน้อย 16 ตัวอักษร และยืนยันให้ตรงกัน", "Use at least 16 characters and confirm the same password."));
      return;
    }
    const current = ++revision.current;
    setBusy(true); setResetError("");
    try {
      const opened = { ...await createVault(resetPassphrase), records: [] as VaultRecord[] };
      if (!await persist(await sealVault([], opened), current) || revision.current !== current) return;
      setSession(opened); setBackup(""); setPassphrase(""); setConfirmation("");
      setResetOpen(false); setResetPassphrase(""); setResetConfirmation(""); setError("");
      notify(ui("สร้างคลังใหม่แล้ว", "New vault created"), "success");
    } catch {
      if (revision.current === current) setResetError(ui("สร้างคลังใหม่ไม่สำเร็จ คลังเดิมยังอยู่", "Could not create a new vault. Your old vault is unchanged."));
    } finally { if (revision.current === current) setBusy(false); }
  };
  const creating = !saved && !backup;
  const title = ui("คลังรหัสผ่าน", "Password vault");

  useEffect(() => {
    const add = () => { if (session) { setDraft(emptyRecord); setRevealed(null); setRemoveId(null); setError(""); } else notify(language === "en" ? "Unlock the vault before adding a login" : "กรุณาปลดล็อกคลังรหัสผ่านก่อนเพิ่มข้อมูล", "info"); };
    window.addEventListener("home-love:add", add); return () => window.removeEventListener("home-love:add", add);
  }, [session, language, notify]);
  return <section className="feature-page vault-page">
    <header className="feature-heading">
      <div><h1>{title}</h1><p>{ui("เข้ารหัสและเก็บในเบราว์เซอร์นี้ · สำรองเป็นไฟล์เข้ารหัสได้", "Encrypted in this browser · Export an encrypted backup")}</p></div>
      <div className="feature-actions">{session && <button type="button" className="primary-button" disabled={busy} onClick={() => { setDraft(emptyRecord); setRevealed(null); setRemoveId(null); setError(""); }}><Icon name="plus" size={16}/>{ui("เพิ่ม", "Add")}</button>}{(clipboardState.status === "copied" || clipboardState.status === "blocked") && <button type="button" className="secondary-button" onClick={() => void passwordClipboard().clear()}><Icon name="trash" size={16}/>{ui("ล้างคลิปบอร์ด", "Clear clipboard")}</button>}{session && <button type="button" className="secondary-button" onClick={lock}><Icon name="lock" size={16}/>{ui("ล็อกคลัง", "Lock vault")}</button>}</div>
    </header>
    {error && <ErrorFeedback message={error}/>}
    <p className="vault-security-note">{ui("*ระบบเข้ารหัสไม่มีใครรู้รหัสนอกจากตัวท่านเอง กรุณาจำรหัสให้ดี", "*This vault is encrypted. Only you know the password. Please keep it safe.")}</p>
    {saved === undefined ? <p role="status">{ui("กำลังเปิดคลัง…", "Loading vault…")}</p> : !available ? <ErrorFeedback message={ui("ต้องเปิดผ่าน HTTPS และอนุญาตให้เบราว์เซอร์จัดเก็บข้อมูล", "Use HTTPS and allow browser storage to open the vault.")}/> : !session ? <section className="feature-card vault-lock-card">
      <h2>{backup ? ui("กู้คืนจากไฟล์เข้ารหัส", "Restore an encrypted file") : creating ? ui("ตั้งรหัสหลัก", "Set a master passphrase") : ui("ปลดล็อกคลัง", "Unlock the vault")}</h2>
      <p>{creating ? ui("ตั้งข้อความสำหรับเข้าดูรหัสในคลังอย่างน้อย 16 ตัวอักษร ใช้ภาษาไทย ภาษาอังกฤษ ตัวเลข และเว้นวรรคได้ ถ้าลืมรหัสหลักจะเปิดไฟล์สำรองไม่ได้", "Set a master password of at least 16 characters to open your vault. You can use Thai or English letters, numbers, and spaces. You need it to open your backup.") : ui("คลังจะล็อกเมื่อสลับออกจากแอปหรือไม่มีการใช้งาน 2 นาที", "The vault locks when you leave the app or after two minutes of inactivity.")}</p>
      {backup && saved && <p className="feature-warning">{ui("เมื่อปลดล็อกสำเร็จ ไฟล์ที่เลือกจะแทนที่คลังในเบราว์เซอร์นี้", "A successful unlock will replace the vault in this browser with the selected backup.")}</p>}
      <form onSubmit={(event) => void open(event)} autoComplete="off">
        <PasswordField label={ui("รหัสหลัก", "Master passphrase")} value={passphrase} onChange={setPassphrase} maxLength={1024}
          autoComplete={creating ? "new-password" : "off"} showCount={creating} language={language}/>
        {creating && <PasswordField label={ui("ยืนยันรหัสหลัก", "Confirm master passphrase")} value={confirmation} onChange={setConfirmation}
          maxLength={1024} autoComplete="new-password" showCount language={language}/>}
        <div className="vault-unlock-actions"><button type="submit" className="primary-button" disabled={busy}><Icon name="lock" size={16}/>{busy ? ui("กำลังดำเนินการ…", "Working…") : backup && saved ? ui("ปลดล็อกและแทนที่คลัง", "Unlock and replace vault") : creating ? ui("สร้างคลังรหัสผ่าน", "Create vault") : ui("ปลดล็อก", "Unlock")}</button>
        {backup ? <button type="button" className="secondary-button" disabled={busy} onClick={() => { setBackup(""); setPassphrase(""); setError(""); }}><Icon name="close" size={16}/>{ui("ยกเลิกการกู้คืน", "Cancel restore")}</button>
          : <label className="secondary-button feature-file-button"><Icon name="file" size={16}/>{ui("เลือกไฟล์สำรอง", "Choose backup file")}<input type="file" accept=".json,application/json" disabled={busy} onChange={(event) => void loadBackup(event)}/></label>}
        </div>
      </form>
      <div className="feature-actions vault-file-actions">
        {saved && <button type="button" className="secondary-button" disabled={busy} onClick={() => { setResetPassphrase(""); setResetConfirmation(""); setResetError(""); setResetOpen(true); }}><Icon name="lock" size={16}/>{ui("ลืมรหัสผ่าน", "Forgot password")}</button>}
        {saved && <button type="button" className="secondary-button" onClick={download}><Icon name="download" size={16}/>{ui("ดาวน์โหลดไฟล์สำรอง", "Download backup")}</button>}

      </div>
    </section> : <>
      <div className="feature-actions">
        <button type="button" className="primary-button" disabled={busy} onClick={() => { setDraft(emptyRecord); setRevealed(null); setRemoveId(null); setError(""); }}><Icon name="plus" size={16}/>{ui("เพิ่มรหัสผ่าน", "Add login")}</button>
        <button type="button" className="secondary-button" onClick={download}><Icon name="download" size={16}/>{ui("ดาวน์โหลดไฟล์สำรอง", "Download backup")}</button>
      </div>
      {draft && <form className="feature-card vault-lock-card" onSubmit={saveRecord} autoComplete="off">
        <h2>{draft.id ? ui("แก้ไขรหัสผ่าน", "Edit login") : ui("เพิ่มรหัสผ่าน", "Add login")}</h2>
        <label className="form-label">{ui("ชื่อบริการ", "Service name")}<input required maxLength={160} placeholder="Facebook" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })}/></label>
        <label className="form-label">{ui("ชื่อผู้ใช้หรืออีเมล", "Username or email")}<input required maxLength={320} autoComplete="off" autoCapitalize="none" spellCheck={false} value={draft.username} onChange={(event) => setDraft({ ...draft, username: event.target.value })}/></label>
        <PasswordField key={draft.id} label={ui("รหัสผ่าน", "Password")} value={draft.password} onChange={(password) => setDraft({ ...draft, password })}
          maxLength={2048} autoComplete="new-password" language={language}/>
        <label className="form-label">{ui("ลิงก์หรือข้อความ (ไม่บังคับ)", "Link or text (optional)")}<input maxLength={2048} value={draft.link} onChange={(event) => setDraft({ ...draft, link: event.target.value })}/></label>
        <PhotoCropField value={draft.logo} onChange={(logo) => setDraft((current) => current ? { ...current, logo } : current)}
          label={ui("อัปโหลดโลโก้", "Upload logo")} language={language} aspect={1} maxWidth={128} maxBytes={maxVaultLogoBytes}/>
        <div className="feature-actions"><button type="submit" className="primary-button" disabled={busy}><Icon name="check" size={16}/>{ui("บันทึกเข้าคลัง", "Save to vault")}</button><button type="button" className="secondary-button" disabled={busy} onClick={() => setDraft(null)}><Icon name="close" size={16}/>{ui("ยกเลิก", "Cancel")}</button></div>
      </form>}
      {!session.records.length && !draft && <div className="empty-state"><span><Icon name="lock" size={30}/></span><strong>{ui("ยังไม่มีรหัสผ่านในคลัง", "Your vault is empty.")}</strong><button type="button" className="primary-button" disabled={busy} onClick={() => {setDraft(emptyRecord);setRevealed(null);setRemoveId(null);setError("");}}><Icon name="plus" size={17}/>{ui("เพิ่มรหัสผ่าน", "Add login")}</button></div>}
      <ul className="vault-records">
        {session.records.map((item) => {
          const href = externalWebUrl(item.link);
          return <li className="feature-card vault-record" key={item.id}>
            <div className="vault-record-heading">
              <span className="vault-logo">
                {/* eslint-disable-next-line @next/next/no-img-element -- Logo is a locally decrypted data URL. */}
                {item.logo ? <img src={item.logo} alt=""/> : <Icon name="lock" size={20}/>}
              </span>
              <div><h2>{item.name}</h2><p>{item.username}</p>{item.link && (href ? <a href={href} target="_blank" rel="noopener noreferrer">{item.link}<Icon name="external" size={14}/></a> : <p>{item.link}</p>)}</div>
            </div>
            <div className="feature-actions">
              <button type="button" className="secondary-button" aria-pressed={revealed === item.id} onClick={() => setRevealed(revealed === item.id ? null : item.id)}><Icon name={revealed === item.id ? "eye-off" : "eye"} size={16}/>{revealed === item.id ? ui("ซ่อนรหัส", "Hide password") : ui("แสดงรหัส", "Show password")}</button>
              <button type="button" className="secondary-button" disabled={busy} onClick={() => { setDraft(item); setRevealed(null); setRemoveId(null); }}><Icon name="edit" size={16}/>{ui("แก้ไข", "Edit")}</button>
              <button type="button" className="secondary-button" disabled={busy} onClick={() => setRemoveId(item.id)}><Icon name="trash" size={16}/>{ui("ลบ", "Delete")}</button>
            </div>
            <div className="vault-password-copy-row"><code className="vault-revealed">{revealed === item.id ? item.password : "••••••••••••"}</code><button type="button" className="secondary-button" disabled={copyBusy} aria-label={ui("คัดลอกรหัสผ่าน ", "Copy password for ") + item.name} onClick={() => void copyPassword(item.password)}><Icon name="copy" size={17}/>{ui("คัดลอก", "Copy")}</button></div>
            {removeId === item.id && <ConfirmDialog title={ui("ลบรหัสผ่านรายการนี้?", "Delete this login?")} confirmLabel={ui("ยืนยันลบ", "Confirm deletion")} cancelLabel={ui("ยกเลิก", "Cancel")} busy={busy} onCancel={() => setRemoveId(null)} onConfirm={() => void update(session.records.filter((record) => record.id !== item.id))}><strong>{item.name}</strong><p>{ui("การลบนี้ไม่สามารถย้อนกลับได้", "This cannot be undone.")}</p></ConfirmDialog>}
          </li>;
        })}
      </ul>
    </>}
    {resetOpen && <ConfirmDialog title={ui("ลืมรหัสผ่าน / สร้างคลังใหม่", "Forgot password / Create a new vault")} confirmLabel={ui("ยืนยันสร้างคลังใหม่", "Confirm new vault")} cancelLabel={ui("ยกเลิก", "Cancel")} busy={busy} onCancel={() => { if (!busy) { setResetOpen(false); setResetPassphrase(""); setResetConfirmation(""); setResetError(""); } }} onConfirm={() => void resetVault()}>
      <p>{ui("หากลืมรหัสหลัก จะไม่สามารถกู้ข้อมูลในคลังเดิมได้ การยืนยันจะสร้างคลังว่างและแทนที่ข้อมูลรหัสผ่านเดิมบนอุปกรณ์นี้ โดยรายการอื่นในบ้านยังอยู่", "A forgotten master password cannot recover the old vault. Confirming creates an empty vault and replaces the passwords stored on this device. Other household records are kept.")}</p>
      <button type="button" className="secondary-button" disabled={busy} onClick={download}><Icon name="download" size={16}/>{ui("สำรองคลังเดิมก่อน", "Back up the old vault first")}</button>
      <PasswordField label={ui("รหัสหลักใหม่", "New master password")} value={resetPassphrase} onChange={setResetPassphrase} autoComplete="new-password" maxLength={1024} showCount language={language}/>
      <PasswordField label={ui("ยืนยันรหัสหลักใหม่", "Confirm new master password")} value={resetConfirmation} onChange={setResetConfirmation} autoComplete="new-password" maxLength={1024} showCount language={language}/>
      {resetError && <ErrorFeedback message={resetError}/>}
    </ConfirmDialog>}
  </section>;
}

