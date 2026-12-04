import { MotionSample } from '../types';
import { LandmarkPoint } from './knn';

export const MOTION_SAMPLE_VERSION = 2;
export const MOTION_TARGET_FRAMES = 30;
export const MOTION_MIN_SAMPLES_PER_SIGN = 2;
export const MOTION_KNN_K = 3;
export const MOTION_DTW_BAND = 6;

export const MOTION_TRAIN_MAX_MS = 15000;
export const MOTION_RECOGNIZE_MAX_MS = 15000;
export const MOTION_MIN_RAW_FRAMES = 4;

export const MOTION_CONFIDENCE_THRESHOLD = 0.52;
export const MOTION_MAX_ACCEPTABLE_DISTANCE = 0.85;

// Pose landmarks extracted: 0 (nose), 11 (L shoulder), 12 (R shoulder),
// 13 (L elbow), 14 (R elbow), 15 (L wrist), 16 (R wrist)
export const MOTION_POSE_INDICES = [0, 11, 12, 13, 14, 15, 16] as const;

// Per-frame v2 feature layout (155 floats):
// [0..20]   : 7 pose landmarks normalized by shoulder centre & shoulder width (21 floats)
// [21..22]  : [leftHandPresent, rightHandPresent] (2 floats)
// [23..25]  : Left wrist body-normalized position (3 floats)
// [26..88]  : Left hand finger shape relative to wrist (63 floats)
// [89..91]  : Right wrist body-normalized position (3 floats)
// [92..154] : Right hand finger shape relative to wrist (63 floats)
export const MOTION_POSE_DIM = 21;
export const MOTION_HAND_SHAPE_DIM = 63;
export const MOTION_FRAME_DIM = 155;
export const MOTION_SEQUENCE_LENGTH = MOTION_TARGET_FRAMES * MOTION_FRAME_DIM; // 4650

export const MAX_MOTION_LABEL_LENGTH = 120;

export interface RawMotionFrame {
  timestamp: number;
  hands: LandmarkPoint[][];
  handednesses: string[];
  pose: LandmarkPoint[] | null;
}

export interface PreparedMotionSequence {
  version: 2;
  handCount: 1 | 2;
  frameCount: 30;
  sequence: number[];
  durationMs: number;
  trimmedFrameCount: number;
}

export interface MotionMatchCandidate {
  label: string;
  confidence: number;
  minDist: number;
}

export interface MotionClassificationResult {
  label: string | null;
  confidence: number;
  isUncertain: boolean;
  topMatches: MotionMatchCandidate[];
}

export interface ReplayPoseAndHandsFrame {
  posePts: LandmarkPoint[]; // [nose, L_shoulder, R_shoulder, L_elbow, R_elbow, L_wrist, R_wrist]
  hands: LandmarkPoint[][]; // Up to 2 hands (21 landmarks each)
}

function getWrist(lm: LandmarkPoint[]): LandmarkPoint {
  return lm[0] ?? { x: 0, y: 0, z: 0 };
}

function computeHandRadius(lm: LandmarkPoint[]): number {
  const wrist = getWrist(lm);
  let maxDist = 0;
  for (const pt of lm) {
    const d = Math.hypot(pt.x - wrist.x, pt.y - wrist.y, pt.z - wrist.z);
    if (d > maxDist) maxDist = d;
  }
  return maxDist;
}

function normalizeFingerShape(lm: LandmarkPoint[]): number[] {
  if (lm.length === 0) return new Array(MOTION_HAND_SHAPE_DIM).fill(0);
  const wrist = getWrist(lm);
  const radius = Math.max(computeHandRadius(lm), 1e-4);
  const flat: number[] = [];
  for (let i = 0; i < 21; i++) {
    const pt = lm[i] ?? wrist;
    flat.push(
      (pt.x - wrist.x) / radius,
      (pt.y - wrist.y) / radius,
      (pt.z - wrist.z) / radius
    );
  }
  return flat;
}

