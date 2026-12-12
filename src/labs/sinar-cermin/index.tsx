import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardPlus,
  Flashlight,
  RotateCcw,
  Sparkles,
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
  OPTICS_MISSIONS,
  OpticsSceneInput,
  traceOpticsScene,
} from './physics';

interface SinarCerminLabProps extends SharedLabRoutingProps {
  onBack: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  sound: {
    playClick: () => void;
    playPop: () => void;
    playChime: () => void;
  };
  getMissionStars: (moduleId: ModuleId, missionId: string) => number;
  onRecordStars: (moduleId: ModuleId, missionId: string, stars: number) => void;
  observationCount: number;
  onAddObservation: (record: Omit<ObservationRecord, 'id' | 'timestamp'>) => void;
  onOpenObservations: () => void;
}

const DEFAULT_OPTICS_SCENE: OpticsSceneInput = {
  sourceX: 70,
  sourceY: 250,
  sourceAngleDeg: 0,
  mirrors: [
    { id: 'm1', label: 'Cermin 1', x: 320, y: 250, angleDeg: 135, halfLength: 48, enabled: true },
    { id: 'm2', label: 'Cermin 2', x: 320, y: 110, angleDeg: 135, halfLength: 48, enabled: true },
  ],
  prism: { x: 460, y: 110, size: 28, enabled: false },
  walls: [],
  crystalX: 560,
  crystalY: 110,
  crystalRadius: 24,
};

