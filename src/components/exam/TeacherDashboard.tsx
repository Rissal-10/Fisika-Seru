import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Lock,
  LogOut,
  Maximize2,
  Plus,
  QrCode,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { EXAM_CHALLENGES, EXAM_QUESTIONS } from '../../data/examBank';
import { useTeacherExamStore } from '../../hooks/useExamStorage';
import { GradeLevel } from '../../types/lab';
import {
  buildExamCsv,
  buildExamQrPayload,
  encodeExamCode,
  formatExamTimestamp,
  generateSessionId,
  MAX_CHALLENGES,
  MIN_CHALLENGES,
  REQUIRED_MC_QUESTIONS,
  summarizeWrongQuestions,
  TeacherExamSession,
  validateExamSelection,
  validateScannedResult,
  verifyTeacherCredentials,
} from '../../utils/exam';
import { BrandLogo } from '../ui/BrandLogo';
import { Modal } from '../ui/Modal';
import { QrCodeCanvas } from '../ui/QrCodeCanvas';
import { QrScannerModal } from '../ui/QrScannerModal';
import { TactileButton } from '../ui/TactileButton';

interface TeacherDashboardProps {
  onBackHome: () => void;
  onClickSound: () => void;
}

type DashboardTab = 'buat' | 'rekap';

