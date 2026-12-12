import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ClipboardPlus,
  Droplets,
  Gauge,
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
import { useIsCompactViewport } from '../../utils/useIsCompactViewport';
import {
  calculateHydrostatic,
  calculatePascal,
  HYDRAULIC_LOADS,
  HYDRAULIC_MISSIONS,
  HydraulicLoadId,
  HydraulicState,
  HydraulicTab,
} from './physics';

interface TekananHidrolikLabProps extends SharedLabRoutingProps {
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

const DEFAULT_STATE: HydraulicState = {
  tab: 'pascal',
  f1N: 500,
  a1Cm2: 10,
  a2Cm2: 200,
  loadId: 'mobil',
  activeSpoutDepthM: 2,
  manometerDepthM: 2,
};

export function TekananHidrolikLab({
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
}: TekananHidrolikLabProps) {
  const safeInitialMissionIdx =
    typeof initialMissionIdx === 'number'
      ? Math.max(0, Math.min(HYDRAULIC_MISSIONS.length - 1, initialMissionIdx))
      : 0;
  const [mode, setMode] = useState<LabMode>(initialMode ?? 'sandbox');
  const [missionIdx, setMissionIdx] = useState(safeInitialMissionIdx);
  const [state, setState] = useState<HydraulicState>(() =>
    initialMode === 'mission'
      ? { ...HYDRAULIC_MISSIONS[safeInitialMissionIdx].initialState }
      : DEFAULT_STATE,
  );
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
  const activeMission = HYDRAULIC_MISSIONS[missionIdx];
  const activeLoad = HYDRAULIC_LOADS[state.loadId];

  const pascal = useMemo(
    () => calculatePascal(state.f1N, state.a1Cm2, state.a2Cm2, activeLoad.weightN),
    [state.f1N, state.a1Cm2, state.a2Cm2, activeLoad.weightN],
  );
  const hydroSpout = useMemo(
    () => calculateHydrostatic(state.activeSpoutDepthM, 4),
    [state.activeSpoutDepthM],
  );
  const hydroManometer = useMemo(
    () => calculateHydrostatic(state.manometerDepthM, 4),
    [state.manometerDepthM],
  );

  const actualPredictionOutcome =
    wonStars !== null ? activeMission.prediction.answer : null;

  const predictionComparison: PredictionComparison | null = useMemo(
    () => comparePrediction(selectedGuess, actualPredictionOutcome),
    [actualPredictionOutcome, selectedGuess],
  );

  const loadMission = (idx: number) => {
    const m = HYDRAULIC_MISSIONS[idx];
    setState({ ...m.initialState });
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
      setState({ ...DEFAULT_STATE });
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
      setState({ ...DEFAULT_STATE });
      setMovesCount(0);
    }
  };

  const updateState = (patch: Partial<HydraulicState>) => {
    if (mode === 'mission' && !attemptRecordedRef.current) {
      attemptRecordedRef.current = true;
      onRecordAttempt?.('tekanan-hidrolik', activeMission.id);
    }
    setState((prev) => ({ ...prev, ...patch }));
    setMovesCount((c) => c + 1);
  };

