import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPlus,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Scale,
  Star,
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
import { LabMode, ModuleId, ObservationRecord, SharedLabRoutingProps, SimSpeed } from '../../types/lab';
import { SeesawCanvasEngine } from './engine';
import { SEESAW_MISSIONS } from './missions';
import {
  calculatePulley,
  calculateTorque,
  evaluateSeesawMission,
  GRAVITY_PRESETS,
  GravityId,
  PlacedSeesawItem,
  SEESAW_ITEMS,
  SEESAW_SLOTS,
  SeesawItemType,
} from './physics';

interface JungkatJungkitLabProps extends SharedLabRoutingProps {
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

export function JungkatJungkitLab({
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
}: JungkatJungkitLabProps) {
  const safeInitialMissionIdx =
    typeof initialMissionIdx === 'number'
      ? Math.max(0, Math.min(SEESAW_MISSIONS.length - 1, initialMissionIdx))
      : 0;
  const [mode, setMode] = useState<LabMode>(initialMode ?? 'sandbox');
  const [subLab, setSubLab] = useState<'seesaw' | 'katrol'>(() =>
    initialMode === 'mission'
      ? SEESAW_MISSIONS[safeInitialMissionIdx].subLab ?? 'seesaw'
      : 'seesaw',
  );
  const [pulleyCount, setPulleyCount] = useState<1 | 2 | 3>(1);
  const [bucketLiftPct, setBucketLiftPct] = useState(0); // 0 = bottom of well, 100 = top
  const [pulleyMoves, setPulleyMoves] = useState(0);
  const [missionIdx, setMissionIdx] = useState(safeInitialMissionIdx);
  const [gravityId, setGravityId] = useState<GravityId>('earth');
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<SimSpeed>(1);
  const [showRuler, setShowRuler] = useState(true);
  const [showForces, setShowForces] = useState(false);

  const [items, setItems] = useState<PlacedSeesawItem[]>([]);
  const [selectedRackItem, setSelectedRackItem] = useState<SeesawItemType | null>(null);
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [movesCount, setMovesCount] = useState(0);

  const [liveAngleDeg, setLiveAngleDeg] = useState(0);
  const [holdRatio, setHoldRatio] = useState(0);
  const [showHintModal, setShowHintModal] = useState(false);
  const [wonStars, setWonStars] = useState<number | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [selectedGuess, setSelectedGuess] = useState<string | null>(null);
  const [unlockedStickerTitle, setUnlockedStickerTitle] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SeesawCanvasEngine | null>(null);
  const balanceHoldMsRef = useRef(0);
  const missionWonRef = useRef(false);
  const attemptRecordedRef = useRef(false);
  const lastUiSyncRef = useRef(0);

  const activeMission = SEESAW_MISSIONS[missionIdx];
  const gravity = GRAVITY_PRESETS[gravityId].g;
  const torqueSummary = useMemo(
    () => calculateTorque(items, gravity),
    [items, gravity],
  );
  const pulleySummary = useMemo(
    () => calculatePulley(12, pulleyCount, gravity),
    [pulleyCount, gravity],
  );
  const actualPredictionOutcome = useMemo(() => {
    if (subLab === 'katrol') {
      if (pulleyCount >= 2 && (pulleyMoves > 0 || bucketLiftPct > 0 || wonStars !== null)) {
        return activeMission.prediction?.answer ?? 'Makin Ringan';
      }
      return null;
    }
    if (movesCount === 0) return null;
    if (torqueSummary.isBalanced) return 'Seimbang (0°)';
    return torqueSummary.leftTorqueNm > torqueSummary.rightTorqueNm
      ? 'Miring ke Kiri'
      : 'Miring ke Kanan';
  }, [activeMission.prediction?.answer, bucketLiftPct, movesCount, pulleyCount, pulleyMoves, subLab, torqueSummary, wonStars]);

  const predictionComparison: PredictionComparison | null = useMemo(
    () => comparePrediction(selectedGuess, actualPredictionOutcome),
    [actualPredictionOutcome, selectedGuess],
  );

  const loadMission = useCallback(
    (idx: number) => {
      const mission = SEESAW_MISSIONS[idx];
      const nextSub = mission.subLab ?? 'seesaw';
      setSubLab(nextSub);
      setPulleyCount(1);
      setBucketLiftPct(0);
      setPulleyMoves(0);
      const seeded: PlacedSeesawItem[] = mission.initialObjects.map((obj, i) => ({
        id: `locked-${mission.id}-${i}`,
        type: obj.type,
        mass: obj.mass,
        position: obj.position,
        locked: obj.locked,
      }));
      setItems(seeded);
      setMovesCount(0);
      setSelectedRackItem(null);
      setSelectedGuess(null);
      setUnlockedStickerTitle(null);
      balanceHoldMsRef.current = 0;
      missionWonRef.current = false;
      attemptRecordedRef.current = false;
      setHoldRatio(0);
      setWonStars(null);
      setIsPlaying(true);
      engineRef.current?.resetBeam();
    },
    [],
  );

  useEffect(() => {
    if (initialMode === 'mission') {
      loadMission(safeInitialMissionIdx);
    }
    // Load initial teacher-mode mission once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markMissionAttempt = useCallback(() => {
    if (mode === 'mission' && !attemptRecordedRef.current) {
      attemptRecordedRef.current = true;
      onRecordAttempt?.('jungkat-jungkit', activeMission.id);
    }
  }, [activeMission.id, mode, onRecordAttempt]);

  const checkJustUnlockedSticker = useCallback(
    (missionId: string) => {
      if (getMissionStars('jungkat-jungkit', missionId) > 0) return null;
      const allOthersDone = SEESAW_MISSIONS.every(
        (m) => m.id === missionId || getMissionStars('jungkat-jungkit', m.id) > 0,
      );
      if (!allOthersDone) return null;
      return BOTI_STICKERS.find((s) => s.moduleId === 'jungkat-jungkit')?.title ?? null;
    },
    [getMissionStars],
  );

  const handleModeChange = (nextMode: LabMode) => {
    sound.playClick();
    setMode(nextMode);
    if (nextMode === 'mission') {
      loadMission(missionIdx);
    } else {
      setItems([]);
      setMovesCount(0);
      setPulleyCount(1);
      setBucketLiftPct(0);
      setSelectedRackItem(null);
      balanceHoldMsRef.current = 0;
      missionWonRef.current = false;
      setHoldRatio(0);
      setWonStars(null);
      engineRef.current?.resetBeam();
    }
  };

  const handleReset = () => {
    sound.playClick();
    if (mode === 'mission') {
      loadMission(missionIdx);
    } else {
      setItems([]);
      setMovesCount(0);
      setBucketLiftPct(0);
      setSelectedRackItem(null);
      engineRef.current?.resetBeam();
    }
  };

  const placeItemAtSlot = useCallback(
    (type: SeesawItemType, slot: number) => {
      const def = SEESAW_ITEMS[type];
      sound.playPop();
      setItems((prev) => {
        // Replace unlocked item if slot is already occupied by unlocked item, or prevent overwriting locked slot
        const lockedAtSlot = prev.find((it) => it.position === slot && it.locked);
        if (lockedAtSlot) {
          sound.playNudge();
          return prev;
        }
        const filtered = prev.filter((it) => it.position !== slot);
        return [
          ...filtered,
          {
            id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type,
            mass: def.mass,
            position: slot,
            locked: false,
          },
        ];
      });
      setMovesCount((c) => c + 1);
      setSelectedRackItem(null);
      markMissionAttempt();
    },
    [markMissionAttempt, sound],
  );

  const moveItemToSlot = useCallback(
    (itemId: string, newSlot: number) => {
      sound.playPop();
      setItems((prev) => {
        const lockedAtSlot = prev.find((it) => it.position === newSlot && it.locked);
        if (lockedAtSlot) {
          sound.playNudge();
          return prev;
        }
        return prev
          .filter((it) => it.id === itemId || it.position !== newSlot)
          .map((it) => (it.id === itemId ? { ...it, position: newSlot } : it));
      });
      setMovesCount((c) => c + 1);
      markMissionAttempt();
    },
    [markMissionAttempt, sound],
  );

  const removeItem = useCallback(
    (itemId: string) => {
      sound.playClick();
      setItems((prev) => prev.filter((it) => it.id !== itemId || it.locked));
    },
    [sound],
  );

  // Refs so Matter.js loop sees fresh callbacks without recreating canvas
  const stateRef = useRef({
    mode,
    activeMission,
    items,
    movesCount,
  });
  stateRef.current = { mode, activeMission, items, movesCount };

  const callbacksRef = useRef({
    placeItemAtSlot,
    moveItemToSlot,
    removeItem,
    sound,
    onRecordStars,
    markMissionAttempt,
    checkJustUnlockedSticker,
  });
  callbacksRef.current = {
    placeItemAtSlot,
    moveItemToSlot,
    removeItem,
    sound,
    onRecordStars,
    markMissionAttempt,
    checkJustUnlockedSticker,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new SeesawCanvasEngine(
      canvas,
      {
        items,
        gravity,
        gravityId,
        isPlaying,
        speed,
        showRuler,
        showForces,
        selectedRackItem,
        isMissionMode: mode === 'mission',
        balanceHoldRatio: 0,
        missionWon: false,
      },
      {
        onPlaceItem: (type, slot) => callbacksRef.current.placeItemAtSlot(type, slot),
        onMoveItem: (id, slot) => callbacksRef.current.moveItemToSlot(id, slot),
        onRemoveItem: (id) => callbacksRef.current.removeItem(id),
        onHoverSlotChange: (slot) => setHoveredSlot(slot),
        onFrameUpdate: (angleDeg, dtMs) => {
          const now = performance.now();
          const shouldSyncUi = now - lastUiSyncRef.current >= 160;
          if (shouldSyncUi) {
            lastUiSyncRef.current = now;
            setLiveAngleDeg((prev) =>
              Math.abs(prev - angleDeg) >= 0.2 ? Number(angleDeg.toFixed(1)) : prev,
            );
          }

          const snap = stateRef.current;
          if (
            snap.mode === 'mission' &&
            snap.activeMission.winCondition.type === 'balance' &&
            !missionWonRef.current &&
            dtMs > 0
          ) {
            const evalRes = evaluateSeesawMission(
              snap.activeMission,
              snap.items,
              angleDeg,
              balanceHoldMsRef.current,
              snap.movesCount,
            );
            if (evalRes.isWithinTolerance) {
              balanceHoldMsRef.current += dtMs;
              const updated = evaluateSeesawMission(
                snap.activeMission,
                snap.items,
                angleDeg,
                balanceHoldMsRef.current,
                snap.movesCount,
              );
              if (shouldSyncUi) {
                setHoldRatio(updated.progressRatio);
              }
              if (updated.completed) {
                missionWonRef.current = true;
                callbacksRef.current.markMissionAttempt();
                setUnlockedStickerTitle(
                  callbacksRef.current.checkJustUnlockedSticker(snap.activeMission.id),
                );
                setHoldRatio(1);
                setWonStars(updated.stars);
                callbacksRef.current.onRecordStars(
                  'jungkat-jungkit',
                  snap.activeMission.id,
                  updated.stars,
                );
                callbacksRef.current.sound.playChime();
              }
            } else if (balanceHoldMsRef.current > 0) {
              balanceHoldMsRef.current = 0;
              setHoldRatio(0);
            }
          }
        },
      },
    );

    engineRef.current = engine;
    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);
    const parentEl = canvas.parentElement;
    const ro =
      typeof ResizeObserver !== 'undefined' && parentEl
        ? new ResizeObserver(() => engine.resize())
        : null;
    if (ro && parentEl) ro.observe(parentEl);

    return () => {
      window.removeEventListener('resize', handleResize);
      ro?.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
    // Mount engine when seesaw canvas is visible
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subLab]);

