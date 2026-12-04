import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Maximize2,
  X,
  AlertCircle,
  CheckCircle2,
  Trash2,
  ArrowLeftRight,
  MessageSquareText,
  AlertTriangle,
  Globe,
  User,
  Settings,
} from 'lucide-react';
import { ConversationMessage, Language, PageId } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { BrowserSpeechRecognition, getSpeechRecognitionCtor } from '../utils/speech';

interface DoctorPageProps {
  language: Language;
  highContrast: boolean;
  messages: ConversationMessage[];
  onLogDoctorMessage: (text: string, msgLanguage: Language) => void;
  onNavigate: (page: PageId) => void;
  onSwitchRole: () => void;
  onToggleLanguage: () => void;
  onTriggerEmergency: () => void;
}

const DOCTOR_QUICK_REPLIES: Array<{ id: string; en: string; kn: string }> = [
  { id: 'qr-1', en: 'Please wait a moment.', kn: 'ದಯವಿಟ್ಟು ಒಂದು ಕ್ಷಣ ನಿರೀಕ್ಷಿಸಿ.' },
  { id: 'qr-2', en: 'The doctor is coming now.', kn: 'ವೈದ್ಯರು ಈಗ ಬರುತ್ತಿದ್ದಾರೆ.' },
  { id: 'qr-3', en: 'Where does it hurt?', kn: 'ಎಲ್ಲಿ ನೋವಾಗುತ್ತಿದೆ?' },
  { id: 'qr-4', en: 'I will bring you water.', kn: 'ನಾನು ನಿಮಗೆ ನೀರು ತರುತ್ತೇನೆ.' },
  { id: 'qr-5', en: 'Please take a slow deep breath.', kn: 'ದಯವಿಟ್ಟು ನಿಧಾನವಾಗಿ ಆಳವಾದ ಉಸಿರು ತೆಗೆದುಕೊಳ್ಳಿ.' },
  { id: 'qr-6', en: 'You are safe. We are helping you.', kn: 'ನೀವು ಸುರಕ್ಷಿತವಾಗಿದ್ದೀರಿ. ನಾವು ನಿಮಗೆ ಸಹಾಯ ಮಾಡುತ್ತಿದ್ದೇವೆ.' },
];

