import React, { useEffect, useState } from 'react';
import { HomePage } from './components/HomePage';
import { ObservationDrawer } from './components/ui/ObservationDrawer';
import { OfflineNotice } from './components/ui/PWAInstallButton';
import { StickerCollectionModal } from './components/ui/StickerCollectionModal';
import { StudentResultCardModal } from './components/ui/StudentResultCardModal';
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
import { ParsedRouteState, parseTeacherLinkParams } from './utils/teacherMode';

interface ResultCardModalState {
  open: boolean;
  moduleId: ModuleId;
  missionTitle: string;
  stars: number;
  attempts: number;
}

function getInitialParsedRoute(): ParsedRouteState {
  if (typeof window === 'undefined') {
    return { lab: null, mode: null, missionIndex: null, guruMode: false };
  }
  return parseTeacherLinkParams(window.location.search);
}

export default function App() {
  const [initialRoute, setInitialRoute] = useState<ParsedRouteState>(getInitialParsedRoute);
  const [activeView, setActiveView] = useState<ModuleId | 'home'>(
    () => initialRoute.lab ?? 'home',
  );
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

  useEffect(() => {
    const viewName = activeView === 'home' ? 'home' : activeView;
    document.body.dataset.view = viewName;
  }, [activeView]);

  const handleSelectLabFromHome = (id: ModuleId) => {
    setInitialRoute({ lab: id, mode: null, missionIndex: null, guruMode: false });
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

  const routingPropsForLab = (moduleId: ModuleId): SharedLabRoutingProps => {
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
      setInitialRoute({ lab: null, mode: null, missionIndex: null, guruMode: false });
      setActiveView('home');
    },
    isMuted: sound.isMuted,
    onToggleMute: sound.toggleMute,
    sound,
    getMissionStars,
    onRecordStars: recordMissionStars,
    observationCount: observations.length,
    onAddObservation: addObservation,
    onOpenObservations: () => {
      sound.playClick();
      setObservationsOpen(true);
    },
  };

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
          onClickSound={sound.playClick}
        />
      )}

      {activeView === 'jungkat-jungkit' && (
        <JungkatJungkitLab {...commonLabProps} {...routingPropsForLab('jungkat-jungkit')} />
      )}
      {activeView === 'terapung-tenggelam' && (
        <TerapungTenggelamLab
          {...commonLabProps}
          {...routingPropsForLab('terapung-tenggelam')}
        />
      )}
      {activeView === 'rangkaian-listrik' && (
        <RangkaianListrikLab
          {...commonLabProps}
          {...routingPropsForLab('rangkaian-listrik')}
        />
      )}
      {activeView === 'sinar-cermin' && (
        <SinarCerminLab {...commonLabProps} {...routingPropsForLab('sinar-cermin')} />
      )}
      {activeView === 'magnet-kutub' && (
        <MagnetKutubLab {...commonLabProps} {...routingPropsForLab('magnet-kutub')} />
      )}
      {activeView === 'roller-coaster' && (
        <RollerCoasterLab {...commonLabProps} {...routingPropsForLab('roller-coaster')} />
      )}
      {activeView === 'tarik-tambang' && (
        <TarikTambangLab {...commonLabProps} {...routingPropsForLab('tarik-tambang')} />
      )}
      {activeView === 'gelombang-bunyi' && (
        <GelombangBunyiLab {...commonLabProps} {...routingPropsForLab('gelombang-bunyi')} />
      )}
      {activeView === 'kompor-wujud-zat' && (
        <KomporWujudZatLab
          {...commonLabProps}
          {...routingPropsForLab('kompor-wujud-zat')}
        />
      )}
      {activeView === 'tekanan-hidrolik' && (
        <TekananHidrolikLab
          {...commonLabProps}
          {...routingPropsForLab('tekanan-hidrolik')}
        />
      )}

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
