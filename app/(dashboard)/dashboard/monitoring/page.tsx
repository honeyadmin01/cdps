"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { Video, Plus, Trash2, Edit2, Wifi, WifiOff, MonitorPlay } from "lucide-react";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface Camera {
  id: string;
  nama: string;
  stream_url: string;
  location: string | null;
  is_active: boolean;
}

export default function MonitoringPage() {
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCamera, setEditingCamera] = useState<Camera | null>(null);
  const [form, setForm] = useState({ nama: "", stream_url: "", location: "" });
  const [saving, setSaving] = useState(false);
  const [activeCamera, setActiveCamera] = useState<Camera | null>(null);

  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });

  useEffect(() => { fetchCameras(); }, []);

  async function fetchCameras() {
    setLoading(true);
    const res = await fetch("/api/cctv");
    if (res.ok) setCameras(await res.json());
    setLoading(false);
  }

  async function saveCamera() {
    setSaving(true);
    const method = editingCamera ? "PUT" : "POST";
    const body = editingCamera ? { ...form, id: editingCamera.id } : form;

    const res = await fetch("/api/cctv", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (res.ok) {
      setShowModal(false);
      setEditingCamera(null);
      setForm({ nama: "", stream_url: "", location: "" });
      await fetchCameras();
    }
    setSaving(false);
  }

  async function deleteCamera(id: string) {
    if (!confirm("Hapus kamera ini?")) return;
    const res = await fetch(`/api/cctv?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setCameras(cameras.filter(c => c.id !== id));
      if (activeCamera?.id === id) setActiveCamera(null);
    }
  }

  function openEdit(cam: Camera) {
    setEditingCamera(cam);
    setForm({ nama: cam.nama, stream_url: cam.stream_url, location: cam.location ?? "" });
    setShowModal(true);
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Video size={24} />
            Monitoring CCTV
          </h1>
          <p className="text-gray-500 text-sm mt-1">Pantau kegiatan anak secara langsung</p>
        </div>
        <button
          onClick={() => { setEditingCamera(null); setForm({ nama: "", stream_url: "", location: "" }); setShowModal(true); }}
          className="flex items-center gap-2 bg-primary hover:bg-primary-light text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-all"
        >
          <Plus size={16} />
          Tambah Kamera
        </button>
      </div>

      {activeCamera && (
        <div className="bg-black rounded-2xl overflow-hidden mb-6 shadow-lg">
          <div className="aspect-video bg-gray-900 flex items-center justify-center">
            {activeCamera.stream_url.includes("youtube.com") || activeCamera.stream_url.includes("youtu.be") ? (
              <iframe
                src={activeCamera.stream_url.replace("watch?v=", "embed/")}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video
                src={activeCamera.stream_url}
                autoPlay
                muted
                className="w-full h-full object-contain"
              />
            )}
          </div>
          <div className="bg-gray-900 p-4 flex items-center justify-between">
            <div>
              <h3 className="text-white font-semibold">{activeCamera.nama}</h3>
              <p className="text-gray-400 text-sm">{activeCamera.location ?? "Lokasi tidak diketahui"}</p>
            </div>
            <button
              onClick={() => setActiveCamera(null)}
              className="text-gray-400 hover:text-white text-sm"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white rounded-xl border p-4 animate-pulse">
              <div className="aspect-video bg-gray-200 rounded-lg mb-3" />
              <div className="h-4 bg-gray-200 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : cameras.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
          <MonitorPlay size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-400 text-sm mb-2">Belum ada kamera CCTV</p>
          <p className="text-gray-300 text-xs">Tambahkan kamera untuk mulai memantau</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cameras.map(cam => (
            <div key={cam.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div
                className="aspect-video bg-gray-900 flex items-center justify-center cursor-pointer relative group"
                onClick={() => setActiveCamera(cam)}
              >
                <Video size={32} className="text-gray-600" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="text-white text-sm font-medium">Putar</span>
                </div>
                <div className="absolute top-2 right-2">
                  {cam.is_active ? (
                    <span className="flex items-center gap-1 text-xs bg-green-500/80 text-white px-2 py-0.5 rounded-full">
                      <Wifi size={10} /> Live
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs bg-red-500/80 text-white px-2 py-0.5 rounded-full">
                      <WifiOff size={10} /> Off
                    </span>
                  )}
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900 text-sm">{cam.nama}</h3>
                    <p className="text-xs text-gray-400">{cam.location ?? "-"}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(cam)} className="p-1.5 text-gray-400 hover:text-primary rounded-lg hover:bg-gray-50">
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => deleteCamera(cam.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50">
                      <Trash2 size={14} />
                    </button>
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
            <h2 className="text-lg font-bold text-gray-900 mb-4">{editingCamera ? "Edit Kamera" : "Tambah Kamera"}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Kamera</label>
                <input
                  value={form.nama}
                  onChange={e => setForm({ ...form, nama: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="CCTV Halaman Depan"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stream URL</label>
                <input
                  value={form.stream_url}
                  onChange={e => setForm({ ...form, stream_url: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="https://... atau YouTube URL"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lokasi</label>
                <input
                  value={form.location}
                  onChange={e => setForm({ ...form, location: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Halaman depan, Kelas A, dll"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50">
                Batal
              </button>
              <button
                onClick={saveCamera}
                disabled={!form.nama || !form.stream_url || saving}
                className="flex-1 px-4 py-2.5 bg-primary hover:bg-primary-light disabled:opacity-50 text-white rounded-xl text-sm font-bold transition-all"
              >
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
