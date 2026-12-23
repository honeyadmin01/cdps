# Operasional CDPS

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

## Batasan tahap ini

Notifikasi WhatsApp, CCTV, dan geofence masih memerlukan integrasi operasional masing-masing. Paket Pro mengikuti harga dan manfaat yang ditampilkan di dashboard, dengan pembayaran serta verifikasi manual.
