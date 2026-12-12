import { SeesawMission } from './physics';

export const SEESAW_MISSIONS: SeesawMission[] = [
  {
    id: 'jj-m1',
    level: 1,
    title: 'Misi 1: Seimbangkan Semangka',
    instruction:
      'Ada semangka 5 kg di jarak 2 m kiri. Taruh semangka 5 kg di sisi kanan agar papan seimbang selama 2 detik!',
    hint: 'Kalau beratnya sama (5 kg), jaraknya dari titik tengah juga harus sama di sisi berlawanan.',
    explanation:
      'Dua benda dengan berat yang sama akan seimbang jika diletakkan pada jarak yang sama dari titik tumpu (5 kg × 2 m = 5 kg × 2 m).',
    initialObjects: [
      { type: 'semangka', mass: 5, position: -2, locked: true },
    ],
    availableItems: ['semangka'],
    maxMovesForThreeStars: 1,
    winCondition: {
      type: 'balance',
      tolerance: 2.0,
      holdDurationMs: 2000,
      requireStudentItem: true,
    },
  },
  {
    id: 'jj-m2',
    level: 2,
    title: 'Misi 2: Mengalahkan Karung Beras',
    instruction:
      'Karung beras 10 kg duduk di jarak 1 m kiri. Gunakan 1 semangka 5 kg di sisi kanan untuk menyeimbangkannya!',
    hint: 'Benda yang lebih ringan (5 kg) perlu diletakkan dua kali lebih jauh dari titik tumpu.',
    explanation:
      'Benda ringan bisa mengimbangi benda berat asalkan jaraknya lebih jauh! Torsi kiri 10 kg × 1 m = 10, seimbang dengan 5 kg × 2 m = 10 di kanan.',
    initialObjects: [
      { type: 'beras', mass: 10, position: -1, locked: true },
    ],
    availableItems: ['semangka'],
    maxMovesForThreeStars: 1,
    winCondition: {
      type: 'balance',
      tolerance: 2.0,
      holdDurationMs: 2000,
      requireStudentItem: true,
    },
  },
  {
    id: 'jj-m3',
    level: 3,
    title: 'Misi 3: Rahasia Kotak Misteri',
    instruction:
      'Berapa berat Kotak Misteri di 2 m kiri? Seimbangkan papan memakai Kucing (2 kg) untuk mengetahuinya!',
    hint: 'Coba taruh Kucing 2 kg di titik paling ujung (4 m kanan) dan lihat apakah langsung seimbang.',
    explanation:
      'Kucing 2 kg di jarak 4 m menghasilkan momen gaya 2 × 4 = 8. Karena seimbang dengan Kotak Misteri di jarak 2 m, berarti berat Kotak Misteri adalah 4 kg!',
    initialObjects: [
      { type: 'misteri', mass: 4, position: -2, locked: true },
    ],
    availableItems: ['kucing', 'semangka'],
    maxMovesForThreeStars: 2,
    winCondition: {
      type: 'balance',
      tolerance: 2.0,
      holdDurationMs: 2000,
      requireStudentItem: true,
    },
  },
  {
    id: 'jj-m4',
    level: 4,
    title: 'Misi 4: Angkat Ember Sumur',
    instruction:
      'Ember sumur seberat 120 N terlalu berat ditarik langsung! Rangkai minimal 2 katrol lalu angkat ember hingga ke atas sumur.',
    hint: 'Pilih 2 Katrol atau 3 Katrol agar gaya tarik berkurang separuh atau sepertiganya, lalu klik Angkat Ember!',
    explanation:
      'Katrol majemuk membagi berat beban ke beberapa utas tali. Dengan 2 katrol gaya tarik menjadi 1/2 kali berat, dan dengan 3 katrol menjadi 1/3 kali berat!',
    prediction: {
      question: 'Jika jumlah katrol ditambah (1 menjadi 3), gaya tarik tali jadi?',
      options: ['Makin Ringan', 'Tetap', 'Makin Berat'],
      answer: 'Makin Ringan',
    },
    subLab: 'katrol',
    initialObjects: [],
    availableItems: [],
    maxMovesForThreeStars: 2,
    winCondition: {
      type: 'pulley_lift',
      tolerance: 0,
      holdDurationMs: 500,
      minPulleys: 2,
    },
  },
];
