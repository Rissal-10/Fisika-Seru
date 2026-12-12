# PRD FisikaSeru: Game Praktikum SD & SMP

Dec 12, 2026 · @rissal

## Ringkasan produk

FisikaSeru adalah web praktikum fisika interaktif berisi 10 game: 5 untuk SD (kelas 4–6, IPAS) dan 5 untuk SMP (kelas 7–9, IPA). PRD ini menjabarkan isi tiap game, berdasarkan dokumen desain dan arsitektur FisikaSeru. Contoh misi dan angka berlabel "usulan" adalah tambahan yang perlu disetujui.

| Jenjang | Fokus belajar | Ukuran berhasil bagi siswa |
| --- | --- | --- |
| SD | Visual dan sebab-akibat | Bisa menebak apa yang terjadi saat sesuatu diubah |
| SMP | Alat ukur, vektor, grafik real-time | Bisa membaca data dan menghubungkannya dengan rumus |

## Kebutuhan umum semua game

Semua game memakai kerangka lab yang sama, sehingga siswa cukup belajar cara pakainya sekali.

| ID | Kebutuhan | Kriteria terima |
| --- | --- | --- |
| U-01 | Dua mode: Bebas (sandbox) dan Misi | Bisa ganti mode dari header tanpa memuat ulang halaman |
| U-02 | Maskot BOTI memberi petunjuk | Instruksi maksimal 2 kalimat; petunjuk muncul saat tombol bantuan ditekan |
| U-03 | Kanvas sebagai area utama | Minimal 75% area layar ruang praktikum |
| U-04 | Kontrol dasar | Tombol Jalankan, Ulang, Kembali, serta toggle alat bantu |
| U-05 | Umpan balik gagal yang ramah | Tanpa bunyi kasar; ada animasi lucu dan saran perbaikan |
| U-06 | Umpan balik berhasil | Bunyi chime, lalu penjelasan "Kenapa bisa begitu?" |
| U-07 | Suara dan mute | Tombol Mute/Unmute selalu ada di pojok kanan atas |
| U-08 | Progres | Bintang per misi tersimpan di localStorage |

Alur satu misi:

1. Siswa memilih game dan mode Misi.
2. BOTI menampilkan instruksi singkat.
3. Siswa mengatur benda atau nilai.
4. Siswa menebak hasilnya, lalu menekan Jalankan.
5. Kondisi menang harus bertahan selama durasi yang ditentukan.
6. BOTI membandingkan tebakan dengan hasil.
7. Jika berhasil: penjelasan, bintang, dan tombol misi berikutnya. Jika belum: saran dan ajakan mencoba lagi.

Aturan bintang (usulan): 3 bintang jika selesai tanpa petunjuk dalam 1 percobaan, 2 bintang jika maksimal 3 percobaan, selain itu 1 bintang.

## Game SD (kelas 4–6)

### SD-1 Jungkat-Jungkit & Katrol

**Tujuan belajar:** siswa paham bahwa keseimbangan bergantung pada berat dan jarak, serta katrol membantu mengangkat beban.

- Seret benda ke titik meteran papan: kucing 3 kg, semangka 6 kg, karung beras 5 kg, dan lainnya.
- Rangkai 1–3 katrol untuk mengangkat ember sumur.
- Alat bantu: toggle Vektor Gaya dan Garis Jarak.
- Visual: indikator 0° menyala hijau dan konfeti saat seimbang; kucing kaget saat papan miring tajam.
- Menang: sudut papan dalam batas toleransi dan stabil 2 detik.
- Contoh misi (usulan): kucing 3 kg ada di 2 m kiri. Letakkan semangka 6 kg agar seimbang (jawaban: 1 m kanan).

### SD-2 Tangki Terapung & Tenggelam

**Tujuan belajar:** benda terapung atau tenggelam ditentukan massa jenis benda dibanding cairannya.

- Cemplungkan kayu, batu, es batu, dan bola besi.
- Pilih cairan: Air Tawar, Minyak, atau Air Garam.
- Bentuk ulang bola plastisin menjadi perahu.
- Visual: cipratan, gelembung, dan permukaan air naik sesuai volume benda yang tercelup.
- Menang: benda target terapung atau tenggelam secara stabil.
- Contoh misi (usulan): buat plastisin yang tadinya tenggelam menjadi terapung.

### SD-3 Rangkaian Listrik Mini

**Tujuan belajar:** membedakan rangkaian seri dan paralel.

- Drag-and-drop baterai, kabel, sakelar, dan bohlam ke papan sirkuit.
- Bohlam makin terang saat baterai seri ditambah.
- Korsleting memunculkan asap kartun dan saran perbaikan.
- Visual: kanvas gelap #152842 dengan pendaran cahaya.
- Menang: rangkaian memenuhi syarat misi.
- Contoh misi (usulan): nyalakan 2 lampu; saat satu dilepas, lampu lain tetap menyala.

