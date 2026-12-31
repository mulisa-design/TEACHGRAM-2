import {
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { getVideoEmbedUrl } from '../services/teachgramMedia';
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
  const [muted, setMuted] = useState(true);
  const current = story.cards[cardIndex];
  const hasMedia = Boolean(story.mediaUrl && cardIndex === 0);
  const videoEmbedUrl =
    story.mediaType === 'video' && story.mediaUrl
      ? getVideoEmbedUrl(story.mediaUrl)
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Story by ${story.educatorName}`}
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        className={`relative max-w-md w-full rounded-2xl border border-white/10 overflow-hidden shadow-2xl ${THEME_CLASSES[story.theme]}`}
      >
        {/* Full-bleed Photo or Video Backdrop when Story includes media */}
        {hasMedia && (
          <div className="absolute inset-0 z-0 bg-black">
            {story.mediaType === 'video' ? (
              videoEmbedUrl ? (
                <iframe
                  src={videoEmbedUrl}
                  title={story.mediaAlt || story.educatorName}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={story.mediaUrl}
                  autoPlay
                  loop
                  muted={muted}
                  playsInline
                  className="w-full h-full object-cover"
                />
              )
            ) : (
              <img
                src={story.mediaUrl}
                alt={story.mediaAlt || current.headline}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/15 to-black/85" />
          </div>
        )}

        {/* Foreground Chrome & Story Copy */}
        <div className="relative z-10 flex flex-col min-h-[460px] justify-between">
          <div>
            {/* Progress bar segments */}
            <div className="flex gap-1.5 px-5 pt-4">
              {story.cards.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    idx <= cardIndex ? 'bg-white' : 'bg-white/30'
                  }`}
                />
              ))}
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center font-display text-xs font-semibold shrink-0">
                  {story.avatarInitials}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate drop-shadow-xs">
                    {story.educatorName}
                  </div>
                  <div className="text-xs text-white/80 truncate drop-shadow-xs">
                    @{story.educatorHandle} · {story.discipline}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {hasMedia &&
                  story.mediaType === 'video' &&
                  !videoEmbedUrl && (
                    <button
                      type="button"
                      onClick={() => setMuted((m) => !m)}
                      aria-label={muted ? 'Unmute video' : 'Mute video'}
                      className="p-2 rounded-lg text-white/90 hover:text-white hover:bg-white/15 cursor-pointer"
                    >
                      {muted ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>
                  )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close story"
                  className="p-2 rounded-lg text-white/85 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Card Content */}
          <div
            className={`px-6 py-6 flex flex-col justify-end space-y-3 ${
              hasMedia ? 'mt-auto' : 'my-auto'
            }`}
          >
            <p className="text-xs font-medium text-sky-300 drop-shadow-xs">
              {current.kicker}
            </p>
            <h3 className="font-display text-2xl font-semibold leading-snug text-balance drop-shadow-sm">
              {current.headline}
            </h3>
            <p className="text-sm text-white/90 leading-relaxed drop-shadow-xs">
              {current.detail}
            </p>
            {current.formula && (
              <div className="mt-1 px-4 py-2.5 rounded-lg bg-black/45 backdrop-blur-xs border border-white/15 font-mono text-xs sm:text-sm text-sky-200 overflow-x-auto">
                {current.formula}
              </div>
            )}
          </div>

          {/* Footer Controls */}
          <div className="px-5 py-4 border-t border-white/15 flex items-center justify-between gap-3">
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
                className="p-2 rounded-lg border border-white/20 hover:bg-white/15 disabled:opacity-35 cursor-pointer"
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
                    : 'Finish story'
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
    </div>
  );
}
