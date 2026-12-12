import { LabModuleMeta } from '../types/lab';
import imgGelombangBunyi from '../assets/images/modul_gelombang_bunyi_1797064232711.webp';
import imgJungkatJungkit from '../assets/images/modul_jungkat_jungkit_1797058739843.webp';
import imgKomporWujudZat from '../assets/images/modul_kompor_wujud_zat_1797064233918.webp';
import imgMagnetKutub from '../assets/images/modul_magnet_kutub_1797064232398.webp';
import imgRollerCoaster from '../assets/images/modul_roller_coaster_1797064232487.webp';
import imgTarikTambang from '../assets/images/modul_tarik_tambang_1797064234874.webp';
import imgTekananHidrolik from '../assets/images/modul_tekanan_hidrolik_1797064233819.webp';
import imgTerapungTenggelam from '../assets/images/modul_terapung_tenggelam_1797058742641.webp';

export const LAB_MODULES: LabModuleMeta[] = [
  {
    id: 'jungkat-jungkit',
    code: 'SD-1',
    title: 'Lab Jungkat-Jungkit & Katrol',
    shortTitle: 'Jungkat-Jungkit & Katrol',
    description:
      'Seimbangkan kucing dan semangka di papan kayu, lalu coba angkat ember sumur menggunakan 1 sampai 3 katrol!',
    concept: 'Pesawat Sederhana & Torsi',
    levels: ['SD'],
    gradeLabel: 'SD · Kelas 4–6',
    image: imgJungkatJungkit,
    missionCount: 4,
    maxStars: 12,
  },
  {
    id: 'terapung-tenggelam',
    code: 'SD-2',
    title: 'Lab Tangki Terapung & Tenggelam',
    shortTitle: 'Terapung & Tenggelam',
    description:
      'Cemplungkan benda ke air tawar, minyak, atau air garam, dan bentuk ulang bola plastisin menjadi perahu agar mengapung!',
    concept: 'Massa Jenis & Archimedes',
    levels: ['SD'],
    gradeLabel: 'SD · Kelas 4–6',
    image: imgTerapungTenggelam,
    missionCount: 4,
    maxStars: 12,
  },
  {
    id: 'rangkaian-listrik',
    code: 'SD-3',
    title: 'Lab Rangkaian Listrik Mini',
    shortTitle: 'Rangkaian Listrik',
    description:
      'Rangkai baterai, sakelar, dan bohlam secara seri atau paralel. Amati nyala lampu dan hindari korsleting!',
    concept: 'Listrik Seri & Paralel',
    levels: ['SD'],
    gradeLabel: 'SD · Kelas 4–6',
    missionCount: 3,
    maxStars: 9,
  },
  {
    id: 'sinar-cermin',
    code: 'SD-4',
    title: 'Teka-Teki Sinar & Cermin',
    shortTitle: 'Sinar & Cermin',
    description:
      'Putar cermin datar dan prisma kaca untuk memantulkan sinar senter hingga mengenai kristal target atau membentuk pelangi.',
    concept: 'Pemantulan & Pembiasan Cahaya',
    levels: ['SD'],
    gradeLabel: 'SD · Kelas 4–6',
    missionCount: 3,
    maxStars: 9,
  },
  {
    id: 'magnet-kutub',
    code: 'SD-5',
    title: 'Taman Magnet & Kutub',
    shortTitle: 'Magnet & Kutub',
    description:
      'Uji benda magnetis dan non-magnetis, lihat garis medan magnet, serta dorong mobil mainan dengan tolakan kutub sejenis!',
    concept: 'Kemagnetan & Kutub',
    levels: ['SD'],
    gradeLabel: 'SD · Kelas 4–6',
    image: imgMagnetKutub,
    missionCount: 3,
    maxStars: 9,
  },
  {
    id: 'roller-coaster',
    code: 'SMP-1',
    title: 'Lintasan Roller Coaster',
    shortTitle: 'Roller Coaster',
    description:
      'Atur bukit dan lembah lintasan, pilih gravitasi planet, lalu amati perubahan energi potensial, kinetik, dan panas!',
    concept: 'Kekekalan Energi Mekanik',
    levels: ['SMP'],
    gradeLabel: 'SMP · Kelas 7–9',
    image: imgRollerCoaster,
    missionCount: 3,
    maxStars: 9,
  },
  {
    id: 'tarik-tambang',
    code: 'SMP-2',
    title: 'Tarik Tambang Gaya',
    shortTitle: 'Tarik Tambang',
    description:
      'Pasang penarik 50 N, 100 N, hingga 150 N di kiri dan kanan gerobak 50 kg untuk menghitung resultan gaya dan percepatan.',
    concept: 'Hukum Newton & Resultan Gaya',
    levels: ['SMP'],
    gradeLabel: 'SMP · Kelas 7–9',
    image: imgTarikTambang,
    missionCount: 3,
    maxStars: 9,
  },
  {
    id: 'gelombang-bunyi',
    code: 'SMP-3',
    title: 'Lab Gelombang & Bunyi',
    shortTitle: 'Gelombang & Bunyi',
    description:
      'Ubah frekuensi dan amplitudo gelombang transversal maupun longitudinal, ukur panjang gelombang λ = v/f, dan dengarkan nadanya.',
    concept: 'Getaran, Gelombang & Bunyi',
    levels: ['SMP'],
    gradeLabel: 'SMP · Kelas 7–9',
    image: imgGelombangBunyi,
    missionCount: 3,
    maxStars: 9,
  },
  {
    id: 'kompor-wujud-zat',
    code: 'SMP-4',
    title: 'Kompor Virtual & Wujud Zat',
    shortTitle: 'Kompor & Wujud Zat',
    description:
      'Panaskan es hingga mendidih di grafik suhu-waktu nyata, amati titik datar 0 °C dan 100 °C, serta intip gerak molekulnya!',
    concept: 'Kalor & Perubahan Wujud',
    levels: ['SMP'],
    gradeLabel: 'SMP · Kelas 7–9',
    image: imgKomporWujudZat,
    missionCount: 3,
    maxStars: 9,
  },
  {
    id: 'tekanan-hidrolik',
    code: 'SMP-5',
    title: 'Lab Tekanan & Dongkrak Hidrolik',
    shortTitle: 'Tekanan & Hidrolik',
    description:
      'Gunakan Hukum Pascal untuk mengangkat mobil dan gajah, serta uji pancaran keran dan manometer tekanan hidrostatis.',
    concept: 'Hukum Pascal & Hidrostatika',
    levels: ['SMP'],
    gradeLabel: 'SMP · Kelas 7–9',
    image: imgTekananHidrolik,
    missionCount: 3,
    maxStars: 9,
  },
];
