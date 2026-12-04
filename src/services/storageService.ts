import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { DEFAULT_SIGN_LABELS } from '../data/pictureCards';
import {
  AppSettings,
  FavouritePhrase,
  Language,
  MotionSample,
  SignLabelEntry,
  SignSample,
} from '../types';
import {
  MAX_MOTION_LABEL_LENGTH,
  MOTION_SAMPLE_VERSION,
  MOTION_SEQUENCE_LENGTH,
  MOTION_TARGET_FRAMES,
} from '../utils/motionDtw';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const LS_FAVOURITES_KEY = 'signbridge_favourites_v1';
const LS_SIGN_LABELS_KEY = 'signbridge_sign_labels_v1';
const LS_MOTION_SAMPLES_KEY = 'signbridge_motion_samples_v2';
const LS_SETTINGS_KEY = 'signbridge_settings_v1';

export type StorageBackendMode = 'firestore' | 'local';

export interface StorageConnectionState {
  mode: StorageBackendMode;
  anonAuthDisabled: boolean;
  uid: string | null;
}

export interface SaveResult {
  ok: boolean;
  error?: string;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
export const MAX_SAMPLES_PER_SIGN = 100;
export const MAX_SIGN_LABELS = 200;
export const MAX_MOTION_SAMPLES_TOTAL = 500;

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const candidate = `${prefix}-${Date.now()}-${rand}`;
  return VALID_ID_REGEX.test(candidate) ? candidate.slice(0, 128) : `${prefix}-${Date.now()}`;
}

export function createSignLabelId(): string {
  return makeSafeId('sign');
}

export function createMotionSampleId(): string {
  return makeSafeId('ms');
}

export function createDefaultSignLabels(language: Language): SignLabelEntry[] {
  return DEFAULT_SIGN_LABELS.map((item) => ({
    id: `slot-${item.slotIndex}`,
    slotIndex: item.slotIndex,
    label: language === 'kn' ? item.kn : item.en,
    samples: [],
    updatedAt: Date.now(),
  }));
}

export function loadSettingsLocal(): AppSettings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY);
    if (!raw) {
      return { language: 'en', textSize: 'normal', contrast: 'standard', voiceSpeed: 1.0 };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      language: parsed.language === 'kn' ? 'kn' : 'en',
      textSize:
        parsed.textSize === 'large' || parsed.textSize === 'xlarge' ? parsed.textSize : 'normal',
      contrast: parsed.contrast === 'high' ? 'high' : 'standard',
      voiceSpeed:
        parsed.voiceSpeed === 0.75 || parsed.voiceSpeed === 1.25 ? parsed.voiceSpeed : 1.0,
    };
  } catch {
    return { language: 'en', textSize: 'normal', contrast: 'standard', voiceSpeed: 1.0 };
  }
}

