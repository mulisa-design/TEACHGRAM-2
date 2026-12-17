import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useState } from 'react';
import type { ConceptDropStory, Discipline } from '../types/teachgram';

interface StoryModalProps {
  story: ConceptDropStory;
  onClose: () => void;
  onFilterDiscipline: (discipline: Discipline) => void;
}

const THEME_CLASSES = {
  slate: 'bg-slate-950 text-slate-100',
  cobalt: 'bg-blue-950 text-slate-50',
  emerald: 'bg-emerald-950 text-emerald-50',
  amber: 'bg-stone-900 text-amber-50',
  stone: 'bg-stone-900 text-stone-100',
};

export function StoryModal({
  story,
  onClose,
  onFilterDiscipline,
}: StoryModalProps) {
  const [cardIndex, setCardIndex] = useState(0);
  const current = story.cards[cardIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Concept drop by ${story.educatorName}`}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        className={`relative max-w-md w-full rounded-xl border border-slate-800 overflow-hidden shadow-xl ${THEME_CLASSES[story.theme]}`}
      >
        {/* Progress bar segments */}
        <div className="flex gap-1.5 px-5 pt-4">
          {story.cards.map((_, idx) => (
            <div
              key={idx}
              className={`h-1 flex-1 rounded-full transition-colors ${
                idx <= cardIndex ? 'bg-white' : 'bg-white/25'
              }`}
            />
          ))}
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center font-display text-xs font-semibold shrink-0">
              {story.avatarInitials}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">
                {story.educatorName}
              </div>
              <div className="text-xs text-slate-300 truncate">
                @{story.educatorHandle} · {story.discipline}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close concept drop"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Card Content */}
        <div className="px-6 py-8 min-h-[260px] flex flex-col justify-center space-y-4">
          <p className="text-xs font-medium text-sky-300">{current.kicker}</p>
          <h3 className="font-display text-2xl font-semibold leading-snug text-balance">
            {current.headline}
          </h3>
          <p className="text-sm text-slate-200 leading-relaxed">
            {current.detail}
          </p>
          {current.formula && (
            <div className="mt-2 px-4 py-3 rounded-lg bg-black/35 border border-white/10 font-mono text-xs sm:text-sm text-sky-200 overflow-x-auto">
              {current.formula}
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 py-4 border-t border-white/10 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onFilterDiscipline(story.discipline);
              onClose();
            }}
            className="text-xs font-medium text-sky-300 hover:text-sky-200 underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            Browse {story.discipline} lessons
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCardIndex((i) => Math.max(0, i - 1))}
              disabled={cardIndex === 0}
              aria-label="Previous slide"
              className="p-2 rounded-lg border border-white/15 hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (cardIndex + 1 < story.cards.length) {
                  setCardIndex((i) => i + 1);
                } else {
                  onClose();
                }
              }}
              aria-label={
                cardIndex + 1 < story.cards.length
                  ? 'Next slide'
                  : 'Finish concept drop'
              }
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-white text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              <span>
                {cardIndex + 1 < story.cards.length ? 'Next' : 'Done'}
              </span>
              {cardIndex + 1 < story.cards.length && (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
