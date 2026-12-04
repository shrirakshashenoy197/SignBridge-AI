import React from 'react';
import { ArrowLeft, Home, AlertTriangle, ArrowLeftRight } from 'lucide-react';
import { Language } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface PageHeaderProps {
  title: string;
  language: Language;
  highContrast: boolean;
  onBack: () => void;
  onHome: () => void;
  onSwitchRole: () => void;
  onToggleLanguage: () => void;
  onTriggerEmergency: () => void;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  language,
  highContrast,
  onBack,
  onHome,
  onSwitchRole,
  onToggleLanguage,
  onTriggerEmergency,
}) => {
  const t = TRANSLATIONS[language];

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md ${
        highContrast
          ? 'bg-white border-black text-black'
          : 'bg-white/95 border-slate-200 text-slate-900'
      }`}
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onBack}
            className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl font-semibold text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              highContrast
                ? 'border-2 border-black text-black hover:bg-black hover:text-white'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
            }`}
            aria-label={t.back}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="hidden xs:inline sm:inline">{t.back}</span>
          </button>

          <button
            type="button"
            onClick={onHome}
            className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl font-semibold text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              highContrast
                ? 'border-2 border-black text-black hover:bg-black hover:text-white'
                : 'bg-teal-50 text-[#0F766E] hover:bg-teal-100'
            }`}
            aria-label={t.home}
          >
            <Home className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t.home}</span>
          </button>
        </div>

        <h1 className="text-sm sm:text-lg font-bold tracking-tight truncate text-center px-1">
          {title}
        </h1>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onSwitchRole}
            className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              highContrast
                ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                : 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
            }`}
            aria-label={t.switchRole}
            title={t.switchRole}
          >
            <ArrowLeftRight className="w-4 h-4 shrink-0 text-[#0F766E]" />
            <span className="hidden md:inline">{t.switchRole}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              highContrast
                ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                : 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            {language === 'en' ? 'ಕನ್ನಡ' : 'English'}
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
  );
};
