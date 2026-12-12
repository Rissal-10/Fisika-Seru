import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  ClipboardPlus,
  RotateCcw,
  Ruler,
  Star,
  Volume2,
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
import { useIsCompactViewport } from '../../utils/useIsCompactViewport';
import {
  calculateWaveMetrics,
  WAVE_MISSIONS,
  WaveMedium,
  WaveState,
  WaveViewMode,
} from './physics';

interface GelombangBunyiLabProps extends SharedLabRoutingProps {
  onBack: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  sound: {
    playClick: () => void;
    playPop: () => void;
    playChime: () => void;
    playNudge: () => void;
    playTone: (freqHz: number, durationSec?: number) => void;
  };
  getMissionStars: (moduleId: ModuleId, missionId: string) => number;
  onRecordStars: (moduleId: ModuleId, missionId: string, stars: number) => void;
  observationCount: number;
  onAddObservation: (record: Omit<ObservationRecord, 'id' | 'timestamp'>) => void;
  onOpenObservations: () => void;
}

const DEFAULT_WAVE: WaveState = {
  freqHz: 340,
  amplitudePx: 50,
  medium: 'udara',
  viewMode: 'transversal',
};

export function GelombangBunyiLab({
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
}: GelombangBunyiLabProps) {
  const safeInitialMissionIdx =
    typeof initialMissionIdx === 'number'
      ? Math.max(0, Math.min(WAVE_MISSIONS.length - 1, initialMissionIdx))
      : 0;
  const [mode, setMode] = useState<LabMode>(initialMode ?? 'sandbox');
  const [missionIdx, setMissionIdx] = useState(safeInitialMissionIdx);
  const [wave, setWave] = useState<WaveState>(() =>
    initialMode === 'mission'
      ? { ...WAVE_MISSIONS[safeInitialMissionIdx].initialState }
      : DEFAULT_WAVE,
  );
  const [showRuler, setShowRuler] = useState(true);
  const [phase, setPhase] = useState(0);
  const [movesCount, setMovesCount] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [showHintModal, setShowHintModal] = useState(false);
  const [wonStars, setWonStars] = useState<number | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [selectedGuess, setSelectedGuess] = useState<string | null>(null);
  const [unlockedStickerTitle, setUnlockedStickerTitle] = useState<string | null>(null);

  const missionWonRef = useRef(false);
  const attemptRecordedRef = useRef(false);
  const isCompact = useIsCompactViewport();
  const activeMission = WAVE_MISSIONS[missionIdx];
  const metrics = useMemo(() => calculateWaveMetrics(wave), [wave]);

  const actualPredictionOutcome = useMemo(() => {
    if (activeMission.id === 'gb-m2') {
      if (wave.amplitudePx > activeMission.initialState.amplitudePx + 10 || wonStars !== null) {
        return 'Lebih Nyaring';
      }
      return null;
    }
    if (movesCount === 0) return null;
    if (wave.freqHz > activeMission.initialState.freqHz) return 'Makin Pendek';
    if (wave.freqHz < activeMission.initialState.freqHz) return 'Makin Panjang';
    return 'Makin Pendek';
  }, [activeMission.id, activeMission.initialState.amplitudePx, activeMission.initialState.freqHz, movesCount, wave.amplitudePx, wave.freqHz, wonStars]);

  const predictionComparison: PredictionComparison | null = useMemo(
    () => comparePrediction(selectedGuess, actualPredictionOutcome),
    [actualPredictionOutcome, selectedGuess],
  );

  // Continuous gentle wave animation throttled cleanly
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      if (dt >= 0.032) {
        lastTs = now;
        setPhase((p) => (p + dt * (wave.freqHz / 80)) % (Math.PI * 20));
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [wave.freqHz]);

  const loadMission = (idx: number) => {
    const m = WAVE_MISSIONS[idx];
    setWave({ ...m.initialState });
    setMovesCount(0);
    setUsedHint(false);
    setSelectedGuess(null);
    setUnlockedStickerTitle(null);
    setWonStars(null);
    missionWonRef.current = false;
    attemptRecordedRef.current = false;
  };

  const handleModeChange = (nextMode: LabMode) => {
    sound.playClick();
    setMode(nextMode);
    if (nextMode === 'mission') {
      loadMission(missionIdx);
    } else {
      setWave({ ...DEFAULT_WAVE });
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
      setWave({ ...DEFAULT_WAVE });
      setMovesCount(0);
    }
  };

  const updateWave = (patch: Partial<WaveState>) => {
    if (mode === 'mission' && !attemptRecordedRef.current) {
      attemptRecordedRef.current = true;
      onRecordAttempt?.('gelombang-bunyi', activeMission.id);
    }
    setWave((prev) => ({ ...prev, ...patch }));
    setMovesCount((c) => c + 1);
  };

  useEffect(() => {
    if (mode !== 'mission' || missionWonRef.current) return;
    if (activeMission.checkWin(wave)) {
      const timer = setTimeout(() => {
        if (missionWonRef.current) return;
        missionWonRef.current = true;
        if (!attemptRecordedRef.current) {
          attemptRecordedRef.current = true;
          onRecordAttempt?.('gelombang-bunyi', activeMission.id);
        }
        const willUnlock =
          getMissionStars('gelombang-bunyi', activeMission.id) === 0 &&
          WAVE_MISSIONS.every(
            (m) => m.id === activeMission.id || getMissionStars('gelombang-bunyi', m.id) > 0,
          );
        setUnlockedStickerTitle(
          willUnlock
            ? BOTI_STICKERS.find((s) => s.moduleId === 'gelombang-bunyi')?.title ?? null
            : null,
        );
        const stars = !usedHint && movesCount <= 6 ? 3 : movesCount <= 14 ? 2 : 1;
        setWonStars(stars);
        onRecordStars('gelombang-bunyi', activeMission.id, stars);
        sound.playChime();
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [
    activeMission,
    getMissionStars,
    mode,
    movesCount,
    onRecordAttempt,
    onRecordStars,
    sound,
    usedHint,
    wave,
  ]);

  const handleRecordObservation = () => {
    sound.playPop();
    onAddObservation({
      moduleId: 'gelombang-bunyi',
      moduleLabel: 'Gelombang & Bunyi',
      summary: `${wave.medium === 'udara' ? 'Udara' : 'Tali'} (v=${metrics.speedMps} m/s) · f = ${wave.freqHz} Hz`,
      metrics: {
        Amplitudo: `${wave.amplitudePx} px`,
        'Panjang λ': `${metrics.wavelengthM.toFixed(2)} m`,
        Periode: `${metrics.periodMs.toFixed(2)} ms`,
      },
      numericPoint: {
        x: wave.freqHz,
        y: Number(metrics.wavelengthM.toFixed(2)),
        xLabel: 'Frekuensi (Hz)',
        yLabel: 'Panjang Gelombang λ (m)',
      },
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const waveMaxX = isCompact ? 406 : 640;

  const buildWavePath = (freqHz: number, ampPx: number, phaseOffset: number) => {
    const pts: string[] = [];
    const k = (freqHz / 340) * 0.036;
    for (let x = 40; x <= waveMaxX; x += 8) {
      const y = 170 - ampPx * Math.sin(k * (x - 40) - phaseOffset);
      pts.push(`${x},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const livePath = buildWavePath(wave.freqHz, wave.amplitudePx, phase);
  const targetPath =
    mode === 'mission'
      ? buildWavePath(activeMission.targetFreqHz, activeMission.targetAmplitudePx, phase)
      : null;

  // Longitudinal particles along oscilloscope width
  const longitudinalParticles = useMemo(() => {
    const items: { x: number; y: number }[] = [];
    const k = (wave.freqHz / 340) * 0.036;
    const dispScale = wave.amplitudePx * 0.25;
    const cols = isCompact ? 17 : 28;
    for (let row = 0; row < 5; row++) {
      const y = 115 + row * 28;
      for (let col = 0; col < cols; col++) {
        const baseX = 52 + col * 21;
        const dx = dispScale * Math.sin(k * (baseX - 40) - phase);
        items.push({ x: baseX + dx, y });
      }
    }
    return items;
  }, [isCompact, phase, wave.amplitudePx, wave.freqHz]);

  const leftPanel = (
    <>
      {mode === 'mission' && (
        <MissionPanelCard
          moduleId="gelombang-bunyi"
          missions={WAVE_MISSIONS}
          missionIdx={missionIdx}
          getStars={(id) => getMissionStars('gelombang-bunyi', id)}
          onSelectMission={(idx) => {
            sound.playClick();
            setMissionIdx(idx);
            loadMission(idx);
          }}
          onOpenHint={() => {
            sound.playClick();
            setUsedHint(true);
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
                    'gelombang-bunyi',
                    activeMission.title,
                    getMissionStars('gelombang-bunyi', activeMission.id),
                    getMissionAttempts?.('gelombang-bunyi', activeMission.id) ?? 1,
                  )
              : undefined
          }
        />
      )}

      {/* Frequency */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="font-display text-sm font-bold text-[#1F3B60]">Frekuensi (f)</span>
          <span className="font-mono tabular-nums text-[#2B7A9B]">{wave.freqHz} Hz</span>
        </div>
        <input
          type="range"
          min={120}
          max={600}
          step={10}
          value={wave.freqHz}
          onChange={(e) => updateWave({ freqHz: Number(e.target.value) })}
          aria-label="Frekuensi gelombang"
          className="w-full accent-[#1F3B60] cursor-pointer"
        />
      </div>

      {/* Amplitude */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="font-display text-sm font-bold text-[#1F3B60]">Amplitudo (A)</span>
          <span className="font-mono tabular-nums text-[#E05A47]">{wave.amplitudePx} px</span>
        </div>
        <input
          type="range"
          min={15}
          max={80}
          step={5}
          value={wave.amplitudePx}
          onChange={(e) => updateWave({ amplitudePx: Number(e.target.value) })}
          aria-label="Amplitudo gelombang"
          className="w-full accent-[#E05A47] cursor-pointer"
        />
      </div>

      {/* View Mode */}
      <div className="space-y-1.5">
        <span className="block font-display text-sm font-bold text-[#1F3B60]">Bentuk Gelombang</span>
        <div className="grid grid-cols-2 gap-1.5">
          {(['transversal', 'longitudinal'] as WaveViewMode[]).map((vm) => (
            <button
              key={vm}
              type="button"
              onClick={() => {
                sound.playClick();
                updateWave({ viewMode: vm });
              }}
              aria-pressed={wave.viewMode === vm}
              className={`min-h-[44px] rounded-xl border px-2 py-1 text-xs font-semibold capitalize cursor-pointer ${
                wave.viewMode === vm
                  ? 'border-[#152842] bg-[#1F3B60] text-[#F5EAD8]'
                  : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
              }`}
            >
              {vm}
            </button>
          ))}
        </div>
      </div>

      {/* Medium */}
      <div className="space-y-1.5">
        <span className="block font-display text-sm font-bold text-[#1F3B60]">Medium Rambat</span>
        <div className="grid grid-cols-2 gap-1.5">
          {(['udara', 'tali'] as WaveMedium[]).map((med) => (
            <button
              key={med}
              type="button"
              onClick={() => {
                sound.playClick();
                updateWave({ medium: med });
              }}
              aria-pressed={wave.medium === med}
              className={`min-h-[44px] rounded-xl border px-2 py-1 text-xs font-semibold cursor-pointer ${
                wave.medium === med
                  ? 'border-[#E09F2D] bg-[#FFC24F] text-[#1F3B60]'
                  : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
              }`}
            >
              {med === 'udara' ? 'Udara (340 m/s)' : 'Tali (120 m/s)'}
            </button>
          ))}
        </div>
      </div>

      <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-1.5 text-xs font-semibold text-[#1F3B60]">
        <span className="flex items-center gap-1.5">
          <Ruler className="h-4 w-4 text-[#2B7A9B]" />
          Penggaris Virtual (λ)
        </span>
        <input
          type="checkbox"
          checked={showRuler}
          onChange={(e) => setShowRuler(e.target.checked)}
          className="h-5 w-5 accent-[#1F3B60]"
        />
      </label>

      <div className="mt-auto space-y-2 border-t border-[#E2D3BC] pt-2.5">
        <TactileButton
          variant="primary"
          size="md"
          className="w-full"
          onClick={() => sound.playTone(wave.freqHz, 0.7)}
        >
          <Volume2 className="h-4 w-4" />
          Bunyikan Nada ({wave.freqHz} Hz)
        </TactileButton>
        <div className="grid grid-cols-2 gap-2">
          <TactileButton variant="danger" size="sm" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            Ulang
          </TactileButton>
          <TactileButton variant="data" size="sm" onClick={handleRecordObservation}>
            <ClipboardPlus className="h-4 w-4" />
            {savedToast ? 'Tersimpan!' : 'Catat Data'}
          </TactileButton>
        </div>
      </div>
    </>
  );

  // Pixel length of one wavelength on oscilloscope
  const lambdaPx = Math.min(isCompact ? 350 : 540, (2 * Math.PI) / ((wave.freqHz / 340) * 0.036));

  const canvasArea = (
    <div className="relative flex-1 flex flex-col lg:min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/80 px-4 py-2 text-xs sm:text-sm">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#1F3B60]">
          <AudioLines className="h-4 w-4 text-[#2B7A9B]" />
          Panjang Gelombang λ = v / f = {metrics.wavelengthM.toFixed(2)} m
        </span>
        <span className="font-mono text-xs tabular-nums text-[#526785]">
          v = {metrics.speedMps} m/s · f = {wave.freqHz} Hz · T = {metrics.periodMs.toFixed(2)} ms
        </span>
      </div>

      <div className="relative flex-1 min-h-[300px] lg:min-h-0 bg-[#152842] flex items-center justify-center p-2 sm:p-4">
        <svg
          viewBox={isCompact ? '0 0 440 340' : '0 0 680 350'}
          className="w-full h-full max-h-[540px]"
          aria-label="Osiloskop Gelombang dan Bunyi"
        >
          {/* Grid */}
          <rect
            x="18"
            y="18"
            width={isCompact ? 404 : 644}
            height={isCompact ? 304 : 314}
            rx="16"
            fill="#1A3152"
            stroke="#2B7A9B"
            strokeWidth="2.5"
          />
          <line x1="40" y1="170" x2={waveMaxX} y2="170" stroke="#2B7A9B" strokeDasharray="6 6" strokeWidth="1.5" />

          {wave.viewMode === 'transversal' ? (
            <>
              {targetPath && (
                <polyline
                  points={targetPath}
                  fill="none"
                  stroke="#2E9B6B"
                  strokeWidth="3.5"
                  strokeDasharray="7 5"
                  opacity="0.9"
                />
              )}
              <polyline
                points={livePath}
                fill="none"
                stroke="#FFC24F"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          ) : (
            <g>
              {longitudinalParticles.map((pt, idx) => (
                <circle key={idx} cx={pt.x} cy={pt.y} r="4.5" fill="#FFC24F" opacity="0.9" />
              ))}
              <text
                x={isCompact ? 220 : 340}
                y="75"
                textAnchor="middle"
                fill="#F5EAD8"
                fontSize={isCompact ? 13.5 : 12}
                fontWeight="bold"
              >
                Rapatan & Regangan Longitudinal
              </text>
            </g>
          )}

          {/* Virtual Ruler */}
          {showRuler && (
            <g transform="translate(40, 272)">
              <rect
                x="0"
                y="0"
                width={Math.max(125, lambdaPx)}
                height={isCompact ? 32 : 28}
                rx="6"
                fill="#F5EAD8"
                stroke="#E2D3BC"
                strokeWidth="2"
              />
              <line x1="0" y1="-16" x2="0" y2="8" stroke="#FFC24F" strokeWidth="2" strokeDasharray="3 3" />
              <line x1={lambdaPx} y1="-16" x2={lambdaPx} y2="8" stroke="#FFC24F" strokeWidth="2" strokeDasharray="3 3" />
              <text
                x={Math.max(62, lambdaPx / 2)}
                y={isCompact ? 21 : 18}
                textAnchor="middle"
                fill="#1F3B60"
                fontSize={isCompact ? 13.5 : 12}
                fontWeight="bold"
              >
                1 λ = {metrics.wavelengthM.toFixed(2)} m
              </text>
            </g>
          )}

          {mode === 'mission' && (
            <text x="34" y="45" fill="#2E9B6B" fontSize={isCompact ? 12.5 : 11} fontWeight="bold">
              {isCompact
                ? `--- Target: ${activeMission.targetFreqHz} Hz, A=${activeMission.targetAmplitudePx}px`
                : `--- Garis Hijau: Gelombang Target (${activeMission.targetFreqHz} Hz, A=${activeMission.targetAmplitudePx} px)`}
            </text>
          )}
        </svg>
      </div>
    </div>
  );

  const bottomRack = (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#1F3B60]">
      <span className="font-semibold">
        Tekan tombol “Bunyikan Nada” untuk mendengar perbedaan tinggi nada (frekuensi) secara langsung!
      </span>
      <span className="font-mono text-xs text-[#526785]">
        λ = {metrics.wavelengthM.toFixed(2)} m · f = {wave.freqHz} Hz
      </span>
    </div>
  );

  return (
    <>
      <LabShell
        title="Lab Gelombang & Bunyi"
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
            Selesaikan tanpa petunjuk untuk 3 bintang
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
        hasNextMission={missionIdx < WAVE_MISSIONS.length - 1}
        onRetry={() => loadMission(missionIdx)}
        onNextMission={() => {
          const next = missionIdx + 1;
          setMissionIdx(next);
          loadMission(next);
        }}
        isMuted={isMuted}
        predictionComparison={predictionComparison}
        attempts={getMissionAttempts?.('gelombang-bunyi', activeMission.id)}
        unlockedStickerTitle={unlockedStickerTitle}
        onOpenResultCard={
          onOpenResultCard
            ? () =>
                onOpenResultCard(
                  'gelombang-bunyi',
                  activeMission.title,
                  Math.max(wonStars ?? 0, getMissionStars('gelombang-bunyi', activeMission.id)),
                  getMissionAttempts?.('gelombang-bunyi', activeMission.id) ?? 1,
                )
            : undefined
        }
      />
    </>
  );
}
