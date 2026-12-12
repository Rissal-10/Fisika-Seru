import {
  EXAM_CHALLENGES,
  EXAM_QUESTIONS,
  getChallengeByNum,
  getQuestionByNum,
} from '../data/examBank';

export const TEACHER_USERNAME = 'rizaldhani';
export const TEACHER_INITIAL_PASS = '123456';

export const MIN_CHALLENGES = 3;
export const MAX_CHALLENGES = 5;
export const REQUIRED_MC_QUESTIONS = 5;

export interface ExamConfig {
  sessionId: string;
  challengeNums: number[];
  questionNums: number[];
}

export interface ExamResultPayload {
  v: 1;
  sid: string;
  nama: string;
  kelas: string;
  nilai: number;
  simNilai: number;
  pgNilai: number;
  percobaan: number;
  salah: string[];
  waktu: string;
}

export interface StudentExamDraft {
  code: string;
  sessionId: string;
  challengeNums: number[];
  questionNums: number[];
  studentName: string;
  studentClass: string;
  identitySubmitted: boolean;
  completedChallenges: Record<number, boolean>;
  challengeAttempts: Record<number, number>;
  mcAnswers: Record<number, number>; // questionNum -> selected option index 0..3
  submittedResult: ExamResultPayload | null;
  updatedAt: string;
}

export interface TeacherExamSession {
  id: string; // same as sessionId
  title: string;
  code: string;
  challengeNums: number[];
  questionNums: number[];
  createdAt: string;
  results: ExamResultPayload[];
}

export type ScanValidationResult =
  | { ok: true; result: ExamResultPayload }
  | {
      ok: false;
      reason: 'invalid-format' | 'wrong-session' | 'duplicate-student';
      message: string;
    };

export interface WrongItemStat {
  code: string;
  label: string;
  type: 'Simulasi' | 'Pilihan Ganda';
  wrongCount: number;
  totalStudents: number;
}

const SESSION_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateSessionId(length = 6): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    const idx = Math.floor(Math.random() * SESSION_ALPHABET.length);
    out += SESSION_ALPHABET[idx];
  }
  return out;
}

export function validateExamSelection(
  challengeNums: number[],
  questionNums: number[],
): { valid: boolean; error?: string } {
  const uniqueChallenges = Array.from(new Set(challengeNums));
  const uniqueQuestions = Array.from(new Set(questionNums));

  if (
    uniqueChallenges.length < MIN_CHALLENGES ||
    uniqueChallenges.length > MAX_CHALLENGES
  ) {
    return {
      valid: false,
      error: `Pilih antara ${MIN_CHALLENGES} sampai ${MAX_CHALLENGES} tantangan simulasi.`,
    };
  }
  if (uniqueQuestions.length !== REQUIRED_MC_QUESTIONS) {
    return {
      valid: false,
      error: `Pilih tepat ${REQUIRED_MC_QUESTIONS} soal pilihan ganda.`,
    };
  }
  if (uniqueChallenges.some((n) => !getChallengeByNum(n))) {
    return { valid: false, error: 'Ada nomor tantangan yang tidak valid.' };
  }
  if (uniqueQuestions.some((n) => !getQuestionByNum(n))) {
    return { valid: false, error: 'Ada nomor soal pilihan ganda yang tidak valid.' };
  }
  return { valid: true };
}

/**
 * E-02: Encodes ONLY random sessionId and challenge/question numbers.
 */
export function encodeExamCode(config: ExamConfig): string {
  const cleanSid = config.sessionId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const cPart = Array.from(new Set(config.challengeNums))
    .filter((n) => Boolean(getChallengeByNum(n)))
    .join('.');
  const qPart = Array.from(new Set(config.questionNums))
    .filter((n) => Boolean(getQuestionByNum(n)))
    .join('.');
  return `FS1-${cleanSid}-${cPart}-${qPart}`;
}

export function buildExamQrPayload(code: string, origin?: string): string {
  if (origin && /^https?:\/\//i.test(origin)) {
    return `${origin.replace(/\/$/, '')}/?ujian=${encodeURIComponent(code)}`;
  }
  return code;
}

