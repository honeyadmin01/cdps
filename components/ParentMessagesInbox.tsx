"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type Message = { id: string; parent_id: string; student_id: string; sender_id: string; body: string; created_at: string; read_at: string | null; students?: { nama: string } | null; profiles?: { nama: string; email: string | null } | null };
type Thread = { key: string; parent_id: string; student_id: string; student_name: string; parent_name: string; messages: Message[] };

export default function ParentMessagesInbox() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [userId, setUserId] = useState("");
  const [selected, setSelected] = useState("");
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const db = createClient();

  async function refresh() {
    const { data: { user } } = await db.auth.getUser();
    if (!user) return;
    setUserId(user.id);
    const { data, error } = await db.from("parent_messages")
      .select("id,parent_id,student_id,sender_id,body,created_at,read_at,students!parent_messages_school_id_student_id_fkey(nama),profiles!parent_messages_school_id_parent_id_fkey(nama,email)")
      .order("created_at", { ascending: true }).limit(500);
    if (error) { setNotice("Inbox belum tersedia. Pastikan migration portal orang tua terbaru sudah diterapkan."); return; }
    const grouped = new Map<string, Thread>();
    for (const message of (data ?? []) as unknown as Message[]) {
      const key = `${message.parent_id}:${message.student_id}`;
      const thread = grouped.get(key) ?? {
        key, parent_id: message.parent_id, student_id: message.student_id,
        student_name: message.students?.nama ?? "Siswa", parent_name: message.profiles?.nama ?? message.profiles?.email ?? "Orang tua", messages: [],
      };
      thread.messages.push(message); grouped.set(key, thread);
    }
    const next = [...grouped.values()].sort((a, b) => (b.messages.at(-1)?.created_at ?? "").localeCompare(a.messages.at(-1)?.created_at ?? ""));
    setThreads(next);
    if (!selected && next[0]) setSelected(next[0].key);
  }

  // refresh starts with an asynchronous Supabase request before updating state.
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { void refresh(); }, []);
  const active = threads.find((thread) => thread.key === selected);

  async function send(event: FormEvent) {
    event.preventDefault(); if (!active || !body.trim()) return;
    const { data: profile } = await db.from("profiles").select("school_id").eq("id", userId).maybeSingle();
    if (!profile?.school_id) { setNotice("Profil sekolah belum tersedia."); return; }
    setBusy(true); setNotice("");
    const { error } = await db.from("parent_messages").insert({ school_id: profile.school_id, student_id: active.student_id, parent_id: active.parent_id, sender_id: userId, body: body.trim() });
    if (error) setNotice("Pesan belum terkirim. Coba lagi."); else { setBody(""); await refresh(); }
    setBusy(false);
  }

  async function markThreadRead() {
    if (!active) return;
    const unread = active.messages.filter((message) => message.sender_id !== userId && !message.read_at);
    if (!unread.length) return;
    const readAt = new Date().toISOString();
    const { error } = await db.from("parent_messages").update({ read_at: readAt }).in("id", unread.map((message) => message.id));
    if (error) setNotice("Status baca pesan belum tersimpan.");
    else setThreads((current) => current.map((thread) => thread.key === active.key
      ? { ...thread, messages: thread.messages.map((message) => unread.some((item) => item.id === message.id) ? { ...message, read_at: readAt } : message) }
      : thread));
  }

  return <div className="grid min-h-[60vh] overflow-hidden rounded-2xl border bg-white md:grid-cols-[16rem_1fr]">
    <aside className="border-b p-3 md:border-b-0 md:border-r"><h2 className="px-2 py-2 font-semibold">Percakapan</h2>{threads.length ? threads.map((thread) => <button key={thread.key} onClick={() => setSelected(thread.key)} className={`mb-1 w-full rounded-xl p-3 text-left text-sm ${selected === thread.key ? "bg-primary/10 text-primary" : "hover:bg-gray-50"}`}><span className="block font-semibold">{thread.parent_name}</span><span className="text-xs text-gray-500">{thread.student_name}</span><span className="mt-1 block truncate text-xs text-gray-500">{thread.messages.at(-1)?.body}</span></button>) : <p className="px-2 text-sm text-gray-500">Belum ada pesan masuk.</p>}</aside>
    <section className="flex min-h-[28rem] flex-col p-4">{active ? <><header className="flex items-center justify-between gap-3 border-b pb-3"><div><h2 className="font-bold">{active.parent_name}</h2><p className="text-sm text-gray-500">Tentang {active.student_name}</p></div>{active.messages.some((message) => message.sender_id !== userId && !message.read_at) && <button onClick={() => void markThreadRead()} className="text-xs font-medium text-primary">Tandai dibaca</button>}</header><div className="flex-1 space-y-2 overflow-y-auto py-4">{active.messages.map((message) => <article key={message.id} className={`max-w-[85%] rounded-xl p-3 text-sm ${message.sender_id === userId ? "ml-auto bg-primary text-white" : "bg-gray-100"}`}><p className="whitespace-pre-wrap">{message.body}</p><time className="mt-1 block text-[11px] opacity-70">{new Date(message.created_at).toLocaleString("id-ID")}</time></article>)}</div><form onSubmit={send} className="flex gap-2 border-t pt-3"><textarea aria-label="Balas pesan" rows={2} maxLength={2000} value={body} onChange={(event) => setBody(event.target.value)} className="min-w-0 flex-1 rounded-lg border p-3 text-sm" placeholder="Balas pesan orang tua"/><button disabled={busy || !body.trim()} className="self-end rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">Kirim</button></form></> : <p className="m-auto text-sm text-gray-500">Pilih percakapan untuk membaca dan membalas pesan.</p>}{notice && <p role="status" className="mt-2 text-sm text-amber-700">{notice}</p>}</section>
  </div>;
}
