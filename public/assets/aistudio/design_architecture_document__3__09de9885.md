# Design & Architecture Document — FisikaSeru

Dokumen ini merinci panduan desain antarmuka (UI/UX), sistem visual, katalog game praktikum SD & SMP, serta arsitektur teknis untuk membangun **FisikaSeru**.

## 1. Prinsip Desain UI/UX Ramah Anak

1. **Visual Dulu, Teks Belakangan:** Gunakan ikon ekspresif, animasi sebab-akibat, dan warna kontras. Batasi instruksi maksimal 1–2 kalimat pendek.

2. **Taktil & *Playful*:** Tombol harus terlihat "bisa ditekan" (memiliki efek 3D/bayangan bawah seperti tombol game) dan memberikan respons suara klik yang halus.

3. **Kanvas adalah Raja:** Minimal $75\%$ area layar di ruang praktikum didedikasikan untuk area simulasi interaktif; panel kontrol diletakkan rapi di pinggir atau bawah.

4. **Aman untuk Salah:** Tidak ada suara "tetot" yang kasar saat gagal misi; ganti dengan animasi lucu dan ajakan mencoba lagi (*"Hampir seimbang! Coba geser sedikit ke kiri"*).

## 2. Sistem Desain (*Design System*)

### Palet Warna Utama — Tema "Golden Voyage"

Palet ini memadukan **Deep Ocean Blue** yang kokoh, **Vanilla Cream** yang hangat dan ramah mata untuk latar belajar, serta **Golden Marigold** sebagai aksen energi dan tombol aksi utama.

| Peran | Nama Warna | Kode Hex | Penggunaan di UI |
| :--- | :--- | :--- | :--- |
| **Primary / Frame & Navbar** | *Deep Ocean Blue* | `#1F3B60` | Latar *navbar*, bingkai utama, *header* panel, dan teks utama |
| **Background Utama** | *Vanilla Cream* | `#F5EAD8` | Latar halaman utama, kanvas dasar, dan area kerja yang hangat |
| **Accent / Aksi Utama** | *Golden Marigold* | `#FFC24F` | Tombol utama (*Mulai / Jalankan*), bintang skor, dan sorotan aktif |
| **Surface / Kartu** | *Soft Ivory* | `#FFFBF2` | Kartu benda, daftar misi, dan balon dialog maskot (lebih terang dari *background*) |
| **Panel Gelap / Shadow** | *Midnight Ocean* | `#152842` | Bayangan tombol 3D, *hover* warna biru, dan latar kanvas khusus optik/listrik |
| **Hover / Shadow Kuning** | *Warm Ochre* | `#E09F2D` | Bayangan bawah tombol *Golden Marigold* dan *border* aksen |
| **Border Halus** | *Sandstone* | `#E2D3BC` | Garis tepi kartu benda dan pemisah panel di atas *Vanilla Cream* |
| **Teks Utama** | *Deep Ocean Blue* | `#1F3B60` | Judul, narasi soal, dan angka di atas latar terang (*Cream/Ivory/Marigold*) |
| **Teks di Latar Gelap** | *Vanilla Cream* | `#F5EAD8` | Teks dan ikon di atas latar *Deep Ocean Blue* |

> **Catatan Kontras:** Teks di atas tombol **Golden Marigold (`#FFC24F`)** wajib menggunakan warna gelap (**Deep Ocean Blue `#1F3B60`**) agar keterbacaan tetap tajam.

### Warna Semantik Khusus Kanvas Fisika

Agar konsep sains tetap mudah dibedakan tanpa merusak harmoni palet utama, gunakan warna pendukung yang senada:

* **Vektor Gaya / Panas / Kutub Positif (`+`) / Kutub Utara (`U`):** `#E05A47` (*Terracotta Red*)
* **Air / Dingin / Kutub Negatif (`-`) / Kutub Selatan (`S`):** `#2B7A9B` (*Ocean Teal*)
* **Energi Kinetik / Status Seimbang / Misi Berhasil:** `#2E9B6B` (*Seafoam Green*)
* **Energi Potensial / Cahaya / Listrik:** `#FFC24F` (*Golden Marigold*)
* **Kanvas Khusus Optik & Listrik:** `#152842` (*Midnight Ocean*) — agar berkas cahaya dan pendaran lampu terlihat dramatis.

### Variabel CSS (Siap Pakai di `index.css` / Tailwind)

