import { SignLabelEntry } from '../types';

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
}

export const KNN_K = 3;
export const MIN_SAMPLES_PER_SIGN = 5;
export const KNN_CONFIDENCE_THRESHOLD = 0.65;
export const MAX_ACCEPTABLE_DISTANCE = 0.36;
export const STABILITY_DURATION_MS = 1000;

/**
 * Normalizes a single 21-point hand relative to wrist position (translation invariance)
 * and maximum point distance from wrist (scale invariance).
 */
function normalizeSingleHand(landmarks: LandmarkPoint[]): number[] {
  if (landmarks.length === 0) return new Array(63).fill(0);
  const wrist = landmarks[0];
  const shifted = landmarks.map((pt) => ({
    x: pt.x - wrist.x,
    y: pt.y - wrist.y,
    z: pt.z - wrist.z,
  }));

  let maxDist = 0;
  for (const pt of shifted) {
    const d = Math.hypot(pt.x, pt.y, pt.z);
    if (d > maxDist) maxDist = d;
  }
  const scale = Math.max(maxDist, 1e-5);

  const flat: number[] = [];
  for (const pt of shifted) {
    flat.push(
      Number((pt.x / scale).toFixed(4)),
      Number((pt.y / scale).toFixed(4)),
      Number((pt.z / scale).toFixed(4))
    );
  }
  return flat;
}

/**
 * Normalizes 1 or 2 hands into a position- and size-invariant feature vector.
 * - 1 hand: 63 floats
 * - 2 hands: 126 floats, ordered consistently left-to-right by handedness or wrist X.
 */
export function normalizeHandsLandmarks(
  hands: LandmarkPoint[][],
  handednesses?: string[]
): { vector: number[]; handCount: 1 | 2 } | null {
  if (!hands || hands.length === 0) return null;

  if (hands.length === 1) {
    return {
      handCount: 1,
      vector: normalizeSingleHand(hands[0]),
    };
  }

  const pair = hands.slice(0, 2).map((lm, idx) => ({
    lm,
    label: handednesses?.[idx]?.toLowerCase() ?? '',
    wristX: lm[0]?.x ?? 0,
  }));

  pair.sort((a, b) => {
    if (a.label && b.label && a.label !== b.label) {
      return a.label === 'left' ? -1 : 1;
    }
    return a.wristX - b.wristX;
  });

  const v1 = normalizeSingleHand(pair[0].lm);
  const v2 = normalizeSingleHand(pair[1].lm);

  return {
    handCount: 2,
    vector: [...v1, ...v2],
  };
}

function euclideanDistance(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return Infinity;
  let sum = 0;
  for (let i = 0; i < len; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum / len);
}

export interface SignMatchCandidate {
  labelId: string;
  label: string;
  confidence: number;
  minDist: number;
}

export interface ClassificationResult {
  labelId: string | null;
  label: string | null;
  confidence: number;
  isUncertain: boolean;
  topMatches: SignMatchCandidate[];
}

/**
 * Runs k-nearest neighbours (k=3) over user-trained sign labels with >= 5 samples
 * matching the exact hand count (1-hand and 2-hand signs are compared separately).
 * Flags weak or close matches as "Not sure" while surfacing top 3 candidate matches.
 */
export function classifySign(
  input: { vector: number[]; handCount: 1 | 2 },
  labels: SignLabelEntry[]
): ClassificationResult {
  const allDistances: Array<{ labelId: string; label: string; dist: number }> = [];
  const perLabelStats: Array<{
    labelId: string;
    label: string;
    minDist: number;
    meanTopKDist: number;
  }> = [];

  for (const entry of labels) {
    const cleanLabel = entry.label.trim();
    if (!cleanLabel) continue;

    const matchingDists: number[] = [];
    for (const sample of entry.samples) {
      if (sample.handCount !== input.handCount) continue;
      if (sample.vector.length !== input.vector.length) continue;
      const dist = euclideanDistance(input.vector, sample.vector);
      matchingDists.push(dist);
      allDistances.push({ labelId: entry.id, label: cleanLabel, dist });
    }

    if (matchingDists.length < MIN_SAMPLES_PER_SIGN) continue;

    matchingDists.sort((a, b) => a - b);
    const topK = matchingDists.slice(0, Math.min(KNN_K, matchingDists.length));
    const meanTopKDist = topK.reduce((acc, d) => acc + d, 0) / topK.length;

    perLabelStats.push({
      labelId: entry.id,
      label: cleanLabel,
      minDist: matchingDists[0],
      meanTopKDist,
    });
  }

  if (perLabelStats.length === 0 || allDistances.length === 0) {
    return {
      labelId: null,
      label: null,
      confidence: 0,
      isUncertain: true,
      topMatches: [],
    };
  }

  // Filter global distances down to only labels that met MIN_SAMPLES_PER_SIGN
  const eligibleIds = new Set(perLabelStats.map((s) => s.labelId));
  const eligibleDistances = allDistances
    .filter((d) => eligibleIds.has(d.labelId))
    .sort((a, b) => a.dist - b.dist);

  const k = Math.min(KNN_K, eligibleDistances.length);
  const nearest = eligibleDistances.slice(0, k);

  const voteWeights = new Map<string, number>();
  let totalVoteWeight = 0;

  for (const item of nearest) {
    const w = 1 / (item.dist + 0.05);
    totalVoteWeight += w;
    voteWeights.set(item.labelId, (voteWeights.get(item.labelId) ?? 0) + w);
  }

  const ranked: SignMatchCandidate[] = perLabelStats
    .map((stat) => {
      const voteRatio = totalVoteWeight > 0 ? (voteWeights.get(stat.labelId) ?? 0) / totalVoteWeight : 0;
      const proximityScore = Math.max(0, Math.min(1, 1 - stat.meanTopKDist / 0.5));
      const confidence = Number((voteRatio * 0.55 + proximityScore * 0.45).toFixed(2));
      return {
        labelId: stat.labelId,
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

  const isWeakMatch =
    !best || best.confidence < KNN_CONFIDENCE_THRESHOLD || best.minDist > MAX_ACCEPTABLE_DISTANCE;

  const isCloseMatch =
    Boolean(best && second) &&
    (best.confidence - second.confidence < 0.12 ||
      (second.minDist - best.minDist < 0.035 && best.minDist > 0.12));

  const isUncertain = isWeakMatch || isCloseMatch;

  return {
    labelId: isUncertain ? null : best.labelId,
    label: isUncertain ? null : best.label,
    confidence: best?.confidence ?? 0,
    isUncertain,
    topMatches,
  };
}
