import { TankMission } from './physics';

export const TANK_MISSIONS: TankMission[] = [
  {
    id: 'tt-m1',
    level: 1,
    title: 'Misi 1: Es Batu yang Tenggelam?',
    instruction:
      'Es batu ini tenggelam di dalam Minyak Goreng! Ganti jenis cairan di tangki agar Es Batu bisa terapung.',
    hint: 'Es batu punya massa jenis 0,90 kg/L. Pilih cairan yang massa jenisnya lebih besar dari 0,90 kg/L!',
    explanation:
      'Benda akan terapung jika massa jenisnya lebih kecil daripada massa jenis cairan. Air tawar (1,00 kg/L) dan air garam (1,20 kg/L) lebih rapat dari es batu (0,90 kg/L), sehingga es batu mengapung!',
    initialLiquid: 'minyak',
    initialItems: [
      { type: 'es', massKg: 1.8, volumeL: 2.0, locked: true },
    ],
    availableItems: [],
    allowLiquidSwitch: true,
    allowCustomSliders: false,
    holdDurationMs: 2000,
    winType: 'float_ice',
  },
  {
    id: 'tt-m2',
    level: 2,
    title: 'Misi 2: Rahasia Naiknya Air',
    instruction:
      'Volume air awal adalah 20 L. Cemplungkan benda ke tangki Air Tawar hingga tinggi air naik tepat ke 25 L!',
    hint: 'Batu Sungai (2 L) tenggelam penuh, sedangkan Balok Kayu (massa 3 kg) mendesak 3 L air saat terapung. Gabungkan keduanya!',
    explanation:
      'Menurut Hukum Archimedes, volume air yang naik sama dengan volume bagian benda yang tercelup. Batu tenggelam mendesak 2 L dan kayu mengapung mendesak 3 L air, jadi total air naik 5 L menjadi 25 L!',
    prediction: {
      question: 'Saat benda dimasukkan ke tangki, permukaan air akan?',
      options: ['Naik', 'Tetap', 'Turun'],
      answer: 'Naik',
    },
    initialLiquid: 'air',
    initialItems: [],
    availableItems: ['kayu', 'batu', 'es', 'besi'],
    allowLiquidSwitch: false,
    allowCustomSliders: false,
    holdDurationMs: 2000,
    winType: 'target_level_25',
  },
  {
    id: 'tt-m3',
    level: 3,
    title: 'Misi 3: Buat Benda Melayang',
    instruction:
      'Atur slider Massa dan Volume Benda Kustom hingga benda tepat melayang di tengah Air Tawar (ρ = 1,00 kg/L)!',
    hint: 'Benda melayang jika massa (kg) dan volume (L) angkanya sama besar, misalnya 4 kg dan 4 L.',
    explanation:
      'Saat massa jenis benda sama dengan massa jenis cairan (Massa ÷ Volume = 1,00 kg/L), gaya berat dan gaya apung sama kuat sehingga benda melayang tenang di dalam air!',
    prediction: {
      question: 'Jika massa jenis benda sama dengan air (1,00 kg/L), benda akan?',
      options: ['Terapung di Atas', 'Melayang di Tengah', 'Tenggelam ke Dasar'],
      answer: 'Melayang di Tengah',
    },
    initialLiquid: 'air',
    initialItems: [
      { type: 'kustom', massKg: 6.0, volumeL: 4.0, locked: true },
    ],
    availableItems: [],
    allowLiquidSwitch: false,
    allowCustomSliders: true,
    holdDurationMs: 2000,
    winType: 'neutral_custom',
  },
  {
    id: 'tt-m4',
    level: 4,
    title: 'Misi 4: Perahu Plastisin',
    instruction:
      'Plastisin padat ini tenggelam di Air Tawar. Ubah bentuk plastisin menjadi Perahu Berongga agar mengapung!',
    hint: 'Pilih tombol Bentuk Plastisin: Perahu Berongga di panel kiri agar volumenya membesar sehingga massa jenis totalnya lebih kecil dari air.',
    explanation:
      'Massa plastisin tetap 3,2 kg, namun ketika dibentuk berongga seperti perahu, ruang udaranya memperbesar volume terdesak menjadi 5,0 L sehingga massa jenis rata-ratanya turun menjadi 0,64 kg/L (< 1,00 kg/L) dan terapung!',
    prediction: {
      question: 'Jika bola plastisin dibentuk jadi perahu berongga, plastisin akan?',
      options: ['Terapung', 'Tenggelam'],
      answer: 'Terapung',
    },
    initialLiquid: 'air',
    initialItems: [
      { type: 'plastisin', massKg: 3.2, volumeL: 2.0, locked: true },
    ],
    availableItems: [],
    allowLiquidSwitch: false,
    allowCustomSliders: false,
    holdDurationMs: 1800,
    winType: 'float_plastisin',
  },
];
