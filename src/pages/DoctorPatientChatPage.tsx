import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Send,
  Trash2,
  Mic,
  MicOff,
  Volume2,
  Square,
  User,
  Stethoscope,
  AlertTriangle,
  MessageSquareText,
  Loader2,
} from 'lucide-react';
import { ConversationMessage, Language, SignLabelEntry, SignSample, VoiceSpeed } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import {
  BrowserSpeechRecognition,
  getSpeechRecognitionCtor,
  speakText,
  stopSpeaking,
} from '../utils/speech';
import { SignWorkspace } from '../components/SignWorkspace';

interface DoctorPatientChatPageProps {
  language: Language;
  voiceSpeed: VoiceSpeed;
  highContrast: boolean;
  messages: ConversationMessage[];
  signLabels: SignLabelEntry[];
  saveError: string | null;
  onDismissSaveError: () => void;
  onAddSignLabel: (label: string) => void;
  onDeleteSignLabel: (id: string) => void;
  onLoadHospitalPresets: () => void;
  onRenameLabel: (id: string, newLabel: string) => void;
  onAddSamples: (id: string, samples: SignSample[]) => void;
  onResetLabel: (id: string) => void;
  onResetAll: () => void;
  onSendPatientMessage: (text: string) => void;
  onSendDoctorMessage: (text: string, msgLanguage: Language) => void;
}