export function saveSettingsLocal(settings: AppSettings): void {
  try {
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadFavouritesLocal(): FavouritePhrase[] {
  try {
    const raw = localStorage.getItem(LS_FAVOURITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FavouritePhrase[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFavouritesLocal(items: FavouritePhrase[]): void {
  try {
    localStorage.setItem(LS_FAVOURITES_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSignLabelsLocal(language: Language): SignLabelEntry[] {
  try {
    const raw = localStorage.getItem(LS_SIGN_LABELS_KEY);
    if (!raw) return createDefaultSignLabels(language);
    const parsed = JSON.parse(raw) as SignLabelEntry[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return createDefaultSignLabels(language);
    }
    return parsed
      .filter((item) => item && typeof item.id === 'string' && typeof item.label === 'string')
      .map((item, idx) => ({
        ...item,
        slotIndex: typeof item.slotIndex === 'number' ? item.slotIndex : idx,
        samples: Array.isArray(item.samples) ? item.samples : [],
      }))
      .sort((a, b) => a.slotIndex - b.slotIndex);
  } catch {
    return createDefaultSignLabels(language);
  }
}

export function saveSignLabelsLocal(labels: SignLabelEntry[]): SaveResult {
  try {
    localStorage.setItem(LS_SIGN_LABELS_KEY, JSON.stringify(labels));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Local storage save failed: ${err.message}`
          : 'Local storage save failed (storage full or blocked).',
    };
  }
}

function sanitizeSamples(samples: SignSample[]): SignSample[] {
  return samples
    .filter(
      (s) =>
        (s.handCount === 1 || s.handCount === 2) &&
        Array.isArray(s.vector) &&
        (s.vector.length === 63 || s.vector.length === 126)
    )
    .slice(-MAX_SAMPLES_PER_SIGN)
    .map((s) => ({
      handCount: s.handCount,
      vector: s.vector.map((v) => Number(v.toFixed(4))),
    }));
}

async function ensureUserDoc(uid: string): Promise<void> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        userId: uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

export async function initAnonymousSession(): Promise<StorageConnectionState> {
  try {
    const uid = await new Promise<string>((resolve, reject) => {
      const unsubscribe = onAuthStateChanged(
        auth,
        async (user) => {
          unsubscribe();
          if (user) {
            resolve(user.uid);
            return;
          }
          try {
            const cred = await signInAnonymously(auth);
            resolve(cred.user.uid);
          } catch (err) {
            reject(err);
          }
        },
        (err) => {
          unsubscribe();
          reject(err);
        }
      );
    });

    await ensureUserDoc(uid);
    return { mode: 'firestore', anonAuthDisabled: false, uid };
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    const msg = err instanceof Error ? err.message : String(err);
    const anonDisabled =
      code.includes('operation-not-allowed') ||
      code.includes('admin-restricted-operation') ||
      msg.includes('operation-not-allowed') ||
      msg.includes('admin-restricted-operation');
    return { mode: 'local', anonAuthDisabled: anonDisabled, uid: null };
  }
}

export async function fetchUserFavourites(uid: string | null): Promise<FavouritePhrase[]> {
  if (!uid) return loadFavouritesLocal();

  const colPath = `users/${uid}/favourites`;
  try {
    const q = query(collection(db, 'users', uid, 'favourites'), where('userId', '==', uid));
    const snap = await getDocs(q);
    const list: FavouritePhrase[] = snap.docs.map((d) => {
      const data = d.data() as {
        id: string;
        text: string;
        language: Language;
        createdAt?: Timestamp;
      };
      return {
        id: data.id,
        text: data.text,
        language: data.language === 'kn' ? 'kn' : 'en',
        createdAt: data.createdAt?.toMillis?.() ?? Date.now(),
      };
    });
    list.sort((a, b) => b.createdAt - a.createdAt);
    saveFavouritesLocal(list);
    return list;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.LIST, colPath);
    } catch {
      return loadFavouritesLocal();
    }
  }
}

export async function addUserFavourite(
  uid: string | null,
  text: string,
  language: Language
): Promise<FavouritePhrase> {
  const cleanText = text.trim().slice(0, 200);
  const id = makeSafeId('fav');
  const item: FavouritePhrase = {
    id,
    text: cleanText,
    language,
    createdAt: Date.now(),
  };

  if (!uid) {
    const current = loadFavouritesLocal();
    const updated = [item, ...current];
    saveFavouritesLocal(updated);
    return item;
  }

  const docPath = `users/${uid}/favourites/${id}`;
  try {
    await ensureUserDoc(uid);
    await setDoc(doc(db, 'users', uid, 'favourites', id), {
      id,
      userId: uid,
      text: cleanText,
      language,
      createdAt: serverTimestamp(),
    });
    const current = loadFavouritesLocal();
    saveFavouritesLocal([item, ...current]);
    return item;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, docPath);
    } catch {
      const current = loadFavouritesLocal();
      saveFavouritesLocal([item, ...current]);
      return item;
    }
  }
}

export async function deleteUserFavourite(uid: string | null, id: string): Promise<void> {
  const current = loadFavouritesLocal().filter((f) => f.id !== id);
  saveFavouritesLocal(current);

  if (!uid) return;
  const docPath = `users/${uid}/favourites/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'favourites', id));
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.DELETE, docPath);
    } catch {
      // Local state already updated
    }
  }
}

/**
 * Loads all saved sign labels for the user (30+ supported), preserving any existing samples.
 * Also merges any locally-saved labels if cloud had fewer, and seeds 30 hospital defaults only when empty.
 */
export async function fetchUserSignLabels(
  uid: string | null,
  language: Language
): Promise<{ labels: SignLabelEntry[]; error?: string }> {
  const localLabels = loadSignLabelsLocal(language);
  if (!uid) {
    return { labels: localLabels };
  }

  const colPath = `users/${uid}/signLabels`;
  try {
    const q = query(collection(db, 'users', uid, 'signLabels'), where('userId', '==', uid));
    const snap = await getDocs(q);

    if (snap.empty) {
      // Seed defaults (or preserve any local labels with samples)
      const seed = localLabels.length > 0 ? localLabels : createDefaultSignLabels(language);
      await Promise.all(seed.map((entry) => upsertUserSignLabel(uid, entry, seed)));
      const localSave = saveSignLabelsLocal(seed);
      return { labels: seed, error: localSave.ok ? undefined : localSave.error };
    }

    const loaded: SignLabelEntry[] = snap.docs.map((d) => {
      const data = d.data() as {
        id: string;
        slotIndex: number;
        label: string;
        samples?: SignSample[];
        updatedAt?: Timestamp;
      };
      return {
        id: data.id,
        slotIndex: data.slotIndex,
        label: data.label,
        samples: Array.isArray(data.samples) ? data.samples : [],
        updatedAt: data.updatedAt?.toMillis?.() ?? Date.now(),
      };
    });

    loaded.sort((a, b) => a.slotIndex - b.slotIndex);
    const localSave = saveSignLabelsLocal(loaded);
    return { labels: loaded, error: localSave.ok ? undefined : localSave.error };
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.LIST, colPath);
    } catch {
      return {
        labels: localLabels,
        error: 'Could not load cloud sign labels; using locally saved signs.',
      };
    }
  }
}

export async function upsertUserSignLabel(
  uid: string | null,
  entry: SignLabelEntry,
  fullListSnapshot?: SignLabelEntry[]
): Promise<SaveResult> {
  const cleanLabel = entry.label.slice(0, 40);
  const cleanSamples = sanitizeSamples(entry.samples);
  const cleanEntry: SignLabelEntry = {
    ...entry,
    slotIndex: Math.max(0, Math.min(MAX_SIGN_LABELS, entry.slotIndex)),
    label: cleanLabel,
    samples: cleanSamples,
  };

  let nextLocal: SignLabelEntry[];
  if (fullListSnapshot) {
    nextLocal = fullListSnapshot.map((item) => (item.id === cleanEntry.id ? cleanEntry : item));
    if (!nextLocal.some((item) => item.id === cleanEntry.id)) {
      nextLocal.push(cleanEntry);
    }
  } else {
    const currentLocal = loadSignLabelsLocal('en');
    const exists = currentLocal.some((item) => item.id === cleanEntry.id);
    nextLocal = exists
      ? currentLocal.map((item) => (item.id === cleanEntry.id ? cleanEntry : item))
      : [...currentLocal, cleanEntry];
  }
  nextLocal.sort((a, b) => a.slotIndex - b.slotIndex);

  const localRes = saveSignLabelsLocal(nextLocal);

  if (!uid) {
    return localRes;
  }

  const docPath = `users/${uid}/signLabels/${cleanEntry.id}`;
  const docRef = doc(db, 'users', uid, 'signLabels', cleanEntry.id);

  try {
    await ensureUserDoc(uid);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      await setDoc(docRef, {
        id: cleanEntry.id,
        userId: uid,
        slotIndex: cleanEntry.slotIndex,
        label: cleanLabel,
        samples: cleanSamples,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        label: cleanLabel,
        samples: cleanSamples,
        updatedAt: serverTimestamp(),
      });
    }
    return localRes;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, docPath);
    } catch (wrapped) {
      return {
        ok: false,
        error:
          wrapped instanceof Error
            ? 'Could not save sign to cloud storage. Check connection or permissions.'
            : 'Could not save sign.',
      };
    }
  }
}

