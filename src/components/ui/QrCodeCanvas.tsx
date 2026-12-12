import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

interface QrCodeCanvasProps {
  value: string;
  size?: number;
  label?: string;
  downloadFileName?: string;
  className?: string;
}

export function QrCodeCanvas({
  value,
  size = 240,
  label = 'Kode QR Ujian FisikaSeru',
  downloadFileName,
  className = '',
}: QrCodeCanvasProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    QRCode.toDataURL(value, {
      width: size,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#152842',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setError('Gagal membuat gambar QR.');
      });
    return () => {
      cancelled = true;
    };
  }, [size, value]);

  const handleDownload = () => {
    if (!dataUrl || !downloadFileName) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = downloadFileName;
    link.click();
  };

  return (
    <div className={`flex flex-col items-center gap-2.5 ${className}`}>
      <div
        className="rounded-2xl border-2 border-[#E2D3BC] bg-white p-3 shadow-sm"
        style={{ width: size + 28, minHeight: size + 28 }}
      >
        {error ? (
          <div className="flex h-full items-center justify-center p-4 text-center text-xs font-semibold text-[#C04231]">
            {error}
          </div>
        ) : dataUrl ? (
          <img
            src={dataUrl}
            alt={label}
            width={size}
            height={size}
            className="block h-auto w-full rounded-lg"
          />
        ) : (
          <div
            className="flex items-center justify-center text-xs text-[#526785]"
            style={{ height: size }}
          >
            Membuat QR...
          </div>
        )}
      </div>

      {downloadFileName && dataUrl && (
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D3BC] bg-[#FFFBF2] px-3.5 py-2 text-xs font-semibold text-[#1F3B60] hover:bg-white cursor-pointer"
        >
          <Download className="h-4 w-4 text-[#2B7A9B]" />
          <span>Simpan Gambar QR</span>
        </button>
      )}
    </div>
  );
}
