import React, { useEffect, useMemo, useState } from 'react';
import { HomePage } from './components/HomePage';
import { StudentExamFlow } from './components/exam/StudentExamFlow';
import { TeacherDashboard } from './components/exam/TeacherDashboard';
import { ObservationDrawer } from './components/ui/ObservationDrawer';
import { OfflineNotice } from './components/ui/PWAInstallButton';
import { StickerCollectionModal } from './components/ui/StickerCollectionModal';
import { StudentResultCardModal } from './components/ui/StudentResultCardModal';
import { ActiveExamLabContextValue, ExamLabProvider } from './context/ExamContext';
import { ExamChallengeItem, getChallengeByNum } from './data/examBank';
import { useStudentExamStore } from './hooks/useExamStorage';
import { useProgress } from './hooks/useProgress';
import { useSound } from './hooks/useSound';
import { GelombangBunyiLab } from './labs/gelombang-bunyi';
import { JungkatJungkitLab } from './labs/jungkat-jungkit';
import { KomporWujudZatLab } from './labs/kompor-wujud-zat';
import { MagnetKutubLab } from './labs/magnet-kutub';
import { RangkaianListrikLab } from './labs/rangkaian-listrik';
import { RollerCoasterLab } from './labs/roller-coaster';
import { SinarCerminLab } from './labs/sinar-cermin';
import { TarikTambangLab } from './labs/tarik-tambang';
import { TekananHidrolikLab } from './labs/tekanan-hidrolik';
import { TerapungTenggelamLab } from './labs/terapung-tenggelam';
import { ModuleId, SharedLabRoutingProps } from './types/lab';
import { decodeExamPayload, encodeExamCode } from './utils/exam';
import { ParsedRouteState, parseTeacherLinkParams } from './utils/teacherMode';

const EXAM_RESUME_VIEW_KEY = 'fisikaseru_student_in_exam_view_v1';

type AppView = ModuleId | 'home' | 'exam-student' | 'exam-teacher';

interface ResultCardModalState {
  open: boolean;
  moduleId: ModuleId;
  missionTitle: string;
  stars: number;
  attempts: number;
}

function getInitialParsedRoute(): ParsedRouteState {
  if (typeof window === 'undefined') {
    return {
      lab: null,
      mode: null,
      missionIndex: null,
      guruMode: false,
      ujianCode: null,
    };
  }
  return parseTeacherLinkParams(window.location.search);
}

