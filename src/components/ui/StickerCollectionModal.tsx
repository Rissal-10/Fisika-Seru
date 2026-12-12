import React from 'react';
import { Award, Lock } from 'lucide-react';
import { BOTI_STICKERS } from '../../data/stickers';
import { ModuleId } from '../../types/lab';
import { Modal } from './Modal';
import { TactileButton } from './TactileButton';

interface StickerCollectionModalProps {
  open: boolean;
  onClose: () => void;
  unlockedStickers: ModuleId[];
}

export function StickerCollectionModal({
  open,
  onClose,
  unlockedStickers,
}: StickerCollectionModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Koleksi Stiker BOTI (${unlockedStickers.length} / ${BOTI_STICKERS.length})`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        <p className="text-sm text-[#526785]">
          Selesaikan seluruh misi pada satu ruang praktikum untuk membuka stiker BOTI edisi khusus!
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {BOTI_STICKERS.map((sticker) => {
            const unlocked = unlockedStickers.includes(sticker.moduleId);
            return (
              <div
                key={sticker.moduleId}
                className={`flex flex-col items-center rounded-2xl border-2 p-3 text-center transition-transform ${
                  unlocked
                    ? 'border-[#E09F2D] bg-[#FFFBF2] shadow-sm'
                    : 'border-dashed border-[#E2D3BC] bg-[#F5EAD8]/60 opacity-75'
                }`}
              >
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-2xl border-2"
                  style={{
                    backgroundColor: unlocked ? sticker.bgColor : '#E2D3BC',
                    borderColor: unlocked ? sticker.accentColor : '#CBB89D',
                  }}
                >
                  {unlocked ? (
                    <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
                      <rect x="10" y="14" width="28" height="22" rx="7" fill="#1F3B60" />
                      <line x1="24" y1="6" x2="24" y2="14" stroke="#1F3B60" strokeWidth="3" />
                      <circle cx="24" cy="6" r="3.5" fill={sticker.accentColor} />
                      <circle cx="19" cy="24" r="3" fill="#FFC24F" />
                      <circle cx="29" cy="24" r="3" fill="#FFC24F" />
                      <path
                        d="M19 30 Q24 34 29 30"
                        fill="none"
                        stroke="#FFFBF2"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : (
                    <Lock className="h-6 w-6 text-[#526785]" />
                  )}
                </div>

                <span className="mt-2 font-mono text-[11px] font-bold text-[#2B7A9B]">
                  {sticker.code}
                </span>
                <h3 className="mt-0.5 font-display text-xs font-bold text-[#1F3B60] leading-tight">
                  {sticker.title}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#526785]">{sticker.subtitle}</p>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#E2D3BC] pt-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F3B60]">
            <Award className="h-4 w-4 text-[#E09F2D]" />
            Tersimpan otomatis di perangkat ini
          </span>
          <TactileButton variant="primary" size="sm" onClick={onClose}>
            Tutup
          </TactileButton>
        </div>
      </div>
    </Modal>
  );
}
