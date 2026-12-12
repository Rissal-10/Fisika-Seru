import { useCallback, useEffect, useState } from 'react';
import {
  ExamConfig,
  ExamResultPayload,
  StudentExamDraft,
  TeacherExamSession,
} from '../utils/exam';

const TEACHER_SESSIONS_KEY = 'fisikaseru_teacher_exam_sessions_v1';
const TEACHER_AUTH_KEY = 'fisikaseru_teacher_logged_in_v1';
const STUDENT_ACTIVE_DRAFT_KEY = 'fisikaseru_student_exam_draft_v1';
const STUDENT_LAST_RESULT_KEY = 'fisikaseru_student_last_result_v1';

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useTeacherExamStore() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(TEACHER_AUTH_KEY) === '1';
  });

  const [sessions, setSessions] = useState<TeacherExamSession[]>(() => {
    if (typeof window === 'undefined') return [];
    const parsed = safeParseJson<TeacherExamSession[]>(
      window.localStorage.getItem(TEACHER_SESSIONS_KEY),
      [],
    );
    return Array.isArray(parsed) ? parsed : [];
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(TEACHER_AUTH_KEY, isAuthenticated ? '1' : '0');
  }, [isAuthenticated]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(TEACHER_SESSIONS_KEY, JSON.stringify(sessions));
  }, [sessions]);

  const addSession = useCallback((session: TeacherExamSession) => {
    setSessions((prev) => [session, ...prev]);
  }, []);

  const appendResultToSession = useCallback(
    (sessionId: string, result: ExamResultPayload) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId ? { ...s, results: [result, ...s.results] } : s,
        ),
      );
    },
    [],
  );

  const deleteSession = useCallback((sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
  }, []);

  const clearSessionResults = useCallback((sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, results: [] } : s)),
    );
  }, []);

  return {
    isAuthenticated,
    setIsAuthenticated,
    sessions,
    addSession,
    appendResultToSession,
    deleteSession,
    clearSessionResults,
  };
}

export function useStudentExamStore() {
  const [draft, setDraft] = useState<StudentExamDraft | null>(() => {
    if (typeof window === 'undefined') return null;
    const parsed = safeParseJson<StudentExamDraft | null>(
      window.localStorage.getItem(STUDENT_ACTIVE_DRAFT_KEY),
      null,
    );
    return parsed && typeof parsed.sessionId === 'string' ? parsed : null;
  });

  const [lastResult, setLastResult] = useState<ExamResultPayload | null>(() => {
    if (typeof window === 'undefined') return null;
    const parsed = safeParseJson<ExamResultPayload | null>(
      window.localStorage.getItem(STUDENT_LAST_RESULT_KEY),
      null,
    );
    return parsed && typeof parsed.sid === 'string' ? parsed : null;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (draft) {
      window.localStorage.setItem(STUDENT_ACTIVE_DRAFT_KEY, JSON.stringify(draft));
    } else {
      window.localStorage.removeItem(STUDENT_ACTIVE_DRAFT_KEY);
    }
  }, [draft]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (lastResult) {
      window.localStorage.setItem(STUDENT_LAST_RESULT_KEY, JSON.stringify(lastResult));
    } else {
      window.localStorage.removeItem(STUDENT_LAST_RESULT_KEY);
    }
  }, [lastResult]);

  const startExamSession = useCallback((code: string, config: ExamConfig) => {
    setDraft((prev) => {
      // If same sessionId & code already in draft, resume existing progress! (E-05)
      if (prev && prev.sessionId === config.sessionId && prev.code === code) {
        return prev;
      }
      return {
        code,
        sessionId: config.sessionId,
        challengeNums: config.challengeNums,
        questionNums: config.questionNums,
        studentName: '',
        studentClass: '',
        identitySubmitted: false,
        completedChallenges: {},
        challengeAttempts: {},
        mcAnswers: {},
        submittedResult: null,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const saveIdentity = useCallback((studentName: string, studentClass: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        studentName: studentName.trim(),
        studentClass: studentClass.trim(),
        identitySubmitted: true,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const recordChallengeAttempt = useCallback((challengeNum: number) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        challengeAttempts: {
          ...prev.challengeAttempts,
          [challengeNum]: (prev.challengeAttempts[challengeNum] ?? 0) + 1,
        },
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const markChallengeCompleted = useCallback((challengeNum: number) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        completedChallenges: {
          ...prev.completedChallenges,
          [challengeNum]: true,
        },
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const setMcAnswer = useCallback((questionNum: number, optionIndex: number) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        mcAnswers: {
          ...prev.mcAnswers,
          [questionNum]: optionIndex,
        },
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const finalizeExam = useCallback((result: ExamResultPayload) => {
    setLastResult(result);
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            submittedResult: result,
            updatedAt: new Date().toISOString(),
          }
        : null,
    );
  }, []);

  const clearActiveDraft = useCallback(() => {
    setDraft(null);
  }, []);

  return {
    draft,
    lastResult,
    startExamSession,
    saveIdentity,
    recordChallengeAttempt,
    markChallengeCompleted,
    setMcAnswer,
    finalizeExam,
    clearActiveDraft,
  };
}