export default function App() {
  const [initialRoute, setInitialRoute] = useState<ParsedRouteState>(getInitialParsedRoute);
  const {
    draft: studentDraft,
    lastResult: lastStudentResult,
    startExamSession,
    saveIdentity,
    recordChallengeAttempt,
    markChallengeCompleted,
    setMcAnswer,
    finalizeExam,
    clearActiveDraft,
  } = useStudentExamStore();

  const [activeView, setActiveView] = useState<AppView>(() => {
    if (initialRoute.ujianCode) return 'exam-student';
    if (initialRoute.lab) return initialRoute.lab;
    if (
      typeof window !== 'undefined' &&
      window.localStorage.getItem(EXAM_RESUME_VIEW_KEY) === '1'
    ) {
      return 'exam-student';
    }
    return 'home';
  });

  const [activeExamChallengeNum, setActiveExamChallengeNum] = useState<number | null>(null);
  const [observationsOpen, setObservationsOpen] = useState(false);
  const [stickersOpen, setStickersOpen] = useState(false);
  const [resultCard, setResultCard] = useState<ResultCardModalState>({
    open: false,
    moduleId: 'jungkat-jungkit',
    missionTitle: 'Misi Praktikum',
    stars: 0,
    attempts: 1,
  });

  const sound = useSound();
  const {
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
  } = useProgress();

  // Auto-open exam from ?ujian=... deep link
  useEffect(() => {
    if (!initialRoute.ujianCode) return;
    const parsed = decodeExamPayload(initialRoute.ujianCode);
    if (parsed) {
      const normalizedCode = encodeExamCode(parsed);
      startExamSession(normalizedCode, parsed);
      window.localStorage.setItem(EXAM_RESUME_VIEW_KEY, '1');
      setActiveView('exam-student');
    }
    // Run once on initial mount when URL has ?ujian=
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.body.dataset.view = activeView;
  }, [activeView]);

  const activeExamChallenge = useMemo(
    () => (activeExamChallengeNum ? getChallengeByNum(activeExamChallengeNum) ?? null : null),
    [activeExamChallengeNum],
  );

  const examContextValue: ActiveExamLabContextValue | null = useMemo(() => {
    if (!activeExamChallenge || !studentDraft) return null;
    const orderIdx = studentDraft.challengeNums.indexOf(activeExamChallenge.num);
    return {
      active: true,
      challengeNum: activeExamChallenge.num,
      challengeCode: activeExamChallenge.code,
      challengeTitle: activeExamChallenge.title,
      challengePrompt: activeExamChallenge.prompt,
      challengeOrder: orderIdx >= 0 ? orderIdx + 1 : 1,
      totalChallenges: studentDraft.challengeNums.length,
      attemptsCount: studentDraft.challengeAttempts[activeExamChallenge.num] ?? 0,
      completed: Boolean(studentDraft.completedChallenges[activeExamChallenge.num]),
      onFinishChallengeAndReturn: () => {
        sound.playClick();
        markChallengeCompleted(activeExamChallenge.num);
        setActiveExamChallengeNum(null);
        setActiveView('exam-student');
      },
      onExitWithoutFinish: () => {
        sound.playClick();
        setActiveExamChallengeNum(null);
        setActiveView('exam-student');
      },
    };
  }, [activeExamChallenge, markChallengeCompleted, sound, studentDraft]);

  const handleSelectLabFromHome = (id: ModuleId) => {
    setActiveExamChallengeNum(null);
    setInitialRoute({
      lab: id,
      mode: null,
      missionIndex: null,
      guruMode: false,
      ujianCode: null,
    });
    setActiveView(id);
  };

  const handleOpenResultCard = (
    moduleId: ModuleId,
    missionTitle: string,
    stars: number,
    attempts: number,
  ) => {
    sound.playClick();
    setResultCard({
      open: true,
      moduleId,
      missionTitle,
      stars,
      attempts,
    });
  };

  const handleStartStudentExamCode = (rawInput: string): { ok: boolean; error?: string } => {
    const parsed = decodeExamPayload(rawInput);
    if (!parsed) {
      return {
        ok: false,
        error: 'Kode ujian atau QR tidak valid. Periksa kembali kode dari guru.',
      };
    }
    const normalizedCode = encodeExamCode(parsed);
    startExamSession(normalizedCode, parsed);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(EXAM_RESUME_VIEW_KEY, '1');
    }
    return { ok: true };
  };

  const handleLaunchExamChallenge = (challenge: ExamChallengeItem) => {
    setActiveExamChallengeNum(challenge.num);
    setActiveView(challenge.moduleId);
  };

  const routingPropsForLab = (moduleId: ModuleId): SharedLabRoutingProps => {
    if (activeExamChallenge && activeExamChallenge.moduleId === moduleId) {
      return {
        initialMode: 'mission',
        initialMissionIdx: activeExamChallenge.missionIdx,
        isTeacherMode: false,
        getMissionAttempts: () =>
          studentDraft?.challengeAttempts[activeExamChallenge.num] ?? 0,
        onRecordAttempt: () => {
          recordChallengeAttempt(activeExamChallenge.num);
        },
        onOpenResultCard: undefined,
      };
    }

    const isDeepLinked = initialRoute.lab === moduleId;
    return {
      initialMode: isDeepLinked ? initialRoute.mode ?? undefined : undefined,
      initialMissionIdx:
        isDeepLinked && initialRoute.missionIndex !== null
          ? initialRoute.missionIndex
          : undefined,
      isTeacherMode: isDeepLinked ? initialRoute.guruMode : false,
      getMissionAttempts,
      onRecordAttempt: recordMissionAttempt,
      onOpenResultCard: handleOpenResultCard,
    };
  };

  const commonLabProps = {
    onBack: () => {
      sound.playClick();
      if (activeExamChallenge) {
        setActiveExamChallengeNum(null);
        setActiveView('exam-student');
        return;
      }
      setInitialRoute({
        lab: null,
        mode: null,
        missionIndex: null,
        guruMode: false,
        ujianCode: null,
      });
      setActiveView('home');
    },
    isMuted: sound.isMuted,
    onToggleMute: sound.toggleMute,
    sound,
    getMissionStars: activeExamChallenge
      ? () => 0
      : getMissionStars,
    onRecordStars: activeExamChallenge
      ? () => {
          markChallengeCompleted(activeExamChallenge.num);
        }
      : recordMissionStars,
    observationCount: observations.length,
    onAddObservation: addObservation,
    onOpenObservations: () => {
      sound.playClick();
      setObservationsOpen(true);
    },
  };

  const labKey = activeExamChallenge
    ? `exam-${studentDraft?.sessionId ?? 's'}-${activeExamChallenge.num}`
    : `free-${activeView}`;

  return (
    <>
      {activeView === 'home' && (
        <HomePage
          onSelectLab={handleSelectLabFromHome}
          getModuleStars={getModuleStars}
          isMuted={sound.isMuted}
          onToggleMute={sound.toggleMute}
          observationCount={observations.length}
          onOpenObservations={() => setObservationsOpen(true)}
          unlockedStickersCount={unlockedStickers.length}
          onOpenStickers={() => {
            sound.playClick();
            setStickersOpen(true);
          }}
          onOpenStudentExam={() => {
            if (typeof window !== 'undefined' && studentDraft && !studentDraft.submittedResult) {
              window.localStorage.setItem(EXAM_RESUME_VIEW_KEY, '1');
            }
            setActiveView('exam-student');
          }}
          onOpenTeacherDashboard={() => setActiveView('exam-teacher')}
          hasActiveStudentExam={Boolean(studentDraft && !studentDraft.submittedResult)}
          onClickSound={sound.playClick}
        />
      )}

      {activeView === 'exam-teacher' && (
        <TeacherDashboard
          onBackHome={() => {
            sound.playClick();
            setActiveView('home');
          }}
          onClickSound={sound.playClick}
        />
      )}

      {activeView === 'exam-student' && (
        <StudentExamFlow
          draft={studentDraft}
          lastResult={lastStudentResult}
          onStartExamCode={handleStartStudentExamCode}
          onSaveIdentity={saveIdentity}
          onLaunchChallenge={handleLaunchExamChallenge}
          onSelectMcAnswer={setMcAnswer}
          onSubmitExam={(result) => {
            finalizeExam(result);
            if (typeof window !== 'undefined') {
              window.localStorage.removeItem(EXAM_RESUME_VIEW_KEY);
            }
          }}
          onResetDraft={() => {
            clearActiveDraft();
            if (typeof window !== 'undefined') {
              window.localStorage.removeItem(EXAM_RESUME_VIEW_KEY);
            }
          }}
          onBackHome={() => {
            sound.playClick();
            if (typeof window !== 'undefined') {
              window.localStorage.removeItem(EXAM_RESUME_VIEW_KEY);
            }
            setActiveView('home');
          }}
          onClickSound={sound.playClick}
        />
      )}

      <ExamLabProvider value={examContextValue}>
        {activeView === 'jungkat-jungkit' && (
          <JungkatJungkitLab
            key={labKey}
            {...commonLabProps}
            {...routingPropsForLab('jungkat-jungkit')}
          />
        )}
        {activeView === 'terapung-tenggelam' && (
          <TerapungTenggelamLab
            key={labKey}
            {...commonLabProps}
            {...routingPropsForLab('terapung-tenggelam')}
          />
        )}
        {activeView === 'rangkaian-listrik' && (
          <RangkaianListrikLab
            key={labKey}
            {...commonLabProps}
            {...routingPropsForLab('rangkaian-listrik')}
          />
        )}
        {activeView === 'sinar-cermin' && (
          <SinarCerminLab
            key={labKey}
            {...commonLabProps}
            {...routingPropsForLab('sinar-cermin')}
          />
        )}
        {activeView === 'magnet-kutub' && (
          <MagnetKutubLab
            key={labKey}
            {...commonLabProps}
            {...routingPropsForLab('magnet-kutub')}
          />
        )}
        {activeView === 'roller-coaster' && (
          <RollerCoasterLab
            key={labKey}
            {...commonLabProps}
            {...routingPropsForLab('roller-coaster')}
          />
        )}
        {activeView === 'tarik-tambang' && (
          <TarikTambangLab
            key={labKey}
            {...commonLabProps}
            {...routingPropsForLab('tarik-tambang')}
          />
        )}
        {activeView === 'gelombang-bunyi' && (
          <GelombangBunyiLab
            key={labKey}
            {...commonLabProps}
            {...routingPropsForLab('gelombang-bunyi')}
          />
        )}
        {activeView === 'kompor-wujud-zat' && (
          <KomporWujudZatLab
            key={labKey}
            {...commonLabProps}
            {...routingPropsForLab('kompor-wujud-zat')}
          />
        )}
        {activeView === 'tekanan-hidrolik' && (
          <TekananHidrolikLab
            key={labKey}
            {...commonLabProps}
            {...routingPropsForLab('tekanan-hidrolik')}
          />
        )}
      </ExamLabProvider>

      <ObservationDrawer
        open={observationsOpen}
        onClose={() => setObservationsOpen(false)}
        records={observations}
        onClear={() => {
          sound.playClick();
          clearObservations();
        }}
      />

      <StickerCollectionModal
        open={stickersOpen}
        onClose={() => setStickersOpen(false)}
        unlockedStickers={unlockedStickers}
      />

      <StudentResultCardModal
        open={resultCard.open}
        onClose={() => setResultCard((prev) => ({ ...prev, open: false }))}
        moduleId={resultCard.moduleId}
        missionTitle={resultCard.missionTitle}
        stars={resultCard.stars}
        attempts={resultCard.attempts}
        studentName={studentName}
        onChangeStudentName={setStudentName}
        unlockedStickersCount={unlockedStickers.length}
      />

      <OfflineNotice />
    </>
  );
}
