import React, { useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';
import { Modal } from './Modal';
import { TactileButton } from './TactileButton';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <TactileButton
        variant="neutral"
        size="sm"
        onClick={() => void install()}
        aria-label="Pasang aplikasi FisikaSeru untuk dipakai offline"
      >
        <Download className="h-4 w-4 text-[#2B7A9B]" />
        Pasang Offline
      </TactileButton>
    );
  }

  if (isIOS) {
    return (
      <>
        <TactileButton
          variant="neutral"
          size="sm"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Cara pasang aplikasi di iPhone atau iPad"
        >
          <Download className="h-4 w-4 text-[#2B7A9B]" />
          Pasang Aplikasi
        </TactileButton>

        <Modal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Pasang FisikaSeru di Perangkat"
        >
          <ol className="list-decimal space-y-2 pl-5 text-sm text-[#1F3B60]">
            <li>Ketuk tombol Bagikan (Share) di bilah Safari.</li>
            <li>Pilih menu Tambah ke Layar Utama (Add to Home Screen).</li>
            <li>Setelah terpasang, seluruh praktikum dapat dibuka kembali tanpa internet.</li>
          </ol>
          <div className="mt-4 flex justify-end">
            <TactileButton variant="primary" size="sm" onClick={() => setShowIOSGuide(false)}>
              Mengerti
            </TactileButton>
          </div>
        </Modal>
      </>
    );
  }

  return null;
}

export function OfflineNotice() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-xl border border-[#E09F2D] bg-[#1F3B60] px-3.5 py-2 text-xs font-semibold text-[#FFFBF2] shadow-md"
    >
      <WifiOff className="h-4 w-4 text-[#FFC24F]" />
      <span>Mode Offline — semua praktikum tersimpan di perangkat</span>
    </div>
  );
}
