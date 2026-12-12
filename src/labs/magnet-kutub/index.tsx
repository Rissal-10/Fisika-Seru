import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPlus,
  Compass,
  Magnet,
  RotateCcw,
  Star,
} from 'lucide-react';
import { LabShell } from '../../components/layout/LabShell';
import { MissionModal } from '../../components/ui/MissionModal';
import { MissionPanelCard } from '../../components/ui/MissionPanelCard';
import { Modal } from '../../components/ui/Modal';
import { SpeakButton } from '../../components/ui/SpeakButton';
import { TactileButton } from '../../components/ui/TactileButton';
import { comparePrediction, PredictionComparison } from '../../data/predictions';
import { BOTI_STICKERS } from '../../data/stickers';
import { LabMode, ModuleId, ObservationRecord, SharedLabRoutingProps } from '../../types/lab';
import {
  evaluateCarMagnetForce,
  MAGNET_MISSIONS,
  MAGNET_TEST_ITEMS,
  Pole,
} from './physics';

interface MagnetKutubLabProps extends SharedLabRoutingProps {
  onBack: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  sound: {
    playClick: () => void;
    playPop: () => void;
    playChime: () => void;
    playNudge: () => void;
  };
  getMissionStars: (moduleId: ModuleId, missionId: string) => number;
  onRecordStars: (moduleId: ModuleId, missionId: string, stars: number) => void;
  observationCount: number;
  onAddObservation: (record: Omit<ObservationRecord, 'id' | 'timestamp'>) => void;
  onOpenObservations: () => void;
}