export function decodeExamPayload(raw: string): ExamConfig | null {
  let token = raw.trim();
  if (!token) return null;

  // Extract ?ujian=... if scanned from deep-link URL
  if (/^https?:\/\//i.test(token) || token.includes('ujian=')) {
    try {
      const urlObj = token.startsWith('http')
        ? new URL(token)
        : new URL(`https://local.test/${token.replace(/^\/+/, '')}`);
      const param = urlObj.searchParams.get('ujian');
      if (param) {
        token = param.trim();
      }
    } catch {
      const match = token.match(/[?&]ujian=([^&#\s]+)/i);
      if (match) token = decodeURIComponent(match[1]);
    }
  }

  const parts = token.toUpperCase().split('-');
  if (parts.length !== 4 || parts[0] !== 'FS1') return null;

  const sessionId = parts[1].replace(/[^A-Z0-9]/g, '');
  if (sessionId.length < 4 || sessionId.length > 12) return null;

  const challengeNums = parts[2]
    .split('.')
    .map((s) => Number.parseInt(s, 10))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= EXAM_CHALLENGES.length);
  const questionNums = parts[3]
    .split('.')
    .map((s) => Number.parseInt(s, 10))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= EXAM_QUESTIONS.length);

  const check = validateExamSelection(challengeNums, questionNums);
  if (!check.valid) return null;

  return {
    sessionId,
    challengeNums: Array.from(new Set(challengeNums)),
    questionNums: Array.from(new Set(questionNums)),
  };
}

export function calculateExamScore(draft: StudentExamDraft): {
  totalScore: number;
  simScore: number;
  mcScore: number;
  completedChallengeCount: number;
  correctMcCount: number;
  totalAttempts: number;
  wrongCodes: string[];
} {
  const challengeCount = Math.max(1, draft.challengeNums.length);
  const mcCount = Math.max(1, draft.questionNums.length);

  let completedChallengeCount = 0;
  let totalAttempts = 0;
  const wrongCodes: string[] = [];

  for (const cNum of draft.challengeNums) {
    totalAttempts += draft.challengeAttempts[cNum] ?? 0;
    if (draft.completedChallenges[cNum]) {
      completedChallengeCount += 1;
    } else {
      wrongCodes.push(`T${cNum}`);
    }
  }

  let correctMcCount = 0;
  for (const qNum of draft.questionNums) {
    const q = getQuestionByNum(qNum);
    const chosen = draft.mcAnswers[qNum];
    if (q && chosen === q.correctIndex) {
      correctMcCount += 1;
    } else {
      wrongCodes.push(`PG${qNum}`);
    }
  }

  const simScore = Math.round((completedChallengeCount / challengeCount) * 100);
  const mcScore = Math.round((correctMcCount / mcCount) * 100);
  const totalScore = Math.round(
    (completedChallengeCount / challengeCount) * 60 + (correctMcCount / mcCount) * 40,
  );

  return {
    totalScore,
    simScore,
    mcScore,
    completedChallengeCount,
    correctMcCount,
    totalAttempts,
    wrongCodes,
  };
}

export function formatExamTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function buildResultPayload(
  draft: StudentExamDraft,
  now = new Date(),
): ExamResultPayload {
  const scored = calculateExamScore(draft);
  return {
    v: 1,
    sid: draft.sessionId,
    nama: draft.studentName.trim(),
    kelas: draft.studentClass.trim(),
    nilai: scored.totalScore,
    simNilai: scored.simScore,
    pgNilai: scored.mcScore,
    percobaan: scored.totalAttempts,
    salah: scored.wrongCodes,
    waktu: formatExamTimestamp(now),
  };
}

export function encodeResultQr(result: ExamResultPayload): string {
  return `FSR1:${JSON.stringify(result)}`;
}

export function decodeResultQr(raw: string): ExamResultPayload | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const jsonPart = trimmed.startsWith('FSR1:') ? trimmed.slice(5) : trimmed;
  try {
    const parsed = JSON.parse(jsonPart) as Partial<ExamResultPayload>;
    if (
      !parsed ||
      typeof parsed.sid !== 'string' ||
      typeof parsed.nama !== 'string' ||
      typeof parsed.kelas !== 'string' ||
      typeof parsed.nilai !== 'number' ||
      !Number.isFinite(parsed.nilai) ||
      typeof parsed.percobaan !== 'number' ||
      !Array.isArray(parsed.salah) ||
      typeof parsed.waktu !== 'string'
    ) {
      return null;
    }
    return {
      v: 1,
      sid: parsed.sid.trim().toUpperCase(),
      nama: parsed.nama.trim(),
      kelas: parsed.kelas.trim(),
      nilai: Math.max(0, Math.min(100, Math.round(parsed.nilai))),
      simNilai:
        typeof parsed.simNilai === 'number' && Number.isFinite(parsed.simNilai)
          ? Math.max(0, Math.min(100, Math.round(parsed.simNilai)))
          : 0,
      pgNilai:
        typeof parsed.pgNilai === 'number' && Number.isFinite(parsed.pgNilai)
          ? Math.max(0, Math.min(100, Math.round(parsed.pgNilai)))
          : 0,
      percobaan: Math.max(0, Math.round(parsed.percobaan)),
      salah: parsed.salah.filter((x): x is string => typeof x === 'string'),
      waktu: parsed.waktu,
    };
  } catch {
    return null;
  }
}

