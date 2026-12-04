import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  RotateCcw,
  PlusCircle,
  Layers,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Search,
  Trash2,
  Plus,
  X,
  Volume2,
  User,
} from 'lucide-react';
import { FilesetResolver, HandLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision';
import { Language, MotionSample, SignLabelEntry, SignSample, VoiceSpeed } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import {
  classifySign,
  ClassificationResult,
  LandmarkPoint,
  MIN_SAMPLES_PER_SIGN,
  normalizeHandsLandmarks,
  SignMatchCandidate,
  STABILITY_DURATION_MS,
} from '../utils/knn';
import { RawMotionFrame } from '../utils/motionDtw';
import { MotionSignPanel } from './MotionSignPanel';
import { ReviewConfirmBar } from './ReviewConfirmBar';

export interface SignWorkspaceProps {
  variant: 'standalone' | 'chat';
  language: Language;
  voiceSpeed: VoiceSpeed;
  highContrast: boolean;
  signLabels: SignLabelEntry[];
  motionSamples?: MotionSample[];
  saveError: string | null;
  onDismissSaveError: () => void;
  onAddSignLabel: (label: string) => void;
  onDeleteSignLabel: (id: string) => void;
  onLoadHospitalPresets: () => void;
  onRenameLabel: (id: string, newLabel: string) => void;
  onAddSamples: (id: string, samples: SignSample[]) => void;
  onResetLabel: (id: string) => void;
  onResetAll: () => void;
  onSaveMotionSample?: (input: {
    label: string;
    handCount: 1 | 2;
    frameCount: 30;
    sequence: number[];
  }) => Promise<boolean>;
  onDeleteMotionSamplesByLabel?: (label: string) => Promise<void>;
  // Standalone ReviewConfirmBar callback
  onConfirmedMessage?: (text: string) => void;
  // Chat-variant props
  recognitionPaused?: boolean;
  chatDraft?: string;
  onChatDraftChange?: (val: string) => void;
  onChatSend?: () => void;
  chatSpeechStatus?: 'idle' | 'loading' | 'speaking';
}

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const POSE_UPPER_CONNECTIONS: Array<[number, number]> = [
  [11, 12], // shoulders
  [11, 13], // L upper arm
  [13, 15], // L forearm
  [12, 14], // R upper arm
  [14, 16], // R forearm
];
const POSE_UPPER_POINTS = [0, 11, 12, 13, 14, 15, 16];

interface CountdownState {
  labelId: string;
  mode: 'single' | 'burst';
  secondsLeft: number;
}

export const SignWorkspace: React.FC<SignWorkspaceProps> = ({
  variant,
  language,
  voiceSpeed,
  highContrast,
  signLabels,
  motionSamples = [],
  saveError,
  onDismissSaveError,
  onAddSignLabel,
  onDeleteSignLabel,
  onLoadHospitalPresets,
  onRenameLabel,
  onAddSamples,
  onResetLabel,
  onResetAll,
  onSaveMotionSample,
  onDeleteMotionSamplesByLabel,
  onConfirmedMessage,
  recognitionPaused = false,
  chatDraft = '',
  onChatDraftChange,
  onChatSend,
  chatSpeechStatus = 'idle',
}) => {
  const t = TRANSLATIONS[language];

  const [tab, setTab] = useState<'recognize' | 'train' | 'motion'>('recognize');
  const [cameraState, setCameraState] = useState<'idle' | 'loading' | 'active' | 'denied'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [captureWarning, setCaptureWarning] = useState<string | null>(null);
  const [handsCount, setHandsCount] = useState<0 | 1 | 2>(0);
  const [classification, setClassification] = useState<ClassificationResult>({
    labelId: null,
    label: null,
    confidence: 0,
    isUncertain: true,
    topMatches: [],
  });
  const [stickyTopMatches, setStickyTopMatches] = useState<SignMatchCandidate[]>([]);
  const [stabilityProgress, setStabilityProgress] = useState(0);

  // Training search + add sign state
  const [searchQuery, setSearchQuery] = useState('');
  const [newSignName, setNewSignName] = useState('');

  // 3-second countdown + burst state
  const [countdown, setCountdown] = useState<CountdownState | null>(null);
  const [burstLabelId, setBurstLabelId] = useState<string | null>(null);

  // Standalone patient review state
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [draftText, setDraftText] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  const poseLoadingRef = useRef<Promise<PoseLandmarker | null> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const latestNormalizedRef = useRef<{ vector: number[]; handCount: 1 | 2 } | null>(null);

  const countdownTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const motionFrameHandlerRef = useRef<((frame: RawMotionFrame) => void) | null>(null);

  const tabRef = useRef(tab);
  tabRef.current = tab;
  const signLabelsRef = useRef(signLabels);
  signLabelsRef.current = signLabels;
  const recognitionPausedRef = useRef(recognitionPaused);
  recognitionPausedRef.current = recognitionPaused;
  const chatDraftRef = useRef(chatDraft);
  chatDraftRef.current = chatDraft;
  const onChatDraftChangeRef = useRef(onChatDraftChange);
  onChatDraftChangeRef.current = onChatDraftChange;

  const stableStateRef = useRef<{
    labelId: string | null;
    startTime: number;
    committedAt: number;
    lastCommittedId: string | null;
  }>({
    labelId: null,
    startTime: 0,
    committedAt: 0,
    lastCommittedId: null,
  });

  const clearCountdownAndBurst = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (burstTimerRef.current !== null) {
      window.clearInterval(burstTimerRef.current);
      burstTimerRef.current = null;
    }
    setCountdown(null);
    setBurstLabelId(null);
  }, []);

  const stopCamera = useCallback(() => {
    clearCountdownAndBurst();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    latestNormalizedRef.current = null;
    setHandsCount(0);
    setStabilityProgress(0);
    setCameraState('idle');
  }, [clearCountdownAndBurst]);

  // Pause and clear transient word detection state whenever leaving static Recognize or during Doctor's turn
  useEffect(() => {
    if (tab !== 'recognize' || recognitionPaused) {
      stableStateRef.current = {
        labelId: null,
        startTime: 0,
        committedAt: 0,
        lastCommittedId: null,
      };
      setStabilityProgress(0);
      setClassification({
        labelId: null,
        label: null,
        confidence: 0,
        isUncertain: true,
        topMatches: [],
      });
    }
  }, [tab, recognitionPaused]);

  useEffect(() => {
    return () => {
      stopCamera();
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
      poseLandmarkerRef.current?.close();
      poseLandmarkerRef.current = null;
    };
  }, [stopCamera]);

  const appendWordToReview = useCallback(
    (word: string) => {
      const clean = word.trim();
      if (!clean) return;
      if (variant === 'chat') {
        const current = chatDraftRef.current.trim();
        onChatDraftChangeRef.current?.(current ? `${current} ${clean}` : clean);
      } else {
        setSelectedWords((prev) => {
          const next = [...prev, clean];
          setDraftText(next.join(' '));
          return next;
        });
      }
    },
    [variant]
  );

  const drawLandmarks = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    hands: LandmarkPoint[][],
    pose: LandmarkPoint[] | null = null
  ) => {
    ctx.clearRect(0, 0, width, height);

    // Draw upper-body pose landmarks (nose, shoulders, elbows, wrists) in Motion Signs tab
    if (pose && pose.length >= 17) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (const [a, b] of POSE_UPPER_CONNECTIONS) {
        const ptA = pose[a];
        const ptB = pose[b];
        if (!ptA || !ptB) continue;
        ctx.beginPath();
        ctx.moveTo(ptA.x * width, ptA.y * height);
        ctx.lineTo(ptB.x * width, ptB.y * height);
        ctx.stroke();
      }
      for (const idx of POSE_UPPER_POINTS) {
        const pt = pose[idx];
        if (!pt) continue;
        ctx.beginPath();
        ctx.arc(pt.x * width, pt.y * height, idx === 0 ? 5 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#38BDF8';
        ctx.fill();
      }
    }

    for (let h = 0; h < hands.length; h++) {
      const lm = hands[h];
      const strokeColor = h === 0 ? '#14B8A6' : '#F59E0B';
      const dotColor = h === 0 ? '#0F766E' : '#D97706';

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 3;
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
        ctx.arc(pt.x * width, pt.y * height, i === 0 ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#FFFFFF' : dotColor;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = dotColor;
        ctx.stroke();
      }
    }
  };

  const ensurePoseLandmarker = useCallback(async (): Promise<PoseLandmarker | null> => {
    if (poseLandmarkerRef.current) return poseLandmarkerRef.current;
    if (poseLoadingRef.current) return poseLoadingRef.current;
    poseLoadingRef.current = (async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks('/mediapipe-wasm');
        const created = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/models/pose_landmarker_lite.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.45,
          minPosePresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
        });
        poseLandmarkerRef.current = created;
        return created;
      } catch {
        return null;
      } finally {
        poseLoadingRef.current = null;
      }
    })();
    return poseLoadingRef.current;
  }, []);

  useEffect(() => {
    if (tab === 'motion' && cameraState === 'active') {
      void ensurePoseLandmarker();
    }
  }, [tab, cameraState, ensurePoseLandmarker]);

  const runDetectionLoop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;

    if (!video || !canvas || !landmarker || !streamRef.current) {
      return;
    }

    if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      const nowMs = performance.now();
      if (video.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = video.currentTime;
        const result = landmarker.detectForVideo(video, nowMs);
        const rawHands = (result.landmarks ?? []) as LandmarkPoint[][];
        const handednesses = (result.handednesses ?? []).map(
          (h) => h[0]?.categoryName ?? ''
        );

        let poseLandmarks: LandmarkPoint[] | null = null;
        if (tabRef.current === 'motion' && poseLandmarkerRef.current) {
          const poseResult = poseLandmarkerRef.current.detectForVideo(video, nowMs);
          const firstPose = poseResult.landmarks?.[0] as LandmarkPoint[] | undefined;
          if (firstPose && firstPose.length >= 17) {
            poseLandmarks = firstPose;
          }
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawLandmarks(
            ctx,
            canvas.width,
            canvas.height,
            rawHands,
            tabRef.current === 'motion' ? poseLandmarks : null
          );
        }

        const count = Math.min(2, rawHands.length) as 0 | 1 | 2;
        setHandsCount(count);

        if (tabRef.current === 'motion') {
          motionFrameHandlerRef.current?.({
            timestamp: nowMs,
            hands: rawHands,
            handednesses,
            pose: poseLandmarks,
          });
        }

        const shouldDetectWords =
          tabRef.current === 'recognize' && !recognitionPausedRef.current;

        if (count > 0) {
          const normalized = normalizeHandsLandmarks(rawHands, handednesses);
          latestNormalizedRef.current = normalized;

          if (normalized && shouldDetectWords) {
            const cls = classifySign(normalized, signLabelsRef.current);
            setClassification(cls);
            if (cls.topMatches.length > 0) {
              setStickyTopMatches(cls.topMatches);
            }

            const st = stableStateRef.current;
            if (!cls.isUncertain && cls.labelId && cls.label) {
              if (st.labelId === cls.labelId) {
                const elapsed = nowMs - st.startTime;
                const pct = Math.min(1, elapsed / STABILITY_DURATION_MS);
                setStabilityProgress(pct);

                const cooldownElapsed = nowMs - st.committedAt > 1800;
                const changedSinceCommit = st.lastCommittedId !== cls.labelId || cooldownElapsed;

                if (elapsed >= STABILITY_DURATION_MS && changedSinceCommit) {
                  const committedWord = cls.label;
                  st.committedAt = nowMs;
                  st.lastCommittedId = cls.labelId;
                  st.startTime = nowMs;
                  setStabilityProgress(0);
                  appendWordToReview(committedWord);
                }
              } else {
                st.labelId = cls.labelId;
                st.startTime = nowMs;
                setStabilityProgress(0);
              }
            } else {
              st.labelId = null;
              st.startTime = 0;
              setStabilityProgress(0);
            }
          }
        } else {
          latestNormalizedRef.current = null;
          if (shouldDetectWords) {
            setClassification({
              labelId: null,
              label: null,
              confidence: 0,
              isUncertain: true,
              topMatches: [],
            });
            stableStateRef.current.labelId = null;
            stableStateRef.current.lastCommittedId = null;
            setStabilityProgress(0);
          }
        }
      }
    }

    rafRef.current = requestAnimationFrame(runDetectionLoop);
  }, [appendWordToReview]);

  const startCamera = async () => {
    setCameraError(null);
    setCaptureWarning(null);
    setCameraState('loading');

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState('denied');
      setCameraError(t.cameraDenied);
      return;
    }

    try {
      if (!landmarkerRef.current) {
        const vision = await FilesetResolver.forVisionTasks('/mediapipe-wasm');
        landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/models/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.5,
        });
      }
      if (tabRef.current === 'motion') {
        await ensurePoseLandmarker();
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setCameraState('active');
      rafRef.current = requestAnimationFrame(runDetectionLoop);
    } catch {
      stopCamera();
      setCameraState('denied');
      setCameraError(t.cameraDenied);
    }
  };

  const executeCapture = useCallback(
    (labelId: string, mode: 'single' | 'burst') => {
      if (mode === 'single') {
        const sample = latestNormalizedRef.current;
        if (!sample) {
          setCaptureWarning(t.noHandsAtCapture);
          return;
        }
        onAddSamples(labelId, [{ vector: sample.vector, handCount: sample.handCount }]);
        return;
      }

      setBurstLabelId(labelId);
      let ticks = 0;
      const collected: SignSample[] = [];

      burstTimerRef.current = window.setInterval(() => {
        const sample = latestNormalizedRef.current;
        if (sample) {
          collected.push({ vector: sample.vector, handCount: sample.handCount });
        }
        ticks += 1;
        if (ticks >= 5) {
          if (burstTimerRef.current !== null) {
            window.clearInterval(burstTimerRef.current);
            burstTimerRef.current = null;
          }
          if (collected.length > 0) {
            onAddSamples(labelId, collected);
          } else {
            setCaptureWarning(t.noHandsAtCapture);
          }
          setBurstLabelId(null);
        }
      }, 130);
    },
    [onAddSamples, t.noHandsAtCapture]
  );

  const startCountdownCapture = (labelId: string, mode: 'single' | 'burst') => {
    if (cameraState !== 'active' || countdown || burstLabelId) return;
    setCaptureWarning(null);

    let remaining = 3;
    setCountdown({ labelId, mode, secondsLeft: remaining });

    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        setCountdown({ labelId, mode, secondsLeft: remaining });
      } else {
        if (countdownTimerRef.current !== null) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdown(null);
        executeCapture(labelId, mode);
      }
    }, 1000);
  };

  const handleAddNewSign = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSignName.trim().slice(0, 40);
    if (!trimmed) return;
    onAddSignLabel(trimmed);
    setNewSignName('');
    setSearchQuery('');
  };

  const trainedLabelCount = useMemo(
    () =>
      signLabels.filter((entry) => {
        if (!entry.label.trim()) return false;
        const oneHand = entry.samples.filter((s) => s.handCount === 1).length;
        const twoHand = entry.samples.filter((s) => s.handCount === 2).length;
        return oneHand >= MIN_SAMPLES_PER_SIGN || twoHand >= MIN_SAMPLES_PER_SIGN;
      }).length,
    [signLabels]
  );

  const filteredLabels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return signLabels;
    return signLabels.filter((entry) => entry.label.toLowerCase().includes(q));
  }, [signLabels, searchQuery]);

  const activeTopMatches =
    !recognitionPaused && tab === 'recognize'
      ? classification.topMatches.length > 0
        ? classification.topMatches
        : stickyTopMatches
      : [];

  const tabsAndCameraBar = (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div
        className={`inline-flex p-1 rounded-2xl ${
          highContrast ? 'bg-white border-2 border-black' : 'bg-slate-200/70'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            clearCountdownAndBurst();
            setTab('recognize');
          }}
          className={`min-h-[44px] px-4 sm:px-5 py-2 rounded-xl font-bold text-sm transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'recognize'
              ? highContrast
                ? 'bg-black text-white'
                : 'bg-[#0F766E] text-white shadow-sm'
              : 'text-slate-800 hover:text-black'
          }`}
        >
          {t.recognitionMode}
        </button>
        <button
          type="button"
          onClick={() => setTab('train')}
          className={`min-h-[44px] px-4 sm:px-5 py-2 rounded-xl font-bold text-sm transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'train'
              ? highContrast
                ? 'bg-black text-white'
                : 'bg-[#0F766E] text-white shadow-sm'
              : 'text-slate-800 hover:text-black'
          }`}
        >
          {t.trainingMode} ({signLabels.length})
        </button>
        {variant === 'standalone' && (
          <button
            type="button"
            onClick={() => {
              clearCountdownAndBurst();
              setTab('motion');
            }}
            className={`min-h-[44px] px-4 sm:px-5 py-2 rounded-xl font-bold text-sm transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'motion'
                ? highContrast
                  ? 'bg-black text-white'
                  : 'bg-[#0F766E] text-white shadow-sm'
                : 'text-slate-800 hover:text-black'
            }`}
          >
            {t.motionMode}
          </button>
        )}
      </div>

      {cameraState === 'active' ? (
        <button
          type="button"
          onClick={stopCamera}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <CameraOff className="w-4 h-4 shrink-0" />
          <span>{t.stopCamera}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={startCamera}
          disabled={cameraState === 'loading'}
          className={`min-h-[44px] px-4 sm:px-5 py-2 rounded-xl font-bold text-sm flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60 ${
            highContrast
              ? 'bg-black text-white'
              : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
          }`}
        >
          {cameraState === 'loading' ? (
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          ) : (
            <Camera className="w-4 h-4 shrink-0" />
          )}
          <span>{cameraState === 'loading' ? t.cameraLoading : t.startCamera}</span>
        </button>
      )}
    </div>
  );

  const saveErrorBanner = saveError ? (
    <div
      role="alert"
      className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-sm flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2 font-semibold">
        <AlertCircle className="w-4 h-4 shrink-0 text-rose-700" />
        <span>
          {t.saveErrorPrefix} {saveError}
        </span>
      </div>
      <button
        type="button"
        onClick={onDismissSaveError}
        className="min-h-[36px] px-3 rounded-lg bg-white border border-rose-200 text-rose-900 font-bold text-xs cursor-pointer"
      >
        {t.dismissError}
      </button>
    </div>
  ) : null;

  const cameraViewport = (
    <div
      className={`rounded-2xl overflow-hidden border ${
        variant === 'standalone' ? 'lg:sticky lg:top-16' : ''
      } ${highContrast ? 'bg-black border-2 border-black' : 'bg-slate-900 border-slate-200'}`}
    >
      <div className="relative aspect-[4/3] w-full flex items-center justify-center bg-slate-950">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full h-full object-cover scale-x-[-1] ${
            cameraState === 'active' ? 'block' : 'hidden'
          }`}
        />
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 w-full h-full object-cover scale-x-[-1] pointer-events-none ${
            cameraState === 'active' ? 'block' : 'hidden'
          }`}
        />

        {/* 3-Second Countdown Overlay */}
        {countdown && (
          <div className="absolute inset-0 z-20 bg-slate-950/65 flex flex-col items-center justify-center text-white p-4 text-center gap-3">
            <div className="w-24 h-24 rounded-full bg-[#0F766E] border-4 border-white flex items-center justify-center text-5xl font-extrabold tabular-nums shadow-xl">
              {countdown.secondsLeft}
            </div>
            <p className="text-base font-bold">{t.countdownGetReady}</p>
            <button
              type="button"
              onClick={clearCountdownAndBurst}
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white text-slate-900 font-bold text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>{t.cancelCapture}</span>
            </button>
          </div>
        )}

        {cameraState === 'idle' && (
          <div className="p-6 text-center text-white space-y-4 max-w-sm">
            <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mx-auto">
              <Camera className="w-8 h-8 text-teal-300" />
            </div>
            <p className="text-sm text-slate-200">{t.noHandsDetected}</p>
            <button
              type="button"
              onClick={startCamera}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0d645d] text-white font-bold text-sm cursor-pointer"
            >
              {t.startCamera}
            </button>
          </div>
        )}

        {cameraState === 'loading' && (
          <div className="p-6 text-center text-white space-y-3">
            <Loader2 className="w-10 h-10 animate-spin text-teal-300 mx-auto" />
            <p className="text-sm font-medium text-slate-200">{t.cameraLoading}</p>
          </div>
        )}

        {cameraState === 'denied' && (
          <div className="p-6 text-center text-white space-y-4 max-w-sm">
            <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
            <p className="text-sm text-rose-100">{cameraError || t.cameraDenied}</p>
            <button
              type="button"
              onClick={startCamera}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-white text-slate-900 font-bold text-sm cursor-pointer"
            >
              {t.cameraRetry}
            </button>
          </div>
        )}
      </div>

      <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold">
          {tab === 'motion'
            ? t.motionKeepVisible
            : handsCount > 0
              ? `${handsCount} ${t.handsDetected}`
              : t.noHandsDetected}
        </span>
        {tab === 'motion' && (
          <span className="text-xs font-bold tabular-nums text-sky-300">
            {handsCount > 0 ? `${handsCount} ${t.handsDetected}` : t.noHandsDetected}
          </span>
        )}
        {tab === 'recognize' && (
          <span className="font-bold tabular-nums text-teal-300">
            {recognitionPaused
              ? t.doctorsTurn
              : classification.isUncertain
                ? t.notSure
                : `${classification.label} · ${Math.round(classification.confidence * 100)}%`}
          </span>
        )}
      </div>
    </div>
  );

  const trainingPanel = (
    <section
      className={`rounded-2xl p-4 sm:p-5 border space-y-3.5 ${
        highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{t.trainingMode}</h2>
          <p className={`text-xs ${highContrast ? 'text-black' : 'text-slate-600'}`}>
            {t.trainingInstructions}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {signLabels.length < 30 && (
            <button
              type="button"
              onClick={onLoadHospitalPresets}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#0F766E] border border-teal-200 text-xs font-bold cursor-pointer"
            >
              {t.addPresetsBtn}
            </button>
          )}
          <button
            type="button"
            onClick={onResetAll}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.resetAllLabels}</span>
          </button>
        </div>
      </div>

      {captureWarning && (
        <div
          role="status"
          className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{captureWarning}</span>
        </div>
      )}

      {/* Add Sign Form */}
      <form onSubmit={handleAddNewSign} className="flex items-center gap-2">
        <input
          type="text"
          value={newSignName}
          maxLength={40}
          onChange={(e) => setNewSignName(e.target.value)}
          placeholder={t.addSignPlaceholder}
          className={`flex-1 min-h-[44px] px-3 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 ${
            highContrast
              ? 'border-2 border-black bg-white text-black focus:ring-black'
              : 'border border-slate-300 bg-slate-50 text-slate-900 focus:ring-[#0F766E] focus:bg-white'
          }`}
        />
        <button
          type="submit"
          disabled={!newSignName.trim()}
          className={`min-h-[44px] px-4 rounded-xl font-bold text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-40 ${
            highContrast
              ? 'bg-black text-white'
              : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
          }`}
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{t.addSignBtn}</span>
        </button>
      </form>

      {/* Search Box + Count */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchSignsPlaceholder}
            className={`w-full min-h-[40px] pl-9 pr-3 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 ${
              highContrast
                ? 'border-2 border-black bg-white text-black focus:ring-black'
                : 'border border-slate-200 bg-slate-50 text-slate-900 focus:ring-[#0F766E] focus:bg-white'
            }`}
          />
        </div>
        <span className="text-xs font-bold tabular-nums text-slate-600 whitespace-nowrap">
          {filteredLabels.length} / {signLabels.length} {t.signsCountLabel}
        </span>
      </div>

      {/* Scrollable Compact Label List */}
      <div
        className={`${
          variant === 'chat' ? 'max-h-[300px]' : 'max-h-[430px]'
        } overflow-y-auto pr-1 space-y-2`}
      >
        {filteredLabels.map((entry) => {
          const oneCount = entry.samples.filter((s) => s.handCount === 1).length;
          const twoCount = entry.samples.filter((s) => s.handCount === 2).length;
          const count = entry.samples.length;
          const ready =
            oneCount >= MIN_SAMPLES_PER_SIGN || twoCount >= MIN_SAMPLES_PER_SIGN;
          const canCapture =
            cameraState === 'active' &&
            entry.label.trim().length > 0 &&
            countdown === null &&
            burstLabelId === null;

          return (
            <div
              key={entry.id}
              className={`p-2.5 rounded-xl border space-y-2 ${
                highContrast
                  ? 'border-2 border-black bg-white'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={entry.label}
                  maxLength={40}
                  onChange={(e) => onRenameLabel(entry.id, e.target.value)}
                  placeholder={t.labelNamePlaceholder}
                  className={`flex-1 min-w-0 min-h-[38px] px-2.5 rounded-lg font-bold text-sm focus:outline-none focus:ring-2 ${
                    highContrast
                      ? 'border-2 border-black bg-white text-black focus:ring-black'
                      : 'border border-slate-300 bg-white text-slate-900 focus:ring-[#0F766E]'
                  }`}
                />

                <span
                  className={`text-xs font-bold tabular-nums whitespace-nowrap flex items-center gap-1 px-1.5 ${
                    ready ? 'text-[#0F766E]' : 'text-slate-600'
                  }`}
                >
                  {ready && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  {count} ({t.minSamplesLabel})
                </span>

                <button
                  type="button"
                  onClick={() => onResetLabel(entry.id)}
                  title={t.resetLabel}
                  aria-label={`${t.resetLabel} ${entry.label}`}
                  className="min-h-[38px] min-w-[38px] rounded-lg bg-white border border-slate-200 hover:bg-amber-50 hover:text-amber-800 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteSignLabel(entry.id)}
                  title={t.deleteSignBtn}
                  aria-label={`${t.deleteSignBtn} ${entry.label}`}
                  className="min-h-[38px] min-w-[38px] rounded-lg bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-700 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startCountdownCapture(entry.id, 'single')}
                  disabled={!canCapture}
                  className="flex-1 min-h-[38px] px-2.5 rounded-lg bg-white border border-slate-300 hover:border-[#0F766E] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {countdown?.labelId === entry.id && countdown.mode === 'single'
                      ? `${countdown.secondsLeft}s`
                      : t.captureSample}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => startCountdownCapture(entry.id, 'burst')}
                  disabled={!canCapture}
                  className={`flex-1 min-h-[38px] px-2.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    highContrast
                      ? 'bg-black text-white'
                      : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {countdown?.labelId === entry.id && countdown.mode === 'burst'
                      ? `${countdown.secondsLeft}s`
                      : burstLabelId === entry.id
                        ? t.recordingSamples
                        : t.holdToRecord}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );

  // Chat variant: single-column patient panel beside the chat
  if (variant === 'chat') {
    return (
      <section
        aria-label={t.patientsTurn}
        className={`rounded-2xl p-4 border space-y-4 ${
          highContrast
            ? 'bg-white border-2 border-black'
            : !recognitionPaused
              ? 'bg-white border-[#0F766E]'
              : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold flex items-center gap-2">
            <User className="w-5 h-5 text-[#0F766E] shrink-0" />
            <span>{t.patientLabel}</span>
          </h2>
        </div>

        {tabsAndCameraBar}
        {saveErrorBanner}
        {cameraViewport}

        {tab === 'recognize' ? (
          <>
            {!recognitionPaused && (
              <div className="space-y-2.5">
                <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-[#0F766E] transition-all duration-75"
                    style={{ width: `${Math.round(stabilityProgress * 100)}%` }}
                  />
                </div>

                {trainedLabelCount === 0 && (
                  <p className="text-xs text-amber-800 font-medium">{t.needMoreSamplesHint}</p>
                )}

                {activeTopMatches.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {activeTopMatches.map((match, idx) => (
                      <button
                        key={match.labelId}
                        type="button"
                        onClick={() => appendWordToReview(match.label)}
                        className={`min-h-[44px] px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center justify-between gap-1 cursor-pointer ${
                          highContrast
                            ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                            : idx === 0 && !classification.isUncertain
                              ? 'bg-teal-50 border border-[#0F766E] text-teal-950 hover:bg-teal-100'
                              : 'bg-slate-50 border border-slate-200 text-slate-900 hover:border-[#0F766E]'
                        }`}
                      >
                        <span className="truncate">{match.label}</span>
                        <span className="tabular-nums text-[#0F766E] shrink-0">
                          {Math.round(match.confidence * 100)}%
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2.5">
              <label htmlFor="chat-patient-draft" className="block text-sm font-bold">
                {t.patientDraftLabel}
              </label>
              <textarea
                id="chat-patient-draft"
                rows={2}
                value={chatDraft}
                onChange={(e) => onChatDraftChange?.(e.target.value)}
                placeholder={t.patientDraftPlaceholder}
                className={`w-full rounded-xl p-3 text-base font-medium focus:outline-none focus:ring-2 ${
                  highContrast
                    ? 'border-2 border-black bg-white text-black focus:ring-black'
                    : 'border border-slate-300 bg-slate-50 text-slate-900 focus:ring-[#0F766E] focus:bg-white'
                }`}
              />

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onChatDraftChange?.('');
                    setStickyTopMatches([]);
                  }}
                  disabled={!chatDraft}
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
                  onClick={() => {
                    setStickyTopMatches([]);
                    onChatSend?.();
                  }}
                  disabled={!chatDraft.trim()}
                  className={`flex-1 min-h-[48px] px-5 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    highContrast
                      ? 'bg-black text-white'
                      : 'bg-[#0F766E] hover:bg-[#0d645d] text-white'
                  }`}
                >
                  {chatSpeechStatus === 'loading' ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {chatSpeechStatus === 'loading'
                      ? t.loadingVoiceBtn
                      : chatSpeechStatus === 'speaking'
                        ? t.speakingNow
                        : t.sendAndSpeakBtn}
                  </span>
                </button>
              </div>
            </div>
          </>
        ) : (
          trainingPanel
        )}
      </section>
    );
  }

  // Standalone Sign Recognition page layout
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      {tabsAndCameraBar}
      {saveErrorBanner}

      {/* Main Split: Sticky Camera Viewport + Recognition / Scrollable Training Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6">{cameraViewport}</div>

        <div className="lg:col-span-6 space-y-4">
          {tab === 'recognize' ? (
            <>
              <section
                className={`rounded-2xl p-5 border space-y-4 ${
                  highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">{t.detectedSign}</h2>
                  <span className="text-sm font-bold tabular-nums text-slate-600">
                    {t.confidenceLabel}: {Math.round(classification.confidence * 100)}%
                  </span>
                </div>

                <div
                  className={`rounded-2xl p-5 text-center border ${
                    highContrast
                      ? 'border-2 border-black bg-white'
                      : classification.isUncertain
                        ? 'border-slate-200 bg-slate-50'
                        : 'border-teal-200 bg-teal-50/70'
                  }`}
                >
                  <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                    {classification.isUncertain ? t.notSure : classification.label}
                  </div>
                  <p className="mt-2 text-sm text-slate-600">
                    {trainedLabelCount === 0 ? t.needMoreSamplesHint : t.holdSteadyHint}
                  </p>

                  <div className="mt-4 h-3 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-[#0F766E] transition-all duration-75"
                      style={{ width: `${Math.round(stabilityProgress * 100)}%` }}
                    />
                  </div>
                </div>
              </section>

              {/* Top 3 Matches (Tap to add to review tray, then confirm before speaking) */}
              <section
                aria-label={t.topMatchesTitle}
                className={`rounded-2xl p-4 sm:p-5 border space-y-3 ${
                  highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
                }`}
              >
                <h3 className="text-base font-bold">{t.topMatchesTitle}</h3>

                {activeTopMatches.length === 0 ? (
                  <p className={`text-sm ${highContrast ? 'text-black' : 'text-slate-600'}`}>
                    {t.topMatchesEmpty}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {activeTopMatches.map((match, idx) => (
                      <button
                        key={match.labelId}
                        type="button"
                        onClick={() => appendWordToReview(match.label)}
                        className={`min-h-[56px] px-3 py-2.5 rounded-xl font-bold text-left flex items-center justify-between gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                          highContrast
                            ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                            : idx === 0 && !classification.isUncertain
                              ? 'bg-teal-50 border border-[#0F766E] text-teal-950 hover:bg-teal-100'
                              : 'bg-slate-50 border border-slate-200 text-slate-900 hover:border-[#0F766E] hover:bg-teal-50/40'
                        }`}
                      >
                        <span className="truncate text-sm sm:text-base">{match.label}</span>
                        <span className="text-xs font-bold tabular-nums text-[#0F766E] shrink-0">
                          {Math.round(match.confidence * 100)}%
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : tab === 'motion' ? (
            <MotionSignPanel
              language={language}
              voiceSpeed={voiceSpeed}
              highContrast={highContrast}
              cameraState={cameraState}
              handsCount={handsCount}
              onStartCamera={() => void startCamera()}
              signLabels={signLabels}
              motionSamples={motionSamples}
              onSaveMotionSample={async (input) =>
                onSaveMotionSample ? onSaveMotionSample(input) : false
              }
              onDeleteMotionSamplesByLabel={async (label) => {
                if (onDeleteMotionSamplesByLabel) {
                  await onDeleteMotionSamplesByLabel(label);
                }
              }}
              onConfirmedMessage={(text) => onConfirmedMessage?.(text)}
              motionFrameHandlerRef={motionFrameHandlerRef}
            />
          ) : (
            trainingPanel
          )}
        </div>
      </div>

      {/* Patient Safety Review & Speak Bar (shown for static sign tabs) */}
      {tab !== 'motion' && (
        <ReviewConfirmBar
          words={selectedWords}
          draftText={draftText}
          onDraftTextChange={setDraftText}
          onUndoWord={() => {
            const next = selectedWords.slice(0, -1);
            setSelectedWords(next);
            setDraftText(next.join(' '));
          }}
          onClearWords={() => {
            setSelectedWords([]);
            setDraftText('');
            setStickyTopMatches([]);
          }}
          language={language}
          voiceSpeed={voiceSpeed}
          highContrast={highContrast}
          sourceMode="sign"
          onConfirmedSpeak={(text) => onConfirmedMessage?.(text)}
        />
      )}
    </div>
  );
};
