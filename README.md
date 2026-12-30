# CDPS (Child Development Portal System)

Platform web untuk sekolah anak usia dini (PAUD, TK, daycare) guna mencatat daily report, portofolio, laporan perkembangan triwulan, absensi guru, monitoring CCTV, notifikasi, dan portal orang tua. Repo ini juga memuat landing page, blog, serta dashboard demo statis.

Dikelola oleh **Lumizo** — produksi: `https://cdps.lumizo.my.id`.

## Teknologi

- **Next.js 16** (App Router, `proxy.ts` untuk refresh sesi Supabase)
- **React 19** + **TypeScript 5**
- **Tailwind CSS 4**
- **Supabase** (Auth, PostgreSQL, RLS, migration SQL)
- **cPanel PHP** untuk penyimpanan foto portofolio privat (opsional, lihat [`cpanel/README.md`](cpanel/README.md))
- **Upstash Redis REST** (opsional) untuk rate limiter bersama antar-instance serverless
- Deployment target: **Vercel**

## Fitur utama

- **Publik**: landing page, blog (`/blog`), kontak, syarat & ketentuan, kebijakan privasi, demo interaktif (`/demo/*`) dengan data dummy deterministik.
- **Auth & onboarding**: login/register, verifikasi email, onboarding pembuatan sekolah, undangan guru (`/guru/daftar`) dan orang tua (`/ortu/daftar`).
- **Dashboard sekolah**: ringkasan statistik, manajemen siswa/kelas/guru, daily report, portofolio dengan upload foto terkompresi, laporan triwulan, absensi, monitoring CCTV, notifikasi WhatsApp, pesan orang tua, pengaturan profil sekolah, dan paket langganan.
- **Portal orang tua** (`/ortu`): membaca laporan terbit dan portofolio anak, konfirmasi baca, serta pesan dua arah.
- **Pengelola langganan** (`/pengelola/langganan`): verifikasi pengajuan paket Pro.

## Prasyarat

- Node.js 20+ dan npm
- Project Supabase (URL + anon key)
- Opsional: akun cPanel dengan PHP `fileinfo` untuk upload foto portofolio
- Opsional: database Upstash Redis untuk rate limit terdistribusi

## Setup lokal

1. Install dependency:

   ```bash
   npm install
   ```

2. Salin env var yang dibutuhkan ke `.env.local` (lihat tabel di bawah). File `.env*` tidak di-commit.

3. Jalankan migration Supabase secara berurutan dari `supabase/migrations/00001_schema.sql` sampai `00014_admin_website_access.sql` (lewat Supabase CLI `supabase db push` atau SQL Editor).

4. (Opsional) Siapkan endpoint upload/media cPanel dan isi `CDPS_CPANEL_UPLOAD_*`. Panduan lengkap ada di [`cpanel/README.md`](cpanel/README.md).

5. Jalankan server development (port **3001**, diatur di `package.json`):

   ```bash
   npm run dev
   ```

   Buka `http://localhost:3001`.

## Variabel environment

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | URL project Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya | Anon/publishable key Supabase. |
| `SUPABASE_SERVICE_ROLE_KEY` | Untuk fitur admin | Service role key Supabase (server-only, tanpa prefix `NEXT_PUBLIC_`) untuk reset password/cabut sesi di halaman `/admin`. |
| `CDPS_CPANEL_UPLOAD_URL` | Opsional* | Endpoint upload PHP di cPanel, mis. `https://lumizo.my.id/cdps-project/upload.php`. |
| `CDPS_CPANEL_UPLOAD_TOKEN` | Opsional* | Secret bersama antara aplikasi dan `cdps-upload-config.php` (min. 32 karakter). |
| `NEXT_PUBLIC_GA_ID` | Opsional | ID Google Analytics; script gtag hanya dimuat setelah pengguna menyetujui cookie. |
| `UPSTASH_REDIS_REST_URL` | Opsional | URL REST Upstash untuk rate limiter bersama. |
| `UPSTASH_REDIS_REST_TOKEN` | Opsional | Token REST Upstash. |

\*Wajib untuk fitur upload/hapus foto portofolio; tanpa variabel ini endpoint upload mengembalikan `503`.

