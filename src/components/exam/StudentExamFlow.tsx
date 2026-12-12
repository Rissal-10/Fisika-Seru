import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Play,
  QrCode,
  ScanLine,
} from 'lucide-react';
import {
  ExamChallengeItem,
  getChallengeByNum,
  getQuestionByNum,
} from '../../data/examBank';
import {
  buildResultPayload,
  calculateExamScore,
  decodeExamPayload,
  encodeResultQr,
  ExamResultPayload,
  StudentExamDraft,
} from '../../utils/exam';
import { BrandLogo } from '../ui/BrandLogo';
import { Modal } from '../ui/Modal';
import { QrCodeCanvas } from '../ui/QrCodeCanvas';
import { QrScannerModal } from '../ui/QrScannerModal';
import { TactileButton } from '../ui/TactileButton';

interface StudentExamFlowProps {
  draft: StudentExamDraft | null;
  lastResult: ExamResultPayload | null;
  onStartExamCode: (rawInput: string) => { ok: boolean; error?: string };
  onSaveIdentity: (name: string, className: string) => void;
  onLaunchChallenge: (challenge: ExamChallengeItem) => void;
  onSelectMcAnswer: (questionNum: number, optionIdx: number) => void;
  onSubmitExam: (result: ExamResultPayload) => void;
  onResetDraft: () => void;
  onBackHome: () => void;
  onClickSound: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function StudentExamFlow({
  draft,
  lastResult,
  onStartExamCode,
  onSaveIdentity,
  onLaunchChallenge,
  onSelectMcAnswer,
  onSubmitExam,
  onResetDraft,
  onBackHome,
  onClickSound,
}: StudentExamFlowProps) {
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);

  const [nameInput, setNameInput] = useState(() => draft?.studentName ?? '');
  const [classInput, setClassInput] = useState(() => draft?.studentClass ?? '');
  const [identityError, setIdentityError] = useState<string | null>(null);

  const [confirmIncompleteOpen, setConfirmIncompleteOpen] = useState(false);
  const [viewingLastResult, setViewingLastResult] = useState(false);
  const [copiedQrText, setCopiedQrText] = useState(false);

  const assignedChallenges = useMemo(
    () =>
      (draft?.challengeNums ?? [])
        .map((n) => getChallengeByNum(n))
        .filter((x): x is ExamChallengeItem => Boolean(x)),
    [draft?.challengeNums],
  );

  const assignedQuestions = useMemo(
    () =>
      (draft?.questionNums ?? [])
        .map((n) => getQuestionByNum(n))
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [draft?.questionNums],
  );

  const completedChallengeCount = useMemo(() => {
    if (!draft) return 0;
    return draft.challengeNums.filter((n) => draft.completedChallenges[n]).length;
  }, [draft]);

