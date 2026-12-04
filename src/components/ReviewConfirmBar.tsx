import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  Square,
  Sparkles,
  Trash2,
  Undo2,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Language, VoiceSpeed } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { speakText, stopSpeaking } from '../utils/speech';
import { buildRuleBasedSentence } from '../utils/sentenceBuilder';

interface ReviewConfirmBarProps {
  words: string[];
  draftText: string;
  onDraftTextChange: (val: string) => void;
  onUndoWord?: () => void;
  onClearWords: () => void;
  painLevel?: number | null;
  language: Language;
  voiceSpeed: VoiceSpeed;
  highContrast: boolean;
  sourceMode: 'sign' | 'picture' | 'type';
  onConfirmedSpeak: (finalText: string) => void;
  showWordChips?: boolean;
}

export const ReviewConfirmBar: React.FC<ReviewConfirmBarProps> = ({
  words,
  draftText,
  onDraftTextChange,
  onUndoWord,
  onClearWords,
  painLevel,
  language,
  voiceSpeed,
  highContrast,
  onConfirmedSpeak,
  showWordChips = true,
}) => {
  const t = TRANSLATIONS[language];
  const [isBuilding, setIsBuilding] = useState(false);
  const [showBasicNote, setShowBasicNote] = useState(false);
  const [isLoadingVoice, setIsLoadingVoice] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [confirmedBanner, setConfirmedBanner] = useState(false);

  const sentenceCacheRef = useRef<Map<string, { sentence: string; isBasic: boolean }>>(new Map());
  const sentenceAbortRef = useRef<AbortController | null>(null);

  const hasWords = words.length > 0 || (painLevel !== null && painLevel !== undefined);
  const effectiveText = draftText.trim() || words.join(' ');

  useEffect(() => {
    setShowBasicNote(false);
  }, [words, painLevel, language]);

  useEffect(() => {
    return () => {
      sentenceAbortRef.current?.abort();
    };
  }, []);

  const handleBuildSentence = async () => {
    if (isBuilding || !hasWords) return;

    const cacheKey = JSON.stringify({
      language,
      words,
      painLevel: painLevel ?? null,
    });

    const cached = sentenceCacheRef.current.get(cacheKey);
    if (cached) {
      onDraftTextChange(cached.sentence);
      setShowBasicNote(cached.isBasic);
      return;
    }

    const requestWords =
      words.length > 0
        ? words
        : painLevel
          ? [language === 'kn' ? `ನೋವಿನ ಮಟ್ಟ ${painLevel}/5` : `Pain level ${painLevel}/5`]
          : [];

    if (requestWords.length === 0) return;

    setIsBuilding(true);
    setShowBasicNote(false);

    sentenceAbortRef.current?.abort();
    const controller = new AbortController();
    sentenceAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);

    try {
      const res = await fetch('/api/sentence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          words: requestWords,
          language,
          painLevel: painLevel ?? null,
        }),
        signal: controller.signal,
      });

      const data = (await res.json().catch(() => ({}))) as {
        sentence?: string;
        fallback?: string;
        source?: 'ai' | 'basic';
      };

      if (!res.ok || !data.sentence || data.source === 'basic') {
        const basic =
          data.sentence || data.fallback || buildRuleBasedSentence(words, language, painLevel);
        onDraftTextChange(basic);
        setShowBasicNote(true);
        sentenceCacheRef.current.set(cacheKey, { sentence: basic, isBasic: true });
      } else {
        onDraftTextChange(data.sentence);
        setShowBasicNote(false);
        sentenceCacheRef.current.set(cacheKey, { sentence: data.sentence, isBasic: false });
      }
    } catch {
      const basic = buildRuleBasedSentence(words, language, painLevel);
      onDraftTextChange(basic);
      setShowBasicNote(true);
      sentenceCacheRef.current.set(cacheKey, { sentence: basic, isBasic: true });
    } finally {
      window.clearTimeout(timeoutId);
      if (sentenceAbortRef.current === controller) {
        sentenceAbortRef.current = null;
      }
      setIsBuilding(false);
    }
  };

  const handleConfirmAndSpeak = () => {
    const clean = effectiveText.trim();
    if (!clean) return;

    setTtsError(null);
    void speakText(clean, language, voiceSpeed, {
      onLoadingChange: (loading) => setIsLoadingVoice(loading),
      onStart: () => {
        setIsLoadingVoice(false);
        setIsSpeaking(true);
      },
      onEnd: () => {
        setIsLoadingVoice(false);
        setIsSpeaking(false);
      },
      onError: () => {
        setIsLoadingVoice(false);
        setIsSpeaking(false);
        setTtsError(t.ttsErrorWarning);
      },
    });

    onConfirmedSpeak(clean);
    setConfirmedBanner(true);
    window.setTimeout(() => setConfirmedBanner(false), 3000);
  };

  const handleStopVoice = () => {
    stopSpeaking();
    setIsLoadingVoice(false);
    setIsSpeaking(false);
  };

  return (
    <section
      aria-label={t.reviewTrayTitle}
      className={`rounded-2xl p-4 sm:p-6 border transition-colors ${
        highContrast
          ? 'bg-white border-2 border-black text-black'
          : 'bg-white border-slate-200 text-slate-900 shadow-sm'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <ShieldCheck className={`w-5 h-5 ${highContrast ? 'text-black' : 'text-[#0F766E]'}`} />
            <span>{t.reviewTrayTitle}</span>
          </h2>
          <p className={`text-sm ${highContrast ? 'text-black font-medium' : 'text-slate-600'}`}>
            {t.reviewSafetyNote}
          </p>
        </div>

        {hasWords && (
          <div className="flex items-center gap-2">
            {onUndoWord && words.length > 0 && (
              <button
                type="button"
                onClick={onUndoWord}
                className={`min-h-[44px] px-3 rounded-xl text-sm font-semibold flex items-center gap-1.5 cursor-pointer ${
                  highContrast
                    ? 'border-2 border-black text-black hover:bg-black hover:text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Undo2 className="w-4 h-4" />
                <span>{t.undoWord}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClearWords}
              className={`min-h-[44px] px-3 rounded-xl text-sm font-semibold flex items-center gap-1.5 cursor-pointer ${
                highContrast
                  ? 'border-2 border-black text-black hover:bg-black hover:text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.clearWords}</span>
            </button>
          </div>
        )}
      </div>

      {showWordChips && (
        <div className="mt-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            {t.selectedWordsLabel}
          </div>
          {words.length === 0 && !painLevel ? (
            <p className={`text-sm py-2 ${highContrast ? 'text-black' : 'text-slate-500'}`}>
              {t.noWordsYet}
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {words.map((w, idx) => (
                <span
                  key={`${w}-${idx}`}
                  className={`px-3 py-1.5 rounded-xl text-sm font-semibold ${
                    highContrast
                      ? 'border-2 border-black bg-white text-black'
                      : 'bg-teal-50 border border-teal-200 text-teal-900'
                  }`}
                >
                  {w}
                </span>
              ))}
              {painLevel ? (
                <span
                  className={`px-3 py-1.5 rounded-xl text-sm font-semibold ${
                    highContrast
                      ? 'border-2 border-black bg-black text-white'
                      : 'bg-amber-50 border border-amber-300 text-amber-900'
                  }`}
                >
                  {language === 'kn' ? `ನೋವು ${painLevel}/5` : `Pain ${painLevel}/5`}
                </span>
              ) : null}
            </div>
          )}
        </div>
      )}

      {showWordChips && hasWords && (
        <div className="mt-4">
          <button
            type="button"
            onClick={handleBuildSentence}
            disabled={isBuilding}
            className={`min-h-[48px] px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
              highContrast
                ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                : 'bg-teal-50 text-[#0F766E] border border-teal-200 hover:bg-teal-100'
            }`}
          >
            {isBuilding ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 shrink-0" />
            )}
            <span>{isBuilding ? t.buildingSentence : t.buildSentenceBtn}</span>
          </button>
          {showBasicNote && (
            <p
              className={`mt-1.5 text-xs font-medium ${
                highContrast ? 'text-black' : 'text-slate-500'
              }`}
            >
              {t.basicSentenceNote}
            </p>
          )}
        </div>
      )}

      <div className="mt-4">
        <label htmlFor="patient-review-textarea" className="block text-sm font-semibold mb-1.5">
          {t.finalMessageLabel}
        </label>
        <textarea
          id="patient-review-textarea"
          rows={2}
          value={draftText}
          onChange={(e) => onDraftTextChange(e.target.value)}
          placeholder={words.length > 0 ? words.join(' ') : t.finalMessagePlaceholder}
          className={`w-full rounded-xl p-3 text-base font-medium focus:outline-none focus:ring-2 ${
            highContrast
              ? 'border-2 border-black bg-white text-black focus:ring-black'
              : 'border border-slate-300 bg-slate-50 text-slate-900 focus:ring-[#0F766E] focus:bg-white'
          }`}
        />
      </div>

      {ttsError && (
        <div
          role="alert"
          className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-sm flex items-start gap-2 font-medium"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{ttsError}</span>
        </div>
      )}

      {confirmedBanner && (
        <div
          role="status"
          className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-sm flex items-center gap-2 font-medium"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{t.confirmedNotice}</span>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleConfirmAndSpeak}
          disabled={!effectiveText || isLoadingVoice}
          className={`flex-1 min-h-[54px] px-6 py-3 rounded-2xl font-bold text-base sm:text-lg flex items-center justify-center gap-2.5 transition-transform active:scale-[0.99] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            highContrast
              ? 'bg-black text-white hover:bg-slate-800'
              : 'bg-[#0F766E] hover:bg-[#0d645d] text-white shadow-sm'
          }`}
        >
          {isLoadingVoice ? (
            <Loader2 className="w-5 h-5 animate-spin shrink-0" />
          ) : (
            <Volume2 className="w-5 h-5 shrink-0" />
          )}
          <span>
            {isLoadingVoice
              ? t.loadingVoiceBtn
              : isSpeaking
                ? t.speakingNow
                : t.confirmAndSpeakBtn}
          </span>
        </button>

        {(isSpeaking || isLoadingVoice) && (
          <button
            type="button"
            onClick={handleStopVoice}
            className="min-h-[54px] px-5 py-3 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-900 font-bold text-base flex items-center gap-2 cursor-pointer"
          >
            <Square className="w-4 h-4 fill-slate-900" />
            <span>{t.stopSpeakingBtn}</span>
          </button>
        )}
      </div>
    </section>
  );
};
