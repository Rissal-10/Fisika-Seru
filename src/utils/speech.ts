import { useCallback, useEffect, useState } from 'react';

export interface VoiceLike {
  lang: string;
  name?: string;
}

export function findIndonesianVoice<T extends VoiceLike>(voices: T[]): T | null {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const exact = voices.find((v) => v.lang.toLowerCase() === 'id-id');
  if (exact) return exact;
  const prefix = voices.find((v) => {
    const lang = v.lang.toLowerCase();
    return lang.startsWith('id') || lang.includes('ind');
  });
  return prefix ?? null;
}

export function hasIndonesianVoice(voices: VoiceLike[]): boolean {
  return findIndonesianVoice(voices) !== null;
}

export function useIndonesianSpeech(isMuted: boolean) {
  const [hasVoice, setHasVoice] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setHasVoice(false);
      return;
    }

    const synth = window.speechSynthesis;
    const checkVoices = () => {
      try {
        const voices = synth.getVoices();
        setHasVoice(hasIndonesianVoice(voices));
      } catch {
        setHasVoice(false);
      }
    };

    checkVoices();
    synth.addEventListener?.('voiceschanged', checkVoices);
    return () => {
      synth.removeEventListener?.('voiceschanged', checkVoices);
    };
  }, []);

  const stop = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    if (isMuted) {
      stop();
    }
  }, [isMuted, stop]);

  useEffect(() => {
    return () => stop();
  }, [stop]);

  const speak = useCallback(
    (text: string) => {
      if (isMuted || !hasVoice) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const synth = window.speechSynthesis;
      const voice = findIndonesianVoice(synth.getVoices());
      if (!voice) return;

      try {
        synth.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.voice = voice;
        utter.lang = voice.lang || 'id-ID';
        utter.rate = 0.96;
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        setIsSpeaking(true);
        synth.speak(utter);
      } catch {
        setIsSpeaking(false);
      }
    },
    [hasVoice, isMuted],
  );

  return {
    hasVoice,
    isSpeaking,
    speak,
    stop,
  };
}
