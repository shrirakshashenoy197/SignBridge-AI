import React, { useEffect } from 'react';
import { AlertOctagon, Square } from 'lucide-react';
import { Language } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { playAlertTone } from '../utils/speech';

interface EmergencyOverlayProps {
  active: boolean;
  language: Language;
  onStop: () => void;
}

export const EmergencyOverlay: React.FC<EmergencyOverlayProps> = ({
  active,
  language,
  onStop,
}) => {
  const t = TRANSLATIONS[language];

  useEffect(() => {
    if (!active) return;
    const stopTone = playAlertTone();
    return () => {
      stopTone();
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="emergency-alert-title"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 bg-rose-700 text-white"
    >
      <div className="absolute inset-0 bg-rose-600/70 animate-pulse pointer-events-none" />

      <div className="relative z-10 max-w-xl w-full flex flex-col items-center text-center gap-6">
        <div className="w-28 h-28 rounded-full bg-white text-rose-700 flex items-center justify-center shadow-2xl">
          <AlertOctagon className="w-16 h-16" strokeWidth={2.5} />
        </div>

        <div className="space-y-3">
          <h2
            id="emergency-alert-title"
            className="text-4xl sm:text-6xl font-extrabold tracking-tight text-balance"
          >
            {t.emergencyTitle}
          </h2>
          <p className="text-xl sm:text-2xl font-semibold text-rose-100">
            {t.emergencySubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onStop}
          className="mt-4 w-full sm:w-auto min-h-[64px] px-10 py-4 rounded-2xl bg-white text-rose-800 hover:bg-rose-50 font-extrabold text-xl flex items-center justify-center gap-3 shadow-xl active:scale-[0.98] transition-transform cursor-pointer"
        >
          <Square className="w-6 h-6 fill-rose-800" />
          <span>{t.stopAlert}</span>
        </button>
      </div>
    </div>
  );
};
