"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Send, CheckCircle, Clock, XCircle } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { inputClass } from "@/components/ui/styles";

export interface StudentOption { id: string; nama: string; ortu_wa: string | null; }

export interface NotificationItem {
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

const EMPTY_FORM = { student_id: "", tipe: "info", judul: "", pesan: "", target_wa: "" };

export default function NotifikasiClient({
  initialNotifications,
  students,
}: {
  initialNotifications: NotificationItem[];
  students: StudentOption[];
}) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [filter, setFilter] = useState("all");

  async function sendNotification() {
    if (!form.judul || !form.pesan || sending) return;
    setSending(true);
    setSendError("");

    const wa = form.target_wa || students.find(s => s.id === form.student_id)?.ortu_wa || "";
    try {
      const res = await fetch("/api/notifikasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, target_wa: wa }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSendError(data.error || "Gagal mengirim notifikasi");
        return;
      }
      setShowModal(false);
      setForm(EMPTY_FORM);
      router.refresh();
    } catch {
      setSendError("Gagal menghubungi server");
    } finally {
      setSending(false);
    }
  }

  function handleStudentSelect(studentId: string) {
    const student = students.find(s => s.id === studentId);
    setForm({
      ...form,
      student_id: studentId,
      target_wa: student?.ortu_wa ?? "",
    });
  }

  const filtered = initialNotifications.filter(n => filter === "all" || n.status === filter);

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
          onClick={() => { setSendError(""); setShowModal(true); }}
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

      {filtered.length === 0 ? (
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
        <Modal title="Kirim Notifikasi" onClose={() => setShowModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Siswa (opsional)</label>
              <select
                value={form.student_id}
                onChange={e => handleStudentSelect(e.target.value)}
                className={inputClass}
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
                className={inputClass}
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
                className={inputClass}
                placeholder="Libur Hari Senin"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pesan</label>
              <textarea
                value={form.pesan}
                onChange={e => setForm({ ...form, pesan: e.target.value })}
                rows={3}
                className={`${inputClass} resize-none`}
                placeholder="Isi pesan yang akan dikirim..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nomor WhatsApp (opsional)</label>
              <input
                value={form.target_wa}
                onChange={e => setForm({ ...form, target_wa: e.target.value })}
                className={inputClass}
                placeholder="628xxxxxxxxxx"
              />
            </div>
            {sendError && <p className="text-sm text-red-600">{sendError}</p>}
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
        </Modal>
      )}
    </div>
  );
}

function StatusIcon({ status }: { status: string }) {
  if (status === "sent") return <CheckCircle size={16} className="text-green-500 flex-shrink-0" />;
  if (status === "failed") return <XCircle size={16} className="text-red-500 flex-shrink-0" />;
  return <Clock size={16} className="text-yellow-500 flex-shrink-0" />;
}
