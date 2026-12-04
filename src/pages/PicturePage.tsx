import React, { useState } from 'react';
import * as LucideIcons from 'lucide-react';
import { Language, PictureCategoryId, VoiceSpeed } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { PAIN_LEVELS, PICTURE_CARDS, PICTURE_CATEGORIES } from '../data/pictureCards';
import { ReviewConfirmBar } from '../components/ReviewConfirmBar';

interface PicturePageProps {
  language: Language;
  voiceSpeed: VoiceSpeed;
  highContrast: boolean;
  onConfirmedMessage: (text: string) => void;
}

function renderDynamicIcon(iconName: string, className: string) {
  const IconComp = (LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[iconName];
  if (!IconComp) {
    return <LucideIcons.MessageCircle className={className} />;
  }
  return <IconComp className={className} />;
}

export const PicturePage: React.FC<PicturePageProps> = ({
  language,
  voiceSpeed,
  highContrast,
  onConfirmedMessage,
}) => {
  const t = TRANSLATIONS[language];
  const [selectedCategory, setSelectedCategory] = useState<'all' | PictureCategoryId>('all');
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [painLevel, setPainLevel] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [draftText, setDraftText] = useState('');

  const filteredCards =
    selectedCategory === 'all'
      ? PICTURE_CARDS
      : PICTURE_CARDS.filter((c) => c.category === selectedCategory);

  const handleCardClick = (label: string) => {
    const nextWords = [...selectedWords, label];
    setSelectedWords(nextWords);
    setDraftText(
      nextWords.join(' · ') +
        (painLevel
          ? ` (${language === 'kn' ? `ನೋವು ${painLevel}/5` : `Pain ${painLevel}/5`})`
          : '')
    );
  };

  const handleSelectPainLevel = (level: 1 | 2 | 3 | 4 | 5) => {
    const nextLevel = painLevel === level ? null : level;
    setPainLevel(nextLevel);
    const base = selectedWords.join(' · ');
    if (nextLevel) {
      const painTag = language === 'kn' ? `ನೋವಿನ ಮಟ್ಟ ${nextLevel}/5` : `Pain level ${nextLevel}/5`;
      setDraftText(base ? `${base} · ${painTag}` : painTag);
    } else {
      setDraftText(base);
    }
  };

  const handleUndoWord = () => {
    const next = selectedWords.slice(0, -1);
    setSelectedWords(next);
    setDraftText(
      next.join(' · ') +
        (painLevel
          ? (next.length ? ' · ' : '') +
            (language === 'kn' ? `ನೋವು ${painLevel}/5` : `Pain ${painLevel}/5`)
          : '')
    );
  };

  const handleClear = () => {
    setSelectedWords([]);
    setPainLevel(null);
    setDraftText('');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Review & Confirm Tray at top or accessible */}
      <ReviewConfirmBar
        words={selectedWords}
        draftText={draftText}
        onDraftTextChange={setDraftText}
        onUndoWord={handleUndoWord}
        onClearWords={handleClear}
        painLevel={painLevel}
        language={language}
        voiceSpeed={voiceSpeed}
        highContrast={highContrast}
        sourceMode="picture"
        onConfirmedSpeak={onConfirmedMessage}
      />

      {/* Pain Level 1–5 Selector */}
      <section
        aria-label={t.painLevelTitle}
        className={`rounded-2xl p-4 sm:p-5 border ${
          highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-base sm:text-lg font-bold">{t.painLevelTitle}</h2>
          <span className="text-sm font-semibold tabular-nums text-slate-600">
            {painLevel ? `${painLevel} / 5` : t.painLevelNone}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {PAIN_LEVELS.map((item) => {
            const isSelected = painLevel === item.level;
            return (
              <button
                key={item.level}
                type="button"
                onClick={() => handleSelectPainLevel(item.level)}
                className={`min-h-[52px] px-3 py-2.5 rounded-xl font-bold text-sm border transition-all cursor-pointer text-center ${
                  isSelected
                    ? highContrast
                      ? 'bg-black text-white border-2 border-black'
                      : 'bg-[#0F766E] text-white border-[#0F766E] shadow-sm'
                    : highContrast
                      ? 'bg-white text-black border-2 border-black hover:bg-slate-100'
                      : `${item.colorClass} hover:opacity-90`
                }`}
              >
                {language === 'kn' ? item.kn : item.en}
              </button>
            );
          })}
        </div>
      </section>

      {/* Category Filter Tabs */}
      <section aria-label="Categories" className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'all'
                ? highContrast
                  ? 'bg-black text-white border-2 border-black'
                  : 'bg-[#0F766E] text-white'
                : highContrast
                  ? 'bg-white text-black border-2 border-black hover:bg-slate-100'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.allCategories}
          </button>

          {PICTURE_CATEGORIES.filter((cat) => cat.id !== 'water' && cat.id !== 'yesNo').map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? highContrast
                      ? 'bg-black text-white border-2 border-black'
                      : 'bg-[#0F766E] text-white'
                    : highContrast
                      ? 'bg-white text-black border-2 border-black hover:bg-slate-100'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {renderDynamicIcon(cat.iconName, 'w-4 h-4 shrink-0')}
                <span>{language === 'kn' ? cat.kn : cat.en}</span>
              </button>
            );
          })}
        </div>

        {/* Categorised Icon Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {filteredCards.map((card) => {
            const text = language === 'kn' ? card.kn : card.en;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleCardClick(text)}
                className={`min-h-[112px] p-4 rounded-2xl flex flex-col items-center justify-center text-center gap-2.5 transition-all active:scale-[0.98] cursor-pointer ${
                  highContrast
                    ? 'bg-white border-2 border-black text-black hover:bg-slate-100'
                    : 'bg-white border border-slate-200 text-slate-900 hover:border-[#0F766E] hover:bg-teal-50/40'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                    highContrast ? 'bg-black text-white' : 'bg-teal-50 text-[#0F766E]'
                  }`}
                >
                  {renderDynamicIcon(card.iconName, 'w-6 h-6')}
                </div>
                <span className="font-bold text-sm sm:text-base leading-snug">{text}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
