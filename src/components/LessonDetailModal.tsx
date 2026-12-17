import { X } from 'lucide-react';
import type {
  LessonCommentItem,
  LessonItem,
  QuizProgressRecord,
} from '../types/teachgram';
import { LessonCard } from './LessonCard';

interface LessonDetailModalProps {
  lesson: LessonItem | null;
  currentUserId: string | null;
  isLiked: boolean;
  isBookmarked: boolean;
  isFollowingAuthor: boolean;
  isAuthorVerified?: boolean;
  quizProgress?: QuizProgressRecord;
  studyNote: string;
  comments: LessonCommentItem[];
  commentsLoaded: boolean;
  onClose: () => void;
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

export function LessonDetailModal({
  lesson,
  onClose,
  ...cardProps
}: LessonDetailModalProps) {
  if (!lesson) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lesson.title}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="relative max-w-2xl w-full max-h-[92vh] overflow-y-auto rounded-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close lesson viewer"
          className="sticky top-3 float-right mr-3 z-10 p-2 rounded-full bg-white/95 border border-slate-200 text-slate-700 hover:text-slate-900 shadow-sm cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        <LessonCard lesson={lesson} {...cardProps} />
      </div>
    </div>
  );
}