export function TeacherDashboard({ onBackHome, onClickSound }: TeacherDashboardProps) {
  const {
    isAuthenticated,
    setIsAuthenticated,
    sessions,
    addSession,
    appendResultToSession,
    deleteSession,
    clearSessionResults,
  } = useTeacherExamStore();

  // E-11 Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard tabs & state
  const [activeTab, setActiveTab] = useState<DashboardTab>('buat');
  const [examTitle, setExamTitle] = useState('Ulangan Harian Fisika');
  const [levelFilter, setLevelFilter] = useState<'ALL' | GradeLevel>('ALL');
  const [selectedChallenges, setSelectedChallenges] = useState<number[]>([1, 3, 5]);
  const [selectedQuestions, setSelectedQuestions] = useState<number[]>([1, 2, 3, 5, 6]);
  const [createError, setCreateError] = useState<string | null>(null);

  const [activeSessionId, setActiveSessionId] = useState<string>(
    () => sessions[0]?.id ?? '',
  );
  const [projectorSession, setProjectorSession] = useState<TeacherExamSession | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Scanner state
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanBanner, setScanBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [scanModalError, setScanModalError] = useState<string | null>(null);

  const currentSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0] ?? null,
    [activeSessionId, sessions],
  );

  const wrongStats = useMemo(
    () => (currentSession ? summarizeWrongQuestions(currentSession) : []),
    [currentSession],
  );

  const filteredChallenges = useMemo(
    () =>
      EXAM_CHALLENGES.filter((c) =>
        levelFilter === 'ALL' ? true : c.level === levelFilter,
      ),
    [levelFilter],
  );

  const filteredQuestions = useMemo(
    () =>
      EXAM_QUESTIONS.filter((q) =>
        levelFilter === 'ALL' ? true : q.level === levelFilter,
      ),
    [levelFilter],
  );

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onClickSound();
    if (!verifyTeacherCredentials(username, password)) {
      setLoginError('Username atau password tidak sesuai.');
      return;
    }
    setLoginError(null);
    setPassword('');
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    onClickSound();
    setIsAuthenticated(false);
    setUsername('');
    setPassword('');
  };

  const toggleChallenge = (num: number) => {
    onClickSound();
    setCreateError(null);
    setSelectedChallenges((prev) => {
      if (prev.includes(num)) return prev.filter((x) => x !== num);
      if (prev.length >= MAX_CHALLENGES) return prev;
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const toggleQuestion = (num: number) => {
    onClickSound();
    setCreateError(null);
    setSelectedQuestions((prev) => {
      if (prev.includes(num)) return prev.filter((x) => x !== num);
      if (prev.length >= REQUIRED_MC_QUESTIONS) return prev;
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const applyPreset = (preset: 'SD' | 'SMP') => {
    onClickSound();
    setCreateError(null);
    if (preset === 'SD') {
      setLevelFilter('SD');
      setSelectedChallenges([1, 3, 5]);
      setSelectedQuestions([1, 2, 3, 5, 6]);
    } else {
      setLevelFilter('SMP');
      setSelectedChallenges([8, 9, 13]);
      setSelectedQuestions([8, 9, 11, 13, 14]);
    }
  };

  const handleCreateExam = () => {
    onClickSound();
    const check = validateExamSelection(selectedChallenges, selectedQuestions);
    if (!check.valid) {
      setCreateError(check.error ?? 'Pilihan soal belum lengkap.');
      return;
    }

    const sid = generateSessionId();
    const code = encodeExamCode({
      sessionId: sid,
      challengeNums: selectedChallenges,
      questionNums: selectedQuestions,
    });
    const newSession: TeacherExamSession = {
      id: sid,
      title: examTitle.trim() || `Ujian Fisika (${sid})`,
      code,
      challengeNums: [...selectedChallenges],
      questionNums: [...selectedQuestions],
      createdAt: formatExamTimestamp(),
      results: [],
    };
    addSession(newSession);
    setActiveSessionId(sid);
    setProjectorSession(newSession);
    setCreateError(null);
  };

  const handleCopyCode = async (code: string) => {
    onClickSound();
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const handleScanResultDetect = (rawText: string): boolean => {
    if (!currentSession) return false;
    const verdict = validateScannedResult(currentSession, rawText);
    if (!verdict.ok) {
      setScanModalError(verdict.message);
      setScanBanner({ type: 'error', text: verdict.message });
      return false;
    }

    appendResultToSession(currentSession.id, verdict.result);
    setScanModalError(null);
    setScanBanner({
      type: 'success',
      text: `Nilai "${verdict.result.nama}" (${verdict.result.kelas}) berhasil dicatat: ${verdict.result.nilai}.`,
    });
    setScannerOpen(false);
    return true;
  };

  const handleDownloadCsv = (session: TeacherExamSession) => {
    onClickSound();
    const csv = buildExamCsv(session);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-ujian-${session.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F5EAD8] text-[#1F3B60]">
        <header className="border-b-2 border-[#152842] bg-[#1F3B60] text-[#F5EAD8]">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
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
                <BrandLogo size={28} />
                Dashboard Guru
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-10">
          <div className="w-full rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1F3B60] text-[#FFC24F]">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-[#1F3B60]">
                  Masuk Dashboard Guru
                </h1>
                <p className="text-xs text-[#526785]">
                  Buat QR ujian dan rekap nilai siswa secara offline.
                </p>
              </div>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="guru-username"
                  className="block text-xs font-bold text-[#1F3B60] mb-1.5"
                >
                  Username
                </label>
                <input
                  id="guru-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username guru"
                  className="w-full min-h-[44px] rounded-xl border-2 border-[#E2D3BC] bg-white px-3.5 text-sm text-[#1F3B60] focus:border-[#2B7A9B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="guru-password"
                  className="block text-xs font-bold text-[#1F3B60] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="guru-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full min-h-[44px] rounded-xl border-2 border-[#E2D3BC] bg-white px-3.5 text-sm text-[#1F3B60] focus:border-[#2B7A9B] focus:outline-none"
                />
              </div>

              {loginError && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#E05A47]/40 bg-[#E05A47]/10 px-3 py-2 text-xs font-semibold text-[#A13021]"
                >
                  {loginError}
                </p>
              )}

              <TactileButton type="submit" variant="primary" size="lg" className="w-full">
                Masuk Dashboard
              </TactileButton>
            </form>

            <p className="border-t border-[#E2D3BC] pt-3 text-xs leading-relaxed text-[#526785]">
              Pemeriksaan dilakukan di perangkat ini. Akun awal:{' '}
              <span className="font-mono font-semibold text-[#1F3B60]">rizaldhani</span> /{' '}
              <span className="font-mono font-semibold text-[#1F3B60]">123456</span>.
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EAD8] text-[#1F3B60]">
      <header className="md:sticky md:top-0 z-30 border-b-2 border-[#152842] bg-[#1F3B60] text-[#F5EAD8]">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#2B7A9B]/60 bg-[#152842] px-3 py-1.5 text-sm font-semibold text-[#F5EAD8] hover:bg-[#1A3152] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 text-[#FFC24F]" />
              <span>Beranda</span>
            </button>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#FFFBF2] whitespace-nowrap">
              Dashboard Ujian Guru
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              role="tablist"
              aria-label="Menu dashboard guru"
              className="inline-flex items-center rounded-xl border border-[#2B7A9B]/50 bg-[#152842] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'buat'}
                onClick={() => {
                  onClickSound();
                  setActiveTab('buat');
                }}
                className={`min-h-[44px] rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'buat'
                    ? 'bg-[#FFC24F] text-[#1F3B60]'
                    : 'text-[#F5EAD8]/85 hover:text-white'
                }`}
              >
                Buat Ujian
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'rekap'}
                onClick={() => {
                  onClickSound();
                  setActiveTab('rekap');
                }}
                className={`min-h-[44px] rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'rekap'
                    ? 'bg-[#FFC24F] text-[#1F3B60]'
                    : 'text-[#F5EAD8]/85 hover:text-white'
                }`}
              >
                Scan & Rekap ({sessions.length})
              </button>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E05A47]/60 bg-[#152842] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[#F5EAD8] hover:bg-[#1E3352] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-4 w-4 text-[#E05A47]" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 space-y-6">
        {activeTab === 'buat' ? (
          <div className="space-y-6">
            {/* Top summary & preset bar */}
            <section className="rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex-1 min-w-[240px]">
                  <label
                    htmlFor="exam-title-input"
                    className="block text-xs font-bold text-[#1F3B60] mb-1.5"
                  >
                    Judul Sesi Ujian
                  </label>
                  <input
                    id="exam-title-input"
                    type="text"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder="Contoh: Ulangan IPA Kelas 6"
                    className="w-full min-h-[44px] rounded-xl border-2 border-[#E2D3BC] bg-white px-3.5 text-sm font-medium text-[#1F3B60] focus:border-[#2B7A9B] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    role="group"
                    aria-label="Filter jenjang bank soal"
                    className="inline-flex items-center rounded-xl border border-[#152842] bg-[#1F3B60] p-1"
                  >
                    {(['ALL', 'SD', 'SMP'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setLevelFilter(lvl)}
                        className={`min-h-[40px] rounded-lg px-3 text-xs font-bold whitespace-nowrap cursor-pointer ${
                          levelFilter === lvl
                            ? 'bg-[#FFC24F] text-[#1F3B60]'
                            : 'text-[#F5EAD8]/85 hover:text-white'
                        }`}
                      >
                        {lvl === 'ALL' ? 'Semua' : lvl}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => applyPreset('SD')}
                    className="min-h-[44px] rounded-xl border border-[#E2D3BC] bg-[#F5EAD8] px-3 text-xs font-semibold text-[#1F3B60] hover:bg-white cursor-pointer whitespace-nowrap"
                  >
                    Paket Cepat SD
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('SMP')}
                    className="min-h-[44px] rounded-xl border border-[#E2D3BC] bg-[#F5EAD8] px-3 text-xs font-semibold text-[#1F3B60] hover:bg-white cursor-pointer whitespace-nowrap"
                  >
                    Paket Cepat SMP
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2D3BC] pt-4">
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#526785]">
                  <span className="font-mono tabular-nums text-[#1F3B60]">
                    Tantangan Simulasi: {selectedChallenges.length} / {MIN_CHALLENGES}–{MAX_CHALLENGES}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[#1F3B60]">
                    Pilihan Ganda: {selectedQuestions.length} / {REQUIRED_MC_QUESTIONS}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Bobot: 60% Simulasi + 40% PG</span>
                </div>

                <TactileButton variant="primary" size="md" onClick={handleCreateExam}>
                  <Plus className="h-4 w-4" />
                  Buat Ujian & QR Soal
                </TactileButton>
              </div>

              {createError && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#E05A47]/40 bg-[#E05A47]/10 px-3.5 py-2.5 text-xs font-semibold text-[#A13021]"
                >
                  {createError}
                </p>
              )}
            </section>

            {/* Two-column selection bank */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Challenges bank */}
              <section className="rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-[#E2D3BC] pb-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#1F3B60]">
                      1. Pilih 3–5 Tantangan Simulasi
                    </h2>
                    <p className="text-xs text-[#526785]">
                      Diambil dari 10 lab praktikum interaktif FisikaSeru.
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#2B7A9B]">
                    {selectedChallenges.length}/{MAX_CHALLENGES}
                  </span>
                </div>

                <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                  {filteredChallenges.map((item) => {
                    const checked = selectedChallenges.includes(item.num);
                    const disabled = !checked && selectedChallenges.length >= MAX_CHALLENGES;
                    return (
                      <label
                        key={item.num}
                        className={`flex items-start gap-3 rounded-xl border p-3 transition-colors cursor-pointer ${
                          checked
                            ? 'border-[#2B7A9B] bg-[#2B7A9B]/10'
                            : 'border-[#E2D3BC] bg-white hover:bg-[#F5EAD8]/40'
                        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled}
                          onChange={() => toggleChallenge(item.num)}
                          className="mt-1 h-4 w-4 accent-[#1F3B60]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#526785]">
                            <span className="font-mono font-bold text-[#1F3B60]">
                              {item.code}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.level}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.topic}</span>
                          </div>
                          <p className="mt-0.5 text-sm font-bold text-[#1F3B60]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#526785]">{item.prompt}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </section>

              {/* MC Questions bank */}
              <section className="rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-[#E2D3BC] pb-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#1F3B60]">
                      2. Pilih 5 Soal Pilihan Ganda
                    </h2>
                    <p className="text-xs text-[#526785]">
                      Bank soal bawaan berjalan penuh tanpa internet.
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#2B7A9B]">
                    {selectedQuestions.length}/{REQUIRED_MC_QUESTIONS}
                  </span>
                </div>

                <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                  {filteredQuestions.map((q) => {
                    const checked = selectedQuestions.includes(q.num);
                    const disabled =
                      !checked && selectedQuestions.length >= REQUIRED_MC_QUESTIONS;
                    return (
                      <label
                        key={q.num}
                        className={`flex items-start gap-3 rounded-xl border p-3 transition-colors cursor-pointer ${
                          checked
                            ? 'border-[#E09F2D] bg-[#FFC24F]/15'
                            : 'border-[#E2D3BC] bg-white hover:bg-[#F5EAD8]/40'
                        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled}
                          onChange={() => toggleQuestion(q.num)}
                          className="mt-1 h-4 w-4 accent-[#1F3B60]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#526785]">
                            <span className="font-mono font-bold text-[#1F3B60]">
                              {q.code}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{q.level}</span>
                            <span aria-hidden="true">·</span>
                            <span>{q.topic}</span>
                          </div>
                          <p className="mt-0.5 text-sm font-semibold text-[#1F3B60]">
                            {q.question}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Previously Created Sessions Quick List */}
            {sessions.length > 0 && (
              <section className="rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-5 shadow-sm space-y-3">
                <h2 className="font-display text-lg font-bold text-[#1F3B60]">
                  Daftar Sesi Ujian Tersimpan
                </h2>
                <div className="divide-y divide-[#E2D3BC]">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1F3B60]">{s.title}</p>
                        <p className="text-xs text-[#526785] font-mono tabular-nums">
                          ID: {s.id} · Kode: {s.code} · {s.results.length} siswa tercatat
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <TactileButton
                          variant="primary"
                          size="sm"
                          onClick={() => setProjectorSession(s)}
                        >
                          <QrCode className="h-4 w-4" />
                          Tampilkan QR Soal
                        </TactileButton>
                        <TactileButton
                          variant="indigo"
                          size="sm"
                          onClick={() => {
                            setActiveSessionId(s.id);
                            setActiveTab('rekap');
                          }}
                        >
                          <ScanLine className="h-4 w-4 text-[#FFC24F]" />
                          Scan & Rekap
                        </TactileButton>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          /* TAB 2: SCAN HASIL & REKAP NILAI */
          <div className="space-y-6">
            {sessions.length === 0 ? (
              <section className="rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-8 text-center space-y-4">
                <QrCode className="mx-auto h-10 w-10 text-[#2B7A9B]" />
                <div className="space-y-1">
                  <h2 className="font-display text-xl font-bold text-[#1F3B60]">
                    Belum Ada Sesi Ujian
                  </h2>
                  <p className="text-sm text-[#526785]">
                    Buat sesi ujian terlebih dahulu untuk mendapatkan QR soal dan merekap nilai siswa.
                  </p>
                </div>
                <TactileButton variant="primary" size="md" onClick={() => setActiveTab('buat')}>
                  Buat Ujian Pertama
                </TactileButton>
              </section>
            ) : (
              currentSession && (
                <>
                  {/* Session Selector & Action Bar */}
                  <section className="rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-5 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div className="flex-1 min-w-[240px]">
                        <label
                          htmlFor="select-exam-session"
                          className="block text-xs font-bold text-[#1F3B60] mb-1.5"
                        >
                          Pilih Sesi Ujian Aktif
                        </label>
                        <select
                          id="select-exam-session"
                          value={currentSession.id}
                          onChange={(e) => {
                            setActiveSessionId(e.target.value);
                            setScanBanner(null);
                          }}
                          className="w-full min-h-[44px] rounded-xl border-2 border-[#E2D3BC] bg-white px-3.5 text-sm font-semibold text-[#1F3B60] focus:border-[#2B7A9B] focus:outline-none"
                        >
                          {sessions.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.title} ({s.id} · {s.results.length} siswa)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <TactileButton
                          variant="primary"
                          size="md"
                          onClick={() => {
                            onClickSound();
                            setScanModalError(null);
                            setScannerOpen(true);
                          }}
                        >
                          <ScanLine className="h-4 w-4" />
                          Scan QR Hasil Siswa
                        </TactileButton>

                        <TactileButton
                          variant="indigo"
                          size="md"
                          disabled={currentSession.results.length === 0}
                          onClick={() => handleDownloadCsv(currentSession)}
                        >
                          <Download className="h-4 w-4 text-[#FFC24F]" />
                          Unduh CSV
                        </TactileButton>

                        <TactileButton
                          variant="neutral"
                          size="md"
                          onClick={() => setProjectorSession(currentSession)}
                        >
                          <Maximize2 className="h-4 w-4 text-[#2B7A9B]" />
                          QR Soal
                        </TactileButton>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2D3BC] pt-3 text-xs text-[#526785]">
                      <span className="font-mono tabular-nums">
                        Kode Ujian: <strong className="text-[#1F3B60]">{currentSession.code}</strong>
                      </span>
                      <div className="flex items-center gap-3">
                        {currentSession.results.length > 0 && (
                          <button
                            type="button"
                            onClick={() => clearSessionResults(currentSession.id)}
                            className="text-xs font-semibold text-[#A13021] hover:underline cursor-pointer"
                          >
                            Kosongkan Nilai Sesi
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteSession(currentSession.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#A13021] hover:underline cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus Sesi
                        </button>
                      </div>
                    </div>

                    {scanBanner && (
                      <p
                        role="status"
                        className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                          scanBanner.type === 'success'
                            ? 'border-[#2E9B6B]/40 bg-[#2E9B6B]/10 text-[#1E6B49]'
                            : 'border-[#E05A47]/40 bg-[#E05A47]/10 text-[#A13021]'
                        }`}
                      >
                        {scanBanner.text}
                      </p>
                    )}
                  </section>

                  {/* Student Score Table + Wrong Questions Summary */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <section className="lg:col-span-8 rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-5 shadow-sm space-y-3">
                      <div className="flex items-center justify-between border-b border-[#E2D3BC] pb-3">
                        <h2 className="font-display text-lg font-bold text-[#1F3B60]">
                          Rekap Nilai Siswa
                        </h2>
                        <span className="font-mono tabular-nums text-xs font-bold text-[#526785]">
                          {currentSession.results.length} siswa tercatat
                        </span>
                      </div>

                      {currentSession.results.length === 0 ? (
                        <div className="py-10 text-center space-y-3">
                          <p className="text-sm text-[#526785]">
                            Belum ada hasil siswa yang dipindai untuk sesi{' '}
                            <span className="font-mono font-bold text-[#1F3B60]">
                              {currentSession.id}
                            </span>
                            .
                          </p>
                          <TactileButton
                            variant="primary"
                            size="sm"
                            onClick={() => {
                              setScanModalError(null);
                              setScannerOpen(true);
                            }}
                          >
                            <ScanLine className="h-4 w-4" />
                            Pindai QR Hasil Pertama
                          </TactileButton>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs sm:text-sm border-collapse">
                            <thead>
                              <tr className="border-b border-[#E2D3BC] text-xs font-bold text-[#526785]">
                                <th className="py-2 pr-3">Nama</th>
                                <th className="py-2 px-2">Kelas</th>
                                <th className="py-2 px-2 text-right">Nilai</th>
                                <th className="py-2 px-2 text-right">Simulasi</th>
                                <th className="py-2 px-2 text-right">PG</th>
                                <th className="py-2 px-2 text-right">Coba</th>
                                <th className="py-2 px-2">Salah</th>
                                <th className="py-2 pl-2">Waktu</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E2D3BC]/60">
                              {currentSession.results.map((r, idx) => (
                                <tr key={`${r.nama}-${r.kelas}-${idx}`} className="hover:bg-[#F5EAD8]/40">
                                  <td className="py-2.5 pr-3 font-semibold text-[#1F3B60]">
                                    {r.nama}
                                  </td>
                                  <td className="py-2.5 px-2 text-[#526785]">{r.kelas}</td>
                                  <td className="py-2.5 px-2 text-right font-mono tabular-nums font-bold text-[#1F3B60]">
                                    {r.nilai}
                                  </td>
                                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#526785]">
                                    {r.simNilai}
                                  </td>
                                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#526785]">
                                    {r.pgNilai}
                                  </td>
                                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#526785]">
                                    {r.percobaan}
                                  </td>
                                  <td className="py-2.5 px-2 font-mono text-xs text-[#A13021]">
                                    {r.salah.length > 0 ? r.salah.join(', ') : '-'}
                                  </td>
                                  <td className="py-2.5 pl-2 font-mono tabular-nums text-xs text-[#526785] whitespace-nowrap">
                                    {r.waktu}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>

                    <section className="lg:col-span-4 rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-5 shadow-sm space-y-3">
                      <div className="border-b border-[#E2D3BC] pb-3">
                        <h2 className="font-display text-lg font-bold text-[#1F3B60]">
                          Soal Paling Banyak Salah
                        </h2>
                        <p className="text-xs text-[#526785]">
                          Urutan butir yang perlu dibahas bersama kelas.
                        </p>
                      </div>

                      {currentSession.results.length === 0 ? (
                        <p className="py-6 text-xs text-[#526785]">
                          Statistik akan muncul otomatis setelah minimal satu hasil siswa dipindai.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {wrongStats.map((stat) => {
                            const pct =
                              stat.totalStudents > 0
                                ? Math.round((stat.wrongCount / stat.totalStudents) * 100)
                                : 0;
                            return (
                              <div key={stat.code} className="space-y-1">
                                <div className="flex items-start justify-between gap-2 text-xs">
                                  <span className="font-semibold text-[#1F3B60] line-clamp-2">
                                    {stat.label}
                                  </span>
                                  <span className="font-mono tabular-nums font-bold text-[#A13021] whitespace-nowrap shrink-0">
                                    {stat.wrongCount}/{stat.totalStudents}
                                  </span>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2D3BC]/60">
                                  <div
                                    className="h-full rounded-full bg-[#E05A47]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  </div>
                </>
              )
            )}
          </div>
        )}
      </main>

      {/* Projector QR Modal */}
      <Modal
        open={projectorSession !== null}
        onClose={() => setProjectorSession(null)}
        title={projectorSession ? `QR Ujian — ${projectorSession.title}` : 'QR Ujian'}
        maxWidthClass="max-w-lg"
      >
        {projectorSession && (
          <div className="flex flex-col items-center text-center space-y-4">
            <p className="text-sm text-[#526785]">
              Tampilkan di proyektor agar siswa dapat memindai QR atau memasukkan kode sesi di bawah.
            </p>

            <QrCodeCanvas
              value={buildExamQrPayload(projectorSession.code, origin)}
              size={280}
              label={`QR Soal Sesi ${projectorSession.id}`}
              downloadFileName={`qr-soal-${projectorSession.id}.png`}
            />

            <div className="w-full rounded-xl border border-[#E2D3BC] bg-[#F5EAD8] p-3.5 space-y-2">
              <p className="text-xs font-semibold text-[#526785]">Kode Sesi Manual</p>
              <p className="font-mono text-base sm:text-lg font-bold tracking-wide text-[#1F3B60] break-all">
                {projectorSession.code}
              </p>
              <button
                type="button"
                onClick={() => handleCopyCode(projectorSession.code)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D3BC] bg-white px-3.5 py-2 text-xs font-semibold text-[#1F3B60] hover:bg-[#FFFBF2] cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-4 w-4 text-[#2E9B6B]" />
                    <span>Kode Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[#2B7A9B]" />
                    <span>Salin Kode Sesi</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Teacher Result QR Scanner Modal */}
      <QrScannerModal
        open={scannerOpen}
        onClose={() => {
          setScannerOpen(false);
          setScanModalError(null);
        }}
        title={
          currentSession
            ? `Pindai QR Hasil (Sesi ${currentSession.id})`
            : 'Pindai QR Hasil Siswa'
        }
        description="Pindai QR hasil dari layar HP siswa. Hasil dari sesi lain atau siswa yang sama akan ditolak otomatis."
        inputPlaceholder="Tempel teks FSR1:{...} atau unggah gambar QR"
        onDetect={handleScanResultDetect}
        externalError={scanModalError}
      />
    </div>
  );
}
