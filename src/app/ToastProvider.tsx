"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Icon from "./Icon";
import { fieldValidationMessage, localizeAppError, messageText, toastDurationMs, toastKind, type AppLanguage, type ToastKind } from "@/lib/app-errors";

type ToastAction = { label: string; onClick: () => void | Promise<unknown> };
type Notify = (message: unknown, kind?: ToastKind, options?: { action?: ToastAction }) => void;
const ToastContext = createContext<Notify>(() => {});
export const useToast = () => useContext(ToastContext);

function currentLanguage(): AppLanguage {
  return document.documentElement.lang === "en" ? "en" : "th";
}
function subscribeLanguage(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  return () => observer.disconnect();
}
const serverLanguage = (): AppLanguage => "th";
export const useAppLanguage = () => useSyncExternalStore(subscribeLanguage, currentLanguage, serverLanguage);

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const language = useAppLanguage();
  const [toasts, setToasts] = useState<{ id: number; message: unknown; kind: ToastKind; action?: ToastAction }[]>([]);
  const toast = toasts[0] ?? null;
  const sequence = useRef(0);
  const popover = useRef<HTMLDivElement>(null);
  const notify = useCallback<Notify>((message, kind, options) => {
    if (!message) return;
    const next = { id: ++sequence.current, message, kind: toastKind(message, kind), action: options?.action };
    setToasts((current) => [...current, next]);
  }, []);
  useEffect(() => {
    let reporting = false;
    const onInvalid = (event: Event) => {
      const field = event.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) return;
      event.preventDefault();
      if (reporting) return;
      reporting = true;
      notify(fieldValidationMessage(field.validity, field instanceof HTMLInputElement ? field.type : "", language), "error");
      field.focus();
      queueMicrotask(() => { reporting = false; });
    };
    document.addEventListener("invalid", onInvalid, true);
    return () => document.removeEventListener("invalid", onInvalid, true);
  }, [language, notify]);
  useEffect(() => {
    if (!toast) return;
    // The top layer keeps feedback visible above native dialogs on Safari too.
    const element = popover.current;
    try { if (element?.showPopover && !element.matches(":popover-open")) element.showPopover(); } catch { /* Fixed positioning is the fallback. */ }
    const timer = setTimeout(() => setToasts((current) => current.filter((item) => item.id !== toast.id)), toastDurationMs(toast.kind));
    return () => clearTimeout(timer);
  }, [toast]);
  return <ToastContext.Provider value={notify}>{children}
    {toast && <div key={toast.id} ref={popover} popover="manual" className={`app-toast app-toast-${toast.kind}`} role={toast.kind === "error" ? "alert" : "status"} aria-live={toast.kind === "error" ? "assertive" : "polite"} aria-atomic="true">
      <span className="app-toast-icon"><Icon name={toast.kind === "success" ? "check" : toast.kind === "error" ? "close" : "bell"} size={19}/></span>
      <span className="app-toast-message">{toast.kind === "error" ? localizeAppError(toast.message, language) : messageText(toast.message)}</span>
      {toast.action && <button type="button" className="app-toast-action" onClick={async () => {
        setToasts((current) => current.filter((item) => item.id !== toast.id));
        try { await toast.action!.onClick(); } catch (cause) { notify(cause, "error"); }
      }}>{toast.action.label}</button>}
      <button type="button" onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))} aria-label={language === "en" ? "Dismiss" : "ปิด"}><Icon name="close" size={16}/></button>
    </div>}
  </ToastContext.Provider>;
}