function lerpPoint(a: LandmarkPoint, b: LandmarkPoint, alpha: number): LandmarkPoint {
  return {
    x: a.x * (1 - alpha) + b.x * alpha,
    y: a.y * (1 - alpha) + b.y * alpha,
    z: a.z * (1 - alpha) + b.z * alpha,
  };
}

function extractUpperPoseSubset(pose: LandmarkPoint[] | null): LandmarkPoint[] | null {
  if (!pose || pose.length < 17) return null;
  const subset = MOTION_POSE_INDICES.map((idx) => pose[idx]);
  if (subset.some((pt) => !pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y))) {
    return null;
  }
  return subset.map((pt) => ({ x: pt.x, y: pt.y, z: pt.z ?? 0 }));
}

function assignHandsToBodySlots(
  hands: LandmarkPoint[][],
  handednesses: string[],
  poseSubset: LandmarkPoint[] | null
): { leftHand: LandmarkPoint[] | null; rightHand: LandmarkPoint[] | null } {
  if (hands.length === 0) return { leftHand: null, rightHand: null };

  // Pose subset indices: 5 = Left wrist (pose[15]), 6 = Right wrist (pose[16])
  const poseL = poseSubset ? poseSubset[5] : null;
  const poseR = poseSubset ? poseSubset[6] : null;

  if (hands.length === 1) {
    const h = hands[0];
    const hw = getWrist(h);
    if (poseL && poseR) {
      const distL = Math.hypot(hw.x - poseL.x, hw.y - poseL.y);
      const distR = Math.hypot(hw.x - poseR.x, hw.y - poseR.y);
      return distL <= distR ? { leftHand: h, rightHand: null } : { leftHand: null, rightHand: h };
    }
    const label = handednesses[0]?.toLowerCase() ?? '';
    if (label === 'right') return { leftHand: null, rightHand: h };
    if (label === 'left') return { leftHand: h, rightHand: null };
    return hw.x >= 0.5 ? { leftHand: h, rightHand: null } : { leftHand: null, rightHand: h };
  }

  const h0 = hands[0];
  const h1 = hands[1];
  const w0 = getWrist(h0);
  const w1 = getWrist(h1);

  if (poseL && poseR) {
    const cost01 =
      Math.hypot(w0.x - poseL.x, w0.y - poseL.y) + Math.hypot(w1.x - poseR.x, w1.y - poseR.y);
    const cost10 =
      Math.hypot(w1.x - poseL.x, w1.y - poseL.y) + Math.hypot(w0.x - poseR.x, w0.y - poseR.y);
    return cost01 <= cost10 ? { leftHand: h0, rightHand: h1 } : { leftHand: h1, rightHand: h0 };
  }

  const lbl0 = handednesses[0]?.toLowerCase() ?? '';
  const lbl1 = handednesses[1]?.toLowerCase() ?? '';
  if (lbl0 && lbl1 && lbl0 !== lbl1) {
    return lbl0 === 'left' ? { leftHand: h0, rightHand: h1 } : { leftHand: h1, rightHand: h0 };
  }
  return w0.x >= w1.x ? { leftHand: h0, rightHand: h1 } : { leftHand: h1, rightHand: h0 };
}

