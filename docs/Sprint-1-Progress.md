# CDPS Landing — Progress Summary

## ✅ Completed Features

### Authentication & Onboarding
- **Register** — Supabase Auth + auto-create profile di `profiles` table
- **Login** — Native form POST → 303 redirect ke dashboard, cookie `sb` (httpOnly, secure, 7 day)
- **Forgot Password** — Supabase `resetPasswordForEmail`
- **Auth Callback** — Exchange code for session
- **Onboarding** — Form create sekolah, redirect ke dashboard

### Dashboard
| Route | Fitur |
|---|---|
| `/dashboard` | Homepage — stat siswa & laporan dari Supabase |
| `/dashboard/settings` | Edit profil sekolah (nama, alamat, telepon, email) |
| `/dashboard/manajemen` | 3 tab: **Siswa** (CRUD + filter), **Kelas** (CRUD + wali kelas), **Guru** (daftar dari profil) |
| `/dashboard/daily-report` | 2 tab: **Daily Report** (buat + lihat, filter siswa), **Riwayat** (filter tanggal) |
| `/dashboard/portofolio` | 2 tab: **Portofolio** (grid foto + lightbox + buat baru), **Riwayat** (filter aspek + tanggal) |

### Public Pages
- Landing page (Hero, Features, ForWho, HowItWorks, Pricing, DemoPreview, FAQ, Footer)
- Blog (listing + 8 articles)
- Kontak (form → WhatsApp)
- Terms & Privacy
- Demo interaktif (read-only, fake data)

### API Routes
| Route | Method | Description |
|---|---|---|
| `/api/auth/login` | POST | Login → 303 + Set-Cookie `sb` |
| `/api/auth/register` | POST | Register + upsert profile |
| `/api/auth/check` | GET | Debug auth cookie + session |
| `/api/school/create` | POST | Create school + update profile |
| `/api/sekolah` | GET/PUT | Read/update school info |
| `/api/siswa` | GET/POST | List/create students |
| `/api/siswa/[id]` | PUT/DELETE | Update/delete student |
| `/api/kelas` | GET/POST/PUT | CRUD classes |
| `/api/guru` | GET | List teachers (profiles with role) |
| `/api/laporan` | GET/POST | List/create daily reports (with filter params) |
| `/api/laporan/[id]` | PUT | Update daily report |
| `/api/portofolio` | GET/POST | List/create portfolios (with filter params) |
| `/api/kontak` | POST | Contact form → WhatsApp URL |

## 🐛 Bugs Fixed

### 1. `TypeError: Cannot read properties of null`
- **Cause**: `@supabase/ssr` `createServerClient()` forced `flowType: "pkce"` and broke in Next.js 16.2
- **Fix**: Replaced with `@supabase/supabase-js` `createClient()` + manual cookie handling

### 2. Cookie not sent on redirect
- **Cause**: `cookies().set()` from `next/headers` didn't work with `NextResponse.redirect()`
- **Fix**: Use `response.cookies.set()` on the response object directly

### 3. Redirect loop `login → dashboard → login`
- **Cause**: Layout checked `profiles` table, user had no profile → redirect `/login`
- **Fix**: Changed to redirect `/onboarding` when profile/school_id missing

### 4. Profile not created on register
- **Cause**: Relied on Supabase trigger that might not be applied
- **Fix**: `upsert` profile directly in register API

### 5. School creation API always unauthorized
- **Cause**: Used `createAdminClient().getUser()` with no session context
- **Fix**: Read `sb` cookie + `setSession()` + `getUser()` like dashboard layout

### 6. Sidebar layout double offset
- **Cause**: Sidebar `lg:static` + main content `lg:ml-64` = 512px offset
- **Fix**: Sidebar `fixed` on all sizes, main `lg:ml-64` only

## 📦 Project Stats
- Total size: ~1.3 GB (`.next` 899 MB, `node_modules` 458 MB)
- `.next` can be safely deleted, regenerated on build

## 📋 Database (Supabase)
- 9 tables: `schools`, `subscriptions`, `profiles`, `classes`, `students`, `daily_reports`, `portfolios`, `growth_records`, `attendance`
- Triggers: auto-create subscription, auto-create profile
- RLS enabled on all tables, scoped per school
- Migration `00003` adds `parent_slug` column to students (not applied yet)

## 🔜 Sprint Backlog
- Parent portal (shareable link per siswa)
- Laporan Perkembangan (real page)
- Monitoring (Absensi + CCTV real)
- Notifikasi (real)
- Subscriptions & pricing integration
