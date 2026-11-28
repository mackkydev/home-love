"use client";

import { useState } from "react";
import ConfirmationPopup from "./ConfirmationPopup";
import Icon from "./Icon";
import { useId } from "react";

export default function MediaPreview({ source, name, type = "image/jpeg", className = "", language = "th" }: {
  source: string; name: string; type?: string; className?: string; language?: "th" | "en";
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const isImage = type.startsWith("image/");
  const usable = /^(https?:\/\/|blob:|data:(image\/(jpeg|png|webp|gif)|application\/pdf);base64,)/i.test(source);
  if (!usable) return <span>{name}</span>;
  return <>
    <button type="button" className={`media-preview-trigger ${className}`} onClick={() => setOpen(true)} aria-label={(language === "en" ? "View " : "ดู ") + name}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {isImage ? <img src={source} alt={name}/> : <><Icon name="file" size={20}/><span>{name}</span><Icon name="external" size={16}/></>}
    </button>
    {open && <ConfirmationPopup labelledBy={titleId} onCancel={() => setOpen(false)}>
      <section className="media-preview-dialog"><header><strong id={titleId}>{name}</strong><button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label={language === "en" ? "Close" : "ปิด"}><Icon name="close" size={22}/></button></header>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {isImage ? <img src={source} alt={name}/> : <iframe title={name} src={source}/>}
        <a className="secondary-button" href={source} download={name}><Icon name="download" size={16}/>{language === "en" ? "Download file" : "ดาวน์โหลดไฟล์"}</a>
      </section>
    </ConfirmationPopup>}
  </>;
}
