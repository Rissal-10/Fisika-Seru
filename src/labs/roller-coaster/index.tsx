import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardPlus,
  Flame,
  Gauge,
  Globe2,
  Play,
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
  CART_MASS_KG,
  CoasterConfig,
  getTrackHeightM,
  PLANETS,
  PlanetId,
  ROLLER_MISSIONS,
  simulateRollerCoaster,
} from './physics';

interface RollerCoasterLabProps extends SharedLabRoutingProps {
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

const DEFAULT_CONFIG: CoasterConfig = {
  hill1HeightM: 11,
  valleyHeightM: 2,
  hill2HeightM: 7,
  planet: 'earth',
  frictionEnabled: true,
};

export function RollerCoasterLab({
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
}: RollerCoasterLabProps) {
  const safeInitialMissionIdx =
    typeof initialMissionIdx === 'number'
      ? Math.max(0, Math.min(ROLLER_MISSIONS.length - 1, initialMissionIdx))
      : 0;
  const [mode, setMode] = useState<LabMode>(initialMode ?? 'sandbox');
  const [missionIdx, setMissionIdx] = useState(safeInitialMissionIdx);
  const [config, setConfig] = useState<CoasterConfig>(() =>
    initialMode === 'mission'
      ? { ...ROLLER_MISSIONS[safeInitialMissionIdx].initialConfig }
      : DEFAULT_CONFIG,
  );
  const [isRunning, setIsRunning] = useState(false);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Atur tinggi bukit lalu tekan Jalankan!');
  const [showHintModal, setShowHintModal] = useState(false);
  const [wonStars, setWonStars] = useState<number | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [selectedGuess, setSelectedGuess] = useState<string | null>(null);
  const [actualPredictionOutcome, setActualPredictionOutcome] = useState<string | null>(null);
  const [unlockedStickerTitle, setUnlockedStickerTitle] = useState<string | null>(null);

  const rafRef = useRef<number | null>(null);
  const missionWonRef = useRef(false);

  const activeMission = ROLLER_MISSIONS[missionIdx];
  const sim = useMemo(() => simulateRollerCoaster(config), [config]);
  const currentSample = sim.samples[Math.min(sampleIdx, sim.samples.length - 1)];

  const predictionComparison: PredictionComparison | null = useMemo(
    () => comparePrediction(selectedGuess, actualPredictionOutcome),
    [actualPredictionOutcome, selectedGuess],
  );

  const stopAnimation = () => {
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
    stopAnimation();
    const m = ROLLER_MISSIONS[idx];
    setConfig({ ...m.initialConfig });
    setSampleIdx(0);
    setAttempts(0);
    setUsedHint(false);
    setSelectedGuess(null);
    setActualPredictionOutcome(null);
    setUnlockedStickerTitle(null);
    setWonStars(null);
    missionWonRef.current = false;
    setStatusMessage('Sesuaikan lintasan dan tekan Jalankan untuk menguji kereta!');
  };

  const handleModeChange = (nextMode: LabMode) => {
    sound.playClick();
    stopAnimation();
    setMode(nextMode);
    if (nextMode === 'mission') {
      loadMission(missionIdx);
    } else {
      setConfig({ ...DEFAULT_CONFIG });
      setSampleIdx(0);
      setWonStars(null);
      missionWonRef.current = false;
      setStatusMessage('Mode Bebas: ubah bukit, gesekan, atau planet!');
    }
  };

  const handleReset = () => {
    sound.playClick();
    if (mode === 'mission') {
      loadMission(missionIdx);
    } else {
      stopAnimation();
      setSampleIdx(0);
      setStatusMessage('Kereta kembali ke puncak awal.');
    }
  };

  const updateConfig = (patch: Partial<CoasterConfig>) => {
    stopAnimation();
    setSampleIdx(0);
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleRun = () => {
    sound.playPop();
    stopAnimation();
    setSampleIdx(0);
    const nextAttempt = attempts + 1;
    setAttempts(nextAttempt);
    if (mode === 'mission') {
      onRecordAttempt?.('roller-coaster', activeMission.id);
    }
    setIsRunning(true);
    setStatusMessage(`Kereta meluncur di ${PLANETS[config.planet].name}...`);

    const startTime = performance.now();
    // Scale playback duration nicely (~3s to ~6s depending on planet gravity)
    const playbackMs = Math.max(2400, Math.min(6200, sim.totalTimeSec * 420));
    const maxSampleIndex = sim.stallProgress !== null
      ? Math.max(1, Math.round(sim.stallProgress * (sim.samples.length - 1)))
      : sim.samples.length - 1;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / playbackMs);
      const nextIdx = Math.round(ratio * maxSampleIndex);
      setSampleIdx(nextIdx);

      if (ratio < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        setIsRunning(false);
        setActualPredictionOutcome(
          sim.reachedFinish ? 'Sampai Finis' : 'Berhenti Sebelum Finis',
        );
        if (!sim.reachedFinish) {
          sound.playNudge();
          setStatusMessage('Ups! Kereta kehabisan energi dan berhenti sebelum finis.');
        } else {
          setStatusMessage(
            `Berhasil mencapai finis! Kecepatan maks ${sim.maxSpeedMps.toFixed(1)} m/s.`,
          );
          if (
            mode === 'mission' &&
            !missionWonRef.current &&
            activeMission.checkWin(config, sim)
          ) {
            missionWonRef.current = true;
            const willUnlock =
              getMissionStars('roller-coaster', activeMission.id) === 0 &&
              ROLLER_MISSIONS.every(
                (m) => m.id === activeMission.id || getMissionStars('roller-coaster', m.id) > 0,
              );
            setUnlockedStickerTitle(
              willUnlock
                ? BOTI_STICKERS.find((s) => s.moduleId === 'roller-coaster')?.title ?? null
                : null,
            );
            const stars = !usedHint && nextAttempt <= 1 ? 3 : nextAttempt <= 3 ? 2 : 1;
            setWonStars(stars);
            onRecordStars('roller-coaster', activeMission.id, stars);
            sound.playChime();
          }
        }
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const handleRecordObservation = () => {
    sound.playPop();
    onAddObservation({
      moduleId: 'roller-coaster',
      moduleLabel: 'Roller Coaster',
      summary: `${PLANETS[config.planet].name} (g=${PLANETS[config.planet].gravity}) · Bukit ${config.hill1HeightM}m -> ${config.hill2HeightM}m`,
      metrics: {
        Gesekan: config.frictionEnabled ? 'Aktif' : 'Nol',
        'V Maks': `${sim.maxSpeedMps.toFixed(1)} m/s`,
        Status: sim.reachedFinish ? 'Sampai Finis' : 'Mogok di Bukit',
      },
      numericPoint: {
        x: config.hill1HeightM,
        y: Number(sim.maxSpeedMps.toFixed(1)),
        xLabel: 'Tinggi Bukit Awal (m)',
        yLabel: 'Kecepatan Maks (m/s)',
      },
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  // SVG Coordinate projection
  const trackPoints = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 50; i++) {
      const p = i / 50;
      const h = getTrackHeightM(p, config);
      const x = 44 + p * 592;
      const y = 310 - h * 17.5;
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [config]);

  const cartX = 44 + currentSample.progress * 592;
  const cartY = 310 - currentSample.heightM * 17.5;
  const totalJ = Math.max(1, currentSample.totalJ);
  const epPct = Math.round((currentSample.epJ / totalJ) * 100);
  const ekPct = Math.round((currentSample.ekJ / totalJ) * 100);
  const heatPct = Math.round((currentSample.heatJ / totalJ) * 100);

  const leftPanel = (
    <>
      {mode === 'mission' && (
        <MissionPanelCard
          moduleId="roller-coaster"
          missions={ROLLER_MISSIONS}
          missionIdx={missionIdx}
          getStars={(id) => getMissionStars('roller-coaster', id)}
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
                    'roller-coaster',
                    activeMission.title,
                    getMissionStars('roller-coaster', activeMission.id),
                    getMissionAttempts?.('roller-coaster', activeMission.id) ?? Math.max(1, attempts),
                  )
              : undefined
          }
        />
      )}

      {/* Bukit 1 */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="font-display text-sm font-bold text-[#1F3B60]">Tinggi Bukit Awal</span>
          <span className="font-mono tabular-nums text-[#2B7A9B]">{config.hill1HeightM} m</span>
        </div>
        <input
          type="range"
          min={5}
          max={14}
          step={1}
          value={config.hill1HeightM}
          onChange={(e) => updateConfig({ hill1HeightM: Number(e.target.value) })}
          aria-label="Tinggi bukit awal"
          className="w-full accent-[#1F3B60] cursor-pointer"
        />
      </div>

      {/* Bukit 2 */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="font-display text-sm font-bold text-[#1F3B60]">Tinggi Bukit Kedua</span>
          <span className="font-mono tabular-nums text-[#E05A47]">{config.hill2HeightM} m</span>
        </div>
        <input
          type="range"
          min={2}
          max={12}
          step={1}
          value={config.hill2HeightM}
          onChange={(e) => updateConfig({ hill2HeightM: Number(e.target.value) })}
          aria-label="Tinggi bukit kedua"
          className="w-full accent-[#E05A47] cursor-pointer"
        />
      </div>

      {/* Planet selector */}
      <div className="space-y-1.5">
        <span className="flex items-center gap-1.5 font-display text-sm font-bold text-[#1F3B60]">
          <Globe2 className="h-4 w-4 text-[#2B7A9B]" />
          Gravitasi Planet
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {(['earth', 'mars', 'moon'] as PlanetId[]).map((pid) => {
            const p = PLANETS[pid];
            return (
              <button
                key={pid}
                type="button"
                onClick={() => {
                  sound.playClick();
                  updateConfig({ planet: pid });
                }}
                aria-pressed={config.planet === pid}
                className={`min-h-[44px] rounded-xl border px-2 py-1.5 text-xs font-bold cursor-pointer ${
                  config.planet === pid
                    ? 'border-[#152842] bg-[#1F3B60] text-[#F5EAD8]'
                    : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
                }`}
              >
                {p.name}
                <span className="block font-mono text-xs opacity-80">{p.gravity} m/s²</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Friction toggle */}
      <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-1.5 text-xs font-semibold text-[#1F3B60]">
        <span className="flex items-center gap-1.5">
          <Flame className="h-4 w-4 text-[#E05A47]" />
          Gesekan Rel Aktif
        </span>
        <input
          type="checkbox"
          checked={config.frictionEnabled}
          onChange={(e) => updateConfig({ frictionEnabled: e.target.checked })}
          className="h-5 w-5 accent-[#E05A47]"
        />
      </label>

      <div className="mt-auto space-y-2 border-t border-[#E2D3BC] pt-2.5">
        <TactileButton
          variant="primary"
          size="md"
          className="w-full"
          onClick={handleRun}
          disabled={isRunning}
        >
          <Play className="h-4 w-4" />
          {isRunning ? 'Meluncur...' : 'Jalankan Kereta'}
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

  const canvasArea = (
    <div className="relative flex-1 flex flex-col lg:min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/80 px-4 py-2 text-xs sm:text-sm">
        <span className="font-medium text-[#1F3B60]">{statusMessage}</span>
        <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-[#2B7A9B] font-semibold">
          <Gauge className="h-4 w-4" />
          v = {currentSample.speedMps.toFixed(1)} m/s · h = {currentSample.heightM.toFixed(1)} m
        </span>
      </div>

      <div className="relative flex-1 min-h-[240px] lg:min-h-0 bg-gradient-to-b from-[#FFFBF2] to-[#F5EAD8]/70 flex flex-col justify-between gap-2">
        <svg
          viewBox="0 0 680 350"
          preserveAspectRatio="xMidYMid meet"
          className="w-full flex-1 min-h-[200px] lg:min-h-0 max-h-[480px]"
          aria-label="Lintasan Roller Coaster"
        >
          {/* Sky / grid lines */}
          {[4, 8, 12].map((m) => {
            const y = 310 - m * 17.5;
            return (
              <g key={m}>
                <line x1="36" y1={y} x2="646" y2={y} stroke="#E2D3BC" strokeDasharray="4 4" strokeWidth="1" />
                <text x="12" y={y + 4} fill="#526785" fontSize="10" fontFamily="monospace">
                  {m}m
                </text>
              </g>
            );
          })}

          {/* Ground */}
          <rect x="24" y="310" width="632" height="28" rx="8" fill="#E2D3BC" />

          {/* Support pillars */}
          <line x1="44" y1={310 - config.hill1HeightM * 17.5} x2="44" y2="310" stroke="#CBD5E1" strokeWidth="6" />
          <line x1="482" y1={310 - config.hill2HeightM * 17.5} x2="482" y2="310" stroke="#CBD5E1" strokeWidth="6" />
          <line x1="636" y1={310 - 2 * 17.5} x2="636" y2="310" stroke="#2E9B6B" strokeWidth="6" />

          {/* Finish Flag */}
          <rect x="633" y="232" width="4" height="44" fill="#1F3B60" />
          <polygon points="637,232 664,241 637,250" fill="#2E9B6B" />
          <text x="640" y="294" textAnchor="middle" fill="#1F3B60" fontSize="11" fontWeight="bold">
            FINIS
          </text>

          {/* Track polyline */}
          <polyline
            points={trackPoints}
            fill="none"
            stroke="#1F3B60"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Cart */}
          <g transform={`translate(${cartX}, ${cartY - 12})`}>
            <rect x="-18" y="-12" width="36" height="20" rx="6" fill="#FFC24F" stroke="#1F3B60" strokeWidth="2.5" />
            <circle cx="-10" cy="10" r="5" fill="#1F3B60" />
            <circle cx="10" cy="10" r="5" fill="#1F3B60" />
            <text x="0" y="2" textAnchor="middle" fill="#1F3B60" fontSize="9" fontWeight="bold">
              {CART_MASS_KG}kg
            </text>
          </g>
        </svg>

        {/* Live Energy Bar Strip (Ek, Ep, Panas) */}
        <div className="mx-3 mb-3 grid grid-cols-3 gap-3 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-2 text-xs">
          <div>
            <div className="flex justify-between font-semibold text-[#1F3B60]">
              <span>Ep (Potensial)</span>
              <span className="font-mono tabular-nums">{Math.round(currentSample.epJ)} J</span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#E2D3BC]/60">
              <div className="h-full bg-[#2B7A9B] transition-all duration-75" style={{ width: `${epPct}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between font-semibold text-[#1F3B60]">
              <span>Ek (Kinetik)</span>
              <span className="font-mono tabular-nums">{Math.round(currentSample.ekJ)} J</span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#E2D3BC]/60">
              <div className="h-full bg-[#2E9B6B] transition-all duration-75" style={{ width: `${ekPct}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between font-semibold text-[#1F3B60]">
              <span>Panas (Gesek)</span>
              <span className="font-mono tabular-nums">{Math.round(currentSample.heatJ)} J</span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#E2D3BC]/60">
              <div className="h-full bg-[#E05A47] transition-all duration-75" style={{ width: `${heatPct}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const bottomRack = (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#1F3B60]">
      <span className="font-semibold">
        Massa Kereta: {CART_MASS_KG} kg · Planet: {PLANETS[config.planet].name} (g = {PLANETS[config.planet].gravity} m/s²)
      </span>
      <span className="font-mono text-xs text-[#526785]">
        Energi Total Awal: {Math.round(currentSample.totalJ)} J
      </span>
    </div>
  );

  return (
    <>
      <LabShell
        title="Lintasan Roller Coaster"
        mode={mode}
        onModeChange={handleModeChange}
        onBack={() => {
          stopAnimation();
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
        hasNextMission={missionIdx < ROLLER_MISSIONS.length - 1}
        onRetry={() => loadMission(missionIdx)}
        onNextMission={() => {
          const next = missionIdx + 1;
          setMissionIdx(next);
          loadMission(next);
        }}
        isMuted={isMuted}
        predictionComparison={predictionComparison}
        attempts={getMissionAttempts?.('roller-coaster', activeMission.id) ?? attempts}
        unlockedStickerTitle={unlockedStickerTitle}
        onOpenResultCard={
          onOpenResultCard
            ? () =>
                onOpenResultCard(
                  'roller-coaster',
                  activeMission.title,
                  Math.max(wonStars ?? 0, getMissionStars('roller-coaster', activeMission.id)),
                  getMissionAttempts?.('roller-coaster', activeMission.id) ?? Math.max(1, attempts),
                )
            : undefined
        }
      />
    </>
  );
}
