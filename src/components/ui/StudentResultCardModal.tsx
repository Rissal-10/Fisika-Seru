import React, { useState } from 'react';
import { Check, Copy, Printer, Star, UserCheck } from 'lucide-react';
import { LAB_MODULES } from '../../data/modules';
import { ModuleId } from '../../types/lab';
import { Modal } from './Modal';
import { BrandLogo } from './BrandLogo';
import { TactileButton } from './TactileButton';

interface StudentResultCardModalProps {
  open: boolean;
  onClose: () => void;
  moduleId: ModuleId;
  missionTitle: string;
  stars: number;
  attempts: number;
  studentName: string;
  onChangeStudentName: (name: string) => void;
  unlockedStickersCount: number;
}

export function StudentResultCardModal({
  open,
  onClose,
  moduleId,
  missionTitle,
  stars,
  attempts,
  studentName,
  onChangeStudentName,
  unlockedStickersCount,
}: StudentResultCardModalProps) {
  const [copied, setCopied] = useState(false);
  const mod = LAB_MODULES.find((m) => m.id === moduleId);
  const displayName = studentName.trim() || 'Siswa FisikaSeru';
  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handleCopySummary = async () => {
    const text = [
      'Kartu Hasil Praktikum FisikaSeru',
      `Nama: ${displayName}`,
      `Modul: ${mod?.code ?? ''} ${mod?.title ?? moduleId}`,
      `Misi: ${missionTitle}`,
      `Bintang: ${stars} / 3`,
      `Jumlah Percobaan: ${Math.max(1, attempts)}`,
      `Tanggal: ${todayStr}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in headless contexts
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Kartu Hasil Siswa (Mode Guru)">
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[#1F3B60]">
            Nama Siswa (untuk ditunjukkan ke guru)
            <input
              type="text"
              value={studentName}
              onChange={(e) => onChangeStudentName(e.target.value)}
              placeholder="Contoh: Budi Santoso — Kelas 7A"
              className="mt-1 w-full rounded-xl border border-[#E2D3BC] bg-white px-3 py-2 text-sm text-[#1F3B60] focus:border-[#1F3B60] focus:outline-none"
            />
          </label>
        </div>

        <div className="rounded-2xl border-2 border-[#1F3B60] bg-[#FFFBF2] p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3 border-b border-[#E2D3BC] pb-3">
            <div className="flex items-center gap-3">
              <BrandLogo size={38} />
              <div>
                <span className="font-mono text-xs font-bold text-[#2B7A9B]">
                  {mod?.code ?? ''} · {todayStr}
                </span>
                <h3 className="font-display text-lg font-bold text-[#1F3B60]">
                  {displayName}
                </h3>
              </div>
            </div>
            <UserCheck className="h-6 w-6 shrink-0 text-[#2E9B6B]" />
          </div>

          <div className="mt-3 space-y-1">
            <p className="text-xs font-semibold text-[#526785]">{mod?.title}</p>
            <p className="font-display text-base font-bold text-[#1F3B60]">{missionTitle}</p>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[#E2D3BC] bg-[#F5EAD8]/70 p-3 text-center">
            <div>
              <span className="block text-[11px] font-medium text-[#526785]">Bintang Misi</span>
              <div className="mt-1 flex items-center justify-center gap-1">
                {[1, 2, 3].map((idx) => (
                  <Star
                    key={idx}
                    className={`h-5 w-5 ${
                      idx <= stars
                        ? 'fill-[#FFC24F] text-[#E09F2D]'
                        : 'fill-[#E2D3BC] text-[#CBB89D]'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div>
              <span className="block text-[11px] font-medium text-[#526785]">Percobaan</span>
              <span className="mt-1 block font-mono text-base font-bold tabular-nums text-[#1F3B60]">
                {Math.max(1, attempts)}x
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-medium text-[#526785]">Stiker BOTI</span>
              <span className="mt-1 block font-mono text-base font-bold tabular-nums text-[#2B7A9B]">
                {unlockedStickersCount}/10
              </span>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-[#526785]">
            Kartu ini disimpan di perangkat siswa untuk laporan tugas praktikum ringan.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <TactileButton variant="neutral" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Cetak / PDF
          </TactileButton>
          <TactileButton variant="data" size="sm" onClick={handleCopySummary}>
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#FFC24F]" />
                Ringkasan Tersalin
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Salin Hasil
              </>
            )}
          </TactileButton>
          <TactileButton variant="primary" size="sm" onClick={onClose}>
            Selesai
          </TactileButton>
        </div>
      </div>
    </Modal>
  );
}
