# Checklist proyek

Patokan kerja. Boleh diedit kapan saja: ubah isinya, tambah catatan, atau pindahkan urutannya. File ini dibaca ulang sebelum lanjut ke bagian berikutnya.

Tanda: `[ ]` belum · `[~]` sedang dikerjakan · `[x]` selesai dan sudah dites · `[!]` terhambat

**Batas submit: 30 Desember 2026, 03.00 WIB**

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
- [ ] Pilih nama proyek (**kamu**)
- [x] Kunci Reclaim di `be/.env`
- [ ] Kunci YouTube Data API di `be/.env` (**kamu**)
- [x] Video YouTube tes
- [ ] USDC testnet dari faucet Circle (**kamu**, kalau ada CAPTCHA)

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
- [x] 1.10 Tes: alur normal, kecurangan, dan total uang selalu pas (36 lulus)
- [ ] 1.11 Deploy ke testnet dan catat alamat kontraknya

## 2. BE: pembuat bukti dan pengecek (`be/`)
- [!] 2.1 Uji: bukti YouTube asli diterima kontrak, bukti palsu ditolak (**penentu**). Tanda tangan asli Reclaim sudah lulus di tes kontrak, tinggal bukti dari YouTube Data API
- [!] 2.2 Uji: video hidup dan video dihapus/privat bisa dibedakan lewat API resmi (menunggu kunci)
- [ ] 2.2b Uji dengan video sendiri: embed dimatikan harus tetap terbaca hidup
- [ ] 2.3 Pembuat bukti "video turun" dan "video hidup lagi"
- [ ] 2.4 Pengecek berkala yang membaca lisensi dari blockchain
- [ ] 2.5 Hemat kuota Reclaim: bukti hanya dibuat saat status berubah
- [ ] 2.6 Tes dan penanganan gagal

## 3. FE: aplikasi web (`fe/`)
- [ ] 3.1 Arah desain, warna, dan huruf
- [ ] 3.2 Hubungkan wallet
- [ ] 3.3 Kreator: buat penawaran dan konfirmasi video
- [ ] 3.4 Brand: setujui, kunci dana, lapor sudah turun
- [ ] 3.5 Halaman lisensi publik dengan argo berjalan
- [ ] 3.6 Bantahan dan halaman penengah
- [ ] 3.7 Tampilan HP, status memuat, dan pesan error
- [ ] 3.8 Semua angka berasal dari blockchain, tanpa data contoh

## 4. Uji keseluruhan
- [ ] 4.1 Alur Rina dan brand jalan penuh di testnet
- [ ] 4.2 Percobaan curang: video dihidupkan lagi saat masa bantah
- [ ] 4.3 Simpan hash transaksinya untuk juri
- [ ] 4.4 Cek ulang lewat Raven

## 5. Submit
- [ ] 5.1 README bahasa Inggris: untuk siapa, cara menjalankan, batasan
- [ ] 5.2 Jalankan dari clone baru dengan satu perintah
- [ ] 5.3 Pastikan tidak ada rahasia di seluruh riwayat git
- [ ] 5.4 Repo GitHub publik (**minta izinmu dulu**)
- [ ] 5.5 Link live (**minta izinmu dulu**)
- [ ] 5.6 Video demo, opsional
- [ ] 5.7 Submit di DoraHacks (**minta izinmu dulu**)

## Hasil verifikasi ide (27 Des)

| Kriteria | Bobot | Kondisi sekarang |
|---|---|---|
| Produk jalan | 30 | Kontrak inti lulus tes, belum ada di testnet. Bukti YouTube belum terbukti |
| Inovasi | 25 | Kuat. Belum ditemukan proyek dengan mekanisme yang sama |
| Kecocokan pasar | 25 | Masalahnya nyata dan ada produk web2, tetapi belum ada wawancara pengguna |
| Kualitas kode | 20 | Sejalan dengan rencana: tes, commit kecil, README jelas |

Tetangga terdekat: CrewReturn (bagi pengembalian deposit studio), StemProof (cek hak pakai musik), Blendlord (deposit sewa rumah), ClipPay (bayar per tayangan).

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
