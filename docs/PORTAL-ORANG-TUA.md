# Rencana Portal Orang Tua CDPS

## Tujuan

Memberi orang tua akses pribadi ke laporan dan portofolio anak yang terkait dengan akun mereka. Sekolah tetap mengelola data siswa dan menentukan akun orang tua yang boleh melihatnya.

## Tahap A — Akun, tautan anak, dan persetujuan

- Admin memilih siswa dan membuat undangan untuk alamat email orang tua.
- Tautan undangan memakai token acak satu kali, disimpan di database sebagai hash, dan kedaluwarsa setelah tujuh hari.
- Orang tua membuat akun dengan alamat email yang sama dengan alamat undangan.
- Sebelum tautan dibuat, orang tua menyetujui pemrosesan data anak untuk laporan sekolah. Waktu persetujuan disimpan.
- Undangan hanya dapat diterima oleh akun terverifikasi yang emailnya cocok. Penerimaan menghubungkan akun dengan siswa dan memberi role orang tua.
- Admin dapat melihat tautan aktif dan mencabut hubungan orang tua-anak.
- Satu akun dapat terhubung ke lebih dari satu anak.

## Tahap B — Baca laporan dan portofolio

- Beranda menampilkan anak yang ditautkan, sekolah, dan kelas.
- Halaman laporan menampilkan laporan berstatus terbit. Draf guru tidak terlihat.
- Halaman portofolio menampilkan judul, observasi, aspek perkembangan, tanggal, dan media yang diizinkan.
- Filter berdasarkan anak dan rentang tanggal.
- Data hanya dibaca. Pengubahan laporan dilakukan melalui proses sekolah.

## Batas akses dan perlindungan data

- RLS membatasi data siswa, laporan, dan portofolio ke relasi akun-anak yang aktif.
- Token undangan tidak menjadi kredensial setelah dipakai.
- Persetujuan dicatat per undangan yang diterima.
- Foto disimpan di folder cPanel privat pada Lumizo. Browser mengambilnya dari `lumizo.my.id` lewat URL bertanda tangan yang berlaku lima menit.
- Tampilkan hanya kolom yang diperlukan. Data kesehatan atau catatan internal guru memerlukan keputusan produk terpisah.
- Sediakan penonaktifan akun, pencabutan relasi, koreksi data, dan prosedur penghapusan/retensi.

## Tahap C — Interaksi

- Orang tua mengonfirmasi sudah membaca laporan terbit; konfirmasi dicatat per akun dan laporan.
- Pesan teks dua arah tersedia di portal orang tua dan inbox admin/guru, dengan batas 2.000 karakter.
- Pesan yang belum dibaca ditandai di dalam percakapan portal/inbox.
- Notifikasi WhatsApp belum diaktifkan; perlu provider, persetujuan kanal, dan kebijakan biaya/pengiriman.

## Tahap D — Uji coba daycare

- Jalankan checklist staging di bawah sebelum pilot; gunakan data dan alamat email uji, bukan data anak nyata.
- Uji undangan kadaluarsa, token yang dipakai ulang, email yang tidak cocok, dua anak dalam satu akun, pencabutan akses, dan akses lintas sekolah.
- Jalankan pilot dengan daycare setelah seluruh pemeriksaan staging lulus dan sekolah menyetujui cakupan pilot.
- Uji upload, pembatasan tipe/ukuran, akses foto lintas sekolah, dan kedaluwarsa URL bertanda tangan.

## Kriteria selesai untuk A dan B

- Orang tua hanya dapat masuk lewat undangan yang cocok dengan email terverifikasi.
- Akun hanya melihat anak yang relasinya aktif.
- Orang tua dapat membuka laporan terbit dan portofolio anaknya di tampilan mobile.
- Akses draf, siswa lain, sekolah lain, media privat tanpa izin, dan perubahan data ditolak.
- Admin dapat mencabut relasi dan akses berhenti pada permintaan berikutnya.

## Implementasi repository

Tahap A tersedia melalui halaman admin `/dashboard/orang-tua`. Admin memilih siswa dan email, lalu membagikan tautan pribadi yang berlaku tujuh hari. Orang tua mendaftar dengan email undangan, mengonfirmasi email, menyetujui penggunaan data, lalu menerima tautan ke anak. Admin dapat melihat undangan yang belum dipakai dan mencabut tautan aktif.

