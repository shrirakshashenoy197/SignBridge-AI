import React from 'react';
import { User, Stethoscope, AlertTriangle, Globe, ArrowRight } from 'lucide-react';
import { Language, UserRole } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface RoleSelectPageProps {
  language: Language;
  highContrast: boolean;
  onSelectRole: (role: UserRole) => void;
  onToggleLanguage: () => void;
  onTriggerEmergency: () => void;
}

export const RoleSelectPage: React.FC<RoleSelectPageProps> = ({
  language,
  highContrast,
  onSelectRole,
  onToggleLanguage,
  onTriggerEmergency,
}) => {
  const t = TRANSLATIONS[language];

  return (
    <div className="min-h-screen flex flex-col">
      <header
        className={`border-b ${
          highContrast ? 'bg-white border-black' : 'bg-white border-slate-200'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <span className="text-xl font-extrabold tracking-tight text-[#0F766E] whitespace-nowrap shrink-0">
            {t.appName}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLanguage}
              className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                highContrast
                  ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
              }`}
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span>{language === 'en' ? 'ಕನ್ನಡ' : 'English'}</span>
            </button>

            <button
              type="button"
              onClick={onTriggerEmergency}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{t.helpButton}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-14 flex flex-col justify-center space-y-8">
        <div className="space-y-3 text-center max-w-2xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance">
            {t.roleSelectHeading}
          </h1>
          <p className={`text-base sm:text-lg ${highContrast ? 'text-black font-medium' : 'text-slate-600'}`}>
            {t.roleSelectSub}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          <button
            type="button"
            onClick={() => onSelectRole('patient')}
            className={`group rounded-3xl p-7 sm:p-8 text-left flex flex-col justify-between gap-6 min-h-[220px] transition-all active:scale-[0.99] cursor-pointer ${
              highContrast
                ? 'bg-white border-2 border-black text-black hover:bg-slate-100'
                : 'bg-white border-2 border-slate-200 hover:border-[#0F766E] shadow-sm'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 ${
                  highContrast ? 'bg-black text-white' : 'bg-teal-50 text-[#0F766E]'
                }`}
              >
                <User className="w-9 h-9" />
              </div>
              <ArrowRight
                className={`w-6 h-6 transition-transform group-hover:translate-x-1 ${
                  highContrast ? 'text-black' : 'text-slate-400 group-hover:text-[#0F766E]'
                }`}
              />
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {t.iAmPatient}
              </h2>
              <p className={`mt-2 text-base leading-relaxed ${highContrast ? 'text-black' : 'text-slate-600'}`}>
                {t.iAmPatientDesc}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectRole('doctor')}
            className={`group rounded-3xl p-7 sm:p-8 text-left flex flex-col justify-between gap-6 min-h-[220px] transition-all active:scale-[0.99] cursor-pointer ${
              highContrast
                ? 'bg-black text-white border-2 border-black hover:bg-slate-900'
                : 'bg-[#0F766E] text-white hover:bg-[#0d645d] shadow-sm'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                <Stethoscope className="w-9 h-9 text-white" />
              </div>
              <ArrowRight className="w-6 h-6 text-white/80 transition-transform group-hover:translate-x-1" />
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {t.iAmDoctor}
              </h2>
              <p className="mt-2 text-base leading-relaxed text-teal-50">
                {t.iAmDoctorDesc}
              </p>
            </div>
          </button>
        </div>
      </main>
    </div>
  );
};
