import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import { useExamLabContext } from '../../context/ExamContext';
import { PredictionComparison } from '../../data/predictions';
import { Modal } from './Modal';
import { SpeakButton } from './SpeakButton';
import { TactileButton } from './TactileButton';

interface MissionModalProps {
  open: boolean;
  onClose: () => void;
  missionTitle: string;
  stars: number;
  explanation: string;
  hasNextMission: boolean;
  onRetry: () => void;
  onNextMission: () => void;
  isMuted?: boolean;
  predictionComparison?: PredictionComparison | null;
  attempts?: number;
  onOpenResultCard?: () => void;
  unlockedStickerTitle?: string | null;
}

export function MissionModal({
  open,
  onClose,
  missionTitle,
  stars,
  explanation,
  hasNextMission,
  onRetry,
  onNextMission,
  isMuted = false,
  predictionComparison = null,
  attempts,
  onOpenResultCard,
  unlockedStickerTitle,
}: MissionModalProps) {
  const examCtx = useExamLabContext();

  if (examCtx?.active) {
    return (
      <Modal
        open={open}
        onClose={examCtx.onFinishChallengeAndReturn}
        title="Tantangan Ujian Selesai!"
      >
        <div className="space-y-4">
          <div className="flex flex-col items-center rounded-xl bg-[#ECFDF5] border-2 border-[#2E9B6B] px-4 py-5 text-center">
            <CheckCircle2 className="h-11 w-11 text-[#2E9B6B]" />
            <p className="mt-2.5 text-sm font-bold text-[#1F3B60]">{missionTitle}</p>
            <p className="mt-1 text-xs font-medium text-[#1E6B49]">
              Tantangan ini sudah tercatat selesai dalam lembar ujianmu.
              {examCtx.attemptsCount > 0 && (
                <span className="ml-1 font-mono text-[#1F3B60]">
                  ({examCtx.attemptsCount} percobaan)
                </span>
              )}
            </p>
          </div>

          <div className="flex justify-end">
            <TactileButton
              variant="primary"
              size="lg"
              onClick={examCtx.onFinishChallengeAndReturn}
              className="w-full"
            >
              Simpan & Kembali ke Ujian
              <ArrowRight className="h-4 w-4" />
            </TactileButton>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open={open} onClose={onClose} title="Misi Selesai!">
      <div className="space-y-4">
        <div className="flex flex-col items-center rounded-xl bg-[#F5EAD8] border-2 border-[#E09F2D] px-4 py-4 text-center">
          <p className="text-sm font-semibold text-[#1F3B60]">{missionTitle}</p>
          <div
            className="mt-2.5 flex items-center justify-center gap-2"
            aria-label={`Skor ${stars} dari 3 bintang`}
          >
            {[1, 2, 3].map((idx) => (
              <Star
                key={idx}
                className={`h-9 w-9 transition-transform ${
                  idx <= stars
                    ? 'fill-[#FFC24F] text-[#E09F2D] scale-105'
                    : 'fill-[#E2D3BC] text-[#CBB89D]'
                }`}
              />
            ))}
          </div>
          <p className="mt-2 text-xs font-medium text-[#526785]">
            {stars === 3
              ? 'Hebat sekali! Kamu mendapat 3 bintang penuh!'
              : stars === 2
                ? 'Bagus! Kamu berhasil menyelesaikan tantangan dengan baik.'
                : 'Berhasil! Coba lagi untuk meraih 3 bintang.'}
            {typeof attempts === 'number' && attempts > 0 && (
              <span className="ml-1 font-mono text-[#1F3B60]">
                ({attempts} percobaan)
              </span>
            )}
          </p>
        </div>

        {predictionComparison && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
              predictionComparison.matched
                ? 'border-[#2E9B6B]/40 bg-[#2E9B6B]/10 text-[#1E6B49]'
                : 'border-[#E09F2D]/50 bg-[#FFC24F]/20 text-[#1F3B60]'
            }`}
          >
            Perbandingan Tebakan BOTI: {predictionComparison.message}
          </div>
        )}

        {unlockedStickerTitle && (
          <div className="flex items-center gap-2.5 rounded-xl border-2 border-[#2E9B6B] bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-bold text-[#1E6B49]">
            <Sparkles className="h-4 w-4 shrink-0 text-[#2E9B6B]" />
            <span>Stiker Baru Terbuka: {unlockedStickerTitle}!</span>
          </div>
        )}

        <div className="rounded-xl border border-[#E2D3BC] bg-white p-4">
          <div className="flex items-center justify-between gap-2 text-sm font-bold text-[#1F3B60]">
            <span className="inline-flex items-center gap-2">
              <Lightbulb className="h-4 w-4 shrink-0 text-[#E09F2D]" />
              <span>Kenapa Bisa Begitu?</span>
            </span>
            <SpeakButton text={explanation} isMuted={isMuted} />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#1F3B60]">
            {explanation}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div>
            {onOpenResultCard && (
              <TactileButton variant="data" size="sm" onClick={onOpenResultCard}>
                <Award className="h-4 w-4 text-[#FFC24F]" />
                Kartu Hasil
              </TactileButton>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <TactileButton variant="neutral" onClick={onRetry}>
              <RotateCcw className="h-4 w-4" />
              Coba Lagi
            </TactileButton>
            {hasNextMission ? (
              <TactileButton variant="primary" onClick={onNextMission}>
                Lanjut Misi Berikutnya
                <ArrowRight className="h-4 w-4" />
              </TactileButton>
            ) : (
              <TactileButton variant="indigo" onClick={onClose}>
                Selesai
              </TactileButton>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
