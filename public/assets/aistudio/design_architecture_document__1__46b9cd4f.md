# Design & Architecture Document — FisikaSeru

Dokumen ini merinci panduan desain antarmuka (UI/UX), sistem visual, serta arsitektur teknis untuk membangun **FisikaSeru**.

## 1. Prinsip Desain UI/UX Ramah Anak

1. **Visual Dulu, Teks Belakangan:** Gunakan ikon ekspresif, animasi sebab-akibat, dan warna kontras. Batasi instruksi maksimal 1–2 kalimat pendek.
2. **Taktil & *Playful*:** Tombol harus terlihat "bisa ditekan" (memiliki efek 3D/bayangan bawah seperti tombol game) dan memberikan respons suara klik yang halus.
3. **Kanvas adalah Raja:** Minimal $75\%$ area layar di ruang praktikum didedikasikan untuk area simulasi interaktif; panel kontrol diletakkan rapi di pinggir atau bawah.
4. **Aman untuk Salah:** Tidak ada suara "tetot" yang kasar saat gagal misi; ganti dengan animasi lucu dan ajakan mencoba lagi (*"Hampir seimbang! Coba geser sedikit ke kiri"*).

## 2. Sistem Desain (*Design System*)

### Palet Warna Utama — Tema "Game-Lab Ceria"

Palet ini memadukan bingkai bernuansa ungu-indigo ala game petualangan dengan tombol warna cerah yang kontras, sehingga terasa seru untuk anak SD–SMP namun tetap membuat area kanvas praktikum menonjol.

| Peran | Nama Warna | Kode Hex | Penggunaan di UI |
| :--- | :--- | :--- | :--- |
| **Frame & Navbar** | *Royal Indigo* | `#4C35B5` | Latar bingkai utama, *navbar*, dan *header* panel |
| **Panel Samping** | *Deep Violet* | `#37248E` | Wadah kotak benda, panel misi, dan *footer* kontrol |
| **Border / Garis Tepi** | *Soft Lavender* | `#7C65E8` | Garis tepi panel, pembatas kartu, dan efek *glow* halus |
| **Kartu Benda / Misi** | *Creamy Paper* | `#FFFDF5` | Kartu daftar misi, balon dialog maskot, dan kartu benda |
| **Aksi Utama (Play)** | *Arcade Green* | `#22C55E` | Tombol "Jalankan Simulasi", status seimbang, dan *checklist* |
| **Aksi Reset / Ulang** | *Vibrant Orange* | `#F97316` | Tombol "Atur Ulang", aksen jenjang SD, dan percikan energi |
| **Aksi Data / Info** | *Sky Cyan* | `#0EA5E9` | Tombol "Catat Data", ikon navigasi aktif, dan elemen air |
| **Poin & Bintang** | *Star Gold* | `#FACC15` | Bintang skor, lencana poin, dan indikator misi berhasil |
| **Teks di Latar Gelap** | *Pure White* | `#FFFFFF` | Judul panel, teks tombol, dan angka pada latar ungu |
| **Teks di Latar Terang** | *Deep Slate* | `#1E293B` | Teks di dalam kartu benda, catatan misi, dan kanvas |

### Warna Semantik Khusus Kanvas Fisika

Agar konsep sains mudah dikenali di semua modul, gunakan kode warna konsisten berikut:

* **Vektor Gaya / Panas / Kutub Positif (`+`):** `#EF4444` (*Coral Red*)
* **Air / Dingin / Kutub Negatif (`-`):** `#0EA5E9` (*Sky Cyan*)
* **Energi Kinetik / Status Seimbang:** `#10B981` (*Emerald*)
* **Energi Potensial / Cahaya / Listrik:** `#FACC15` (*Star Gold*)
* **Kanvas Khusus Optik & Listrik:** `#0F172A` (*Midnight Navy*) — agar berkas cahaya dan pendaran lampu terlihat dramatis.

### Variabel CSS (Siap Pakai di `index.css` / Tailwind)

```css
:root {
  /* Frame & Surface */
  --bg-frame: #4C35B5;
  --bg-panel: #37248E;
  --border-glow: #7C65E8;
  --surface-card: #FFFDF5;

  /* Action & Gamification */
  --btn-play: #22C55E;
  --btn-play-shadow: #15803D;
  --btn-reset: #F97316;
  --btn-reset-shadow: #C2410C;
  --btn-data: #0EA5E9;
  --btn-data-shadow: #0369A1;
  --accent-gold: #FACC15;

  /* Typography */
  --text-light: #FFFFFF;
  --text-dark: #1E293B;
}
```

### Tipografi

* **Judul, Logo & Angka Besar:** `Fredoka` atau `Nunito` (Bold/ExtraBold, sudut membulat, ramah anak).
* **Teks Instruksi & Label:** `Plus Jakarta Sans` atau `Inter` (Sangat mudah dibaca di layar kecil).

### Desain Audio (*Micro-interactions*)

* Suara *pop* lembut saat mengangkat/meletakkan benda.
* Suara *splash* (cipratan air) saat benda jatuh ke tangki.
* Suara *chime* (lonceng ceria) saat misi berhasil.
* Wajib ada tombol **Mute/Unmute** permanen di pojok kanan atas.

## 3. Tata Letak Antarmuka (*Wireframe* Tekstual)

### Halaman Ruang Praktikum (Desktop & Tablet Landscape)

```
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

## 4. Arsitektur Teknis

### Alur Data & Pemisahan Logika

Untuk menjaga performa tetap di $60\text{ FPS}$, **state UI (React)** dan **loop fisika (Matter.js / Canvas)** harus dipisahkan:

* **React State:** Hanya mengelola hal yang jarang berubah (mode aktif, daftar misi, status tombol *toggle*, modal penjelasan).
* **Physics Engine Ref (`useRef`):** Menjalankan perhitungan posisi, kecepatan, dan tumbukan di dalam `requestAnimationFrame` tanpa memicu *re-render* komponen React setiap *frame*.
* **Event Bridge:** Mesin fisika hanya mengirim *callback* ke React saat peristiwa penting terjadi (misal: *"papan seimbang selama 2 detik"* $\rightarrow$ React memunculkan modal Misi Selesai).

### Struktur Folder Proyek

```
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

## 5. Skema Data Misi (`missions.ts`)

Setiap misi didefinisikan secara deklaratif agar mudah ditambah tanpa mengubah mesin fisika:

```typescript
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

## 6. Strategi Optimasi Performa

* **Resolusi Kanvas Adaptif:** Gunakan `window.devicePixelRatio` dengan batas maksimal `2` agar tampilan tajam di layar Retina namun tidak membebani GPU HP murah.
* **Pembersihan Memori (*Cleanup*):** Pastikan `Matter.Engine.clear()` dan `cancelAnimationFrame()` selalu dipanggil saat pengguna keluar dari halaman lab.
* **Aset Ringan:** Gunakan SVG untuk objek benda dan UI; hindari gambar PNG berukuran besar.