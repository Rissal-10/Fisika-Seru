import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, ImageUp, Keyboard } from 'lucide-react';
import { Modal } from './Modal';
import { TactileButton } from './TactileButton';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  inputPlaceholder: string;
  onDetect: (rawText: string) => boolean | void;
  externalError?: string | null;
}

export function QrScannerModal({
  open,
  onClose,
  title,
  description,
  inputPlaceholder,
  onDetect,
  externalError,
}: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastDecodedRef = useRef<string>('');
  const lastDecodedAtRef = useRef<number>(0);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [manualText, setManualText] = useState('');

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setCameraError(null);
      setLocalError(null);
      setManualText('');
      lastDecodedRef.current = '';
    }
    return () => stopCamera();
  }, [open, stopCamera]);

  const handlePayloadDetected = useCallback(
    (raw: string) => {
      const now = Date.now();
      if (raw === lastDecodedRef.current && now - lastDecodedAtRef.current < 1600) {
        return;
      }
      lastDecodedRef.current = raw;
      lastDecodedAtRef.current = now;
      setLocalError(null);
      const accepted = onDetect(raw);
      if (accepted !== false) {
        stopCamera();
      }
    },
    [onDetect, stopCamera],
  );

  const startCamera = async () => {
    setCameraError(null);
    setLocalError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraError(
        'Kamera tidak tersedia di browser ini. Gunakan unggah gambar QR atau tempel kode di bawah.',
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      const scanFrame = () => {
        const vid = videoRef.current;
        const cvs = canvasRef.current;
        if (!vid || !cvs || !streamRef.current) return;

        if (vid.readyState >= vid.HAVE_ENOUGH_DATA && vid.videoWidth > 0) {
          cvs.width = vid.videoWidth;
          cvs.height = vid.videoHeight;
          const ctx = cvs.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(vid, 0, 0, cvs.width, cvs.height);
            const imgData = ctx.getImageData(0, 0, cvs.width, cvs.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (code?.data) {
              handlePayloadDetected(code.data);
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      stopCamera();
      setCameraError(
        'Izin kamera ditolak atau butuh koneksi HTTPS. Anda tetap bisa unggah gambar QR atau tempel kodenya.',
      );
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLocalError(null);

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const cvs = document.createElement('canvas');
        cvs.width = img.width;
        cvs.height = img.height;
        const ctx = cvs.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          setLocalError('Gagal membaca gambar QR.');
          return;
        }
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, cvs.width, cvs.height);
        const decoded = jsQR(data.data, data.width, data.height);
        if (!decoded?.data) {
          setLocalError('Tidak ditemukan kode QR yang terbaca di gambar tersebut.');
          return;
        }
        handlePayloadDetected(decoded.data);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setLocalError('Format gambar tidak didukung.');
    };
    img.src = objectUrl;
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = manualText.trim();
    if (!trimmed) {
      setLocalError('Masukkan atau tempel teks kode QR terlebih dahulu.');
      return;
    }
    setLocalError(null);
    onDetect(trimmed);
  };

  const displayError = externalError || localError;

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-lg">
      <div className="space-y-4">
        <p className="text-sm text-[#526785]">{description}</p>

        {/* Camera Scanner Box */}
        <div className="rounded-xl border-2 border-[#E2D3BC] bg-[#FFFBF2] p-3 space-y-3">
          {cameraActive ? (
            <div className="relative overflow-hidden rounded-xl border border-[#152842] bg-[#0D1A2B]">
              <video
                ref={videoRef}
                muted
                playsInline
                className="w-full max-h-[260px] object-cover"
              />
              <canvas ref={canvasRef} className="hidden" />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBB89D] bg-[#F5EAD8]/60 px-4 py-6 text-center">
              <Camera className="h-8 w-8 text-[#2B7A9B]" />
              <p className="text-xs font-medium text-[#526785]">
                Arahkan kamera ke layar proyektor atau HP siswa
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {!cameraActive ? (
              <TactileButton variant="primary" size="sm" onClick={startCamera}>
                <Camera className="h-4 w-4" />
                Nyalakan Kamera
              </TactileButton>
            ) : (
              <TactileButton variant="danger" size="sm" onClick={stopCamera}>
                Hentikan Kamera
              </TactileButton>
            )}

            <label className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D3BC] bg-white px-3.5 py-2 text-xs font-semibold text-[#1F3B60] hover:bg-[#F5EAD8]/70 cursor-pointer">
              <ImageUp className="h-4 w-4 text-[#2B7A9B]" />
              <span>Baca dari Gambar QR</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="sr-only"
              />
            </label>
          </div>

          {cameraError && (
            <p className="rounded-lg bg-[#FFC24F]/25 px-3 py-2 text-xs font-medium text-[#1F3B60]">
              {cameraError}
            </p>
          )}
        </div>

        {/* Manual / Fallback Paste Form */}
        <form onSubmit={handleManualSubmit} className="space-y-2 border-t border-[#E2D3BC] pt-3">
          <label
            htmlFor="qr-manual-input"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F3B60]"
          >
            <Keyboard className="h-4 w-4 text-[#2B7A9B]" />
            <span>Atau tempel kode / isi QR langsung</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="qr-manual-input"
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder={inputPlaceholder}
              className="flex-1 min-h-[44px] rounded-xl border-2 border-[#E2D3BC] bg-white px-3 text-sm text-[#1F3B60] focus:border-[#2B7A9B] focus:outline-none"
            />
            <TactileButton type="submit" variant="indigo" size="md">
              Proses
            </TactileButton>
          </div>
        </form>

        {displayError && (
          <p
            role="alert"
            className="rounded-xl border border-[#E05A47]/40 bg-[#E05A47]/10 px-3.5 py-2.5 text-xs font-semibold text-[#A13021]"
          >
            {displayError}
          </p>
        )}
      </div>
    </Modal>
  );
}