function interpolatePoseSequence(poses: Array<LandmarkPoint[] | null>): LandmarkPoint[][] {
  const n = poses.length;
  const fallback: LandmarkPoint[] = [
    { x: 0.5, y: 0.25, z: 0 }, // nose
    { x: 0.65, y: 0.45, z: 0 }, // L shoulder
    { x: 0.35, y: 0.45, z: 0 }, // R shoulder
    { x: 0.72, y: 0.65, z: 0 }, // L elbow
    { x: 0.28, y: 0.65, z: 0 }, // R elbow
    { x: 0.68, y: 0.55, z: 0 }, // L wrist
    { x: 0.32, y: 0.55, z: 0 }, // R wrist
  ];

  let prevIdx = -1;
  const nextValid: number[] = new Array(n).fill(-1);
  let last = -1;
  for (let i = n - 1; i >= 0; i--) {
    if (poses[i]) last = i;
    nextValid[i] = last;
  }

  const out: LandmarkPoint[][] = [];
  for (let i = 0; i < n; i++) {
    const cur = poses[i];
    if (cur) {
      prevIdx = i;
      out.push(cur);
      continue;
    }
    const nxt = nextValid[i];
    if (prevIdx !== -1 && nxt !== -1) {
      const alpha = (i - prevIdx) / Math.max(1, nxt - prevIdx);
      out.push(poses[prevIdx]!.map((pt, j) => lerpPoint(pt, poses[nxt]![j], alpha)));
    } else if (prevIdx !== -1) {
      out.push(poses[prevIdx]!);
    } else if (nxt !== -1) {
      out.push(poses[nxt]!);
    } else {
      out.push(fallback);
    }
  }
  return out;
}

function bridgeShortHandDropouts(
  handSeq: Array<LandmarkPoint[] | null>,
  maxGapFrames = 3
): Array<LandmarkPoint[] | null> {
  const result = [...handSeq];
  const n = result.length;
  let i = 0;
  while (i < n) {
    if (result[i] !== null) {
      i++;
      continue;
    }
    const start = i;
    while (i < n && result[i] === null) i++;
    const end = i - 1;
    const gapLen = end - start + 1;
    const prev = start > 0 ? result[start - 1] : null;
    const next = i < n ? result[i] : null;
    if (prev && next && gapLen <= maxGapFrames) {
      for (let k = start; k <= end; k++) {
        const alpha = (k - (start - 1)) / (gapLen + 1);
        result[k] = prev.map((pt, j) => lerpPoint(pt, next[j] ?? pt, alpha));
      }
    }
  }
  return result;
}

/**
 * Builds a v2 30-frame motion sequence combining upper-body Pose landmarks
 * (nose, shoulders, elbows, wrists) normalized by shoulder centre & shoulder width
 * plus Left/Right hand body-relative positions and finger shapes, gracefully handling missing hands.
 */
