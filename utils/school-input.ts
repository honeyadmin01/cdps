export const siswaFields = ["class_id","nis","nama","tempat_lahir","tanggal_lahir","ortu_nama","ortu_wa","status"];
export const kelasFields = ["nama","usia","tahun","wali_id","status"];
export const laporanFields = ["student_id","tanggal","sesi","kehadiran","mood_datang","suhu_tubuh","kondisi_kesehatan","bak_kali","bab","tidur_siang","durasi_tidur","sarapan","snack_pagi","makan_siang","snack_sore","minum_gelas","ibadah_checklist","observasi_guru","catatan_ortu","status"];
export const portofolioFields = ["student_id","tanggal","sesi","judul","observasi","catatan_ortu","media_urls","aspek"];

export function writableFields(body: Record<string, unknown>, fields: string[]) {
  return Object.fromEntries(fields.filter(key => Object.hasOwn(body, key)).map(key => {
    const nullable = ["class_id", "wali_id", "tanggal_lahir"].includes(key);
    return [key, nullable && body[key] === "" ? null : body[key]];
  }));
}
