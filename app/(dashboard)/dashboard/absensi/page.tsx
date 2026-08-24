"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";
import { Activity, MapPin, Clock, CheckCircle, LogIn, LogOut } from "lucide-react";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface Attendance {
  id: string;
  profile_id: string;
  tanggal: string;
  check_in: string | null;
  check_out: string | null;
  status: string;
  lat: number | null;
  lng: number | null;
  profiles?: { nama: string; role: string };
}

interface UserProfile { id: string; nama: string; role: string; }

export default function AbsensiPage() {
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [todayRecord, setTodayRecord] = useState<Attendance | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);

  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });

  useEffect(() => {
    getProfile();
    getLocation();
    fetchAttendance();
  }, [selectedDate]);

  async function getProfile() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("profiles").select("id, nama, role").eq("id", user.id).single();
    setProfile(data);
  }

  function getLocation() {
    if (!navigator.geolocation) {
      setLocationError("Geolocation tidak didukung browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationError("");
      },
      () => {
        setLocationError("Izin lokasi ditolak. Aktifkan GPS.");
      },
      { enableHighAccuracy: true }
    );
  }

  async function fetchAttendance() {
    setLoading(true);
    const res = await fetch(`/api/absensi?tanggal=${selectedDate}`);
    if (res.ok) {
      const data = await res.json();
      setAttendance(data);
      if (profile) {
        const myRecord = data.find((a: Attendance) => a.profile_id === profile.id);
        setTodayRecord(myRecord ?? null);
      }
    }
    setLoading(false);
  }

  const handleCheckIn = useCallback(async () => {
    if (!profile || checking) return;
    setChecking(true);

    const res = await fetch("/api/absensi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profile_id: profile.id,
        action: "check_in",
        lat: location?.lat,
        lng: location?.lng,
      }),
    });

    if (res.ok) {
      await fetchAttendance();
    } else {
      const err = await res.json();
      alert(err.error);
    }
    setChecking(false);
  }, [profile, location, checking]);

  const handleCheckOut = useCallback(async () => {
    if (!profile || checking) return;
    setChecking(true);

    const res = await fetch("/api/absensi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profile_id: profile.id,
        action: "check_out",
        lat: location?.lat,
        lng: location?.lng,
      }),
    });

    if (res.ok) {
      await fetchAttendance();
    } else {
      const err = await res.json();
      alert(err.error);
    }
    setChecking(false);
  }, [profile, location, checking]);

  function formatTime(iso: string | null) {
    if (!iso) return "-";
    return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Activity size={24} />
          Absensi Guru
        </h1>
        <p className="text-gray-500 text-sm mt-1">Check-in/out dengan verifikasi lokasi</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sticky top-20">
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-primary-light flex items-center justify-center text-white text-2xl font-bold mx-auto mb-3">
                {profile?.nama?.charAt(0) ?? "?"}
              </div>
              <h2 className="font-bold text-gray-900">{profile?.nama ?? "Loading..."}</h2>
              <p className="text-xs text-gray-400 capitalize">{profile?.role ?? ""}</p>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-3 text-sm">
                <MapPin size={16} className={location ? "text-green-500" : "text-yellow-500"} />
                <span className="text-gray-600">
                  {location ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}` : locationError || "Mendapatkan lokasi..."}
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Clock size={16} className="text-gray-400" />
                <span className="text-gray-600">{new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
              </div>
            </div>

            {todayRecord ? (
              <div className="space-y-3">
                <div className="bg-green-50 rounded-xl p-4 text-center">
                  <CheckCircle size={24} className="mx-auto text-green-500 mb-2" />
                  <p className="text-sm font-semibold text-green-700">Sudah Check-In</p>
                  <p className="text-xs text-green-600 mt-1">Jam {formatTime(todayRecord.check_in)}</p>
                </div>
                {todayRecord.check_out ? (
                  <div className="bg-blue-50 rounded-xl p-4 text-center">
                    <LogOut size={24} className="mx-auto text-blue-500 mb-2" />
                    <p className="text-sm font-semibold text-blue-700">Sudah Check-Out</p>
                    <p className="text-xs text-blue-600 mt-1">Jam {formatTime(todayRecord.check_out)}</p>
                  </div>
                ) : (
                  <button
                    onClick={handleCheckOut}
                    disabled={checking}
                    className="w-full flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-bold px-6 py-3 rounded-xl text-sm transition-all"
                  >
                    <LogOut size={18} />
                    {checking ? "Memproses..." : "Check Out"}
                  </button>
                )}
              </div>
            ) : (
              <button
                onClick={handleCheckIn}
                disabled={checking || !location}
                className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-light disabled:opacity-50 text-white font-bold px-6 py-3 rounded-xl text-sm transition-all"
              >
                <LogIn size={18} />
                {checking ? "Memproses..." : "Check In"}
              </button>
            )}

            {!location && (
              <button
                onClick={getLocation}
                className="w-full mt-3 text-sm text-primary hover:underline"
              >
                Coba lagi dapatkan lokasi
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Rekap Kehadiran</h2>
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-12 bg-gray-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : attendance.length === 0 ? (
              <div className="p-12 text-center">
                <Activity size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-400 text-sm">Belum ada absensi pada tanggal ini</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {attendance.map(a => (
                  <div key={a.id} className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                        {a.profiles?.nama?.charAt(0) ?? "?"}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">{a.profiles?.nama ?? "-"}</div>
                        <div className="text-xs text-gray-400 capitalize">{a.profiles?.role ?? ""}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <div className="text-center">
                        <div className="text-xs text-gray-400">Masuk</div>
                        <div className="font-medium text-gray-700">{formatTime(a.check_in)}</div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-gray-400">Keluar</div>
                        <div className="font-medium text-gray-700">{formatTime(a.check_out)}</div>
                      </div>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        a.status === "hadir" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                      }`}>
                        {a.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
