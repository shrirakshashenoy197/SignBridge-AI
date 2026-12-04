import React, { useState } from 'react';
import { BookmarkPlus, Trash2, ArrowUpRight, MessageSquare } from 'lucide-react';
import { FavouritePhrase, Language, VoiceSpeed } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { QUICK_PHRASES } from '../data/pictureCards';
import { ReviewConfirmBar } from '../components/ReviewConfirmBar';

interface TypeSpeakPageProps {
  language: Language;
  voiceSpeed: VoiceSpeed;
  highContrast: boolean;
  favourites: FavouritePhrase[];
  onAddFavourite: (text: string, language: Language) => Promise<void>;
  onDeleteFavourite: (id: string) => Promise<void>;
  onConfirmedMessage: (text: string) => void;
}

export const TypeSpeakPage: React.FC<TypeSpeakPageProps> = ({
  language,
  voiceSpeed,
  highContrast,
  favourites,
  onAddFavourite,
  onDeleteFavourite,
  onConfirmedMessage,
}) => {
  const t = TRANSLATIONS[language];
  const [typedText, setTypedText] = useState('');
  const [savingFav, setSavingFav] = useState(false);

  const handleSaveFavourite = async () => {
    const clean = typedText.trim();
    if (!clean) return;
    setSavingFav(true);
    try {
      await onAddFavourite(clean, language);
    } finally {
      setSavingFav(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Type Box + Save Favourite */}
      <section
        className={`rounded-2xl p-4 sm:p-6 border space-y-4 ${
          highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="type-speak-input" className="text-lg font-bold">
            {t.typeBoxLabel}
          </label>

          <button
            type="button"
            onClick={handleSaveFavourite}
            disabled={!typedText.trim() || savingFav}
            className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-40 ${
              highContrast
                ? 'border-2 border-black bg-white text-black hover:bg-black hover:text-white'
                : 'bg-teal-50 text-[#0F766E] hover:bg-teal-100 border border-teal-200'
            }`}
          >
            <BookmarkPlus className="w-4 h-4 shrink-0" />
            <span>{t.saveFavouriteBtn}</span>
          </button>
        </div>

        <textarea
          id="type-speak-input"
          rows={3}
          value={typedText}
          onChange={(e) => setTypedText(e.target.value)}
          placeholder={t.typeBoxPlaceholder}
          className={`w-full rounded-xl p-4 text-base sm:text-lg font-medium focus:outline-none focus:ring-2 ${
            highContrast
              ? 'border-2 border-black bg-white text-black focus:ring-black'
              : 'border border-slate-300 bg-slate-50 text-slate-900 focus:ring-[#0F766E] focus:bg-white'
          }`}
        />
      </section>

      {/* Review & Confirm before speaking */}
      <ReviewConfirmBar
        words={[]}
        draftText={typedText}
        onDraftTextChange={setTypedText}
        onClearWords={() => setTypedText('')}
        language={language}
        voiceSpeed={voiceSpeed}
        highContrast={highContrast}
        sourceMode="type"
        onConfirmedSpeak={onConfirmedMessage}
        showWordChips={false}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Favourite Phrases */}
        <section
          aria-label={t.favouritePhrasesTitle}
          className={`rounded-2xl p-4 sm:p-6 border space-y-4 ${
            highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
          }`}
        >
          <h2 className="text-lg font-bold">{t.favouritePhrasesTitle}</h2>

          {favourites.length === 0 ? (
            <p className={`text-sm py-4 ${highContrast ? 'text-black' : 'text-slate-600'}`}>
              {t.noFavouritesYet}
            </p>
          ) : (
            <div className="space-y-2.5">
              {favourites.map((fav) => (
                <div
                  key={fav.id}
                  className={`flex items-center justify-between gap-2 p-3 rounded-xl border ${
                    highContrast ? 'border-2 border-black bg-white' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setTypedText(fav.text)}
                    className="flex-1 min-h-[44px] text-left font-semibold text-sm sm:text-base flex items-center gap-2 cursor-pointer hover:text-[#0F766E]"
                  >
                    <MessageSquare className="w-4 h-4 shrink-0 text-[#0F766E]" />
                    <span>{fav.text}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteFavourite(fav.id)}
                    aria-label={t.deleteFavourite}
                    className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                      highContrast
                        ? 'border border-black text-black hover:bg-black hover:text-white'
                        : 'text-slate-500 hover:text-rose-700 hover:bg-rose-50'
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick Hospital Phrases */}
        <section
          aria-label={t.quickPhrasesTitle}
          className={`rounded-2xl p-4 sm:p-6 border space-y-4 ${
            highContrast ? 'bg-white border-2 border-black' : 'bg-white border-slate-200'
          }`}
        >
          <h2 className="text-lg font-bold">{t.quickPhrasesTitle}</h2>
          <div className="space-y-2.5">
            {QUICK_PHRASES.map((phrase) => {
              const label = language === 'kn' ? phrase.kn : phrase.en;
              return (
                <button
                  key={phrase.id}
                  type="button"
                  onClick={() => setTypedText(label)}
                  className={`w-full min-h-[48px] p-3.5 rounded-xl text-left font-semibold text-sm sm:text-base flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    highContrast
                      ? 'border-2 border-black bg-white text-black hover:bg-slate-100'
                      : 'border border-slate-200 bg-slate-50 hover:border-[#0F766E] hover:bg-teal-50/40'
                  }`}
                >
                  <span>{label}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0 text-[#0F766E]" />
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