export const DoctorPage: React.FC<DoctorPageProps> = ({
  language,
  highContrast,
  messages,
  onLogDoctorMessage,
  onNavigate,
  onSwitchRole,
  onToggleLanguage,
  onTriggerEmergency,
}) => {
  const t = TRANSLATIONS[language];
  const [micLang, setMicLang] = useState<Language>(language);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [showPatientScreen, setShowPatientScreen] = useState(false);
  const [displayedText, setDisplayedText] = useState('');
  const [loggedBanner, setLoggedBanner] = useState(false);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const shouldKeepListeningRef = useRef(false);

  const speechSupported = Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    setMicLang(language);
  }, [language]);

  useEffect(() => {
    return () => {
      shouldKeepListeningRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const startMic = async () => {
    setMicError(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(t.micUnsupported);
      return;
    }

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        setMicError(t.micPermissionDenied);
        setIsListening(false);
        return;
      }
    }

    const recognition = new Ctor();
    recognition.lang = micLang === 'kn' ? 'kn-IN' : 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalChunk += piece + ' ';
        } else {
          interimChunk += piece;
        }
      }
      if (finalChunk.trim()) {
        setTranscript((prev) => (prev ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()));
      }
      setInterimText(interimChunk);
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicError(t.micPermissionDenied);
        shouldKeepListeningRef.current = false;
        setIsListening(false);
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setMicError(t.micPermissionDenied);
        shouldKeepListeningRef.current = false;
        setIsListening(false);
      }
    };

    recognition.onend = () => {
      setInterimText('');
      if (shouldKeepListeningRef.current) {
        try {
          recognition.start();
        } catch {
          shouldKeepListeningRef.current = false;
          setIsListening(false);
        }
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    shouldKeepListeningRef.current = true;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      shouldKeepListeningRef.current = false;
      setIsListening(false);
      setMicError(t.micUnsupported);
    }
  };

  const stopMic = () => {
    shouldKeepListeningRef.current = false;
    setIsListening(false);
    setInterimText('');
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
  };

  const handleShowToPatient = (overrideText?: string) => {
    const combined = (overrideText ?? `${transcript}${interimText ? ` ${interimText}` : ''}`).trim();
    if (!combined) return;
    if (isListening) {
      stopMic();
    }
    setTranscript(combined);
    setDisplayedText(combined);
    setShowPatientScreen(true);
    onLogDoctorMessage(combined, micLang);
    setLoggedBanner(true);
    window.setTimeout(() => setLoggedBanner(false), 3000);
  };

  const latestPatientMessages = [...messages]
    .filter((m) => m.sender === 'patient')
    .reverse()
    .slice(0, 4);

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="min-h-screen flex flex-col">
      {/* Doctor Dashboard Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          highContrast ? 'bg-white border-black text-black' : 'bg-white/95 border-slate-200 text-slate-900'
        }`}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <span className="text-base sm:text-xl font-extrabold tracking-tight text-[#0F766E] truncate">
            {t.doctorDashboardTitle}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onSwitchRole}
              className={`min-h-[44px] px-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
              onClick={() => onNavigate('conversation')}
              className={`min-h-[44px] px-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                highContrast
                  ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
              }`}
            >
              <MessageSquareText className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{t.modeConversationTitle}</span>
              {messages.length > 0 && (
                <span className="tabular-nums font-bold text-[#0F766E]">({messages.length})</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className={`min-h-[44px] px-2.5 rounded-xl font-semibold text-sm flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                highContrast
                  ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
              }`}
              aria-label={t.modeSettingsTitle}
              title={t.modeSettingsTitle}
            >
              <Settings className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                highContrast
                  ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                  : 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Globe className="w-4 h-4 shrink-0 hidden sm:inline" />
              <span>{language === 'en' ? 'ಕನ್ನಡ' : 'English'}</span>
            </button>

            <button
              type="button"
              onClick={onTriggerEmergency}
              className="min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={t.helpButton}
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">{t.helpButton}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Latest Patient Messages (including Emergency Alerts) */}
        <section
          aria-label={t.latestPatientMessagesTitle}
          className={`rounded-2xl p-5 border space-y-3 ${
            highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <User className="w-5 h-5 text-[#0F766E]" />
              <span>{t.latestPatientMessagesTitle}</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('conversation')}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-teal-50 text-[#0F766E] hover:bg-teal-100 text-xs sm:text-sm font-bold cursor-pointer"
            >
              {t.modeConversationTitle} ({messages.length})
            </button>
          </div>

          {latestPatientMessages.length === 0 ? (
            <p className={`text-sm ${highContrast ? 'text-black' : 'text-slate-600'}`}>
              {t.noPatientMessagesYet}
            </p>
          ) : (
            <div className="space-y-2.5">
              {latestPatientMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                    msg.isEmergency
                      ? 'bg-rose-600 border-rose-700 text-white'
                      : highContrast
                        ? 'bg-white border-2 border-black text-black'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {msg.isEmergency && <AlertTriangle className="w-5 h-5 shrink-0 text-white" />}
                    <span className="font-bold text-base sm:text-lg break-words">
                      {msg.text}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-semibold tabular-nums shrink-0 ${
                      msg.isEmergency ? 'text-rose-100' : 'text-slate-500'
                    }`}
                  >
                    {formatTime(msg.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Speech-to-Text + Editable Transcript + Show to Patient */}
          <section
            className={`lg:col-span-7 rounded-2xl p-5 sm:p-6 border space-y-5 ${
              highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">{t.doctorMicTitle}</h2>

              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-600">{t.micLanguageLabel}:</span>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
                  <button
                    type="button"
                    onClick={() => setMicLang('en')}
                    className={`min-h-[40px] px-3 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
                      micLang === 'en' ? 'bg-[#0F766E] text-white' : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setMicLang('kn')}
                    className={`min-h-[40px] px-3 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
                      micLang === 'kn' ? 'bg-[#0F766E] text-white' : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    ಕನ್ನಡ
                  </button>
                </div>
              </div>
            </div>

            {!speechSupported && (
              <div
                role="status"
                className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm flex items-start gap-2.5"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{t.micUnsupported}</span>
              </div>
            )}

            {micError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-sm flex items-start gap-2.5"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{micError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {!isListening ? (
                <button
                  type="button"
                  onClick={startMic}
                  disabled={!speechSupported}
                  className={`min-h-[54px] px-6 py-3 rounded-2xl font-bold text-base flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    highContrast
                      ? 'bg-black text-white hover:bg-slate-800'
                      : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
                  }`}
                >
                  <Mic className="w-5 h-5 shrink-0" />
                  <span>{t.startMic}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopMic}
                  className="min-h-[54px] px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-base flex items-center gap-2.5 cursor-pointer"
                >
                  <MicOff className="w-5 h-5 shrink-0" />
                  <span>{t.stopMic}</span>
                </button>
              )}

              {isListening && (
                <span className="text-sm font-bold text-rose-700 px-3 py-2">
                  {t.listeningActive}
                </span>
              )}

              {transcript && (
                <button
                  type="button"
                  onClick={() => {
                    setTranscript('');
                    setInterimText('');
                  }}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm flex items-center gap-2 cursor-pointer ml-auto"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t.clearWords}</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="doctor-transcript-box" className="block text-sm font-bold">
                {t.transcriptLabel}
              </label>
              <textarea
                id="doctor-transcript-box"
                rows={4}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder={t.transcriptPlaceholder}
                className={`w-full rounded-2xl p-4 text-lg font-medium focus:outline-none focus:ring-2 ${
                  highContrast
                    ? 'border-2 border-black bg-white text-black focus:ring-black'
                    : 'border border-slate-300 bg-slate-50 text-slate-900 focus:ring-[#0F766E] focus:bg-white'
                }`}
              />
              {interimText && (
                <p className="text-sm text-slate-500 italic">{interimText}</p>
              )}
            </div>

            {loggedBanner && (
              <div
                role="status"
                className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-sm font-medium flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t.doctorLoggedNote}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => handleShowToPatient()}
              disabled={!transcript.trim() && !interimText.trim()}
              className={`w-full min-h-[64px] px-6 py-4 rounded-2xl font-extrabold text-lg sm:text-xl flex items-center justify-center gap-3 transition-transform active:scale-[0.99] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                highContrast
                  ? 'bg-black text-white hover:bg-slate-900'
                  : 'bg-[#0F766E] hover:bg-[#0d645d] text-white shadow-sm'
              }`}
            >
              <Maximize2 className="w-6 h-6 shrink-0" />
              <span>{t.showToPatientBtn}</span>
            </button>
          </section>

          {/* Right: Quick Replies */}
          <section
            aria-label={t.doctorQuickRepliesTitle}
            className={`lg:col-span-5 rounded-2xl p-5 sm:p-6 border space-y-3.5 ${
              highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
            }`}
          >
            <h2 className="text-lg font-bold">{t.doctorQuickRepliesTitle}</h2>
            <div className="space-y-2.5">
              {DOCTOR_QUICK_REPLIES.map((qr) => {
                const text = language === 'kn' ? qr.kn : qr.en;
                return (
                  <button
                    key={qr.id}
                    type="button"
                    onClick={() => setTranscript(text)}
                    className={`w-full min-h-[50px] p-3.5 rounded-xl text-left font-semibold text-sm sm:text-base transition-colors cursor-pointer ${
                      highContrast
                        ? 'border-2 border-black bg-white text-black hover:bg-slate-100'
                        : 'border border-slate-200 bg-slate-50 hover:border-[#0F766E] hover:bg-teal-50/50'
                    }`}
                  >
                    {text}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      {/* Full-Screen Large Text Patient Display */}
      {showPatientScreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.patientViewTitle}
          className={`fixed inset-0 z-50 flex flex-col justify-between p-6 sm:p-10 ${
            highContrast ? 'bg-black text-white' : 'bg-[#0F766E] text-white'
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <span className="text-lg font-bold uppercase tracking-wider opacity-90">
              {t.patientViewTitle}
            </span>
            <button
              type="button"
              onClick={() => setShowPatientScreen(false)}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-white text-slate-950 font-bold text-base flex items-center gap-2 cursor-pointer"
            >
              <X className="w-5 h-5" />
              <span>{t.closePatientView}</span>
            </button>
          </div>

          <div className="my-auto py-8 max-w-4xl mx-auto w-full text-center">
            <p className="text-3xl sm:text-5xl md:text-6xl font-extrabold leading-tight break-words">
              {displayedText}
            </p>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setShowPatientScreen(false)}
              className="w-full sm:w-auto min-h-[56px] px-12 py-3.5 rounded-2xl bg-white text-slate-950 font-extrabold text-lg cursor-pointer shadow-lg"
            >
              {t.closePatientView}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
