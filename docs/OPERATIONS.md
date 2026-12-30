# Operasional CDPS

## Admin platform (`/admin`)

Akses admin platform (pengelolaan akun pengguna lintas sekolah) diberikan lewat tabel `platform_admins`, terpisah dari operator billing (`billing_operators`). Terapkan migration `00013_platform_admin.sql` dan `00014_admin_website_access.sql` terlebih dahulu.

Tambahkan admin platform pertama (bootstrap) melalui SQL Editor Supabase:

```sql
insert into public.platform_admins(user_id)
select id from auth.users where email = 'admin@lumizo.my.id'
on conflict (user_id) do nothing;
```

Periksa email/UUID tujuan sebelum menjalankan perintah. Setelah admin pertama tersedia, penambahan dan pencabutan admin platform maupun operator billing dilakukan lewat halaman `/admin/akses` (dengan proteksi admin platform terakhir). Pencabutan akses tidak menghapus akun.

Untuk akun khusus admin website yang tidak terikat sekolah, setelah akun dibuat di Authentication dan ditambahkan ke `platform_admins`, set role profilnya agar berbeda dari admin sekolah:

```sql
update public.profiles
set role = 'admin_website'
where id = (select id from auth.users where lower(email) = lower('admin-website@lumizo.my.id'));
```

Jangan mengubah role akun admin sekolah yang sudah ada; akses `/admin` tetap ditentukan oleh keanggotaan di `platform_admins`, bukan oleh `profiles.role`.

Fitur admin yang memanggil Supabase Auth Admin API (reset password/cabut sesi) membutuhkan variabel server-only `SUPABASE_SERVICE_ROLE_KEY` di environment Vercel. Jangan pernah memakai prefix `NEXT_PUBLIC_` atau meng-commit nilainya.

## Akses pengelola

Halaman internal tersedia di `/pengelola/langganan`. Tambahkan hanya akun staf CDPS tepercaya sebagai operator billing melalui SQL Editor Supabase:

```sql
insert into public.billing_operators(user_id)
select id from auth.users where email = 'operator@lumizo.my.id'
on conflict (user_id) do nothing;
```

Periksa UUID yang dituju sebelum menjalankan perintah. Operator dapat melihat ringkasan sekolah, pengajuan pembayaran, dan keputusan billing. Pencabutan akses:

```sql
delete from public.billing_operators
where user_id = (select id from auth.users where email = 'operator@lumizo.my.id');
```

## Backup dan pemulihan

- Supabase melakukan backup otomatis sesuai paket project. Periksa jadwal dan retensi aktual di Dashboard Supabase, bagian Database Backups.
- Sebelum migration produksi, periksa status backup terakhir dan pastikan backup berada di project yang benar.
- Untuk salinan di luar project, ekspor tabel penting memakai Supabase CLI atau pg_dump dengan kredensial database dari secret manager. Jangan commit dump, URL database, atau secret ke Git.
- Uji pemulihan ke project staging terpisah sebelum mengandalkan backup untuk produksi. Cocokkan jumlah sekolah, siswa, laporan, dan akses RLS setelah pemulihan.
- Catat waktu backup, project tujuan, migration terakhir, orang yang menjalankan, dan hasil verifikasi.

## Penanganan masalah

1. Catat waktu kejadian, URL halaman, sekolah terkait, dan ID pengajuan bila ada. Jangan minta password pengguna.
2. Periksa Vercel Runtime Logs untuk pesan server pada waktu kejadian, lalu cocokkan digest dari browser bila tersedia.
3. Untuk billing, cek halaman pengelola dan tabel `billing_audit`. Verifikasi referensi transfer dengan catatan pembayaran sebelum mengubah status.
4. Jika akses akun perlu dihentikan, set `profiles.is_active = false` untuk akun itu dan pastikan sekolah masih memiliki admin aktif lain.

## Email konfirmasi akun

Email konfirmasi signup orang tua dan guru dikirim oleh Supabase Auth. Provider email bawaan Supabase membatasi pengiriman ke 2 email per jam untuk seluruh project. Untuk signup produksi, atur custom SMTP di Supabase Dashboard pada Authentication → SMTP Settings; tingkatkan rate limit Auth hanya setelah SMTP siap dan terverifikasi. Lihat [batas rate Auth](https://supabase.com/docs/guides/auth/rate-limits) dan [konfigurasi SMTP](https://supabase.com/docs/guides/auth/auth-smtp).

## Batasan tahap ini

Notifikasi WhatsApp, CCTV, dan geofence masih memerlukan integrasi operasional masing-masing. Paket Pro mengikuti harga dan manfaat yang ditampilkan di dashboard, dengan pembayaran serta verifikasi manual.
