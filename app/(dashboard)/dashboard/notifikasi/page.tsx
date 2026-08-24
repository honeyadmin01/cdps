"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { Bell, Send, Search, Filter, CheckCircle, Clock, XCircle } from "lucide-react";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface Student { id: string; nama: string; ortu_wa: string | null; }
interface Notification {
  id: string;
  student_id: string | null;
  tipe: string;
  judul: string;
  pesan: string;
  target_wa: string | null;
  status: string;
  sent_at: string | null;
  channel: string;
  created_at: string;
  students?: { nama: string } | null;
}

const TIPE_OPTIONS = [
  { value: "info", label: "Informasi", color: "bg-blue-100 text-blue-700" },
  { value: "reminder", label: "Pengingat", color: "bg-yellow-100 text-yellow-700" },
  { value: "laporan", label: "Laporan", color: "bg-green-100 text-green-700" },
  { value: "urgent", label: "Penting", color: "bg-red-100 text-red-700" },
];

export default function NotifikasiPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ student_id: "", tipe: "info", judul: "", pesan: "", target_wa: "" });
  const [sending, setSending] = useState(false);
  const [filter, setFilter] = useState("all");

  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    setLoading(true);
    const [notifRes, siswaRes] = await Promise.all([
      fetch("/api/notifikasi"),
      fetch("/api/siswa"),
    ]);
    if (notifRes.ok) setNotifications(await notifRes.json());
    if (siswaRes.ok) setStudents(await siswaRes.json());
    setLoading(false);
  }

  async function sendNotification() {
    if (!form.judul || !form.pesan) return;
    setSending(true);

    const wa = form.target_wa || students.find(s => s.id === form.student_id)?.ortu_wa || "";

    const res = await fetch("/api/notifikasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, target_wa: wa }),
    });

    if (res.ok) {
      setShowModal(false);
      setForm({ student_id: "", tipe: "info", judul: "", pesan: "", target_wa: "" });
      await fetchData();
    }
    setSending(false);
  }

  function handleStudentSelect(studentId: string) {
    const student = students.find(s => s.id === studentId);
    setForm({
      ...form,
      student_id: studentId,
      target_wa: student?.ortu_wa ?? "",
    });
  }

  const filtered = notifications.filter(n => filter === "all" || n.status === filter);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Bell size={24} />
            Notifikasi WhatsApp
          </h1>
          <p className="text-gray-500 text-sm mt-1">Kirim info penting ke orang tua via WhatsApp</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary-light text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-all"
        >
          <Send size={16} />
          Kirim Notifikasi
        </button>
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {["all", "pending", "sent", "failed"].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
              filter === f ? "bg-primary text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {f === "all" ? "Semua" : f === "pending" ? "Pending" : f === "sent" ? "Terkirim" : "Gagal"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white rounded-xl border p-4 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
          <Bell size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-400 text-sm">Belum ada notifikasi</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(n => (
            <div key={n.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <StatusIcon status={n.status} />
                    <h3 className="font-semibold text-gray-900 text-sm">{n.judul}</h3>
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${TIPE_OPTIONS.find(t => t.value === n.tipe)?.color ?? "bg-gray-100 text-gray-600"}`}>
                      {TIPE_OPTIONS.find(t => t.value === n.tipe)?.label ?? n.tipe}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-1">{n.pesan}</p>
                  <div className="flex items-center gap-3 text-xs text-gray-400">
                    {n.students?.nama && <span>Untuk: {n.students.nama}</span>}
                    {n.target_wa && <span>WA: {n.target_wa}</span>}
                    <span>{new Date(n.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 mb-4">Kirim Notifikasi</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Siswa (opsional)</label>
                <select
                  value={form.student_id}
                  onChange={e => handleStudentSelect(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Semua Orang Tua</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.nama}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipe</label>
                <select
                  value={form.tipe}
                  onChange={e => setForm({ ...form, tipe: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {TIPE_OPTIONS.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Judul</label>
                <input
                  value={form.judul}
                  onChange={e => setForm({ ...form, judul: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Libur Hari Senin"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Pesan</label>
                <textarea
                  value={form.pesan}
                  onChange={e => setForm({ ...form, pesan: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                  placeholder="Isi pesan yang akan dikirim..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nomor WhatsApp (opsional)</label>
                <input
                  value={form.target_wa}
                  onChange={e => setForm({ ...form, target_wa: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="628xxxxxxxxxx"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50">
                Batal
              </button>
              <button
                onClick={sendNotification}
                disabled={!form.judul || !form.pesan || sending}
                className="flex-1 px-4 py-2.5 bg-primary hover:bg-primary-light disabled:opacity-50 text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2"
              >
                {sending ? "Mengirim..." : <><Send size={14} /> Kirim</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusIcon({ status }: { status: string }) {
  if (status === "sent") return <CheckCircle size={16} className="text-green-500 flex-shrink-0" />;
  if (status === "failed") return <XCircle size={16} className="text-red-500 flex-shrink-0" />;
  return <Clock size={16} className="text-yellow-500 flex-shrink-0" />;
}
