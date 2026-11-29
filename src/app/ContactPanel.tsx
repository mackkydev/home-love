"use client";
import { useEffect, useState } from "react";
import { cloud } from "@/lib/cloud";
import { messageRequest, type ContactThread, type ContactMessage } from "@/lib/member-messages";
import { useToast } from "./ToastProvider";
import Icon from "./Icon";

export default function ContactPanel({ language, userId, admin = false, initialThread }: { language: "th" | "en"; userId: string; admin?: boolean; initialThread?: string }) {
  const en = language === "en";
  const notify = useToast();
  const [threads, setThreads] = useState<ContactThread[]>([]);
  const [threadId, setThreadId] = useState(initialThread ?? "");
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!cloud) return;
      try {
        const query = cloud.from("contact_threads").select("*").order("updated_at", { ascending: false });
        const { data, error } = await (admin ? query : query.eq("member_id", userId));
        if (error) throw error;
        if (active) { setThreads(data); setLoaded(true); }
        if (threadId) {
          const { data: rows, error: messageError } = await cloud.from("contact_messages").select("*").eq("thread_id", threadId).order("created_at").order("id");
          if (messageError) throw messageError;
          if (active) setMessages(rows);
        } else if (active) setMessages([]);
      } catch (error) { if (active) notify(error, "error"); }
    };
    void load();
    const timer = setInterval(() => { if (!document.hidden) void load(); }, 15_000);
    return () => { active = false; clearInterval(timer); };
  }, [admin, userId, threadId, revision, notify]);
  return <section className="contact-panel">
    <div className="section-heading"><h2>{en ? "Contact administrator" : "ติดต่อผู้ดูแลระบบ"}</h2>{!admin && <button type="button" className="secondary-button" onClick={() => { setThreadId(""); setBody(""); setSubject(""); }}><Icon name="plus" size={16}/>{en ? "New message" : "ข้อความใหม่"}</button>}</div>
    <div className="contact-thread-list">{threads.map(thread => <button type="button" className={threadId === thread.id ? "selected" : ""} key={thread.id} onClick={() => { setThreadId(thread.id); setBody(""); }}>{thread.subject}<small>{new Date(thread.updated_at).toLocaleString(en ? "en-GB" : "th-TH")}</small></button>)}{loaded && !threads.length && <p>{en ? "No conversations yet" : "ยังไม่มีข้อความติดต่อ"}</p>}</div>
    {threadId && <div className="contact-conversation" aria-live="polite">{messages.map(message => <article key={message.id} className={message.sender_id === userId ? "is-self" : ""}><strong>{message.sender_id === userId ? (en ? "You" : "คุณ") : admin ? (en ? "Member" : "สมาชิก") : (en ? "Administrator" : "ผู้ดูแลระบบ")}</strong><p>{message.body}</p><small>{new Date(message.created_at).toLocaleString(en ? "en-GB" : "th-TH")}</small></article>)}</div>}
    {(!admin || threadId) && <form onSubmit={async event => {
      event.preventDefault(); if (busy) return; setBusy(true);
      try {
        const result = await messageRequest("contact", { thread_id: threadId || null, subject, body });
        if (result.threadId) setThreadId(result.threadId);
        setBody(""); setRevision(value => value + 1);
        notify(en ? "Message sent" : "ส่งข้อความแล้ว", "success");
      } catch (error) { notify(error, "error"); } finally { setBusy(false); }
    }}>
      {!threadId && <label className="form-label">{en ? "Subject" : "หัวข้อ"}<input required maxLength={160} value={subject} onChange={event => setSubject(event.target.value)}/></label>}
      <label className="form-label">{en ? "Message" : "ข้อความ"}<textarea required maxLength={4000} value={body} onChange={event => setBody(event.target.value)}/></label>
      <button type="submit" className="primary-button" disabled={busy || !body.trim()}>{busy ? (en ? "Sending…" : "กำลังส่ง…") : (en ? "Send" : "ส่งข้อความ")}</button>
    </form>}
  </section>;
}
