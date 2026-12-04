import { Language, VoiceSpeed } from '../types';

export interface SpeakResult {
  spoken: boolean;
  missingKannadaVoice: boolean;
  error?: string;
}

export interface SpeakCallbacks {
  onLoadingChange?: (loading: boolean) => void;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (errorMessage: string) => void;
}

let activeAudio: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeFetchController: AbortController | null = null;
let activeEndHandler: (() => void) | null = null;
let speechGeneration = 0;

export function getVoicesSafe(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  return window.speechSynthesis.getVoices();
}

export function hasKannadaVoice(): boolean {
  const voices = getVoicesSafe();
  return voices.some((v) => v.lang.toLowerCase().startsWith('kn'));
}

export function stopSpeaking(): void {
  speechGeneration += 1;

  if (activeFetchController) {
    activeFetchController.abort();
    activeFetchController = null;
  }

  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore audio pause errors
    }
    activeAudio = null;
  }

  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }

  if (activeEndHandler) {
    const endFn = activeEndHandler;
    activeEndHandler = null;
    endFn();
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export async function speakText(
  text: string,
  language: Language,
  rate: VoiceSpeed,
  callbacks?: SpeakCallbacks
): Promise<SpeakResult> {
  const cleanText = text.trim();
  if (!cleanText) {
    callbacks?.onLoadingChange?.(false);
    callbacks?.onEnd?.();
    return { spoken: false, missingKannadaVoice: false };
  }

  stopSpeaking();
  const currentGen = speechGeneration;

  const voices = getVoicesSafe();
  const targetLangPrefix = language === 'kn' ? 'kn' : 'en';

  const matchingVoice =
    voices.find((v) => v.lang.toLowerCase() === (language === 'kn' ? 'kn-in' : 'en-in')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(targetLangPrefix));

  // For Kannada when no kn-IN / kn browser voice is installed, use server-side Gemini TTS (WAV)
  if (language === 'kn' && !matchingVoice) {
    const controller = new AbortController();
    activeFetchController = controller;
    callbacks?.onLoadingChange?.(true);

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanText, language: 'kn' }),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => ({}))) as {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      };

      if (currentGen !== speechGeneration) {
        callbacks?.onLoadingChange?.(false);
        return { spoken: false, missingKannadaVoice: false };
      }

      if (!response.ok || !data.audioBase64) {
        const errMsg = data.error || 'Unable to generate Kannada voice audio.';
        callbacks?.onLoadingChange?.(false);
        callbacks?.onEnd?.();
        callbacks?.onError?.(errMsg);
        return { spoken: false, missingKannadaVoice: false, error: errMsg };
      }

      const wavBlob = base64ToBlob(data.audioBase64, data.mimeType || 'audio/wav');
      const objectUrl = URL.createObjectURL(wavBlob);
      const audio = new Audio(objectUrl);
      audio.playbackRate = rate;
      audio.preservesPitch = true;

      activeFetchController = null;
      activeAudio = audio;
      activeAudioUrl = objectUrl;

      const cleanupAudio = () => {
        if (activeAudio === audio) activeAudio = null;
        if (activeAudioUrl === objectUrl) {
          URL.revokeObjectURL(objectUrl);
          activeAudioUrl = null;
        }
        if (activeEndHandler === cleanupAudio) activeEndHandler = null;
        callbacks?.onEnd?.();
      };

      activeEndHandler = cleanupAudio;

      audio.onended = () => {
        cleanupAudio();
      };

      audio.onerror = () => {
        cleanupAudio();
        callbacks?.onError?.('Audio playback failed on this browser.');
      };

      callbacks?.onLoadingChange?.(false);
      await audio.play();
      if (currentGen !== speechGeneration) {
        cleanupAudio();
        return { spoken: false, missingKannadaVoice: false };
      }
      callbacks?.onStart?.();
      return { spoken: true, missingKannadaVoice: false };
    } catch (err) {
      if (controller.signal.aborted || currentGen !== speechGeneration) {
        callbacks?.onLoadingChange?.(false);
        return { spoken: false, missingKannadaVoice: false };
      }
      const errMsg = err instanceof Error ? err.message : 'Unable to play Kannada voice.';
      callbacks?.onLoadingChange?.(false);
      callbacks?.onEnd?.();
      callbacks?.onError?.(errMsg);
      return { spoken: false, missingKannadaVoice: false, error: errMsg };
    }
  }

  // Browser SpeechSynthesis (used for English, or Kannada if browser has a kn-IN voice)
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    const errMsg = 'Speech synthesis is not supported in this browser.';
    callbacks?.onEnd?.();
    callbacks?.onError?.(errMsg);
    return {
      spoken: false,
      missingKannadaVoice: false,
      error: errMsg,
    };
  }

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = language === 'kn' ? 'kn-IN' : 'en-US';
  utterance.rate = rate;
  if (matchingVoice) {
    utterance.voice = matchingVoice;
  }

  const endSpeech = () => {
    if (activeEndHandler === endSpeech) activeEndHandler = null;
    callbacks?.onEnd?.();
  };
  activeEndHandler = endSpeech;

  utterance.onstart = () => {
    if (currentGen === speechGeneration) callbacks?.onStart?.();
  };
  utterance.onend = () => endSpeech();
  utterance.onerror = () => endSpeech();

  try {
    window.speechSynthesis.speak(utterance);
    return { spoken: true, missingKannadaVoice: false };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unable to play voice.';
    endSpeech();
    callbacks?.onError?.(errMsg);
    return {
      spoken: false,
      missingKannadaVoice: false,
      error: errMsg,
    };
  }
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function playAlertTone(): () => void {
  if (typeof window === 'undefined') return () => {};
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return () => {};

  let stopped = false;
  let ctx: AudioContext | null = null;
  let intervalId: number | null = null;

  const beep = () => {
    if (stopped) return;
    try {
      if (!ctx) {
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    } catch {
      // Ignore audio autoplay blocks cleanly; visual alert remains active.
    }
  };

  beep();
  intervalId = window.setInterval(beep, 1600);

  return () => {
    stopped = true;
    if (intervalId !== null) {
      window.clearInterval(intervalId);
    }
    if (ctx) {
      void ctx.close().catch(() => {});
    }
  };
}
