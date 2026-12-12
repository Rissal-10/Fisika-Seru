import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  Lock,
  QrCode,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LAB_MODULES } from '../data/modules';
import { GradeLevel, LabModuleMeta, ModuleId } from '../types/lab';
import { LabCardSvg } from './LabCardSvg';
import { BrandLogo } from './ui/BrandLogo';
import { PWAInstallButton } from './ui/PWAInstallButton';
import { TactileButton } from './ui/TactileButton';
import heroLabImg from '../assets/images/hero_fisikaseru_lab_1797058742369.webp';

interface HomePageProps {
  onSelectLab: (moduleId: ModuleId) => void;
  getModuleStars: (moduleId: ModuleId) => number;
  isMuted: boolean;
  onToggleMute: () => void;
  observationCount: number;
  onOpenObservations: () => void;
  unlockedStickersCount: number;
  onOpenStickers: () => void;
  onOpenStudentExam: () => void;
  onOpenTeacherDashboard: () => void;
  hasActiveStudentExam?: boolean;
  onClickSound: () => void;
}

type FilterOption = 'ALL' | GradeLevel;

function ModuleCardImage({ mod }: { mod: LabModuleMeta }) {
  const [imgError, setImgError] = useState(false);

  if (!mod.image || imgError) {
    return <LabCardSvg moduleId={mod.id} />;
  }

  return (
    <img
      src={mod.image}
      alt={`Ilustrasi ${mod.title}`}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className="aspect-[4/3] h-full w-full object-cover"
    />
  );
}

