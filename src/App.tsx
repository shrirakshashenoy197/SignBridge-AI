/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppSettings,
  ConversationMessage,
  FavouritePhrase,
  Language,
  MotionSample,
  PageId,
  SignLabelEntry,
  SignSample,
  UserRole,
} from './types';
import { TRANSLATIONS } from './i18n/translations';
import {
  addUserFavourite,
  addUserMotionSample,
  createDefaultSignLabels,
  createSignLabelId,
  deleteUserFavourite,
  deleteUserMotionSamplesByIds,
  deleteUserSignLabel,
  fetchUserFavourites,
  fetchUserMotionSamples,
  fetchUserSignLabels,
  initAnonymousSession,
  loadFavouritesLocal,
  loadMotionSamplesLocal,
  loadSettingsLocal,
  loadSignLabelsLocal,
  MAX_SAMPLES_PER_SIGN,
  MAX_SIGN_LABELS,
  resetAllUserSignLabels,
  saveSettingsLocal,
  StorageConnectionState,
  upsertUserSignLabel,
} from './services/storageService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PageHeader } from './components/PageHeader';
import { EmergencyOverlay } from './components/EmergencyOverlay';
import { HomePage } from './pages/HomePage';
import { RoleSelectPage } from './pages/RoleSelectPage';
import { PicturePage } from './pages/PicturePage';
import { TypeSpeakPage } from './pages/TypeSpeakPage';
import { DoctorPage } from './pages/DoctorPage';
import { DoctorPatientChatPage } from './pages/DoctorPatientChatPage';
import { ConversationPage } from './pages/ConversationPage';
import { SignPage } from './pages/SignPage';
import { SettingsPage } from './pages/SettingsPage';

