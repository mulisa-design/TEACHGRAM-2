import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Heart,
  HelpCircle,
  MessageCircle,
  MoreHorizontal,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type {
  LessonCommentItem,
  LessonItem,
  LessonMediaItem,
  QuizProgressRecord,
  VisualTheme,
} from '../types/teachgram';
import { BLUEPRINT_LIMITS } from '../types/teachgram';
import {
  getAspectClassName,
  getFilterClassName,
  getVideoEmbedUrl,
} from '../services/teachgramMedia';
import { BinarySearchDiagram } from './BinarySearchDiagram';
import { VerifiedBadge } from './VerifiedBadge';

interface LessonCardProps {
  lesson: LessonItem;
  currentUserId: string | null;
  isLiked: boolean;
  isBookmarked: boolean;
  isFollowingAuthor: boolean;
  isAuthorVerified?: boolean;
  quizProgress?: QuizProgressRecord;
  studyNote: string;
  comments: LessonCommentItem[];
  commentsLoaded: boolean;
  onToggleLike: (lesson: LessonItem) => void;
  onToggleBookmark: (lesson: LessonItem) => void;
  onToggleFollow: (authorId: string, authorName: string) => void;
  onAnswerQuiz: (lesson: LessonItem, optionIndex: number) => void;
  onOpenComments: (lesson: LessonItem) => void;
  onSubmitComment: (lesson: LessonItem, body: string) => Promise<void>;
  onSaveStudyNote: (lessonId: string, note: string) => Promise<void>;
  onDeleteLesson?: (lesson: LessonItem) => void;
  onReportLesson?: (lesson: LessonItem) => void;
  onShareLesson?: (lesson: LessonItem) => void;
  onOpenAuthorProfile?: (authorId: string) => void;
}

const SLIDE_THEME_SURFACE: Record<VisualTheme, string> = {
  slate: 'bg-slate-900 text-slate-50',
  cobalt: 'bg-blue-950 text-slate-50',
  emerald: 'bg-emerald-950 text-emerald-50',
  amber: 'bg-stone-900 text-amber-50',
  stone: 'bg-stone-900 text-stone-100',
};

