import { Heart, Layers, MessageCircle, Play, Search } from 'lucide-react';
import { getFilterClassName, getVideoEmbedUrl } from '../services/teachgramMedia';
import { DISCIPLINES, type Discipline, type LessonItem } from '../types/teachgram';

interface ExploreViewProps {
  lessons: LessonItem[];
  selectedDiscipline: Discipline | 'All';
  searchQuery: string;
  onSelectDiscipline: (d: Discipline | 'All') => void;
  onSearchChange: (q: string) => void;
  onSelectLesson: (lesson: LessonItem) => void;
}

export function ExploreView({
  lessons,
  selectedDiscipline,
  searchQuery,
  onSelectDiscipline,
  onSearchChange,
  onSelectLesson,
}: ExploreViewProps) {
  return (
    <section className="max-w-[935px] mx-auto space-y-5">
      {/* Instagram-style Search & Filter Strip */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search"
            className="w-full pl-10 pr-4 py-2 text-sm bg-neutral-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-neutral-300"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onSelectDiscipline('All')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              selectedDiscipline === 'All'
                ? 'bg-neutral-900 text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            All
          </button>
          {DISCIPLINES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onSelectDiscipline(d)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                selectedDiscipline === d
                  ? 'bg-neutral-900 text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Classic Instagram 3-Column Square Mosaic Grid */}
      {lessons.length === 0 ? (
        <div className="py-16 text-center space-y-2 border-t border-neutral-200">
          <p className="font-display text-lg font-semibold text-neutral-900">
            No matching lessons
          </p>
          <p className="text-sm text-neutral-500">
            Try another keyword or clear your discipline filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1 sm:gap-1.5">
          {lessons.map((lesson) => {
            const firstItem = lesson.mediaItems?.[0];
            const tileMediaType = firstItem?.type || lesson.mediaType;
            const tileMediaUrl = firstItem?.url || lesson.mediaUrl;
            const tileFilterClass = getFilterClassName(
              firstItem?.filter || lesson.mediaFilter
            );
            const isCarousel = (lesson.mediaItems?.length || 0) > 1;

            return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => onSelectLesson(lesson)}
              className="group relative aspect-square bg-neutral-900 overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              {tileMediaType === 'video' && tileMediaUrl ? (
                <>
                  {getVideoEmbedUrl(tileMediaUrl) ? (
                    <div className="w-full h-full p-3 sm:p-5 flex flex-col justify-between bg-neutral-900 text-slate-50">
                      <span className="font-mono text-[10px] sm:text-xs text-sky-300 truncate">
                        {lesson.discipline} · Video
                      </span>
                      <span className="font-display text-xs sm:text-base font-semibold leading-snug line-clamp-3">
                        {lesson.title}
                      </span>
                      <span className="text-[10px] sm:text-xs text-slate-400 truncate">
                        @{lesson.authorHandle}
                      </span>
                    </div>
                  ) : (
                    <video
                      src={tileMediaUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className={`w-full h-full object-cover ${tileFilterClass}`}
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center"
                  >
                    <Play className="w-3 h-3 fill-white ml-0.5" />
                  </span>
                </>
              ) : lesson.imageUrl || (tileMediaType === 'image' && tileMediaUrl) ? (
                <>
                  <img
                    src={lesson.imageUrl || tileMediaUrl}
                    alt={firstItem?.alt || lesson.imageAlt || lesson.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${tileFilterClass}`}
                  />
                  {isCarousel && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center"
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </span>
                  )}
                </>
              ) : (
                <div className="w-full h-full p-3 sm:p-5 flex flex-col justify-between bg-slate-900 text-slate-50">
                  <span className="font-mono text-[10px] sm:text-xs text-sky-300 truncate">
                    {lesson.discipline}
                  </span>
                  <span className="font-display text-xs sm:text-base font-semibold leading-snug line-clamp-3">
                    {lesson.title}
                  </span>
                  <span className="text-[10px] sm:text-xs text-slate-400 truncate">
                    @{lesson.authorHandle}
                  </span>
                </div>
              )}

              {/* Hover Overlay */}
              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 text-white text-xs sm:text-sm font-semibold tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Heart className="w-4 h-4 fill-white" />
                  {lesson.likesCount}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 fill-white" />
                  {lesson.commentsCount}
                </span>
              </div>
            </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