```css
:root {
  /* Core Palette — Golden Voyage */
  --color-ocean: #1F3B60;
  --color-ocean-dark: #152842;
  --color-marigold: #FFC24F;
  --color-marigold-dark: #E09F2D;
  --color-cream: #F5EAD8;
  --color-ivory: #FFFBF2;
  --color-sandstone: #E2D3BC;

  /* Semantic & Lab Canvas */
  --lab-force: #E05A47;
  --lab-water: #2B7A9B;
  --lab-success: #2E9B6B;
  --lab-energy: #FFC24F;

  /* Typography */
  --text-primary: #1F3B60;
  --text-on-dark: #F5EAD8;
  --text-muted: #526785;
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

## 3. Katalog Game Praktikum (5 SD & 5 SMP)

Setiap game memiliki dua mode (**Mode Bebas / Sandbox** dan **Mode Misi / Tantangan**) serta maskot robot **BOTI** yang memberi petunjuk singkat.

### A. Jenjang SD (Kelas 4–6 / IPAS) — Fokus Visual & Sebab-Akibat

| Nama Game | Konsep Fisika | Mekanik Permainan (*Gameplay*) | Elemen Visual & Seru | 
| ----- | ----- | ----- | ----- | 
| **1. Jungkat-Jungkit & Katrol** | Pesawat sederhana, tuas, keseimbangan | Seret benda sehari-hari (kucing $3\text{ kg}$, semangka $6\text{ kg}$, karung beras $5\text{ kg}$) ke titik meteran papan, atau rangkai 1–3 katrol untuk mengangkat ember sumur. | Indikator sudut $0^\circ$ menyala hijau + konfeti saat seimbang; animasi kucing kaget kalau papan miring tajam. | 
| **2. Tangki Terapung & Tenggelam** | Massa jenis, gaya apung | Cemplungkan kayu, batu, es batu, dan bola besi ke tangki berisi Air Tawar, Minyak, atau Air Garam. Ada fitur membentuk ulang bola plastisin menjadi perahu. | Efek cipratan air (*splash*), gelembung udara naik, dan ketinggian air yang ikut naik sesuai volume benda. | 
| **3. Rangkaian Listrik Mini** | Listrik dinamis, seri & paralel | *Drag-and-drop* baterai, kabel, sakelar, dan bohlam ke papan sirkuit. Tantangan menyalakan 2 lampu secara paralel agar satu mati tidak mematikan lainnya. | Kanvas gelap (`#152842`), pendaran cahaya bohlam makin terang tiap tambah baterai, plus efek kartun berasap jika korsleting. | 
| **4. Teka-Teki Sinar & Cermin** | Sifat cahaya, pemantulan, pembiasan | Putar dan geser cermin datar serta prisma kaca untuk memantulkan sinar senter melewati rintangan hingga mengenai kristal target. | Berkas cahaya *Golden Marigold* terang dan efek spektrum pelangi saat sinar menembus prisma kaca. | 
| **5. Taman Magnet & Kutub** | Magnetisme, kutub U–S, benda magnetis | Dekatkan magnet batang ke berbagai benda (klip besi, sendok kayu, koin, plastik) untuk memilah benda magnetis, serta dorong mobil mainan melewati lintasan hanya dengan gaya tolak-menolak kutub sejenis. | Garis medan magnet melengkung yang bisa dinyalakan/dimatikan, plus animasi "klik-nempel" dan "mental" yang lucu. | 

### B. Jenjang SMP (Kelas 7–9 / IPA) — Fokus Alat Ukur, Vektor & Grafik *Real-Time*

| Nama Game | Konsep Fisika | Mekanik Permainan (*Gameplay*) | Elemen Visual & Alat Ukur | 
| ----- | ----- | ----- | ----- | 
| **1. Lintasan *Roller Coaster*** | Energi kinetik ($E_k$), potensial ($E_p$), gesekan | Siswa menggambar sendiri kontur bukit-lembah atau mengatur ketinggian rel, lalu melepas kereta untuk mencapai garis finis tanpa kehabisan tenaga. | Grafik batang *live* ($E_k$, $E_p$, Panas), *speedometer* kereta, dan tombol ganti gravitasi (Bumi, Bulan, Mars). | 
| **2. Tarik Tambang Gaya** | Hukum Newton, resultan gaya ($\Sigma F$), percepatan | Pasang karakter dengan gaya tarik berbeda ($50\text{ N}$, $100\text{ N}$, $150\text{ N}$) di sisi kiri dan kanan tali, lalu tekan *Mulai* untuk melihat arah gerak gerobak. | Panah vektor gaya merah/biru yang memanjang otomatis, tampilan nilai resultan gaya, dan *stopwatch*. | 
| **3. Lab Gelombang & Bunyi** | Frekuensi ($f$), amplitudo ($A$), panjang gelombang ($\lambda$) | Getarkan tali virtual atau garpu tala sambil menggeser *slider* frekuensi dan amplitudo untuk mencocokkan bentuk gelombang target. | Visualisasi gelombang melintang/longitudinal *real-time* sekaligus bunyi nada asli (via Web Audio API) + penggaris virtual. | 
| **4. Kompor Virtual & Wujud Zat** | Kalor ($Q$), suhu, perubahan wujud | Panaskan es batu atau air di gelas ukur menggunakan pembakar bunsen, lalu amati perubahan fase dari padat $\rightarrow$ cair $\rightarrow$ gas. | Mode *"Kaca Pembesar Molekul"* (partikel bergetar makin cepat saat panas), termometer virtual, dan grafik suhu vs waktu. | 
| **5. Lab Tekanan & Dongkrak Hidrolik** | Tekanan hidrostatis ($P = \rho g h$), Hukum Pascal ($\frac{F_1}{A_1} = \frac{F_2}{A_2}$) | Atur luas penampang piston kecil & besar untuk mengangkat mobil atau gajah di bengkel hidrolik, serta buka keran di berbagai kedalaman tangki untuk mengamati jarak pancaran air. | Manometer (alat ukur tekanan) *drag-and-drop*, animasi aliran fluida biru, dan garis pengukur jarak pancaran air. | 

