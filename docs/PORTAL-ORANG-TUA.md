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

- Orang tua mengonfirmasi sudah membaca laporan terbit; konfirmasi dicatat per akun dan laporan.
- Pesan teks dua arah tersedia di portal orang tua dan inbox admin/guru, dengan batas 2.000 karakter.
- Pesan yang belum dibaca ditandai di dalam percakapan portal/inbox.
- Notifikasi WhatsApp belum diaktifkan; perlu provider, persetujuan kanal, dan kebijakan biaya/pengiriman.

## Tahap D — Uji coba daycare

- Jalankan checklist staging di bawah sebelum pilot; gunakan data dan alamat email uji, bukan data anak nyata.
- Uji undangan kadaluarsa, token yang dipakai ulang, email yang tidak cocok, dua anak dalam satu akun, pencabutan akses, dan akses lintas sekolah.
- Jalankan pilot dengan daycare setelah seluruh pemeriksaan staging lulus dan sekolah menyetujui cakupan pilot.
- Uji foto dari penyimpanan privat dan pastikan URL lama tidak lagi membuka media setelah kedaluwarsa. Bagian ini tertunda sampai media privat diterapkan.

## Kriteria selesai untuk A dan B

- Orang tua hanya dapat masuk lewat undangan yang cocok dengan email terverifikasi.
- Akun hanya melihat anak yang relasinya aktif.
- Orang tua dapat membuka laporan terbit dan portofolio anaknya di tampilan mobile.
- Akses draf, siswa lain, sekolah lain, media privat tanpa izin, dan perubahan data ditolak.
- Admin dapat mencabut relasi dan akses berhenti pada permintaan berikutnya.

## Implementasi repository

Tahap A tersedia melalui halaman admin `/dashboard/orang-tua`. Admin memilih siswa dan email, lalu membagikan tautan pribadi yang berlaku tujuh hari. Orang tua mendaftar dengan email undangan, mengonfirmasi email, menyetujui penggunaan data, lalu menerima tautan ke anak. Admin dapat melihat undangan yang belum dipakai dan mencabut tautan aktif.

Tahap B tersedia di `/ortu`. Portal menampilkan laporan terbit dan portofolio teks untuk semua anak yang tertaut. Media portofolio belum ditampilkan sampai penyimpanan privat dan URL bertanda tangan diterapkan.

Tahap C tersedia melalui migration `00008_parent_interactions.sql`: tabel konfirmasi baca dan pesan memakai RLS yang membatasi orang tua ke anak tertaut serta staf ke sekolahnya. Portal `/ortu` menyediakan konfirmasi baca dan percakapan; dashboard menyediakan inbox di `/dashboard/pesan-orang-tua`.

Jalankan migration `00007_parent_portal.sql` dan `00008_parent_interactions.sql` setelah migration sebelumnya. Implementasi Tahap D belum dianggap lulus: checklist di bawah perlu dijalankan di staging, dan pilot daycare belum dilakukan.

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
| Foto portofolio dari storage privat | Belum bisa dinilai; belum ada URL bertanda tangan di portal | Tertunda |

Setelah staging lulus, jadwalkan pilot terbatas dengan satu daycare, akun uji yang disetujui, dan periode pengamatan yang dicatat. Jangan memasukkan data anak nyata sebelum persetujuan, retensi, dan prosedur penghapusan ditetapkan.

## Operasional

Pemrosesan data anak perlu persetujuan orang tua/wali dan bukti persetujuannya. Tinjau teks persetujuan, dasar pemrosesan, masa retensi, ekspor, dan penghapusan dengan penasihat privasi sebelum memakai data nyata.
