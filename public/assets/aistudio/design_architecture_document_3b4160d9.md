# Design & Architecture Document — FisikaSeru

Dokumen ini merinci panduan desain antarmuka (UI/UX), sistem visual, serta arsitektur teknis untuk membangun **FisikaSeru**.

---

## 1. Prinsip Desain UI/UX Ramah Anak
1. **Visual Dulu, Teks Belakangan:** Gunakan ikon ekspresif, animasi sebab-akibat, dan warna kontras. Batasi instruksi maksimal 1–2 kalimat pendek.
2. **Taktil & *Playful*:** Tombol harus terlihat "bisa ditekan" (memiliki bayangan bawah/efek *push* seperti mainan fisik) dan memberikan respons suara klik yang halus.
3. **Kanvas adalah Raja:** Minimal $75\%$ area layar di ruang praktikum didedikasikan untuk area simulasi interaktif; panel kontrol diletakkan rapi di pinggir atau bawah.
4. **Aman untuk Salah:** Tidak ada suara "tetot" yang kasar saat gagal misi; ganti dengan animasi lucu dan ajakan mencoba lagi (*"Hampir seimbang! Coba geser sedikit ke kiri"*).

---

## 2. Sistem Desain (*Design System*)

### Palet Warna
* **Latar Utama (Kanvas Terang):** `#F8FAFC` (Putih lembut agar mata tidak cepat lelah)
* **Warna Primer (Aksi Utama / Tombol Play):** `#2563EB` (Biru Cerah)
* **Warna Sekunder (Mode Misi / Bintang):** `#F59E0B` (Kuning Amber)
* **Warna Sukses (Seimbang / Misi Selesai):** `#10B981` (Hijau Zamrud)
* **Warna Peringatan (Reset / Bahaya Kartun):** `#EF4444` (Merah Koral)
* **Teks Utama:** `#1E293B` (Abu-abu Gelap)

### Tipografi
* **Judul & Angka Besar:** `Fredoka` atau `Nunito` (Bold, sudut membulat, ramah anak).
* **Teks Instruksi & Label:** `Plus Jakarta Sans` atau `Inter` (Sangat mudah dibaca di layar kecil).

### Desain Audio (*Micro-interactions*)
* Suara *pop* lembut saat mengangkat/meletakkan benda.
* Suara *splash* (cipratan air) saat benda jatuh ke tangki.
* Suara *chime* (lonceng ceria) saat misi berhasil.
* Wajib ada tombol **Mute/Unmute** permanen di pojok kanan atas.

---

## 3. Tata Letak Antarmuka (*Wireframe* Tekstual)

### Halaman Ruang Praktikum (Desktop & Tablet Landscape)
```text
+-----------------------------------------------------------------------+
| [ < Kembali ]  Lab Jungkat-Jungkit    [ Mode: Bebas | Misi ]  [ 🔊 ]  |
+-----------------------------------------------------------------------+
|  PANEL KIRI (Kontrol)  |                                              |
|  [x] Tampilkan Meteran |                                              |
|  [ ] Tampilkan Gaya    |             AREA KANVAS SIMULASI             |
|                        |               (Matter.js / SVG)              |
|  Gravitasi:            |                                              |
|  (Bumi) (Bulan)        |             [ Benda & Interaksi ]            |
|                        |                                              |
|  [ ▶ Play ] [ ↺ Reset ]|                                              |
+------------------------+----------------------------------------------+
|  RAK BENDA (Drag & Drop):  [🐱 2kg]  [🍉 5kg]  [🌾 10kg]  [📦 ?kg]    |
+-----------------------------------------------------------------------+
```

---

## 4. Arsitektur Teknis

### Alur Data & Pemisahan Logika
Untuk menjaga performa tetap di $60\text{ FPS}$, **state UI (React)** dan **loop fisika (Matter.js / Canvas)** harus dipisahkan:
* **React State:** Hanya mengelola hal yang jarang berubah (mode aktif, daftar misi, status tombol *toggle*, modal penjelasan).
* **Physics Engine Ref (`useRef`):** Menjalankan perhitungan posisi, kecepatan, dan tumbukan di dalam `requestAnimationFrame` tanpa memicu *re-render* komponen React setiap *frame*.
* **Event Bridge:** Mesin fisika hanya mengirim *callback* ke React saat peristiwa penting terjadi (misal: *"papan seimbang selama 2 detik"* $\rightarrow$ React memunculkan modal Misi Selesai).

### Struktur Folder Proyek
```text
fisikaseru/
├── public/
│   └── sounds/              # Efek suara (.mp3 / .ogg ringan)
├── src/
│   ├── components/
│   │   ├── ui/              # Button, Card, Toggle, Modal ramah anak
│   │   ├── layout/          # Navbar, LabShell (kerangka ruang lab)
│   │   └── tools/           # Alat ukur virtual (Ruler, Stopwatch)
│   ├── labs/
│   │   ├── jungkat-jungkit/
│   │   │   ├── index.tsx    # Pembungkus UI & kontrol modul
│   │   │   ├── engine.ts    # Logika fisika Matter.js & render kanvas
│   │   │   └── missions.ts  # Data konfigurasi misi & syarat menang
│   │   └── terapung-tenggelam/
│   │       ├── index.tsx
│   │       ├── engine.ts
│   │       └── missions.ts
│   ├── data/
│   │   └── modules.ts       # Metadata semua modul (judul, jenjang, ikon)
│   ├── hooks/
│   │   ├── useSound.ts      # Pengelola Web Audio API & status mute
│   │   └── useProgress.ts   # Baca/tulis progres bintang di localStorage
│   └── App.tsx
└── package.json
```

---

## 5. Skema Data Misi (`missions.ts`)
Setiap misi didefinisikan secara deklaratif agar mudah ditambah tanpa mengubah mesin fisika:

```ts
export interface Mission {
  id: string;
  level: number;
  title: string;
  instruction: string;       // Maks 2 kalimat singkat
  hint: string;              // Muncul jika tombol bantuan ditekan
  explanation: string;       // Muncul setelah misi berhasil ("Kenapa bisa begitu?")
  initialObjects: Array<{
    type: string;
    mass: number;
    position: number;        // Misal: -3 (3 meter di kiri)
    locked: boolean;         // Tidak bisa dipindahkan siswa
  }>;
  availableItems: string[];  // Benda yang boleh diseret siswa
  winCondition: {
    type: 'balance' | 'float' | 'sink';
    tolerance?: number;      // Toleransi sudut kemiringan (derajat)
    holdDurationMs: number;  // Durasi stabil sebelum dinyatakan menang
  };
}
```

---

## 6. Strategi Optimasi Performa
* **Resolusi Kanvas Adaptif:** Gunakan `window.devicePixelRatio` dengan batas maksimal `2` agar tampilan tajam di layar Retina namun tidak membebani GPU HP murah.
* **Pembersihan Memori (*Cleanup*):** Pastikan `Matter.Engine.clear()` dan `cancelAnimationFrame()` selalu dipanggil saat pengguna keluar dari halaman lab.
* **Aset Ringan:** Gunakan SVG untuk objek benda dan UI; hindari gambar PNG berukuran besar.