# FisikaSeru — Gambaran Umum Proyek

**FisikaSeru** adalah platform web praktikum fisika interaktif berbahasa Indonesia yang dirancang khusus untuk siswa **SD (Kelas 4–6 / IPAS)** dan **SMP (Kelas 7–9 / IPA)**. Terinspirasi dari *PhET Interactive Simulations*, FisikaSeru hadir dengan pendekatan yang lebih ringan, penuh warna, bernuansa gamifikasi, dan dapat diakses langsung lewat browser HP maupun Chromebook sekolah tanpa instalasi.

---

## 1. Latar Belakang & Masalah
* **Keterbatasan Alat Lab Sekolah:** Banyak sekolah dasar dan menengah belum memiliki peralatan laboratorium fisika yang lengkap, aman, atau memadai untuk seluruh siswa.
* **Fisika Terasa Abstrak & Menakutkan:** Materi gaya, energi, listrik, dan kalor sering diajarkan langsung lewat rumus tanpa siswa memahami visual sebab-akibatnya terlebih dahulu.
* **Minimnya Sumber Lokal yang Ramah Anak:** Simulasi sains yang ada umumnya berbahasa Inggris, antarmukanya terlalu padat/akademis, dan kurang relevan dengan konteks benda sehari-hari di Indonesia.

## 2. Solusi & Konsep Utama
FisikaSeru mengubah konsep fisika menjadi **taman bermain eksperimen virtual** yang aman melalui empat pilar:
1. **Belajar Lewat Eksperimen Langsung (*Learning by Doing*):** Anak menyeret benda, memutar tuas, dan melihat reaksi fisika secara *real-time*.
2. **Dua Mode Bermain:**
   * **Mode Bebas (*Sandbox*):** Ruang eksplorasi tanpa batas—siswa bebas mencoba hal "ekstrem" yang aman (misal: menumpuk 8 baterai sampai bohlam meletup kartun, atau mematikan gravitasi).
   * **Mode Misi (*Challenge*):** Tantangan terstruktur berbasis cerita singkat untuk menguji pemahaman konsep.
3. **Alat Ukur & Catatan Data Virtual:** Penggaris, *stopwatch*, termometer, dan tombol *"Catat Data"* yang otomatis menyusun tabel pengamatan untuk tugas sekolah.
4. **Konteks Lokal & Ringan:** Menggunakan benda yang akrab (semangka, karung beras, ember sumur, es batu) dan dioptimalkan agar lancar di perangkat spesifikasi rendah.

---

## 3. Peta Modul Praktikum

### Jenjang SD (Fokus Visual Sebab-Akibat, Minim Rumus)
| Modul | Konsep IPAS | Interaksi Utama |
| :--- | :--- | :--- |
| **Jungkat-Jungkit & Katrol** | Pesawat sederhana, keseimbangan | Menaruh benda sehari-hari di papan jungkat-jungkit atau menarik beban dengan 1–3 katrol. |
| **Tangki Terapung & Tenggelam** | Massa jenis, gaya apung | Mencemplungkan benda ke air/minyak/air garam; membentuk plastisin jadi perahu. |
| **Rangkaian Listrik Mini** | Listrik dinamis, seri & paralel | Merangkai baterai, kabel, sakelar, dan bohlam dengan efek visual korsleting kartun. |
| **Teka-Teki Sinar & Cermin** | Sifat cahaya, pemantulan | Mengarahkan senter melewati cermin datar dan prisma kaca menuju target. |

### Jenjang SMP (Mulai Pakai Alat Ukur & Grafik *Real-Time*)
| Modul | Konsep IPA | Interaksi Utama |
| :--- | :--- | :--- |
| **Lintasan *Roller Coaster*** | Energi kinetik, potensial, gesekan | Menggambar lintasan bukit-lembah dan memantau grafik batang energi secara *live*. |
| **Tarik Tambang Gaya** | Hukum Newton, resultan gaya | Memasang karakter di kiri/kanan tali sambil mengamati panah vektor gaya & percepatan. |
| **Lab Gelombang & Bunyi** | Frekuensi, amplitudo, nada | Menggetarkan tali/garpu tala virtual sambil melihat bentuk gelombang dan mendengar nadanya. |
| **Kompor Virtual & Wujud Zat** | Kalor, perubahan wujud | Memanaskan es batu dengan mode "kaca pembesar molekul" dan grafik perubahan suhu. |

---

## 4. Ringkasan *Tech Stack*
* **Frontend Framework:** React (Vite) atau Next.js (Static/SSR ringan)
* **Styling:** Tailwind CSS
* **Mesin Fisika 2D:** Matter.js (untuk gerak, gravitasi, tumbukan, tuas)
* **Rendering Visual:** HTML5 Canvas / SVG
* **Audio & Efek Suara:** Web Audio API / Tone.js
* **Penyimpanan Lokal:** `localStorage` (untuk menyimpan progres bintang misi & tabel pengamatan tanpa wajib login)

---

## 5. Roadmap Pengembangan Singkat
* **Fase 1 (MVP — 4–6 Minggu):** Halaman Beranda, 2 modul inti (*Jungkat-Jungkit* & *Tangki Terapung-Tenggelam*), Mode Bebas & 3 Misi per modul, serta efek suara dasar.
* **Fase 2 (Ekspansi Konten — 4 Minggu):** Tambah modul *Rangkaian Listrik Mini* dan *Tarik Tambang Gaya*, fitur alat ukur *drag-and-drop*, dan ekspor Tabel Pengamatan (PNG/PDF).
* **Fase 3 (Polishing & Guru — 4 Minggu):** Tambah modul SMP lanjutan (*Roller Coaster*, *Gelombang*), mode layar penuh untuk proyektor kelas, dan panduan Lembar Kerja Peserta Didik (LKPD) untuk guru.