  useEffect(() => {
    if (subLab === 'katrol') {
      return;
    }
    if (mode === 'mission' && activeMission.winCondition.type === 'pulley_lift') {
      return;
    }
  }, [subLab, mode, activeMission]);

  useEffect(() => {
    engineRef.current?.updateState({
      items,
      gravity,
      gravityId,
      isPlaying,
      speed,
      showRuler,
      showForces,
      selectedRackItem,
      isMissionMode: mode === 'mission',
      balanceHoldRatio: holdRatio,
      missionWon: wonStars !== null,
    });
  }, [
    items,
    gravity,
    gravityId,
    isPlaying,
    speed,
    showRuler,
    showForces,
    selectedRackItem,
    mode,
    holdRatio,
    wonStars,
  ]);

  const handleRecordObservation = () => {
    sound.playPop();
    if (subLab === 'katrol') {
      onAddObservation({
        moduleId: 'jungkat-jungkit',
        moduleLabel: 'Katrol Sumur',
        summary: `${pulleyCount} Katrol · Ember terangkat ${bucketLiftPct}%`,
        metrics: {
          'Berat Ember': `${pulleySummary.bucketWeightN.toFixed(1)} N`,
          'Gaya Tarik': `${pulleySummary.effortForceN.toFixed(1)} N`,
          'Keuntungan Mekanis': `${pulleySummary.mechanicalAdvantage}x`,
        },
      });
    } else {
      const statusText = torqueSummary.isBalanced ? 'Seimbang' : 'Miring';
      onAddObservation({
        moduleId: 'jungkat-jungkit',
        moduleLabel: 'Jungkat-Jungkit',
        summary: `${items.length} benda · ${statusText} (${liveAngleDeg.toFixed(1)}°)`,
        metrics: {
          Gravitasi: GRAVITY_PRESETS[gravityId].label,
          'Torsi Kiri': `${torqueSummary.leftTorqueNm.toFixed(1)} Nm`,
          'Torsi Kanan': `${torqueSummary.rightTorqueNm.toFixed(1)} Nm`,
        },
      });
    }
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleCanvasDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!engineRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const slot = engineRef.current.getSlotFromCanvasX(e.clientX - rect.left);
    setHoveredSlot(slot);
  };