export function HomePage({
  onSelectLab,
  getModuleStars,
  isMuted,
  onToggleMute,
  observationCount,
  onOpenObservations,
  unlockedStickersCount,
  onOpenStickers,
  onOpenStudentExam,
  onOpenTeacherDashboard,
  hasActiveStudentExam = false,
  onClickSound,
}: HomePageProps) {
  const [filter, setFilter] = useState<FilterOption>('ALL');
  const [heroError, setHeroError] = useState(false);

  const filteredModules = LAB_MODULES.filter((mod) =>
    filter === 'ALL' ? true : mod.levels.includes(filter),
  );

  const totalEarnedStars = LAB_MODULES.reduce(
    (sum, mod) => sum + getModuleStars(mod.id),
    0,
  );
  const totalMaxStars = LAB_MODULES.reduce((sum, mod) => sum + mod.maxStars, 0);

  const jumpToFilter = (nextFilter: FilterOption) => {
    onClickSound();
    setFilter(nextFilter);
    const el = document.getElementById('daftar-modul');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EAD8] text-[#1F3B60]">
      {/* 3-Zone Header */}
      <header className="md:sticky md:top-0 z-30 border-b-2 border-[#152842] bg-[#1F3B60] text-[#F5EAD8]">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#beranda"
            className="inline-flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-[#FFFBF2] whitespace-nowrap shrink-0"
          >
            <BrandLogo size={36} />
            <span>FisikaSeru</span>
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#F5EAD8]/90"
          >
            <button
              type="button"
              onClick={() => jumpToFilter('ALL')}
              className="hover:text-[#FFC24F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Semua Modul
            </button>
            <button
              type="button"
              onClick={() => jumpToFilter('SD')}
              className="hover:text-[#FFC24F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Jenjang SD
            </button>
            <button
              type="button"
              onClick={() => jumpToFilter('SMP')}
              className="hover:text-[#FFC24F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Jenjang SMP
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSound();
                onOpenStudentExam();
              }}
              className="hover:text-[#FFC24F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ujian QR
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSound();
                onOpenTeacherDashboard();
              }}
              className="hover:text-[#FFC24F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dashboard Guru
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Nyalakan suara' : 'Matikan suara'}
              className={`tactile-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#2B7A9B]/60 bg-[#152842] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#F5EAD8] shadow-[0_2px_0_0_#0D1B2E] hover:bg-[#19304F] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC24F]`}
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4 text-[#F5EAD8]/70" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#FFC24F]" />
              )}
              <span className="hidden sm:inline">
                {isMuted ? 'Suara Mati' : 'Suara Aktif'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main id="beranda" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 sm:py-10 space-y-12">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <p className="text-sm font-semibold text-[#2B7A9B]">
              Laboratorium Sains Interaktif SD & SMP
            </p>
            <h1 className="font-display text-4xl sm:text-[2.75rem] font-bold leading-[1.15] text-[#1F3B60] [text-wrap:balance]">
              Belajar Fisika Lewat Eksperimen Seru
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#526785]">
              Jelajahi 10 praktikum fisika SD & SMP: dari jungkat-jungkit, listrik, dan cermin
              hingga roller coaster, gelombang bunyi, dan dongkrak hidrolik!
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <TactileButton
                variant="primary"
                size="lg"
                onClick={() => {
                  onClickSound();
                  onSelectLab('jungkat-jungkit');
                }}
              >
                Mulai Eksperimen
                <ArrowRight className="h-4 w-4" />
              </TactileButton>

              <TactileButton
                variant="indigo"
                size="lg"
                onClick={() => {
                  onClickSound();
                  onOpenStudentExam();
                }}
              >
                <QrCode className="h-4 w-4 text-[#FFC24F]" />
                {hasActiveStudentExam ? 'Lanjutkan Ujian' : 'Ujian QR (Siswa)'}
              </TactileButton>

              <TactileButton
                variant="neutral"
                size="lg"
                onClick={() => {
                  onClickSound();
                  onOpenTeacherDashboard();
                }}
              >
                <Lock className="h-4 w-4 text-[#2B7A9B]" />
                Dashboard Guru
              </TactileButton>

              <TactileButton
                variant="neutral"
                size="lg"
                onClick={onOpenStickers}
                aria-label="Buka koleksi stiker BOTI"
              >
                <Award className="h-4 w-4 text-[#E09F2D]" />
                Stiker BOTI ({unlockedStickersCount}/10)
              </TactileButton>

              <TactileButton
                variant="neutral"
                size="lg"
                onClick={() => {
                  onClickSound();
                  onOpenObservations();
                }}
              >
                <BookOpen className="h-4 w-4 text-[#2B7A9B]" />
                Catatan ({observationCount})
              </TactileButton>

              <PWAInstallButton />
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#526785] pt-1">
              <span>Tanpa login & bebas iklan</span>
              <span aria-hidden="true">·</span>
              <span>Mode Bebas & Mode Misi</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#1F3B60] font-semibold">
                Progres: {totalEarnedStars} / {totalMaxStars} Bintang
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] shadow-sm">
              {heroError ? (
                <div className="flex aspect-[16/9] h-full w-full flex-col items-center justify-center bg-[#FFFBF2] p-8 text-center">
                  <Compass className="h-14 w-14 text-[#1F3B60]" />
                  <p className="mt-3 font-display text-lg font-bold text-[#1F3B60]">
                    Taman Bermain Eksperimen Virtual
                  </p>
                </div>
              ) : (
                <img
                  src={heroLabImg}
                  alt="Meja eksperimen FisikaSeru dengan timbangan jungkat-jungkit dan gelas ukur air"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroError(true)}
                  className="h-full w-full aspect-[16/9] object-cover"
                />
              )}
            </div>
          </div>
        </section>

        {/* Module Selection Section */}
        <section id="daftar-modul" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2D3BC] pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#1F3B60]">
                Pilih Ruang Praktikum
              </h2>
              <p className="mt-1 text-sm text-[#526785]">
                Pilih jenjang belajarmu dan selesaikan setiap tantangan misi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {/* Interactive Grade Filter */}
              <div
                className="inline-flex items-center rounded-xl border border-[#152842] bg-[#1F3B60] p-1"
                role="group"
                aria-label="Filter jenjang modul"
              >
                {(
                  [
                    { id: 'ALL', label: 'Semua' },
                    { id: 'SD', label: 'SD' },
                    { id: 'SMP', label: 'SMP' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onClickSound();
                      setFilter(opt.id);
                    }}
                    aria-pressed={filter === opt.id}
                    className={`min-h-[44px] rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC24F] ${
                      filter === opt.id
                        ? 'bg-[#FFC24F] text-[#1F3B60] shadow-sm'
                        : 'text-[#F5EAD8]/85 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1F3B60] font-mono tabular-nums">
                <Star className="h-4 w-4 fill-[#FFC24F] text-[#E09F2D]" />
                <span>
                  {totalEarnedStars} / {totalMaxStars}
                </span>
              </div>
            </div>
          </div>

          {/* Module Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredModules.map((mod, idx) => {
              const earned = getModuleStars(mod.id);
              const isFeaturedOdd = filteredModules.length === 5 && idx === 0;
              return (
                <article
                  key={mod.id}
                  className={
                    isFeaturedOdd
                      ? 'md:col-span-2 grid grid-cols-1 md:grid-cols-2 overflow-hidden rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] shadow-sm transition-transform hover:-translate-y-0.5'
                      : 'flex flex-col overflow-hidden rounded-2xl border-2 border-[#E2D3BC] bg-[#FFFBF2] shadow-sm transition-transform hover:-translate-y-0.5'
                  }
                >
                  <div
                    className={
                      isFeaturedOdd
                        ? 'overflow-hidden border-b md:border-b-0 md:border-r border-[#E2D3BC]'
                        : 'overflow-hidden border-b border-[#E2D3BC]'
                    }
                  >
                    <ModuleCardImage mod={mod} />
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[#2B7A9B]">
                        <span className="font-mono text-[#1F3B60]">{mod.code}</span>
                        <span aria-hidden="true" className="text-[#E2D3BC]">·</span>
                        <span>{mod.gradeLabel.replace(/^(SD|SMP)\s*·\s*/, '')}</span>
                        <span aria-hidden="true" className="text-[#E2D3BC]">·</span>
                        <span className="text-[#526785]">{mod.concept}</span>
                      </div>

                      <h3 className="mt-2 font-display text-xl font-bold text-[#1F3B60]">
                        {mod.title}
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-[#526785]">
                        {mod.description}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#E2D3BC] pt-4">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1F3B60] font-mono tabular-nums">
                        <Star className="h-4 w-4 fill-[#FFC24F] text-[#E09F2D]" />
                        <span>
                          {earned} / {mod.maxStars} Bintang
                        </span>
                      </div>

                      <TactileButton
                        variant="indigo"
                        size="md"
                        onClick={() => {
                          onClickSound();
                          onSelectLab(mod.id);
                        }}
                      >
                        Buka Lab
                        <ArrowRight className="h-4 w-4 text-[#FFC24F]" />
                      </TactileButton>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-[#152842] bg-[#1F3B60] px-4 py-5 sm:px-6 text-[#F5EAD8]/85">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-2 font-display font-semibold text-[#FFC24F]">
            <BrandLogo size={24} />
            <span>FisikaSeru</span>
          </span>
          <span>Praktikum sains interaktif bebas iklan untuk siswa SD dan SMP Indonesia.</span>
        </div>
      </footer>
    </div>
  );
}
