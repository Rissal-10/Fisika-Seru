import React from 'react';
import { Square, Volume2 } from 'lucide-react';
import { useIndonesianSpeech } from '../../utils/speech';

interface SpeakButtonProps {
  text: string;
  isMuted: boolean;
  label?: string;
}

export function SpeakButton({ text, isMuted, label = 'Bacakan' }: SpeakButtonProps) {
  const { hasVoice, isSpeaking, speak, stop } = useIndonesianSpeech(isMuted);

  // Per F-04: Hide button if device has no Indonesian TTS voice
  if (!hasVoice) return null;

  return (
    <button
      type="button"
      disabled={isMuted}
      onClick={() => {
        if (isSpeaking) {
          stop();
        } else {
          speak(text);
        }
      }}
      title={isMuted ? 'Suara sedang dimatikan' : 'Bacakan teks dalam bahasa Indonesia'}
      className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#2B7A9B]/40 bg-[#F5EAD8] px-2.5 py-1 text-xs font-semibold text-[#1F3B60] hover:bg-white disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
    >
      {isSpeaking ? (
        <>
          <Square className="h-3.5 w-3.5 fill-[#E05A47] text-[#E05A47]" />
          <span>Hentikan</span>
        </>
      ) : (
        <>
          <Volume2 className="h-3.5 w-3.5 text-[#2B7A9B]" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
