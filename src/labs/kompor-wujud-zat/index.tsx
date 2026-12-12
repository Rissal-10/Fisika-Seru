import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardPlus,
  Flame,
  RotateCcw,
  Search,
  Star,
  Thermometer,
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
  BurnerPower,
  getMatterPhase,
  HEATING_MISSIONS,
  HeatingState,
  INITIAL_HEATING_STATE,
  stepHeatingModel,
} from './physics';

interface KomporWujudZatLabProps extends SharedLabRoutingProps {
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

const BURNER_LABELS: { power: BurnerPower; label: string }[] = [
  { power: 0, label: 'Mati' },
  { power: 1, label: 'Kecil' },
  { power: 2, label: 'Sedang' },
  { power: 3, label: 'Besar' },
];

export function KomporWujudZatLab({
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
}: KomporWujudZatLabProps) {
  const safeInitialMissionIdx =
    typeof initialMissionIdx === 'number'
      ? Math.max(0, Math.min(HEATING_MISSIONS.length - 1, initialMissionIdx))
      : 0;
  const [mode, setMode] = useState<LabMode>(initialMode ?? 'sandbox');
  const [missionIdx, setMissionIdx] = useState(safeInitialMissionIdx);
  const [heating, setHeating] = useState<HeatingState>(() =>
    initialMode === 'mission'
      ? { ...HEATING_MISSIONS[safeInitialMissionIdx].initialState }
      : INITIAL_HEATING_STATE,
  );
  const [history, setHistory] = useState<{ t: number; temp: number }[]>(() => [
    {
      t: 0,
      temp:
        initialMode === 'mission'
          ? HEATING_MISSIONS[safeInitialMissionIdx].initialState.tempC
          : INITIAL_HEATING_STATE.tempC,
    },
  ]);
  const [burnerPower, setBurnerPower] = useState<BurnerPower>(0);
  const [showMolecules, setShowMolecules] = useState(true);
  const [tickCount, setTickCount] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [showHintModal, setShowHintModal] = useState(false);
  const [wonStars, setWonStars] = useState<number | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [selectedGuess, setSelectedGuess] = useState<string | null>(null);
  const [unlockedStickerTitle, setUnlockedStickerTitle] = useState<string | null>(null);

  const missionWonRef = useRef(false);
  const attemptRecordedRef = useRef(false);
  const isCompact = useIsCompactViewport();
  const activeMission = HEATING_MISSIONS[missionIdx];
  const phase = useMemo(() => getMatterPhase(heating), [heating]);

  const actualPredictionOutcome = useMemo(() => {
    if (activeMission.id === 'kw-m2') {
      return heating.tempC >= 12 || wonStars !== null ? 'Naik Terus' : null;
    }
    if (
      (heating.meltProgress > 0 && heating.meltProgress < 1) ||
      heating.boilProgress > 0 ||
      wonStars !== null
    ) {
      return 'Berhenti Sebentar (0 °C / 100 °C)';
    }
    return null;
  }, [activeMission.id, heating.boilProgress, heating.meltProgress, heating.tempC, wonStars]);

  const predictionComparison: PredictionComparison | null = useMemo(
    () => comparePrediction(selectedGuess, actualPredictionOutcome),
    [actualPredictionOutcome, selectedGuess],
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setTickCount((c) => c + 1);
      setHeating((prev) => {
        const next = stepHeatingModel(prev, burnerPower, 0.2);
        setHistory((hist) => {
          const updated = [...hist, { t: next.timeSec, temp: next.tempC }];
          return updated.length > 160 ? updated.slice(updated.length - 160) : updated;
        });
        return next;
      });
    }, 180);
    return () => clearInterval(interval);
  }, [burnerPower]);

  const loadMission = (idx: number) => {
    const m = HEATING_MISSIONS[idx];
    setHeating({ ...m.initialState });
    setHistory([{ t: 0, temp: m.initialState.tempC }]);
    setBurnerPower(0);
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
      setHeating({ ...INITIAL_HEATING_STATE });
      setHistory([{ t: 0, temp: INITIAL_HEATING_STATE.tempC }]);
      setBurnerPower(0);
      setWonStars(null);
      missionWonRef.current = false;
    }
  };

  const handleReset = () => {
    sound.playClick();
    if (mode === 'mission') {
      loadMission(missionIdx);
    } else {
      setHeating({ ...INITIAL_HEATING_STATE });
      setHistory([{ t: 0, temp: INITIAL_HEATING_STATE.tempC }]);
      setBurnerPower(0);
    }
  };

  useEffect(() => {
    if (mode !== 'mission' || missionWonRef.current) return;
    if (activeMission.checkWin(heating, burnerPower)) {
      missionWonRef.current = true;
      if (!attemptRecordedRef.current) {
        attemptRecordedRef.current = true;
        onRecordAttempt?.('kompor-wujud-zat', activeMission.id);
      }
      const willUnlock =
        getMissionStars('kompor-wujud-zat', activeMission.id) === 0 &&
        HEATING_MISSIONS.every(
          (m) => m.id === activeMission.id || getMissionStars('kompor-wujud-zat', m.id) > 0,
        );
      setUnlockedStickerTitle(
        willUnlock
          ? BOTI_STICKERS.find((s) => s.moduleId === 'kompor-wujud-zat')?.title ?? null
          : null,
      );
      const stars = !usedHint ? 3 : 2;
      setWonStars(stars);
      onRecordStars('kompor-wujud-zat', activeMission.id, stars);
      sound.playChime();
    }
  }, [
    activeMission,
    burnerPower,
    getMissionStars,
    heating,
    mode,
    onRecordAttempt,
    onRecordStars,
    sound,
    usedHint,
  ]);

  const handleRecordObservation = () => {
    sound.playPop();
    onAddObservation({
      moduleId: 'kompor-wujud-zat',
      moduleLabel: 'Kompor & Wujud Zat',
      summary: `Wujud ${phase} pada suhu ${heating.tempC.toFixed(1)} °C`,
      metrics: {
        Suhu: `${heating.tempC.toFixed(1)} °C`,
        Waktu: `${heating.timeSec.toFixed(0)} s`,
        Api: BURNER_LABELS[burnerPower].label,
      },
      numericPoint: {
        x: Number(heating.timeSec.toFixed(1)),
        y: Number(heating.tempC.toFixed(1)),
        xLabel: 'Waktu (s)',
        yLabel: 'Suhu (°C)',
      },
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  // Graph SVG points
  const chartPlotWidth = isCompact ? 300 : 225;
  const chartBoxW = isCompact ? 360 : 275;
  const graphPolyline = useMemo(() => {
    const maxT = Math.max(20, history[history.length - 1]?.t ?? 20);
    const minT = Math.max(0, maxT - 35);
    return history
      .map((pt) => {
        const x = 42 + ((pt.t - minT) / Math.max(1, maxT - minT)) * chartPlotWidth;
        const y = 175 - ((pt.temp + 20) / 140) * 140;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [chartPlotWidth, history]);

  // Molecule positions reacting to temperature
  const molecules = useMemo(() => {
    const items: { x: number; y: number }[] = [];
    const jitter = Math.max(1, ((heating.tempC + 25) / 145) * (phase === 'Gas (Uap)' ? 16 : phase.includes('Air') || phase.includes('Mendidih') ? 7 : 2.5));
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const seed = (r * 7 + c * 13 + tickCount) * 1.7;
        const baseX = 32 + c * 22;
        const baseY = phase === 'Gas (Uap)' ? 26 + r * 24 : 46 + r * 18;
        items.push({
          x: baseX + Math.sin(seed) * jitter,
          y: baseY + Math.cos(seed * 1.3) * jitter,
        });
      }
    }
    return items;
  }, [heating.tempC, phase, tickCount]);

  const thermFillH = Math.max(6, ((heating.tempC + 20) / 140) * 165);

  const leftPanel = (
    <>
      {mode === 'mission' && (
        <MissionPanelCard
          moduleId="kompor-wujud-zat"
          missions={HEATING_MISSIONS}
          missionIdx={missionIdx}
          getStars={(id) => getMissionStars('kompor-wujud-zat', id)}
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
                    'kompor-wujud-zat',
                    activeMission.title,
                    getMissionStars('kompor-wujud-zat', activeMission.id),
                    getMissionAttempts?.('kompor-wujud-zat', activeMission.id) ?? 1,
                  )
              : undefined
          }
        />
      )}

      {/* Burner Power */}
      <div className="space-y-1.5">
        <span className="flex items-center gap-1.5 font-display text-sm font-bold text-[#1F3B60]">
          <Flame className="h-4 w-4 text-[#E05A47]" />
          Pengatur Api Kompor
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {BURNER_LABELS.map((b) => (
            <button
              key={b.power}
              type="button"
              onClick={() => {
                sound.playPop();
                if (mode === 'mission' && b.power > 0 && !attemptRecordedRef.current) {
                  attemptRecordedRef.current = true;
                  onRecordAttempt?.('kompor-wujud-zat', activeMission.id);
                }
                setBurnerPower(b.power);
              }}
              aria-pressed={burnerPower === b.power}
              className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                burnerPower === b.power
                  ? b.power === 0
                    ? 'border-[#152842] bg-[#1F3B60] text-[#F5EAD8]'
                    : 'border-[#E09F2D] bg-[#FFC24F] text-[#1F3B60]'
                  : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
              }`}
            >
              Api {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Molecule Lens Toggle */}
      <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-1.5 text-xs font-semibold text-[#1F3B60]">
        <span className="flex items-center gap-1.5">
          <Search className="h-4 w-4 text-[#2B7A9B]" />
          Kaca Pembesar Molekul
        </span>
        <input
          type="checkbox"
          checked={showMolecules}
          onChange={(e) => setShowMolecules(e.target.checked)}
          className="h-5 w-5 accent-[#1F3B60]"
        />
      </label>

      {/* Current Thermodynamic Readout */}
      <div className="rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-3 space-y-1.5 text-xs">
        <div className="flex justify-between">
          <span className="text-[#526785]">Wujud Zat:</span>
          <span className="font-bold text-[#1F3B60]">{phase}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#526785]">Suhu Termometer:</span>
          <span className="font-mono font-bold text-[#E05A47]">{heating.tempC.toFixed(1)} °C</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#526785]">Progres Melebur:</span>
          <span className="font-mono text-[#1F3B60]">{Math.round(heating.meltProgress * 100)}%</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#526785]">Progres Mendidih:</span>
          <span className="font-mono text-[#1F3B60]">{Math.round(heating.boilProgress * 100)}%</span>
        </div>
      </div>

      <div className="mt-auto space-y-2 border-t border-[#E2D3BC] pt-2.5">
        <div className="grid grid-cols-2 gap-2">
          <TactileButton variant="danger" size="sm" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            Ulangi Es
          </TactileButton>
          <TactileButton variant="data" size="sm" onClick={handleRecordObservation}>
            <ClipboardPlus className="h-4 w-4" />
            {savedToast ? 'Tersimpan!' : 'Catat Data'}
          </TactileButton>
        </div>
      </div>
    </>
  );

  const canvasArea = (
    <div className="relative flex-1 flex flex-col lg:min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/80 px-4 py-2 text-xs sm:text-sm">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#1F3B60]">
          <Thermometer className="h-4 w-4 text-[#E05A47]" />
          Wujud Saat Ini: <strong>{phase}</strong>
        </span>
        <span className="font-mono text-xs tabular-nums text-[#2B7A9B] font-semibold">
          T = {heating.tempC.toFixed(1)} °C · t = {heating.timeSec.toFixed(0)} s
        </span>
      </div>

      <div className="relative flex-1 min-h-[320px] lg:min-h-0 bg-gradient-to-b from-[#FFFBF2] to-[#F5EAD8]/70 px-2 sm:px-3 py-2 flex items-center justify-center">
        <svg
          viewBox={isCompact ? '0 0 400 540' : '0 0 680 350'}
          className="w-full h-full max-h-[540px]"
          aria-label="Kompor virtual dan grafik suhu terhadap waktu"
        >
          {/* Upper lab apparatus (shifted slightly left on mobile so thermometer + magnifier fit cleanly inside 400px) */}
          <g transform={isCompact ? 'translate(-45, 0)' : 'translate(0, 0)'}>
            {/* Table */}
            <rect
              x={isCompact ? 62 : 24}
              y="290"
              width={isCompact ? 366 : 632}
              height="28"
              rx="10"
              fill="#E2D3BC"
              stroke="#D5C2A3"
              strokeWidth="1.5"
            />

            {/* Bunsen Burner */}
            <rect x="135" y="242" width="76" height="48" rx="8" fill="#526785" stroke="#1F3B60" strokeWidth="2.5" />
            <rect x="163" y="216" width="20" height="28" fill="#1F3B60" />

            {/* Dynamic Flame */}
            {burnerPower > 0 && (
              <g>
                <path
                  d={`M173 ${214 - burnerPower * 16} C 154 ${202}, 154 216, 173 216 C 192 216, 192 202, 173 ${214 - burnerPower * 16} Z`}
                  fill="#E05A47"
                />
                <path
                  d={`M173 ${214 - burnerPower * 10} C 162 ${206}, 162 215, 173 215 C 184 215, 184 206, 173 ${214 - burnerPower * 10} Z`}
                  fill="#FFC24F"
                />
              </g>
            )}

            {/* Stand Tripod */}
            <line x1="115" y1="194" x2="230" y2="194" stroke="#1F3B60" strokeWidth="5" />
            <line x1="120" y1="194" x2="105" y2="290" stroke="#1F3B60" strokeWidth="4" />
            <line x1="225" y1="194" x2="240" y2="290" stroke="#1F3B60" strokeWidth="4" />

            {/* Beaker */}
            <rect x="122" y="66" width="102" height="126" rx="8" fill="#FFFFFF" fillOpacity="0.65" stroke="#1F3B60" strokeWidth="3.5" />

            {/* Liquid fill */}
            {(heating.meltProgress > 0 || heating.tempC >= 0) && (
              <rect
                x="125"
                y={102 + heating.boilProgress * 55}
                width="96"
                height={Math.max(8, 86 - heating.boilProgress * 55)}
                rx="4"
                fill="#2B7A9B"
                fillOpacity="0.45"
              />
            )}

            {/* Ice blocks */}
            {heating.meltProgress < 1 && (
              <g opacity={1 - heating.meltProgress * 0.85}>
                <rect x="136" y="128" width="32" height="32" rx="5" fill="#E0F2FE" stroke="#2B7A9B" strokeWidth="2.5" />
                <rect x="174" y="134" width="28" height="28" rx="5" fill="#E0F2FE" stroke="#2B7A9B" strokeWidth="2.5" />
              </g>
            )}

            {/* Boiling Bubbles & Steam */}
            {heating.tempC >= 100 && (
              <g>
                <circle cx="152" cy="135" r="5" fill="#FFFBF2" opacity="0.85" />
                <circle cx="182" cy="120" r="6" fill="#FFFBF2" opacity="0.85" />
                <circle cx="168" cy="152" r="4" fill="#FFFBF2" opacity="0.85" />
                <path d="M150 55 Q142 35 156 18" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
                <path d="M185 58 Q195 38 180 16" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
              </g>
            )}

            {/* Thermometer */}
            <g transform="translate(256, 50)">
              <rect x="0" y="0" width="20" height="175" rx="10" fill="#FFFBF2" stroke="#1F3B60" strokeWidth="2.5" />
              <circle cx="10" cy="182" r="15" fill="#E05A47" stroke="#1F3B60" strokeWidth="2.5" />
              <rect
                x="6"
                y={172 - thermFillH}
                width="8"
                height={thermFillH}
                rx="3"
                fill="#E05A47"
              />
              <text x="10" y="216" textAnchor="middle" fill="#1F3B60" fontSize={isCompact ? 14 : 11} fontWeight="bold">
                {heating.tempC.toFixed(0)}°C
              </text>
            </g>

            {/* Molecule Magnifier */}
            {showMolecules && (
              <g transform={isCompact ? 'translate(296, 48)' : 'translate(298, 28)'}>
                <rect x="0" y="0" width="134" height="110" rx="14" fill="#152842" stroke="#2B7A9B" strokeWidth="2.5" />
                <text x="67" y="19" textAnchor="middle" fill="#FFC24F" fontSize={isCompact ? 11.5 : 10} fontWeight="bold">
                  Molekul Zat
                </text>
                {molecules.map((m, i) => (
                  <circle key={i} cx={m.x} cy={m.y} r="5.5" fill="#F5EAD8" stroke="#2B7A9B" strokeWidth="1.5" />
                ))}
              </g>
            )}
          </g>

          {/* Real-time Temperature vs Time Chart */}
          <g transform={isCompact ? 'translate(20, 334)' : 'translate(382, 148)'}>
            <rect x="0" y="0" width={chartBoxW} height="190" rx="12" fill="#FFFBF2" stroke="#E2D3BC" strokeWidth="2" />
            <text x={chartBoxW / 2} y="22" textAnchor="middle" fill="#1F3B60" fontSize={isCompact ? 13.5 : 11} fontWeight="bold">
              Grafik Suhu (°C) vs Waktu (s)
            </text>

            {/* Reference lines at 100°C and 0°C */}
            <line
              x1="42"
              y1={175 - (120 / 140) * 140}
              x2={chartBoxW - 14}
              y2={175 - (120 / 140) * 140}
              stroke="#E05A47"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <text x="10" y={179 - (120 / 140) * 140} fill="#E05A47" fontSize={isCompact ? 12 : 9} fontFamily="monospace" fontWeight="bold">
              100
            </text>

            <line
              x1="42"
              y1={175 - (20 / 140) * 140}
              x2={chartBoxW - 14}
              y2={175 - (20 / 140) * 140}
              stroke="#2B7A9B"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <text x="22" y={179 - (20 / 140) * 140} fill="#2B7A9B" fontSize={isCompact ? 12 : 9} fontFamily="monospace" fontWeight="bold">
              0
            </text>

            {/* Axes */}
            <line x1="42" y1="30" x2="42" y2="175" stroke="#1F3B60" strokeWidth="2" />
            <line x1="42" y1="175" x2={chartBoxW - 14} y2="175" stroke="#1F3B60" strokeWidth="2" />

            {/* Curve */}
            <polyline
              points={graphPolyline}
              fill="none"
              stroke="#E05A47"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>
    </div>
  );

  const bottomRack = (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#1F3B60]">
      <span className="font-semibold">
        Kalor Laten: Suhu tetap datar di 0 °C saat melebur dan 100 °C saat mendidih!
      </span>
      <span className="font-mono text-xs text-[#526785]">
        Suhu: {heating.tempC.toFixed(1)} °C · Wujud: {phase}
      </span>
    </div>
  );

  return (
    <>
      <LabShell
        title="Kompor Virtual & Wujud Zat"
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
        hasNextMission={missionIdx < HEATING_MISSIONS.length - 1}
        onRetry={() => loadMission(missionIdx)}
        onNextMission={() => {
          const next = missionIdx + 1;
          setMissionIdx(next);
          loadMission(next);
        }}
        isMuted={isMuted}
        predictionComparison={predictionComparison}
        attempts={getMissionAttempts?.('kompor-wujud-zat', activeMission.id)}
        unlockedStickerTitle={unlockedStickerTitle}
        onOpenResultCard={
          onOpenResultCard
            ? () =>
                onOpenResultCard(
                  'kompor-wujud-zat',
                  activeMission.title,
                  Math.max(wonStars ?? 0, getMissionStars('kompor-wujud-zat', activeMission.id)),
                  getMissionAttempts?.('kompor-wujud-zat', activeMission.id) ?? 1,
                )
            : undefined
        }
      />
    </>
  );
}