Tahap B tersedia di `/ortu`. Portal menampilkan laporan terbit dan portofolio untuk semua anak yang tertaut. Form isi portofolio tetap tersedia di dashboard dan di `https://lumizo.my.id/cdps-project/portfolio`; metadata portofolio disimpan di tabel `portfolios`, sedangkan file foto saja disimpan di cPanel pada `public_html/cdps-project/portfolio/tanggal_upload/id_anak/nama_file.jpg`. JPG, PNG, dan WebP dikompres di browser sebelum dikirim. File hasil kompres dibatasi 1,5 MB, sedangkan file sumber dibatasi 20 MB. Folder foto diblokir dari akses web langsung. Aplikasi memeriksa akses akun lalu membuat URL bertanda tangan ke `https://lumizo.my.id/cdps-project/media.php`; link kedaluwarsa setelah lima menit. URL eksternal lama tetap didukung dan privasinya mengikuti host sumber.

Tahap C tersedia melalui migration `00008_parent_interactions.sql`: tabel konfirmasi baca dan pesan memakai RLS yang membatasi orang tua ke anak tertaut serta staf ke sekolahnya. Portal `/ortu` menyediakan konfirmasi baca dan percakapan; dashboard menyediakan inbox di `/dashboard/pesan-orang-tua`.

Jalankan migration `00007_parent_portal.sql`, `00008_parent_interactions.sql`, `00009_private_portfolio_media.sql`, `00010_portfolio_upload_folders.sql`, dan `00011_teacher_invitations.sql` setelah migration sebelumnya. Admin sekolah mengundang guru dari Manajemen > Guru; guru membuat akun dengan email undangan dan menerima akses setelah konfirmasi. Untuk upload cPanel, unggah `cpanel/cdps-project-upload.php` sebagai `public_html/cdps-project/upload.php`, unggah `cpanel/cdps-project-media.php` sebagai `public_html/cdps-project/media.php`, letakkan `cpanel/portfolio/.htaccess` di `public_html/cdps-project/portfolio/.htaccess`, dan buat `cdps-upload-config.php` di home cPanel dari file contoh. Atur `CDPS_CPANEL_UPLOAD_URL` dan `CDPS_CPANEL_UPLOAD_TOKEN` di Environment Variables Vercel. Folder foto dan endpoint PHP perlu dipasang di akun cPanel. Implementasi Tahap D belum dianggap lulus: checklist di bawah perlu dijalankan di staging, dan pilot daycare belum dilakukan.

## Checklist staging Tahap D

Catat tanggal, commit/deployment, akun uji, hasil, dan bukti untuk setiap skenario. Semua hasil harus `Lulus` sebelum pilot.

| Skenario | Hasil yang diharapkan | Status |
| --- | --- | --- |
| Daftar dengan undangan valid dan email terverifikasi yang cocok | Akun tertaut ke anak yang diundang | Belum dijalankan |
| Token kedaluwarsa atau token yang sudah dipakai | Penerimaan ditolak | Belum dijalankan |
| Email akun tidak sama dengan email undangan | Penerimaan ditolak | Belum dijalankan |
| Satu akun orang tua ditautkan ke dua anak | Hanya dua anak itu tampil; filter dan pesan tidak tercampur | Belum dijalankan |
| Orang tua mengonfirmasi laporan terbit | Status dibaca tersimpan dan hanya terlihat pada akun tersebut | Belum dijalankan |
| Orang tua mengakses atau mengubah laporan draf | Ditolak oleh RLS | Belum dijalankan |
| Orang tua mengirim pesan lalu guru/admin membalas | Kedua pihak melihat urutan pesan dan status baca | Belum dijalankan |
| Akun lain mencoba membaca/mengirim pesan untuk anak tersebut | Ditolak oleh RLS | Belum dijalankan |
| Admin mencabut relasi orang tua-anak | Pembacaan, konfirmasi baru, dan pesan lanjutan tidak bisa dilakukan | Belum dijalankan |
| Akun sekolah lain mencoba membaca percakapan | Tidak ada baris yang dapat dibaca | Belum dijalankan |
| Upload foto valid dan tipe/ukuran tidak valid | File sumber JPG/PNG/WebP sampai 20 MB diterima; hasil kompres maksimal 1,5 MB; tipe lain atau file lebih besar ditolak | Belum dijalankan |
| Foto siswa tertaut dan siswa lain/sekolah lain | Hanya orang tua yang tertaut dapat membuat URL bertanda tangan ke Lumizo; URL berakhir dalam lima menit | Belum dijalankan |
| Kompresi foto di browser | Foto diperkecil sebelum upload dan tersimpan di folder tanggal upload lalu ID anak | Belum dijalankan |

Setelah staging lulus, jadwalkan pilot terbatas dengan satu daycare, akun uji yang disetujui, dan periode pengamatan yang dicatat. Jangan memasukkan data anak nyata sebelum persetujuan, retensi, dan prosedur penghapusan ditetapkan.

## Operasional

Pemrosesan data anak perlu persetujuan orang tua/wali dan bukti persetujuannya. Tinjau teks persetujuan, dasar pemrosesan, masa retensi, ekspor, dan penghapusan dengan penasihat privasi sebelum memakai data nyata.
