# Rencana: Halaman Admin Website untuk Mengatur Pengguna

- **Status:** Tahap 1–4 (database, API, dan UI `/admin`) sudah diimplementasikan; uji manual end-to-end menunggu env lokal Supabase.
- **Tanggal:** 30 Desember 2026
- **Lingkup:** halaman khusus admin platform CDPS (internal Lumizo) untuk melihat dan mengelola akun pengguna lintas sekolah.

## 1. Tujuan

Menyediakan satu halaman internal bagi admin platform untuk:

- Melihat daftar pengguna CDPS dari semua sekolah.
- Mencari dan memfilter pengguna berdasarkan sekolah, peran, dan status.
- Melihat detail akun dan keterkaitannya dengan sekolah/anak.
- Melakukan tindakan administratif yang aman: menonaktifkan/mengaktifkan akun, memperbarui data dasar, mengirim reset password, dan (opsional) mengubah peran/sekolah.
- Mencatat setiap tindakan admin dalam audit log.

## 2. Posisi terhadap fitur yang sudah ada

| Area | Pengguna | Fungsi saat ini |
| --- | --- | --- |
| Dashboard sekolah `/dashboard/manajemen` | Admin sekolah | Mengelola siswa, kelas, guru, dan undangan guru di sekolahnya sendiri. |
| Portal orang tua `/ortu` | Orang tua | Melihat laporan yang dibagikan, portofolio, dan pesan sekolah. |
| Operasional billing `/pengelola/langganan` | Operator billing (`billing_operators`) | Verifikasi pengajuan paket Pro dan ringkasan sekolah. |
| **Halaman admin pengguna (baru)** | **Admin platform CDPS** | **Mengelola akun pengguna lintas sekolah.** |

Halaman baru ini **bukan** pengganti manajemen sekolah di dashboard. Fokusnya pengelolaan akun (`profiles` + `auth.users`), bukan konten siswa/laporan.

## 3. Ruang lingkup versi 1

### 3.1 Daftar pengguna

- Kolom: nama, email, sekolah, peran (`admin`, `guru`, `orang_tua`), status aktif/nonaktif, status langganan sekolah, tanggal dibuat.
- Pencarian berdasarkan nama atau email.
- Filter: sekolah, peran, status aktif/nonaktif, status langganan sekolah (termasuk `pending`/menunggu pembayaran bila langganan lewat jatuh tempo).
- Pagination server-side (memanfaatkan pola `utils/pagination.ts`).
- Tampilan tabel di desktop dan kartu di ponsel.
- Kondisi kosong, loading, dan error yang jelas.

### 3.2 Detail pengguna

- Identitas: nama, email, telepon, peran, status, tanggal daftar/update.
- Sekolah yang tertaut.
- Untuk orang tua: jumlah/tautan anak yang terhubung (jika tersedia).
- Riwayat tindakan admin terakhir untuk pengguna tersebut.

### 3.3 Aksi admin

| Aksi | Keterangan | Prioritas |
| --- | --- | --- |
| Nonaktifkan / aktifkan akun | Mengubah `profiles.is_active`; opsi mencabut sesi aktif. | Wajib |
| Ubah nama dan telepon | Validasi field; email tidak diubah di v1. | Wajib |
| Kirim reset password | Mengirim email reset melalui Supabase Auth; admin tidak melihat password. | Wajib |
| Lihat audit log | Daftar tindakan admin dengan waktu, pelaku, target, dan ringkasan perubahan. | Wajib |
| Ubah peran / pindahkan sekolah | Berisiko terhadap RLS, tautan orang tua, dan kepemilikan data. | Tidak dilakukan di v1 |
| Hapus akun permanen | **Tidak dilakukan.** Akun dan data tidak dihapus; cukup dinonaktifkan atau diberi status terkait tagihan. | Ditolak |

### 3.4 Kelola akses admin platform (dan operator billing)

Halaman kecil di `/admin/akses` untuk mengelola daftar akses internal lewat UI, tanpa SQL manual:

