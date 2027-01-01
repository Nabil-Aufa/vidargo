# Checklist proyek

Patokan kerja. Boleh diedit kapan saja: ubah isinya, tambah catatan, atau pindahkan urutannya. File ini dibaca ulang sebelum lanjut ke bagian berikutnya.

Tanda: `[ ]` belum · `[~]` sedang dikerjakan · `[x]` selesai dan sudah dites · `[!]` terhambat

**Batas submit: 2 Januari 2027, 00.00 WIB** (diundur dari 30 Desember 2026, 03.00 WIB)

## Idenya

> Sewakan videomu ke brand. Selama masih dipasang, argonya jalan.

Brand mengunci biaya dan deposit USDC. Lewat masa izin, denda memotong deposit sampai video terbukti turun atau deposit habis.

## Aturan main (ubah di sini kalau tidak cocok)

| Aturan | Nilai awal |
|---|---|
| Biaya lisensi | Mengalir ke kreator selama masa izin |
| Denda | Per hari, dihitung per detik, maksimal sebesar deposit |
| Masa bantah | 3 hari setelah lisensi ditutup |
| Tutup di YouTube | Otomatis dengan bukti video sudah turun, siapa saja boleh mengirim |
| Tutup di Meta/TikTok | Brand melapor, kreator boleh membantah |
| Sengketa | Diputus penengah yang disetujui kedua pihak sejak awal |
| Penengah diam 7 hari | Penutupan dianggap sah, supaya uang tidak terkunci |
| Video diturunkan lebih awal | Biaya tetap penuh, deposit kembali setelah masa izin selesai |
| Potongan platform | 1% dari yang diterima kreator |
| Durasi demo | Bisa dalam menit, kontraknya tetap sama |

## 0. Persiapan
- [x] Daftar hackathon
- [x] Cek ulang kemiripan dengan peserta lain dan Raven (27 Des)
- [x] Siapkan repo dan alat
- [x] Nama proyek: Vidargo (video + argo)
- [x] Kunci Reclaim di `be/.env`
- [x] Kunci YouTube Data API di `be/.env`
- [x] Video YouTube tes
- [x] Wallet testnet: kreator, brand, penengah, pengelola
- [x] USDC testnet dari faucet Circle ke wallet brand (20 USDC)

## 1. SC: smart contract (`sc/`)
- [x] 1.1 Kerangka kontrak bisa di-build
- [x] 1.2 Kreator membuat penawaran, brand membatalkan atau mengunci dana
- [x] 1.3 Kreator mengonfirmasi video yang didaftarkan, lalu masa izin mulai
- [x] 1.4 Biaya mengalir dan bisa ditarik kreator
- [x] 1.5 Argo denda dengan batas deposit
- [x] 1.6 Tutup lewat laporan brand, ditambah masa bantah
- [x] 1.7 Sengketa dan putusan penengah
- [x] 1.8 Pembagian uang akhir dan potongan platform
- [x] 1.9 Tutup dan buka lagi lewat bukti Reclaim
- [x] 1.10 Tes: alur normal, kecurangan, dan total uang selalu pas (37 lulus)
- [x] 1.11 Deploy ke testnet dan catat alamat kontraknya

## 2. BE: pembuat bukti dan pengecek (`be/`)
- [x] 2.1 Uji: bukti YouTube asli diterima kontrak, bukti palsu ditolak (**penentu, lolos 27 Des**)
- [x] 2.2 Uji: video hidup dan video dihapus/privat bisa dibedakan lewat API resmi
- [ ] 2.2b Uji dengan video sendiri: embed dimatikan harus tetap terbaca hidup
- [x] 2.3 Pembuat bukti "video turun" dan "video hidup lagi"
- [x] 2.4 Pengecek berkala yang membaca lisensi dari blockchain
- [x] 2.5 Hemat kuota Reclaim: bukti hanya dibuat saat status berubah
- [x] 2.6 Tes dan penanganan gagal (15 lulus)
- [x] 2.7 Gladi resik: 4 alur penuh di testnet dengan akun sekali pakai (`docs/rehearsal.md`, memakai XLM)

## 3. FE: aplikasi web (`fe/`)
- [x] 3.1 Arah desain, warna, dan huruf
- [x] 3.2 Hubungkan wallet: dites dengan Varial di testnet, lisensi 4 sampai 9 (30-31 Des). Saldo cocok dengan hitungan
- [x] 3.3 Kreator: buat penawaran dan konfirmasi video
- [x] 3.4 Brand: setujui, kunci dana, lapor sudah turun
- [x] 3.5 Halaman lisensi publik dengan argo berjalan
- [x] 3.6 Bantahan dan halaman penengah
- [x] 3.7 Tampilan HP, status memuat, dan pesan error
- [x] 3.8 Semua angka berasal dari blockchain, tanpa data contoh