export function SinarCerminLab({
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
}: SinarCerminLabProps) {
  const safeInitialMissionIdx =
    typeof initialMissionIdx === 'number'
      ? Math.max(0, Math.min(OPTICS_MISSIONS.length - 1, initialMissionIdx))
      : 0;
  const [mode, setMode] = useState<LabMode>(initialMode ?? 'sandbox');
  const [missionIdx, setMissionIdx] = useState(safeInitialMissionIdx);
  const [scene, setScene] = useState<OpticsSceneInput>(() =>
    structuredClone(
      initialMode === 'mission'
        ? OPTICS_MISSIONS[safeInitialMissionIdx].scene
        : DEFAULT_OPTICS_SCENE,
    ),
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
  const activeMission = OPTICS_MISSIONS[missionIdx];
  const trace = useMemo(() => traceOpticsScene(scene), [scene]);

  const actualPredictionOutcome = useMemo(() => {
    if (activeMission.requirePrism) {
      return trace.hitPrism || wonStars !== null ? 'Terurai Jadi Pelangi' : null;
    }
    if (movesCount === 0) return null;
    return trace.hitCrystal ? 'Mengenai Kristal' : 'Meleset / Terhalang';
  }, [activeMission.requirePrism, movesCount, trace.hitCrystal, trace.hitPrism, wonStars]);

  const predictionComparison: PredictionComparison | null = useMemo(
    () => comparePrediction(selectedGuess, actualPredictionOutcome),
    [actualPredictionOutcome, selectedGuess],
  );

  const markMissionAttempt = () => {
    if (mode === 'mission' && !attemptRecordedRef.current) {
      attemptRecordedRef.current = true;
      onRecordAttempt?.('sinar-cermin', activeMission.id);
    }
  };

  const loadMission = (idx: number) => {
    setScene(structuredClone(OPTICS_MISSIONS[idx].scene));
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
      setScene(structuredClone(DEFAULT_OPTICS_SCENE));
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
      setScene(structuredClone(DEFAULT_OPTICS_SCENE));
      setMovesCount(0);
    }
  };

  useEffect(() => {
    if (mode !== 'mission' || missionWonRef.current) return;
    const bounceOk =
      !activeMission.requireBounces ||
      trace.reflections.length >= activeMission.requireBounces;
    const prismOk = !activeMission.requirePrism || trace.hitPrism;

    if (trace.hitCrystal && bounceOk && prismOk) {
      const timer = setTimeout(() => {
        if (missionWonRef.current) return;
        missionWonRef.current = true;
        if (!attemptRecordedRef.current) {
          attemptRecordedRef.current = true;
          onRecordAttempt?.('sinar-cermin', activeMission.id);
        }
        const willUnlock =
          getMissionStars('sinar-cermin', activeMission.id) === 0 &&
          OPTICS_MISSIONS.every(
            (m) => m.id === activeMission.id || getMissionStars('sinar-cermin', m.id) > 0,
          );
        setUnlockedStickerTitle(
          willUnlock
            ? BOTI_STICKERS.find((s) => s.moduleId === 'sinar-cermin')?.title ?? null
            : null,
        );
        const stars = movesCount <= 8 ? 3 : movesCount <= 16 ? 2 : 1;
        setWonStars(stars);
        onRecordStars('sinar-cermin', activeMission.id, stars);
        sound.playChime();
      }, 750);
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
    trace,
  ]);

  const updateMirrorAngle = (mirrorId: string, angleDeg: number) => {
    markMissionAttempt();
    setScene((prev) => ({
      ...prev,
      mirrors: prev.mirrors.map((m) =>
        m.id === mirrorId ? { ...m, angleDeg } : m,
      ),
    }));
    setMovesCount((c) => c + 1);
  };

  const handleRecordObservation = () => {
    sound.playPop();
    const firstBounce = trace.reflections[0];
    onAddObservation({
      moduleId: 'sinar-cermin',
      moduleLabel: 'Sinar & Cermin',
      summary: trace.hitCrystal ? 'Sinar mengenai Kristal Target!' : 'Sinar belum mengenai kristal',
      metrics: {
        Pantulan: `${trace.reflections.length} kali`,
        'Sudut Datang/Pantul': firstBounce
          ? `${firstBounce.incidentDeg}° = ${firstBounce.reflectedDeg}°`
          : '-',
        Prisma: scene.prism.enabled ? 'Aktif' : 'Nonaktif',
      },
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const leftPanel = (
    <>
      {mode === 'mission' && (
        <MissionPanelCard
          moduleId="sinar-cermin"
          missions={OPTICS_MISSIONS}
          missionIdx={missionIdx}
          getStars={(id) => getMissionStars('sinar-cermin', id)}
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
                    'sinar-cermin',
                    activeMission.title,
                    getMissionStars('sinar-cermin', activeMission.id),
                    getMissionAttempts?.('sinar-cermin', activeMission.id) ?? 1,
                  )
              : undefined
          }
        />
      )}

      {/* Flashlight angle */}
      <div className="space-y-1.5 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-3">
        <div className="flex justify-between text-xs font-bold text-[#1F3B60]">
          <span>Sudut Senter</span>
          <span className="font-mono tabular-nums text-[#2B7A9B]">
            {scene.sourceAngleDeg}°
          </span>
        </div>
        <input
          type="range"
          min={-25}
          max={25}
          step={1}
          value={scene.sourceAngleDeg}
          onChange={(e) => {
            markMissionAttempt();
            setScene((prev) => ({ ...prev, sourceAngleDeg: parseInt(e.target.value, 10) }));
            setMovesCount((c) => c + 1);
          }}
          className="w-full accent-[#1F3B60]"
        />
      </div>

      {/* Mirror Controls */}
      {scene.mirrors
        .filter((m) => m.enabled)
        .map((m) => (
          <div
            key={m.id}
            className="space-y-2 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-3"
          >
            <div className="flex items-center justify-between text-xs font-bold text-[#1F3B60]">
              <span>Sudut {m.label}</span>
              <span className="font-mono tabular-nums text-[#2B7A9B]">{m.angleDeg}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={180}
              step={5}
              value={m.angleDeg}
              onChange={(e) => updateMirrorAngle(m.id, parseInt(e.target.value, 10))}
              className="w-full accent-[#1F3B60]"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  updateMirrorAngle(m.id, Math.max(0, m.angleDeg - 5));
                }}
                className="min-h-[44px] rounded-lg border border-[#E2D3BC] bg-[#F5EAD8] text-xs font-bold text-[#1F3B60] hover:bg-white cursor-pointer"
              >
                Putar -5°
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  updateMirrorAngle(m.id, Math.min(180, m.angleDeg + 5));
                }}
                className="min-h-[44px] rounded-lg border border-[#E2D3BC] bg-[#F5EAD8] text-xs font-bold text-[#1F3B60] hover:bg-white cursor-pointer"
              >
                Putar +5°
              </button>
            </div>
          </div>
        ))}

      {/* Prism Toggle */}
      <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-1.5 text-xs sm:text-sm font-medium text-[#1F3B60]">
        <span className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#E09F2D]" />
          Prisma Kaca (Pelangi)
        </span>
        <input
          type="checkbox"
          checked={scene.prism.enabled}
          onChange={(e) => {
            sound.playPop();
            markMissionAttempt();
            setScene((prev) => ({
              ...prev,
              prism: { ...prev.prism, enabled: e.target.checked },
            }));
            setMovesCount((c) => c + 1);
          }}
          className="h-5 w-5 accent-[#1F3B60]"
        />
      </label>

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

  const canvasArea = (
    <div className="relative flex-1 flex flex-col lg:min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/80 px-4 py-2 text-xs sm:text-sm">
        <span className={`font-medium ${trace.hitCrystal ? 'text-[#1E6B49] font-bold' : 'text-[#1F3B60]'}`}>
          {trace.hitCrystal
            ? 'Tepat sasaran! Sinar cahaya berhasil menyalakan Kristal Target!'
            : 'Putar cermin atau aktifkan prisma agar sinar mengenai Kristal Target.'}
        </span>
        <span className="font-mono text-xs tabular-nums text-[#526785]">
          Pantulan: {trace.reflections.length}
        </span>
      </div>

      <div className="relative flex-1 min-h-[300px] lg:min-h-0 bg-[#152842] flex items-center justify-center p-2 sm:p-3">
        <svg
          viewBox={isCompact ? '20 40 580 305' : '0 0 680 380'}
          className="w-full h-full max-h-[540px]"
          aria-label="Meja optik sinar dan cermin"
        >
          {/* Walls */}
          {scene.walls.map((w, i) => (
            <line
              key={i}
              x1={w.x1}
              y1={w.y1}
              x2={w.x2}
              y2={w.y2}
              stroke="#526785"
              strokeWidth="16"
              strokeLinecap="round"
            />
          ))}

          {/* Traced Rays */}
          {trace.rays.map((r, i) => (
            <line
              key={i}
              x1={r.x1}
              y1={r.y1}
              x2={r.x2}
              y2={r.y2}
              stroke={r.color}
              strokeWidth={r.width}
              strokeLinecap="round"
            />
          ))}

          {/* Prism */}
          {scene.prism.enabled && (
            <g transform={`translate(${scene.prism.x}, ${scene.prism.y})`}>
              <polygon
                points="0,-32 30,26 -30,26"
                fill="#2B7A9B"
                fillOpacity="0.45"
                stroke="#FFFBF2"
                strokeWidth="2.5"
              />
              <text x="0" y="44" textAnchor="middle" fill="#F5EAD8" fontSize={isCompact ? 14 : 11} fontWeight="bold">
                Prisma
              </text>
            </g>
          )}

          {/* Mirrors */}
          {scene.mirrors
            .filter((m) => m.enabled)
            .map((m) => {
              const rad = (m.angleDeg * Math.PI) / 180;
              const dx = Math.cos(rad) * m.halfLength;
              const dy = Math.sin(rad) * m.halfLength;
              return (
                <g key={m.id}>
                  <line
                    x1={m.x - dx}
                    y1={m.y - dy}
                    x2={m.x + dx}
                    y2={m.y + dy}
                    stroke="#E2D3BC"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                  <line
                    x1={m.x - dx}
                    y1={m.y - dy}
                    x2={m.x + dx}
                    y2={m.y + dy}
                    stroke="#2B7A9B"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <circle cx={m.x} cy={m.y} r="5" fill="#FFC24F" />
                  <text x={m.x} y={m.y + 62} textAnchor="middle" fill="#F5EAD8" fontSize={isCompact ? 14 : 11} fontWeight="bold">
                    {m.label} ({m.angleDeg}°)
                  </text>
                </g>
              );
            })}

          {/* Reflection angle tags */}
          {trace.reflections.map((ref, idx) => (
            <g key={idx}>
              <circle cx={ref.x} cy={ref.y} r="5" fill="#FFC24F" />
              <rect
                x={ref.x + 12}
                y={ref.y - 26}
                width={isCompact ? 112 : 84}
                height={isCompact ? 24 : 20}
                rx="5"
                fill="#1F3B60"
                stroke="#2B7A9B"
                strokeWidth="1.2"
              />
              <text
                x={ref.x + (isCompact ? 68 : 54)}
                y={ref.y - 10}
                textAnchor="middle"
                fill="#F5EAD8"
                fontSize={isCompact ? 12.5 : 10}
                fontWeight="bold"
              >
                θi={ref.incidentDeg}° θr={ref.reflectedDeg}°
              </text>
            </g>
          ))}

          {/* Flashlight Source */}
          <g transform={`translate(${scene.sourceX - 36}, ${scene.sourceY - 14})`}>
            <rect x="0" y="0" width="44" height="28" rx="6" fill="#2B7A9B" stroke="#FFFBF2" strokeWidth="2" />
            <circle cx="44" cy="14" r="7" fill="#FFC24F" />
          </g>

          {/* Target Crystal */}
          <g transform={`translate(${scene.crystalX}, ${scene.crystalY})`}>
            {trace.hitCrystal && (
              <circle cx="0" cy="0" r="36" fill="#2E9B6B" opacity="0.35" />
            )}
            <polygon
              points="0,-24 22,0 0,24 -22,0"
              fill={trace.hitCrystal ? '#2E9B6B' : '#2B466B'}
              stroke="#FFFBF2"
              strokeWidth="2.5"
            />
            <text x="0" y="42" textAnchor="middle" fill="#F5EAD8" fontSize={isCompact ? 14 : 11} fontWeight="bold">
              Kristal
            </text>
          </g>
        </svg>
      </div>
    </div>
  );

  const bottomRack = (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-[#1F3B60]">
      <span className="inline-flex items-center gap-2">
        <Flashlight className="h-4 w-4 text-[#E09F2D]" />
        Hukum Pemantulan: Sudut Datang (θi) selalu sama dengan Sudut Pantul (θr)!
      </span>
      {mode === 'sandbox' && (
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setScene((prev) => ({
              ...prev,
              mirrors: prev.mirrors.map((m) =>
                m.id === 'm2' ? { ...m, enabled: !m.enabled } : m,
              ),
            }));
          }}
          className="min-h-[44px] rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-1.5 text-xs font-semibold hover:bg-white cursor-pointer"
        >
          {scene.mirrors[1].enabled ? 'Sembunyikan Cermin 2' : 'Tambah Cermin 2'}
        </button>
      )}
    </div>
  );

  return (
    <>
      <LabShell
        title="Teka-Teki Sinar & Cermin"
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
        hasNextMission={missionIdx < OPTICS_MISSIONS.length - 1}
        onRetry={() => loadMission(missionIdx)}
        onNextMission={() => {
          const next = missionIdx + 1;
          setMissionIdx(next);
          loadMission(next);
        }}
        isMuted={isMuted}
        predictionComparison={predictionComparison}
        attempts={getMissionAttempts?.('sinar-cermin', activeMission.id)}
        unlockedStickerTitle={unlockedStickerTitle}
        onOpenResultCard={
          onOpenResultCard
            ? () =>
                onOpenResultCard(
                  'sinar-cermin',
                  activeMission.title,
                  Math.max(wonStars ?? 0, getMissionStars('sinar-cermin', activeMission.id)),
                  getMissionAttempts?.('sinar-cermin', activeMission.id) ?? 1,
                )
            : undefined
        }
      />
    </>
  );
}