- **Tab Admin Platform:** daftar akun di `platform_admins` (nama, email, sejak kapan), tambah admin dengan mencari akun pengguna yang sudah terdaftar (berdasarkan nama/email), dan cabut akses admin. Mencabut akses **tidak menghapus akun**.
- **Tab Operator Billing (opsional):** daftar akun di `billing_operators` beserta tambah/cabut akses verifikasi pembayaran. Akses tetap terpisah dari admin platform walaupun UI-nya satu halaman.
- **Bootstrap:** admin platform pertama tetap ditambahkan lewat SQL sekali (karena belum ada admin yang bisa membuka `/admin`). Setelah itu penambahan/pencabutan bisa lewat UI.
- **Proteksi admin terakhir (wajib, di level database):**
  - Admin tidak bisa mencabut aksesnya sendiri.
  - Sistem menolak pencabutan jika tersisa satu admin platform.
  - Pengecekan jumlah admin dan pencabutan dilakukan dalam satu transaksi/RPC dengan lock agar aman dari dua permintaan bersamaan (bukan hanya validasi UI/API).
  - Setiap tambah/cabut tercatat di audit log.
- **UI:** tombol nonaktif untuk akun sendiri dan saat tersisa satu admin, dialog konfirmasi sebelum mencabut, label "Anda" pada baris akun yang sedang login, pencarian akun saat menambah admin.

### 3.5 Status billing lewat jatuh tempo

Keputusan produk: tidak menghapus akun. Sebagai gantinya, saat langganan sekolah lewat jatuh tempo, tampilkan status khusus (misalnya `pending` / "Menunggu pembayaran") di panel admin. Karena billing melekat pada sekolah (`subscriptions`), status ini sebaiknya berada di level sekolah/langganan dan terlihat pada daftar pengguna sekolah tersebut. Perlu dipastikan apakah status `pending` ini menambah nilai enum `subscription_status` (saat ini: `trial`, `active`, `expired`, `cancelled`) atau hanya label tampilan di atas `expired`.

### 3.6 Di luar lingkup v1

- Mengelola siswa, laporan harian, portofolio, atau data akademik sekolah.
- Menggantikan alur billing di `/pengelola/langganan`.
- Impersonate/login sebagai pengguna lain.
- Bulk email atau broadcast.
- Manajemen paket/langganan manual (tetap lewat alur billing yang ada).
- Halaman kelola guru/orang tua untuk admin sekolah (sudah tersedia lewat dashboard/manajemen sekolah).
- Hapus akun permanen.

## 4. Model akses dan keamanan

### 4.1 Penanda admin platform

Buat tabel terpisah `platform_admins` (pola sama seperti `billing_operators`), bukan menambah role baru di enum `user_role`. Alasannya:

- `user_role` dipakai untuk logika sekolah (admin sekolah, guru, orang tua) dan RLS yang sudah ada.
- Admin platform adalah petugas internal CDPS/Lumizo, bisa saja tidak terikat sekolah.
- Pemisahan menjaga perubahan akses internal tidak mengganggu policy sekolah.
- Akun khusus admin website tanpa sekolah memakai role profil `admin_website` (migration `00014`) agar berbeda dari admin sekolah; akses `/admin` tetap ditentukan oleh `platform_admins`.

Catatan: `billing_operators` yang sudah ada adalah **operator internal CDPS** yang memverifikasi pengajuan pembayaran Pro di `/pengelola/langganan`, bukan pengelola sekolah. Pengelola sekolah hanya mengajukan paket dari dashboard sekolah. Sesuai keputusan, akses operator billing dan admin platform (`/admin`) **dipisah** dan diberikan lewat tabel masing-masing.

Usulan tabel:

- `platform_admins(user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz default now())`.
- Admin platform pertama (bootstrap) ditambahkan manual melalui SQL Editor Supabase (dokumentasikan di `docs/OPERATIONS.md`). Setelah itu pengelolaan admin platform dan operator billing dilakukan lewat halaman `/admin/akses`.
- Operator billing tetap tabel terpisah (`billing_operators`); halaman `/admin/akses` hanya menyediakan UI untuk mengelola keduanya tanpa menyatukan hak aksesnya.

### 4.2 Proteksi halaman dan API