Variabel `NEXT_PUBLIC_*` dibaca saat build, jadi set sebelum `npm run build`/deploy. Untuk build lokal tanpa `.env`, berikan nilai dummy:

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL="https://example.supabase.co"
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY="dummy-anon-key"
npm run build
```

## Scripts

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Next.js dev server di port 3001. |
| `npm run build` | Build produksi. |
| `npm run start` | Jalankan hasil build di port 3001. |
| `npm run lint` | ESLint. |

## Peta route

**Publik & auth**

- `/` — landing page, `/blog`, `/blog/[slug]`, `/kontak`, `/syarat-ketentuan`, `/kebijakan-privasi`
- `/demo`, `/demo/*` — demo dashboard statis (data dummy)
- `/login`, `/register`, `/forgot-password`, `/auth/confirm`, `/auth/callback`, `/onboarding`

**Dashboard** (`app/(dashboard)/dashboard/*`, wajib login staf sekolah)

- `/dashboard`, `/dashboard/manajemen`, `/dashboard/daily-report`, `/dashboard/portofolio`, `/dashboard/laporan`
- `/dashboard/absensi`, `/dashboard/monitoring`, `/dashboard/notifikasi`, `/dashboard/pesan-orang-tua`, `/dashboard/orang-tua`
- `/dashboard/settings`, `/dashboard/settings/subscription`

**Portal & undangan**

- `/ortu`, `/ortu/daftar`, `/ortu/claim`
- `/guru/daftar`, `/guru/claim`
- `/pengelola/langganan` — khusus operator billing
- `/cdps-project/portfolio` — legacy redirect menuju portofolio

**API** (`app/api/*`)

- Auth: `auth/login`, `auth/register`, `auth/check` (debug), `guru/register`, `ortu/register`, `school/create`
- Data sekolah: `sekolah`, `siswa`, `siswa/[id]`, `kelas`, `guru`, `branding`, `parent-links`
- Laporan & portofolio: `laporan`, `laporan/[id]`, `laporan-triwulan`, `portofolio`, `portfolio-media`, `portfolio-media/upload`
- Lainnya: `absensi`, `cctv`, `notifikasi`, `kontak`

Endpoint daftar (`GET /api/siswa`, `/api/laporan`, `/api/portofolio`, `/api/notifikasi`, `/api/laporan-triwulan`) mendukung pagination `?page=1&per_page=50` (alias lama `limit`; `per_page` di-clamp maksimal 200). Response body tetap berupa array, dengan header `X-Total-Count`, `X-Page`, `X-Per-Page`, dan `X-Total-Pages`.

## Keamanan & batasan operasional

- **Header keamanan** diatur di `next.config.ts` (CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS) dan `poweredByHeader` dimatikan.
- **Rate limit**: login, register, kontak, pendaftaran guru/orang tua dibatasi 5 request/menit per IP; upload foto dibatasi 20 request/10 menit per pengguna. Respons `429` menyertakan header `Retry-After`. Tanpa Upstash, limiter memakai Map in-memory per instance (cukup untuk pengembangan; produksi multi-instance sebaiknya memakai Upstash).
- **Otorisasi** dilakukan di server (`getDashboardAuth` dan layout dashboard/API); `proxy.ts` hanya me-refresh cookie Supabase.
- **Foto portofolio** disimpan di luar `public_html` yang bisa diakses langsung dan disajikan lewat URL bertanda tangan HMAC yang berlaku 5 menit.
- **Rahasia** tidak boleh di-commit; gunakan Environment Variables Vercel untuk produksi.
- Integrasi operasional (provider WhatsApp, CCTV, geofence absensi) serta prosedur backup/darurat dijelaskan di [`docs/OPERATIONS.md`](docs/OPERATIONS.md).

## Struktur proyek

```text
app/
  (auth)/            login, register, forgot-password
  (dashboard)/       layout + halaman dashboard
  api/               route handler API
  blog/              daftar & detail artikel (lib/blog-posts.ts)
  demo/              demo dashboard statis + lib data dummy
  ortu/, guru/, pengelola/, onboarding/, ...
components/
  landing/           section landing page
  ui/                komponen UI bersama (Modal, Avatar, StatBox, dll.)
lib/                 data blog
utils/               auth helper, rate limiter, pagination, API error, cPanel media
supabase/migrations/ migration SQL (00001–00014)
cpanel/              endpoint PHP upload/media foto portofolio
docs/                dokumentasi operasional & arsip
proxy.ts             proxy Next 16 pengganti middleware
next.config.ts       security headers + konfigurasi image
```

## Dokumentasi lain

- [`docs/OPERATIONS.md`](docs/OPERATIONS.md) — akses pengelola, backup/pemulihan, penanganan masalah, email konfirmasi.
- [`docs/PORTAL-ORANG-TUA.md`](docs/PORTAL-ORANG-TUA.md) — rancangan & checklist staging portal orang tua.
- [`cpanel/README.md`](cpanel/README.md) — setup penyimpanan foto di cPanel.
- [`docs/arsip/`](docs/arsip/) — dokumen lama yang sudah tidak lagi mencerminkan kondisi kode.
