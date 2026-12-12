import { GradeLevel, ModuleId } from '../types/lab';

export interface ExamChallengeItem {
  num: number;
  code: string; // e.g. 'T1'
  moduleId: ModuleId;
  missionIdx: number;
  missionId: string;
  level: GradeLevel;
  topic: string;
  title: string;
  prompt: string;
}

export interface ExamQuestionItem {
  num: number;
  code: string; // e.g. 'PG1'
  level: GradeLevel;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export const EXAM_CHALLENGES: ExamChallengeItem[] = [
  {
    num: 1,
    code: 'T1',
    moduleId: 'jungkat-jungkit',
    missionIdx: 0,
    missionId: 'jj-m1',
    level: 'SD',
    topic: 'Jungkat-Jungkit & Torsi',
    title: 'Seimbangkan Semangka',
    prompt: 'Seimbangkan jungkat-jungkit melawan semangka 6 kg menggunakan beban yang tersedia.',
  },
  {
    num: 2,
    code: 'T2',
    moduleId: 'jungkat-jungkit',
    missionIdx: 3,
    missionId: 'jj-m4',
    level: 'SD',
    topic: 'Katrol',
    title: 'Angkat Ember Sumur',
    prompt: 'Gunakan sistem katrol agar gaya angkat ember sumur menjadi jauh lebih ringan.',
  },
  {
    num: 3,
    code: 'T3',
    moduleId: 'terapung-tenggelam',
    missionIdx: 0,
    missionId: 'tt-m1',
    level: 'SD',
    topic: 'Massa Jenis & Archimedes',
    title: 'Es Batu di Minyak',
    prompt: 'Uji apakah es batu terapung atau tenggelam pada cairan yang tepat sesuai target.',
  },
  {
    num: 4,
    code: 'T4',
    moduleId: 'terapung-tenggelam',
    missionIdx: 2,
    missionId: 'tt-m3',
    level: 'SD',
    topic: 'Massa Jenis & Archimedes',
    title: 'Buat Benda Melayang',
    prompt: 'Atur massa dan volume benda hingga massa jenisnya sama dengan cairan agar melayang.',
  },
  {
    num: 5,
    code: 'T5',
    moduleId: 'rangkaian-listrik',
    missionIdx: 0,
    missionId: 'rl-m1',
    level: 'SD',
    topic: 'Rangkaian Listrik',
    title: 'Nyalakan Bohlam Pertama',
    prompt: 'Rangkai baterai, sakelar, dan bohlam menjadi rangkaian tertutup yang menyala.',
  },
  {
    num: 6,
    code: 'T6',
    moduleId: 'sinar-cermin',
    missionIdx: 0,
    missionId: 'sc-m1',
    level: 'SD',
    topic: 'Pemantulan Cahaya',
    title: 'Pantulan Pertama Cermin',
    prompt: 'Putar cermin datar agar berkas cahaya senter memantul tepat mengenai kristal target.',
  },
  {
    num: 7,
    code: 'T7',
    moduleId: 'magnet-kutub',
    missionIdx: 1,
    missionId: 'mg-m2',
    level: 'SD',
    topic: 'Kemagnetan',
    title: 'Tolakan Kutub Dorong Mobil',
    prompt: 'Manfaatkan gaya tolak kutub magnet sejenis untuk mendorong mobil mainan ke garis finis.',
  },
  {
    num: 8,
    code: 'T8',
    moduleId: 'roller-coaster',
    missionIdx: 0,
    missionId: 'rc-m1',
    level: 'SMP',
    topic: 'Energi Mekanik',
    title: 'Roller Coaster dengan Gesekan',
    prompt: 'Rancang tinggi bukit dan lintasan agar kereta mencapai finis meski ada gaya gesek.',
  },
  {
    num: 9,
    code: 'T9',
    moduleId: 'tarik-tambang',
    missionIdx: 0,
    missionId: 'ttg-m1',
    level: 'SMP',
    topic: 'Resultan Gaya',
    title: 'Seimbangkan Gerobak (ΣF = 0)',
    prompt: 'Pasang penarik di kedua sisi sehingga resultan gaya pada gerobak tepat nol Newton.',
  },
  {
    num: 10,
    code: 'T10',
    moduleId: 'tarik-tambang',
    missionIdx: 1,
    missionId: 'ttg-m2',
    level: 'SMP',
    topic: 'Hukum II Newton',
    title: 'Kalahkan Tim Merah',
    prompt: 'Atur gaya tim biru agar menghasilkan resultan gaya ke kanan mengalahkan tim merah.',
  },
  {
    num: 11,
    code: 'T11',
    moduleId: 'gelombang-bunyi',
    missionIdx: 2,
    missionId: 'gb-m3',
    level: 'SMP',
    topic: 'Gelombang & Bunyi',
    title: 'Panjang Gelombang λ = 1,00 m',
    prompt: 'Atur frekuensi gelombang sesuai cepat rambat agar panjang gelombang tepat 1,00 meter.',
  },
  {
    num: 12,
    code: 'T12',
    moduleId: 'kompor-wujud-zat',
    missionIdx: 1,
    missionId: 'kw-m2',
    level: 'SMP',
    topic: 'Kalor & Suhu',
    title: 'Air Hangat 50 °C',
    prompt: 'Panaskan air hingga mendekati 50 °C lalu matikan kompor pada suhu yang diminta.',
  },
  {
    num: 13,
    code: 'T13',
    moduleId: 'tekanan-hidrolik',
    missionIdx: 0,
    missionId: 'th-m1',
    level: 'SMP',
    topic: 'Hukum Pascal',
    title: 'Angkat Mobil 10.000 N',
    prompt: 'Gunakan perbandingan luas penampang dongkrak hidrolik untuk mengangkat mobil.',
  },
];

export const EXAM_QUESTIONS: ExamQuestionItem[] = [
  {
    num: 1,
    code: 'PG1',
    level: 'SD',
    topic: 'Jungkat-Jungkit & Torsi',
    question:
      'Agar jungkat-jungkit seimbang, beban 6 kg di jarak 1 m dari titik tumpu dapat diimbangi dengan beban 3 kg di sisi lain pada jarak...',
    options: ['0,5 m', '1 m', '2 m', '3 m'],
    correctIndex: 2,
  },
  {
    num: 2,
    code: 'PG2',
    level: 'SD',
    topic: 'Katrol',
    question:
      'Jika kita menggunakan sistem 2 katrol untuk mengangkat ember air 12 kg, gaya tarik yang dibutuhkan dibanding 1 katrol menjadi...',
    options: ['Dua kali lebih berat', 'Setengah kali lebih ringan', 'Tetap sama', 'Nol Newton'],
    correctIndex: 1,
  },
  {
    num: 3,
    code: 'PG3',
    level: 'SD',
    topic: 'Massa Jenis & Archimedes',
    question:
      'Sebuah balok kayu memiliki massa jenis 0,6 g/cm³. Jika dimasukkan ke air tawar (1,0 g/cm³), balok akan...',
    options: ['Tenggelam ke dasar', 'Melayang di tengah', 'Terapung di permukaan', 'Larut dalam air'],
    correctIndex: 2,
  },
  {
    num: 4,
    code: 'PG4',
    level: 'SD',
    topic: 'Massa Jenis & Archimedes',
    question:
      'Mengapa perahu dari plastisin dapat mengapung sedangkan gumpalan plastisin bulat dengan massa sama tenggelam?',
    options: [
      'Massa plastisin berubah menjadi ringan',
      'Bentuk perahu memperbesar volume air yang dipindahkan',
      'Air menjadi lebih kental saat disentuh perahu',
      'Gravitasi tidak bekerja pada benda cekung',
    ],
    correctIndex: 1,
  },
  {
    num: 5,
    code: 'PG5',
    level: 'SD',
    topic: 'Rangkaian Listrik',
    question:
      'Pada rangkaian paralel dua lampu, jika salah satu lampu dilepas atau putus, maka lampu lainnya akan...',
    options: ['Ikut padam', 'Tetap menyala', 'Meledak', 'Berkedip lalu mati'],
    correctIndex: 1,
  },
  {
    num: 6,
    code: 'PG6',
    level: 'SD',
    topic: 'Pemantulan Cahaya',
    question:
      'Menurut hukum pemantulan cahaya pada cermin datar, jika sudut datang sinar 35°, maka besar sudut pantulnya adalah...',
    options: ['17,5°', '35°', '55°', '70°'],
    correctIndex: 1,
  },
  {
    num: 7,
    code: 'PG7',
    level: 'SD',
    topic: 'Kemagnetan',
    question:
      'Dua kutub magnet yang sejenis (misalnya Utara bertemu Utara) jika didekatkan akan...',
    options: ['Tarik-menarik kuat', 'Tolak-menolak', 'Menjadi tidak bermagnet', 'Menghasilkan listrik statis'],
    correctIndex: 1,
  },
  {
    num: 8,
    code: 'PG8',
    level: 'SMP',
    topic: 'Energi Mekanik',
    question:
      'Saat kereta roller coaster meluncur turun dari puncak tertinggi ke dasar lembah (tanpa gesekan), energi potensial berubah menjadi...',
    options: ['Energi kinetik', 'Energi kimia', 'Energi nuklir', 'Energi bunyi saja'],
    correctIndex: 0,
  },
  {
    num: 9,
    code: 'PG9',
    level: 'SMP',
    topic: 'Resultan Gaya',
    question:
      'Tim kiri menarik gerobak dengan gaya 150 N dan tim kanan menarik dengan gaya 250 N. Besar dan arah resultan gayanya adalah...',
    options: ['400 N ke kanan', '100 N ke kiri', '100 N ke kanan', '0 N (diam)'],
    correctIndex: 2,
  },
  {
    num: 10,
    code: 'PG10',
    level: 'SMP',
    topic: 'Hukum II Newton',
    question:
      'Sebuah gerobak bermassa 50 kg mendapat resultan gaya 100 N. Menurut Hukum II Newton (a = F/m), percepatan gerobak adalah...',
    options: ['0,5 m/s²', '2,0 m/s²', '50 m/s²', '5000 m/s²'],
    correctIndex: 1,
  },
  {
    num: 11,
    code: 'PG11',
    level: 'SMP',
    topic: 'Gelombang & Bunyi',
    question:
      'Jika cepat rambat bunyi di udara 340 m/s dan frekuensinya 170 Hz, panjang gelombang bunyi tersebut (λ = v/f) adalah...',
    options: ['0,5 m', '2,0 m', '170 m', '510 m'],
    correctIndex: 1,
  },
  {
    num: 12,
    code: 'PG12',
    level: 'SMP',
    topic: 'Gelombang & Bunyi',
    question:
      'Besaran gelombang bunyi yang menentukan keras atau pelannya suara yang terdengar adalah...',
    options: ['Amplitudo', 'Frekuensi', 'Panjang gelombang', 'Cepat rambat'],
    correctIndex: 0,
  },
  {
    num: 13,
    code: 'PG13',
    level: 'SMP',
    topic: 'Kalor & Perubahan Wujud',
    question:
      'Saat es 0 °C dipanaskan dan sedang melebur menjadi air, suhu pada termometer terlihat tetap 0 °C karena kalor digunakan untuk...',
    options: [
      'Menghilangkan massa es',
      'Mengubah wujud padat menjadi cair',
      'Mendinginkan kompor',
      'Menaikkan tekanan udara',
    ],
    correctIndex: 1,
  },
  {
    num: 14,
    code: 'PG14',
    level: 'SMP',
    topic: 'Hukum Pascal',
    question:
      'Pada dongkrak hidrolik dengan luas penampang kecil 10 cm² dan penampang besar 200 cm², gaya 50 N pada piston kecil mampu mengangkat beban seberat...',
    options: ['100 N', '250 N', '1.000 N', '10.000 N'],
    correctIndex: 2,
  },
  {
    num: 15,
    code: 'PG15',
    level: 'SMP',
    topic: 'Tekanan Hidrostatis',
    question:
      'Pada tangki air penuh yang memiliki tiga lubang keran di ketinggian berbeda, pancaran air paling jauh berasal dari lubang yang...',
    options: ['Paling atas dekat permukaan', 'Di tengah-tengah tangki', 'Paling bawah dekat dasar', 'Semuanya memancar sama jauh'],
    correctIndex: 2,
  },
];

export function getChallengeByNum(num: number): ExamChallengeItem | undefined {
  return EXAM_CHALLENGES.find((c) => c.num === num);
}

export function getQuestionByNum(num: number): ExamQuestionItem | undefined {
  return EXAM_QUESTIONS.find((q) => q.num === num);
}
