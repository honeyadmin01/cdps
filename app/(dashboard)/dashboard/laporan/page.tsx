"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { BarChart3, FileText, Download, RefreshCw, Lock } from "lucide-react";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface Student { id: string; nama: string; nis: string | null; }
interface QuarterlyReport {
  id: string;
  student_id: string;
  tahun: number;
  triwulan: number;
  judul: string | null;
  ringkasan: string | null;
  aspek_data: any;
  status: string;
  created_at: string;
  students?: { nama: string; nis: string | null };
}

const TRIWULAN_LABELS = ["Q1 (Jan-Mar)", "Q2 (Apr-Jun)", "Q3 (Jul-Sep)", "Q4 (Okt-Des)"];

export default function LaporanTriwulanPage() {
  const [reports, setReports] = useState<QuarterlyReport[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedTahun, setSelectedTahun] = useState(new Date().getFullYear());
  const [selectedTriwulan, setSelectedTriwulan] = useState(Math.ceil((new Date().getMonth() + 1) / 3));
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const [studentsRes, reportsRes] = await Promise.all([
      fetch("/api/siswa"),
      fetch("/api/laporan-triwulan"),
    ]);

    if (studentsRes.ok) setStudents(await studentsRes.json());
    if (reportsRes.ok) setReports(await reportsRes.json());
    setLoading(false);
  }

  async function generateReport() {
    if (!selectedStudent) return;
    setGenerating(true);
    setError("");

    const res = await fetch("/api/laporan-triwulan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        student_id: selectedStudent,
        tahun: selectedTahun,
        triwulan: selectedTriwulan,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      setError(err.error);
    } else {
      await fetchData();
    }
    setGenerating(false);
  }

  const filteredReports = reports.filter(r =>
    (!selectedStudent || r.student_id === selectedStudent) &&
    r.tahun === selectedTahun
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
          <BarChart3 size={24} />
          Laporan Perkembangan Triwulan
        </h1>
        <p className="text-gray-500 text-sm mt-1">Auto-generate laporan dari data daily report</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Generate Laporan Baru</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <select
            value={selectedStudent}
            onChange={e => setSelectedStudent(e.target.value)}
            className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">Pilih Siswa</option>
            {students.map(s => (
              <option key={s.id} value={s.id}>{s.nama}</option>
            ))}
          </select>

          <select
            value={selectedTahun}
            onChange={e => setSelectedTahun(parseInt(e.target.value))}
            className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            {[...Array(5)].map((_, i) => {
              const y = new Date().getFullYear() - i;
              return <option key={y} value={y}>{y}</option>;
            })}
          </select>

          <select
            value={selectedTriwulan}
            onChange={e => setSelectedTriwulan(parseInt(e.target.value))}
            className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            {[1, 2, 3, 4].map(q => (
              <option key={q} value={q}>{TRIWULAN_LABELS[q - 1]}</option>
            ))}
          </select>

          <button
            onClick={generateReport}
            disabled={!selectedStudent || generating}
            className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-light disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-xl text-sm transition-all"
          >
            {generating ? <RefreshCw size={16} className="animate-spin" /> : <FileText size={16} />}
            {generating ? "Generating..." : "Generate"}
          </button>
        </div>
        {error && <p className="text-sm text-red-600 mt-3">{error}</p>}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map(i => (
            <div key={i} className="bg-white rounded-xl border p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
              <div className="h-3 bg-gray-100 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
          <BarChart3 size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-400 text-sm">Belum ada laporan triwulan untuk periode ini</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReports.map(report => (
            <div key={report.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-gray-900">{report.judul}</h3>
                  <p className="text-sm text-gray-500">
                    {report.students?.nama} - {TRIWULAN_LABELS[report.triwulan - 1]} {report.tahun}
                  </p>
                </div>
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                  report.status === "generated" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                }`}>
                  {report.status}
                </span>
              </div>

              {report.ringkasan && (
                <p className="text-sm text-gray-600 mb-4">{report.ringkasan}</p>
              )}

              {report.aspek_data && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <StatBox label="Total Hari" value={report.aspek_data.total_hari ?? 0} />
                  <StatBox label="Hadir" value={report.aspek_data.hari_hadir ?? 0} />
                  <StatBox label="Kehadiran" value={`${report.aspek_data.persentase_kehadiran ?? 0}%`} />
                  <StatBox label="Tidak Hadir" value={report.aspek_data.hari_tidak_hadir ?? 0} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3 text-center">
      <div className="text-lg font-bold text-gray-900">{value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  );
}