### SD-4 Teka-Teki Sinar & Cermin

**Tujuan belajar:** cahaya merambat lurus, dapat dipantulkan dan dibiaskan.

- Putar dan geser cermin datar serta prisma kaca.
- Arahkan sinar senter melewati rintangan ke kristal target.
- Sudut pantul selalu sama dengan sudut datang.
- Visual: berkas sinar kuning; spektrum pelangi saat menembus prisma.
- Menang: sinar mengenai kristal target secara stabil.
- Contoh misi (usulan): kenai 1 kristal di balik tembok memakai 2 cermin.

### SD-5 Taman Magnet & Kutub

**Tujuan belajar:** mengenali benda magnetis serta sifat tarik dan tolak kutub.

- Dekatkan magnet batang ke klip besi, sendok kayu, koin, dan plastik.
- Dorong mobil mainan di lintasan hanya dengan tolakan kutub sejenis.
- Toggle garis medan magnet.
- Visual: animasi "klik-nempel" dan "mental".
- Menang: semua benda terpilah benar, atau mobil sampai garis finis.
- Catatan konten: bahan koin harus disebut, karena tidak semua koin logam ditarik magnet.

## Game SMP (kelas 7–9)

### SMP-1 Lintasan Roller Coaster

**Tujuan belajar:** energi potensial berubah menjadi energi kinetik, dan gesekan mengubah sebagian energi menjadi panas.

- Gambar kontur bukit-lembah atau atur ketinggian rel, lalu lepaskan kereta.
- Pilih gravitasi: Bumi 9,8 m/s², Bulan 1,6 m/s², Mars 3,7 m/s².
- Alat ukur: grafik batang Ek, Ep, dan Panas secara live, serta speedometer.
- Menang: kereta mencapai garis finis.
- Contoh misi (usulan): capai finis melewati bukit kedua dengan gesekan aktif.
- Catatan fisika: dengan model gesekan koefisien tetap, ganti gravitasi mengubah kecepatan dan waktu, bukan bisa-tidaknya mencapai finis.

### SMP-2 Tarik Tambang Gaya

**Tujuan belajar:** resultan gaya menentukan arah dan percepatan gerak (ΣF = m·a).

- Pasang karakter 50 N, 100 N, atau 150 N di sisi kiri dan kanan, lalu tekan Mulai.
- Alat ukur: panah vektor merah/biru, nilai resultan gaya, dan stopwatch.
- Massa gerobak harus ditampilkan agar percepatan bisa dihitung (usulan: 50 kg).
- Menang: gerobak mencapai target, atau diam saat resultan 0 N.
- Contoh misi (usulan): kiri 150 N, buat gerobak diam dengan 2 karakter di kanan (100 N + 50 N).

### SMP-3 Lab Gelombang & Bunyi

**Tujuan belajar:** memahami frekuensi, amplitudo, dan panjang gelombang.

- Getarkan tali virtual atau garpu tala.
- Geser slider frekuensi dan amplitudo sampai cocok dengan gelombang target.
- Panjang gelombang dihitung dari λ = v/f, dengan v tetap untuk satu medium.
- Alat ukur: tampilan transversal dan longitudinal, penggaris virtual, nada asli lewat Web Audio API.
- Menang: bentuk gelombang cocok dengan target dalam batas toleransi.
- Contoh misi (usulan): buat nada lebih tinggi tetapi tidak lebih keras.

### SMP-4 Kompor Virtual & Wujud Zat

**Tujuan belajar:** kalor menaikkan suhu atau mengubah wujud zat.

- Panaskan es atau air di gelas ukur dengan pembakar bunsen.
- Alat ukur: termometer virtual dan grafik suhu terhadap waktu.
- Mode Kaca Pembesar Molekul: partikel bergetar makin cepat saat panas.
- Grafik harus datar di 0 °C saat melebur dan di 100 °C saat mendidih (tekanan 1 atm).
- Menang: mencapai wujud atau suhu target.
- Contoh misi (usulan): ubah es menjadi air 50 °C, lalu matikan api tepat waktu.

### SMP-5 Lab Tekanan & Dongkrak Hidrolik

**Tujuan belajar:** tekanan hidrostatis (P = ρ·g·h) dan Hukum Pascal (F1/A1 = F2/A2).

- Atur luas piston kecil dan besar untuk mengangkat mobil atau gajah.
- Buka keran di berbagai kedalaman tangki dan amati jarak pancaran.
- Alat ukur: manometer drag-and-drop dan garis pengukur jarak.
- Menang: beban terangkat, atau pancaran mengenai target.
- Contoh misi (usulan): angkat mobil 10.000 N dengan gaya 500 N (perbandingan luas 20 : 1).
- Catatan fisika: tekanan makin besar di lubang yang lebih dalam, tetapi pancaran belum tentu paling jauh. Jika tangki berdiri di lantai, jarak terjauh ada di lubang setengah tinggi air.

