import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  ClipboardPlus,
  Lightbulb,
  Power,
  RotateCcw,
  Star,
  Zap,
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
  CIRCUIT_MISSIONS,
  CircuitState,
  CircuitTopology,
  evaluateCircuit,
  evaluateCircuitMission,
  SlotComponent,
} from './physics';

interface RangkaianListrikLabProps extends SharedLabRoutingProps {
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

const DEFAULT_CIRCUIT: CircuitState = {
  topology: 'seri',
  batteryCount: 2,
  mainSwitchClosed: true,
  bypassWireClosed: false,
  slotA: 'lampu',
  slotB: 'kabel',
};

export function RangkaianListrikLab({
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
}: RangkaianListrikLabProps) {
  const safeInitialMissionIdx =
    typeof initialMissionIdx === 'number'
      ? Math.max(0, Math.min(CIRCUIT_MISSIONS.length - 1, initialMissionIdx))
      : 0;
  const [mode, setMode] = useState<LabMode>(initialMode ?? 'sandbox');
  const [missionIdx, setMissionIdx] = useState(safeInitialMissionIdx);
  const [circuit, setCircuit] = useState<CircuitState>(() =>
    initialMode === 'mission'
      ? { ...CIRCUIT_MISSIONS[safeInitialMissionIdx].initialState }
      : DEFAULT_CIRCUIT,
  );
  const [movesCount, setMovesCount] = useState(0);
  const [showHintModal, setShowHintModal] = useState(false);
  const [wonStars, setWonStars] = useState<number | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [selectedGuess, setSelectedGuess] = useState<string | null>(null);
  const [unlockedStickerTitle, setUnlockedStickerTitle] = useState<string | null>(null);

  const missionWonRef = useRef(false);
  const attemptRecordedRef = useRef(false);
  const isCompact = useIsCompactViewport();
  const activeMission = CIRCUIT_MISSIONS[missionIdx];
  const evaluation = useMemo(() => evaluateCircuit(circuit), [circuit]);

  const actualPredictionOutcome = useMemo(() => {
    if (activeMission.winType === 'bright_two_batteries') {
      if (
        wonStars !== null ||
        (circuit.batteryCount > 1 &&
          (evaluation.lampABrightness > 0 || evaluation.lampBBrightness > 0))
      ) {
        return 'Makin Terang';
      }
      return null;
    }
    if (movesCount === 0) return null;
    const activeLamps = [
      circuit.slotA === 'lampu' ? evaluation.lampABrightness > 0 : null,
      circuit.slotB === 'lampu' ? evaluation.lampBBrightness > 0 : null,
    ].filter((v): v is boolean => v !== null);
    if (activeLamps.length === 0 || activeLamps.every((lit) => !lit)) return 'Semua Padam';
    if (activeLamps.every((lit) => lit)) return 'Semua Menyala';
    return 'Sebagian Menyala';
  }, [activeMission.winType, circuit.batteryCount, circuit.slotA, circuit.slotB, evaluation, movesCount, wonStars]);

  const predictionComparison: PredictionComparison | null = useMemo(
    () => comparePrediction(selectedGuess, actualPredictionOutcome),
    [actualPredictionOutcome, selectedGuess],
  );

  const loadMission = (idx: number) => {
    const m = CIRCUIT_MISSIONS[idx];
    setCircuit({ ...m.initialState });
    setMovesCount(0);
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
      setCircuit({ ...DEFAULT_CIRCUIT });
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
      setCircuit({ ...DEFAULT_CIRCUIT });
      setMovesCount(0);
    }
  };

  const updateCircuit = (patch: Partial<CircuitState>) => {
    const next = { ...circuit, ...patch };
    const nextEval = evaluateCircuit(next);
    if (nextEval.isShortCircuit) {
      sound.playNudge();
    } else {
      sound.playPop();
    }
    if (mode === 'mission' && !attemptRecordedRef.current) {
      attemptRecordedRef.current = true;
      onRecordAttempt?.('rangkaian-listrik', activeMission.id);
    }
    setCircuit(next);
    setMovesCount((c) => c + 1);
  };