export async function deleteUserSignLabel(
  uid: string | null,
  id: string,
  remainingList: SignLabelEntry[]
): Promise<SaveResult> {
  const localRes = saveSignLabelsLocal(remainingList);
  if (!uid) return localRes;

  const docPath = `users/${uid}/signLabels/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'signLabels', id));
    return localRes;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.DELETE, docPath);
    } catch {
      return {
        ok: false,
        error: 'Could not delete sign from cloud storage.',
      };
    }
  }
}

export async function resetAllUserSignLabels(
  uid: string | null,
  existingIds: string[],
  defaults: SignLabelEntry[]
): Promise<SaveResult> {
  const localRes = saveSignLabelsLocal(defaults);
  if (!uid) return localRes;

  try {
    const defaultIds = new Set(defaults.map((d) => d.id));
    const removedIds = existingIds.filter((id) => !defaultIds.has(id));
    await Promise.all([
      ...removedIds.map((id) => deleteDoc(doc(db, 'users', uid, 'signLabels', id))),
      ...defaults.map((entry) => upsertUserSignLabel(uid, entry, defaults)),
    ]);
    return localRes;
  } catch {
    return {
      ok: false,
      error: 'Could not reset all signs in cloud storage.',
    };
  }
}

function isValidMotionSequencePayload(
  version: unknown,
  handCount: unknown,
  frameCount: unknown,
  sequence: unknown
): sequence is number[] {
  if (version !== MOTION_SAMPLE_VERSION) return false;
  if (handCount !== 1 && handCount !== 2) return false;
  if (frameCount !== MOTION_TARGET_FRAMES) return false;
  if (!Array.isArray(sequence)) return false;
  return sequence.length === MOTION_SEQUENCE_LENGTH && typeof sequence[0] === 'number';
}

export function loadMotionSamplesLocal(): MotionSample[] {
  try {
    const raw = localStorage.getItem(LS_MOTION_SAMPLES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MotionSample[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.id === 'string' &&
          VALID_ID_REGEX.test(item.id) &&
          typeof item.label === 'string' &&
          item.label.trim().length >= 1 &&
          item.label.trim().length <= MAX_MOTION_LABEL_LENGTH &&
          isValidMotionSequencePayload(
            item.version,
            item.handCount,
            item.frameCount,
            item.sequence
          )
      )
      .slice(-MAX_MOTION_SAMPLES_TOTAL);
  } catch {
    return [];
  }
}

export function saveMotionSamplesLocal(samples: MotionSample[]): SaveResult {
  try {
    const bounded = samples.slice(-MAX_MOTION_SAMPLES_TOTAL);
    localStorage.setItem(LS_MOTION_SAMPLES_KEY, JSON.stringify(bounded));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Local storage save failed: ${err.message}`
          : 'Local storage save failed (storage full or blocked).',
    };
  }
}