  const answeredMcCount = useMemo(() => {
    if (!draft) return 0;
    return draft.questionNums.filter((n) => typeof draft.mcAnswers[n] === 'number').length;
  }, [draft]);

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onClickSound();
    const res = onStartExamCode(codeInput);
    if (!res.ok) {
      setCodeError(res.error ?? 'Kode ujian tidak valid.');
      return;
    }
    setCodeError(null);
    setViewingLastResult(false);
  };

  const handleScannerDetect = (raw: string): boolean => {
    const parsed = decodeExamPayload(raw);
    if (!parsed) {
      setScannerError('QR tidak dikenali sebagai QR soal ujian FisikaSeru.');
      return false;
    }
    const res = onStartExamCode(raw);
    if (!res.ok) {
      setScannerError(res.error ?? 'Kode ujian tidak valid.');
      return false;
    }
    setScannerError(null);
    setCodeError(null);
    setViewingLastResult(false);
    setScannerOpen(false);
    return true;
  };

  const handleIdentitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onClickSound();
    if (!nameInput.trim() || !classInput.trim()) {
      setIdentityError('Nama lengkap dan kelas wajib diisi sebelum memulai ujian.');
      return;
    }
    setIdentityError(null);
    onSaveIdentity(nameInput.trim(), classInput.trim());
  };

  const doFinalizeExam = () => {
    if (!draft) return;
    onClickSound();
    const payload = buildResultPayload(draft);
    setConfirmIncompleteOpen(false);
    onSubmitExam(payload);
  };

  const handleRequestFinish = () => {
    if (!draft) return;
    onClickSound();
    const allDone =
      completedChallengeCount === draft.challengeNums.length &&
      answeredMcCount === draft.questionNums.length;
    if (!allDone) {
      setConfirmIncompleteOpen(true);
      return;
    }
    doFinalizeExam();
  };

  const handleCopyResultText = async (qrText: string) => {
    onClickSound();
    try {
      await navigator.clipboard.writeText(qrText);
      setCopiedQrText(true);
      setTimeout(() => setCopiedQrText(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const shownResult: ExamResultPayload | null =
    viewingLastResult && lastResult
      ? lastResult
      : draft?.submittedResult ?? null;

  // Screen 4: Result QR screen (E-06)
  if (shownResult) {
    const resultQrString = encodeResultQr(shownResult);
    return (
      <div className="min-h-screen flex flex-col bg-[#F5EAD8] text-[#1F3B60]">
        <header className="border-b-2 border-[#152842] bg-[#1F3B60] text-[#F5EAD8]">
          <div className="mx-auto flex max-w-[960px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBackHome}
                className="tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#2B7A9B]/60 bg-[#152842] px-3 py-1.5 text-sm font-semibold text-[#F5EAD8] hover:bg-[#1A3152] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 text-[#FFC24F]" />
                <span>Beranda</span>
              </button>
              <span className="font-display text-lg font-bold text-[#FFFBF2]">
                QR Hasil Ujian
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-8">
          <div className="rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-6 shadow-sm space-y-5 text-center">
            <div className="space-y-1">
              <p className="text-xs font-bold text-[#2B7A9B]">
                Sesi {shownResult.sid} · Selesai pada {shownResult.waktu}
              </p>
              <h1 className="font-display text-2xl font-bold text-[#1F3B60]">
                {shownResult.nama} ({shownResult.kelas})
              </h1>
              <p className="text-sm text-[#526785]">
                Tunjukkan QR di bawah ini kepada guru untuk dipindai.
              </p>
            </div>

            <div className="flex justify-center">
              <QrCodeCanvas
                value={resultQrString}
                size={260}
                label={`QR Hasil Ujian ${shownResult.nama}`}
                downloadFileName={`hasil-${shownResult.sid}-${shownResult.nama
                  .toLowerCase()
                  .replace(/\s+/g, '-')}.png`}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-[#E2D3BC] bg-[#F5EAD8] p-4 text-left">
              <div>
                <p className="text-xs text-[#526785]">Nilai Akhir</p>
                <p className="font-mono tabular-nums text-2xl font-bold text-[#1F3B60]">
                  {shownResult.nilai}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#526785]">Simulasi (60%)</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#1F3B60]">
                  {shownResult.simNilai}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#526785]">PG (40%)</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#1F3B60]">
                  {shownResult.pgNilai}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#526785]">Percobaan</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#1F3B60]">
                  {shownResult.percobaan}x
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2D3BC] bg-white px-4 py-3 text-left text-xs space-y-1">
              <p className="font-bold text-[#1F3B60]">
                Butir yang Perlu Diperbaiki:{' '}
                <span className="font-mono font-semibold text-[#A13021]">
                  {shownResult.salah.length > 0 ? shownResult.salah.join(', ') : 'Tidak ada (Semua Benar!)'}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleCopyResultText(resultQrString)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D3BC] bg-white px-4 py-2 text-xs font-semibold text-[#1F3B60] hover:bg-[#F5EAD8] cursor-pointer"
              >
                {copiedQrText ? (
                  <>
                    <Check className="h-4 w-4 text-[#2E9B6B]" />
                    <span>Teks QR Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[#2B7A9B]" />
                    <span>Salin Teks QR Hasil</span>
                  </>
                )}
              </button>

              <TactileButton
                variant="neutral"
                size="md"
                onClick={() => {
                  onClickSound();
                  setViewingLastResult(false);
                  onResetDraft();
                }}
              >
                Ikuti Ujian Baru
              </TactileButton>

              <TactileButton variant="indigo" size="md" onClick={onBackHome}>
                Kembali ke Beranda
              </TactileButton>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EAD8] text-[#1F3B60]">
      <header className="md:sticky md:top-0 z-30 border-b-2 border-[#152842] bg-[#1F3B60] text-[#F5EAD8]">
        <div className="mx-auto flex max-w-[1000px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#2B7A9B]/60 bg-[#152842] px-3 py-1.5 text-sm font-semibold text-[#F5EAD8] hover:bg-[#1A3152] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 text-[#FFC24F]" />
              <span>Beranda</span>
            </button>
            <span className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#FFFBF2]">
              <BrandLogo size={26} />
              Ujian FisikaSeru
            </span>
          </div>

          {draft?.identitySubmitted && (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F5EAD8]">
              <span>
                {draft.studentName} ({draft.studentClass})
              </span>
              <span aria-hidden="true" className="text-[#2B7A9B]">
                ·
              </span>
              <span className="font-mono text-[#FFC24F]">Sesi {draft.sessionId}</span>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1000px] flex-1 px-4 py-6 sm:px-6">
        {/* Screen 1: Scan or type Exam Code */}
        {!draft && (
          <div className="mx-auto max-w-lg space-y-5 py-4">
            <div className="rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-6 shadow-sm space-y-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1F3B60] text-[#FFC24F]">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="font-display text-xl font-bold text-[#1F3B60]">
                    Masuk Ruang Ujian
                  </h1>
                  <p className="text-xs text-[#526785]">
                    Pindai QR soal dari proyektor guru atau ketik kode sesinya.
                  </p>
                </div>
              </div>

              <TactileButton
                variant="primary"
                size="lg"
                className="w-full"
                onClick={() => {
                  onClickSound();
                  setScannerError(null);
                  setScannerOpen(true);
                }}
              >
                <ScanLine className="h-5 w-5" />
                Pindai QR Soal Ujian
              </TactileButton>

              <form onSubmit={handleCodeSubmit} className="space-y-3 border-t border-[#E2D3BC] pt-4">
                <label
                  htmlFor="student-exam-code"
                  className="block text-xs font-bold text-[#1F3B60]"
                >
                  Atau Ketik Kode Ujian dari Guru
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="student-exam-code"
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="Contoh: FS1-K7M4P2-1.3.5-1.2.3.5.6"
                    className="flex-1 min-h-[44px] rounded-xl border-2 border-[#E2D3BC] bg-white px-3.5 text-sm font-mono text-[#1F3B60] focus:border-[#2B7A9B] focus:outline-none"
                  />
                  <TactileButton type="submit" variant="indigo" size="md">
                    Buka Ujian
                    <ArrowRight className="h-4 w-4 text-[#FFC24F]" />
                  </TactileButton>
                </div>
                {codeError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#E05A47]/40 bg-[#E05A47]/10 px-3 py-2 text-xs font-semibold text-[#A13021]"
                  >
                    {codeError}
                  </p>
                )}
              </form>
            </div>

            {lastResult && (
              <div className="rounded-2xl border-2 border-[#2E9B6B]/40 bg-[#FFFBF2] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#1E6B49]">
                    QR Hasil Ujian Terakhir Tersimpan
                  </p>
                  <p className="text-xs text-[#526785]">
                    {lastResult.nama} ({lastResult.kelas}) · Sesi {lastResult.sid} · Nilai{' '}
                    <span className="font-mono font-bold text-[#1F3B60]">
                      {lastResult.nilai}
                    </span>
                  </p>
                </div>
                <TactileButton
                  variant="neutral"
                  size="sm"
                  onClick={() => {
                    onClickSound();
                    setViewingLastResult(true);
                  }}
                >
                  <Award className="h-4 w-4 text-[#E09F2D]" />
                  Tampilkan QR Hasil
                </TactileButton>
              </div>
            )}
          </div>
        )}

        {/* Screen 2: Student Identity Form (E-03) */}
        {draft && !draft.identitySubmitted && (
          <div className="mx-auto max-w-md py-4">
            <div className="rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-6 shadow-sm space-y-5">
              <div>
                <p className="font-mono text-xs font-bold text-[#2B7A9B]">
                  Sesi {draft.sessionId} · {draft.challengeNums.length} Simulasi ·{' '}
                  {draft.questionNums.length} Pilihan Ganda
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-[#1F3B60]">
                  Isi Identitas Siswa
                </h1>
                <p className="mt-1 text-xs text-[#526785]">
                  Nama dan kelas wajib diisi sebelum mulai mengerjakan soal.
                </p>
              </div>

              <form onSubmit={handleIdentitySubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="student-name-input"
                    className="block text-xs font-bold text-[#1F3B60] mb-1.5"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="student-name-input"
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full min-h-[44px] rounded-xl border-2 border-[#E2D3BC] bg-white px-3.5 text-sm text-[#1F3B60] focus:border-[#2B7A9B] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="student-class-input"
                    className="block text-xs font-bold text-[#1F3B60] mb-1.5"
                  >
                    Kelas
                  </label>
                  <input
                    id="student-class-input"
                    type="text"
                    value={classInput}
                    onChange={(e) => setClassInput(e.target.value)}
                    placeholder="Contoh: 6A atau 8B"
                    className="w-full min-h-[44px] rounded-xl border-2 border-[#E2D3BC] bg-white px-3.5 text-sm text-[#1F3B60] focus:border-[#2B7A9B] focus:outline-none"
                  />
                </div>

                {identityError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#E05A47]/40 bg-[#E05A47]/10 px-3 py-2 text-xs font-semibold text-[#A13021]"
                  >
                    {identityError}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <TactileButton type="submit" variant="primary" size="lg" className="flex-1">
                    Mulai Ujian
                    <ArrowRight className="h-4 w-4" />
                  </TactileButton>
                  <button
                    type="button"
                    onClick={() => {
                      onClickSound();
                      onResetDraft();
                    }}
                    className="min-h-[44px] rounded-xl border border-[#E2D3BC] bg-white px-4 text-xs font-semibold text-[#526785] hover:text-[#1F3B60] cursor-pointer"
                  >
                    Ganti Kode
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Screen 3: Active Exam Workspace (Simulations + MC Questions, Auto-saved) */}
        {draft && draft.identitySubmitted && (
          <div className="space-y-6">
            {/* Progress Header Card */}
            <section className="rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#2B7A9B]">
                  Mode Ujian Aktif · Jawaban tersimpan otomatis di perangkat ini
                </p>
                <h1 className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-[#1F3B60]">
                  Kerjakan Semua Tantangan & Pilihan Ganda
                </h1>
                <p className="mt-1 text-xs text-[#526785] font-mono tabular-nums">
                  Tantangan Selesai: {completedChallengeCount}/{draft.challengeNums.length} · PG
                  Terjawab: {answeredMcCount}/{draft.questionNums.length}
                </p>
              </div>

              <TactileButton variant="primary" size="lg" onClick={handleRequestFinish}>
                <QrCode className="h-4 w-4" />
                Selesai & Buat QR Hasil
              </TactileButton>
            </section>

            {/* Part A: Simulation Challenges (60%) */}
            <section className="rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-5 shadow-sm space-y-4">
              <div className="border-b border-[#E2D3BC] pb-3">
                <h2 className="font-display text-lg font-bold text-[#1F3B60]">
                  Bagian 1 · Tantangan Simulasi (Bobot 60%)
                </h2>
                <p className="text-xs text-[#526785]">
                  Buka setiap simulasi dan selesaikan targetnya. Bantuan BOTI dan tebakan
                  disembunyikan selama ujian.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {assignedChallenges.map((ch, idx) => {
                  const isDone = Boolean(draft.completedChallenges[ch.num]);
                  const attempts = draft.challengeAttempts[ch.num] ?? 0;
                  return (
                    <div
                      key={ch.num}
                      className={`flex flex-col justify-between gap-3 rounded-xl border-2 p-4 ${
                        isDone
                          ? 'border-[#2E9B6B]/60 bg-[#ECFDF5]'
                          : 'border-[#E2D3BC] bg-white'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-bold text-[#2B7A9B]">
                            Tantangan {idx + 1} ({ch.code}) · {ch.topic}
                          </span>
                          {isDone ? (
                            <span className="inline-flex items-center gap-1 font-bold text-[#1E6B49]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Selesai
                            </span>
                          ) : (
                            <span className="font-semibold text-[#526785]">Belum selesai</span>
                          )}
                        </div>
                        <h3 className="font-display text-base font-bold text-[#1F3B60]">
                          {ch.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-[#526785]">{ch.prompt}</p>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-[#E2D3BC]/60 pt-3">
                        <span className="font-mono tabular-nums text-xs text-[#526785]">
                          {attempts} percobaan
                        </span>
                        <TactileButton
                          variant={isDone ? 'neutral' : 'indigo'}
                          size="sm"
                          onClick={() => {
                            onClickSound();
                            onLaunchChallenge(ch);
                          }}
                        >
                          <Play className="h-3.5 w-3.5" />
                          {isDone ? 'Buka Lagi' : 'Kerjakan Simulasi'}
                        </TactileButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Part B: Multiple Choice Questions (40%) */}
            <section className="rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-5 shadow-sm space-y-5">
              <div className="border-b border-[#E2D3BC] pb-3">
                <h2 className="font-display text-lg font-bold text-[#1F3B60]">
                  Bagian 2 · Soal Pilihan Ganda (Bobot 40%)
                </h2>
                <p className="text-xs text-[#526785]">
                  Pilih satu jawaban yang paling tepat untuk setiap nomor soal.
                </p>
              </div>

              <div className="space-y-5">
                {assignedQuestions.map((q, idx) => {
                  const chosen = draft.mcAnswers[q.num];
                  return (
                    <fieldset
                      key={q.num}
                      className="rounded-xl border border-[#E2D3BC] bg-white p-4 space-y-3"
                    >
                      <legend className="px-1 text-xs font-bold text-[#2B7A9B]">
                        Soal {idx + 1} ({q.code}) · {q.topic}
                      </legend>
                      <p className="text-sm font-semibold leading-relaxed text-[#1F3B60]">
                        {q.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const selected = chosen === optIdx;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => {
                                onClickSound();
                                onSelectMcAnswer(q.num, optIdx);
                              }}
                              className={`flex min-h-[44px] items-center gap-2.5 rounded-xl border-2 px-3.5 py-2 text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                                selected
                                  ? 'border-[#1F3B60] bg-[#1F3B60] text-[#FFFBF2] font-semibold'
                                  : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-[#F5EAD8]'
                              }`}
                            >
                              <span
                                className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                                  selected
                                    ? 'bg-[#FFC24F] text-[#1F3B60]'
                                    : 'bg-[#E2D3BC]/70 text-[#1F3B60]'
                                }`}
                              >
                                {OPTION_LETTERS[optIdx]}
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2D3BC] pt-4">
                <p className="text-xs text-[#526785]">
                  Pastikan semua tantangan simulasi dan pilihan ganda telah dikerjakan sebelum
                  menutup ujian.
                </p>
                <TactileButton variant="primary" size="lg" onClick={handleRequestFinish}>
                  <QrCode className="h-4 w-4" />
                  Kumpulkan & Tampilkan QR Hasil
                </TactileButton>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Incomplete Confirmation Modal */}
      <Modal
        open={confirmIncompleteOpen}
        onClose={() => setConfirmIncompleteOpen(false)}
        title="Masih Ada Soal yang Belum Selesai"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#1F3B60]">
            Kamu menyelesaikan{' '}
            <strong>
              {completedChallengeCount} dari {draft?.challengeNums.length ?? 0} tantangan
            </strong>{' '}
            dan menjawab{' '}
            <strong>
              {answeredMcCount} dari {draft?.questionNums.length ?? 0} pilihan ganda
            </strong>
            . Soal yang belum selesai akan dihitung salah. Lanjutkan membuat QR hasil?
          </p>
          {draft && (
            <p className="rounded-xl bg-[#F5EAD8] px-3.5 py-2 text-xs font-semibold text-[#1F3B60]">
              Perkiraan nilai saat ini:{' '}
              <span className="font-mono font-bold">
                {calculateExamScore(draft).totalScore}
              </span>{' '}
              / 100
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <TactileButton
              variant="neutral"
              onClick={() => setConfirmIncompleteOpen(false)}
            >
              Kembali Kerjakan
            </TactileButton>
            <TactileButton variant="primary" onClick={doFinalizeExam}>
              Ya, Buat QR Hasil
            </TactileButton>
          </div>
        </div>
      </Modal>

      {/* Student QR Code Scanner Modal */}
      <QrScannerModal
        open={scannerOpen}
        onClose={() => {
          setScannerOpen(false);
          setScannerError(null);
        }}
        title="Pindai QR Soal Ujian"
        description="Arahkan kamera ke layar proyektor guru atau unggah foto QR soal untuk masuk ke ujian."
        inputPlaceholder="Tempel teks QR atau kode FS1-..."
        onDetect={handleScannerDetect}
        externalError={scannerError}
      />
    </div>
  );
}
