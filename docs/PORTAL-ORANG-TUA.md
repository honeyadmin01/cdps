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
- Foto memerlukan bucket privat dan URL bertanda tangan dengan masa berlaku pendek sebelum ditayangkan ke portal.
- Tampilkan hanya kolom yang diperlukan. Data kesehatan atau catatan internal guru memerlukan keputusan produk terpisah.
- Sediakan penonaktifan akun, pencabutan relasi, koreksi data, dan prosedur penghapusan/retensi.

## Tahap C — Interaksi

- Orang tua mengonfirmasi sudah membaca laporan.
- Pesan dua arah terkait anak dan laporan.
- Notifikasi dalam aplikasi, lalu WhatsApp setelah integrasi dan persetujuan kanal tersedia.

## Tahap D — Uji coba daycare

- Uji undangan kadaluarsa, token yang dipakai ulang, email yang tidak cocok, dua anak dalam satu akun, pencabutan akses, dan akses lintas sekolah.
- Jalankan pilot dengan data uji terlebih dahulu.
- Uji foto dari penyimpanan privat dan pastikan URL lama tidak lagi membuka media setelah kedaluwarsa.

## Kriteria selesai untuk A dan B

- Orang tua hanya dapat masuk lewat undangan yang cocok dengan email terverifikasi.
- Akun hanya melihat anak yang relasinya aktif.
- Orang tua dapat membuka laporan terbit dan portofolio anaknya di tampilan mobile.
- Akses draf, siswa lain, sekolah lain, media privat tanpa izin, dan perubahan data ditolak.
- Admin dapat mencabut relasi dan akses berhenti pada permintaan berikutnya.

## Implementasi repository

Tahap A tersedia melalui halaman admin `/dashboard/orang-tua`. Admin memilih siswa dan email, lalu membagikan tautan pribadi yang berlaku tujuh hari. Orang tua mendaftar dengan email undangan, mengonfirmasi email, menyetujui penggunaan data, lalu menerima tautan ke anak. Admin dapat melihat undangan yang belum dipakai dan mencabut tautan aktif.

Tahap B tersedia di `/ortu`. Portal menampilkan laporan terbit dan portofolio teks untuk semua anak yang tertaut. Media portofolio belum ditampilkan sampai penyimpanan privat dan URL bertanda tangan diterapkan.

Migration `00007_parent_portal.sql` harus dijalankan setelah migration sebelumnya. Signup, pengiriman email, dan akses perlu diuji di staging sebelum deployment produksi.

## Operasional

Pemrosesan data anak perlu persetujuan orang tua/wali dan bukti persetujuannya. Tinjau teks persetujuan, dasar pemrosesan, masa retensi, ekspor, dan penghapusan dengan penasihat privasi sebelum memakai data nyata.