  const handleCanvasDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const itemType = e.dataTransfer.getData('text/plain') as SeesawItemType;
    if (!itemType || !SEESAW_ITEMS[itemType] || !engineRef.current || !canvasRef.current) {
      setHoveredSlot(null);
      return;
    }
    const rect = canvasRef.current.getBoundingClientRect();
    const slot = engineRef.current.getSlotFromCanvasX(e.clientX - rect.left);
    setHoveredSlot(null);
    if (slot !== null) {
      placeItemAtSlot(itemType, slot);
    }
  };

  const availableRackTypes: SeesawItemType[] =
    mode === 'mission'
      ? activeMission.availableItems
      : ['kucing', 'semangka', 'beras', 'misteri'];

  const leftPanel = (
    <>
      {mode === 'mission' && (
        <MissionPanelCard
          moduleId="jungkat-jungkit"
          missions={SEESAW_MISSIONS}
          missionIdx={missionIdx}
          getStars={(id) => getMissionStars('jungkat-jungkit', id)}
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
                    'jungkat-jungkit',
                    activeMission.title,
                    getMissionStars('jungkat-jungkit', activeMission.id),
                    getMissionAttempts?.('jungkat-jungkit', activeMission.id) ?? 1,
                  )
              : undefined
          }
        />
      )}

      {/* Sub-Lab Switcher */}
      <div className="space-y-1.5">
        <span className="block font-display text-sm font-bold text-[#1F3B60]">
          Pilih Alat Praktikum
        </span>
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-1">
          <button
            type="button"
            disabled={mode === 'mission' && activeMission.subLab === 'katrol'}
            onClick={() => {
              sound.playClick();
              setSubLab('seesaw');
            }}
            aria-pressed={subLab === 'seesaw'}
            className={`min-h-[44px] rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
              subLab === 'seesaw'
                ? 'bg-[#1F3B60] text-[#F5EAD8]'
                : 'text-[#1F3B60] hover:bg-[#F5EAD8]'
            }`}
          >
            Jungkat-Jungkit
          </button>
          <button
            type="button"
            disabled={mode === 'mission' && activeMission.subLab !== 'katrol'}
            onClick={() => {
              sound.playClick();
              setSubLab('katrol');
            }}
            aria-pressed={subLab === 'katrol'}
            className={`min-h-[44px] rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
              subLab === 'katrol'
                ? 'bg-[#1F3B60] text-[#F5EAD8]'
                : 'text-[#1F3B60] hover:bg-[#F5EAD8]'
            }`}
          >
            Katrol Sumur
          </button>
        </div>
      </div>

      {subLab === 'seesaw' ? (
        <>
          {/* Toggles Alat Ukur */}
          <div className="space-y-2">
            <h2 className="font-display text-sm font-bold text-[#1F3B60]">
              Alat Bantu Ukur
            </h2>
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-2 text-sm font-medium text-[#1F3B60] hover:bg-white">
              <span className="flex items-center gap-2">
                <Ruler className="h-4 w-4 text-[#2B7A9B]" />
                Tampilkan Meteran
              </span>
              <input
                type="checkbox"
                checked={showRuler}
                onChange={(e) => {
                  sound.playClick();
                  setShowRuler(e.target.checked);
                }}
                className="h-4 w-4 accent-[#1F3B60]"
              />
            </label>
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-2 text-sm font-medium text-[#1F3B60] hover:bg-white">
              <span className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-[#E05A47]" />
                Tampilkan Gaya (N)
              </span>
              <input
                type="checkbox"
                checked={showForces}
                onChange={(e) => {
                  sound.playClick();
                  setShowForces(e.target.checked);
                }}
                className="h-4 w-4 accent-[#1F3B60]"
              />
            </label>
          </div>

          {/* Gravity Switcher */}
          <div className="space-y-2">
            <span className="block font-display text-sm font-bold text-[#1F3B60]">
              Gravitasi Planet
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['earth', 'moon'] as GravityId[]).map((gid) => (
                <button
                  key={gid}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setGravityId(gid);
                  }}
                  aria-pressed={gravityId === gid}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    gravityId === gid
                      ? 'border-[#152842] bg-[#1F3B60] text-[#F5EAD8] shadow-[0_2px_0_0_#152842]'
                      : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
                  }`}
                >
                  {gid === 'earth' ? 'Bumi (9.8)' : 'Bulan (1.6)'}
                </button>
              ))}
            </div>
          </div>

          {/* Simulation Controls */}
          <div className="space-y-2">
            <span className="block font-display text-sm font-bold text-[#1F3B60]">
              Kontrol Simulasi
            </span>
            <div className="grid grid-cols-2 gap-2">
              <TactileButton
                variant={isPlaying ? 'neutral' : 'primary'}
                size="sm"
                onClick={() => {
                  sound.playClick();
                  setIsPlaying((p) => !p);
                }}
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? 'Jeda' : 'Play'}
              </TactileButton>
              <TactileButton variant="danger" size="sm" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" />
                Reset
              </TactileButton>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSpeed(1);
                }}
                aria-pressed={speed === 1}
                className={`min-h-[44px] rounded-xl border px-2 py-1.5 text-xs font-semibold cursor-pointer ${
                  speed === 1
                    ? 'border-[#E09F2D] bg-[#FFC24F] text-[#1F3B60] shadow-[0_2px_0_0_#E09F2D]'
                    : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
                }`}
              >
                Normal (1x)
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSpeed(0.4);
                }}
                aria-pressed={speed === 0.4}
                className={`min-h-[44px] rounded-xl border px-2 py-1.5 text-xs font-semibold cursor-pointer ${
                  speed === 0.4
                    ? 'border-[#E09F2D] bg-[#FFC24F] text-[#1F3B60] shadow-[0_2px_0_0_#E09F2D]'
                    : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
                }`}
              >
                Gerak Lambat
              </button>
            </div>
          </div>

          {/* Live Numeric Summary & Record Data */}
          <div className="mt-auto space-y-2.5 border-t border-[#E2D3BC] pt-3">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#FFFBF2] p-2.5 text-xs border border-[#E2D3BC] text-[#1F3B60]">
              <div>
                <span className="text-[#526785] block">Sudut Papan</span>
                <span className="font-mono font-semibold tabular-nums text-[#1F3B60]">
                  {liveAngleDeg.toFixed(1)}°
                </span>
              </div>
              <div>
                <span className="text-[#526785] block">Total Massa</span>
                <span className="font-mono font-semibold tabular-nums text-[#1F3B60]">
                  {torqueSummary.totalMassKg} kg
                </span>
              </div>
            </div>

            <TactileButton
              variant="data"
              size="sm"
              onClick={handleRecordObservation}
              className="w-full"
            >
              <ClipboardPlus className="h-4 w-4" />
              {savedToast ? 'Tersimpan di Catatan!' : 'Catat Data'}
            </TactileButton>
          </div>
        </>
      ) : (
        <>
          {/* Katrol Sumur Controls */}
          <div className="space-y-2">
            <span className="block font-display text-sm font-bold text-[#1F3B60]">
              Jumlah Katrol
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => {
                    sound.playPop();
                    setPulleyCount(cnt);
                    setPulleyMoves((m) => m + 1);
                  }}
                  aria-pressed={pulleyCount === cnt}
                  className={`min-h-[44px] rounded-xl border px-2 py-1.5 text-xs font-bold cursor-pointer ${
                    pulleyCount === cnt
                      ? 'border-[#E09F2D] bg-[#FFC24F] text-[#1F3B60] shadow-[0_2px_0_0_#E09F2D]'
                      : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
                  }`}
                >
                  {cnt} Katrol
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-3 text-xs text-[#1F3B60]">
            <div className="flex justify-between">
              <span className="text-[#526785]">Berat Ember (W)</span>
              <span className="font-mono font-bold tabular-nums">
                {pulleySummary.bucketWeightN.toFixed(1)} N
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#526785]">Gaya Tarik (F)</span>
              <span className="font-mono font-bold tabular-nums text-[#2E9B6B]">
                {pulleySummary.effortForceN.toFixed(1)} N
              </span>
            </div>
            <div className="flex justify-between border-t border-[#E2D3BC] pt-1.5">
              <span className="text-[#526785]">Keuntungan Mekanis</span>
              <span className="font-mono font-bold tabular-nums text-[#2B7A9B]">
                {pulleySummary.mechanicalAdvantage}x lebih ringan
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <TactileButton
              variant="success"
              size="sm"
              className="w-full"
              onClick={() => {
                sound.playPop();
                markMissionAttempt();
                setBucketLiftPct(100);
                setPulleyMoves((m) => m + 1);
                if (
                  mode === 'mission' &&
                  activeMission.winCondition.type === 'pulley_lift' &&
                  pulleyCount >= (activeMission.winCondition.minPulleys ?? 2) &&
                  !missionWonRef.current
                ) {
                  missionWonRef.current = true;
                  setUnlockedStickerTitle(checkJustUnlockedSticker(activeMission.id));
                  const stars = pulleyMoves <= 2 ? 3 : pulleyMoves <= 4 ? 2 : 1;
                  setWonStars(stars);
                  onRecordStars('jungkat-jungkit', activeMission.id, stars);
                  sound.playChime();
                }
              }}
            >
              Angkat Ember ke Atas
            </TactileButton>
            <TactileButton variant="danger" size="sm" className="w-full" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" />
              Turunkan Ember
            </TactileButton>
          </div>

          <div className="mt-auto space-y-2 border-t border-[#E2D3BC] pt-3">
            <TactileButton
              variant="data"
              size="sm"
              onClick={handleRecordObservation}
              className="w-full"
            >
              <ClipboardPlus className="h-4 w-4" />
              {savedToast ? 'Tersimpan di Catatan!' : 'Catat Data'}
            </TactileButton>
          </div>
        </>
      )}
    </>
  );

  const canvasArea =
    subLab === 'katrol' ? (
      <div className="relative flex-1 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/70 px-4 py-2 text-xs sm:text-sm">
          <span className="font-medium text-[#1F3B60]">
            {pulleyCount === 1
              ? '1 Katrol Tetap mengubah arah tarikan, tetapi gaya tarik tetap sama berat dengan beban.'
              : `Dengan ${pulleyCount} katrol, gaya tarik menjadi ${pulleySummary.effortForceN.toFixed(1)} N (${pulleyCount}x lebih ringan)!`}
          </span>
          <span className="font-mono text-xs tabular-nums text-[#526785]">
            Tinggi Ember: {bucketLiftPct}%
          </span>
        </div>
        <div className="relative flex-1 min-h-[240px] sm:min-h-[340px] flex items-center justify-center bg-gradient-to-b from-[#FFFBF2] to-[#F5EAD8]/70 px-3 py-2">
          <svg
            viewBox="0 0 640 360"
            className="w-full h-full max-h-[540px]"
            aria-label="Simulasi katrol sumur"
          >
            {/* Ground & Well */}
            <rect x="24" y="295" width="592" height="44" rx="12" fill="#E2D3BC" stroke="#D5C2A3" strokeWidth="1.5" />
            <rect x="230" y="235" width="140" height="75" rx="6" fill="#526785" stroke="#1F3B60" strokeWidth="3" />
            <rect x="242" y="242" width="116" height="60" fill="#2B7A9B" opacity="0.5" />
            {/* Support Beam */}
            <rect x="195" y="28" width="210" height="16" rx="5" fill="#92400E" stroke="#1F3B60" strokeWidth="2.5" />
            <rect x="208" y="44" width="14" height="251" fill="#B45309" stroke="#1F3B60" strokeWidth="2" />
            <rect x="378" y="44" width="14" height="251" fill="#B45309" stroke="#1F3B60" strokeWidth="2" />

            {/* Ropes based on pulleyCount */}
            {(() => {
              const bucketY = 235 - (bucketLiftPct / 100) * 110;
              return (
                <>
                  {/* Top pulley */}
                  <circle cx="300" cy="68" r="22" fill="#FFC24F" stroke="#1F3B60" strokeWidth="3" />
                  <circle cx="300" cy="68" r="6" fill="#1F3B60" />

                  {/* Second / third pulleys if selected */}
                  {pulleyCount >= 2 && (
                    <>
                      <circle cx="300" cy={bucketY - 26} r="18" fill="#2B7A9B" stroke="#1F3B60" strokeWidth="3" />
                      <circle cx="300" cy={bucketY - 26} r="5" fill="#FFFBF2" />
                      <line x1="282" y1="68" x2="282" y2={bucketY - 26} stroke="#92400E" strokeWidth="3.5" />
                    </>
                  )}
                  {pulleyCount === 3 && (
                    <>
                      <circle cx="342" cy="88" r="15" fill="#2E9B6B" stroke="#1F3B60" strokeWidth="2.5" />
                      <circle cx="342" cy="88" r="4" fill="#FFFBF2" />
                      <line x1="342" y1="88" x2="318" y2={bucketY - 26} stroke="#92400E" strokeWidth="3.5" />
                    </>
                  )}

                  {/* Main Lifting Rope */}
                  <line x1="300" y1="68" x2="300" y2={bucketY} stroke="#92400E" strokeWidth="4" />
                  {/* Effort rope pulled to right */}
                  <line x1="322" y1="68" x2="455" y2="210" stroke="#E05A47" strokeWidth="4" strokeDasharray={bucketLiftPct > 0 ? '0' : '6 4'} />
                  <polygon points="459,215 446,210 456,200" fill="#E05A47" />
                  <rect x="440" y="132" width="142" height="44" rx="10" fill="#FFFBF2" stroke="#E05A47" strokeWidth="2" />
                  <text x="511" y="152" textAnchor="middle" fill="#1F3B60" fontSize="12" fontWeight="bold">
                    Gaya Tarik: {pulleySummary.effortForceN.toFixed(1)} N
                  </text>
                  <text x="511" y="168" textAnchor="middle" fill="#526785" fontSize="11">
                    ({pulleyCount} katrol aktif)
                  </text>

                  {/* Water Bucket */}
                  <g transform={`translate(274, ${bucketY})`}>
                    <path d="M4 0 H48 L43 44 H9 Z" fill="#2B7A9B" stroke="#1F3B60" strokeWidth="3" />
                    <rect x="10" y="12" width="32" height="16" rx="4" fill="#FFFBF2" />
                    <text x="26" y="24" textAnchor="middle" fill="#1F3B60" fontSize="10" fontWeight="bold">
                      12 kg
                    </text>
                  </g>
                </>
              );
            })()}
          </svg>
        </div>
      </div>
    ) : (
    <div
      className="relative flex-1 min-h-0 flex flex-col"
      onDragOver={handleCanvasDragOver}
      onDrop={handleCanvasDrop}
    >
      {/* Top Status Banner inside canvas */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/70 px-4 py-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2 font-medium text-[#1F3B60]">
          {torqueSummary.isBalanced ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E6B49]">
              <CheckCircle2 className="h-4 w-4 text-[#2E9B6B]" />
              {torqueSummary.coachingMessage}
            </span>
          ) : (
            <span className="text-[#1F3B60]">{torqueSummary.coachingMessage}</span>
          )}
        </div>
        <span className="font-mono text-xs tabular-nums text-[#526785]">
          Kiri: {torqueSummary.leftTorqueNm.toFixed(0)} Nm · Kanan:{' '}
          {torqueSummary.rightTorqueNm.toFixed(0)} Nm
        </span>
      </div>

      {/* Main Physics Canvas */}
      <div className="relative flex-1 min-h-[260px] lg:min-h-0">
        <canvas
          ref={canvasRef}
          data-testid="seesaw-canvas"
          className="block h-full w-full touch-none cursor-grab active:cursor-grabbing"
          aria-label="Simulasi papan jungkat-jungkit"
        />

        {/* Quick accessible slot bar when an item from rack is selected */}
        {selectedRackItem && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border-2 border-[#1F3B60] bg-[#FFFBF2]/95 px-3 py-2 shadow-md max-w-[95%]">
            <span className="text-xs font-semibold text-[#1F3B60] mr-1">
              Taruh {SEESAW_ITEMS[selectedRackItem].label} di:
            </span>
            {SEESAW_SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => placeItemAtSlot(selectedRackItem, slot)}
                className="min-h-[44px] min-w-[44px] rounded-lg border border-[#E2D3BC] bg-white px-2.5 text-xs font-mono font-semibold text-[#1F3B60] hover:border-[#1F3B60] hover:bg-[#F5EAD8] cursor-pointer"
              >
                {slot > 0 ? `+${slot}m` : `${slot}m`}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const bottomRack =
    subLab === 'katrol' ? (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-display text-sm font-bold text-[#1F3B60]">
          Pilih 1, 2, atau 3 katrol di panel kiri, lalu tekan Angkat Ember ke Atas!
        </span>
      </div>
    ) : (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="font-display text-sm font-bold text-[#1F3B60] mr-1">
          Rak Benda (Seret atau Klik):
        </span>
        {availableRackTypes.map((type) => {
          const def = SEESAW_ITEMS[type];
          const isSelected = selectedRackItem === type;
          return (
            <button
              key={type}
              type="button"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', type);
                sound.playPop();
              }}
              onClick={() => {
                sound.playClick();
                setSelectedRackItem((prev) => (prev === type ? null : type));
              }}
              aria-pressed={isSelected}
              className={`tactile-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold cursor-pointer ${
                isSelected
                  ? 'border-[#E09F2D] bg-[#FFC24F]/25 text-[#1F3B60] ring-2 ring-[#FFC24F]'
                  : 'border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] shadow-[0_2px_0_0_#D2BFA3] hover:bg-white'
              }`}
            >
              <span
                className="inline-block h-3.5 w-3.5 rounded-sm border border-black/15"
                style={{ backgroundColor: def.color }}
                aria-hidden="true"
              />
              <span>{def.label}</span>
              <span className="font-mono text-xs tabular-nums text-[#526785]">
                {def.hideMassLabel ? '? kg' : `${def.mass} kg`}
              </span>
            </button>
          );
        })}
      </div>

      {items.some((it) => !it.locked) && (
        <TactileButton
          variant="neutral"
          size="sm"
          onClick={() => {
            sound.playClick();
            setItems((prev) => prev.filter((it) => it.locked));
          }}
        >
          <Trash2 className="h-4 w-4 text-[#E05A47]" />
          Bersihkan Benda
        </TactileButton>
      )}
    </div>
  );

  return (
    <>
      <LabShell
        title="Lab Jungkat-Jungkit & Keseimbangan"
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
        <p className="text-sm leading-relaxed text-[#1F3B60]">
          {activeMission.hint}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#526785]">
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-[#FFC24F] text-[#E09F2D]" />
            Selesaikan dengan langkah sedikit untuk 3 bintang
          </span>
          <div className="flex items-center gap-2">
            <SpeakButton text={activeMission.hint} isMuted={isMuted} />
            <TactileButton
              variant="primary"
              size="sm"
              onClick={() => setShowHintModal(false)}
            >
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
        hasNextMission={missionIdx < SEESAW_MISSIONS.length - 1}
        onRetry={() => loadMission(missionIdx)}
        onNextMission={() => {
          const next = missionIdx + 1;
          setMissionIdx(next);
          loadMission(next);
        }}
        isMuted={isMuted}
        predictionComparison={predictionComparison}
        attempts={getMissionAttempts?.('jungkat-jungkit', activeMission.id)}
        unlockedStickerTitle={unlockedStickerTitle}
        onOpenResultCard={
          onOpenResultCard
            ? () =>
                onOpenResultCard(
                  'jungkat-jungkit',
                  activeMission.title,
                  Math.max(wonStars ?? 0, getMissionStars('jungkat-jungkit', activeMission.id)),
                  getMissionAttempts?.('jungkat-jungkit', activeMission.id) ?? 1,
                )
            : undefined
        }
      />
    </>
  );
}