export function buildMotionSequenceFromRawFrames(
  rawFrames: RawMotionFrame[]
): PreparedMotionSequence | null {
  if (!rawFrames || rawFrames.length === 0) return null;

  let firstHandIdx = -1;
  let lastHandIdx = -1;
  let handFrameCount = 0;

  for (let i = 0; i < rawFrames.length; i++) {
    if (rawFrames[i].hands.length > 0) {
      handFrameCount += 1;
      if (firstHandIdx === -1) firstHandIdx = i;
      lastHandIdx = i;
    }
  }

  let windowFrames: RawMotionFrame[];
  if (handFrameCount >= 2 && firstHandIdx !== -1 && lastHandIdx !== -1) {
    windowFrames = rawFrames.slice(firstHandIdx, lastHandIdx + 1);
  } else {
    // Handle missing hands throughout the gesture using visible pose frames
    windowFrames = rawFrames.filter((f) => extractUpperPoseSubset(f.pose) !== null);
  }

  const usableFrames = windowFrames.filter(
    (f) => f.hands.length > 0 || extractUpperPoseSubset(f.pose) !== null
  );
  if (usableFrames.length < MOTION_MIN_RAW_FRAMES) return null;

  const twoHandFrames = usableFrames.filter((f) => f.hands.length >= 2).length;
  const handCount: 1 | 2 = twoHandFrames / usableFrames.length >= 0.25 ? 2 : 1;

  // 1. Interpolate upper-body pose joints across frames
  const rawPoses = usableFrames.map((f) => extractUpperPoseSubset(f.pose));
  const poses = interpolatePoseSequence(rawPoses);

  // 2. Assign detected hands to canonical Left / Right body slots + bridge brief tracking dropouts
  const leftAssigned: Array<LandmarkPoint[] | null> = [];
  const rightAssigned: Array<LandmarkPoint[] | null> = [];
  for (let i = 0; i < usableFrames.length; i++) {
    const f = usableFrames[i];
    const { leftHand, rightHand } = assignHandsToBodySlots(f.hands, f.handednesses, poses[i]);
    leftAssigned.push(leftHand);
    rightAssigned.push(rightHand);
  }

  const leftHands = bridgeShortHandDropouts(leftAssigned, 3);
  const rightHands = bridgeShortHandDropouts(rightAssigned, 3);

  // 3. Build per-frame normalized 155-float feature vectors relative to shoulder centre & width
  const perFrame: Array<{ timestamp: number; vec: number[] }> = [];

  for (let i = 0; i < usableFrames.length; i++) {
    const pose = poses[i];
    // pose indices: 0=nose, 1=L_shoulder, 2=R_shoulder, 3=L_elbow, 4=R_elbow, 5=L_wrist, 6=R_wrist
    const shoulderL = pose[1];
    const shoulderR = pose[2];
    const centre = {
      x: (shoulderL.x + shoulderR.x) / 2,
      y: (shoulderL.y + shoulderR.y) / 2,
      z: (shoulderL.z + shoulderR.z) / 2,
    };
    const shoulderWidth = Math.max(
      Math.hypot(shoulderL.x - shoulderR.x, shoulderL.y - shoulderR.y),
      0.06
    );

    const vec: number[] = [];

    // [0..20]: 7 upper-body pose landmarks normalized by shoulder centre & shoulder width
    for (const pt of pose) {
      vec.push(
        (pt.x - centre.x) / shoulderWidth,
        (pt.y - centre.y) / shoulderWidth,
        (pt.z - centre.z) / shoulderWidth
      );
    }

    const leftHand = leftHands[i];
    const rightHand = rightHands[i];

    // [21..22]: Hand presence flags
    vec.push(leftHand ? 1 : 0, rightHand ? 1 : 0);

    // [23..25]: Left wrist position in shoulder space (falls back to Pose left wrist when hand missing)
    const leftWristPt = leftHand ? getWrist(leftHand) : pose[5];
    vec.push(
      (leftWristPt.x - centre.x) / shoulderWidth,
      (leftWristPt.y - centre.y) / shoulderWidth,
      (leftWristPt.z - centre.z) / shoulderWidth
    );

    // [26..88]: Left finger shape (zeros if missing on this frame)
    if (leftHand) {
      vec.push(...normalizeFingerShape(leftHand));
    } else {
      for (let k = 0; k < MOTION_HAND_SHAPE_DIM; k++) vec.push(0);
    }

    // [89..91]: Right wrist position in shoulder space (falls back to Pose right wrist when hand missing)
    const rightWristPt = rightHand ? getWrist(rightHand) : pose[6];
    vec.push(
      (rightWristPt.x - centre.x) / shoulderWidth,
      (rightWristPt.y - centre.y) / shoulderWidth,
      (rightWristPt.z - centre.z) / shoulderWidth
    );

    // [92..154]: Right finger shape (zeros if missing on this frame)
    if (rightHand) {
      vec.push(...normalizeFingerShape(rightHand));
    } else {
      for (let k = 0; k < MOTION_HAND_SHAPE_DIM; k++) vec.push(0);
    }

    perFrame.push({ timestamp: usableFrames[i].timestamp, vec });
  }

  // 4. Resample uniformly across [tStart, tEnd] to exact 30 frames
  const tStart = perFrame[0].timestamp;
  const tEnd = perFrame[perFrame.length - 1].timestamp;
  const durationMs = Math.max(0, tEnd - tStart);

  const sequence: number[] = [];
  let cursor = 0;

  for (let k = 0; k < MOTION_TARGET_FRAMES; k++) {
    const targetTime =
      durationMs > 0 ? tStart + (k / (MOTION_TARGET_FRAMES - 1)) * durationMs : tStart;

    while (cursor < perFrame.length - 2 && perFrame[cursor + 1].timestamp < targetTime) {
      cursor += 1;
    }

    const fA = perFrame[cursor];
    const fB = perFrame[Math.min(cursor + 1, perFrame.length - 1)];
    const span = fB.timestamp - fA.timestamp;
    const alpha = span > 0 ? Math.max(0, Math.min(1, (targetTime - fA.timestamp) / span)) : 0;

    for (let d = 0; d < MOTION_FRAME_DIM; d++) {
      const interpolated = fA.vec[d] * (1 - alpha) + fB.vec[d] * alpha;
      sequence.push(Number(interpolated.toFixed(3)));
    }
  }

  return {
    version: MOTION_SAMPLE_VERSION,
    handCount,
    frameCount: MOTION_TARGET_FRAMES,
    sequence,
    durationMs,
    trimmedFrameCount: usableFrames.length,
  };
}

