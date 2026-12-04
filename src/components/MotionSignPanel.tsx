import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Square,
  Volume2,
} from 'lucide-react';
import { Language, MotionSample, SignLabelEntry, VoiceSpeed } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { LandmarkPoint } from '../utils/knn';
import { speakText, stopSpeaking } from '../utils/speech';
import {
  buildMotionSequenceFromRawFrames,
  buildReplayFramesFromSequence,
  classifyMotionSign,
  MAX_MOTION_LABEL_LENGTH,
  MOTION_MIN_SAMPLES_PER_SIGN,
  MOTION_RECOGNIZE_MAX_MS,
  MOTION_TARGET_FRAMES,
  MOTION_TRAIN_MAX_MS,
  MotionClassificationResult,
  PreparedMotionSequence,
  RawMotionFrame,
  ReplayPoseAndHandsFrame,
} from '../utils/motionDtw';

interface MotionSignPanelProps {
  language: Language;
  voiceSpeed: VoiceSpeed;
  highContrast: boolean;
  cameraState: 'idle' | 'loading' | 'active' | 'denied';
  handsCount: 0 | 1 | 2;
  onStartCamera: () => void;
  signLabels: SignLabelEntry[];
  motionSamples: MotionSample[];
  onSaveMotionSample: (input: {
    label: string;
    handCount: 1 | 2;
    frameCount: 30;
    sequence: number[];
  }) => Promise<boolean>;
  onDeleteMotionSamplesByLabel: (label: string) => Promise<void>;
  onConfirmedMessage: (text: string) => void;
  motionFrameHandlerRef: React.MutableRefObject<((frame: RawMotionFrame) => void) | null>;
}

const DEFAULT_PHRASE_OPTIONS: Record<Language, string[]> = {
  en: [
    'I have stomach pain',
    'I have chest pain',
    'I have a headache',
    'I need water',
    'I feel dizzy',
    'Please call a doctor',
  ],
  kn: [
    'ನನಗೆ ಹೊಟ್ಟೆ ನೋವು ಇದೆ',
    'ನನಗೆ ಎದೆ ನೋವು ಇದೆ',
    'ನನಗೆ ತಲೆನೋವು ಇದೆ',
    'ನನಗೆ ನೀರು ಬೇಕು',
    'ನನಗೆ ತಲೆ ಸುತ್ತುತ್ತಿದೆ',
    'ದಯವಿಟ್ಟು ವೈದ್ಯರನ್ನು ಕರೆಯಿರಿ',
  ],
};

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

// Pose indices inside ReplayPoseAndHandsFrame.posePts:
// 0=nose, 1=L_shoulder, 2=R_shoulder, 3=L_elbow, 4=R_elbow, 5=L_wrist, 6=R_wrist
const REPLAY_POSE_CONNECTIONS: Array<[number, number]> = [
  [1, 2],
  [1, 3],
  [3, 5],
  [2, 4],
  [4, 6],
];

function drawPoseAndHandsReplay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: ReplayPoseAndHandsFrame
) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, width, height);

  // Draw pose upper-body skeleton (shoulders, elbows, wrists, nose)
  const pose = frame.posePts;
  if (pose.length === 7) {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const [a, b] of REPLAY_POSE_CONNECTIONS) {
      const ptA = pose[a];
      const ptB = pose[b];
      ctx.beginPath();
      ctx.moveTo(ptA.x * width, ptA.y * height);
      ctx.lineTo(ptB.x * width, ptB.y * height);
      ctx.stroke();
    }
    for (let i = 0; i < pose.length; i++) {
      const pt = pose[i];
      ctx.beginPath();
      ctx.arc(pt.x * width, pt.y * height, i === 0 ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? '#E0F2FE' : '#38BDF8';
      ctx.fill();
    }
  }

  // Draw detected hands in body-normalized position
  for (let h = 0; h < frame.hands.length; h++) {
    const lm = frame.hands[h];
    const strokeColor = h === 0 ? '#14B8A6' : '#F59E0B';
    const dotColor = h === 0 ? '#2DD4BF' : '#FBBF24';

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';

    for (const [a, b] of HAND_CONNECTIONS) {
      const ptA = lm[a];
      const ptB = lm[b];
      if (!ptA || !ptB) continue;
      ctx.beginPath();
      ctx.moveTo(ptA.x * width, ptA.y * height);
      ctx.lineTo(ptB.x * width, ptB.y * height);
      ctx.stroke();
    }

    for (let i = 0; i < lm.length; i++) {
      const pt = lm[i];
      ctx.beginPath();
      ctx.arc(pt.x * width, pt.y * height, i === 0 ? 4.5 : 2.5, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? '#FFFFFF' : dotColor;
      ctx.fill();
    }
  }
}