- Halaman `/admin/*` adalah server component; cek sesi dengan `auth.getUser()` lalu cek keanggotaan `platform_admins`.
- Pengguna yang tidak berhak mendapat `notFound()` (404), bukan halaman error yang membocorkan keberadaan panel.
- Semua route API `/api/admin/*` memeriksa ulang sesi dan keanggotaan admin di server. Jangan mengandalkan middleware atau pengecekan di client saja.
- Panel tidak ditautkan dari halaman publik dan memakai metadata `robots: noindex`.
- Setiap mutasi:
  - Allowlist field dan aksi yang diizinkan.
  - Validasi input di server.
  - Rate limit memakai `utils/rate-limit.ts`.
  - Wajib menulis audit log.
- Larangan penting:
  - Admin tidak bisa menonaktifkan/menurunkan akunnya sendiri.
  - Admin tidak bisa mencabut akses admin platform miliknya sendiri.
  - Sistem menolak aksi yang menghilangkan admin platform terakhir, baik lewat UI, API, maupun langsung ke database (dijaga di RPC/trigger dengan lock transaksi).
  - Jangan pernah mengembalikan service role key atau data auth sensitif ke client.

### 4.3 Akses ke Supabase Auth Admin

Daftar pengguna di `profiles` sudah cukup untuk tampilan dasar, tetapi operasi seperti reset password dan pencabutan sesi membutuhkan Supabase Auth Admin API.

- Tambahkan env server-only `SUPABASE_SERVICE_ROLE_KEY` (bukan `NEXT_PUBLIC_*`), hanya dibaca di server.
- Buat helper khusus server `utils/supabase/admin.ts` yang membuat client service role; jangan diimpor dari komponen client.
- Semua panggilan service role harus didahului pemeriksaan admin platform.
- Service role melewati RLS, jadi batasi query ke kolom/tabel yang memang dibutuhkan.

### 4.4 Efek nonaktifkan akun

- `profiles.is_active = false` sudah dipakai di `getDashboardAuth`, halaman orang tua, dan beberapa RLS (cek `get_user_school_id`).
- Perlu audit singkat semua jalur API/RLS untuk memastikan akun nonaktif tidak bisa membaca data lewat jalur lain.
- Pertimbangkan mencabut sesi aktif pengguna (misalnya via Auth Admin API/ban) agar penonaktifan langsung berlaku, bukan hanya saat request berikutnya.
- Aktivasi kembali mengembalikan akses tanpa perlu menghapus data.

## 5. Perubahan database (usulan migration `00013_platform_admin.sql`)

1. Tabel `platform_admins`:
   - Primary key `user_id` references `auth.users(id) on delete cascade`, plus `created_at` dan `created_by` (opsional untuk jejak).
   - RLS aktif; policy select hanya `user_id = auth.uid()`.
   - `revoke all` dari `public, anon, authenticated`; `grant select` ke `authenticated`. Tidak ada akses tulis langsung dari client.
   - RPC `add_platform_admin(target_user_id)` dan `remove_platform_admin(target_user_id)` (security definer) untuk menambah/mencabut dengan pengecekan `is_platform_admin()`, lock transaksi, larangan mencabut diri sendiri, dan larangan mencabut admin terakhir. RPC juga dipakai untuk operator billing (`add_billing_operator`, `remove_billing_operator`) dengan aturan serupa (tanpa syarat "admin terakhir" untuk billing).
2. Tabel `admin_audit_log`:
   - `id`, `actor_id`, `action`, `target_user_id`, `target_school_id`, `details jsonb`, `created_at`.
   - Index pada `target_user_id`, `created_at desc`, dan `actor_id`.
   - RLS aktif; hanya bisa dibaca admin platform (atau lewat API server).
   - Hanya ditulis lewat server/service role; tidak ada akses tulis dari client.
3. Helper SQL opsional `public.is_platform_admin()` (security definer, stable) untuk policy baca audit log.
4. Index tambahan bila diperlukan untuk pencarian nama/email, misalnya index ekspresi `lower(email)` dan `lower(nama)` pada `profiles` (evaluasi setelah ukuran data nyata).
5. Tidak mengubah policy sekolah yang sudah ada.

## 6. Rencana backend/API

Helper baru:

- `utils/admin-auth.ts`: `requirePlatformAdmin()` mengembalikan sesi user atau response 401/404; dipakai semua route admin.
- `utils/supabase/admin.ts`: client service role server-only.
- `utils/admin-users.ts`: validasi input, daftar aksi yang diizinkan, pencatatan audit.

Endpoint usulan:

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/admin/users` | Daftar pengguna + filter `q`, `school`, `role`, `status`, `page`, `per_page`. |
| `GET /api/admin/users/[id]` | Detail pengguna, sekolah, tautan terkait, audit terakhir. |
| `PATCH /api/admin/users/[id]` | Aksi allowlist: `activate`, `deactivate`, `update_profile`, `send_password_reset`. |
| `GET /api/admin/schools` | Pilihan sekolah untuk filter. |
| `GET /api/admin/audit` | Daftar audit log dengan pagination. |
| `GET /api/admin/platform-admins` | Daftar admin platform (join profil). |
| `POST /api/admin/platform-admins` | Tambah admin platform berdasarkan `user_id` (memanggil RPC). |
| `DELETE /api/admin/platform-admins/[userId]` | Cabut akses admin platform (memanggil RPC). |
| `GET/POST/DELETE /api/admin/billing-operators` | Daftar, tambah, cabut operator billing (opsional, memanggil RPC). |

Catatan implementasi:

- Query daftar memakai `profiles` join `schools`; data email auth diambil dari `profiles.email` (fallback ke `auth.users` bila perlu).
- Untuk aksi auth (reset password/cabut sesi), panggil Supabase Auth Admin API dari server setelah verifikasi admin.
- Respons error memakai pola `utils/api-error.ts` yang sudah ada.
- Audit mencatat: aktor, aksi, target, sekolah target, perubahan field non-sensitif (tanpa password/token), waktu.

## 7. Rencana UI

Rute dan komponen:

- `app/admin/layout.tsx`: gate admin platform, navigasi sederhana (Pengguna, Akses Admin, Audit Log, tautan ke `/pengelola/langganan` jika operator billing), metadata noindex.
- `app/admin/page.tsx`: redirect ke `/admin/pengguna`.
- `app/admin/pengguna/page.tsx`: server component daftar pengguna + client island untuk filter/aksi.
- `app/admin/pengguna/[id]/page.tsx`: detail pengguna + panel aksi.
- `app/admin/akses/page.tsx`: halaman kecil pengelolaan admin platform dan (opsional) operator billing.
- `app/admin/audit/page.tsx`: riwayat tindakan admin.
- `components/admin/`:
  - `UserFilters.tsx`
  - `UserTable.tsx` (atau kartu di mobile)
  - `UserActionDialog.tsx`
  - `UserEditForm.tsx`
  - `AccessManager.tsx` (tab Admin Platform / Operator Billing, pencarian akun, tombol tambah/cabut)

Prinsip UI:

- Konsisten dengan gaya dashboard yang ada (putih, border abu-abu, aksen `primary`, komponen `components/ui/`, `inputClass`).
- Konfirmasi sebelum aksi berisiko (nonaktifkan akun, reset password).
- Pesan sukses/gagal jelas; tombol disabled saat proses.
- Aksesibel: label form, fokus terlihat, tombol dengan `aria-label` bila perlu.
- Responsif: tabel dapat di-scroll horizontal di layar sedang, kartu di ponsel.

## 8. Alur operasional admin

1. Admin platform pertama ditambahkan lewat SQL ke `platform_admins` (dokumentasi di `docs/OPERATIONS.md`).
2. Admin login seperti biasa, lalu membuka `/admin/pengguna`.
3. Admin lain ditambahkan/dicabut lewat `/admin/akses` (tab Admin Platform), dan operator billing (opsional) lewat tab Operator Billing.
3. Cari/filter pengguna, buka detail.
4. Untuk menonaktifkan:
   - Klik Nonaktifkan → konfirmasi.
   - Server set `is_active = false`, opsional cabut sesi, tulis audit.
   - Pengguna tidak bisa mengakses dashboard/portal; data tetap tersimpan.
5. Untuk reset password:
   - Klik Kirim Reset Password → server memanggil Auth Admin API → email terkirim → audit dicatat.
6. Aktivasi kembali: set `is_active = true` + audit.

## 9. Rencana pengujian dan verifikasi

- **Otorisasi:**
  - Tanpa sesi → diarahkan ke login atau 401.
  - Pengguna biasa (admin sekolah, guru, orang tua) membuka `/admin` → 404.
  - Pengguna biasa memanggil `/api/admin/*` langsung → 401/403.
  - Client tidak bisa membaca `platform_admins` atau `admin_audit_log` pengguna lain.
- **Fungsional:**
  - Pencarian, filter, pagination, dan detail pengguna sesuai data.
  - Nonaktifkan akun memblokir akses dashboard/portal/API terkait; aktivasi memulihkan akses.
  - Edit nama/telepon tersimpan dan tervalidasi.
  - Reset password mengirim email tanpa membocorkan password.
  - Setiap aksi tercatat di audit log.
- **Keamanan:**
  - Tidak ada service role key di bundle client atau variabel `NEXT_PUBLIC_*`.
  - Rate limit bekerja pada mutasi.
  - Admin tidak bisa menonaktifkan dirinya sendiri / mencabut akses admin platform miliknya sendiri / menghapus admin terakhir.
  - RPC penolakan admin terakhir tetap menolak walau dipanggil langsung (uji dari SQL/API), termasuk saat dua permintaan pencabutan dikirim bersamaan.
  - Tab Operator Billing bisa menambah/mencabut operator tanpa mengubah daftar admin platform, dan sebaliknya.
- **Teknis:**
  - `npx tsc --noEmit`, `npm run build` dengan env dummy, ESLint file baru.
  - Uji manual desktop dan ponsel.
- **Dokumentasi:**
  - Update `docs/OPERATIONS.md` (cara menambah/mencabut admin platform, env baru).
  - Update `README.md` daftar env bila `SUPABASE_SERVICE_ROLE_KEY` ditambahkan.

## 10. Tahapan implementasi

1. **Keputusan produk** (lihat bagian 11).
2. **Database:** migration `platform_admins`, `admin_audit_log`, helper, policy, dan RPC kelola akses (termasuk proteksi admin terakhir); terapkan ke Supabase; seed satu akun admin uji.
3. **Backend:** helper admin auth + service role client; endpoint daftar/detail/aksi/audit + kelola admin platform/operator billing; rate limit & audit.
4. **UI:** layout gate `/admin`, halaman daftar, detail, audit, halaman `/admin/akses`, dialog aksi.
5. **Hardening:** audit jalur nonaktifkan (RLS/API), larangan self-disable/admin terakhir, uji otorisasi.
6. **Verifikasi:** tsc, build, lint, uji manual, update dokumentasi operasional.

## 11. Keputusan yang sudah dikonfirmasi

1. **Tidak ada hapus akun.** Akun hanya dinonaktifkan/diaktifkan. Untuk billing yang lewat jatuh tempo, gunakan status `pending`/menunggu pembayaran (lihat bagian 3.4).
2. **Lokasi rute:** `/admin`.
3. **Service role key:** disetujui untuk ditambahkan sebagai env server-only (`SUPABASE_SERVICE_ROLE_KEY`).
4. **Kebutuhan admin sekolah:** sudah ada di dashboard sekolah, tidak termasuk rencana ini.
5. **Akses admin platform dipisah dari operator billing:** `billing_operators` (operator internal CDPS) dan `platform_admins` (admin `/admin`) diberikan terpisah.
6. **Ubah peran/sekolah:** tidak dilakukan di v1.
7. **Kelola admin platform lewat UI:** ditambahkan di `/admin/akses` beserta proteksi admin terakhir; operator billing disediakan sebagai tab opsional di halaman yang sama.

## 12. Pertanyaan lanjutan

1. **Status `pending` billing (bagian 3.4):** apakah status `pending` ditambahkan sebagai status resmi langganan sekolah (enum `subscription_status`) atau cukup label tampilan saat langganan `expired`? Apakah akun sekolah dengan status `pending` tetap bisa login dengan akses terbatas, atau langsung tidak bisa mengakses fitur berbayar?
