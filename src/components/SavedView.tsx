import { Bookmark, CheckCircle2, FileText } from 'lucide-react';
import type { LessonItem, QuizProgressRecord } from '../types/teachgram';

interface SavedViewProps {
  lessons: LessonItem[];
  bookmarkedIds: Set<string>;
  quizProgressMap: Record<string, QuizProgressRecord>;
  studyNotesMap: Record<string, string>;
  isSignedIn: boolean;
  onRequestSignIn: () => void;
  onSelectLesson: (lesson: LessonItem) => void;
  onToggleBookmark: (lesson: LessonItem) => void;
}

export function SavedView({
  lessons,
  bookmarkedIds,
  quizProgressMap,
  studyNotesMap,
  isSignedIn,
  onRequestSignIn,
  onSelectLesson,
  onToggleBookmark,
}: SavedViewProps) {
  const savedLessons = lessons.filter((l) => bookmarkedIds.has(l.id));
  const notedLessons = lessons.filter(
    (l) => Boolean(studyNotesMap[l.id]) && !bookmarkedIds.has(l.id)
  );
  const completedChecks = Object.values(quizProgressMap).filter(
    (r) => r.isCorrect
  ).length;

  return (
    <section className="max-w-[935px] mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
        <div>
          <h1 className="font-display text-xl font-semibold text-neutral-900">
            Saved
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Only you can see what you&apos;ve saved · Bookmarked lessons & study notes
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0 text-xs tabular-nums">
          <div>
            <span className="font-semibold text-neutral-900">
              {savedLessons.length}
            </span>{' '}
            <span className="text-neutral-500">saved</span>
          </div>
          <div>
            <span className="font-semibold text-emerald-700">
              {completedChecks} / {lessons.length}
            </span>{' '}
            <span className="text-neutral-500">checks passed</span>
          </div>
        </div>
      </header>

      {!isSignedIn && (
        <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-neutral-700">
            Sign in with Google to sync your saved lessons, study notes, and Quick Check progress across devices.
          </p>
          <button
            type="button"
            onClick={onRequestSignIn}
            className="px-4 py-1.5 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      )}

      {savedLessons.length === 0 ? (
        <div className="py-16 text-center space-y-2.5">
          <div className="w-14 h-14 rounded-full border-2 border-neutral-900 flex items-center justify-center mx-auto">
            <Bookmark className="w-6 h-6 text-neutral-900" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-semibold text-neutral-900">
            Save
          </h2>
          <p className="text-sm text-neutral-500 max-w-sm mx-auto">
            Save micro-lessons and diagrams you want to review later. Only you can see your Saved Deck.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedLessons.map((lesson) => {
            const passed = quizProgressMap[lesson.id]?.isCorrect;
            const note = studyNotesMap[lesson.id];

            return (
              <article
                key={lesson.id}
                className="bg-white border border-neutral-200 rounded-lg overflow-hidden flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => onSelectLesson(lesson)}
                  className="aspect-[4/3] w-full bg-neutral-900 overflow-hidden text-left cursor-pointer relative group"
                >
                  {lesson.imageUrl ? (
                    <img
                      src={lesson.imageUrl}
                      alt={lesson.imageAlt || lesson.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                    />
                  ) : (
                    <div className="w-full h-full p-4 flex flex-col justify-between bg-slate-900 text-slate-50">
                      <span className="font-mono text-[11px] text-sky-300">
                        {lesson.discipline}
                      </span>
                      <span className="font-display text-sm font-semibold line-clamp-3">
                        {lesson.title}
                      </span>
                      <span className="text-xs text-slate-400">
                        @{lesson.authorHandle}
                      </span>
                    </div>
                  )}
                </button>

                <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                      <span className="truncate">
                        @{lesson.authorHandle} · {lesson.discipline}
                      </span>
                      {passed && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Passed
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-neutral-900 line-clamp-2">
                      {lesson.title}
                    </h3>
                    {note && (
                      <div className="p-2 bg-neutral-50 border border-neutral-200 rounded text-xs text-neutral-700">
                        <div className="flex items-center gap-1 font-medium text-neutral-800 mb-0.5">
                          <FileText className="w-3 h-3" />
                          <span>Study Note</span>
                        </div>
                        <p className="line-clamp-2">{note}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-neutral-100 text-xs">
                    <button
                      type="button"
                      onClick={() => onSelectLesson(lesson)}
                      className="font-semibold text-blue-500 hover:text-blue-700 cursor-pointer"
                    >
                      Open Lesson
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(lesson)}
                      className="text-neutral-500 hover:text-red-600 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {notedLessons.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-neutral-200">
          <h2 className="font-display text-base font-semibold text-neutral-900">
            Lessons With Your Notes
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {notedLessons.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onSelectLesson(lesson)}
                className="bg-white border border-neutral-200 rounded-lg p-4 text-left hover:bg-neutral-50 space-y-1 cursor-pointer"
              >
                <div className="text-xs text-neutral-500">
                  @{lesson.authorHandle} · {lesson.discipline}
                </div>
                <div className="text-sm font-semibold text-neutral-900">
                  {lesson.title}
                </div>
                <p className="text-xs text-neutral-600 line-clamp-2">
                  {studyNotesMap[lesson.id]}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