function SignBridgeApp() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettingsLocal());
  const [role, setRole] = useState<UserRole | null>(null);
  const [history, setHistory] = useState<PageId[]>(['home']);
  const [emergencyActive, setEmergencyActive] = useState(false);

  // Session-only conversation messages (never persisted to Firestore or localStorage)
  const [messages, setMessages] = useState<ConversationMessage[]>([]);

  // Private per-user persisted data (Firestore with localStorage fallback)
  const [storageState, setStorageState] = useState<StorageConnectionState>({
    mode: 'local',
    anonAuthDisabled: false,
    uid: null,
  });
  const [favourites, setFavourites] = useState<FavouritePhrase[]>(() => loadFavouritesLocal());
  const [signLabels, setSignLabels] = useState<SignLabelEntry[]>(() =>
    loadSignLabelsLocal(settings.language)
  );
  const [motionSamples, setMotionSamples] = useState<MotionSample[]>(() =>
    loadMotionSamplesLocal()
  );
  const [signSaveError, setSignSaveError] = useState<string | null>(null);

  const currentPage = history[history.length - 1] ?? 'home';
  const t = TRANSLATIONS[settings.language];
  const highContrast = settings.contrast === 'high';

  // Apply root text-size accessibility classes
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('text-scale-large', 'text-scale-xlarge');
    if (settings.textSize === 'large') {
      root.classList.add('text-scale-large');
    } else if (settings.textSize === 'xlarge') {
      root.classList.add('text-scale-xlarge');
    }
    root.lang = settings.language;
  }, [settings.textSize, settings.language]);

  // Initialize Firebase anonymous auth + hydrate private favourites, sign labels, and motion samples
  useEffect(() => {
    let active = true;
    (async () => {
      const conn = await initAnonymousSession();
      if (!active) return;
      setStorageState(conn);
      const [loadedFavs, signLoadRes, motionLoadRes] = await Promise.all([
        fetchUserFavourites(conn.uid),
        fetchUserSignLabels(conn.uid, settings.language),
        fetchUserMotionSamples(conn.uid),
      ]);
      if (!active) return;
      setFavourites(loadedFavs);
      setSignLabels(signLoadRes.labels);
      setMotionSamples(motionLoadRes.samples);
      if (signLoadRes.error) {
        setSignSaveError(signLoadRes.error);
      } else if (motionLoadRes.error) {
        setSignSaveError(motionLoadRes.error);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettingsLocal(next);
      return next;
    });
  }, []);

  const toggleLanguage = useCallback(() => {
    updateSettings({ language: settings.language === 'en' ? 'kn' : 'en' });
  }, [settings.language, updateSettings]);

  const getDashboardPage = (activeRole: UserRole | null): PageId =>
    activeRole === 'doctor' ? 'doctor' : 'home';

  const handleSelectRole = useCallback((selectedRole: UserRole) => {
    setRole(selectedRole);
    setHistory([selectedRole === 'doctor' ? 'doctor' : 'home']);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSwitchRole = useCallback(() => {
    setRole((prevRole) => {
      const nextRole: UserRole = prevRole === 'doctor' ? 'patient' : 'doctor';
      setHistory([nextRole === 'doctor' ? 'doctor' : 'home']);
      return nextRole;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateTo = useCallback((page: PageId) => {
    setHistory((prev) => (prev[prev.length - 1] === page ? prev : [...prev, page]));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goBack = useCallback(() => {
    const dashboardPage = getDashboardPage(role);
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : [dashboardPage]));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [role]);

  const goHome = useCallback(() => {
    setHistory([getDashboardPage(role)]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [role]);

  const appendConfirmedMessage = useCallback(
    (
      sender: 'patient' | 'doctor',
      text: string,
      sourceMode: 'sign' | 'picture' | 'type' | 'doctor' | 'emergency',
      msgLanguage?: Language,
      isEmergency?: boolean
    ) => {
      const clean = text.trim();
      if (!clean) return;
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          sender,
          text: clean,
          language: msgLanguage ?? settings.language,
          sourceMode,
          timestamp: Date.now(),
          ...(isEmergency ? { isEmergency: true } : {}),
        },
      ]);
    },
    [settings.language]
  );

  const triggerEmergency = useCallback(() => {
    setEmergencyActive(true);
    appendConfirmedMessage('patient', t.emergencyAlertMessage, 'emergency', settings.language, true);
  }, [appendConfirmedMessage, settings.language, t.emergencyAlertMessage]);

  const handleAddFavourite = useCallback(
    async (text: string, lang: Language) => {
      const added = await addUserFavourite(storageState.uid, text, lang);
      setFavourites((prev) => [added, ...prev]);
    },
    [storageState.uid]
  );

  const handleDeleteFavourite = useCallback(
    async (id: string) => {
      setFavourites((prev) => prev.filter((item) => item.id !== id));
      await deleteUserFavourite(storageState.uid, id);
    },
    [storageState.uid]
  );

  const handleAddSignLabel = useCallback(
    (label: string) => {
      const clean = label.trim().slice(0, 40);
      if (!clean) return;
      setSignLabels((prev) => {
        if (prev.length >= MAX_SIGN_LABELS) {
          setSignSaveError(`Maximum of ${MAX_SIGN_LABELS} sign labels reached.`);
          return prev;
        }
        const maxSlot = prev.reduce((max, item) => Math.max(max, item.slotIndex), -1);
        const created: SignLabelEntry = {
          id: createSignLabelId(),
          slotIndex: Math.min(MAX_SIGN_LABELS, maxSlot + 1),
          label: clean,
          samples: [],
          updatedAt: Date.now(),
        };
        const next = [...prev, created];
        void upsertUserSignLabel(storageState.uid, created, next).then((res) => {
          if (!res.ok && res.error) setSignSaveError(res.error);
        });
        return next;
      });
    },
    [storageState.uid]
  );

  const handleDeleteSignLabel = useCallback(
    (id: string) => {
      setSignLabels((prev) => {
        const next = prev.filter((item) => item.id !== id);
        void deleteUserSignLabel(storageState.uid, id, next).then((res) => {
          if (!res.ok && res.error) setSignSaveError(res.error);
        });
        return next;
      });
    },
    [storageState.uid]
  );

  const handleLoadHospitalPresets = useCallback(() => {
    const defaults = createDefaultSignLabels(settings.language);
    setSignLabels((prev) => {
      const existingNames = new Set(prev.map((x) => x.label.trim().toLowerCase()));
      let maxSlot = prev.reduce((max, item) => Math.max(max, item.slotIndex), -1);
      const added: SignLabelEntry[] = [];
      for (const preset of defaults) {
        if (existingNames.has(preset.label.trim().toLowerCase())) continue;
        if (prev.length + added.length >= MAX_SIGN_LABELS) break;
        maxSlot += 1;
        added.push({
          ...preset,
          id: createSignLabelId(),
          slotIndex: Math.min(MAX_SIGN_LABELS, maxSlot),
          updatedAt: Date.now(),
        });
      }
      if (added.length === 0) return prev;
      const next = [...prev, ...added];
      void Promise.all(
        added.map((entry) => upsertUserSignLabel(storageState.uid, entry, next))
      ).then((results) => {
        const failed = results.find((r) => !r.ok && r.error);
        if (failed?.error) setSignSaveError(failed.error);
      });
      return next;
    });
  }, [settings.language, storageState.uid]);

  const renameTimersRef = useRef<Record<string, number>>({});

  const handleRenameSignLabel = useCallback(
    (id: string, newLabel: string) => {
      setSignLabels((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, label: newLabel.slice(0, 40), updatedAt: Date.now() } : item
        );
        const updated = next.find((i) => i.id === id);
        if (updated) {
          if (renameTimersRef.current[id]) {
            window.clearTimeout(renameTimersRef.current[id]);
          }
          renameTimersRef.current[id] = window.setTimeout(() => {
            delete renameTimersRef.current[id];
            void upsertUserSignLabel(storageState.uid, updated, next).then((res) => {
              if (!res.ok && res.error) setSignSaveError(res.error);
            });
          }, 350);
        }
        return next;
      });
    },
    [storageState.uid]
  );

  const handleAddSignSamples = useCallback(
    (id: string, newSamples: SignSample[]) => {
      setSignLabels((prev) => {
        const next = prev.map((item) =>
          item.id === id
            ? {
                ...item,
                samples: [...item.samples, ...newSamples].slice(-MAX_SAMPLES_PER_SIGN),
                updatedAt: Date.now(),
              }
            : item
        );
        const updated = next.find((i) => i.id === id);
        if (updated) {
          void upsertUserSignLabel(storageState.uid, updated, next).then((res) => {
            if (!res.ok && res.error) setSignSaveError(res.error);
          });
        }
        return next;
      });
    },
    [storageState.uid]
  );

  const handleResetSignLabel = useCallback(
    (id: string) => {
      setSignLabels((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, samples: [], updatedAt: Date.now() } : item
        );
        const updated = next.find((i) => i.id === id);
        if (updated) {
          void upsertUserSignLabel(storageState.uid, updated, next).then((res) => {
            if (!res.ok && res.error) setSignSaveError(res.error);
          });
        }
        return next;
      });
    },
    [storageState.uid]
  );

  const handleResetAllSignLabels = useCallback(() => {
    const defaults = createDefaultSignLabels(settings.language);
    setSignLabels((prev) => {
      const existingIds = prev.map((p) => p.id);
      void resetAllUserSignLabels(storageState.uid, existingIds, defaults).then((res) => {
        if (!res.ok && res.error) setSignSaveError(res.error);
      });
      return defaults;
    });
  }, [settings.language, storageState.uid]);

  const handleSaveMotionSample = useCallback(
    async (input: {
      label: string;
      handCount: 1 | 2;
      frameCount: 30;
      sequence: number[];
    }): Promise<boolean> => {
      const { sample, saveResult } = await addUserMotionSample(storageState.uid, input);
      if (sample) {
        setMotionSamples((prev) => [...prev, sample]);
      }
      if (!saveResult.ok && saveResult.error) {
        setSignSaveError(saveResult.error);
      }
      return Boolean(sample);
    },
    [storageState.uid]
  );

  const handleDeleteMotionSamplesByLabel = useCallback(
    async (label: string) => {
      const targetKey = label.trim().toLowerCase();
      let matchingIds: string[] = [];
      setMotionSamples((prev) => {
        matchingIds = prev
          .filter((s) => s.label.trim().toLowerCase() === targetKey)
          .map((s) => s.id);
        return prev.filter((s) => s.label.trim().toLowerCase() !== targetKey);
      });
      if (matchingIds.length > 0) {
        const res = await deleteUserMotionSamplesByIds(storageState.uid, matchingIds);
        if (!res.ok && res.error) setSignSaveError(res.error);
      }
    },
    [storageState.uid]
  );

  const pageTitleMap: Record<Exclude<PageId, 'home'>, string> = {
    sign: t.modeSignTitle,
    picture: t.modePictureTitle,
    type: t.modeTypeTitle,
    doctor: t.modeDoctorTitle,
    chat: t.modeChatTitle,
    conversation: t.modeConversationTitle,
    settings: t.modeSettingsTitle,
  };

  return (
    <div
      className={`min-h-screen ${
        highContrast ? 'bg-white text-black' : 'bg-[#F8FAFC] text-slate-900'
      }`}
    >
      <EmergencyOverlay
        active={emergencyActive}
        language={settings.language}
        onStop={() => setEmergencyActive(false)}
      />

      {role === null ? (
        <RoleSelectPage
          language={settings.language}
          highContrast={highContrast}
          onSelectRole={handleSelectRole}
          onToggleLanguage={toggleLanguage}
          onTriggerEmergency={triggerEmergency}
        />
      ) : currentPage === 'home' ? (
        <HomePage
          language={settings.language}
          voiceSpeed={settings.voiceSpeed}
          highContrast={highContrast}
          messages={messages}
          onNavigate={navigateTo}
          onSwitchRole={handleSwitchRole}
          onToggleLanguage={toggleLanguage}
          onTriggerEmergency={triggerEmergency}
        />
      ) : currentPage === 'doctor' ? (
        <DoctorPage
          language={settings.language}
          highContrast={highContrast}
          messages={messages}
          onLogDoctorMessage={(text, msgLang) =>
            appendConfirmedMessage('doctor', text, 'doctor', msgLang)
          }
          onNavigate={navigateTo}
          onSwitchRole={handleSwitchRole}
          onToggleLanguage={toggleLanguage}
          onTriggerEmergency={triggerEmergency}
        />
      ) : (
        <>
          <PageHeader
            title={pageTitleMap[currentPage]}
            language={settings.language}
            highContrast={highContrast}
            onBack={goBack}
            onHome={goHome}
            onSwitchRole={handleSwitchRole}
            onToggleLanguage={toggleLanguage}
            onTriggerEmergency={triggerEmergency}
          />

          <main className="pb-12">
            {currentPage === 'picture' && (
              <PicturePage
                language={settings.language}
                voiceSpeed={settings.voiceSpeed}
                highContrast={highContrast}
                onConfirmedMessage={(text) =>
                  appendConfirmedMessage('patient', text, 'picture')
                }
              />
            )}

            {currentPage === 'type' && (
              <TypeSpeakPage
                language={settings.language}
                voiceSpeed={settings.voiceSpeed}
                highContrast={highContrast}
                favourites={favourites}
                onAddFavourite={handleAddFavourite}
                onDeleteFavourite={handleDeleteFavourite}
                onConfirmedMessage={(text) =>
                  appendConfirmedMessage('patient', text, 'type')
                }
              />
            )}

            {currentPage === 'chat' && (
              <DoctorPatientChatPage
                language={settings.language}
                voiceSpeed={settings.voiceSpeed}
                highContrast={highContrast}
                messages={messages}
                signLabels={signLabels}
                saveError={signSaveError}
                onDismissSaveError={() => setSignSaveError(null)}
                onAddSignLabel={handleAddSignLabel}
                onDeleteSignLabel={handleDeleteSignLabel}
                onLoadHospitalPresets={handleLoadHospitalPresets}
                onRenameLabel={handleRenameSignLabel}
                onAddSamples={handleAddSignSamples}
                onResetLabel={handleResetSignLabel}
                onResetAll={handleResetAllSignLabels}
                onSendPatientMessage={(text) =>
                  appendConfirmedMessage('patient', text, 'sign')
                }
                onSendDoctorMessage={(text, msgLang) =>
                  appendConfirmedMessage('doctor', text, 'doctor', msgLang)
                }
              />
            )}

            {currentPage === 'conversation' && (
              <ConversationPage
                messages={messages}
                language={settings.language}
                voiceSpeed={settings.voiceSpeed}
                highContrast={highContrast}
                onClearSession={() => setMessages([])}
              />
            )}

            {currentPage === 'sign' && (
              <SignPage
                language={settings.language}
                voiceSpeed={settings.voiceSpeed}
                highContrast={highContrast}
                signLabels={signLabels}
                motionSamples={motionSamples}
                saveError={signSaveError}
                onDismissSaveError={() => setSignSaveError(null)}
                onAddSignLabel={handleAddSignLabel}
                onDeleteSignLabel={handleDeleteSignLabel}
                onLoadHospitalPresets={handleLoadHospitalPresets}
                onRenameLabel={handleRenameSignLabel}
                onAddSamples={handleAddSignSamples}
                onResetLabel={handleResetSignLabel}
                onResetAll={handleResetAllSignLabels}
                onSaveMotionSample={handleSaveMotionSample}
                onDeleteMotionSamplesByLabel={handleDeleteMotionSamplesByLabel}
                onConfirmedMessage={(text) =>
                  appendConfirmedMessage('patient', text, 'sign')
                }
              />
            )}

            {currentPage === 'settings' && (
              <SettingsPage
                settings={settings}
                storageState={storageState}
                onUpdateSettings={updateSettings}
              />
            )}
          </main>
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SignBridgeApp />
    </ErrorBoundary>
  );
}
