"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type Child = { student_id: string; student_name: string; school_name: string; school_id: string };
type Report = { id: string; school_id: string; student_id: string; tanggal: string; judul?: string | null };
type Message = { id: string; student_id: string; sender_id: string; body: string; created_at: string; read_at: string | null };

export default function ParentInteractions({ linkedChildren, reports }: { linkedChildren: Child[]; reports: Report[] }) {
  const [childId, setChildId] = useState(linkedChildren[0]?.student_id ?? "");
  const [userId, setUserId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [readReports, setReadReports] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const db = createClient();

  async function refresh() {
    const { data: { user } } = await db.auth.getUser();
    if (!user) return;
    setUserId(user.id);
    const [messageResult, readResult] = await Promise.all([
      db.from("parent_messages").select("id,student_id,sender_id,body,created_at,read_at")
        .eq("student_id", childId).order("created_at", { ascending: true }).limit(100),
      db.from("parent_report_reads").select("report_id").in("report_id", reports.map((r) => r.id)),
    ]);
    if (messageResult.error || readResult.error) {
      setNotice("Interaksi belum tersedia. Pastikan migration portal orang tua terbaru sudah diterapkan.");
      return;
    }
    const currentMessages = (messageResult.data ?? []) as Message[];
    setMessages(currentMessages);
    setReadReports((readResult.data ?? []).map((row) => row.report_id));
  }

  // refresh starts with an asynchronous Supabase request before updating state.
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { if (childId) void refresh(); }, [childId]);

  async function acknowledge(report: Report) {
    setBusy(true); setNotice("");
    const { error } = await db.from("parent_report_reads").insert({
      school_id: report.school_id,
      student_id: report.student_id,
      report_id: report.id,
      parent_id: userId,
    });
    if (error && error.code !== "23505") setNotice("Belum bisa menyimpan konfirmasi baca. Coba muat ulang halaman.");
    else setReadReports((current) => [...new Set([...current, report.id])]);
    setBusy(false);
  }

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    if (!body.trim() || !userId) return;
    const child = linkedChildren.find((item) => item.student_id === childId);
    if (!child) return;
    setBusy(true); setNotice("");
    const { error } = await db.from("parent_messages").insert({
      school_id: child.school_id,
      student_id: childId,
      parent_id: userId,
      sender_id: userId,
      body: body.trim(),
    });
    if (error) setNotice("Pesan belum terkirim. Silakan coba lagi.");
    else { setBody(""); await refresh(); }
    setBusy(false);
  }

  async function markMessagesRead() {
    const unread = messages.filter((message) => message.sender_id !== userId && !message.read_at);
    if (!unread.length) return;
    const readAt = new Date().toISOString();
    const { error } = await db.from("parent_messages").update({ read_at: readAt }).in("id", unread.map((message) => message.id));
    if (error) setNotice("Status baca pesan belum tersimpan.");
    else setMessages((current) => current.map((message) => unread.some((item) => item.id === message.id) ? { ...message, read_at: readAt } : message));
  }

  const childReports = reports.filter((report) => report.student_id === childId);
  return <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
    <div><p className="text-xs font-semibold text-primary">Komunikasi keluarga</p><h2 className="mt-1 text-lg font-bold text-gray-950">Pesan sekolah &amp; konfirmasi laporan</h2><p className="mt-1 text-sm text-gray-600">Konfirmasi laporan yang sudah dibaca dan kirim pesan kepada tim sekolah.</p></div>
    {linkedChildren.length > 1 && <label className="block text-sm font-medium">Pilih anak<select value={childId} onChange={(event) => setChildId(event.target.value)} className="mt-1 block w-full rounded-lg border p-2">{linkedChildren.map((child) => <option key={child.student_id} value={child.student_id}>{child.student_name}</option>)}</select></label>}
    <div><h3 className="mb-2 font-semibold">Laporan terbaru</h3>{!childReports.length ? <p className="text-sm text-gray-500">Belum ada laporan.</p> : <ul className="space-y-2">{childReports.slice(0, 10).map((report) => <li key={report.id} className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 p-3 text-sm"><span>{report.judul || "Laporan harian"} · {report.tanggal}</span>{readReports.includes(report.id) ? <span className="shrink-0 text-emerald-700">Sudah dibaca</span> : <button disabled={busy} onClick={() => void acknowledge(report)} className="shrink-0 rounded-lg bg-primary px-3 py-2 font-medium text-white disabled:opacity-50">Sudah baca</button>}</li>)}</ul>}</div>
    <div><div className="mb-2 flex items-center justify-between gap-2"><h3 className="font-semibold">Pesan <span className="text-xs font-normal text-gray-500">{messages.filter((message) => message.sender_id !== userId && !message.read_at).length ? "· ada pesan baru" : ""}</span></h3>{messages.some((message) => message.sender_id !== userId && !message.read_at) && <button onClick={() => void markMessagesRead()} className="text-xs font-medium text-primary">Tandai dibaca</button>}</div><div className="max-h-72 space-y-2 overflow-y-auto rounded-lg bg-gray-50 p-3">{!messages.length ? <p className="text-sm text-gray-500">Belum ada pesan. Tulis pesan untuk memulai percakapan.</p> : messages.map((message) => <article key={message.id} className={`max-w-[90%] rounded-xl p-3 text-sm ${message.sender_id === userId ? "ml-auto bg-primary text-white" : "bg-white text-gray-800"}`}><p className="whitespace-pre-wrap">{message.body}</p><time className="mt-1 block text-[11px] opacity-70">{new Date(message.created_at).toLocaleString("id-ID")}</time></article>)}</div><form onSubmit={sendMessage} className="mt-2 flex gap-2"><textarea aria-label="Tulis pesan" value={body} onChange={(event) => setBody(event.target.value)} maxLength={2000} rows={2} className="min-w-0 flex-1 rounded-lg border p-3 text-sm" placeholder="Tulis pesan singkat ke sekolah" /><button disabled={busy || !body.trim()} className="self-end rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">Kirim</button></form></div>
    {notice && <p role="status" className="text-sm text-amber-700">{notice}</p>}
  </section>;
}