function rmsSliceDistance(
  seqA: number[],
  offA: number,
  seqB: number[],
  offB: number,
  startIdx: number,
  length: number
): number {
  let sum = 0;
  for (let i = 0; i < length; i++) {
    const diff = seqA[offA + startIdx + i] - seqB[offB + startIdx + i];
    sum += diff * diff;
  }
  return Math.sqrt(sum / length);
}

/**
 * Computes frame-to-frame distance balancing:
 * - Upper-body pose arm/shoulder/head location
 * - Body-relative wrist movement (near head, chest, stomach)
 * - Finger shape similarity when hands are visible (missing-hand resilient)
 */
function motionFrameDistance(
  seqA: number[],
  frameA: number,
  seqB: number[],
  frameB: number
): number {
  const offA = frameA * MOTION_FRAME_DIM;
  const offB = frameB * MOTION_FRAME_DIM;

  // Pose distance [0..20]
  const poseDist = rmsSliceDistance(seqA, offA, seqB, offB, 0, MOTION_POSE_DIM);

  // Body-normalized Left & Right wrist position distance ([23..25] + [89..91])
  let wristSum = 0;
  for (let d = 0; d < 3; d++) {
    const dL = seqA[offA + 23 + d] - seqB[offB + 23 + d];
    const dR = seqA[offA + 89 + d] - seqB[offB + 89 + d];
    wristSum += dL * dL + dR * dR;
  }
  const wristPosDist = Math.sqrt(wristSum / 6);

  // Presence agreement + finger shape comparison where BOTH frames detected that hand
  const leftPresA = seqA[offA + 21] >= 0.5;
  const rightPresA = seqA[offA + 22] >= 0.5;
  const leftPresB = seqB[offB + 21] >= 0.5;
  const rightPresB = seqB[offB + 22] >= 0.5;

  let shapeDistSum = 0;
  let activeShapeSlots = 0;

  if (leftPresA && leftPresB) {
    shapeDistSum += rmsSliceDistance(seqA, offA, seqB, offB, 26, MOTION_HAND_SHAPE_DIM);
    activeShapeSlots += 1;
  }
  if (rightPresA && rightPresB) {
    shapeDistSum += rmsSliceDistance(seqA, offA, seqB, offB, 92, MOTION_HAND_SHAPE_DIM);
    activeShapeSlots += 1;
  }

  const presenceMismatch =
    ((leftPresA !== leftPresB ? 1 : 0) + (rightPresA !== rightPresB ? 1 : 0)) * 0.05;

  if (activeShapeSlots > 0) {
    const shapeDist = shapeDistSum / activeShapeSlots;
    return 0.35 * poseDist + 0.35 * wristPosDist + 0.3 * shapeDist + presenceMismatch;
  }

  // Missing-hands fallback: score smoothly using Pose + Wrist body movement
  return 0.45 * poseDist + 0.55 * wristPosDist + presenceMismatch;
}

/**
 * Dynamic Time Warping distance across two 30-frame v2 Pose+Hand sequences
 * using a Sakoe-Chiba warping band.
 */
