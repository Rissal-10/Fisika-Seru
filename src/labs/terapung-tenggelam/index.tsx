import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ClipboardPlus,
  Droplets,
  Pause,
  Play,
  RotateCcw,
  Ruler,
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
import { TankCanvasEngine } from './engine';
import { TANK_MISSIONS } from './missions';
import {
  BASE_TANK_VOLUME_L,
  evaluateTankMission,
  LiquidId,
  LIQUIDS,
  TANK_ITEMS,
  TankItemType,
  TankObjectInstance,
} from './physics';

interface TerapungTenggelamLabProps extends SharedLabRoutingProps {
  onBack: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  sound: {
    playClick: () => void;
    playPop: () => void;
    playSplash: () => void;
    playChime: () => void;
    playNudge: () => void;
  };
  getMissionStars: (moduleId: ModuleId, missionId: string) => number;
  onRecordStars: (moduleId: ModuleId, missionId: string, stars: number) => void;
  observationCount: number;
  onAddObservation: (record: Omit<ObservationRecord, 'id' | 'timestamp'>) => void;
  onOpenObservations: () => void;
}

export function TerapungTenggelamLab({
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
}: TerapungTenggelamLabProps) {
  const safeInitialMissionIdx =
    typeof initialMissionIdx === 'number'
      ? Math.max(0, Math.min(TANK_MISSIONS.length - 1, initialMissionIdx))
      : 0;
  const [mode, setMode] = useState<LabMode>(initialMode ?? 'sandbox');
  const [missionIdx, setMissionIdx] = useState(safeInitialMissionIdx);
  const [liquidId, setLiquidId] = useState<LiquidId>('air');
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<SimSpeed>(1);
  const [showReadouts, setShowReadouts] = useState(true);
  const [showForces, setShowForces] = useState(false);

  const [customMassKg, setCustomMassKg] = useState(4.0);
  const [customVolumeL, setCustomVolumeL] = useState(4.0);
  const [clayShape, setClayShape] = useState<'bola' | 'perahu'>('bola');
  const [items, setItems] = useState<TankObjectInstance[]>([]);
  const [waterLevelL, setWaterLevelL] = useState(BASE_TANK_VOLUME_L);

  const [movesCount, setMovesCount] = useState(0);
  const [holdRatio, setHoldRatio] = useState(0);
  const [missionFeedback, setMissionFeedback] = useState('');
  const [showHintModal, setShowHintModal] = useState(false);
  const [wonStars, setWonStars] = useState<number | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [selectedGuess, setSelectedGuess] = useState<string | null>(null);
  const [unlockedStickerTitle, setUnlockedStickerTitle] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<TankCanvasEngine | null>(null);
  const holdMsRef = useRef(0);
  const missionWonRef = useRef(false);
  const attemptRecordedRef = useRef(false);
  const lastUiSyncRef = useRef(0);

  const activeMission = TANK_MISSIONS[missionIdx];
  const liquid = LIQUIDS[liquidId];
  const customDensity = useMemo(
    () => customMassKg / Math.max(0.5, customVolumeL),
    [customMassKg, customVolumeL],
  );
  const actualPredictionOutcome = useMemo(() => {
    if (activeMission.winType === 'target_level_25') {
      return movesCount > 0 && items.length > 0 ? 'Naik' : null;
    }
    if (activeMission.winType === 'neutral_custom') {
      if (wonStars !== null || Math.abs(customDensity - liquid.density) <= 0.04) {
        return 'Melayang di Tengah';
      }
      return null;
    }
    if (activeMission.winType === 'float_plastisin') {
      return clayShape === 'perahu' || wonStars !== null ? 'Terapung' : null;
    }
    if (movesCount === 0 || items.length === 0) return null;
    const focusItem = items[items.length - 1];
    const density = focusItem.massKg / Math.max(0.1, focusItem.volumeL);
    return density <= liquid.density ? 'Terapung' : 'Tenggelam';
  }, [activeMission.winType, clayShape, customDensity, items, liquid.density, movesCount, wonStars]);
  const predictionComparison: PredictionComparison | null = useMemo(
    () => comparePrediction(selectedGuess, actualPredictionOutcome),
    [actualPredictionOutcome, selectedGuess],
  );

  const loadMission = useCallback((idx: number) => {
    const mission = TANK_MISSIONS[idx];
    setLiquidId(mission.initialLiquid);
    const seeded: TankObjectInstance[] = mission.initialItems.map((it, i) => ({
      id: `tank-locked-${mission.id}-${i}`,
      type: it.type,
      label: TANK_ITEMS[it.type].label,
      massKg: it.massKg,
      volumeL: it.volumeL,
      locked: it.locked,
      submergedFraction: 0,
    }));
    if (mission.winType === 'neutral_custom' && mission.initialItems[0]) {
      setCustomMassKg(mission.initialItems[0].massKg);
      setCustomVolumeL(mission.initialItems[0].volumeL);
    }
    engineRef.current?.resetTank();
    setClayShape('bola');
    setItems(seeded);
    setWaterLevelL(BASE_TANK_VOLUME_L);
    setMovesCount(0);
    setSelectedGuess(null);
    setUnlockedStickerTitle(null);
    holdMsRef.current = 0;
    missionWonRef.current = false;
    attemptRecordedRef.current = false;
    setHoldRatio(0);
    setWonStars(null);
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    if (initialMode === 'mission') {
      loadMission(safeInitialMissionIdx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markMissionAttempt = useCallback(() => {
    if (mode === 'mission' && !attemptRecordedRef.current) {
      attemptRecordedRef.current = true;
      onRecordAttempt?.('terapung-tenggelam', activeMission.id);
    }
  }, [activeMission.id, mode, onRecordAttempt]);

  const checkJustUnlockedSticker = useCallback(
    (missionId: string) => {
      if (getMissionStars('terapung-tenggelam', missionId) > 0) return null;
      const allOthersDone = TANK_MISSIONS.every(
        (m) => m.id === missionId || getMissionStars('terapung-tenggelam', m.id) > 0,
      );
      if (!allOthersDone) return null;
      return BOTI_STICKERS.find((s) => s.moduleId === 'terapung-tenggelam')?.title ?? null;
    },
    [getMissionStars],
  );

  const handleModeChange = (nextMode: LabMode) => {
    sound.playClick();
    setMode(nextMode);
    if (nextMode === 'mission') {
      loadMission(missionIdx);
    } else {
      engineRef.current?.resetTank();
      setLiquidId('air');
      setItems([]);
      setWaterLevelL(BASE_TANK_VOLUME_L);
      setMovesCount(0);
      holdMsRef.current = 0;
      missionWonRef.current = false;
      setHoldRatio(0);
      setWonStars(null);
    }
  };

  const handleReset = () => {
    sound.playClick();
    if (mode === 'mission') {
      loadMission(missionIdx);
    } else {
      engineRef.current?.resetTank();
      setItems([]);
      setWaterLevelL(BASE_TANK_VOLUME_L);
      setMovesCount(0);
    }
  };

  const dropItemIntoTank = useCallback(
    (type: TankItemType) => {
      sound.playPop();
      const def = TANK_ITEMS[type];
      const massKg = type === 'kustom' ? customMassKg : def.defaultMassKg;
      const volumeL =
        type === 'kustom'
          ? customVolumeL
          : type === 'plastisin'
            ? clayShape === 'perahu'
              ? 5.0
              : 2.0
            : def.defaultVolumeL;

      setItems((prev) => {
        // Keep max 5 objects in tank so canvas remains clean and responsive
        const base = prev.length >= 5 ? prev.slice(1) : prev;
        return [
          ...base,
          {
            id: `tank-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type,
            label: def.label,
            massKg,
            volumeL,
            locked: false,
            submergedFraction: 0,
          },
        ];
      });
      setMovesCount((c) => c + 1);
      markMissionAttempt();
    },
    [clayShape, customMassKg, customVolumeL, markMissionAttempt, sound],
  );

  // Sync plastisin shape live with any plastisin objects in the tank
  useEffect(() => {
    const targetVol = clayShape === 'perahu' ? 5.0 : 2.0;
    setItems((prev) => {
      let changed = false;
      const next = prev.map((it) => {
        if (it.type === 'plastisin' && it.volumeL !== targetVol) {
          changed = true;
          return { ...it, volumeL: targetVol };
        }
        return it;
      });
      return changed ? next : prev;
    });
  }, [clayShape]);

  // Sync custom sliders live with any custom objects in the tank
  useEffect(() => {
    setItems((prev) => {
      let changed = false;
      const next = prev.map((it) => {
        if (it.type === 'kustom' && (it.massKg !== customMassKg || it.volumeL !== customVolumeL)) {
          changed = true;
          return { ...it, massKg: customMassKg, volumeL: customVolumeL };
        }
        return it;
      });
      return changed ? next : prev;
    });
  }, [customMassKg, customVolumeL]);

  const stateRef = useRef({
    mode,
    activeMission,
    liquidId,
    movesCount,
  });
  stateRef.current = { mode, activeMission, liquidId, movesCount };

  const callbacksRef = useRef({
    sound,
    onRecordStars,
    markMissionAttempt,
    checkJustUnlockedSticker,
  });
  callbacksRef.current = {
    sound,
    onRecordStars,
    markMissionAttempt,
    checkJustUnlockedSticker,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new TankCanvasEngine(
      canvas,
      {
        items,
        liquidId,
        isPlaying,
        speed,
        showReadouts,
        showForces,
        isMissionMode: mode === 'mission',
        holdRatio: 0,
        missionWon: false,
      },
      {
        onSplash: () => callbacksRef.current.sound.playSplash(),
        onRemoveItem: (id) => {
          callbacksRef.current.sound.playClick();
          setItems((prev) => prev.filter((it) => it.id !== id || it.locked));
        },
        onWaterLevelUpdate: (levelL, updatedItems, dtMs) => {
          const now = performance.now();
          const shouldSyncUi = now - lastUiSyncRef.current >= 160;
          if (shouldSyncUi) {
            lastUiSyncRef.current = now;
            setWaterLevelL((prev) =>
              Math.abs(prev - levelL) >= 0.1 ? Number(levelL.toFixed(1)) : prev,
            );
          }

          const snap = stateRef.current;
          if (snap.mode === 'mission' && !missionWonRef.current && dtMs > 0) {
            const evalRes = evaluateTankMission(
              snap.activeMission,
              updatedItems,
              snap.liquidId,
              levelL,
              holdMsRef.current,
              snap.movesCount,
            );
            if (shouldSyncUi) {
              setMissionFeedback((prev) =>
                prev !== evalRes.feedbackText ? evalRes.feedbackText : prev,
              );
            }
            if (evalRes.conditionMet) {
              holdMsRef.current += dtMs;
              const updated = evaluateTankMission(
                snap.activeMission,
                updatedItems,
                snap.liquidId,
                levelL,
                holdMsRef.current,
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
                  'terapung-tenggelam',
                  snap.activeMission.id,
                  updated.stars,
                );
                callbacksRef.current.sound.playChime();
              }
            } else if (holdMsRef.current > 0) {
              holdMsRef.current = 0;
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
    // Mount engine once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.updateState({
      items,
      liquidId,
      isPlaying,
      speed,
      showReadouts,
      showForces,
      isMissionMode: mode === 'mission',
      holdRatio,
      missionWon: wonStars !== null,
    });
  }, [
    items,
    liquidId,
    isPlaying,
    speed,
    showReadouts,
    showForces,
    mode,
    holdRatio,
    wonStars,
  ]);

  const handleRecordObservation = () => {
    sound.playPop();
    const displaced = Math.max(0, waterLevelL - BASE_TANK_VOLUME_L);
    const names = items.map((it) => it.label).join(', ') || 'Tangki kosong';
    onAddObservation({
      moduleId: 'terapung-tenggelam',
      moduleLabel: 'Terapung & Tenggelam',
      summary: `${names} di ${liquid.label}`,
      metrics: {
        'Massa Jenis Cairan': `${liquid.density.toFixed(2)} kg/L`,
        'Tinggi Air': `${waterLevelL.toFixed(1)} L`,
        'Air Terdesak': `+${displaced.toFixed(1)} L`,
      },
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const canSwitchLiquid = mode === 'sandbox' || activeMission.allowLiquidSwitch;
  const canUseCustomSliders = mode === 'sandbox' || activeMission.allowCustomSliders;
  const availableRackItems: TankItemType[] =
    mode === 'mission'
      ? activeMission.availableItems
      : ['kayu', 'es', 'batu', 'besi', 'plastisin', 'kustom'];
  const showPlastisinToggle =
    availableRackItems.includes('plastisin') || items.some((it) => it.type === 'plastisin');

  const handleCanvasDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const itemType = e.dataTransfer.getData('text/plain') as TankItemType;
    if (itemType && TANK_ITEMS[itemType]) {
      dropItemIntoTank(itemType);
    }
  };

  const leftPanel = (
    <>
      {mode === 'mission' && (
        <MissionPanelCard
          moduleId="terapung-tenggelam"
          missions={TANK_MISSIONS}
          missionIdx={missionIdx}
          getStars={(id) => getMissionStars('terapung-tenggelam', id)}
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
                    'terapung-tenggelam',
                    activeMission.title,
                    getMissionStars('terapung-tenggelam', activeMission.id),
                    getMissionAttempts?.('terapung-tenggelam', activeMission.id) ?? 1,
                  )
              : undefined
          }
        />
      )}

      {/* Liquid Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-display text-sm font-bold text-[#1F3B60]">
            Jenis Cairan
          </span>
          <span className="font-mono text-xs tabular-nums text-[#526785]">
            ρ = {liquid.density.toFixed(2)} kg/L
          </span>
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {(['air', 'minyak', 'air_garam'] as LiquidId[]).map((lid) => {
            const def = LIQUIDS[lid];
            const active = liquidId === lid;
            return (
              <button
                key={lid}
                type="button"
                disabled={!canSwitchLiquid}
                onClick={() => {
                  sound.playClick();
                  setLiquidId(lid);
                  setMovesCount((c) => c + 1);
                }}
                aria-pressed={active}
                className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  active
                    ? 'border-[#E09F2D] bg-[#FFFBF2] text-[#1F3B60] ring-2 ring-[#FFC24F]'
                    : 'border-[#E2D3BC] bg-[#FFFBF2]/75 text-[#1F3B60] hover:bg-[#FFFBF2]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Droplets className="h-3.5 w-3.5" style={{ color: def.surfaceColor }} />
                  {def.label}
                </span>
                <span className="font-mono tabular-nums text-[#526785]">
                  {def.density.toFixed(2)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Mass / Volume Sliders */}
      {canUseCustomSliders && (
        <div className="space-y-2.5 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-3 text-[#1F3B60]">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-bold text-[#1F3B60]">
              Atur Benda Kustom
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#2B7A9B]">
              ρ = {customDensity.toFixed(2)} kg/L
            </span>
          </div>

          <label className="block text-xs text-[#526785]">
            <div className="flex justify-between font-medium text-[#1F3B60]">
              <span>Massa (kg)</span>
              <span className="font-mono tabular-nums">{customMassKg.toFixed(1)} kg</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={10.0}
              step={0.5}
              value={customMassKg}
              onChange={(e) => {
                setCustomMassKg(parseFloat(e.target.value));
                setMovesCount((c) => c + 1);
              }}
              className="mt-1 w-full accent-[#1F3B60]"
            />
          </label>

          <label className="block text-xs text-[#526785]">
            <div className="flex justify-between font-medium text-[#1F3B60]">
              <span>Volume (L)</span>
              <span className="font-mono tabular-nums">{customVolumeL.toFixed(1)} L</span>
            </div>
            <input
              type="range"
              min={1.0}
              max={10.0}
              step={0.5}
              value={customVolumeL}
              onChange={(e) => {
                setCustomVolumeL(parseFloat(e.target.value));
                setMovesCount((c) => c + 1);
              }}
              className="mt-1 w-full accent-[#1F3B60]"
            />
          </label>
        </div>
      )}

      {/* Plastisin Bola vs Perahu Toggle */}
      {showPlastisinToggle && (
        <div className="space-y-1.5 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] p-3 text-[#1F3B60]">
          <span className="block font-display text-xs font-bold text-[#1F3B60]">
            Bentuk Plastisin (3,2 kg)
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setClayShape('bola');
                setMovesCount((c) => c + 1);
              }}
              aria-pressed={clayShape === 'bola'}
              className={`min-h-[44px] rounded-lg border px-2 py-1.5 text-xs font-semibold cursor-pointer ${
                clayShape === 'bola'
                  ? 'border-[#E09F2D] bg-[#FFC24F] text-[#1F3B60]'
                  : 'border-[#E2D3BC] bg-[#F5EAD8] text-[#1F3B60] hover:bg-white'
              }`}
            >
              Bola Padat (2 L)
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setClayShape('perahu');
                setMovesCount((c) => c + 1);
              }}
              aria-pressed={clayShape === 'perahu'}
              className={`min-h-[44px] rounded-lg border px-2 py-1.5 text-xs font-semibold cursor-pointer ${
                clayShape === 'perahu'
                  ? 'border-[#E09F2D] bg-[#FFC24F] text-[#1F3B60]'
                  : 'border-[#E2D3BC] bg-[#F5EAD8] text-[#1F3B60] hover:bg-white'
              }`}
            >
              Perahu (5 L)
            </button>
          </div>
        </div>
      )}

      {/* Alat Bantu Toggles */}
      <div className="space-y-2">
        <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-1.5 text-xs sm:text-sm font-medium text-[#1F3B60] hover:bg-white">
          <span className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-[#2B7A9B]" />
            Tampilkan Massa & Volume
          </span>
          <input
            type="checkbox"
            checked={showReadouts}
            onChange={(e) => {
              sound.playClick();
              setShowReadouts(e.target.checked);
            }}
            className="h-4 w-4 accent-[#1F3B60]"
          />
        </label>

        <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-1.5 text-xs sm:text-sm font-medium text-[#1F3B60] hover:bg-white">
          <span className="flex items-center gap-2">
            <ArrowUpDown className="h-4 w-4 text-[#2E9B6B]" />
            Tampilkan Panah Gaya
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

      {/* Play/Pause, Reset & Speed */}
      <div className="space-y-2">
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

      <div className="mt-auto space-y-2 border-t border-[#E2D3BC] pt-2.5">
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
  );

  const displacedL = Math.max(0, waterLevelL - BASE_TANK_VOLUME_L);
  const topBannerText =
    mode === 'mission'
      ? missionFeedback || activeMission.instruction
      : items.length === 0
        ? 'Klik atau seret benda dari rak ke dalam tangki untuk melihat cipratan dan naiknya air!'
        : `Tinggi air saat ini ${waterLevelL.toFixed(1)} L (naik +${displacedL.toFixed(1)} L dari 20,0 L awal).`;

  const canvasArea = (
    <div
      className="relative flex-1 min-h-0 flex flex-col"
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleCanvasDrop}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/70 px-4 py-2 text-xs sm:text-sm">
        <span className="font-medium text-[#1F3B60]">{topBannerText}</span>
        <span className="font-mono text-xs tabular-nums text-[#526785]">
          Volume: {waterLevelL.toFixed(1)} L / 35.0 L
        </span>
      </div>

      <div className="relative flex-1 min-h-[260px] lg:min-h-0">
        <canvas
          ref={canvasRef}
          data-testid="tank-canvas"
          className="block h-full w-full touch-none cursor-grab active:cursor-grabbing"
          aria-label="Simulasi tangki air terapung dan tenggelam"
        />
      </div>
    </div>
  );

  const bottomRack = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-sm font-bold text-[#1F3B60] mr-0.5">
          {availableRackItems.length > 0
            ? 'Rak Benda:'
            : 'Gunakan Panel Kontrol di Kiri untuk Misi Ini'}
        </span>

        {availableRackItems.map((type) => {
          const def = TANK_ITEMS[type];
          const m = type === 'kustom' ? customMassKg : def.defaultMassKg;
          const v = type === 'kustom' ? customVolumeL : def.defaultVolumeL;
          return (
            <button
              key={type}
              type="button"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', type);
                sound.playPop();
              }}
              onClick={() => dropItemIntoTank(type)}
              className="tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-[#1F3B60] shadow-[0_2px_0_0_#D2BFA3] hover:bg-white cursor-pointer"
            >
              <span
                className="inline-block h-3.5 w-3.5 rounded-sm border border-black/20"
                style={{ backgroundColor: def.color }}
                aria-hidden="true"
              />
              <span>{def.label}</span>
              <span className="font-mono text-xs tabular-nums text-[#526785]">
                {m.toFixed(1)}kg · {v.toFixed(1)}L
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
          Keluarkan Benda
        </TactileButton>
      )}
    </div>
  );

  return (
    <>
      <LabShell
        title="Lab Tangki Terapung & Tenggelam"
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
            Selesaikan dengan percobaan efisien untuk 3 bintang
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
        hasNextMission={missionIdx < TANK_MISSIONS.length - 1}
        onRetry={() => loadMission(missionIdx)}
        onNextMission={() => {
          const next = missionIdx + 1;
          setMissionIdx(next);
          loadMission(next);
        }}
        isMuted={isMuted}
        predictionComparison={predictionComparison}
        attempts={getMissionAttempts?.('terapung-tenggelam', activeMission.id)}
        unlockedStickerTitle={unlockedStickerTitle}
        onOpenResultCard={
          onOpenResultCard
            ? () =>
                onOpenResultCard(
                  'terapung-tenggelam',
                  activeMission.title,
                  Math.max(wonStars ?? 0, getMissionStars('terapung-tenggelam', activeMission.id)),
                  getMissionAttempts?.('terapung-tenggelam', activeMission.id) ?? 1,
                )
            : undefined
        }
      />
    </>
  );
}
