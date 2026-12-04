import React, { useState } from 'react';
import {
  Trash2,
  Volume2,
  MessageSquareText,
  User,
  Stethoscope,
  Shield,
  AlertTriangle,
  Loader2,
  Square,
  AlertCircle,
} from 'lucide-react';
import { ConversationMessage, Language, VoiceSpeed } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { speakText, stopSpeaking } from '../utils/speech';

interface ConversationPageProps {
  messages: ConversationMessage[];
  language: Language;
  voiceSpeed: VoiceSpeed;
  highContrast: boolean;
  onClearSession: () => void;
}

export const ConversationPage: React.FC<ConversationPageProps> = ({
  messages,
  language,
  voiceSpeed,
  highContrast,
  onClearSession,
}) => {
  const t = TRANSLATIONS[language];
  const [loadingMsgId, setLoadingMsgId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const handleSpeakMessage = (msg: ConversationMessage) => {
    if (loadingMsgId === msg.id || speakingMsgId === msg.id) {
      stopSpeaking();
      setLoadingMsgId(null);
      setSpeakingMsgId(null);
      return;
    }

    setTtsError(null);
    void speakText(msg.text, msg.language, voiceSpeed, {
      onLoadingChange: (loading) => {
        if (loading) setLoadingMsgId(msg.id);
      },
      onStart: () => {
        setLoadingMsgId(null);
        setSpeakingMsgId(msg.id);
      },
      onEnd: () => {
        setLoadingMsgId((prev) => (prev === msg.id ? null : prev));
        setSpeakingMsgId((prev) => (prev === msg.id ? null : prev));
      },
      onError: () => {
        setLoadingMsgId((prev) => (prev === msg.id ? null : prev));
        setSpeakingMsgId((prev) => (prev === msg.id ? null : prev));
        setTtsError(t.ttsErrorWarning);
      },
    });
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Session-Only Notice + Clear Button */}
      <div
        className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
          highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-start gap-2.5 text-sm">
          <Shield className={`w-5 h-5 shrink-0 mt-0.5 ${highContrast ? 'text-black' : 'text-[#0F766E]'}`} />
          <span className="font-medium">{t.sessionOnlyNotice}</span>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearSession}
            className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer transition-colors ${
              highContrast
                ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
            }`}
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>{t.clearConversation}</span>
          </button>
        )}
      </div>

      {ttsError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-sm font-medium flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{ttsError}</span>
        </div>
      )}

      {/* Timeline */}
      {messages.length === 0 ? (
        <div
          className={`rounded-2xl p-10 border text-center space-y-3 ${
            highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <MessageSquareText className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold">{t.noMessagesYet}</h2>
          <p className={`text-sm max-w-md mx-auto ${highContrast ? 'text-black' : 'text-slate-600'}`}>
            {t.noMessagesDesc}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((msg) => {
            const isPatient = msg.sender === 'patient';
            const isEmergency = Boolean(msg.isEmergency);
            return (
              <article
                key={msg.id}
                className={`rounded-2xl p-4 sm:p-5 border flex flex-col gap-2.5 ${
                  isEmergency
                    ? highContrast
                      ? 'bg-black border-2 border-black text-white'
                      : 'bg-rose-600 border-rose-700 text-white'
                    : highContrast
                      ? 'bg-white border-2 border-black text-black'
                      : isPatient
                        ? 'bg-white border-slate-200'
                        : 'bg-teal-50/70 border-teal-200'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
                    {isEmergency ? (
                      <AlertTriangle className="w-4 h-4 text-white shrink-0" />
                    ) : isPatient ? (
                      <User className="w-4 h-4 text-[#0F766E] shrink-0" />
                    ) : (
                      <Stethoscope className="w-4 h-4 text-[#0F766E] shrink-0" />
                    )}
                    <span>
                      {isEmergency
                        ? t.emergencyAlertBadge
                        : isPatient
                          ? t.patientLabel
                          : t.doctorLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-normal text-xs tabular-nums ${
                        isEmergency ? 'text-rose-100' : 'text-slate-500'
                      }`}
                    >
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSpeakMessage(msg)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      isEmergency
                        ? 'bg-white/20 hover:bg-white/30 text-white'
                        : highContrast
                          ? 'border-2 border-black text-black hover:bg-black hover:text-white'
                          : speakingMsgId === msg.id
                            ? 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    }`}
                  >
                    {loadingMsgId === msg.id ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : speakingMsgId === msg.id ? (
                      <Square className="w-4 h-4 fill-current shrink-0" />
                    ) : (
                      <Volume2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {loadingMsgId === msg.id
                        ? t.loadingVoiceBtn
                        : speakingMsgId === msg.id
                          ? t.stopSpeakingBtn
                          : t.speakAgain}
                    </span>
                  </button>
                </div>

                <p className="text-lg sm:text-xl font-semibold leading-snug break-words">
                  {msg.text}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