export function normalizeStudentKey(nama: string, kelas: string): string {
  const clean = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  return `${clean(nama)}::${clean(kelas)}`;
}

export function validateScannedResult(
  session: TeacherExamSession,
  rawPayload: string,
): ScanValidationResult {
  const parsed = decodeResultQr(rawPayload);
  if (!parsed) {
    return {
      ok: false,
      reason: 'invalid-format',
      message: 'QR tidak dikenali sebagai QR Hasil ujian FisikaSeru.',
    };
  }
  if (parsed.sid !== session.id) {
    return {
      ok: false,
      reason: 'wrong-session',
      message: `QR berasal dari sesi "${parsed.sid}", bukan sesi aktif "${session.id}".`,
    };
  }
  const incomingKey = normalizeStudentKey(parsed.nama, parsed.kelas);
  const exists = session.results.some(
    (r) => normalizeStudentKey(r.nama, r.kelas) === incomingKey,
  );
  if (exists) {
    return {
      ok: false,
      reason: 'duplicate-student',
      message: `Siswa "${parsed.nama}" (${parsed.kelas}) sudah tercatat di sesi ini.`,
    };
  }
  return { ok: true, result: parsed };
}

export function summarizeWrongQuestions(session: TeacherExamSession): WrongItemStat[] {
  const counts = new Map<string, number>();

  for (const cNum of session.challengeNums) {
    counts.set(`T${cNum}`, 0);
  }
  for (const qNum of session.questionNums) {
    counts.set(`PG${qNum}`, 0);
  }

  for (const res of session.results) {
    for (const code of res.salah) {
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }
  }

  const totalStudents = session.results.length;
  const stats: WrongItemStat[] = [];

  for (const [code, wrongCount] of counts.entries()) {
    if (code.startsWith('T')) {
      const num = Number.parseInt(code.slice(1), 10);
      const ch = getChallengeByNum(num);
      stats.push({
        code,
        label: ch ? `${ch.code} · ${ch.title}` : code,
        type: 'Simulasi',
        wrongCount,
        totalStudents,
      });
    } else if (code.startsWith('PG')) {
      const num = Number.parseInt(code.slice(2), 10);
      const q = getQuestionByNum(num);
      stats.push({
        code,
        label: q ? `${q.code} · ${q.question}` : code,
        type: 'Pilihan Ganda',
        wrongCount,
        totalStudents,
      });
    } else {
      stats.push({
        code,
        label: code,
        type: 'Pilihan Ganda',
        wrongCount,
        totalStudents,
      });
    }
  }

  return stats.sort((a, b) => b.wrongCount - a.wrongCount || a.code.localeCompare(b.code));
}

function escapeCsvField(value: string | number): string {
  let str = String(value);
  // Protect spreadsheet formula cells against leading formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildExamCsv(session: TeacherExamSession): string {
  const headers = [
    'Nama',
    'Kelas',
    'Nilai Total',
    'Nilai Simulasi (60%)',
    'Nilai PG (40%)',
    'Percobaan',
    'Soal Salah',
    'Waktu',
    'ID Sesi',
  ];
  const rows = session.results.map((r) =>
    [
      r.nama,
      r.kelas,
      r.nilai,
      r.simNilai,
      r.pgNilai,
      r.percobaan,
      r.salah.length > 0 ? r.salah.join('; ') : '-',
      r.waktu,
      r.sid,
    ]
      .map(escapeCsvField)
      .join(','),
  );
  return `\uFEFF${[headers.map(escapeCsvField).join(','), ...rows].join('\r\n')}`;
}

export function verifyTeacherCredentials(username: string, password: string): boolean {
  return username.trim() === TEACHER_USERNAME && password === TEACHER_INITIAL_PASS;
}