## Fitur tambahan

Enam fitur ini memperkuat pemahaman, akses, dan minat siswa di semua game. Fase dan rincian di bawah masih usulan.

| ID | Fitur | Kriteria terima | Fase |
| --- | --- | --- | --- |
| F-01 | Tebak dulu, baru jalankan | Siswa memilih 1 tebakan sebelum Jalankan; BOTI membandingkannya dengan hasil. Tebakan salah tidak mengurangi bintang | 1 |
| F-02 | Mode Guru ringan | Guru membagikan link ke misi tertentu; siswa menampilkan kartu hasil berisi bintang dan jumlah percobaan. Tanpa login | 3 |
| F-03 | Bisa dipakai offline (PWA) | Setelah dibuka sekali dengan internet, semua game yang sudah dirilis, suara, dan font jalan tanpa koneksi | 1 |
| F-04 | Tombol Bacakan | Instruksi, petunjuk, dan penjelasan dibacakan dalam bahasa Indonesia; ikut tombol Mute. Disembunyikan jika perangkat tidak punya suara Indonesia | 2 |
| F-05 | Buku catatan lab (SMP) | Data percobaan masuk ke tabel lalu menjadi grafik; minimal 5 baris per percobaan | 2 |
| F-06 | Koleksi stiker BOTI | 1 stiker untuk tiap game yang semua misinya tamat; total 10 stiker, tersimpan di perangkat | 2 |

### Pertanyaan tebakan per game

| Game | Pertanyaan sebelum Jalankan | Catatan buku lab |
| --- | --- | --- |
| SD-1 Jungkat-Jungkit | Papan miring ke kiri, ke kanan, atau seimbang? |  |
| SD-2 Terapung | Benda ini terapung atau tenggelam? |  |
| SD-3 Listrik | Lampu mana yang akan menyala? |  |
| SD-4 Cermin | Sinar akan mengenai kristal atau meleset? |  |
| SD-5 Magnet | Benda ini ditarik, ditolak, atau diam? |  |
| SMP-1 Roller Coaster | Kereta sampai finis atau tidak? | Tinggi awal vs kecepatan |
| SMP-2 Tarik Tambang | Gerobak bergerak ke mana? | Resultan gaya vs percepatan |
| SMP-3 Gelombang | Jika frekuensi naik, panjang gelombang jadi bagaimana? | Frekuensi vs panjang gelombang |
| SMP-4 Kompor | Suhu naik terus atau berhenti sebentar? | Waktu vs suhu |
| SMP-5 Hidrolik | Lubang mana yang memancar paling jauh? | Kedalaman vs jarak pancaran |

Mode Guru tanpa backend tidak bisa mencegah hasil dipalsukan, jadi kartu hasil bukan untuk penilaian resmi. Leaderboard ditunda, karena berisiko mendorong kecepatan dibanding pemahaman dan butuh data akun.

## Kebutuhan teknis, rilis, dan pertanyaan terbuka

**Non-fungsional**

- Simulasi berjalan 60 FPS; loop fisika (Matter.js/Canvas) terpisah dari state React.
- devicePixelRatio dibatasi maksimal 2 agar ringan di HP murah.
- Matter.Engine.clear() dan cancelAnimationFrame() dipanggil saat keluar dari lab.
- Aset benda dan UI memakai SVG.
- Tampilan mengikuti tema Golden Voyage; teks di tombol Marigold berwarna Deep Ocean Blue.
- Misi didefinisikan deklaratif di missions.ts, tanpa mengubah mesin fisika.

**Prioritas rilis (usulan)**

| Fase | Game | Alasan |
| --- | --- | --- |
| 1 (MVP) | SD-1, SD-2, SMP-2 | Mekanik relatif sederhana untuk menguji kerangka lab |
| 2 | SD-5, SMP-1, SMP-4 | Menambah medan magnet, grafik energi, dan grafik suhu |
| 3 | SD-3, SD-4, SMP-3, SMP-5 | Butuh mesin khusus: sirkuit, sinar, audio, fluida |

**Pertanyaan terbuka**

- [ ] Tipe winCondition saat ini belum mencakup katrol, roller coaster, tarik tambang, gelombang, dan wujud zat. Tambah tipe baru atau perluas tipe target?
- [ ] Skema initialObjects hanya punya satu posisi. Bagaimana menyimpan sirkuit, cermin, dan rel?
- [ ] Berapa jumlah misi per game saat rilis pertama? Usulan: 5.
- [ ] Perangkat utama siswa HP atau tablet/desktop? Wireframe baru mencakup desktop dan tablet landscape.
- [ ] Apa target keberhasilan produk? Usulan: 70% siswa menyelesaikan minimal 3 misi per sesi.
- [ ] Skema misi perlu field untuk pilihan tebakan dan jawabannya. Disetujui?
- [ ] Bagaimana mengukur target keberhasilan jika tanpa backend dan sering offline?