export async function fetchUserMotionSamples(
  uid: string | null
): Promise<{ samples: MotionSample[]; error?: string }> {
  const localSamples = loadMotionSamplesLocal();
  if (!uid) {
    return { samples: localSamples };
  }

  const colPath = `users/${uid}/motionSamples`;
  try {
    const q = query(collection(db, 'users', uid, 'motionSamples'), where('userId', '==', uid));
    const snap = await getDocs(q);
    const loaded: MotionSample[] = [];
    for (const d of snap.docs) {
      const data = d.data() as {
        id?: string;
        version?: number;
        label?: string;
        handCount?: 1 | 2;
        frameCount?: number;
        sequence?: number[];
        createdAt?: Timestamp;
      };
      // Ignore old v1 motion samples without pose data
      if (
        typeof data.id === 'string' &&
        typeof data.label === 'string' &&
        data.label.trim().length >= 1 &&
        data.label.trim().length <= MAX_MOTION_LABEL_LENGTH &&
        (data.handCount === 1 || data.handCount === 2) &&
        isValidMotionSequencePayload(
          data.version,
          data.handCount,
          data.frameCount,
          data.sequence
        )
      ) {
        loaded.push({
          id: data.id,
          version: MOTION_SAMPLE_VERSION,
          label: data.label.trim().slice(0, MAX_MOTION_LABEL_LENGTH),
          handCount: data.handCount,
          frameCount: MOTION_TARGET_FRAMES,
          sequence: data.sequence,
          createdAt: data.createdAt?.toMillis?.() ?? Date.now(),
        });
      }
    }
    loaded.sort((a, b) => a.createdAt - b.createdAt);
    const localSave = saveMotionSamplesLocal(loaded);
    return { samples: loaded, error: localSave.ok ? undefined : localSave.error };
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.LIST, colPath);
    } catch {
      return {
        samples: localSamples,
        error: 'Could not load cloud motion samples; using locally saved samples.',
      };
    }
  }
}

