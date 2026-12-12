import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Maximize2,
  Minimize2,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useExamLabContext } from '../../context/ExamContext';
import { LabMode } from '../../types/lab';

interface LabShellProps {
  title: string;
  mode: LabMode;
  onModeChange: (mode: LabMode) => void;
  onBack: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  observationCount: number;
  onOpenObservations: () => void;
  leftPanel: React.ReactNode;
  canvasArea: React.ReactNode;
  bottomRack: React.ReactNode;
}

export function LabShell({
  title,
  mode,
  onModeChange,
  onBack,
  isMuted,
  onToggleMute,
  observationCount,
  onOpenObservations,
  leftPanel,
  canvasArea,
  bottomRack,
}: LabShellProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const examCtx = useExamLabContext();
  const isExamMode = Boolean(examCtx?.active);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  return (
    <div className="min-h-screen flex flex-col bg-[#1F3B60] text-[#F5EAD8]">
      {/* Lab Top Navigation Bar */}
      <header className="md:sticky md:top-0 z-30 border-b-2 border-[#152842] bg-[#1F3B60] px-4 py-2 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={isExamMode ? examCtx?.onExitWithoutFinish : onBack}
              className="tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#2B7A9B]/60 bg-[#152842] px-3 py-1.5 text-sm font-semibold text-[#F5EAD8] shadow-[0_2px_0_0_#0D1A2B] hover:bg-[#1A3152] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC24F]"
            >
              <ArrowLeft className="h-4 w-4 text-[#FFC24F]" />
              <span>{isExamMode ? 'Kembali ke Ujian' : 'Kembali'}</span>
            </button>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#F5EAD8] truncate">
              {isExamMode && examCtx
                ? `Ujian (${examCtx.challengeOrder}/${examCtx.totalChallenges}) · ${title}`
                : title}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {!isExamMode && (
              <>
                {/* Mode Switcher */}
                <div
                  className="inline-flex items-center rounded-xl border border-[#2B7A9B]/50 bg-[#152842] p-1"
                  role="group"
                  aria-label="Pilih mode praktikum"
                >
                  <button
                    type="button"
                    onClick={() => onModeChange('sandbox')}
                    aria-pressed={mode === 'sandbox'}
                    className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC24F] ${
                      mode === 'sandbox'
                        ? 'bg-[#2B7A9B] text-[#FFFBF2] shadow-sm'
                        : 'text-[#F5EAD8]/80 hover:text-[#F5EAD8]'
                    }`}
                  >
                    Mode Bebas
                  </button>
                  <button
                    type="button"
                    onClick={() => onModeChange('mission')}
                    aria-pressed={mode === 'mission'}
                    className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC24F] ${
                      mode === 'mission'
                        ? 'bg-[#FFC24F] text-[#1F3B60] shadow-sm'
                        : 'text-[#F5EAD8]/80 hover:text-[#F5EAD8]'
                    }`}
                  >
                    Mode Misi
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onOpenObservations}
                  className="tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#1F3B60] shadow-[0_2px_0_0_#152842] hover:bg-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC24F]"
                >
                  <BookOpen className="h-4 w-4 text-[#2B7A9B]" />
                  <span className="hidden sm:inline">Catatan</span>
                  <span className="font-mono tabular-nums text-[#526785]">
                    ({observationCount})
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Nyalakan suara' : 'Matikan suara'}
              title={isMuted ? 'Suara mati — klik untuk menyalakan' : 'Suara aktif — klik untuk mematikan'}
              className={`tactile-btn inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#2B7A9B]/60 shadow-[0_2px_0_0_#0D1A2B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC24F] ${
                isMuted
                  ? 'bg-[#152842] text-[#F5EAD8]/55 hover:bg-[#1A3152]'
                  : 'bg-[#152842] text-[#FFC24F] hover:bg-[#1A3152]'
              }`}
            >
              {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace: Control Panel + Simulation Canvas (>=75% space) */}
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-2.5 p-2.5 sm:p-3">
        <div className="flex flex-1 flex-col-reverse lg:flex-row gap-3 min-h-[360px] lg:flex-none lg:h-[calc(100dvh-172px)] lg:min-h-[440px]">
          <aside className="w-full lg:w-[300px] shrink-0 rounded-2xl border-2 border-[#E2D3BC] bg-[#F5EAD8] text-[#1F3B60] p-3.5 shadow-sm flex flex-col gap-3 lg:min-h-0 lg:overflow-y-auto">
            {leftPanel}
          </aside>

          <section
            aria-label="Area simulasi interaktif"
            className={
              isFullscreen
                ? 'fixed inset-0 z-50 bg-[#FFFBF2] text-[#1F3B60] flex flex-col overflow-hidden'
                : 'relative flex-1 min-h-[280px] lg:min-h-0 rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] shadow-md overflow-hidden flex flex-col'
            }
          >
            {/* Simulation Utility Strip (Fullscreen & mobile landscape tip) */}
            <div className="flex items-center justify-between gap-2 border-b border-[#E2D3BC] bg-[#F5EAD8]/90 px-3 py-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526785]">
                <Smartphone className="h-3.5 w-3.5 text-[#2B7A9B] sm:hidden shrink-0" />
                <span className="sm:hidden">
                  {isFullscreen
                    ? 'Putar miring untuk tampilan paling lega'
                    : 'Ketuk Layar Penuh atau putar miring HP'}
                </span>
                <span className="hidden sm:inline font-display text-[#1F3B60]">
                  Area Simulasi Interaktif
                </span>
              </span>

              <button
                type="button"
                onClick={() => setIsFullscreen((prev) => !prev)}
                aria-label={isFullscreen ? 'Keluar layar penuh' : 'Buka layar penuh simulasi'}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#2B7A9B]/40 bg-white px-3 py-1.5 text-xs font-bold text-[#1F3B60] shadow-sm hover:bg-[#FFFBF2] cursor-pointer whitespace-nowrap shrink-0"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="h-4 w-4 text-[#E05A47]" />
                    <span>Keluar Layar Penuh</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-4 w-4 text-[#2B7A9B]" />
                    <span>Layar Penuh</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
              {canvasArea}
            </div>
          </section>
        </div>

        {/* Bottom Item Rack */}
        <section
          aria-label="Rak benda percobaan"
          className="rounded-2xl border-2 border-[#E2D3BC] bg-[#F5EAD8] text-[#1F3B60] px-4 py-2.5 shadow-sm"
        >
          {bottomRack}
        </section>
      </main>
    </div>
  );
}