export const MotionSignPanel: React.FC<MotionSignPanelProps> = ({
  language,
  voiceSpeed,
  highContrast,
  cameraState,
  onStartCamera,
  motionSamples,
  onSaveMotionSample,
  onDeleteMotionSamplesByLabel,
  onConfirmedMessage,
  motionFrameHandlerRef,
}) => {
  const t = TRANSLATIONS[language];

  const [subMode, setSubMode] = useState<'recognize' | 'train'>('recognize');

  // Phrase labels management (only full sentence labels, defaulting cleanly by language)
  const [customPhrases, setCustomPhrases] = useState<string[]>([]);
  const [newPhraseInput, setNewPhraseInput] = useState('');
  const [selectedLabel, setSelectedLabel] = useState<string>(
    () => DEFAULT_PHRASE_OPTIONS[language][0]
  );

  // Keep selectedLabel aligned when language switches if user hasn't picked a saved sample
  useEffect(() => {
    const defaults = DEFAULT_PHRASE_OPTIONS[language];
    setSelectedLabel((prev) => {
      if (
        motionSamples.some((s) => s.label === prev) ||
        customPhrases.includes(prev) ||
        defaults.includes(prev)
      ) {
        return prev;
      }
      return defaults[0];
    });
  }, [language, motionSamples, customPhrases]);

  // Training capture state machine
  const [trainPhase, setTrainPhase] = useState<
    'idle' | 'countdown' | 'recording' | 'preview' | 'saving'
  >('idle');
  const [trainCountdownSec, setTrainCountdownSec] = useState(3);
  const [trainElapsedMs, setTrainElapsedMs] = useState(0);
  const [trainWarning, setTrainWarning] = useState<string | null>(null);
  const [previewSample, setPreviewSample] = useState<PreparedMotionSequence | null>(null);
  const [replayFrameIdx, setReplayFrameIdx] = useState(0);

  // Recognition single-phrase capture state machine (Start -> 3s -> Perform -> Stop)
  const [recPhase, setRecPhase] = useState<'idle' | 'countdown' | 'recording'>('idle');
  const [recCountdownSec, setRecCountdownSec] = useState(3);
  const [recElapsedMs, setRecElapsedMs] = useState(0);
  const [recWarning, setRecWarning] = useState<string | null>(null);
  const [matchResult, setMatchResult] = useState<MotionClassificationResult | null>(null);
  const [selectedPhrase, setSelectedPhrase] = useState('');

  // Confirm & Speak state
  const [isLoadingVoice, setIsLoadingVoice] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [confirmedBanner, setConfirmedBanner] = useState(false);

  // Frame collection refs (no per-frame React state churn)
  const trainPhaseRef = useRef(trainPhase);
  trainPhaseRef.current = trainPhase;
  const trainBufferRef = useRef<RawMotionFrame[]>([]);
  const trainStartMsRef = useRef<number>(0);

  const recPhaseRef = useRef(recPhase);
  recPhaseRef.current = recPhase;
  const recBufferRef = useRef<RawMotionFrame[]>([]);
  const recStartMsRef = useRef<number>(0);

  const motionSamplesRef = useRef(motionSamples);
  motionSamplesRef.current = motionSamples;

  const subModeRef = useRef(subMode);
  subModeRef.current = subMode;
  const autoBufferRef = useRef<RawMotionFrame[]>([]);
  const lastHandMsRef = useRef(0);
  const cooldownUntilRef = useRef(0);

  const trainCountdownTimerRef = useRef<number | null>(null);
  const trainTickTimerRef = useRef<number | null>(null);
  const recCountdownTimerRef = useRef<number | null>(null);
  const recTickTimerRef = useRef<number | null>(null);
  const replayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Filter strictly to v2 samples containing Pose + Hand data (ignoring any legacy v1 samples)
  const v2Samples = useMemo(
    () => motionSamples.filter((s) => s.version === 2 && s.frameCount === MOTION_TARGET_FRAMES),
    [motionSamples]
  );

  // Merged phrase list (trained v2 phrases + custom added + language defaults)
  const mergedPhrases = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    const addKey = (raw: string, delta: number) => {
      const clean = raw.trim().slice(0, MAX_MOTION_LABEL_LENGTH);
      if (!clean) return;
      const key = clean.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += delta;
      } else {
        map.set(key, { label: clean, count: delta });
      }
    };

    for (const sample of v2Samples) addKey(sample.label, 1);
    for (const phrase of customPhrases) addKey(phrase, 0);
    for (const def of DEFAULT_PHRASE_OPTIONS[language]) addKey(def, 0);

    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [v2Samples, customPhrases, language]);

  const trainedPhraseCount = useMemo(
    () => mergedPhrases.filter((p) => p.count >= MOTION_MIN_SAMPLES_PER_SIGN).length,
    [mergedPhrases]
  );

  const clearTrainTimers = useCallback(() => {
    if (trainCountdownTimerRef.current !== null) {
      window.clearInterval(trainCountdownTimerRef.current);
      trainCountdownTimerRef.current = null;
    }
    if (trainTickTimerRef.current !== null) {
      window.clearInterval(trainTickTimerRef.current);
      trainTickTimerRef.current = null;
    }
  }, []);

  const clearRecTimers = useCallback(() => {
    if (recCountdownTimerRef.current !== null) {
      window.clearInterval(recCountdownTimerRef.current);
      recCountdownTimerRef.current = null;
    }
    if (recTickTimerRef.current !== null) {
      window.clearInterval(recTickTimerRef.current);
      recTickTimerRef.current = null;
    }
  }, []);

  const stopTrainingCapture = useCallback(() => {
    clearTrainTimers();
    if (trainPhaseRef.current === 'countdown') {
      trainPhaseRef.current = 'idle';
      setTrainPhase('idle');
      setTrainElapsedMs(0);
      return;
    }
    if (trainPhaseRef.current !== 'recording') return;

    const frames = trainBufferRef.current;
    trainBufferRef.current = [];

    const prepared = buildMotionSequenceFromRawFrames(frames);
    if (!prepared) {
      trainPhaseRef.current = 'idle';
      setTrainPhase('idle');
      setTrainElapsedMs(0);
      setTrainWarning(t.motionTooFewFrames);
      return;
    }

    trainPhaseRef.current = 'preview';
    setPreviewSample(prepared);
    setReplayFrameIdx(0);
    setTrainPhase('preview');
  }, [clearTrainTimers, t.motionTooFewFrames]);

  const stopRecognitionCapture = useCallback(() => {
    clearRecTimers();
    if (recPhaseRef.current === 'countdown') {
      recPhaseRef.current = 'idle';
      setRecPhase('idle');
      setRecElapsedMs(0);
      return;
    }
    if (recPhaseRef.current !== 'recording') return;

    const frames = recBufferRef.current;
    recBufferRef.current = [];
    recPhaseRef.current = 'idle';
    setRecPhase('idle');
    setRecElapsedMs(0);

    const prepared = buildMotionSequenceFromRawFrames(frames);
    if (!prepared) {
      setRecWarning(t.motionTooFewFrames);
      return;
    }

    const result = classifyMotionSign(prepared.sequence, motionSamplesRef.current);
    setMatchResult(result);

    // One recording = one exact saved phrase (no Gemini, no word splitting)
    if (!result.isUncertain && result.label) {
      setSelectedPhrase(result.label);
    }
  }, [clearRecTimers, t.motionTooFewFrames]);

  const finishAutoCapture = useCallback(() => {
    const frames = autoBufferRef.current;
    autoBufferRef.current = [];
    const handFrames = frames.filter((f) => f.hands.length > 0);
    if (handFrames.length < 8) return;
    if (handFrames[handFrames.length - 1].timestamp - handFrames[0].timestamp < 800) return;
    const prepared = buildMotionSequenceFromRawFrames(frames);
    if (!prepared) return;
    const result = classifyMotionSign(prepared.sequence, motionSamplesRef.current);
    setRecWarning(null);
    setMatchResult(result);
    setSelectedPhrase(!result.isUncertain && result.label ? result.label : '');
    cooldownUntilRef.current = performance.now() + 4000;
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const frames = autoBufferRef.current;
      if (frames.length === 0) return;
      if (subModeRef.current !== 'recognize' || recPhaseRef.current !== 'idle') {
        autoBufferRef.current = [];
        return;
      }
      const tooLong = frames[frames.length - 1].timestamp - frames[0].timestamp > MOTION_RECOGNIZE_MAX_MS;
      if (tooLong || performance.now() - lastHandMsRef.current > 1000) finishAutoCapture();
    }, 200);
    return () => window.clearInterval(timer);
  }, [finishAutoCapture]);

  // Cancel active capture cleanly if camera turns off
  useEffect(() => {
    if (cameraState !== 'active') {
      if (trainPhaseRef.current === 'countdown' || trainPhaseRef.current === 'recording') {
        stopTrainingCapture();
      }
      if (recPhaseRef.current === 'countdown' || recPhaseRef.current === 'recording') {
        stopRecognitionCapture();
      }
    }
  }, [cameraState, stopTrainingCapture, stopRecognitionCapture]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      clearTrainTimers();
      clearRecTimers();
      motionFrameHandlerRef.current = null;
    };
  }, [clearTrainTimers, clearRecTimers, motionFrameHandlerRef]);

  // Receive live Pose + Hand frames from SignWorkspace camera loop
  useEffect(() => {
    motionFrameHandlerRef.current = (frame: RawMotionFrame) => {
      if (trainPhaseRef.current === 'recording') {
        trainBufferRef.current.push(frame);
     } else if (recPhaseRef.current === 'recording') {
        recBufferRef.current.push(frame);
      } else if (
        recPhaseRef.current === 'idle' &&
        subModeRef.current === 'recognize' &&
        performance.now() >= cooldownUntilRef.current
      ) {
        if (frame.hands.length > 0) lastHandMsRef.current = performance.now();
        if (frame.hands.length > 0 || autoBufferRef.current.length > 0) {
          autoBufferRef.current.push(frame);
        }
      }
    };
    return () => {
      motionFrameHandlerRef.current = null;
    };
  }, [motionFrameHandlerRef]);

  // Animated 30-frame Pose + Hand replay loop
  const replayFrames = useMemo(() => {
    if (!previewSample) return [];
    return buildReplayFramesFromSequence(previewSample.sequence);
  }, [previewSample]);

  useEffect(() => {
    if (trainPhase !== 'preview' || replayFrames.length === 0) return;
    const timer = window.setInterval(() => {
      setReplayFrameIdx((prev) => (prev + 1) % replayFrames.length);
    }, 60);
    return () => window.clearInterval(timer);
  }, [trainPhase, replayFrames]);

  useEffect(() => {
    if (trainPhase !== 'preview' || replayFrames.length === 0) return;
    const canvas = replayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const fr = replayFrames[replayFrameIdx] ?? replayFrames[0];
    if (fr) {
      drawPoseAndHandsReplay(ctx, canvas.width, canvas.height, fr);
    }
  }, [trainPhase, replayFrames, replayFrameIdx]);

  // Start Training: 3s countdown -> record full phrase gesture -> Stop
  const handleStartTraining = () => {
    if (cameraState !== 'active' || !selectedLabel.trim() || trainPhase !== 'idle') return;
    setTrainWarning(null);
    setPreviewSample(null);
    trainBufferRef.current = [];

    let remaining = 3;
    setTrainCountdownSec(remaining);
    trainPhaseRef.current = 'countdown';
    setTrainPhase('countdown');

    clearTrainTimers();
    trainCountdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        setTrainCountdownSec(remaining);
      } else {
        if (trainCountdownTimerRef.current !== null) {
          window.clearInterval(trainCountdownTimerRef.current);
          trainCountdownTimerRef.current = null;
        }
        trainStartMsRef.current = performance.now();
        trainBufferRef.current = [];
        trainPhaseRef.current = 'recording';
        setTrainElapsedMs(0);
        setTrainPhase('recording');

        trainTickTimerRef.current = window.setInterval(() => {
          const elapsed = performance.now() - trainStartMsRef.current;
          if (elapsed >= MOTION_TRAIN_MAX_MS) {
            setTrainElapsedMs(MOTION_TRAIN_MAX_MS);
            stopTrainingCapture();
          } else {
            setTrainElapsedMs(elapsed);
          }
        }, 100);
      }
    }, 1000);
  };

  const handleSavePreview = async () => {
    if (!previewSample || !selectedLabel.trim() || trainPhase === 'saving') return;
    trainPhaseRef.current = 'saving';
    setTrainPhase('saving');
    const saved = await onSaveMotionSample({
      label: selectedLabel.trim().slice(0, MAX_MOTION_LABEL_LENGTH),
      handCount: previewSample.handCount,
      frameCount: 30,
      sequence: previewSample.sequence,
    });
    setPreviewSample(null);
    setTrainElapsedMs(0);
    trainPhaseRef.current = 'idle';
    setTrainPhase('idle');
    if (!saved) {
      setTrainWarning(t.motionTooFewFrames);
    }
  };

  const handleRetakePreview = () => {
    setPreviewSample(null);
    setTrainElapsedMs(0);
    trainPhaseRef.current = 'idle';
    setTrainPhase('idle');
  };

  const handleAddPhraseLabel = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPhraseInput.trim().slice(0, MAX_MOTION_LABEL_LENGTH);
    if (!clean) return;
    setCustomPhrases((prev) =>
      prev.some((x) => x.toLowerCase() === clean.toLowerCase()) ? prev : [clean, ...prev]
    );
    setSelectedLabel(clean);
    setNewPhraseInput('');
  };

  // Start Recognition: 3s countdown -> record one phrase -> Stop -> DTW k=3 Top 3
  const handleStartRecognition = () => {
    if (cameraState !== 'active' || recPhase !== 'idle') return;
    setRecWarning(null);
    recBufferRef.current = [];

    let remaining = 3;
    setRecCountdownSec(remaining);
    recPhaseRef.current = 'countdown';
    setRecPhase('countdown');

    clearRecTimers();
    recCountdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        setRecCountdownSec(remaining);
      } else {
        if (recCountdownTimerRef.current !== null) {
          window.clearInterval(recCountdownTimerRef.current);
          recCountdownTimerRef.current = null;
        }
        recStartMsRef.current = performance.now();
        recBufferRef.current = [];
        recPhaseRef.current = 'recording';
        setRecElapsedMs(0);
        setRecPhase('recording');

        recTickTimerRef.current = window.setInterval(() => {
          const elapsed = performance.now() - recStartMsRef.current;
          if (elapsed >= MOTION_RECOGNIZE_MAX_MS) {
            setRecElapsedMs(MOTION_RECOGNIZE_MAX_MS);
            stopRecognitionCapture();
          } else {
            setRecElapsedMs(elapsed);
          }
        }, 100);
      }
    }, 1000);
  };

  const handleConfirmAndSend = () => {
    const clean = selectedPhrase.trim();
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

    onConfirmedMessage(clean);
    setConfirmedBanner(true);
    window.setTimeout(() => setConfirmedBanner(false), 3000);
  };

  const handleStopVoice = () => {
    stopSpeaking();
    setIsLoadingVoice(false);
    setIsSpeaking(false);
  };

  const selectedLabelSampleCount = useMemo(() => {
    const key = selectedLabel.trim().toLowerCase();
    return v2Samples.filter((s) => s.label.trim().toLowerCase() === key).length;
  }, [v2Samples, selectedLabel]);

  return (
    <div className="space-y-4">
      {/* Sub-mode switcher: Recognize Phrase | Train Phrase */}
      <div
        className={`flex items-center gap-1.5 p-1 rounded-2xl w-fit ${
          highContrast ? 'bg-white border-2 border-black' : 'bg-slate-200/70'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            if (trainPhase === 'countdown' || trainPhase === 'recording') stopTrainingCapture();
            setSubMode('recognize');
          }}
          className={`min-h-[40px] px-4 py-1.5 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
            subMode === 'recognize'
              ? highContrast
                ? 'bg-black text-white'
                : 'bg-[#0F766E] text-white shadow-sm'
              : 'text-slate-800 hover:text-black'
          }`}
        >
          {t.motionRecognizeSubMode}
        </button>
        <button
          type="button"
          onClick={() => {
            if (recPhase === 'countdown' || recPhase === 'recording') stopRecognitionCapture();
            setSubMode('train');
          }}
          className={`min-h-[40px] px-4 py-1.5 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
            subMode === 'train'
              ? highContrast
                ? 'bg-black text-white'
                : 'bg-[#0F766E] text-white shadow-sm'
              : 'text-slate-800 hover:text-black'
          }`}
        >
          {t.motionTrainSubMode} ({trainedPhraseCount})
        </button>
      </div>

      {/* Visibility instruction */}
      <div
        className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2 ${
          highContrast
            ? 'bg-white border-2 border-black text-black'
            : 'bg-sky-50 border-sky-200 text-sky-950'
        }`}
      >
        <span>{t.motionKeepVisible}</span>
      </div>

      {subMode === 'train' ? (
        <section
          className={`rounded-2xl p-4 sm:p-5 border space-y-4 ${
            highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">{t.motionTrainSubMode}</h2>
              <p className={`text-xs ${highContrast ? 'text-black' : 'text-slate-600'}`}>
                {t.motionSelectLabel} (min {MOTION_MIN_SAMPLES_PER_SIGN})
              </p>
            </div>
            {selectedLabelSampleCount > 0 && trainPhase === 'idle' && (
              <button
                type="button"
                onClick={() => void onDeleteMotionSamplesByLabel(selectedLabel)}
                className="min-h-[36px] px-3 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.motionDeleteSamplesForLabel}</span>
              </button>
            )}
          </div>

          {/* Add custom full-sentence phrase */}
          <form onSubmit={handleAddPhraseLabel} className="flex items-center gap-2">
            <input
              type="text"
              value={newPhraseInput}
              maxLength={MAX_MOTION_LABEL_LENGTH}
              onChange={(e) => setNewPhraseInput(e.target.value)}
              placeholder={t.motionAddPhrasePlaceholder}
              className={`flex-1 min-h-[42px] px-3 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 ${
                highContrast
                  ? 'border-2 border-black bg-white text-black focus:ring-black'
                  : 'border border-slate-300 bg-slate-50 text-slate-900 focus:ring-[#0F766E] focus:bg-white'
              }`}
            />
            <button
              type="submit"
              disabled={!newPhraseInput.trim()}
              className={`min-h-[42px] px-4 rounded-xl font-bold text-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${
                highContrast
                  ? 'bg-black text-white'
                  : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
              }`}
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t.addSignBtn}</span>
            </button>
          </form>

          {/* Selectable phrase list */}
          <div className="max-h-[190px] overflow-y-auto pr-1 flex flex-col gap-1.5">
            {mergedPhrases.map((item) => {
              const isSelected =
                item.label.trim().toLowerCase() === selectedLabel.trim().toLowerCase();
              const ready = item.count >= MOTION_MIN_SAMPLES_PER_SIGN;
              return (
                <button
                  key={item.label.toLowerCase()}
                  type="button"
                  disabled={trainPhase !== 'idle'}
                  onClick={() => setSelectedLabel(item.label)}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-60 ${
                    isSelected
                      ? highContrast
                        ? 'bg-black text-white border-2 border-black'
                        : 'bg-[#0F766E] text-white'
                      : highContrast
                        ? 'bg-white border-2 border-black text-black'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {ready && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    <span>{item.label}</span>
                  </span>
                  <span className="opacity-85 tabular-nums shrink-0">({item.count}/{MOTION_MIN_SAMPLES_PER_SIGN})</span>
                </button>
              );
            })}
          </div>

          {trainWarning && (
            <div
              role="status"
              className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{trainWarning}</span>
            </div>
          )}

          {/* Training Flow: Start -> 3s Countdown -> Recording -> Stop -> 30-frame Replay -> Save/Retake */}
          {trainPhase === 'idle' && (
            <div>
              {cameraState !== 'active' ? (
                <button
                  type="button"
                  onClick={onStartCamera}
                  className={`w-full min-h-[48px] px-5 rounded-xl font-bold text-sm cursor-pointer ${
                    highContrast
                      ? 'bg-black text-white'
                      : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
                  }`}
                >
                  {t.startCamera}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartTraining}
                  disabled={!selectedLabel.trim()}
                  className={`w-full min-h-[48px] px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 ${
                    highContrast
                      ? 'bg-black text-white'
                      : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>{t.motionStartTraining} (3s)</span>
                </button>
              )}
            </div>
          )}

          {trainPhase === 'countdown' && (
            <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-full bg-[#0F766E] text-white font-extrabold text-xl flex items-center justify-center tabular-nums">
                  {trainCountdownSec}
                </span>
                <div>
                  <div className="font-bold text-sm text-teal-950">{t.countdownGetReady}</div>
                  <div className="text-xs text-teal-800">{selectedLabel}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={stopTrainingCapture}
                className="min-h-[40px] px-3.5 rounded-xl bg-white border border-slate-300 text-slate-900 font-bold text-xs cursor-pointer"
              >
                {t.cancelCapture}
              </button>
            </div>
          )}

          {trainPhase === 'recording' && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-rose-900">
                  {t.motionRecordingMovement}
                </span>
                <span className="text-sm font-extrabold tabular-nums text-rose-800">
                  {(trainElapsedMs / 1000).toFixed(1)}s / 15s
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-rose-200 overflow-hidden">
                <div
                  className="h-full bg-rose-600 transition-all duration-100"
                  style={{
                    width: `${Math.min(100, (trainElapsedMs / MOTION_TRAIN_MAX_MS) * 100)}%`,
                  }}
                />
              </div>
              <button
                type="button"
                onClick={stopTrainingCapture}
                className="w-full min-h-[46px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current shrink-0" />
                <span>{t.motionStopRecording}</span>
              </button>
            </div>
          )}

          {(trainPhase === 'preview' || trainPhase === 'saving') && previewSample && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-700">
                <span>{t.motionReplayTitle}</span>
                <span className="tabular-nums">
                  {replayFrameIdx + 1}/30
                </span>
              </div>
              <canvas
                ref={replayCanvasRef}
                width={360}
                height={220}
                className="w-full h-[185px] rounded-xl bg-slate-950 border border-slate-800"
              />
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRetakePreview}
                  disabled={trainPhase === 'saving'}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-900 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>{t.motionRetake}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleSavePreview()}
                  disabled={trainPhase === 'saving'}
                  className={`flex-1 min-h-[44px] px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                    highContrast
                      ? 'bg-black text-white'
                      : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
                  }`}
                >
                  {trainPhase === 'saving' ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Check className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {trainPhase === 'saving' ? t.motionSaving : t.motionSaveSample}
                  </span>
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        /* RECOGNIZE PHRASE: Start -> 3s Countdown -> Perform -> Stop -> Top 3 Matches -> Confirm & Send */
        <div className="space-y-4">
          <section
            className={`rounded-2xl p-4 sm:p-5 border space-y-3.5 ${
              highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">{t.motionRecognizeSubMode}</h2>
              <span className="text-xs font-bold tabular-nums text-slate-600">
                {trainedPhraseCount} {t.signsCountLabel} (min {MOTION_MIN_SAMPLES_PER_SIGN})
              </span>
            </div>

            <p className={`text-xs ${highContrast ? 'text-black' : 'text-slate-600'}`}>
              {t.motionRecognizeHint}
            </p>

            {trainedPhraseCount === 0 && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold">
                {t.motionNeedTrainedSigns}
              </div>
            )}

            {recWarning && (
              <div
                role="status"
                className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{recWarning}</span>
              </div>
            )}

            {recPhase === 'idle' && (
              cameraState !== 'active' ? (
                <button
                  type="button"
                  onClick={onStartCamera}
                  className={`w-full min-h-[48px] px-5 rounded-xl font-bold text-sm cursor-pointer ${
                    highContrast
                      ? 'bg-black text-white'
                      : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
                  }`}
                >
                  {t.startCamera}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartRecognition}
                  className={`w-full min-h-[48px] px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${
                    highContrast
                      ? 'bg-black text-white'
                      : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>{t.motionStartRecognize} (3s)</span>
                </button>
              )
            )}

            {recPhase === 'countdown' && (
              <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-full bg-[#0F766E] text-white font-extrabold text-xl flex items-center justify-center tabular-nums">
                    {recCountdownSec}
                  </span>
                  <span className="font-bold text-sm text-teal-950">{t.countdownGetReady}</span>
                </div>
                <button
                  type="button"
                  onClick={stopRecognitionCapture}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white border border-slate-300 text-slate-900 font-bold text-xs cursor-pointer"
                >
                  {t.cancelCapture}
                </button>
              </div>
            )}

            {recPhase === 'recording' && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-rose-900">
                  <span>{t.motionRecordingMovement}</span>
                  <span className="tabular-nums">
                    {(recElapsedMs / 1000).toFixed(1)}s / 15s
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-rose-200 overflow-hidden">
                  <div
                    className="h-full bg-rose-600 transition-all duration-100"
                    style={{
                      width: `${Math.min(100, (recElapsedMs / MOTION_RECOGNIZE_MAX_MS) * 100)}%`,
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={stopRecognitionCapture}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-current shrink-0" />
                  <span>{t.motionStopRecording}</span>
                </button>
              </div>
            )}

            {/* Top 3 Matches + Not Sure Banner */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {t.motionTopMatchesLabel}
                </span>
                {matchResult && (
                  <span
                    className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-lg ${
                      matchResult.isUncertain
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-teal-100 text-teal-900'
                    }`}
                  >
                    {matchResult.isUncertain
                      ? t.notSure
                      : `${Math.round(matchResult.confidence * 100)}%`}
                  </span>
                )}
              </div>

              {!matchResult ? (
                <p className={`text-sm ${highContrast ? 'text-black' : 'text-slate-500'}`}>
                  {t.motionNoResultYet}
                </p>
              ) : (
                <>
                  {matchResult.isUncertain && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-bold">
                      {t.notSure} — {t.motionTopMatchesLabel}
                    </div>
                  )}

                  {matchResult.topMatches.length === 0 ? (
                    <p className="text-xs font-semibold text-amber-900">
                      {t.motionNeedTrainedSigns}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {matchResult.topMatches.map((cand) => {
                        const isPicked = selectedPhrase === cand.label;
                        return (
                          <button
                            key={cand.label}
                            type="button"
                            onClick={() => setSelectedPhrase(cand.label)}
                            className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl font-bold text-sm flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                              isPicked
                                ? highContrast
                                  ? 'bg-black text-white border-2 border-black'
                                  : 'bg-[#0F766E] text-white'
                                : highContrast
                                  ? 'bg-white border-2 border-black text-black'
                                  : 'bg-slate-50 border border-slate-200 text-slate-900 hover:border-[#0F766E]'
                            }`}
                          >
                            <span>{cand.label}</span>
                            <span
                              className={`text-xs font-bold tabular-nums shrink-0 ${
                                isPicked ? 'text-teal-100' : 'text-[#0F766E]'
                              }`}
                            >
                              {Math.round(cand.confidence * 100)}%
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          {/* Confirm & Send Exact Saved Sentence */}
          <section
            aria-label={t.motionSelectedSentenceLabel}
            className={`rounded-2xl p-4 sm:p-5 border space-y-3 ${
              highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
            }`}
          >
            <h3 className="text-base font-bold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0F766E] shrink-0" />
              <span>{t.motionSelectedSentenceLabel}</span>
            </h3>

            <div
              className={`min-h-[54px] w-full rounded-xl p-3 text-base font-bold flex items-center ${
                highContrast
                  ? 'border-2 border-black bg-white text-black'
                  : selectedPhrase
                    ? 'border border-teal-200 bg-teal-50/70 text-teal-950'
                    : 'border border-slate-200 bg-slate-50 text-slate-400 font-medium'
              }`}
            >
              {selectedPhrase || t.motionTopMatchesLabel}
            </div>

            {ttsError && (
              <div
                role="alert"
                className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-xs flex items-center gap-2 font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{ttsError}</span>
              </div>
            )}

            {confirmedBanner && (
              <div
                role="status"
                className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs flex items-center gap-2 font-medium"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t.confirmedNotice}</span>
              </div>
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleConfirmAndSend}
                disabled={!selectedPhrase.trim() || isLoadingVoice}
                className={`flex-1 min-h-[48px] px-5 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                  highContrast
                    ? 'bg-black text-white'
                    : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
                }`}
              >
                {isLoadingVoice ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {isLoadingVoice
                    ? t.loadingVoiceBtn
                    : isSpeaking
                      ? t.speakingNow
                      : t.motionConfirmAndSendBtn}
                </span>
              </button>

              {(isSpeaking || isLoadingVoice) && (
                <button
                  type="button"
                  onClick={handleStopVoice}
                  className="min-h-[48px] px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 font-bold text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-slate-900" />
                  <span>{t.stopSpeakingBtn}</span>
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