export const DoctorPatientChatPage: React.FC<DoctorPatientChatPageProps> = ({
  language,
  voiceSpeed,
  highContrast,
  messages,
  signLabels,
  saveError,
  onDismissSaveError,
  onAddSignLabel,
  onDeleteSignLabel,
  onLoadHospitalPresets,
  onRenameLabel,
  onAddSamples,
  onResetLabel,
  onResetAll,
  onSendPatientMessage,
  onSendDoctorMessage,
}) => {
  const t = TRANSLATIONS[language];

  // Turn management: sign recognition runs only on 'patient' turn while camera stays on
  const [turn, setTurn] = useState<'patient' | 'doctor'>('patient');

  // Patient draft & speech feedback
  const [patientDraft, setPatientDraft] = useState('');
  const [patientSpeechStatus, setPatientSpeechStatus] = useState<'idle' | 'loading' | 'speaking'>('idle');
  const [loadingMsgId, setLoadingMsgId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);

  // Doctor mic + draft state
  const [micLang, setMicLang] = useState<Language>(language);
  const [doctorDraft, setDoctorDraft] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const shouldKeepListeningRef = useRef(false);

  const speechSupported = Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    setMicLang(language);
  }, [language]);

  // Auto-scroll chat thread when messages update
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const stopMic = useCallback(() => {
    shouldKeepListeningRef.current = false;
    setIsListening(false);
    setInterimText('');
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
  }, []);

  useEffect(() => {
    if (turn === 'patient' && isListening) {
      stopMic();
    }
  }, [turn, isListening, stopMic]);

  useEffect(() => {
    return () => {
      stopMic();
      stopSpeaking();
    };
  }, [stopMic]);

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

    setTurn('doctor');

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
        setDoctorDraft((prev) =>
          prev.trim() ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()
        );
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

  const handleSendPatient = () => {
    const clean = patientDraft.trim();
    if (!clean) return;
    setTtsError(null);
    setLoadingMsgId(null);
    setSpeakingMsgId(null);
    void speakText(clean, language, voiceSpeed, {
      onLoadingChange: (loading) => {
        if (loading) setPatientSpeechStatus('loading');
      },
      onStart: () => setPatientSpeechStatus('speaking'),
      onEnd: () => setPatientSpeechStatus('idle'),
      onError: () => {
        setPatientSpeechStatus('idle');
        setTtsError(t.ttsErrorWarning);
      },
    });
    onSendPatientMessage(clean);
    setPatientDraft('');
    setTurn('doctor');
  };

  const handleSendDoctor = () => {
    const combined = `${doctorDraft}${interimText ? ` ${interimText}` : ''}`.trim();
    if (!combined) return;
    if (isListening) {
      stopMic();
    }
    onSendDoctorMessage(combined, micLang);
    setDoctorDraft('');
    setInterimText('');
    setTurn('patient');
  };

  const handleListenDoctorMessage = (msg: ConversationMessage) => {
    if (loadingMsgId === msg.id || speakingMsgId === msg.id) {
      stopSpeaking();
      setLoadingMsgId(null);
      setSpeakingMsgId(null);
      return;
    }
    setTtsError(null);
    setPatientSpeechStatus('idle');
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4">
      {/* Turn Indicator Bar */}
      <div
        className={`rounded-2xl p-2 border flex flex-wrap items-center justify-between gap-3 ${
          highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
        }`}
      >
        <div
          role="group"
          aria-label="Conversation turn"
          className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:min-w-[340px]"
        >
          <button
            type="button"
            onClick={() => setTurn('patient')}
            className={`min-h-[46px] px-4 py-2 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              turn === 'patient'
                ? highContrast
                  ? 'bg-black text-white'
                  : 'bg-[#0F766E] text-white shadow-sm'
                : highContrast
                  ? 'bg-white text-black border border-black'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <User className="w-4 h-4 shrink-0" />
            <span>{t.patientsTurn}</span>
          </button>

          <button
            type="button"
            onClick={() => setTurn('doctor')}
            className={`min-h-[46px] px-4 py-2 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              turn === 'doctor'
                ? highContrast
                  ? 'bg-black text-white'
                  : 'bg-[#0F766E] text-white shadow-sm'
                : highContrast
                  ? 'bg-white text-black border border-black'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Stethoscope className="w-4 h-4 shrink-0" />
            <span>{t.doctorsTurn}</span>
          </button>
        </div>

        <span
          className={`text-xs sm:text-sm font-semibold px-2 ${
            highContrast ? 'text-black' : 'text-slate-600'
          }`}
        >
          {turn === 'patient' ? t.holdSteadyHint : t.chatSignPausedHint}
        </span>
      </div>

      {ttsError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-sm font-medium flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{ttsError}</span>
        </div>
      )}

      {/* Main 2-Column Split: Patient Sign Workspace (Left) | Chat Thread + Doctor Reply (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5">
          <SignWorkspace
            variant="chat"
            language={language}
            voiceSpeed={voiceSpeed}
            highContrast={highContrast}
            signLabels={signLabels}
            saveError={saveError}
            onDismissSaveError={onDismissSaveError}
            onAddSignLabel={onAddSignLabel}
            onDeleteSignLabel={onDeleteSignLabel}
            onLoadHospitalPresets={onLoadHospitalPresets}
            onRenameLabel={onRenameLabel}
            onAddSamples={onAddSamples}
            onResetLabel={onResetLabel}
            onResetAll={onResetAll}
            recognitionPaused={turn === 'doctor'}
            chatDraft={patientDraft}
            onChatDraftChange={setPatientDraft}
            onChatSend={handleSendPatient}
            chatSpeechStatus={patientSpeechStatus}
          />
        </div>

        {/* Right: WhatsApp-style Chat Thread + Doctor Composer (Unchanged) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* WhatsApp-Style Chat Thread */}
          <section
            aria-label={t.modeChatTitle}
            className={`rounded-2xl border flex flex-col overflow-hidden ${
              highContrast ? 'bg-white border-2 border-black' : 'bg-slate-100/80 border-slate-200'
            }`}
          >
            <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
              <span className="font-bold text-sm sm:text-base flex items-center gap-2">
                <MessageSquareText className="w-4 h-4 text-[#0F766E] shrink-0" />
                <span>{t.modeChatTitle}</span>
              </span>
              <span className="text-xs font-medium text-slate-500">
                {t.sessionOnlyNotice}
              </span>
            </div>

            <div className="h-[340px] sm:h-[400px] overflow-y-auto p-4 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4 space-y-2">
                  <MessageSquareText className="w-8 h-8 text-slate-400" />
                  <h3 className="text-base font-bold">{t.chatEmptyTitle}</h3>
                  <p className={`text-sm max-w-md ${highContrast ? 'text-black' : 'text-slate-600'}`}>
                    {t.chatEmptyDesc}
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isPatient = msg.sender === 'patient';
                  const isEmergency = Boolean(msg.isEmergency);
                  const isLoadingThis = loadingMsgId === msg.id;
                  const isSpeakingThis = speakingMsgId === msg.id;

                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isPatient ? 'justify-end' : 'justify-start'}`}
                    >
                      <article
                        className={`max-w-[88%] sm:max-w-[80%] rounded-2xl px-4 py-3 shadow-xs space-y-2 ${
                          isPatient
                            ? isEmergency
                              ? 'bg-rose-600 text-white rounded-br-sm'
                              : highContrast
                                ? 'bg-black text-white rounded-br-sm'
                                : 'bg-[#0F766E] text-white rounded-br-sm'
                            : highContrast
                              ? 'bg-white border-2 border-black text-black rounded-bl-sm'
                              : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm'
                        }`}
                      >
                        <div
                          className={`flex items-center justify-between gap-3 text-xs font-semibold ${
                            isPatient
                              ? isEmergency
                                ? 'text-rose-100'
                                : 'text-teal-100'
                              : highContrast
                                ? 'text-black'
                                : 'text-slate-500'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            {isEmergency && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
                            <span>
                              {isEmergency
                                ? t.emergencyAlertBadge
                                : isPatient
                                  ? t.patientLabel
                                  : t.doctorLabel}
                            </span>
                          </span>
                          <span className="tabular-nums">{formatTime(msg.timestamp)}</span>
                        </div>

                        <p
                          className={`break-words leading-snug ${
                            isPatient
                              ? 'text-base sm:text-lg font-semibold'
                              : 'text-xl sm:text-2xl font-extrabold'
                          }`}
                        >
                          {msg.text}
                        </p>

                        {!isPatient && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => handleListenDoctorMessage(msg)}
                              className={`min-h-[44px] px-4 py-1.5 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer transition-colors ${
                                highContrast
                                  ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                                  : isSpeakingThis
                                    ? 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                                    : 'bg-teal-50 text-[#0F766E] border border-teal-200 hover:bg-teal-100'
                              }`}
                            >
                              {isLoadingThis ? (
                                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                              ) : isSpeakingThis ? (
                                <Square className="w-4 h-4 fill-current shrink-0" />
                              ) : (
                                <Volume2 className="w-4 h-4 shrink-0" />
                              )}
                              <span>
                                {isLoadingThis
                                  ? t.loadingVoiceBtn
                                  : isSpeakingThis
                                    ? t.stopSpeakingBtn
                                    : t.listenBtn}
                              </span>
                            </button>
                          </div>
                        )}
                      </article>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>
          </section>

          {/* Doctor Mic / Type Composer */}
          <section
            aria-label={t.doctorsTurn}
            className={`rounded-2xl p-4 sm:p-5 border space-y-3.5 ${
              highContrast
                ? 'bg-white border-2 border-black'
                : turn === 'doctor'
                  ? 'bg-white border-[#0F766E]'
                  : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-bold flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-[#0F766E] shrink-0" />
                <span>{t.doctorChatInputLabel}</span>
              </h2>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
                  <button
                    type="button"
                    onClick={() => setMicLang('en')}
                    className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                      micLang === 'en' ? 'bg-[#0F766E] text-white' : 'text-slate-700'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setMicLang('kn')}
                    className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                      micLang === 'kn' ? 'bg-[#0F766E] text-white' : 'text-slate-700'
                    }`}
                  >
                    ಕನ್ನಡ
                  </button>
                </div>

                {!isListening ? (
                  <button
                    type="button"
                    onClick={startMic}
                    disabled={!speechSupported}
                    className={`min-h-[44px] px-4 rounded-xl font-bold text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      highContrast
                        ? 'bg-black text-white'
                        : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
                    }`}
                  >
                    <Mic className="w-4 h-4 shrink-0" />
                    <span>{t.startMic}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopMic}
                    className="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <MicOff className="w-4 h-4 shrink-0" />
                    <span>{t.stopMic}</span>
                  </button>
                )}
              </div>
            </div>

            {!speechSupported && (
              <div
                role="status"
                className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs sm:text-sm flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{t.micUnsupported}</span>
              </div>
            )}

            {micError && (
              <div
                role="alert"
                className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-xs sm:text-sm flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{micError}</span>
              </div>
            )}

            <textarea
              id="chat-doctor-draft"
              rows={2}
              value={doctorDraft}
              onChange={(e) => setDoctorDraft(e.target.value)}
              placeholder={t.doctorChatPlaceholder}
              className={`w-full rounded-xl p-3 text-base sm:text-lg font-medium focus:outline-none focus:ring-2 ${
                highContrast
                  ? 'border-2 border-black bg-white text-black focus:ring-black'
                  : 'border border-slate-300 bg-slate-50 text-slate-900 focus:ring-[#0F766E] focus:bg-white'
              }`}
            />

            {interimText && (
              <p className="text-xs sm:text-sm text-slate-500 italic">{interimText}</p>
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setDoctorDraft('');
                  setInterimText('');
                }}
                disabled={!doctorDraft && !interimText}
                className={`min-h-[48px] px-4 rounded-xl font-bold text-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  highContrast
                    ? 'border-2 border-black text-black hover:bg-black hover:text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>{t.clearWords}</span>
              </button>

              <button
                type="button"
                onClick={handleSendDoctor}
                disabled={!doctorDraft.trim() && !interimText.trim()}
                className={`flex-1 min-h-[48px] px-5 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  highContrast
                    ? 'bg-black text-white'
                    : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
                }`}
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>{t.sendReplyBtn}</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
