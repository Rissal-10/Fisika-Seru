import React, { useMemo, useState } from 'react';
import { BarChart3, ClipboardCheck, Copy, Trash2 } from 'lucide-react';
import { LAB_MODULES } from '../../data/modules';
import { ModuleId, ObservationRecord } from '../../types/lab';
import { Modal } from './Modal';
import { TactileButton } from './TactileButton';

interface ObservationDrawerProps {
  open: boolean;
  onClose: () => void;
  records: ObservationRecord[];
  onClear: () => void;
}

const SMP_MODULES = LAB_MODULES.filter((m) => m.levels.includes('SMP'));

const SMP_AXIS_HINTS: Partial<Record<ModuleId, string>> = {
  'roller-coaster': 'Tinggi awal vs kecepatan maks',
  'tarik-tambang': 'Resultan gaya vs percepatan',
  'gelombang-bunyi': 'Frekuensi vs panjang gelombang',
  'kompor-wujud-zat': 'Waktu pemanasan vs suhu',
  'tekanan-hidrolik': 'Kedalaman keran vs jarak pancaran',
};

export function ObservationDrawer({
  open,
  onClose,
  records,
  onClear,
}: ObservationDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | ModuleId>('ALL');

  const filteredRecords = useMemo(() => {
    if (selectedFilter === 'ALL') return records;
    return records.filter((r) => r.moduleId === selectedFilter);
  }, [records, selectedFilter]);

  const activeSmpModuleId = useMemo<ModuleId | null>(() => {
    if (selectedFilter !== 'ALL') {
      return SMP_MODULES.some((m) => m.id === selectedFilter) ? selectedFilter : null;
    }
    const firstWithPoint = records.find(
      (r) => r.numericPoint && SMP_MODULES.some((m) => m.id === r.moduleId),
    );
    return firstWithPoint ? firstWithPoint.moduleId : null;
  }, [records, selectedFilter]);

  const chartPoints = useMemo(() => {
    if (!activeSmpModuleId) return [];
    const pts = records
      .filter((r) => r.moduleId === activeSmpModuleId && r.numericPoint)
      .map((r) => ({
        x: r.numericPoint!.x,
        y: r.numericPoint!.y,
        xLabel: r.numericPoint!.xLabel,
        yLabel: r.numericPoint!.yLabel,
        ts: r.timestamp,
      }))
      .reverse();
    return pts.sort((a, b) => a.x - b.x);
  }, [activeSmpModuleId, records]);

  const handleCopy = async () => {
    if (filteredRecords.length === 0) return;
    const header = 'Waktu\tModul\tRingkasan\tPengamatan';
    const lines = filteredRecords.map((r) => {
      const details = Object.entries(r.metrics)
        .map(([k, v]) => `${k}: ${v}`)
        .join(' | ');
      return `${r.timestamp}\t${r.moduleLabel}\t${r.summary}\t${details}`;
    });
    try {
      await navigator.clipboard.writeText([header, ...lines].join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in headless contexts
    }
  };

  // Compute SVG chart geometry
  const chartSvg = useMemo(() => {
    if (chartPoints.length === 0) return null;
    const xs = chartPoints.map((p) => p.x);
    const ys = chartPoints.map((p) => p.y);
    const rawMinX = Math.min(...xs);
    const rawMaxX = Math.max(...xs);
    const rawMinY = Math.min(0, ...ys);
    const rawMaxY = Math.max(...ys);
    const spanX = rawMaxX - rawMinX || Math.max(1, Math.abs(rawMaxX) * 0.4);
    const spanY = rawMaxY - rawMinY || Math.max(1, Math.abs(rawMaxY) * 0.4);
    const minX = rawMinX === rawMaxX ? rawMinX - spanX * 0.5 : rawMinX;
    const maxX = rawMinX === rawMaxX ? rawMaxX + spanX * 0.5 : rawMaxX;
    const minY = rawMinY;
    const maxY = rawMaxY + spanY * 0.12;

    const mapped = chartPoints.map((pt) => {
      const cx = 62 + ((pt.x - minX) / Math.max(0.0001, maxX - minX)) * 476;
      const cy = 180 - ((pt.y - minY) / Math.max(0.0001, maxY - minY)) * 145;
      return { ...pt, cx, cy };
    });

    return {
      minX,
      maxX,
      minY,
      maxY,
      xLabel: chartPoints[0].xLabel,
      yLabel: chartPoints[0].yLabel,
      mapped,
      polyline: mapped.map((p) => `${p.cx.toFixed(1)},${p.cy.toFixed(1)}`).join(' '),
    };
  }, [chartPoints]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Buku Catatan & Grafik Lab"
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#526785]">
            Data dari <strong>Catat Data</strong> masuk ke tabel; khusus praktikum SMP otomatis digambar menjadi grafik!
          </p>
          <div className="flex items-center gap-2">
            <TactileButton
              variant="data"
              size="sm"
              onClick={handleCopy}
              disabled={filteredRecords.length === 0}
            >
              {copied ? (
                <>
                  <ClipboardCheck className="h-4 w-4 text-[#FFC24F]" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Salin Tabel
                </>
              )}
            </TactileButton>
            <TactileButton
              variant="danger"
              size="sm"
              onClick={onClear}
              disabled={records.length === 0}
            >
              <Trash2 className="h-4 w-4" />
              Hapus Semua
            </TactileButton>
          </div>
        </div>

        {/* Module filter tabs for SMP Lab Notebook */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedFilter('ALL')}
            className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
              selectedFilter === 'ALL'
                ? 'bg-[#1F3B60] text-[#FFFBF2]'
                : 'border border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
            }`}
          >
            Semua ({records.length})
          </button>
          {SMP_MODULES.map((m) => {
            const count = records.filter((r) => r.moduleId === m.id).length;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedFilter(m.id)}
                className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  selectedFilter === m.id
                    ? 'bg-[#2B7A9B] text-[#FFFBF2]'
                    : 'border border-[#E2D3BC] bg-[#FFFBF2] text-[#1F3B60] hover:bg-white'
                }`}
              >
                {m.code}: {m.shortTitle} ({count})
              </button>
            );
          })}
        </div>

        {/* F-05 SMP Live Data Chart */}
        {activeSmpModuleId && (
          <div className="rounded-2xl border border-[#E2D3BC] bg-[#FFFBF2] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#2B7A9B]" />
                <span className="font-display text-sm font-bold text-[#1F3B60]">
                  Grafik Percobaan: {SMP_AXIS_HINTS[activeSmpModuleId]}
                </span>
              </div>
              <span
                className={`font-mono text-xs font-semibold tabular-nums ${
                  chartPoints.length >= 5 ? 'text-[#1E6B49]' : 'text-[#B45309]'
                }`}
              >
                {chartPoints.length} / 5 baris percobaan
              </span>
            </div>

            {chartSvg ? (
              <svg
                viewBox="0 0 580 225"
                className="w-full max-h-[220px] rounded-xl border border-[#E2D3BC]/70 bg-white"
                aria-label="Grafik hasil percobaan SMP"
              >
                {/* Horizontal Grid */}
                {[0, 0.5, 1].map((t) => {
                  const y = 180 - t * 145;
                  const val = chartSvg.minY + t * (chartSvg.maxY - chartSvg.minY);
                  return (
                    <g key={t}>
                      <line x1="62" y1={y} x2="538" y2={y} stroke="#E2D3BC" strokeDasharray="4 4" strokeWidth="1" />
                      <text x="54" y={y + 4} textAnchor="end" fill="#526785" fontSize="10" fontFamily="monospace">
                        {val.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {/* Axes */}
                <line x1="62" y1="24" x2="62" y2="180" stroke="#1F3B60" strokeWidth="2" />
                <line x1="62" y1="180" x2="546" y2="180" stroke="#1F3B60" strokeWidth="2" />

                {/* Axis Titles */}
                <text x="304" y="212" textAnchor="middle" fill="#1F3B60" fontSize="11" fontWeight="bold">
                  {chartSvg.xLabel}
                </text>
                <text x="70" y="18" fill="#2B7A9B" fontSize="10.5" fontWeight="bold">
                  {chartSvg.yLabel}
                </text>

                {/* Trend line */}
                {chartSvg.mapped.length >= 2 && (
                  <polyline
                    points={chartSvg.polyline}
                    fill="none"
                    stroke="#2B7A9B"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Data Points */}
                {chartSvg.mapped.map((pt, idx) => (
                  <g key={idx}>
                    <circle cx={pt.cx} cy={pt.cy} r="5.5" fill="#FFC24F" stroke="#1F3B60" strokeWidth="2" />
                    <text x={pt.cx} y={pt.cy - 9} textAnchor="middle" fill="#1F3B60" fontSize="9.5" fontFamily="monospace">
                      ({pt.x.toFixed(1)}, {pt.y.toFixed(1)})
                    </text>
                  </g>
                ))}
              </svg>
            ) : (
              <p className="rounded-xl border border-dashed border-[#E2D3BC] bg-[#F5EAD8]/40 px-4 py-4 text-xs text-[#526785]">
                Belum ada titik grafik untuk modul ini. Ubah variabel lalu tekan Catat Data minimal 5 kali agar pola grafiknya terlihat!
              </p>
            )}

            {chartPoints.length > 0 && chartPoints.length < 5 && (
              <p className="text-xs text-[#526785]">
                Catat {5 - chartPoints.length} variasi data lagi untuk melengkapi minimal 5 baris grafik percobaan.
              </p>
            )}
          </div>
        )}

        {filteredRecords.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E2D3BC] bg-[#F5EAD8]/60 px-6 py-10 text-center">
            <p className="text-sm font-semibold text-[#1F3B60]">
              Belum ada catatan pengamatan untuk filter ini.
            </p>
            <p className="mt-1 text-xs text-[#526785]">
              Mulai eksperimen di ruang lab lalu tekan tombol Catat Data untuk merekam hasil.
            </p>
          </div>
        ) : (
          <div className="max-h-[42vh] overflow-auto rounded-xl border border-[#E2D3BC] bg-[#FFFBF2]">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 bg-[#1F3B60] text-xs font-semibold text-[#F5EAD8] border-b border-[#152842]">
                <tr>
                  <th className="px-3.5 py-2.5">Waktu</th>
                  <th className="px-3.5 py-2.5">Modul</th>
                  <th className="px-3.5 py-2.5">Hasil Pengamatan</th>
                  <th className="px-3.5 py-2.5">Angka Terukur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2D3BC]/70 bg-[#FFFBF2]">
                {filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#F5EAD8]/55">
                    <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-[#526785] whitespace-nowrap">
                      {rec.timestamp}
                    </td>
                    <td className="px-3.5 py-2.5 font-medium text-[#1F3B60] whitespace-nowrap">
                      {rec.moduleLabel}
                    </td>
                    <td className="px-3.5 py-2.5 text-[#1F3B60]">{rec.summary}</td>
                    <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-[#1F3B60]">
                      {Object.entries(rec.metrics).map(([key, val]) => (
                        <div key={key}>
                          <span className="text-[#526785]">{key}:</span> {val}
                        </div>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  );
}
