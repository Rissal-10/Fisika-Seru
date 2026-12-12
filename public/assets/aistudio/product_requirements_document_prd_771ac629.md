# Product Requirements Document (PRD) — FisikaSeru

* **Versi Dokumen:** 1.0 (MVP)
* **Target Rilis:** Fase 1 (MVP)
* **Platform:** Web Browser (Desktop, Chromebook, Tablet, Mobile Landscape)

---

## 1. Tujuan Produk & Metrik Keberhasilan (KPI)
Membangun platform praktikum fisika interaktif yang menyenangkan, akurat secara konsep dasar, dan mudah digunakan oleh siswa SD–SMP tanpa perlu bimbingan teknis yang rumit.

**Metrik Keberhasilan MVP:**
* **Tingkat Penyelesaian Misi:** $\ge 70\%$ pengguna yang memulai Mode Misi berhasil menyelesaikan minimal 1 misi.
* **Durasi Eksplorasi:** Rata-rata waktu interaksi di dalam satu ruang lab minimal 5 menit per sesi.
* **Performa Perangkat:** *Frame rate* simulasi stabil di $\ge 45\text{ FPS}$ pada perangkat HP kelas menengah dan Chromebook sekolah.
* **Kemudahan Akses:** Waktu muat awal (*Initial Load Time*) di bawah 3 detik pada jaringan 4G standar.

---

## 2. Persona Pengguna
1. **Raka (10 tahun, Siswa Kelas 5 SD):** Suka main game di HP/tablet, cepat bosan membaca teks panjang, tertarik pada animasi lucu dan suara interaktif.
2. **Nadia (13 tahun, Siswa Kelas 8 SMP):** Butuh memahami konsep gaya dan energi untuk tugas IPA, membutuhkan alat ukur dan data pengamatan yang bisa dicatat ke buku tugas.
3. **Bu Sari (35 tahun, Guru IPA):** Menggunakan proyektor kelas untuk demo materi; butuh tampilan bersih, tombol *reset* cepat, dan tanpa iklan atau *pop-up* yang mengganggu.

---

## 3. Ruang Lingkup Fitur (MVP vs Lanjutan)

### Fitur MVP (Wajib Ada di Rilis 1.0)
* **Beranda Pemilihan Modul:** Filter jenjang (SD / SMP), kartu modul berilustrasi, dan indikator progres bintang.
* **2 Modul Praktikum Interaktif:**
  1. *Lab Jungkat-Jungkit & Keseimbangan* (SD)
  2. *Lab Tangki Terapung & Tenggelam* (SD–SMP)
* **Dual Mode (*Sandbox* & *Misi*):**
  * *Sandbox:* Semua benda dan parameter (seperti gravitasi atau jenis cairan) terbuka bebas.
  * *Misi:* Minimal 3 level tantangan per modul dengan sistem penilaian 1–3 bintang dan petunjuk (*hint*).
* **Kontrol Simulasi Dasar:** Tombol *Play/Pause*, *Reset*, pengatur kecepatan (*Normal / Slow Motion*), dan tombol *Mute* suara.
* **Panel Alat Ukur Sederhana:** Penggaris virtual atau tampilan angka massa/volume yang bisa dinyalakan/dimatikan (*toggle*).
* **Ringkasan "Kenapa Bisa Begitu?":** Kartu penjelasan singkat (maksimal 2–3 kalimat bahasa santai) yang muncul setelah misi selesai.

### Fitur Pasca-MVP (Out of Scope untuk Rilis 1.0)
* Sistem akun pengguna (*login/register*) dan *leaderboard* daring.
* Fitur ekspor PDF/CSV untuk tabel pengamatan otomatis.
* Mode multipemain (*multiplayer*) kolaboratif.
* 6 modul praktikum tambahan lainnya.

---

## 4. User Stories & Spesifikasi Fungsional

### A. Navigasi & Beranda
* **US-01:** Sebagai siswa, aku ingin memilih praktikum berdasarkan jenjangku (SD atau SMP) agar materinya sesuai dengan yang kupelajari.
* **US-02:** Sebagai siswa, aku ingin melihat berapa bintang yang sudah kukumpulkan di tiap modul agar aku termotivasi menyelesaikan semuanya.

### B. Modul 1: Lab Jungkat-Jungkit & Keseimbangan
* **US-03:** Sebagai siswa, aku ingin menyeret benda (kucing $2\text{ kg}$, semangka $5\text{ kg}$, karung beras $10\text{ kg}$) ke titik-titik di papan jungkat-jungkit dan melihat papan langsung miring sesuai hukum torsi ($\tau = F \times d$).
* **US-04:** Sebagai siswa, aku ingin menyalakan penanda jarak (*grid* meteran) dan panah gaya agar tahu posisi mana yang membuat papan seimbang.
* **Kriteria Penerimaan:**
  * Papan memiliki minimal 4 titik posisi di sisi kiri dan 4 titik di sisi kanan.
  * Indikator visual (lampu hijau / konfeti) menyala jika papan seimbang stabil selama 2 detik pada Mode Misi.

### C. Modul 2: Lab Tangki Terapung & Tenggelam
* **US-05:** Sebagai siswa, aku ingin menjatuhkan benda (kayu, batu, es batu, bola besi) ke dalam tangki air dan melihat efek cipratan serta perilaku terapung, melayang, atau tenggelam.
* **US-06:** Sebagai siswa, aku ingin mengganti jenis cairan di tangki (Air Tawar, Minyak, Air Garam) dan melihat perubahan posisi benda secara *real-time*.
* **Kriteria Penerimaan:**
  * Volume air di tangki naik secara proporsional sesuai volume benda yang tercelup (Hukum Archimedes).
  * Tersedia *slider* massa/volume kustom di Mode Bebas.

### D. Sistem Misi & Umpan Balik
* **US-07:** Sebagai siswa, jika aku kesulitan menyelesaikan misi, aku ingin menekan tombol "Bantuan" untuk mendapatkan petunjuk tanpa langsung diberi jawabannya.

---

## 5. Persyaratan Non-Fungsional
* **Responsif & Ramah Sentuhan:** Semua elemen *drag-and-drop* harus mendukung *mouse* dan *touchscreen* dengan area sentuh minimal $44 \times 44\text{ px}$.
* **Privasi & Keamanan Anak:** Tidak mengumpulkan data pribadi (nama, email, lokasi). Progres hanya disimpan di penyimpanan lokal browser (`localStorage`). Bebas iklan pihak ketiga.
* **Aksesibilitas:** Kontras warna teks memenuhi standar WCAG AA; ikon selalu disertai label teks singkat yang jelas.
* **Offline-Ready (Opsional/PWA):** Aset statis dapat di-*cache* agar tetap lancar jika koneksi internet sekolah tidak stabil.