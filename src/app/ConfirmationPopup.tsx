"use client";

import { useLayoutEffect, useRef } from "react";

export default function ConfirmationPopup({ children, onCancel, labelledBy, anchorSelector }: {
  children: React.ReactNode; onCancel: () => void; labelledBy: string; anchorSelector?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const anchor = anchorSelector ? document.querySelector(anchorSelector) : null;
    const position = () => {
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const viewport = window.visualViewport;
      const viewportLeft = viewport?.offsetLeft ?? 0;
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportWidth = viewport?.width ?? window.innerWidth;
      const viewportHeight = viewport?.height ?? window.innerHeight;
      const width = Math.min(420, viewportWidth - 24);
      const left = Math.max(viewportLeft + 12, Math.min(rect.right - width, viewportLeft + viewportWidth - width - 12));
      const top = Math.max(viewportTop + 8, rect.bottom + 8);
      dialog.style.setProperty("--popup-left", `${left}px`);
      dialog.style.setProperty("--popup-top", `${top}px`);
      dialog.style.setProperty("--popup-width", `${width}px`);
      dialog.style.setProperty("--popup-max-height", `${Math.max(80, viewportTop + viewportHeight - top - 12)}px`);
    };
    position();
    dialog.showModal();
    if (anchor) {
      window.addEventListener("resize", position);
      window.addEventListener("scroll", position, true);
      window.visualViewport?.addEventListener("resize", position);
      window.visualViewport?.addEventListener("scroll", position);
    }
    return () => {
      dialog.close();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      window.visualViewport?.removeEventListener("resize", position);
      window.visualViewport?.removeEventListener("scroll", position);
    };
  }, [anchorSelector]);
  return <dialog ref={ref} className={`confirmation-popup${anchorSelector ? " anchored-popup" : ""}`} aria-labelledby={labelledBy}
    onCancel={(event) => { event.preventDefault(); event.stopPropagation(); onCancel(); }}
    onClick={(event) => { if (event.target === event.currentTarget) onCancel(); }}>{children}</dialog>;
}