### Rancang ulang tampilan (diputuskan 28 Des: ganti semuanya)
- [x] 3.9 Salin semua halaman dan state lama ke pen.dev sebagai acuan (43 layar)
- [x] 3.9b Konsep visual baru: "Lewat Batas". Ilustrasi benda yang besar tetap di dalam kartu selama masa izin, lalu menembus bingkai saat lewat batas
  - Dua warna dasar: putih/hitam + hijau limau. Biru untuk berhasil atau berjalan, merah untuk error atau lewat batas
  - Tanpa karakter. Desktop dulu, baru HP
  - Landing dan app dipisah: landing di domain utama, app di subdomain sendiri. App dikerjakan dulu
- [x] 3.10 Design token: warna, huruf, jarak, sudut, gerak (light dan dark, disetujui 28 Des)
- [x] 3.10b Ilustrasi benda dari kode, satu untuk tiap tahap (`design/illustrations/`, disetujui 28 Des)
- [x] 3.11 Komponen dasar: tombol, kolom isian, label status, penunjuk uang berjalan
- [x] 3.12 Desain layar Home, Licence, New licence (disetujui); state lain dan HP dibuat langsung di kode
- [x] 3.13 Terapkan ke `fe/`: sudah live dan dites dengan wallet asli
- [x] 3.13b Tutup celah logika tanpa mengubah kontrak (1 Jan): brand mencocokkan alamat mediator dan melihat risikonya, syarat ekstrem ditolak, masa bantah 3/7/14, YouTube dicek sebelum uang dibagi. Sisa celah ditulis di README
- [x] 3.13c Tes ulang layar baru dengan wallet asli: lisensi 10
- [x] 3.14 Landing: susun UI khusus bersama kamu, setelah tes app selesai
- [x] 3.15 Tinjau responsif di semua ukuran, paling akhir
  - Tombol Withdraw menampilkan jumlah bersih, dengan keterangan potongan platform 1%

## 4. Uji keseluruhan
- [x] 4.1 Alur Rina dan brand jalan penuh di testnet: dengan XLM lewat tombol web, dengan USDC lewat skrip (`docs/deployments.md`)
- [x] 4.2 Percobaan curang: video dihidupkan lagi saat masa bantah
- [x] 4.3 Simpan hash transaksinya untuk juri
- [x] 4.4 Cek ulang lewat Raven (28 Des, 6 topik): belum ditemukan mekanisme yang sama. Ulangi sebelum submit

## 5. Submit
- [x] 5.1 README bahasa Inggris: untuk siapa, cara menjalankan, batasan
- [x] 5.2 Jalankan dari clone baru dengan satu perintah
- [x] 5.3 Pastikan tidak ada rahasia di seluruh riwayat git
- [x] 5.4 Repo GitHub publik: https://github.com/Nabil-Aufa/vidargo
- [x] 5.5 Link live: https://vidargo.vercel.app (bukti YouTube dari server Vercel sudah teruji)
- [x] 5.6 Video demo: https://youtu.be/KXdEOnfoEmk
- [ ] 5.7 Submit di DoraHacks (**minta izinmu dulu**)

## Hasil verifikasi ide (diperbarui 28 Des)

| Kriteria | Bobot | Kondisi sekarang |
|---|---|---|
| Produk jalan | 30 | Kontrak ada di testnet, bukti YouTube asli diterima, aplikasi web jalan. Lolos dengan USDC dan wallet asli |
| Inovasi | 25 | Kuat. Belum ditemukan proyek dengan mekanisme yang sama |
| Kecocokan pasar | 25 | Masalahnya nyata dan ada produk web2, tetapi belum ada wawancara pengguna |
| Kualitas kode | 20 | Sejalan dengan rencana: tes, commit kecil, README jelas |

Tetangga terdekat: CrewReturn (bagi pengembalian deposit studio), StemProof (cek hak pakai musik), Blendlord (deposit sewa rumah), ClipPay (bayar per tayangan), Early (bukti Reclaim untuk konten yang ditemukan lebih awal), Witness (uang cair setelah syarat terbukti).

## Temuan teknis
- Reclaim tidak mau menandatangani jawaban error, jadi butuh jawaban sukses untuk video yang sudah hilang.
- Endpoint player YouTube menolak server Reclaim dengan pemeriksaan bot. Kita tidak mengakalinya dan pindah ke YouTube Data API yang resmi (gratis, 10.000 unit per hari).
- Bukti YouTube hanya bisa menutup lisensi khusus YouTube. Kalau lisensi mencakup Meta/TikTok, penutupannya lewat laporan brand.
- Kuota gratis Reclaim: 100 zkFetch per bulan, setiap percobaan dihitung.
- `@reclaimprotocol/zk-fetch` berlisensi AGPL-3.0, jadi repo ini ikut AGPL-3.0.

## Cadangan
- Kalau 2.1 gagal: YouTube memakai cara laporan brand dan masa bantah, dan README menjelaskannya apa adanya.
- Kalau waktu mepet: 3.6 disederhanakan lebih dulu, bukan tes kontrak.

## Tidak dibuat untuk hackathon ini
- Deteksi iklan otomatis di Meta dan TikTok
- Pencocokan isi video otomatis
- Mainnet
