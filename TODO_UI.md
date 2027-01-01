# TODO: Perbaikan Tampilan Desktop dan Alur Antar

## Masalah (dari screenshot)
1. Tampilan satu kolom sempit, terasa seperti aplikasi HP.
2. Tombol "Serahkan paket" harus ditekan di setiap rumah, sehingga lambat.
3. Tidak simetris: "Lama shift" (label + dropdown) tidak sejajar dengan tombol "Mulai terima order"; tinggi elemen tidak seragam.

## Layout desktop (disepakati) (lebar >= 900px)

    +-----------------------------------------------------------+
    | Driver Food        [Simulasi] [Eksperimen] [DP]      Seed |
    +-----------------------------------+-----------------------+
    |                                   | Waktu 10/30     Rp0   |
    |               PETA                | Kartu order / status  |
    |                                   | Lama shift  [Mulai]   |
    |                                   | [1x] [Lewati] [Suara] |
    |                                   | Riwayat skor          |
    +-----------------------------------+-----------------------+

## Tahap 1: Antar otomatis (kerjakan dulu)
File: `src/ui/app.js`, `src/anim/scene.js`, `src/anim/motion.js`
- [x] Hapus tombol "Serahkan paket" dan jeda menunggu klik.
- [x] Saat kurir sampai, adegan serah tampil otomatis sekitar 0,6 detik (kecepatan 2x: 0,3 detik), lalu kembali ke peta dan lanjut.
- [x] "+Rp" dan total ongkir diperbarui tanpa menahan perjalanan berikutnya.
- [x] Rumah yang sudah diantar diberi tanda centang.
- [x] Tombol "Lewati animasi" tetap langsung ke kesimpulan, tanpa adegan.
- [x] Dengan `prefers-reduced-motion`, adegan ditampilkan diam dengan durasi yang sama agar masih terbaca.
- [x] Sesuaikan `anim.test.js`, `AGENTS.md`, dan skill `animasi-chibi` bila masih mewajibkan klik.

**Selesai bila:** dari "Antar sekarang" sampai kesimpulan tidak perlu klik apa pun.

## Tahap 2: Layout desktop
File: `index.html`, `src/ui/styles.css`
- [x] Kontainer di tengah, `max-width: 1200px`.
- [x] Grid dua kolom: peta (fleksibel) dan panel kanan (360px).
- [x] Peta mengikuti tinggi layar agar muat tanpa scroll di 1366x768.
- [x] Kartu order tampil di panel kanan, peta tetap terlihat saat memilih.
- [x] Kesimpulan tampil sebagai dialog lebar dua kolom: hasilmu dan solusi DP.
- [x] Di bawah 900px kembali ke satu kolom.

**Selesai bila:** di 1366x768 dan 1920x1080 seluruh permainan terlihat tanpa scroll.

## Tahap 3: Simetri dan kerapian
- [x] Label "Lama shift" di atas, dropdown dan tombol "Mulai" sejajar dengan tinggi sama (48px).
- [x] Tiga tombol kontrol sama lebar.
- [x] Jarak memakai kelipatan 8px.
- [x] Sudut membulat dan garis tepi seragam.
- [x] Judul, tab, dan chip seed sejajar dalam satu header.
- [x] Tepi kiri dan kanan semua blok lurus.

## Tahap 4: Tab Eksperimen dan DP
- [x] Kartu algoritma berjajar 4 kolom.
- [x] Tabel dan grafik memakai lebar kontainer.
- [x] Visualisasi DP: langkah di kiri, tabel dan penjelasan di kanan.

## Tahap 5: Cek akhir
- [x] `node --test` lulus.
- [x] Console bebas error.
- [x] Cek 360px, 1366x768, 1920x1080.
- [x] Navigasi keyboard dan fokus dialog tetap jalan.
- [x] Perbarui `PENJELASAN.md`.
