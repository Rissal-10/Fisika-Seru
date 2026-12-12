import React, { useState } from 'react';
import { ArrowLeft, Award, Check, HelpCircle, Share2 } from 'lucide-react';
import { useExamLabContext } from '../../context/ExamContext';
import { MODULE_PREDICTIONS, PredictionComparison, PredictionSpec } from '../../data/predictions';
import { ModuleId } from '../../types/lab';
import { buildTeacherShareUrl } from '../../utils/teacherMode';
import { SpeakButton } from './SpeakButton';
import { TactileButton } from './TactileButton';

export interface SimpleMissionItem {
  id: string;
  level: number;
  title: string;
  instruction: string;
  prediction?: PredictionSpec;
}

interface MissionPanelCardProps {
  moduleId?: ModuleId;
  missions: SimpleMissionItem[];
  missionIdx: number;
  getStars: (missionId: string) => number;
  onSelectMission: (idx: number) => void;
  onOpenHint: () => void;
  feedbackText?: string;
  isMuted?: boolean;
  selectedGuess?: string | null;
  onSelectGuess?: (guess: string) => void;
  predictionComparison?: PredictionComparison | null;
  onOpenResultCard?: () => void;
}

export function BotiBadge() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="16" height="13" rx="4" fill="#1F3B60" />
      <line x1="12" y1="2" x2="12" y2="6" stroke="#1F3B60" strokeWidth="2" />
      <circle cx="12" cy="2" r="1.5" fill="#FFC24F" />
      <circle cx="9.5" cy="12.5" r="1.6" fill="#FFC24F" />
      <circle cx="14.5" cy="12.5" r="1.6" fill="#FFC24F" />
    </svg>
  );
}

export function MissionPanelCard({
  moduleId,
  missions,
  missionIdx,
  getStars,
  onSelectMission,
  onOpenHint,
  feedbackText,
  isMuted = false,
  selectedGuess = null,
  onSelectGuess,
  predictionComparison = null,
  onOpenResultCard,
}: MissionPanelCardProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const examCtx = useExamLabContext();
  const active = missions[missionIdx];
  const predictionSpec =
    active.prediction ?? (moduleId ? MODULE_PREDICTIONS[moduleId] : null);
  const activeStars = getStars(active.id);

  const handleCopyTeacherLink = async () => {
    if (!moduleId || typeof window === 'undefined') return;
    const url = buildTeacherShareUrl(window.location.origin, moduleId, missionIdx);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard failure in headless browsers
    }
  };

  // E-04: Mode ujian — Bantuan BOTI, Tebak Dulu, dan penjelasan jawaban disembunyikan
  if (examCtx?.active) {
    return (
      <div className="space-y-2.5 rounded-xl border-2 border-[#2B7A9B] bg-[#FFFBF2] p-3.5 text-[#1F3B60]">
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#2B7A9B]">
          <span>
            Mode Ujian · Tantangan {examCtx.challengeOrder} dari {examCtx.totalChallenges}
          </span>
          <span className="font-mono tabular-nums text-[#1F3B60]">
            {examCtx.attemptsCount} percobaan
          </span>
        </div>

        <div>
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[#1F3B60]">
              {active.title}
            </h2>
            <SpeakButton text={`${active.title}. ${active.instruction}`} isMuted={isMuted} />
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#526785]">
            {active.instruction}
          </p>
          {feedbackText && (
            <p className="mt-1.5 rounded-lg bg-[#F5EAD8] px-2.5 py-1.5 text-xs font-medium text-[#1F3B60]">
              {feedbackText}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={examCtx.onExitWithoutFinish}
          className="inline-flex w-full min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E2D3BC] bg-[#F5EAD8] px-3 py-1.5 text-xs font-semibold text-[#1F3B60] hover:bg-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Daftar Soal Ujian</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-xl border-2 border-[#E09F2D] bg-[#FFFBF2] p-3.5 text-[#1F3B60]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#1F3B60]">
          <BotiBadge />
          Pilih Level
        </span>
        <div className="flex items-center gap-1.5">
          {missions.map((m, idx) => {
            const earned = getStars(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMission(idx)}
                aria-label={`Pilih ${m.title}`}
                className={`min-h-[44px] min-w-[44px] rounded-lg px-2.5 text-sm font-bold transition-colors cursor-pointer ${
                  missionIdx === idx
                    ? 'bg-[#FFC24F] text-[#1F3B60] shadow-sm'
                    : 'bg-[#F5EAD8] text-[#1F3B60] border border-[#E2D3BC] hover:bg-white'
                }`}
              >
                {m.level}
                {earned > 0 ? '★' : ''}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-[#1F3B60]">
            {active.title}
          </h2>
          <SpeakButton text={`${active.title}. ${active.instruction}`} isMuted={isMuted} />
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#526785]">
          {active.instruction}
        </p>
        {feedbackText && (
          <p className="mt-1.5 rounded-lg bg-[#F5EAD8] px-2.5 py-1.5 text-xs font-medium text-[#1F3B60]">
            {feedbackText}
          </p>
        )}
      </div>

      {/* F-01: Tebak dulu sebelum jalankan */}
      {predictionSpec && onSelectGuess && (
        <div className="space-y-2 rounded-lg border border-[#E2D3BC] bg-[#F5EAD8]/65 p-2.5">
          <span className="block text-xs font-bold text-[#1F3B60]">
            Tebak Dulu: {predictionSpec.question}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {predictionSpec.options.map((opt) => {
              const activeOpt = selectedGuess === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={predictionComparison !== null}
                  onClick={() => onSelectGuess(opt)}
                  aria-pressed={activeOpt}
                  className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed ${
                    activeOpt
                      ? 'border-[#152842] bg-[#1F3B60] text-[#FFFBF2]'
                      : 'border-[#E2D3BC] bg-white text-[#1F3B60] hover:bg-[#FFFBF2]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {predictionComparison && (
            <p
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                predictionComparison.matched
                  ? 'bg-[#2E9B6B]/15 text-[#1E6B49]'
                  : 'bg-[#FFC24F]/30 text-[#1F3B60]'
              }`}
            >
              BOTI: {predictionComparison.message}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        <TactileButton variant="primary" size="sm" onClick={onOpenHint} className="flex-1">
          <HelpCircle className="h-4 w-4 text-[#1F3B60]" />
          Bantuan BOTI
        </TactileButton>

        {moduleId && (
          <button
            type="button"
            onClick={handleCopyTeacherLink}
            title="Salin link misi ini untuk dibagikan guru"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E2D3BC] bg-[#F5EAD8] px-3 text-xs font-semibold text-[#1F3B60] hover:bg-white cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="h-4 w-4 text-[#2E9B6B]" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 text-[#2B7A9B]" />
                <span>Link Guru</span>
              </>
            )}
          </button>
        )}
      </div>

      {onOpenResultCard && (
        <button
          type="button"
          onClick={onOpenResultCard}
          className="inline-flex w-full min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#2B7A9B]/35 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F3B60] hover:bg-[#F5EAD8]/60 cursor-pointer"
        >
          <Award className="h-4 w-4 text-[#E09F2D]" />
          <span>Kartu Hasil Siswa ({activeStars}/3★)</span>
        </button>
      )}
    </div>
  );
}