export async function addUserMotionSample(
  uid: string | null,
  input: {
    label: string;
    handCount: 1 | 2;
    frameCount: 30;
    sequence: number[];
  }
): Promise<{ sample: MotionSample | null; saveResult: SaveResult }> {
  const cleanLabel = input.label.trim().slice(0, MAX_MOTION_LABEL_LENGTH);
  if (!cleanLabel) {
    return { sample: null, saveResult: { ok: false, error: 'Motion phrase label cannot be empty.' } };
  }
  if (
    !isValidMotionSequencePayload(
      MOTION_SAMPLE_VERSION,
      input.handCount,
      input.frameCount,
      input.sequence
    )
  ) {
    return {
      sample: null,
      saveResult: { ok: false, error: 'Invalid v2 pose+hand landmark sequence size.' },
    };
  }

  const id = createMotionSampleId();
  const cleanSequence = input.sequence.map((v) => Number(v.toFixed(3)));
  const sample: MotionSample = {
    id,
    version: MOTION_SAMPLE_VERSION,
    label: cleanLabel,
    handCount: input.handCount,
    frameCount: MOTION_TARGET_FRAMES,
    sequence: cleanSequence,
    createdAt: Date.now(),
  };

  const currentLocal = loadMotionSamplesLocal();
  const nextLocal = [...currentLocal, sample].slice(-MAX_MOTION_SAMPLES_TOTAL);
  const localRes = saveMotionSamplesLocal(nextLocal);

  if (!uid) {
    return { sample, saveResult: localRes };
  }

  const docPath = `users/${uid}/motionSamples/${id}`;
  try {
    await ensureUserDoc(uid);
    await setDoc(doc(db, 'users', uid, 'motionSamples', id), {
      id,
      userId: uid,
      version: MOTION_SAMPLE_VERSION,
      label: cleanLabel,
      handCount: sample.handCount,
      frameCount: MOTION_TARGET_FRAMES,
      sequence: cleanSequence,
      createdAt: serverTimestamp(),
    });
    return { sample, saveResult: localRes };
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, docPath);
    } catch (wrapped) {
      return {
        sample,
        saveResult: {
          ok: false,
          error:
            wrapped instanceof Error
              ? 'Could not save motion sample to cloud storage; kept locally.'
              : 'Could not save motion sample to cloud storage.',
        },
      };
    }
  }
}

export async function deleteUserMotionSample(
  uid: string | null,
  sampleId: string
): Promise<SaveResult> {
  const current = loadMotionSamplesLocal().filter((s) => s.id !== sampleId);
  const localRes = saveMotionSamplesLocal(current);
  if (!uid) return localRes;

  const docPath = `users/${uid}/motionSamples/${sampleId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'motionSamples', sampleId));
    return localRes;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.DELETE, docPath);
    } catch {
      return {
        ok: false,
        error: 'Could not delete motion sample from cloud storage.',
      };
    }
  }
}

export async function deleteUserMotionSamplesByIds(
  uid: string | null,
  sampleIds: string[]
): Promise<SaveResult> {
  const idSet = new Set(sampleIds);
  const current = loadMotionSamplesLocal().filter((s) => !idSet.has(s.id));
  const localRes = saveMotionSamplesLocal(current);
  if (!uid || sampleIds.length === 0) return localRes;

  try {
    await Promise.all(
      sampleIds.map((id) => deleteDoc(doc(db, 'users', uid, 'motionSamples', id)))
    );
    return localRes;
  } catch {
    return {
      ok: false,
      error: 'Could not delete all motion samples from cloud storage.',
    };
  }
}
