import React, { useState } from 'react';
import { Volume2, ShieldCheck, Database, AlertCircle, Globe, Type, Eye, Gauge, Loader2, Square } from 'lucide-react';
import { AppSettings, ContrastMode, Language, TextSize, VoiceSpeed } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { StorageConnectionState } from '../services/storageService';
import { speakText, stopSpeaking } from '../utils/speech';

interface SettingsPageProps {
  settings: AppSettings;
  storageState: StorageConnectionState;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  storageState,
  onUpdateSettings,
}) => {
  const t = TRANSLATIONS[settings.language];
  const highContrast = settings.contrast === 'high';
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'loading' | 'speaking'>('idle');
  const [ttsError, setTtsError] = useState<string | null>(null);

  const handleTestVoice = () => {
    if (voiceStatus !== 'idle') {
      stopSpeaking();
      setVoiceStatus('idle');
      return;
    }
    setTtsError(null);
    void speakText(t.testVoiceSample, settings.language, settings.voiceSpeed, {
      onLoadingChange: (loading) => {
        if (loading) setVoiceStatus('loading');
      },
      onStart: () => setVoiceStatus('speaking'),
      onEnd: () => setVoiceStatus('idle'),
      onError: () => {
        setVoiceStatus('idle');
        setTtsError(t.ttsErrorWarning);
      },
    });
  };

  const buttonGroupClass = (active: boolean) =>
    `min-h-[48px] px-4 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
      active
        ? highContrast
          ? 'bg-black text-white border-2 border-black'
          : 'bg-[#0F766E] text-white shadow-sm'
        : highContrast
          ? 'bg-white text-black border-2 border-black hover:bg-slate-100'
          : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
    }`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Language */}
      <section
        className={`rounded-2xl p-5 border space-y-3 ${
          highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
        }`}
      >
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Globe className="w-5 h-5 text-[#0F766E]" />
          <span>{t.settingsInterfaceLang}</span>
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {(['en', 'kn'] as Language[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onUpdateSettings({ language: lang })}
              className={buttonGroupClass(settings.language === lang)}
            >
              {lang === 'en' ? t.english : t.kannada}
            </button>
          ))}
        </div>
      </section>

      {/* Text Size */}
      <section
        className={`rounded-2xl p-5 border space-y-3 ${
          highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
        }`}
      >
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Type className="w-5 h-5 text-[#0F766E]" />
          <span>{t.settingsTextSize}</span>
        </h2>
        <div className="grid grid-cols-3 gap-3">
          {(
            [
              { id: 'normal', label: t.textSizeNormal },
              { id: 'large', label: t.textSizeLarge },
              { id: 'xlarge', label: t.textSizeXLarge },
            ] as Array<{ id: TextSize; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onUpdateSettings({ textSize: item.id })}
              className={buttonGroupClass(settings.textSize === item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* Display Contrast */}
      <section
        className={`rounded-2xl p-5 border space-y-3 ${
          highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
        }`}
      >
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Eye className="w-5 h-5 text-[#0F766E]" />
          <span>{t.settingsContrast}</span>
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              { id: 'standard', label: t.contrastStandard },
              { id: 'high', label: t.contrastHigh },
            ] as Array<{ id: ContrastMode; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onUpdateSettings({ contrast: item.id })}
              className={buttonGroupClass(settings.contrast === item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* Voice Speed */}
      <section
        className={`rounded-2xl p-5 border space-y-4 ${
          highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Gauge className="w-5 h-5 text-[#0F766E]" />
            <span>{t.settingsVoiceSpeed}</span>
          </h2>
          <button
            type="button"
            onClick={handleTestVoice}
            className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${
              highContrast
                ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                : voiceStatus === 'speaking'
                  ? 'bg-rose-100 text-rose-800 border border-rose-200 hover:bg-rose-200'
                  : 'bg-teal-50 text-[#0F766E] border border-teal-200 hover:bg-teal-100'
            }`}
          >
            {voiceStatus === 'loading' ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : voiceStatus === 'speaking' ? (
              <Square className="w-4 h-4 fill-current shrink-0" />
            ) : (
              <Volume2 className="w-4 h-4 shrink-0" />
            )}
            <span>
              {voiceStatus === 'loading'
                ? t.loadingVoiceBtn
                : voiceStatus === 'speaking'
                  ? t.stopSpeakingBtn
                  : t.testVoiceBtn}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {(
            [
              { val: 0.75, label: t.speedSlow },
              { val: 1.0, label: t.speedNormal },
              { val: 1.25, label: t.speedFast },
            ] as Array<{ val: VoiceSpeed; label: string }>
          ).map((item) => (
            <button
              key={item.val}
              type="button"
              onClick={() => onUpdateSettings({ voiceSpeed: item.val })}
              className={buttonGroupClass(settings.voiceSpeed === item.val)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {ttsError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-sm flex items-start gap-2 font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{ttsError}</span>
          </div>
        )}
      </section>

      {/* Storage & Privacy */}
      <section
        className={`rounded-2xl p-5 border space-y-3 ${
          highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
        }`}
      >
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Database className="w-5 h-5 text-[#0F766E]" />
          <span>{t.storageStatusTitle}</span>
        </h2>

        <p className="text-sm font-semibold">
          {storageState.mode === 'firestore'
            ? t.storageFirestoreActive
            : t.storageLocalFallback}
        </p>

        {storageState.anonAuthDisabled && (
          <p className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm">
            {t.anonAuthDisabledGuide}
          </p>
        )}

        <div className="pt-2 border-t border-slate-200 flex items-start gap-2.5 text-sm">
          <ShieldCheck className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">{t.privacyGuaranteeTitle}</div>
            <p className={`mt-0.5 ${highContrast ? 'text-black' : 'text-slate-600'}`}>
              {t.privacyGuaranteeBody}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
