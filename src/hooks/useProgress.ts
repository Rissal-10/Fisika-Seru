import { useCallback, useEffect, useMemo, useState } from 'react';
import { getUnlockedStickers } from '../data/stickers';
import {
  MissionAttemptsProgress,
  MissionProgress,
  ModuleId,
  ObservationRecord,
} from '../types/lab';

const PROGRESS_STORAGE_KEY = 'fisikaseru_progress_v1';
const ATTEMPTS_STORAGE_KEY = 'fisikaseru_attempts_v1';
const OBSERVATIONS_STORAGE_KEY = 'fisikaseru_observations_v1';
const STICKERS_STORAGE_KEY = 'fisikaseru_stickers_v1';
const STUDENT_NAME_STORAGE_KEY = 'fisikaseru_student_name_v1';

export function useProgress() {
  const [progress, setProgress] = useState<MissionProgress>(() => {
    try {
      const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as MissionProgress) : {};
    } catch {
      return {};
    }
  });

  const [attempts, setAttempts] = useState<MissionAttemptsProgress>(() => {
    try {
      const raw = localStorage.getItem(ATTEMPTS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as MissionAttemptsProgress) : {};
    } catch {
      return {};
    }
  });

  const [observations, setObservations] = useState<ObservationRecord[]>(() => {
    try {
      const raw = localStorage.getItem(OBSERVATIONS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ObservationRecord[]) : [];
    } catch {
      return [];
    }
  });

  const [savedStickers, setSavedStickers] = useState<ModuleId[]>(() => {
    try {
      const raw = localStorage.getItem(STICKERS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ModuleId[]) : [];
    } catch {
      return [];
    }
  });

  const [studentName, setStudentName] = useState<string>(() => {
    try {
      return localStorage.getItem(STUDENT_NAME_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage errors
    }
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem(ATTEMPTS_STORAGE_KEY, JSON.stringify(attempts));
    } catch {
      // Ignore storage errors
    }
  }, [attempts]);

  useEffect(() => {
    try {
      localStorage.setItem(OBSERVATIONS_STORAGE_KEY, JSON.stringify(observations));
    } catch {
      // Ignore storage errors
    }
  }, [observations]);

  const unlockedStickers = useMemo(() => {
    const derived = getUnlockedStickers(progress);
    return Array.from(new Set<ModuleId>([...savedStickers, ...derived]));
  }, [progress, savedStickers]);

  useEffect(() => {
    setSavedStickers((prev) => {
      const merged = Array.from(new Set<ModuleId>([...prev, ...getUnlockedStickers(progress)]));
      return merged.length === prev.length ? prev : merged;
    });
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem(STICKERS_STORAGE_KEY, JSON.stringify(unlockedStickers));
    } catch {
      // Ignore storage errors
    }
  }, [unlockedStickers]);

  useEffect(() => {
    try {
      localStorage.setItem(STUDENT_NAME_STORAGE_KEY, studentName);
    } catch {
      // Ignore storage errors
    }
  }, [studentName]);

  const recordMissionStars = useCallback(
    (moduleId: ModuleId, missionId: string, stars: number) => {
      const clampedStars = Math.max(1, Math.min(3, Math.round(stars)));
      setProgress((prev) => {
        const modProgress = prev[moduleId] ?? {};
        const existing = modProgress[missionId] ?? 0;
        if (clampedStars <= existing) return prev;
        return {
          ...prev,
          [moduleId]: {
            ...modProgress,
            [missionId]: clampedStars,
          },
        };
      });
    },
    [],
  );

  const recordMissionAttempt = useCallback((moduleId: ModuleId, missionId: string) => {
    setAttempts((prev) => {
      const modAttempts = prev[moduleId] ?? {};
      const current = modAttempts[missionId] ?? 0;
      return {
        ...prev,
        [moduleId]: {
          ...modAttempts,
          [missionId]: current + 1,
        },
      };
    });
  }, []);

  const getModuleStars = useCallback(
    (moduleId: ModuleId): number => {
      const mod = progress[moduleId];
      if (!mod) return 0;
      return Object.values(mod).reduce((sum, s) => sum + s, 0);
    },
    [progress],
  );

  const getMissionStars = useCallback(
    (moduleId: ModuleId, missionId: string): number => {
      return progress[moduleId]?.[missionId] ?? 0;
    },
    [progress],
  );

  const getMissionAttempts = useCallback(
    (moduleId: ModuleId, missionId: string): number => {
      return attempts[moduleId]?.[missionId] ?? 0;
    },
    [attempts],
  );

  const addObservation = useCallback((record: Omit<ObservationRecord, 'id' | 'timestamp'>) => {
    const now = new Date();
    const timestamp = now.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const entry: ObservationRecord = {
      ...record,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp,
    };
    setObservations((prev) => [entry, ...prev].slice(0, 120));
  }, []);

  const clearObservations = useCallback(() => {
    setObservations([]);
  }, []);

  return {
    progress,
    attempts,
    observations,
    unlockedStickers,
    studentName,
    setStudentName,
    recordMissionStars,
    recordMissionAttempt,
    getModuleStars,
    getMissionStars,
    getMissionAttempts,
    addObservation,
    clearObservations,
  };
}