function formatRelativeTime(createdAtMs: number): string {
  const diffHours = Math.max(1, Math.floor((Date.now() - createdAtMs) / (1000 * 60 * 60)));
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d`;
}

export function LessonCard({
  lesson,
  currentUserId,
  isLiked,
  isBookmarked,
  isFollowingAuthor,
  isAuthorVerified,
  quizProgress,
  studyNote,
  comments,
  commentsLoaded,
  onToggleLike,
  onToggleBookmark,
  onToggleFollow,
  onAnswerQuiz,
  onOpenComments,
  onSubmitComment,
  onSaveStudyNote,
  onDeleteLesson,
  onReportLesson,
  onShareLesson,
  onOpenAuthorProfile,
}: LessonCardProps) {
  const carouselMedia: LessonMediaItem[] =
    lesson.mediaItems && lesson.mediaItems.length > 0
      ? lesson.mediaItems
      : lesson.mediaUrl && lesson.mediaType
      ? [
          {
            url: lesson.mediaUrl,
            type: lesson.mediaType,
            alt: lesson.imageAlt,
            filter: lesson.mediaFilter,
          },
        ]
      : lesson.imageUrl
      ? [
          {
            url: lesson.imageUrl,
            type: 'image',
            alt: lesson.imageAlt,
            filter: lesson.mediaFilter,
          },
        ]
      : [];

  const isPureMediaPost =
    !lesson.interactiveVisual &&
    carouselMedia.length > 0 &&
    (lesson.subtopic === 'Photo Post' ||
      lesson.subtopic === 'Video Post' ||
      lesson.subtopic === 'Gallery');

  const mediaSlideCount = lesson.interactiveVisual
    ? 1
    : carouselMedia.length;
  const totalSlides = isPureMediaPost
    ? mediaSlideCount
    : mediaSlideCount + lesson.slides.length + 1;
  const quizSlideIndex = totalSlides - 1;

  const [slideIndex, setSlideIndex] = useState(0);
  const [imageErrorMap, setImageErrorMap] = useState<Record<number, boolean>>(
    {}
  );
  const [videoMuted, setVideoMuted] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [noteDraft, setNoteDraft] = useState(studyNote);
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSavedFlag, setNoteSavedFlag] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [doubleTapHeart, setDoubleTapHeart] = useState(false);

  const isOwnLesson = Boolean(currentUserId && lesson.authorId === currentUserId);
  const activeMediaItem =
    !lesson.interactiveVisual && slideIndex < carouselMedia.length
      ? carouselMedia[slideIndex]
      : null;
  const activeMediaIsVideo = activeMediaItem?.type === 'video';
  const activeVideoEmbedUrl =
    activeMediaIsVideo && activeMediaItem
      ? getVideoEmbedUrl(activeMediaItem.url)
      : null;
  const activeFilterClass = getFilterClassName(
    activeMediaItem?.filter || lesson.mediaFilter
  );
  const stageAspectClass = lesson.mediaAspect
    ? getAspectClassName(lesson.mediaAspect)
    : 'aspect-[4/3]';

  const handleToggleDrawer = () => {
    const next = !drawerOpen;
    setDrawerOpen(next);
    if (next && !commentsLoaded && lesson.source === 'community') {
      onOpenComments(lesson);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || commentSubmitting) return;
    setCommentSubmitting(true);
    try {
      await onSubmitComment(lesson, commentText.trim());
      setCommentText('');
      if (!drawerOpen) setDrawerOpen(true);
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleSaveNote = async () => {
    if (noteSaving) return;
    setNoteSaving(true);
    try {
      await onSaveStudyNote(lesson.id, noteDraft);
      setNoteSavedFlag(true);
      window.setTimeout(() => setNoteSavedFlag(false), 1800);
    } finally {
      setNoteSaving(false);
    }
  };

  const handleShare = () => {
    if (onShareLesson) {
      onShareLesson(lesson);
      return;
    }
    const shareText = isPureMediaPost
      ? `${lesson.caption} — by ${lesson.authorName} on TeachGram`
      : `${lesson.title} — by ${lesson.authorName} on TeachGram`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleDoubleTapMedia = () => {
    if (!isLiked) {
      onToggleLike(lesson);
    }
    setDoubleTapHeart(true);
    window.setTimeout(() => setDoubleTapHeart(false), 700);
  };

  const breakdownSlideIdx = slideIndex - mediaSlideCount;
  const activeBreakdownSlide =
    breakdownSlideIdx >= 0 && breakdownSlideIdx < lesson.slides.length
      ? lesson.slides[breakdownSlideIdx]
      : null;

  return (
    <article className="bg-white border-b border-neutral-200 pb-5">
      {/* Instagram Post Header */}
      <div className="py-3 flex items-center justify-between gap-3 relative">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onOpenAuthorProfile?.(lesson.authorId)}
            aria-label={`View profile of ${lesson.authorName}`}
            className="w-9 h-9 rounded-full p-[1.5px] bg-gradient-to-tr from-amber-400 via-rose-500 to-fuchsia-600 shrink-0 cursor-pointer"
          >
            <div className="w-full h-full rounded-full bg-white p-[1.5px] flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-neutral-900 text-white font-display text-[11px] font-semibold flex items-center justify-center">
                {lesson.authorInitials}
              </div>
            </div>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm">
              <button
                type="button"
                onClick={() => onOpenAuthorProfile?.(lesson.authorId)}
                className="font-semibold text-neutral-900 hover:text-neutral-600 truncate cursor-pointer"
              >
                {lesson.authorHandle}
              </button>
              {isAuthorVerified && <VerifiedBadge />}
              <span className="text-neutral-400" aria-hidden="true">·</span>
              <span className="text-xs text-neutral-500 tabular-nums shrink-0">
                {formatRelativeTime(lesson.createdAtMs)}
              </span>
              {!isOwnLesson && (
                <>
                  <span className="text-neutral-400" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onToggleFollow(lesson.authorId, lesson.authorName)}
                    className={`text-xs font-semibold cursor-pointer ${
                      isFollowingAuthor
                        ? 'text-neutral-500 hover:text-neutral-800'
                        : 'text-blue-600 hover:text-blue-800'
                    }`}
                  >
                    {isFollowingAuthor ? 'Following' : 'Follow'}
                  </button>
                </>
              )}
            </div>
            <p className="text-xs text-neutral-500 truncate">
              {isPureMediaPost
                ? lesson.authorName
                : `${lesson.authorName} · ${lesson.discipline}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="More lesson options"
          className="p-2 text-neutral-700 hover:text-neutral-950 rounded-full hover:bg-neutral-100 cursor-pointer"
        >
          <MoreHorizontal className="w-5 h-5" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-12 z-20 w-48 bg-white border border-neutral-200 rounded-xl shadow-lg py-1 text-xs">
            {!isPureMediaPost && (
              <button
                type="button"
                onClick={() => {
                  setSlideIndex(quizSlideIndex);
                  setMenuOpen(false);
                }}
                className="w-full px-4 py-2.5 text-left text-neutral-800 hover:bg-neutral-50 cursor-pointer"
              >
                Jump to Quick Check
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setNoteDraft(studyNote);
                setNoteOpen((n) => !n);
                setMenuOpen(false);
              }}
              className="w-full px-4 py-2.5 text-left text-neutral-800 hover:bg-neutral-50 cursor-pointer"
            >
              {noteOpen ? 'Hide Study Note' : 'Personal Study Note'}
            </button>
            {onReportLesson && !isOwnLesson && (
              <button
                type="button"
                onClick={() => {
                  onReportLesson(lesson);
                  setMenuOpen(false);
                }}
                className="w-full px-4 py-2.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Report Content</span>
              </button>
            )}
            {isOwnLesson && onDeleteLesson && (
              <button
                type="button"
                onClick={() => {
                  onDeleteLesson(lesson);
                  setMenuOpen(false);
                }}
                className="w-full px-4 py-2.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isPureMediaPost ? 'Delete Post' : 'Delete Lesson'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Media Stage (Edge-to-Edge Instagram Frame) */}
      <div
        onDoubleClick={() => {
          if (activeMediaIsVideo) return;
          handleDoubleTapMedia();
        }}
        className={`relative bg-neutral-950 ${stageAspectClass} w-full rounded-[4px] border border-neutral-200 overflow-hidden select-none`}
      >
        {doubleTapHeart && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <Heart className="w-20 h-20 fill-white text-white drop-shadow-lg animate-ping opacity-85" />
          </div>
        )}
        {lesson.interactiveVisual === 'binary-search' && slideIndex === 0 ? (
          <BinarySearchDiagram />
        ) : activeMediaItem ? (
          activeMediaIsVideo ? (
            <div className="relative w-full h-full bg-black">
              {activeVideoEmbedUrl ? (
                <iframe
                  src={activeVideoEmbedUrl}
                  title={activeMediaItem.alt || lesson.title}
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className={`w-full h-full ${activeFilterClass}`}
                />
              ) : (
                <>
                  <video
                    key={activeMediaItem.url}
                    src={activeMediaItem.url}
                    controls
                    playsInline
                    muted={videoMuted}
                    loop
                    preload="metadata"
                    className={`w-full h-full object-cover bg-black ${activeFilterClass}`}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setVideoMuted((m) => !m);
                    }}
                    aria-label={videoMuted ? 'Unmute video' : 'Mute video'}
                    className="absolute bottom-3 right-3 z-10 w-8 h-8 rounded-full bg-black/65 text-white hover:bg-black/85 flex items-center justify-center cursor-pointer"
                  >
                    {videoMuted ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                </>
              )}
            </div>
          ) : !imageErrorMap[slideIndex] ? (
            <div className="relative w-full h-full">
              <img
                src={activeMediaItem.url}
                alt={activeMediaItem.alt || lesson.imageAlt || lesson.title}
                referrerPolicy="no-referrer"
                onError={() =>
                  setImageErrorMap((prev) => ({ ...prev, [slideIndex]: true }))
                }
                className={`w-full h-full object-cover ${activeFilterClass}`}
              />
              {slideIndex === 0 && !isPureMediaPost && (
                <>
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
                  <div className="absolute bottom-3 left-3.5 right-14 text-white text-xs font-medium">
                    {lesson.title}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div
              className={`w-full h-full p-8 flex flex-col justify-center ${SLIDE_THEME_SURFACE[lesson.visualTheme]}`}
            >
              <p className="text-xs font-mono text-sky-300 mb-2">
                {lesson.discipline} · {lesson.subtopic}
              </p>
              <h3 className="font-display text-2xl font-semibold leading-snug text-balance">
                {lesson.title}
              </h3>
            </div>
          )
        ) : slideIndex === quizSlideIndex ? (
          <div className="w-full h-full bg-neutral-50 text-neutral-900 p-5 sm:p-7 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-blue-600 inline-flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Quick Check</span>
                </span>
                <span className="text-neutral-500 tabular-nums">Recall Check</span>
              </div>
              <h4 className="font-display text-base sm:text-lg font-semibold text-neutral-900 leading-snug">
                {lesson.quizQuestion}
              </h4>

              <div className="space-y-2 pt-1">
                {lesson.quizOptions.map((opt, idx) => {
                  const answered = Boolean(quizProgress);
                  const isSelected = quizProgress?.selectedOptionIndex === idx;
                  const isCorrectOption = idx === lesson.quizCorrectIndex;

                  let btnClass =
                    'border-neutral-200 bg-white text-neutral-800 hover:border-blue-500';
                  if (answered) {
                    if (isCorrectOption) {
                      btnClass =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                    } else if (isSelected && !isCorrectOption) {
                      btnClass = 'border-rose-400 bg-rose-50 text-rose-900';
                    } else {
                      btnClass = 'border-neutral-200 bg-white/60 text-neutral-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onAnswerQuiz(lesson, idx)}
                      className={`w-full text-left px-3.5 py-2.5 text-xs sm:text-sm rounded-lg border transition-colors flex items-center justify-between gap-2 cursor-pointer ${btnClass}`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrectOption && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      {answered && isSelected && !isCorrectOption && (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {quizProgress && (
              <div className="mt-3 pt-3 border-t border-neutral-200 text-xs text-neutral-700 leading-relaxed">
                <span className="font-semibold text-neutral-900">
                  {quizProgress.isCorrect ? 'Correct — ' : 'Explanation — '}
                </span>
                {lesson.quizExplanation}
              </div>
            )}
          </div>
        ) : activeBreakdownSlide ? (
          <div
            className={`w-full h-full p-6 sm:p-9 flex flex-col justify-between ${SLIDE_THEME_SURFACE[lesson.visualTheme]}`}
          >
            <div className="flex items-center justify-between text-xs text-neutral-300">
              <span>
                {lesson.discipline} · {lesson.subtopic}
              </span>
              <span className="font-mono tabular-nums">
                {slideIndex + 1} / {totalSlides}
              </span>
            </div>

            <div className="space-y-4 my-auto">
              <h4 className="font-display text-xl sm:text-2xl font-semibold leading-snug text-balance">
                {activeBreakdownSlide.heading}
              </h4>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                {activeBreakdownSlide.body}
              </p>
              {activeBreakdownSlide.formula && (
                <div className="px-4 py-3 rounded-lg bg-black/35 border border-white/15 font-mono text-xs sm:text-sm text-sky-200 overflow-x-auto">
                  {activeBreakdownSlide.formula}
                </div>
              )}
            </div>

            <div className="text-xs text-neutral-400">
              @{lesson.authorHandle}
            </div>
          </div>
        ) : null}

        {/* Carousel Prev/Next Chevrons */}
        {slideIndex > 0 && (
          <button
            type="button"
            onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
            aria-label="Previous slide"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 text-neutral-900 hover:bg-white flex items-center justify-center shadow-sm cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
        {slideIndex < totalSlides - 1 && (
          <button
            type="button"
            onClick={() => setSlideIndex((i) => Math.min(totalSlides - 1, i + 1))}
            aria-label="Next slide"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 text-neutral-900 hover:bg-white flex items-center justify-center shadow-sm cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        {totalSlides > 1 && (
          <div className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-black/65 text-white font-mono tabular-nums text-[11px]">
            {slideIndex + 1}/{totalSlides}
          </div>
        )}
      </div>

      {/* Instagram Action Bar */}
      <div className="pt-2.5 pb-1.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onToggleLike(lesson)}
            aria-label={isLiked ? 'Unlike' : 'Like'}
            className="hover:opacity-70 transition-opacity cursor-pointer"
          >
            <Heart
              className={`w-6 h-6 ${
                isLiked ? 'fill-[#FF3040] text-[#FF3040]' : 'text-neutral-900 stroke-[1.75]'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={handleToggleDrawer}
            aria-label="Comments"
            className="hover:opacity-70 transition-opacity cursor-pointer"
          >
            <MessageCircle className="w-6 h-6 text-neutral-900 stroke-[1.75]" />
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share lesson"
            className="inline-flex items-center gap-1 hover:opacity-70 transition-opacity cursor-pointer"
          >
            <Send className="w-6 h-6 text-neutral-900 stroke-[1.75]" />
            {copiedLink && (
              <span className="text-xs font-medium text-blue-600">Copied</span>
            )}
          </button>

          {!isPureMediaPost && (
            <button
              type="button"
              onClick={() => setSlideIndex(quizSlideIndex)}
              aria-label="Quick Check"
              className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
                quizProgress?.isCorrect
                  ? 'text-emerald-600'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <HelpCircle className="w-5 h-5" />
              <span className="hidden sm:inline">
                {quizProgress?.isCorrect ? 'Passed' : 'Quiz'}
              </span>
            </button>
          )}
        </div>

        {/* Classic Instagram Carousel Dots */}
        {totalSlides > 1 && (
          <div className="flex items-center gap-1">
            {Array.from({ length: totalSlides }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSlideIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`w-1.5 h-1.5 rounded-full transition-colors cursor-pointer ${
                  idx === slideIndex ? 'bg-blue-500' : 'bg-neutral-300'
                }`}
              />
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => onToggleBookmark(lesson)}
          aria-label={isBookmarked ? 'Remove bookmark' : 'Save lesson'}
          className="hover:opacity-70 transition-opacity cursor-pointer"
        >
          <Bookmark
            className={`w-6 h-6 ${
              isBookmarked
                ? 'fill-neutral-900 text-neutral-900'
                : 'text-neutral-900 stroke-[1.75]'
            }`}
          />
        </button>
      </div>

      {/* Likes Count */}
      <div className="text-sm font-semibold text-neutral-900 tabular-nums">
        {lesson.likesCount.toLocaleString()} likes
      </div>

      {/* Handle + Caption + Clean Unboxed Metadata */}
      <div className="mt-1 space-y-1 text-sm leading-snug">
        {isPureMediaPost ? (
          <p className="text-neutral-900 whitespace-pre-wrap">
            <span className="font-semibold mr-1.5">{lesson.authorHandle}</span>
            <span>{lesson.caption}</span>
          </p>
        ) : (
          <>
            <p className="text-neutral-900">
              <span className="font-semibold mr-1.5">{lesson.authorHandle}</span>
              <span className="font-medium">{lesson.title}</span> — {lesson.caption}
            </p>
            <p className="text-xs text-neutral-500">
              {lesson.discipline} · {lesson.subtopic} · {lesson.durationMinutes} min lesson
            </p>
          </>
        )}
      </div>

      {/* Comments Trigger & Drawer */}
      <div className="mt-1.5 space-y-2">
        {comments.length > 0 && (
          <button
            type="button"
            onClick={handleToggleDrawer}
            className="text-sm text-neutral-500 hover:text-neutral-700 cursor-pointer"
          >
            {drawerOpen
              ? 'Hide comments'
              : `View all ${comments.length} comment${comments.length === 1 ? '' : 's'}`}
          </button>
        )}

        {drawerOpen && (
          <ul className="space-y-1.5 text-sm">
            {comments.map((comment) => (
              <li key={comment.id} className="text-neutral-800">
                <span className="font-semibold mr-1.5">
                  {comment.authorHandle}
                </span>
                <span>{comment.body}</span>
                <span className="text-xs text-neutral-400 ml-2">
                  {comment.createdAtLabel}
                </span>
              </li>
            ))}
          </ul>
        )}

        {/* Inline Instagram Comment Bar */}
        {lesson.source === 'community' && (
          <form onSubmit={handlePostComment} className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              maxLength={BLUEPRINT_LIMITS.commentMax}
              placeholder={
                currentUserId ? 'Add a comment...' : 'Sign in to comment...'
              }
              disabled={!currentUserId || commentSubmitting}
              className="flex-1 text-sm bg-transparent py-1 text-neutral-900 placeholder:text-neutral-400 focus:outline-none disabled:opacity-60"
            />
            {commentText.trim() && (
              <button
                type="submit"
                disabled={commentSubmitting}
                className="text-sm font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
              >
                {commentSubmitting ? 'Posting...' : 'Post'}
              </button>
            )}
          </form>
        )}
      </div>

      {/* Optional Private Study Note Editor (toggled from menu) */}
      {noteOpen && (
        <div className="mt-3 pt-3 border-t border-neutral-100 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-neutral-700">
              Private Study Note
            </span>
            {noteSavedFlag && (
              <span className="text-emerald-700 font-medium">Saved</span>
            )}
          </div>
          <textarea
            rows={2}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            maxLength={BLUEPRINT_LIMITS.studyNoteMax}
            placeholder="Write a personal note for this lesson..."
            className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-600 resize-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoteOpen(false)}
              className="px-3 py-1 text-xs text-neutral-600 hover:bg-neutral-100 rounded-md cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleSaveNote}
              disabled={noteSaving}
              className="px-3 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-md cursor-pointer"
            >
              {noteSaving ? 'Saving...' : 'Save Note'}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