export function MagnetKutubLab({
  onBack,
  isMuted,
  onToggleMute,
  sound,
  getMissionStars,
  onRecordStars,
  observationCount,
  onAddObservation,
  onOpenObservations,
  initialMode,
  initialMissionIdx,
  getMissionAttempts,
  onRecordAttempt,
  onOpenResultCard,
}: MagnetKutubLabProps) {
  const safeInitialMissionIdx =
    typeof initialMissionIdx === 'number'
      ? Math.max(0, Math.min(MAGNET_MISSIONS.length - 1, initialMissionIdx))
      : 0;
  const [mode, setMode] = useState<LabMode>(initialMode ?? 'sandbox');
  const [missionIdx, setMissionIdx] = useState(safeInitialMissionIdx);
  const [subActivity, setSubActivity] = useState<'pilah' | 'mobil'>(() =>
    initialMode === 'mission'
      ? MAGNET_MISSIONS[safeInitialMissionIdx].subActivity
      : 'pilah',
  );

  // Activity 1: Sort items
  const [sortedBins, setSortedBins] = useState<Record<string, 'magnetic' | 'non' | null>>({});
  const [lastTested, setLastTested] = useState<{ id: string; msg: string; stuck: boolean } | null>(null);

  // Activity 2: Pole repulsion car
  const [magnetPole, setMagnetPole] = useState<Pole>('S');
  const [carPole, setCarPole] = useState<Pole>('U');
  const [showFieldLines, setShowFieldLines] = useState(true);
  const [carPosPct, setCarPosPct] = useState(25);
  const [carFeedback, setCarFeedback] = useState('Atur kutub magnet dan tekan Dorong Mobil!');

  const [movesCount, setMovesCount] = useState(0);
  const [showHintModal, setShowHintModal] = useState(false);
  const [wonStars, setWonStars] = useState<number | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [selectedGuess, setSelectedGuess] = useState<string | null>(null);
  const [actualPredictionOutcome, setActualPredictionOutcome] = useState<string | null>(null);
  const [unlockedStickerTitle, setUnlockedStickerTitle] = useState<string | null>(null);

  const missionWonRef = useRef(false);
  const attemptRecordedRef = useRef(false);
  const activeMission = MAGNET_MISSIONS[missionIdx];

  const predictionComparison: PredictionComparison | null = useMemo(
    () => comparePrediction(selectedGuess, actualPredictionOutcome),
    [actualPredictionOutcome, selectedGuess],
  );

  const markMissionAttempt = () => {
    if (mode === 'mission' && !attemptRecordedRef.current) {
      attemptRecordedRef.current = true;
      onRecordAttempt?.('magnet-kutub', activeMission.id);
    }
  };

  const loadMission = (idx: number) => {
    const m = MAGNET_MISSIONS[idx];
    setSubActivity(m.subActivity);
    setSortedBins({});
    setLastTested(null);
    setCarPosPct(25);
    setCarPole(m.requiredCarPole ?? 'U');
    setMagnetPole(m.requiredCarPole === 'S' ? 'U' : 'S');
    setShowFieldLines(m.requireFieldLines ? false : true);
    setCarFeedback('Atur kutub magnet dan tekan Dorong Mobil!');
    setMovesCount(0);
    setSelectedGuess(null);
    setActualPredictionOutcome(null);
    setUnlockedStickerTitle(null);
    setWonStars(null);
    missionWonRef.current = false;
    attemptRecordedRef.current = false;
  };

  useEffect(() => {
    if (initialMode === 'mission') {
      loadMission(safeInitialMissionIdx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleModeChange = (nextMode: LabMode) => {
    sound.playClick();
    setMode(nextMode);
    if (nextMode === 'mission') {
      loadMission(missionIdx);
    } else {
      setSortedBins({});
      setLastTested(null);
      setCarPosPct(25);
      setMovesCount(0);
      setWonStars(null);
      missionWonRef.current = false;
    }
  };

  const handleReset = () => {
    sound.playClick();
    if (mode === 'mission') {
      loadMission(missionIdx);
    } else {
      setSortedBins({});
      setLastTested(null);
      setCarPosPct(25);
      setMovesCount(0);
    }
  };

  const handleSortItem = (itemId: string, bin: 'magnetic' | 'non') => {
    const item = MAGNET_TEST_ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    markMissionAttempt();
    if (item.id === 'koin') {
      setActualPredictionOutcome('Diam (Non-magnetis)');
    }
    const isCorrect =
      (bin === 'magnetic' && item.isMagnetic) || (bin === 'non' && !item.isMagnetic);
    if (isCorrect) {
      sound.playPop();
      setSortedBins((prev) => ({ ...prev, [itemId]: bin }));
      setLastTested({
        id: itemId,
        msg: item.isMagnetic
          ? `Klik-Nempel! ${item.label} (${item.materialNote}) tertarik magnet.`
          : `Benar! ${item.label} (${item.materialNote}) tidak ditarik magnet.`,
        stuck: item.isMagnetic,
      });
    } else {
      sound.playNudge();
      setLastTested({
        id: itemId,
        msg: item.isMagnetic
          ? `Ups! ${item.label} terbuat dari ${item.materialNote} sehingga menempel ke magnet.`
          : `Ups! ${item.label} terbuat dari ${item.materialNote} sehingga tidak ditarik magnet.`,
        stuck: false,
      });
    }
    setMovesCount((c) => c + 1);
  };

  const handlePushCar = () => {
    markMissionAttempt();
    const res = evaluateCarMagnetForce(magnetPole, carPole, 0.45);
    setActualPredictionOutcome(res.forceDirection === 'repel' ? 'Ditolak' : 'Ditarik');
    setMovesCount((c) => c + 1);
    if (res.forceDirection === 'repel') {
      sound.playPop();
      setCarPosPct(90);
      setCarFeedback(`Tolakan kutub ${magnetPole}–${carPole}! Mobil meluncur ke garis finis!`);
    } else {
      sound.playNudge();
      setCarPosPct(12);
      setCarFeedback(`Tarikan kutub ${magnetPole}–${carPole}! Mobil tertarik mundur ke magnet.`);
    }
  };

  // Evaluate mission completion
  useEffect(() => {
    if (mode !== 'mission' || missionWonRef.current) return;
    if (activeMission.subActivity === 'pilah') {
      const allCorrect = MAGNET_TEST_ITEMS.every((item) => {
        const chosen = sortedBins[item.id];
        return (item.isMagnetic && chosen === 'magnetic') || (!item.isMagnetic && chosen === 'non');
      });
      if (allCorrect) {
        missionWonRef.current = true;
        if (!attemptRecordedRef.current) {
          attemptRecordedRef.current = true;
          onRecordAttempt?.('magnet-kutub', activeMission.id);
        }
        const willUnlock =
          getMissionStars('magnet-kutub', activeMission.id) === 0 &&
          MAGNET_MISSIONS.every(
            (m) => m.id === activeMission.id || getMissionStars('magnet-kutub', m.id) > 0,
          );
        setUnlockedStickerTitle(
          willUnlock
            ? BOTI_STICKERS.find((s) => s.moduleId === 'magnet-kutub')?.title ?? null
            : null,
        );
        const stars = movesCount <= 5 ? 3 : movesCount <= 8 ? 2 : 1;
        setWonStars(stars);
        onRecordStars('magnet-kutub', activeMission.id, stars);
        sound.playChime();
      }
    } else if (activeMission.subActivity === 'mobil') {
      const poleOk =
        (!activeMission.requiredMagnetPole || magnetPole === activeMission.requiredMagnetPole) &&
        (!activeMission.requiredCarPole || carPole === activeMission.requiredCarPole);
      const fieldOk = !activeMission.requireFieldLines || showFieldLines;
      if (carPosPct >= 85 && poleOk && fieldOk) {
        const timer = setTimeout(() => {
          if (missionWonRef.current) return;
          missionWonRef.current = true;
          if (!attemptRecordedRef.current) {
            attemptRecordedRef.current = true;
            onRecordAttempt?.('magnet-kutub', activeMission.id);
          }
          const willUnlock =
            getMissionStars('magnet-kutub', activeMission.id) === 0 &&
            MAGNET_MISSIONS.every(
              (m) => m.id === activeMission.id || getMissionStars('magnet-kutub', m.id) > 0,
            );
          setUnlockedStickerTitle(
            willUnlock
              ? BOTI_STICKERS.find((s) => s.moduleId === 'magnet-kutub')?.title ?? null
              : null,
          );
          const stars = movesCount <= 3 ? 3 : movesCount <= 5 ? 2 : 1;
          setWonStars(stars);
          onRecordStars('magnet-kutub', activeMission.id, stars);
          sound.playChime();
        }, 500);
        return () => clearTimeout(timer);
      }
    }
  }, [
    activeMission,
    carPole,
    carPosPct,
    getMissionStars,
    magnetPole,
    mode,
    movesCount,
    onRecordAttempt,
    onRecordStars,
    showFieldLines,
    sortedBins,
    sound,
  ]);

  const handleRecordObservation = () => {
    sound.playPop();
    onAddObservation({
      moduleId: 'magnet-kutub',
      moduleLabel: 'Magnet & Kutub',
      summary:
        subActivity === 'pilah'
          ? `${Object.values(sortedBins).filter(Boolean).length}/5 benda terpilah`
          : `Kutub ${magnetPole} vs ${carPole} (${magnetPole === carPole ? 'Tolak-Menolak' : 'Tarik-Menarik'})`,
      metrics: {
        Aktivitas: subActivity === 'pilah' ? 'Pilah Benda' : 'Mobil Kutub',
        'Posisi Mobil': `${carPosPct}%`,
      },
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const leftPanel = (
    <>
      {mode === 'mission' && (
        <MissionPanelCard
          moduleId="magnet-kutub"
          missions={MAGNET_MISSIONS}
          missionIdx={missionIdx}
          getStars={(id) => getMissionStars('magnet-kutub', id)}
          onSelectMission={(idx) => {
            sound.playClick();
            setMissionIdx(idx);
            loadMission(idx);
          }}
          onOpenHint={() => {
            sound.playClick();
            setShowHintModal(true);
          }}
          isMuted={isMuted}
          selectedGuess={selectedGuess}
          onSelectGuess={(guess) => {
            sound.playClick();
            setSelectedGuess(guess);
          }}
          predictionComparison={predictionComparison}
          onOpenResultCard={
            onOpenResultCard
              ? () =>
                  onOpenResultCard(
                    'magnet-kutub',
                    activeMission.title,
                    getMissionStars('magnet-kutub', activeMission.id),
                    getMissionAttempts?.('magnet-kutub', activeMission.id) ?? 1,
                  )
              : undefined
          }
        />
      )}

      {/* Activity Switch */}
      <div className="space-y-1.5">
        <span className="block font-display text-sm font-bold text-[#1F3B60]">
          Kegiatan Magnet
        </span>
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-1">
          <button
            type="button"
            disabled={mode === 'mission' && activeMission.subActivity !== 'pilah'}
            onClick={() => {
              sound.playClick();
              setSubActivity('pilah');
            }}
            aria-pressed={subActivity === 'pilah'}
            className={`min-h-[44px] rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer disabled:opacity-50 ${
              subActivity === 'pilah'
                ? 'bg-[#1F3B60] text-[#F5EAD8]'
                : 'text-[#1F3B60] hover:bg-[#F5EAD8]'
            }`}
          >
            Pilah Benda
          </button>
          <button
            type="button"
            disabled={mode === 'mission' && activeMission.subActivity !== 'mobil'}
            onClick={() => {
              sound.playClick();
              setSubActivity('mobil');
            }}
            aria-pressed={subActivity === 'mobil'}
            className={`min-h-[44px] rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer disabled:opacity-50 ${
              subActivity === 'mobil'
                ? 'bg-[#1F3B60] text-[#F5EAD8]'
                : 'text-[#1F3B60] hover:bg-[#F5EAD8]'
            }`}
          >
            Mobil Kutub
          </button>
        </div>
      </div>

      {subActivity === 'mobil' ? (
        <>
          <div className="space-y-2 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-3">
            <span className="block font-display text-xs font-bold text-[#1F3B60]">
              Kutub Magnet Pendorong
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['U', 'S'] as Pole[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setMagnetPole(p);
                    setCarPosPct(25);
                  }}
                  aria-pressed={magnetPole === p}
                  className={`min-h-[44px] rounded-lg border text-xs font-bold cursor-pointer ${
                    magnetPole === p
                      ? p === 'U'
                        ? 'border-[#B83E2D] bg-[#E05A47] text-white'
                        : 'border-[#1F3B60] bg-[#2B7A9B] text-white'
                      : 'border-[#E2D3BC] bg-[#F5EAD8] text-[#1F3B60]'
                  }`}
                >
                  Hadap {p === 'U' ? 'Utara (U)' : 'Selatan (S)'}
                </button>
              ))}
            </div>

            <span className="block font-display text-xs font-bold text-[#1F3B60] pt-1">
              Kutub Belakang Mobil
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['U', 'S'] as Pole[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setCarPole(p);
                    setCarPosPct(25);
                  }}
                  aria-pressed={carPole === p}
                  className={`min-h-[44px] rounded-lg border text-xs font-bold cursor-pointer ${
                    carPole === p
                      ? p === 'U'
                        ? 'border-[#B83E2D] bg-[#E05A47] text-white'
                        : 'border-[#1F3B60] bg-[#2B7A9B] text-white'
                      : 'border-[#E2D3BC] bg-[#F5EAD8] text-[#1F3B60]'
                  }`}
                >
                  Kutub {p}
                </button>
              ))}
            </div>
          </div>

          <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-1.5 text-xs sm:text-sm font-medium text-[#1F3B60]">
            <span className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#2B7A9B]" />
              Garis Medan Magnet
            </span>
            <input
              type="checkbox"
              checked={showFieldLines}
              onChange={(e) => {
                sound.playClick();
                setShowFieldLines(e.target.checked);
              }}
              className="h-5 w-5 accent-[#1F3B60]"
            />
          </label>

          <TactileButton variant="primary" size="sm" className="w-full" onClick={handlePushCar}>
            <Magnet className="h-4 w-4" />
            Dorong Mobil!
          </TactileButton>
        </>
      ) : (
        <div className="rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-3 text-xs leading-relaxed text-[#526785]">
          Pilih setiap benda di papan, lalu tentukan apakah benda tersebut{' '}
          <strong className="text-[#1F3B60]">Ditarik Magnet</strong> atau{' '}
          <strong className="text-[#1F3B60]">Tidak Ditarik</strong>.
        </div>
      )}

      <div className="mt-auto grid grid-cols-2 gap-2 border-t border-[#E2D3BC] pt-2.5">
        <TactileButton variant="danger" size="sm" onClick={handleReset}>
          <RotateCcw className="h-4 w-4" />
          Reset
        </TactileButton>
        <TactileButton variant="data" size="sm" onClick={handleRecordObservation}>
          <ClipboardPlus className="h-4 w-4" />
          {savedToast ? 'Tersimpan!' : 'Catat Data'}
        </TactileButton>
      </div>
    </>
  );

  const canvasArea =
    subActivity === 'pilah' ? (
      <div className="relative flex-1 flex flex-col bg-gradient-to-b from-[#FFFBF2] to-[#F5EAD8]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/80 px-4 py-2 text-xs sm:text-sm">
          <span className="font-medium text-[#1F3B60]">
            {lastTested
              ? lastTested.msg
              : 'Klik tombol pilihan di bawah tiap benda untuk mengujinya dengan magnet!'}
          </span>
          <span className="font-mono text-xs tabular-nums text-[#526785]">
            Terpilah: {Object.values(sortedBins).filter(Boolean).length} / 5
          </span>
        </div>

        <div className="flex-1 p-4 sm:p-6 flex flex-col justify-center gap-6">
          {/* Magnet Bar Header */}
          <div className="mx-auto flex flex-col items-center gap-2">
            <div className="flex items-center rounded-xl overflow-hidden border-2 border-[#1F3B60] shadow-sm">
              <div className="bg-[#E05A47] px-7 py-2.5 font-display text-lg font-bold text-white">
                U (Utara)
              </div>
              <div className="bg-[#2B7A9B] px-7 py-2.5 font-display text-lg font-bold text-white">
                S (Selatan)
              </div>
            </div>
            <span className="text-xs font-medium text-[#526785]">
              Uji setiap benda di bawah ini apakah menempel pada magnet batang
            </span>
          </div>

          <div className="flex flex-wrap justify-center gap-3.5 max-w-4xl mx-auto w-full">
            {MAGNET_TEST_ITEMS.map((item) => {
              const sorted = sortedBins[item.id];
              return (
                <div
                  key={item.id}
                  className={`w-full sm:w-[250px] rounded-2xl border-2 p-4 bg-[#FFFBF2] flex flex-col gap-3 transition-all ${
                    sorted === 'magnetic'
                      ? 'border-[#2E9B6B] ring-2 ring-[#2E9B6B]/30'
                      : sorted === 'non'
                        ? 'border-[#2B7A9B] ring-2 ring-[#2B7A9B]/30'
                        : 'border-[#E2D3BC]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 shrink-0 rounded-xl border border-[#E2D3BC] bg-[#F5EAD8] flex items-center justify-center">
                      {item.id === 'klip' && (
                        <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                          <path d="M12 24 V12 a6 6 0 0 1 12 0 v13 a4 4 0 0 1 -8 0 V13 a2 2 0 0 1 4 0 v10" fill="none" stroke="#1F3B60" strokeWidth="2.5" strokeLinecap="round" />
                        </svg>
                      )}
                      {item.id === 'sendok' && (
                        <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                          <ellipse cx="18" cy="11" rx="6" ry="7.5" fill="#D97706" stroke="#1F3B60" strokeWidth="2" />
                          <rect x="16" y="18" width="4" height="14" rx="2" fill="#B45309" stroke="#1F3B60" strokeWidth="1.5" />
                        </svg>
                      )}
                      {item.id === 'koin' && (
                        <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                          <circle cx="18" cy="18" r="11" fill="#E2E8F0" stroke="#1F3B60" strokeWidth="2.2" />
                          <circle cx="18" cy="18" r="7" fill="none" stroke="#64748B" strokeWidth="1.5" strokeDasharray="3 2" />
                        </svg>
                      )}
                      {item.id === 'paku' && (
                        <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                          <rect x="11" y="7" width="14" height="4" rx="1.5" fill="#475569" stroke="#1F3B60" strokeWidth="1.8" />
                          <polygon points="16,11 20,11 19,29 18,32 17,29" fill="#94A3B8" stroke="#1F3B60" strokeWidth="1.5" />
                        </svg>
                      )}
                      {item.id === 'botol' && (
                        <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                          <rect x="15" y="5" width="6" height="4" rx="1" fill="#2B7A9B" />
                          <rect x="11" y="9" width="14" height="21" rx="4" fill="#BAE6FD" stroke="#1F3B60" strokeWidth="2" />
                        </svg>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-sm font-bold text-[#1F3B60] truncate">
                        {item.label}
                      </h3>
                      <p className="text-xs text-[#526785]">Bahan: {item.materialNote}</p>
                    </div>
                    {sorted && (
                      <CheckCircle2
                        className={`h-5 w-5 shrink-0 ${sorted === 'magnetic' ? 'text-[#2E9B6B]' : 'text-[#2B7A9B]'}`}
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 mt-auto">
                    <button
                      type="button"
                      onClick={() => handleSortItem(item.id, 'magnetic')}
                      className={`min-h-[44px] rounded-lg border px-2 py-1 text-xs font-semibold cursor-pointer ${
                        sorted === 'magnetic'
                          ? 'border-[#2E9B6B] bg-[#2E9B6B] text-white'
                          : 'border-[#E2D3BC] bg-[#F5EAD8] text-[#1F3B60] hover:bg-white'
                      }`}
                    >
                      Ditarik Magnet
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSortItem(item.id, 'non')}
                      className={`min-h-[44px] rounded-lg border px-2 py-1 text-xs font-semibold cursor-pointer ${
                        sorted === 'non'
                          ? 'border-[#2B7A9B] bg-[#2B7A9B] text-white'
                          : 'border-[#E2D3BC] bg-[#F5EAD8] text-[#1F3B60] hover:bg-white'
                      }`}
                    >
                      Tidak Ditarik
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    ) : (
      <div className="relative flex-1 flex flex-col lg:min-h-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/80 px-4 py-2 text-xs sm:text-sm">
          <span className="font-medium text-[#1F3B60]">{carFeedback}</span>
          <span className="font-mono text-xs tabular-nums text-[#526785]">
            Jarak: {carPosPct}%
          </span>
        </div>

        <div className="relative flex-1 min-h-[240px] lg:min-h-0 bg-gradient-to-b from-[#FFFBF2] to-[#F5EAD8]/70 px-3 py-2 flex items-center justify-center">
          <svg
            viewBox="0 0 680 340"
            className="w-full h-full max-h-[520px]"
            aria-label="Lintasan mobil magnet"
          >
            {/* Track & Finish Line */}
            <rect x="24" y="240" width="632" height="72" rx="14" fill="#E2D3BC" stroke="#D5C2A3" strokeWidth="1.5" />
            <line x1="60" y1="240" x2="620" y2="240" stroke="#1F3B60" strokeWidth="4" />
            <rect x="575" y="130" width="8" height="110" fill="#1F3B60" />
            <polygon points="583,130 635,148 583,166" fill="#2E9B6B" />
            <text x="580" y="122" textAnchor="middle" fill="#1E6B49" fontSize="12" fontWeight="bold">
              FINIS
            </text>

            {/* Field lines when active */}
            {showFieldLines && (
              <g fill="none" stroke="#2B7A9B" strokeWidth="2" strokeDasharray="6 5" opacity="0.65">
                <ellipse cx="115" cy="195" rx="75" ry="44" />
                <ellipse cx="115" cy="195" rx="110" ry="66" />
              </g>
            )}

            {/* Pusher Bar Magnet on Left */}
            <g transform="translate(55, 175)">
              <rect
                x="0"
                y="0"
                width="60"
                height="40"
                fill={magnetPole === 'U' ? '#2B7A9B' : '#E05A47'}
                stroke="#1F3B60"
                strokeWidth="2.5"
              />
              <rect
                x="60"
                y="0"
                width="60"
                height="40"
                fill={magnetPole === 'U' ? '#E05A47' : '#2B7A9B'}
                stroke="#1F3B60"
                strokeWidth="2.5"
              />
              <text x="30" y="26" textAnchor="middle" fill="#FFFBF2" fontSize="16" fontWeight="bold">
                {magnetPole === 'U' ? 'S' : 'U'}
              </text>
              <text x="90" y="26" textAnchor="middle" fill="#FFFBF2" fontSize="16" fontWeight="bold">
                {magnetPole}
              </text>
            </g>

            {/* Toy Car with Rear Magnet */}
            {(() => {
              const carX = 185 + ((carPosPct - 12) / 88) * 370;
              return (
                <g transform={`translate(${carX}, 178)`} style={{ transition: 'transform 0.55s ease-out' }}>
                  <rect x="18" y="6" width="84" height="36" rx="10" fill="#FFC24F" stroke="#1F3B60" strokeWidth="3" />
                  <rect
                    x="0"
                    y="12"
                    width="24"
                    height="24"
                    rx="4"
                    fill={carPole === 'U' ? '#E05A47' : '#2B7A9B'}
                    stroke="#1F3B60"
                    strokeWidth="2.5"
                  />
                  <text x="12" y="29" textAnchor="middle" fill="#FFFBF2" fontSize="13" fontWeight="bold">
                    {carPole}
                  </text>
                  <circle cx="38" cy="46" r="12" fill="#1F3B60" />
                  <circle cx="84" cy="46" r="12" fill="#1F3B60" />
                  <circle cx="38" cy="46" r="5" fill="#F5EAD8" />
                  <circle cx="84" cy="46" r="5" fill="#F5EAD8" />
                </g>
              );
            })()}
          </svg>
        </div>
      </div>
    );

  const bottomRack = (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-[#1F3B60]">
      <span>
        Kutub sejenis (<span className="text-[#E05A47]">U–U</span> /{' '}
        <span className="text-[#2B7A9B]">S–S</span>) tolak-menolak; kutub berbeda saling tarik-menarik!
      </span>
    </div>
  );

  return (
    <>
      <LabShell
        title="Taman Magnet & Kutub"
        mode={mode}
        onModeChange={handleModeChange}
        onBack={onBack}
        isMuted={isMuted}
        onToggleMute={onToggleMute}
        observationCount={observationCount}
        onOpenObservations={onOpenObservations}
        leftPanel={leftPanel}
        canvasArea={canvasArea}
        bottomRack={bottomRack}
      />

      <Modal
        open={showHintModal}
        onClose={() => setShowHintModal(false)}
        title={`Petunjuk BOTI — ${activeMission.title}`}
      >
        <p className="text-sm leading-relaxed text-[#1F3B60]">{activeMission.hint}</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#526785]">
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-[#FFC24F] text-[#E09F2D]" />
            Selesaikan dengan langkah sedikit untuk 3 bintang
          </span>
          <div className="flex items-center gap-2">
            <SpeakButton text={activeMission.hint} isMuted={isMuted} />
            <TactileButton variant="primary" size="sm" onClick={() => setShowHintModal(false)}>
              Mengerti
            </TactileButton>
          </div>
        </div>
      </Modal>

      <MissionModal
        open={wonStars !== null}
        onClose={() => setWonStars(null)}
        missionTitle={activeMission.title}
        stars={wonStars ?? 1}
        explanation={activeMission.explanation}
        hasNextMission={missionIdx < MAGNET_MISSIONS.length - 1}
        onRetry={() => loadMission(missionIdx)}
        onNextMission={() => {
          const next = missionIdx + 1;
          setMissionIdx(next);
          loadMission(next);
        }}
        isMuted={isMuted}
        predictionComparison={predictionComparison}
        attempts={getMissionAttempts?.('magnet-kutub', activeMission.id)}
        unlockedStickerTitle={unlockedStickerTitle}
        onOpenResultCard={
          onOpenResultCard
            ? () =>
                onOpenResultCard(
                  'magnet-kutub',
                  activeMission.title,
                  Math.max(wonStars ?? 0, getMissionStars('magnet-kutub', activeMission.id)),
                  getMissionAttempts?.('magnet-kutub', activeMission.id) ?? 1,
                )
            : undefined
        }
      />
    </>
  );
}