  useEffect(() => {
    if (mode !== 'mission' || missionWonRef.current) return;
    const res = evaluateCircuitMission(activeMission, circuit, movesCount);
    if (res.completed) {
      const timer = setTimeout(() => {
        if (missionWonRef.current) return;
        missionWonRef.current = true;
        if (!attemptRecordedRef.current) {
          attemptRecordedRef.current = true;
          onRecordAttempt?.('rangkaian-listrik', activeMission.id);
        }
        const willUnlock =
          getMissionStars('rangkaian-listrik', activeMission.id) === 0 &&
          CIRCUIT_MISSIONS.every(
            (m) =>
              m.id === activeMission.id ||
              getMissionStars('rangkaian-listrik', m.id) > 0,
          );
        setUnlockedStickerTitle(
          willUnlock
            ? BOTI_STICKERS.find((s) => s.moduleId === 'rangkaian-listrik')?.title ?? null
            : null,
        );
        setWonStars(res.stars);
        onRecordStars('rangkaian-listrik', activeMission.id, res.stars);
        sound.playChime();
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [
    activeMission,
    circuit,
    getMissionStars,
    mode,
    movesCount,
    onRecordAttempt,
    onRecordStars,
    sound,
  ]);

  const handleRecordObservation = () => {
    sound.playPop();
    onAddObservation({
      moduleId: 'rangkaian-listrik',
      moduleLabel: 'Rangkaian Listrik',
      summary: `${circuit.topology === 'seri' ? 'Seri' : 'Paralel'} · ${circuit.batteryCount} baterai (${evaluation.voltageV.toFixed(1)} V)`,
      metrics: {
        Arus: `${evaluation.totalCurrentA.toFixed(2)} A`,
        'Slot A': circuit.slotA,
        'Slot B': circuit.slotB,
      },
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const renderSlotControls = (label: string, value: SlotComponent, key: 'slotA' | 'slotB') => (
    <div className="space-y-1.5 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-2.5">
      <span className="block font-display text-xs font-bold text-[#1F3B60]">{label}</span>
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            { id: 'lampu', text: 'Bohlam' },
            { id: 'kabel', text: 'Kabel' },
            { id: 'kosong', text: 'Lepas' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => updateCircuit({ [key]: opt.id } as Partial<CircuitState>)}
            aria-pressed={value === opt.id}
            className={`min-h-[44px] rounded-lg border px-2 py-1 text-xs font-semibold cursor-pointer ${
              value === opt.id
                ? 'border-[#E09F2D] bg-[#FFC24F] text-[#1F3B60]'
                : 'border-[#E2D3BC] bg-[#F5EAD8] text-[#1F3B60] hover:bg-white'
            }`}
          >
            {opt.text}
          </button>
        ))}
      </div>
    </div>
  );

  const leftPanel = (
    <>
      {mode === 'mission' && (
        <MissionPanelCard
          moduleId="rangkaian-listrik"
          missions={CIRCUIT_MISSIONS}
          missionIdx={missionIdx}
          getStars={(id) => getMissionStars('rangkaian-listrik', id)}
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
                    'rangkaian-listrik',
                    activeMission.title,
                    getMissionStars('rangkaian-listrik', activeMission.id),
                    getMissionAttempts?.('rangkaian-listrik', activeMission.id) ?? 1,
                  )
              : undefined
          }
        />
      )}

      {/* Topology Switch */}
      <div className="space-y-1.5">
        <span className="block font-display text-sm font-bold text-[#1F3B60]">
          Jenis Rangkaian
        </span>
        <div className="grid grid-cols-2 gap-2">
          {(['seri', 'paralel'] as CircuitTopology[]).map((topo) => (
            <button
              key={topo}
              type="button"
              onClick={() => updateCircuit({ topology: topo })}
              aria-pressed={circuit.topology === topo}
              className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                circuit.topology === topo
                  ? 'border-[#152842] bg-[#1F3B60] text-[#F5EAD8] shadow-[0_2px_0_0_#152842]'
                  : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
              }`}
            >
              {topo === 'seri' ? 'Seri (1 Jalur)' : 'Paralel (2 Cabang)'}
            </button>
          ))}
        </div>
      </div>

      {/* Battery Count */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-display text-sm font-bold text-[#1F3B60]">
            Jumlah Baterai
          </span>
          <span className="font-mono text-xs tabular-nums text-[#2B7A9B] font-semibold">
            {evaluation.voltageV.toFixed(1)} V
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {([1, 2, 3] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => updateCircuit({ batteryCount: cnt })}
              aria-pressed={circuit.batteryCount === cnt}
              className={`min-h-[44px] rounded-xl border px-2 py-1 text-xs font-bold cursor-pointer ${
                circuit.batteryCount === cnt
                  ? 'border-[#E09F2D] bg-[#FFC24F] text-[#1F3B60]'
                  : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
              }`}
            >
              {cnt}x (1,5V)
            </button>
          ))}
        </div>
      </div>

      {/* Switch & Bypass */}
      <div className="space-y-2">
        <TactileButton
          variant={circuit.mainSwitchClosed ? 'success' : 'neutral'}
          size="sm"
          className="w-full"
          onClick={() => updateCircuit({ mainSwitchClosed: !circuit.mainSwitchClosed })}
        >
          <Power className="h-4 w-4" />
          Sakelar Utama: {circuit.mainSwitchClosed ? 'ON (Tertutup)' : 'OFF (Terbuka)'}
        </TactileButton>

        <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-1.5 text-xs font-medium text-[#1F3B60]">
          <span className="flex items-center gap-1.5">
            <Zap className="h-4 w-4 text-[#E05A47]" />
            Kabel Pintas (Uji Korsleting)
          </span>
          <input
            type="checkbox"
            checked={circuit.bypassWireClosed}
            onChange={(e) => updateCircuit({ bypassWireClosed: e.target.checked })}
            className="h-5 w-5 accent-[#E05A47]"
          />
        </label>
      </div>

      {renderSlotControls('Jalur / Slot A', circuit.slotA, 'slotA')}
      {renderSlotControls('Jalur / Slot B', circuit.slotB, 'slotB')}

      <div className="mt-auto space-y-2 border-t border-[#E2D3BC] pt-2.5">
        <div className="grid grid-cols-2 gap-2">
          <TactileButton variant="danger" size="sm" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </TactileButton>
          <TactileButton variant="data" size="sm" onClick={handleRecordObservation}>
            <ClipboardPlus className="h-4 w-4" />
            {savedToast ? 'Tersimpan!' : 'Catat Data'}
          </TactileButton>
        </div>
      </div>
    </>
  );

  const wireColor = evaluation.isShortCircuit
    ? '#E05A47'
    : evaluation.totalCurrentA > 0
      ? '#FFC24F'
      : '#526785';

  const renderBulbSvg = (cx: number, cy: number, brightness: number, slot: SlotComponent, label: string) => {
    const labelFont = isCompact ? 13 : 11;
    if (slot === 'kosong') {
      return (
        <g>
          <rect
            x={isCompact ? cx - 44 : cx - 34}
            y={cy - 20}
            width={isCompact ? 88 : 68}
            height="40"
            rx="8"
            fill="#1F3B60"
            stroke="#526785"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <text x={cx} y={cy + 5} textAnchor="middle" fill="#F5EAD8" fontSize={labelFont} fontWeight="bold">
            {label} Kosong
          </text>
        </g>
      );
    }
    if (slot === 'kabel') {
      return (
        <g>
          <line x1={cx - 42} y1={cy} x2={cx + 42} y2={cy} stroke={wireColor} strokeWidth="6" strokeLinecap="round" />
          <rect
            x={isCompact ? cx - 40 : cx - 28}
            y={cy - 28}
            width={isCompact ? 80 : 56}
            height="22"
            rx="5"
            fill="#1F3B60"
          />
          <text x={cx} y={cy - 13} textAnchor="middle" fill="#F5EAD8" fontSize={isCompact ? 12 : 10} fontWeight="bold">
            {label}: Kabel
          </text>
        </g>
      );
    }
    const lit = brightness > 0;
    const glowR = 26 + brightness * 24;
    return (
      <g>
        {lit && (
          <circle cx={cx} cy={cy - 8} r={glowR} fill="#FFC24F" opacity={0.18 + brightness * 0.25} />
        )}
        <circle
          cx={cx}
          cy={cy - 8}
          r={isCompact ? 22 : 20}
          fill={lit ? '#FFC24F' : '#2B466B'}
          fillOpacity={lit ? 0.55 + brightness * 0.45 : 0.85}
          stroke="#FFFBF2"
          strokeWidth="2.5"
        />
        <rect x={cx - 10} y={cy + 10} width="20" height="12" rx="3" fill="#E2D3BC" stroke="#1F3B60" strokeWidth="2" />
        <text x={cx} y={cy + 39} textAnchor="middle" fill="#F5EAD8" fontSize={labelFont} fontWeight="bold">
          {label} ({lit ? `${Math.round(brightness * 100)}%` : 'Padam'})
        </text>
      </g>
    );
  };

  const boardW = isCompact ? 408 : 640;
  const boardH = isCompact ? 380 : 340;
  const leftRailX = isCompact ? 86 : 110;
  const rightRailX = isCompact ? 396 : 560;
  const topY = isCompact ? 95 : 95;
  const bottomY = isCompact ? 335 : 285;
  const midY = (topY + bottomY) / 2;

  const canvasArea = (
    <div className="relative flex-1 flex flex-col lg:min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/80 px-4 py-2 text-xs sm:text-sm">
        <span className={`font-medium flex items-center gap-1.5 ${evaluation.isShortCircuit ? 'text-[#B83E2D] font-bold' : 'text-[#1F3B60]'}`}>
          {evaluation.isShortCircuit && <AlertTriangle className="h-4 w-4 text-[#E05A47]" />}
          {evaluation.statusMessage}
        </span>
        <span className="font-mono text-xs tabular-nums text-[#526785]">
          V = {evaluation.voltageV.toFixed(1)} V · I = {evaluation.totalCurrentA.toFixed(2)} A
        </span>
      </div>

      <div className="relative flex-1 min-h-[320px] lg:min-h-0 bg-[#152842] flex items-center justify-center p-2 sm:p-4">
        <svg
          viewBox={isCompact ? '0 0 440 420' : '0 0 680 380'}
          className="w-full h-full max-h-[540px]"
          aria-label="Papan sirkuit rangkaian listrik"
        >
          {/* Board frame */}
          <rect x="16" y="20" width={boardW} height={boardH} rx="18" fill="#1A3152" stroke="#2B7A9B" strokeWidth="2.5" />

          {/* Main Loop / Rails */}
          {circuit.topology === 'seri' ? (
            <>
              <path
                d={`M${leftRailX} ${midY} V${topY} H${rightRailX} V${bottomY} H${leftRailX} V${midY}`}
                fill="none"
                stroke={wireColor}
                strokeWidth="6"
                strokeLinejoin="round"
              />
              {renderBulbSvg(isCompact ? 205 : 290, topY, evaluation.lampABrightness, circuit.slotA, 'Slot A')}
              {renderBulbSvg(isCompact ? 332 : 470, topY, evaluation.lampBBrightness, circuit.slotB, 'Slot B')}
            </>
          ) : (
            <>
              <path
                d={`M${leftRailX} ${midY} V${isCompact ? 85 : 80} H${rightRailX} V${bottomY} H${leftRailX} V${midY}`}
                fill="none"
                stroke={wireColor}
                strokeWidth="6"
                strokeLinejoin="round"
              />
              <line
                x1={isCompact ? 165 : 210}
                y1={isCompact ? 200 : 180}
                x2={rightRailX}
                y2={isCompact ? 200 : 180}
                stroke={wireColor}
                strokeWidth="6"
              />
              <line
                x1={isCompact ? 165 : 210}
                y1={isCompact ? 85 : 80}
                x2={isCompact ? 165 : 210}
                y2={isCompact ? 200 : 180}
                stroke={wireColor}
                strokeWidth="6"
              />
              <circle cx={isCompact ? 165 : 210} cy={isCompact ? 85 : 80} r="6" fill="#FFC24F" />
              <circle cx={rightRailX} cy={isCompact ? 200 : 180} r="6" fill="#FFC24F" />
              {renderBulbSvg(isCompact ? 280 : 385, isCompact ? 85 : 80, evaluation.lampABrightness, circuit.slotA, 'Jalur A')}
              {renderBulbSvg(isCompact ? 280 : 385, isCompact ? 200 : 180, evaluation.lampBBrightness, circuit.slotB, 'Jalur B')}
            </>
          )}

          {/* Optional Short Circuit Bypass Wire */}
          {circuit.bypassWireClosed && (
            <g>
              <line
                x1={isCompact ? 136 : 175}
                y1={topY}
                x2={isCompact ? 136 : 175}
                y2={bottomY}
                stroke="#E05A47"
                strokeWidth="6"
                strokeDasharray="8 5"
              />
              <circle cx={isCompact ? 136 : 175} cy={midY - 12} r="22" fill="#FFFBF2" opacity="0.88" />
              <circle cx={(isCompact ? 136 : 175) + 20} cy={midY - 32} r="16" fill="#F5EAD8" opacity="0.82" />
              <circle cx={(isCompact ? 136 : 175) - 18} cy={midY - 28} r="14" fill="#E2D3BC" opacity="0.82" />
              <text
                x={isCompact ? 136 : 175}
                y={midY - 7}
                textAnchor="middle"
                fill="#B83E2D"
                fontSize={isCompact ? 13 : 11}
                fontWeight="bold"
              >
                ASAP!
              </text>
            </g>
          )}

          {/* Battery Bank on Left */}
          <g transform={`translate(${isCompact ? 46 : 76}, ${midY - 45})`}>
            <rect x="0" y="0" width={isCompact ? 78 : 68} height="90" rx="10" fill="#E05A47" stroke="#FFFBF2" strokeWidth="3" />
            <rect x={isCompact ? 25 : 20} y="-10" width="28" height="10" rx="3" fill="#FFC24F" />
            <text x={isCompact ? 39 : 34} y="34" textAnchor="middle" fill="#FFFBF2" fontSize={isCompact ? 14 : 13} fontWeight="bold">
              {circuit.batteryCount} Baterai
            </text>
            <text x={isCompact ? 39 : 34} y="56" textAnchor="middle" fill="#FFC24F" fontSize={isCompact ? 16 : 14} fontWeight="bold">
              {evaluation.voltageV.toFixed(1)} V
            </text>
            <text x={isCompact ? 39 : 34} y="78" textAnchor="middle" fill="#FFFBF2" fontSize={isCompact ? 13 : 12} fontWeight="bold">
              + / -
            </text>
          </g>

          {/* Main Switch at Bottom */}
          <g
            onClick={() => updateCircuit({ mainSwitchClosed: !circuit.mainSwitchClosed })}
            className="cursor-pointer"
          >
            <rect
              x={isCompact ? 195 : 295}
              y={bottomY - 22}
              width={isCompact ? 145 : 120}
              height="44"
              rx="10"
              fill={circuit.mainSwitchClosed ? '#2E9B6B' : '#526785'}
              stroke="#FFFBF2"
              strokeWidth="2.5"
            />
            <text
              x={isCompact ? 267 : 355}
              y={bottomY + 5}
              textAnchor="middle"
              fill="#FFFBF2"
              fontSize={isCompact ? 15 : 13}
              fontWeight="bold"
            >
              Sakelar: {circuit.mainSwitchClosed ? 'ON' : 'OFF'}
            </text>
          </g>
        </svg>
      </div>
    </div>
  );

  const bottomRack = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#1F3B60] font-semibold">
        <BatteryCharging className="h-4 w-4 text-[#2B7A9B]" />
        <span>Tip: Klik Sakelar di kanvas atau ubah Slot A & B untuk melihat beda Seri vs Paralel!</span>
      </div>
      <div className="flex items-center gap-2 text-xs font-mono text-[#526785]">
        <Lightbulb className="h-4 w-4 text-[#E09F2D]" />
        <span>
          Nyala A: {Math.round(evaluation.lampABrightness * 100)}% · B:{' '}
          {Math.round(evaluation.lampBBrightness * 100)}%
        </span>
      </div>
    </div>
  );

  return (
    <>
      <LabShell
        title="Lab Rangkaian Listrik Mini"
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
            Selesaikan dengan langkah efisien untuk 3 bintang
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
        hasNextMission={missionIdx < CIRCUIT_MISSIONS.length - 1}
        onRetry={() => loadMission(missionIdx)}
        onNextMission={() => {
          const next = missionIdx + 1;
          setMissionIdx(next);
          loadMission(next);
        }}
        isMuted={isMuted}
        predictionComparison={predictionComparison}
        attempts={getMissionAttempts?.('rangkaian-listrik', activeMission.id)}
        unlockedStickerTitle={unlockedStickerTitle}
        onOpenResultCard={
          onOpenResultCard
            ? () =>
                onOpenResultCard(
                  'rangkaian-listrik',
                  activeMission.title,
                  Math.max(wonStars ?? 0, getMissionStars('rangkaian-listrik', activeMission.id)),
                  getMissionAttempts?.('rangkaian-listrik', activeMission.id) ?? 1,
                )
            : undefined
        }
      />
    </>
  );
}
