import React, { useState } from 'react';
import {
  Hand,
  Grid2x2,
  Keyboard,
  MessageSquareText,
  Settings,
  AlertTriangle,
  ArrowRight,
  Globe,
  ArrowLeftRight,
  Stethoscope,
  Volume2,
  MessagesSquare,
  Loader2,
  Square,
  AlertCircle,
} from 'lucide-react';
import { ConversationMessage, Language, PageId, VoiceSpeed } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { speakText, stopSpeaking } from '../utils/speech';

interface HomePageProps {
  language: Language;
  voiceSpeed: VoiceSpeed;
  highContrast: boolean;
  messages: ConversationMessage[];
  onNavigate: (page: PageId) => void;
  onSwitchRole: () => void;
  onToggleLanguage: () => void;
  onTriggerEmergency: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  language,
  voiceSpeed,
  highContrast,
  messages,
  onNavigate,
  onSwitchRole,
  onToggleLanguage,
  onTriggerEmergency,
}) => {
  const t = TRANSLATIONS[language];
  const [speechStatus, setSpeechStatus] = useState<'idle' | 'loading' | 'speaking'>('idle');
  const [ttsError, setTtsError] = useState<string | null>(null);

  const latestDoctorMessage = [...messages]
    .reverse()
    .find((m) => m.sender === 'doctor');

  const handleSpeakLatestReply = () => {
    if (!latestDoctorMessage) return;
    if (speechStatus !== 'idle') {
      stopSpeaking();
      setSpeechStatus('idle');
      return;
    }
    setTtsError(null);
    void speakText(latestDoctorMessage.text, latestDoctorMessage.language, voiceSpeed, {
      onLoadingChange: (loading) => {
        if (loading) setSpeechStatus('loading');
      },
      onStart: () => setSpeechStatus('speaking'),
      onEnd: () => setSpeechStatus('idle'),
      onError: () => {
        setSpeechStatus('idle');
        setTtsError(t.ttsErrorWarning);
      },
    });
  };

  const patientModes: Array<{
    id: PageId;
    title: string;
    desc: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      id: 'picture',
      title: t.modePictureTitle,
      desc: t.modePictureDesc,
      icon: <Grid2x2 className="w-8 h-8" />,
      accent: 'bg-teal-50 text-[#0F766E]',
    },
    {
      id: 'sign',
      title: t.modeSignTitle,
      desc: t.modeSignDesc,
      icon: <Hand className="w-8 h-8" />,
      accent: 'bg-teal-50 text-[#0F766E]',
    },
    {
      id: 'type',
      title: t.modeTypeTitle,
      desc: t.modeTypeDesc,
      icon: <Keyboard className="w-8 h-8" />,
      accent: 'bg-teal-50 text-[#0F766E]',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Patient Dashboard Top Bar */}
      <header
        className={`border-b ${
          highContrast ? 'bg-white border-black' : 'bg-white border-slate-200'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <span className="text-xl font-extrabold tracking-tight text-[#0F766E] whitespace-nowrap shrink-0">
            {t.appName}
          </span>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-700">
            <button
              type="button"
              onClick={() => onNavigate('picture')}
              className="hover:text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.modePictureTitle}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sign')}
              className="hover:text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.modeSignTitle}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('type')}
              className="hover:text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.modeTypeTitle}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('conversation')}
              className="hover:text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.modeConversationTitle}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="hover:text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.modeSettingsTitle}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSwitchRole}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                highContrast
                  ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                  : 'bg-teal-50 text-[#0F766E] hover:bg-teal-100 border border-teal-200'
              }`}
            >
              <ArrowLeftRight className="w-4 h-4 shrink-0" />
              <span>{t.switchRole}</span>
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                highContrast
                  ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
              }`}
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span>{language === 'en' ? 'ಕನ್ನಡ' : 'English'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-7">
        {/* Hero & Emergency Help */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-2.5">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance">
              {t.patientDashboardTitle}
            </h1>
            <p className={`text-base sm:text-lg max-w-2xl ${highContrast ? 'text-black font-medium' : 'text-slate-600'}`}>
              {t.tagline}
            </p>
            <p className={`text-sm ${highContrast ? 'text-black' : 'text-slate-500'}`}>
              {t.reviewSafetyNote}
            </p>
          </div>

          <div className="lg:col-span-5 flex items-stretch">
            <button
              type="button"
              onClick={onTriggerEmergency}
              className="w-full min-h-[100px] rounded-2xl p-5 bg-rose-600 hover:bg-rose-700 active:scale-[0.99] text-white flex items-center justify-between gap-4 shadow-sm transition-all cursor-pointer text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-8 h-8 text-white" />
                </div>
                <div>
                  <div className="text-2xl font-extrabold tracking-tight">{t.helpButton}</div>
                  <div className="text-sm text-rose-100 font-medium mt-0.5">{t.helpButtonSub}</div>
                </div>
              </div>
              <ArrowRight className="w-6 h-6 shrink-0" />
            </button>
          </div>
        </section>

        {/* Latest Doctor Reply in Large Text */}
        <section
          aria-label={t.latestDoctorReplyTitle}
          className={`rounded-2xl p-5 sm:p-6 border ${
            highContrast
              ? 'bg-white border-2 border-black text-black'
              : latestDoctorMessage
                ? 'bg-teal-50/70 border-teal-200'
                : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F766E]">
              <Stethoscope className="w-5 h-5 shrink-0" />
              <span>{t.latestDoctorReplyTitle}</span>
            </div>

            {latestDoctorMessage && (
              <button
                type="button"
                onClick={handleSpeakLatestReply}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 cursor-pointer ${
                  highContrast
                    ? 'border-2 border-black text-black hover:bg-black hover:text-white'
                    : speechStatus === 'speaking'
                      ? 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                      : 'bg-white border border-teal-200 text-[#0F766E] hover:bg-teal-100'
                }`}
              >
                {speechStatus === 'loading' ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : speechStatus === 'speaking' ? (
                  <Square className="w-4 h-4 fill-current shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {speechStatus === 'loading'
                    ? t.loadingVoiceBtn
                    : speechStatus === 'speaking'
                      ? t.stopSpeakingBtn
                      : t.speakAgain}
                </span>
              </button>
            )}
          </div>

          {latestDoctorMessage ? (
            <p className="text-2xl sm:text-3xl font-extrabold leading-snug break-words">
              {latestDoctorMessage.text}
            </p>
          ) : (
            <p className={`text-base ${highContrast ? 'text-black' : 'text-slate-600'}`}>
              {t.noDoctorReplyYet}
            </p>
          )}

          {ttsError && (
            <div
              role="alert"
              className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-sm font-medium flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{ttsError}</span>
            </div>
          )}
        </section>

        {/* Patient Communication Modes */}
        <section aria-labelledby="patient-modes-title" className="space-y-4">
          <h2 id="patient-modes-title" className="text-xl font-bold tracking-tight">
            {t.patientModesHeading}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {patientModes.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => onNavigate(mode.id)}
                className={`group rounded-2xl p-6 text-left flex flex-col justify-between gap-5 min-h-[168px] transition-all active:scale-[0.99] cursor-pointer ${
                  highContrast
                    ? 'bg-white border-2 border-black text-black hover:bg-slate-100'
                    : 'bg-white border border-slate-200 hover:border-[#0F766E] hover:shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                      highContrast ? 'bg-black text-white' : mode.accent
                    }`}
                  >
                    {mode.icon}
                  </div>
                  <ArrowRight
                    className={`w-5 h-5 transition-transform group-hover:translate-x-1 ${
                      highContrast ? 'text-black' : 'text-slate-400 group-hover:text-[#0F766E]'
                    }`}
                  />
                </div>
                <div>
                  <h3 className="text-xl font-bold tracking-tight">{mode.title}</h3>
                  <p className={`mt-1.5 text-sm leading-relaxed ${highContrast ? 'text-black' : 'text-slate-600'}`}>
                    {mode.desc}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Doctor–Patient Chat, Conversation & Settings */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          <button
            type="button"
            onClick={() => onNavigate('chat')}
            className={`group rounded-2xl p-6 text-left flex flex-col justify-between gap-5 min-h-[152px] transition-all active:scale-[0.99] cursor-pointer ${
              highContrast
                ? 'bg-white border-2 border-black text-black hover:bg-slate-100'
                : 'bg-white border border-slate-200 hover:border-[#0F766E] hover:shadow-sm'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                  highContrast ? 'bg-black text-white' : 'bg-teal-50 text-[#0F766E]'
                }`}
              >
                <MessagesSquare className="w-8 h-8" />
              </div>
              <ArrowRight
                className={`w-5 h-5 transition-transform group-hover:translate-x-1 ${
                  highContrast ? 'text-black' : 'text-slate-400 group-hover:text-[#0F766E]'
                }`}
              />
            </div>
            <div>
              <h3 className="text-xl font-bold tracking-tight">{t.modeChatTitle}</h3>
              <p className={`mt-1.5 text-sm leading-relaxed ${highContrast ? 'text-black' : 'text-slate-600'}`}>
                {t.modeChatDesc}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('conversation')}
            className={`group rounded-2xl p-6 text-left flex flex-col justify-between gap-5 min-h-[152px] transition-all active:scale-[0.99] cursor-pointer ${
              highContrast
                ? 'bg-white border-2 border-black text-black hover:bg-slate-100'
                : 'bg-white border border-slate-200 hover:border-[#0F766E] hover:shadow-sm'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                  highContrast ? 'bg-black text-white' : 'bg-slate-100 text-slate-800'
                }`}
              >
                <MessageSquareText className="w-8 h-8" />
              </div>
              <span className="text-sm font-bold tabular-nums text-[#0F766E]">
                {messages.length > 0 ? `${messages.length}` : ''}
              </span>
            </div>
            <div>
              <h3 className="text-xl font-bold tracking-tight">{t.modeConversationTitle}</h3>
              <p className={`mt-1.5 text-sm leading-relaxed ${highContrast ? 'text-black' : 'text-slate-600'}`}>
                {t.modeConversationDesc}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className={`group rounded-2xl p-6 text-left flex flex-col justify-between gap-5 min-h-[152px] transition-all active:scale-[0.99] cursor-pointer ${
              highContrast
                ? 'bg-white border-2 border-black text-black hover:bg-slate-100'
                : 'bg-white border border-slate-200 hover:border-[#0F766E] hover:shadow-sm'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                  highContrast ? 'bg-black text-white' : 'bg-slate-100 text-slate-800'
                }`}
              >
                <Settings className="w-8 h-8" />
              </div>
              <ArrowRight
                className={`w-5 h-5 transition-transform group-hover:translate-x-1 ${
                  highContrast ? 'text-black' : 'text-slate-400 group-hover:text-[#0F766E]'
                }`}
              />
            </div>
            <div>
              <h3 className="text-xl font-bold tracking-tight">{t.modeSettingsTitle}</h3>
              <p className={`mt-1.5 text-sm leading-relaxed ${highContrast ? 'text-black' : 'text-slate-600'}`}>
                {t.modeSettingsDesc}
              </p>
            </div>
          </button>
        </section>
      </main>
    </div>
  );
};
