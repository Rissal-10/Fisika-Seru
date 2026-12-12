import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardPlus,
  Play,
  Plus,
  RotateCcw,
  Star,
  Timer,
  Trash2,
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
  CART_MASS_KG,
  computeTugOfWar,
  PullerForceN,
  TUG_MISSIONS,
} from './physics';

interface TarikTambangLabProps extends SharedLabRoutingProps {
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

const FORCE_OPTIONS: PullerForceN[] = [50, 100, 150];

export function TarikTambangLab({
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
}: TarikTambangLabProps) {
  const safeInitialMissionIdx =
    typeof initialMissionIdx === 'number'
      ? Math.max(0, Math.min(TUG_MISSIONS.length - 1, initialMissionIdx))
      : 0;
  const [mode, setMode] = useState<LabMode>(initialMode ?? 'sandbox');
  const [missionIdx, setMissionIdx] = useState(safeInitialMissionIdx);
  const [leftForces, setLeftForces] = useState<PullerForceN[]>(() =>
    initialMode === 'mission' ? [...TUG_MISSIONS[safeInitialMissionIdx].initialLeft] : [100],
  );
  const [rightForces, setRightForces] = useState<PullerForceN[]>(() =>
    initialMode === 'mission' ? [...TUG_MISSIONS[safeInitialMissionIdx].initialRight] : [150],
  );
  const [showVectors, setShowVectors] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [cartPosM, setCartPosM] = useState(0); // -3.2 .. +3.2 meters
  const [elapsedSec, setElapsedSec] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [showHintModal, setShowHintModal] = useState(false);
  const [wonStars, setWonStars] = useState<number | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Pasang penarik di kiri/kanan lalu tekan Mulai!');
  const [selectedGuess, setSelectedGuess] = useState<string | null>(null);
  const [actualPredictionOutcome, setActualPredictionOutcome] = useState<string | null>(null);
  const [unlockedStickerTitle, setUnlockedStickerTitle] = useState<string | null>(null);

  const rafRef = useRef<number | null>(null);
  const missionWonRef = useRef(false);

  const activeMission = TUG_MISSIONS[missionIdx];
  const evaluation = useMemo(
    () => computeTugOfWar(leftForces, rightForces),
    [leftForces, rightForces],
  );

  const predictionComparison: PredictionComparison | null = useMemo(
    () => comparePrediction(selectedGuess, actualPredictionOutcome),
    [actualPredictionOutcome, selectedGuess],
  );

  const stopRun = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsRunning(false);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const loadMission = (idx: number) => {
    stopRun();
    const m = TUG_MISSIONS[idx];
    setLeftForces([...m.initialLeft]);
    setRightForces([...m.initialRight]);
    setCartPosM(0);
    setElapsedSec(0);
    setAttempts(0);
    setUsedHint(false);
    setSelectedGuess(null);
    setActualPredictionOutcome(null);
    setUnlockedStickerTitle(null);
    setWonStars(null);
    missionWonRef.current = false;
    setStatusMessage('Susun penarik sesuai misi, lalu tekan Mulai!');
  };

  const handleModeChange = (nextMode: LabMode) => {
    sound.playClick();
    stopRun();
    setMode(nextMode);
    if (nextMode === 'mission') {
      loadMission(missionIdx);
    } else {
      setLeftForces([100]);
      setRightForces([150]);
      setCartPosM(0);
      setElapsedSec(0);
      setWonStars(null);
      missionWonRef.current = false;
      setStatusMessage('Mode Bebas: bandingkan gaya kiri, kanan, dan percepatan.');
    }
  };

  const handleReset = () => {
    sound.playClick();
    if (mode === 'mission') {
      loadMission(missionIdx);
    } else {
      stopRun();
      setCartPosM(0);
      setElapsedSec(0);
      setStatusMessage('Gerobak kembali di titik tengah (0 m).');
    }
  };

  const addPuller = (side: 'left' | 'right', force: PullerForceN) => {
    if (mode === 'mission' && activeMission.lockLeft && side === 'left') return;
    stopRun();
    setCartPosM(0);
    setElapsedSec(0);
    sound.playPop();
    if (side === 'left') {
      setLeftForces((prev) => (prev.length < 4 ? [...prev, force] : prev));
    } else {
      setRightForces((prev) => (prev.length < 4 ? [...prev, force] : prev));
    }
  };

  const removePuller = (side: 'left' | 'right', index: number) => {
    if (mode === 'mission' && activeMission.lockLeft && side === 'left') return;
    stopRun();
    setCartPosM(0);
    setElapsedSec(0);
    sound.playClick();
    if (side === 'left') {
      setLeftForces((prev) => prev.filter((_, i) => i !== index));
    } else {
      setRightForces((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleStart = () => {
    sound.playPop();
    stopRun();
    setCartPosM(0);
    setElapsedSec(0);
    const nextAttempt = attempts + 1;
    setAttempts(nextAttempt);
    if (mode === 'mission') {
      onRecordAttempt?.('tarik-tambang', activeMission.id);
    }
    setActualPredictionOutcome(
      evaluation.direction === 'balanced'
        ? 'Diam (Resultan 0 N)'
        : evaluation.direction === 'left'
          ? 'Ke Kiri'
          : 'Ke Kanan',
    );
    setIsRunning(true);

    const a = evaluation.accelerationMps2;
    const startTs = performance.now();
    let lastUiTs = startTs;

    if (a === 0) {
      setStatusMessage('Resultan gaya 0 N — gerobak diam seimbang!');
    } else {
      setStatusMessage(
        `Gerobak bergerak ke ${a > 0 ? 'kanan' : 'kiri'} dengan percepatan ${Math.abs(a).toFixed(2)} m/s²!`,
      );
    }

    const tick = (now: number) => {
      const tSec = (now - startTs) / 1000;
      const pos = 0.5 * a * tSec * tSec;
      const clampedPos = Math.max(-3.2, Math.min(3.2, pos));

      if (now - lastUiTs >= 40) {
        setElapsedSec(tSec);
        setCartPosM(clampedPos);
        lastUiTs = now;
      }

      if (mode === 'mission' && !missionWonRef.current) {
        if (activeMission.checkCondition(leftForces, rightForces, evaluation, clampedPos, tSec)) {
          setElapsedSec(tSec);
          setCartPosM(clampedPos);
          stopRun();
          missionWonRef.current = true;
          const willUnlock =
            getMissionStars('tarik-tambang', activeMission.id) === 0 &&
            TUG_MISSIONS.every(
              (m) => m.id === activeMission.id || getMissionStars('tarik-tambang', m.id) > 0,
            );
          setUnlockedStickerTitle(
            willUnlock
              ? BOTI_STICKERS.find((s) => s.moduleId === 'tarik-tambang')?.title ?? null
              : null,
          );
          const stars = !usedHint && nextAttempt <= 1 ? 3 : nextAttempt <= 3 ? 2 : 1;
          setWonStars(stars);
          onRecordStars('tarik-tambang', activeMission.id, stars);
          sound.playChime();
          return;
        }
      }

      if (Math.abs(pos) >= 3.2 || (a === 0 && tSec >= 2.5)) {
        setElapsedSec(tSec);
        setCartPosM(clampedPos);
        stopRun();
        if (mode === 'mission' && !missionWonRef.current) {
          sound.playNudge();
          setStatusMessage('Coba cek kembali kombinasi gaya atau jumlah penarik untuk misi ini!');
        }
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const handleRecordObservation = () => {
    sound.playPop();
    onAddObservation({
      moduleId: 'tarik-tambang',
      moduleLabel: 'Tarik Tambang Gaya',
      summary: `Kiri ${evaluation.leftForceN} N vs Kanan ${evaluation.rightForceN} N · ΣF = ${evaluation.netForceN} N`,
      metrics: {
        Massa: `${CART_MASS_KG} kg`,
        Percepatan: `${evaluation.accelerationMps2.toFixed(2)} m/s²`,
        Waktu: `${elapsedSec.toFixed(2)} s`,
      },
      numericPoint: {
        x: evaluation.netForceN,
        y: Number(evaluation.accelerationMps2.toFixed(2)),
        xLabel: 'Resultan Gaya ΣF (N)',
        yLabel: 'Percepatan (m/s²)',
      },
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const leftLocked = mode === 'mission' && Boolean(activeMission.lockLeft);

  const leftPanel = (
    <>
      {mode === 'mission' && (
        <MissionPanelCard
          moduleId="tarik-tambang"
          missions={TUG_MISSIONS}
          missionIdx={missionIdx}
          getStars={(id) => getMissionStars('tarik-tambang', id)}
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
                    'tarik-tambang',
                    activeMission.title,
                    getMissionStars('tarik-tambang', activeMission.id),
                    getMissionAttempts?.('tarik-tambang', activeMission.id) ?? Math.max(1, attempts),
                  )
              : undefined
          }
        />
      )}

      {/* Left Team Controls */}
      <div className="space-y-1.5 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-2.5">
        <div className="flex items-center justify-between">
          <span className="font-display text-xs font-bold text-[#B83E2D]">
            Tim Kiri (Merah) {leftLocked ? '🔒' : ''}
          </span>
          <span className="font-mono text-xs font-bold text-[#1F3B60]">{evaluation.leftForceN} N</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {FORCE_OPTIONS.map((f) => (
            <button
              key={`l-${f}`}
              type="button"
              disabled={leftLocked || leftForces.length >= 4}
              onClick={() => addPuller('left', f)}
              className="inline-flex min-h-[44px] items-center justify-center gap-0.5 rounded-lg border border-[#E05A47]/40 bg-[#E05A47]/10 px-1.5 text-xs font-bold text-[#B83E2D] hover:bg-[#E05A47]/20 disabled:opacity-45 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {f}N
            </button>
          ))}
        </div>
        {leftForces.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {leftForces.map((f, idx) => (
              <button
                key={`lm-${idx}`}
                type="button"
                disabled={leftLocked}
                onClick={() => removePuller('left', idx)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-[#E05A47] px-2.5 py-1 text-xs font-bold text-[#FFFBF2] disabled:opacity-75 cursor-pointer"
                title={leftLocked ? 'Terkunci untuk misi' : 'Klik untuk lepas'}
              >
                {f} N {!leftLocked && <Trash2 className="h-3 w-3" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right Team Controls */}
      <div className="space-y-1.5 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-2.5">
        <div className="flex items-center justify-between">
          <span className="font-display text-xs font-bold text-[#2B7A9B]">
            Tim Kanan (Biru)
          </span>
          <span className="font-mono text-xs font-bold text-[#1F3B60]">{evaluation.rightForceN} N</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {FORCE_OPTIONS.map((f) => (
            <button
              key={`r-${f}`}
              type="button"
              disabled={rightForces.length >= 4}
              onClick={() => addPuller('right', f)}
              className="inline-flex min-h-[44px] items-center justify-center gap-0.5 rounded-lg border border-[#2B7A9B]/40 bg-[#2B7A9B]/10 px-1.5 text-xs font-bold text-[#1F3B60] hover:bg-[#2B7A9B]/20 disabled:opacity-45 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {f}N
            </button>
          ))}
        </div>
        {rightForces.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {rightForces.map((f, idx) => (
              <button
                key={`rm-${idx}`}
                type="button"
                onClick={() => removePuller('right', idx)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-[#2B7A9B] px-2.5 py-1 text-xs font-bold text-[#FFFBF2] cursor-pointer"
                title="Klik untuk lepas"
              >
                {f} N <Trash2 className="h-3 w-3" />
              </button>
            ))}
          </div>
        )}
      </div>

      <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-1.5 text-xs font-semibold text-[#1F3B60]">
        <span>Tampilkan Panah Vektor</span>
        <input
          type="checkbox"
          checked={showVectors}
          onChange={(e) => setShowVectors(e.target.checked)}
          className="h-5 w-5 accent-[#1F3B60]"
        />
      </label>

      <div className="mt-auto space-y-2 border-t border-[#E2D3BC] pt-2.5">
        <TactileButton
          variant="primary"
          size="md"
          className="w-full"
          onClick={handleStart}
          disabled={isRunning}
        >
          <Play className="h-4 w-4" />
          {isRunning ? 'Menarik...' : 'Mulai Tarik'}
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

  // Cart center X: 340 + cartPosM * 48
  const cartCenterX = 340 + cartPosM * 44;

  const canvasArea = (
    <div className="relative flex-1 flex flex-col lg:min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/80 px-4 py-2 text-xs sm:text-sm">
        <span className="font-medium text-[#1F3B60]">{statusMessage}</span>
        <div className="flex items-center gap-3 font-mono text-xs tabular-nums text-[#1F3B60]">
          <span className="inline-flex items-center gap-1 text-[#2B7A9B] font-semibold">
            <Timer className="h-3.5 w-3.5" />
            {elapsedSec.toFixed(2)} s
          </span>
          <span>Posisi: {cartPosM.toFixed(1)} m</span>
        </div>
      </div>

      <div className="relative flex-1 min-h-[240px] lg:min-h-0 bg-gradient-to-b from-[#FFFBF2] to-[#F5EAD8]/70 px-3 pb-3 pt-1 flex flex-col justify-between gap-2">
        <svg
          viewBox="0 0 680 320"
          className="w-full flex-1 min-h-[200px] lg:min-h-0 max-h-[480px]"
          aria-label="Arena Tarik Tambang Gaya"
        >
          {/* Field Ground Platform */}
          <rect x="24" y="235" width="632" height="68" rx="14" fill="#E2D3BC" stroke="#D5C2A3" strokeWidth="1.5" />
          <line x1="340" y1="70" x2="340" y2="255" stroke="#526785" strokeDasharray="5 5" strokeWidth="2" />
          <text x="340" y="275" textAnchor="middle" fill="#1F3B60" fontSize="11" fontWeight="bold">
            0 m
          </text>

          {/* Finish markers */}
          <line x1="208" y1="190" x2="208" y2="245" stroke="#E05A47" strokeWidth="3" strokeDasharray="4 3" />
          <text x="208" y="275" textAnchor="middle" fill="#B83E2D" fontSize="10" fontWeight="bold">
            Target Kiri
          </text>
          <line x1="472" y1="190" x2="472" y2="245" stroke="#2E9B6B" strokeWidth="3" strokeDasharray="4 3" />
          <text x="472" y="275" textAnchor="middle" fill="#2E9B6B" fontSize="10" fontWeight="bold">
            Target Kanan
          </text>

          {/* Rope */}
          <line
            x1={Math.max(40, cartCenterX - 240)}
            y1="190"
            x2={Math.min(640, cartCenterX + 240)}
            y2="190"
            stroke="#92400E"
            strokeWidth="7"
            strokeLinecap="round"
          />

          {/* Left Pullers */}
          {leftForces.map((f, idx) => {
            const x = cartCenterX - 90 - idx * 46;
            const scale = f === 150 ? 1.15 : f === 100 ? 1.0 : 0.86;
            return (
              <g key={`lp-${idx}`} transform={`translate(${x}, 190) scale(${scale})`}>
                <circle cx="0" cy="-26" r="13" fill="#E05A47" stroke="#1F3B60" strokeWidth="2.5" />
                <rect x="-13" y="-12" width="26" height="34" rx="7" fill="#E05A47" stroke="#1F3B60" strokeWidth="2.5" />
                <text x="0" y="9" textAnchor="middle" fill="#FFFBF2" fontSize="9" fontWeight="bold">
                  {f}N
                </text>
              </g>
            );
          })}

          {/* Right Pullers */}
          {rightForces.map((f, idx) => {
            const x = cartCenterX + 90 + idx * 46;
            const scale = f === 150 ? 1.15 : f === 100 ? 1.0 : 0.86;
            return (
              <g key={`rp-${idx}`} transform={`translate(${x}, 190) scale(${scale})`}>
                <circle cx="0" cy="-26" r="13" fill="#2B7A9B" stroke="#1F3B60" strokeWidth="2.5" />
                <rect x="-13" y="-12" width="26" height="34" rx="7" fill="#2B7A9B" stroke="#1F3B60" strokeWidth="2.5" />
                <text x="0" y="9" textAnchor="middle" fill="#FFFBF2" fontSize="9" fontWeight="bold">
                  {f}N
                </text>
              </g>
            );
          })}

          {/* Cart 50 kg */}
          <g transform={`translate(${cartCenterX}, 195)`}>
            <rect x="-44" y="-38" width="88" height="58" rx="10" fill="#FFC24F" stroke="#1F3B60" strokeWidth="3" />
            <text x="0" y="-11" textAnchor="middle" fill="#1F3B60" fontSize="15" fontWeight="bold">
              {CART_MASS_KG} kg
            </text>
            <text x="0" y="8" textAnchor="middle" fill="#1F3B60" fontSize="10" fontWeight="bold">
              Gerobak
            </text>
            <circle cx="-24" cy="27" r="11" fill="#1F3B60" />
            <circle cx="24" cy="27" r="11" fill="#1F3B60" />
          </g>

          {/* Force Vector Arrows */}
          {showVectors && (
            <g>
              {evaluation.leftForceN > 0 && (
                <g>
                  <line
                    x1={cartCenterX - 48}
                    y1="100"
                    x2={cartCenterX - 48 - Math.min(180, evaluation.leftForceN * 0.45)}
                    y2="100"
                    stroke="#E05A47"
                    strokeWidth="6"
                  />
                  <polygon
                    points={`${cartCenterX - 58 - Math.min(180, evaluation.leftForceN * 0.45)},100 ${cartCenterX - 42 - Math.min(180, evaluation.leftForceN * 0.45)},91 ${cartCenterX - 42 - Math.min(180, evaluation.leftForceN * 0.45)},109`}
                    fill="#E05A47"
                  />
                  <text
                    x={cartCenterX - 80}
                    y="84"
                    textAnchor="end"
                    fill="#B83E2D"
                    fontSize="12"
                    fontWeight="bold"
                  >
                    F kiri = {evaluation.leftForceN} N
                  </text>
                </g>
              )}

              {evaluation.rightForceN > 0 && (
                <g>
                  <line
                    x1={cartCenterX + 48}
                    y1="100"
                    x2={cartCenterX + 48 + Math.min(180, evaluation.rightForceN * 0.45)}
                    y2="100"
                    stroke="#2B7A9B"
                    strokeWidth="6"
                  />
                  <polygon
                    points={`${cartCenterX + 58 + Math.min(180, evaluation.rightForceN * 0.45)},100 ${cartCenterX + 42 + Math.min(180, evaluation.rightForceN * 0.45)},91 ${cartCenterX + 42 + Math.min(180, evaluation.rightForceN * 0.45)},109`}
                    fill="#2B7A9B"
                  />
                  <text
                    x={cartCenterX + 80}
                    y="84"
                    textAnchor="start"
                    fill="#2B7A9B"
                    fontSize="12"
                    fontWeight="bold"
                  >
                    F kanan = {evaluation.rightForceN} N
                  </text>
                </g>
              )}
            </g>
          )}
        </svg>

        {/* Newton Formula Telemetry Strip */}
        <div className="grid grid-cols-3 gap-3 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-4 py-2 text-center">
          <div>
            <span className="block text-xs font-medium text-[#526785]">Resultan Gaya (ΣF)</span>
            <span className="font-mono text-sm font-bold text-[#1F3B60]">
              {evaluation.netForceN > 0 ? `+${evaluation.netForceN}` : evaluation.netForceN} N
            </span>
          </div>
          <div>
            <span className="block text-xs font-medium text-[#526785]">Massa Gerobak (m)</span>
            <span className="font-mono text-sm font-bold text-[#1F3B60]">{CART_MASS_KG} kg</span>
          </div>
          <div>
            <span className="block text-xs font-medium text-[#526785]">Percepatan (a = ΣF/m)</span>
            <span className="font-mono text-sm font-bold text-[#2B7A9B]">
              {Math.abs(evaluation.accelerationMps2).toFixed(2)} m/s²{' '}
              {evaluation.direction === 'balanced'
                ? '(Diam)'
                : evaluation.direction === 'right'
                  ? '→'
                  : '←'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  const bottomRack = (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#1F3B60]">
      <span className="font-semibold">
        Hukum II Newton: ΣF = m · a · Klik badge gaya di panel kiri untuk melepas penarik.
      </span>
      <span className="font-mono text-xs text-[#526785]">
        Stopwatch: {elapsedSec.toFixed(2)} detik
      </span>
    </div>
  );

  return (
    <>
      <LabShell
        title="Tarik Tambang Gaya"
        mode={mode}
        onModeChange={handleModeChange}
        onBack={() => {
          stopRun();
          onBack();
        }}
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
        hasNextMission={missionIdx < TUG_MISSIONS.length - 1}
        onRetry={() => loadMission(missionIdx)}
        onNextMission={() => {
          const next = missionIdx + 1;
          setMissionIdx(next);
          loadMission(next);
        }}
        isMuted={isMuted}
        predictionComparison={predictionComparison}
        attempts={getMissionAttempts?.('tarik-tambang', activeMission.id) ?? attempts}
        unlockedStickerTitle={unlockedStickerTitle}
        onOpenResultCard={
          onOpenResultCard
            ? () =>
                onOpenResultCard(
                  'tarik-tambang',
                  activeMission.title,
                  Math.max(wonStars ?? 0, getMissionStars('tarik-tambang', activeMission.id)),
                  getMissionAttempts?.('tarik-tambang', activeMission.id) ?? Math.max(1, attempts),
                )
            : undefined
        }
      />
    </>
  );
}