  useEffect(() => {
    if (mode !== 'mission' || missionWonRef.current) return;
    if (activeMission.checkWin(state)) {
      const timer = setTimeout(() => {
        if (missionWonRef.current) return;
        missionWonRef.current = true;
        if (!attemptRecordedRef.current) {
          attemptRecordedRef.current = true;
          onRecordAttempt?.('tekanan-hidrolik', activeMission.id);
        }
        const willUnlock =
          getMissionStars('tekanan-hidrolik', activeMission.id) === 0 &&
          HYDRAULIC_MISSIONS.every(
            (m) => m.id === activeMission.id || getMissionStars('tekanan-hidrolik', m.id) > 0,
          );
        setUnlockedStickerTitle(
          willUnlock
            ? BOTI_STICKERS.find((s) => s.moduleId === 'tekanan-hidrolik')?.title ?? null
            : null,
        );
        const stars = !usedHint && movesCount <= 5 ? 3 : movesCount <= 12 ? 2 : 1;
        setWonStars(stars);
        onRecordStars('tekanan-hidrolik', activeMission.id, stars);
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
    state,
    usedHint,
  ]);

  const handleRecordObservation = () => {
    sound.playPop();
    if (state.tab === 'pascal') {
      onAddObservation({
        moduleId: 'tekanan-hidrolik',
        moduleLabel: 'Tekanan & Hidrolik',
        summary: `Pascal: F1=${state.f1N} N, A2/A1=${pascal.ratio.toFixed(1)}:1 -> F2=${Math.round(pascal.f2N)} N`,
        metrics: {
          Beban: `${activeLoad.name} (${activeLoad.weightN} N)`,
          Status: pascal.lifted ? 'Terangkat' : 'Belum Kuat',
          Tekanan: `${pascal.pressureKPa.toFixed(0)} kPa`,
        },
        numericPoint: {
          x: Number(pascal.ratio.toFixed(1)),
          y: Math.round(pascal.f2N),
          xLabel: 'Rasio Luas A2:A1',
          yLabel: 'Gaya Angkat F2 (N)',
        },
      });
    } else {
      onAddObservation({
        moduleId: 'tekanan-hidrolik',
        moduleLabel: 'Tekanan & Hidrolik',
        summary: `Hidrostatis: Keran kedalaman ${state.activeSpoutDepthM} m · Pancaran ${hydroSpout.jetRangeM.toFixed(2)} m`,
        metrics: {
          'P Manometer': `${hydroManometer.pressureKPa.toFixed(1)} kPa`,
          'Laju Pancar': `${hydroSpout.effluxSpeedMps.toFixed(1)} m/s`,
          Jarak: `${hydroSpout.jetRangeM.toFixed(2)} m`,
        },
        numericPoint: {
          x: state.activeSpoutDepthM,
          y: Number(hydroSpout.jetRangeM.toFixed(2)),
          xLabel: 'Kedalaman Keran (m)',
          yLabel: 'Jarak Pancaran (m)',
        },
      });
    }
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const leftPanel = (
    <>
      {mode === 'mission' && (
        <MissionPanelCard
          moduleId="tekanan-hidrolik"
          missions={HYDRAULIC_MISSIONS}
          missionIdx={missionIdx}
          getStars={(id) => getMissionStars('tekanan-hidrolik', id)}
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
                    'tekanan-hidrolik',
                    activeMission.title,
                    getMissionStars('tekanan-hidrolik', activeMission.id),
                    getMissionAttempts?.('tekanan-hidrolik', activeMission.id) ?? 1,
                  )
              : undefined
          }
        />
      )}

      {/* Sub-lab tabs */}
      <div className="grid grid-cols-2 gap-1.5">
        {(
          [
            { id: 'pascal', label: 'Dongkrak Pascal' },
            { id: 'hidrostatis', label: 'Tangki & Keran' },
          ] as { id: HydraulicTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              sound.playClick();
              updateState({ tab: t.id });
            }}
            aria-pressed={state.tab === t.id}
            className={`min-h-[44px] rounded-xl border px-2 py-1.5 text-xs font-bold cursor-pointer ${
              state.tab === t.id
                ? 'border-[#152842] bg-[#1F3B60] text-[#F5EAD8] shadow-[0_2px_0_0_#152842]'
                : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {state.tab === 'pascal' ? (
        <>
          <div className="space-y-1.5">
            <span className="block font-display text-sm font-bold text-[#1F3B60]">
              Pilih Beban Angkat
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['motor', 'mobil', 'gajah'] as HydraulicLoadId[]).map((lid) => {
                const load = HYDRAULIC_LOADS[lid];
                return (
                  <button
                    key={lid}
                    type="button"
                    onClick={() => {
                      sound.playPop();
                      updateState({ loadId: lid });
                    }}
                    aria-pressed={state.loadId === lid}
                    className={`min-h-[44px] rounded-xl border px-1.5 py-1.5 text-xs font-bold cursor-pointer ${
                      state.loadId === lid
                        ? 'border-[#E09F2D] bg-[#FFC24F] text-[#1F3B60]'
                        : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
                    }`}
                  >
                    {load.name}
                    <span className="block font-mono text-xs opacity-80">
                      {load.weightN.toLocaleString('id-ID')} N
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-[#1F3B60]">Gaya Dorong (F1)</span>
              <span className="font-mono text-[#E05A47]">{state.f1N} N</span>
            </div>
            <input
              type="range"
              min={100}
              max={1000}
              step={50}
              value={state.f1N}
              onChange={(e) => updateState({ f1N: Number(e.target.value) })}
              aria-label="Gaya dorong F1"
              className="w-full accent-[#E05A47] cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-[#1F3B60]">Luas Piston Kecil (A1)</span>
              <span className="font-mono text-[#2B7A9B]">{state.a1Cm2} cm²</span>
            </div>
            <input
              type="range"
              min={5}
              max={25}
              step={5}
              value={state.a1Cm2}
              onChange={(e) => updateState({ a1Cm2: Number(e.target.value) })}
              aria-label="Luas piston kecil A1"
              className="w-full accent-[#2B7A9B] cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-[#1F3B60]">Luas Piston Besar (A2)</span>
              <span className="font-mono text-[#2E9B6B]">{state.a2Cm2} cm²</span>
            </div>
            <input
              type="range"
              min={50}
              max={400}
              step={25}
              value={state.a2Cm2}
              onChange={(e) => updateState({ a2Cm2: Number(e.target.value) })}
              aria-label="Luas piston besar A2"
              className="w-full accent-[#2E9B6B] cursor-pointer"
            />
          </div>
        </>
      ) : (
        <>
          <div className="space-y-1.5">
            <span className="flex items-center gap-1.5 font-display text-sm font-bold text-[#1F3B60]">
              <Droplets className="h-4 w-4 text-[#2B7A9B]" />
              Buka Keran Kedalaman (h)
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((depth) => (
                <button
                  key={depth}
                  type="button"
                  onClick={() => {
                    sound.playPop();
                    updateState({ activeSpoutDepthM: depth });
                  }}
                  aria-pressed={state.activeSpoutDepthM === depth}
                  className={`min-h-[44px] rounded-xl border px-2 py-1 text-xs font-bold cursor-pointer ${
                    state.activeSpoutDepthM === depth
                      ? 'border-[#E09F2D] bg-[#FFC24F] text-[#1F3B60]'
                      : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
                  }`}
                >
                  h = {depth} m
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="flex items-center gap-1 text-[#1F3B60]">
                <Gauge className="h-3.5 w-3.5 text-[#2B7A9B]" />
                Kedalaman Manometer
              </span>
              <span className="font-mono text-[#2B7A9B]">{state.manometerDepthM.toFixed(1)} m</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={4.0}
              step={0.5}
              value={state.manometerDepthM}
              onChange={(e) => updateState({ manometerDepthM: Number(e.target.value) })}
              aria-label="Kedalaman probe manometer"
              className="w-full accent-[#2B7A9B] cursor-pointer"
            />
          </div>

          <div className="rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-3 space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-[#526785]">Tekanan Manometer:</span>
              <span className="font-mono font-bold text-[#1F3B60]">
                {hydroManometer.pressureKPa.toFixed(1)} kPa
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#526785]">Jarak Pancaran Keran:</span>
              <span className="font-mono font-bold text-[#2E9B6B]">
                {hydroSpout.jetRangeM.toFixed(2)} m
              </span>
            </div>
          </div>
        </>
      )}

      <div className="mt-auto space-y-2 border-t border-[#E2D3BC] pt-2.5">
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

  // Pascal visual calculations
  const p1Width = 26 + state.a1Cm2 * 1.4;
  const p2Width = 58 + (state.a2Cm2 / 400) * 95;
  const liftOffsetY = pascal.lifted ? -32 : 8;
  const p1X = isCompact ? 115 : 155;
  const p2X = isCompact ? 315 : 470;

  // Hydrostatic visual coordinates
  const tankX = isCompact ? 68 : 95;
  const tankW = isCompact ? 96 : 120;
  const tankRightX = tankX + tankW;
  const jetPxPerM = isCompact ? 56 : 85;
  const spoutY = 70 + state.activeSpoutDepthM * 55; // tank top y=70, bottom y=290 (4m * 55px/m)
  const floorY = 290;
  const targetX = tankRightX + hydroSpout.jetRangeM * jetPxPerM;
  const ctrlX = (tankRightX + targetX) / 2;
  const ctrlY = spoutY;

  const canvasArea = (
    <div className="relative flex-1 flex flex-col lg:min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/80 px-4 py-2 text-xs sm:text-sm">
        {state.tab === 'pascal' ? (
          <>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#1F3B60]">
              <ArrowUpDown className="h-4 w-4 text-[#2B7A9B]" />
              {pascal.lifted
                ? `Berhasil! Gaya angkat F2 (${Math.round(pascal.f2N).toLocaleString('id-ID')} N) mengangkat ${activeLoad.name}!`
                : `Belum kuat: F2 = ${Math.round(pascal.f2N).toLocaleString('id-ID')} N (butuh ${activeLoad.weightN.toLocaleString('id-ID')} N)`}
            </span>
            <span className="font-mono text-xs tabular-nums text-[#526785]">
              Rasio A2:A1 = {pascal.ratio.toFixed(1)}:1
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#1F3B60]">
              <Droplets className="h-4 w-4 text-[#2B7A9B]" />
              Keran kedalaman {state.activeSpoutDepthM} m memancarkan air sejauh {hydroSpout.jetRangeM.toFixed(2)} m
            </span>
            <span className="font-mono text-xs tabular-nums text-[#526785]">
              Manometer: {hydroManometer.pressureKPa.toFixed(1)} kPa
            </span>
          </>
        )}
      </div>

      <div className="relative flex-1 min-h-[300px] lg:min-h-0 bg-gradient-to-b from-[#FFFBF2] to-[#F5EAD8]/70 px-2 sm:px-3 py-2 flex items-center justify-center">
        {state.tab === 'pascal' ? (
          <svg
            viewBox={isCompact ? '0 0 440 380' : '0 0 680 350'}
            className="w-full h-full max-h-[540px]"
            aria-label="Simulasi Dongkrak Hidrolik Hukum Pascal"
          >
            <rect
              x="16"
              y={isCompact ? 305 : 300}
              width={isCompact ? 408 : 632}
              height={isCompact ? 58 : 44}
              rx="12"
              fill="#E2D3BC"
              stroke="#D5C2A3"
              strokeWidth="1.5"
            />

            {/* U-tube hydraulic chamber */}
            <path
              d={`M ${p1X - p1Width / 2} 145 V 285 H ${p2X + p2Width / 2} V ${165 + liftOffsetY * 0.35} H ${p2X - p2Width / 2} V 240 H ${p1X + p1Width / 2} V 145 Z`}
              fill="#2B7A9B"
              fillOpacity="0.45"
              stroke="#1F3B60"
              strokeWidth="4"
              strokeLinejoin="round"
            />

            {/* Small Piston A1 */}
            <g transform={`translate(${p1X}, ${145 + (pascal.lifted ? 16 : 0)})`}>
              <rect
                x={-p1Width / 2}
                y="-14"
                width={p1Width}
                height="20"
                rx="4"
                fill="#FFC24F"
                stroke="#1F3B60"
                strokeWidth="2.5"
              />
              <line x1="0" y1="-65" x2="0" y2="-22" stroke="#E05A47" strokeWidth="6" />
              <polygon points="0,-14 -8,-28 8,-28" fill="#E05A47" />
              <text x="0" y="-74" textAnchor="middle" fill="#B83E2D" fontSize={isCompact ? 15 : 13} fontWeight="bold">
                F1 = {state.f1N} N
              </text>
            </g>
            <rect
              x={p1X - (isCompact ? 62 : 50)}
              y={isCompact ? 316 : 310}
              width={isCompact ? 124 : 100}
              height={isCompact ? 32 : 24}
              rx="6"
              fill="#FFFBF2"
              stroke="#1F3B60"
              strokeWidth="2"
            />
            <text
              x={p1X}
              y={isCompact ? 337 : 326}
              textAnchor="middle"
              fill="#1F3B60"
              fontSize={isCompact ? 13 : 11}
              fontWeight="bold"
            >
              A1 = {state.a1Cm2} cm²
            </text>

            {/* Large Piston A2 & Load */}
            <g transform={`translate(${p2X}, ${165 + liftOffsetY})`}>
              <rect
                x={-p2Width / 2}
                y="-16"
                width={p2Width}
                height="22"
                rx="5"
                fill="#2E9B6B"
                stroke="#1F3B60"
                strokeWidth="2.5"
              />
              {/* Load Block */}
              <rect
                x="-58"
                y="-74"
                width="116"
                height="56"
                rx="10"
                fill={pascal.lifted ? '#FFC24F' : '#E05A47'}
                stroke="#1F3B60"
                strokeWidth="3"
              />
              <text x="0" y="-48" textAnchor="middle" fill={pascal.lifted ? '#1F3B60' : '#FFFBF2'} fontSize={isCompact ? 15 : 14} fontWeight="bold">
                {activeLoad.name}
              </text>
              <text x="0" y="-29" textAnchor="middle" fill={pascal.lifted ? '#1F3B60' : '#FFFBF2'} fontSize={isCompact ? 13 : 12} fontWeight="bold">
                {activeLoad.weightN.toLocaleString('id-ID')} N
              </text>
            </g>
            <rect
              x={p2X - (isCompact ? 105 : 98)}
              y={isCompact ? 316 : 310}
              width={isCompact ? 210 : 196}
              height={isCompact ? 32 : 24}
              rx="6"
              fill="#FFFBF2"
              stroke="#1F3B60"
              strokeWidth="2"
            />
            <text
              x={p2X}
              y={isCompact ? 337 : 326}
              textAnchor="middle"
              fill="#1F3B60"
              fontSize={isCompact ? 13 : 11}
              fontWeight="bold"
            >
              F2 = {Math.round(pascal.f2N).toLocaleString('id-ID')} N · A2 = {state.a2Cm2} cm²
            </text>
          </svg>
        ) : (
          <svg
            viewBox={isCompact ? '0 0 450 380' : '0 0 680 350'}
            className="w-full h-full max-h-[540px]"
            aria-label="Tangki Hidrostatis dengan Keran dan Manometer"
          >
            {/* Floor */}
            <rect
              x="16"
              y={floorY}
              width={isCompact ? 418 : 632}
              height="62"
              rx="12"
              fill="#E2D3BC"
              stroke="#D5C2A3"
              strokeWidth="1.5"
            />

            {/* Tank 4m tall: y=70..290 */}
            <rect x={tankX} y="70" width={tankW} height="220" rx="6" fill="#2B7A9B" fillOpacity="0.45" stroke="#1F3B60" strokeWidth="4" />
            <text
              x={tankX + tankW / 2}
              y="54"
              textAnchor="middle"
              fill="#1F3B60"
              fontSize={isCompact ? 14 : 12}
              fontWeight="bold"
            >
              Tangki Air (H = 4 m)
            </text>

            {/* 3 Spouts at 1m, 2m, 3m depth */}
            {([1, 2, 3] as const).map((d) => {
              const sy = 70 + d * 55;
              const active = state.activeSpoutDepthM === d;
              return (
                <g
                  key={d}
                  onClick={() => {
                    sound.playPop();
                    updateState({ activeSpoutDepthM: d });
                  }}
                  className="cursor-pointer"
                >
                  <rect x={tankRightX - 6} y={sy - 18} width="38" height="36" fill="transparent" />
                  <rect
                    x={tankRightX - 3}
                    y={sy - 8}
                    width="20"
                    height="16"
                    rx="3"
                    fill={active ? '#FFC24F' : '#526785'}
                    stroke="#1F3B60"
                    strokeWidth="2"
                  />
                  <text
                    x={tankX - 10}
                    y={sy + 5}
                    textAnchor="end"
                    fill="#1F3B60"
                    fontSize={isCompact ? 14 : 11}
                    fontWeight="bold"
                  >
                    h={d}m
                  </text>
                </g>
              );
            })}

            {/* Parabolic Water Jet */}
            <path
              d={`M ${tankRightX + 17} ${spoutY} Q ${ctrlX} ${ctrlY}, ${targetX} ${floorY}`}
              fill="none"
              stroke="#2B7A9B"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle cx={targetX} cy={floorY} r="7" fill="#2E9B6B" />

            {/* Target Bucket at 4.0 m */}
            <g transform={`translate(${tankRightX + 4 * jetPxPerM}, ${floorY - 26})`}>
              <rect x="-32" y="0" width="64" height="26" rx="5" fill="#FFC24F" stroke="#1F3B60" strokeWidth="2.5" />
              <text x="0" y="17" textAnchor="middle" fill="#1F3B60" fontSize={isCompact ? 12 : 10} fontWeight="bold">
                Target 4m
              </text>
            </g>

            {/* Floor Ruler */}
            {[1, 2, 3, 4].map((m) => {
              const rx = tankRightX + m * jetPxPerM;
              return (
                <g key={m}>
                  <line x1={rx} y1={floorY} x2={rx} y2={floorY + 14} stroke="#1F3B60" strokeWidth="2" />
                  <text
                    x={rx}
                    y={floorY + 34}
                    textAnchor="middle"
                    fill="#1F3B60"
                    fontSize={isCompact ? 13.5 : 11}
                    fontWeight="bold"
                  >
                    {m} m
                  </text>
                </g>
              );
            })}

            {/* Manometer Probe inside Tank */}
            <g transform={`translate(${tankX + tankW / 2 - 8}, ${70 + state.manometerDepthM * 55})`}>
              <circle cx="0" cy="0" r="10" fill="#E05A47" stroke="#FFFBF2" strokeWidth="2.5" />
              <line x1="0" y1="-10" x2="0" y2={-(state.manometerDepthM * 55) - 25} stroke="#1F3B60" strokeWidth="2" strokeDasharray="3 2" />
            </g>
            <rect x={isCompact ? 286 : 525} y="16" width={isCompact ? 142 : 128} height="36" rx="8" fill="#152842" />
            <text
              x={isCompact ? 357 : 589}
              y="39"
              textAnchor="middle"
              fill="#FFC24F"
              fontSize={isCompact ? 14 : 12}
              fontWeight="bold"
            >
              P = {hydroManometer.pressureKPa.toFixed(1)} kPa
            </text>
          </svg>
        )}
      </div>
    </div>
  );

  const bottomRack = (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#1F3B60]">
      <span className="font-semibold">
        {state.tab === 'pascal'
          ? 'Hukum Pascal: F1 / A1 = F2 / A2 · Perbesar rasio A2/A1 untuk mengangkat beban berat!'
          : 'Tekanan Hidrostatis: P = ρ · g · h · Klik salah satu keran (h=1m, 2m, 3m) di dinding tangki!'}
      </span>
      <span className="font-mono text-xs text-[#526785]">
        {state.tab === 'pascal'
          ? `Tekanan = ${pascal.pressureKPa.toFixed(0)} kPa`
          : `Jarak = ${hydroSpout.jetRangeM.toFixed(2)} m`}
      </span>
    </div>
  );

  return (
    <>
      <LabShell
        title="Lab Tekanan & Dongkrak Hidrolik"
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
        hasNextMission={missionIdx < HYDRAULIC_MISSIONS.length - 1}
        onRetry={() => loadMission(missionIdx)}
        onNextMission={() => {
          const next = missionIdx + 1;
          setMissionIdx(next);
          loadMission(next);
        }}
        isMuted={isMuted}
        predictionComparison={predictionComparison}
        attempts={getMissionAttempts?.('tekanan-hidrolik', activeMission.id)}
        unlockedStickerTitle={unlockedStickerTitle}
        onOpenResultCard={
          onOpenResultCard
            ? () =>
                onOpenResultCard(
                  'tekanan-hidrolik',
                  activeMission.title,
                  Math.max(wonStars ?? 0, getMissionStars('tekanan-hidrolik', activeMission.id)),
                  getMissionAttempts?.('tekanan-hidrolik', activeMission.id) ?? 1,
                )
            : undefined
        }
      />
    </>
  );
}