## 4. Tata Letak Antarmuka (*Wireframe* Tekstual)

### Halaman Ruang Praktikum (Desktop & Tablet Landscape)

```
+-----------------------------------------------------------------------+
| [ < Kembali ]  Lab Jungkat-Jungkit    [ Mode: Bebas | Misi ]  [ 🔊 ]  |
+-----------------------------------------------------------------------+
|  PANEL KIRI (Benda)    |                                              |
|  [🐱 3kg]  [🍉 6kg]    |             AREA KANVAS SIMULASI             |
|  [🪨 10kg] [🌾 5kg]    |               (Matter.js / SVG)              |
|  [🪵 2kg]  [🪣 4kg]    |                                              |
|                        |             [ Benda & Interaksi ]            |
|                        |                                              |
+------------------------+----------------------------------------------+
|  [x] Vektor Gaya  [x] Garis Jarak   [ ▶ JALANKAN ] [ ↺ ULANG ] [ 📋 ] |
+-----------------------------------------------------------------------+
```

## 5. Arsitektur Teknis

### Alur Data & Pemisahan Logika

Untuk menjaga performa tetap di $60\text{ FPS}$, **state UI (React)** dan **loop fisika (Matter.js / Canvas)** harus dipisahkan:

* **React State:** Hanya mengelola hal yang jarang berubah (mode aktif, daftar misi, status tombol *toggle*, modal penjelasan).

* **Physics Engine Ref (`useRef`):** Menjalankan perhitungan posisi, kecepatan, dan tumbukan di dalam `requestAnimationFrame` tanpa memicu *re-render* komponen React setiap *frame*.

* **Event Bridge:** Mesin fisika hanya mengirim *callback* ke React saat peristiwa penting terjadi (misal: *"papan seimbang selama 2 detik"* $\rightarrow$ React memunculkan modal Misi Selesai).

### Struktur Folder Proyek

```
fisikaseru/
├── public/
│   └── sounds/                  # Efek suara (.mp3 / .ogg ringan)
├── src/
│   ├── components/
│   │   ├── ui/                  # Button 3D, Card, Toggle, Modal ramah anak
│   │   ├── layout/              # Navbar, LabShell (kerangka ruang lab)
│   │   └── tools/               # Alat ukur virtual (Ruler, Stopwatch, Thermometer, Manometer)
│   ├── labs/
│   │   ├── sd/
│   │   │   ├── jungkat-jungkit/ # index.tsx, engine.ts, missions.ts
│   │   │   ├── terapung-tenggelam/
│   │   │   ├── rangkaian-listrik/
│   │   │   ├── sinar-cermin/
│   │   │   └── taman-magnet/
│   │   └── smp/
│   │       ├── roller-coaster/
│   │       ├── tarik-tambang/
│   │       ├── gelombang-bunyi/
│   │       ├── kompor-kalor/
│   │       └── tekanan-hidrolik/
│   ├── data/
│   │   └── modules.ts           # Metadata semua modul (judul, jenjang, ikon)
│   ├── hooks/
│   │   ├── useSound.ts          # Pengelola Web Audio API & status mute
│   │   └── useProgress.ts       # Baca/tulis progres bintang di localStorage
│   └── App.tsx
└── package.json
```

## 6. Skema Data Misi (`missions.ts`)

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
    position: number;        // Misal: -2 (2 meter di kiri)
    locked: boolean;         // Tidak bisa dipindahkan siswa
  }>;
  availableItems: string[];  // Benda yang boleh diseret siswa
  winCondition: {
    type: 'balance' | 'float' | 'sink' | 'circuit' | 'target' | 'magnet' | 'pressure';
    tolerance?: number;      // Toleransi sudut kemiringan (derajat)
    holdDurationMs: number;  // Durasi stabil sebelum dinyatakan menang
  };
}
```

## 7. Strategi Optimasi Performa

* **Resolusi Kanvas Adaptif:** Gunakan `window.devicePixelRatio` dengan batas maksimal `2` agar tampilan tajam di layar Retina namun tidak membebani GPU HP murah.

* **Pembersihan Memori (*Cleanup*):** Pastikan `Matter.Engine.clear()` dan `cancelAnimationFrame()` selalu dipanggil saat pengguna keluar dari halaman lab.

* **Aset Ringan:** Gunakan SVG untuk objek benda dan UI; hindari gambar PNG berukuran besar.