export function dtwSequenceDistance(
  seqA: number[],
  seqB: number[],
  band: number = MOTION_DTW_BAND
): number {
  const N = MOTION_TARGET_FRAMES;
  if (seqA.length !== MOTION_SEQUENCE_LENGTH || seqB.length !== MOTION_SEQUENCE_LENGTH) {
    return Infinity;
  }

  const INF = 1e9;
  let prev = new Float64Array(N).fill(INF);
  let curr = new Float64Array(N).fill(INF);

  for (let i = 0; i < N; i++) {
    curr.fill(INF);
    const jStart = Math.max(0, i - band);
    const jEnd = Math.min(N - 1, i + band);

    for (let j = jStart; j <= jEnd; j++) {
      const cost = motionFrameDistance(seqA, i, seqB, j);
      if (i === 0 && j === 0) {
        curr[j] = cost;
      } else {
        const up = prev[j];
        const left = j > 0 ? curr[j - 1] : INF;
        const diag = j > 0 ? prev[j - 1] : INF;
        curr[j] = cost + Math.min(up, left, diag);
      }
    }

    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[N - 1] / N;
}

/**
 * Classifies a 30-frame Pose+Hand motion phrase using DTW + k-nearest neighbours (k=3)
 * against trained v2 samples (>= 5 per phrase). Ignores any old samples without pose data.
 */
export function classifyMotionSign(
  sequence: number[],
  allSamples: MotionSample[]
): MotionClassificationResult {
  if (sequence.length !== MOTION_SEQUENCE_LENGTH) {
    return { label: null, confidence: 0, isUncertain: true, topMatches: [] };
  }

  const grouped = new Map<string, { label: string; samples: MotionSample[] }>();
  for (const sample of allSamples) {
    if (sample.version !== MOTION_SAMPLE_VERSION) continue;
    if (sample.frameCount !== MOTION_TARGET_FRAMES) continue;
    if (!Array.isArray(sample.sequence) || sample.sequence.length !== MOTION_SEQUENCE_LENGTH) {
      continue;
    }
    const cleanLabel = sample.label.trim();
    if (!cleanLabel) continue;
    const key = cleanLabel.toLowerCase();
    const existing = grouped.get(key);
    if (existing) {
      existing.samples.push(sample);
    } else {
      grouped.set(key, { label: cleanLabel, samples: [sample] });
    }
  }

  const allDistances: Array<{ key: string; label: string; dist: number }> = [];
  const perLabelStats: Array<{
    key: string;
    label: string;
    minDist: number;
    meanTopKDist: number;
  }> = [];

  for (const [key, entry] of grouped.entries()) {
    if (entry.samples.length < MOTION_MIN_SAMPLES_PER_SIGN) continue;
    const dists: number[] = [];
    for (const s of entry.samples) {
      const dist = dtwSequenceDistance(sequence, s.sequence);
      dists.push(dist);
      allDistances.push({ key, label: entry.label, dist });
    }
    dists.sort((a, b) => a - b);
    const topK = dists.slice(0, Math.min(MOTION_KNN_K, dists.length));
    const meanTopKDist = topK.reduce((acc, d) => acc + d, 0) / topK.length;
    perLabelStats.push({
      key,
      label: entry.label,
      minDist: dists[0],
      meanTopKDist,
    });
  }

  if (perLabelStats.length === 0 || allDistances.length === 0) {
    return { label: null, confidence: 0, isUncertain: true, topMatches: [] };
  }

  allDistances.sort((a, b) => a.dist - b.dist);
  const nearest = allDistances.slice(0, Math.min(MOTION_KNN_K, allDistances.length));

  const voteWeights = new Map<string, number>();
  let totalWeight = 0;
  for (const item of nearest) {
    const w = 1 / (item.dist + 0.05);
    totalWeight += w;
    voteWeights.set(item.key, (voteWeights.get(item.key) ?? 0) + w);
  }

  const ranked: MotionMatchCandidate[] = perLabelStats
    .map((stat) => {
      const voteRatio = totalWeight > 0 ? (voteWeights.get(stat.key) ?? 0) / totalWeight : 0;
      const proximity = Math.max(0, Math.min(1, 1 - stat.meanTopKDist / 1.1));
      const confidence = Number((voteRatio * 0.55 + proximity * 0.45).toFixed(2));
      return {
        label: stat.label,
        confidence,
        minDist: stat.minDist,
      };
    })
    .sort((a, b) => {
      if (b.confidence !== a.confidence) return b.confidence - a.confidence;
      return a.minDist - b.minDist;
    });

  const topMatches = ranked.slice(0, 3);
  const best = topMatches[0];
  const second = topMatches[1];

  const isWeak =
    !best ||
    best.confidence < MOTION_CONFIDENCE_THRESHOLD ||
    best.minDist > MOTION_MAX_ACCEPTABLE_DISTANCE;

  const isAmbiguous =
    Boolean(best && second) &&
    best.confidence - second.confidence < 0.08 &&
    second.minDist - best.minDist < 0.04 &&
    best.minDist > 0.25;

  const isUncertain = isWeak || isAmbiguous;

  return {
    label: isUncertain ? null : best.label,
    confidence: best?.confidence ?? 0,
    isUncertain,
    topMatches,
  };
}

/**
 * Reconstructs animated 2D upper-body Pose + Hands landmarks across all 30 frames
 * for landmark skeleton replay without storing any video frames.
 */
export function buildReplayFramesFromSequence(sequence: number[]): ReplayPoseAndHandsFrame[] {
  if (sequence.length !== MOTION_SEQUENCE_LENGTH) return [];

  const rawFrames: Array<{ pose: Array<{ x: number; y: number }>; hands: Array<Array<{ x: number; y: number }>> }> = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const includePt = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  for (let f = 0; f < MOTION_TARGET_FRAMES; f++) {
    const base = f * MOTION_FRAME_DIM;
    const posePts: Array<{ x: number; y: number }> = [];
    for (let j = 0; j < 7; j++) {
      const px = sequence[base + j * 3];
      const py = sequence[base + j * 3 + 1];
      posePts.push({ x: px, y: py });
      includePt(px, py);
    }

    const hands: Array<Array<{ x: number; y: number }>> = [];
    const leftPresent = sequence[base + 21] >= 0.5;
    const rightPresent = sequence[base + 22] >= 0.5;

    if (leftPresent) {
      const wx = sequence[base + 23];
      const wy = sequence[base + 24];
      const pts: Array<{ x: number; y: number }> = [];
      for (let p = 0; p < 21; p++) {
        const px = wx + sequence[base + 26 + p * 3] * 0.22;
        const py = wy + sequence[base + 26 + p * 3 + 1] * 0.22;
        pts.push({ x: px, y: py });
        includePt(px, py);
      }
      hands.push(pts);
    }

    if (rightPresent) {
      const wx = sequence[base + 89];
      const wy = sequence[base + 90];
      const pts: Array<{ x: number; y: number }> = [];
      for (let p = 0; p < 21; p++) {
        const px = wx + sequence[base + 92 + p * 3] * 0.22;
        const py = wy + sequence[base + 92 + p * 3 + 1] * 0.22;
        pts.push({ x: px, y: py });
        includePt(px, py);
      }
      hands.push(pts);
    }

    rawFrames.push({ pose: posePts, hands });
  }

  const spanX = Math.max(maxX - minX, 0.8);
  const spanY = Math.max(maxY - minY, 0.8);
  const scale = 0.78 / Math.max(spanX, spanY);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  const mapPt = (pt: { x: number; y: number }): LandmarkPoint => ({
    x: 0.5 + (pt.x - centerX) * scale,
    y: 0.5 + (pt.y - centerY) * scale,
    z: 0,
  });

  return rawFrames.map((fr) => ({
    posePts: fr.pose.map(mapPt),
    hands: fr.hands.map((h) => h.map(mapPt)),
  }));
}
