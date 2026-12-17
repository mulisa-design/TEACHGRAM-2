import {
  BadgeCheck,
  Clock,
  Heart,
  MessageCircle,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  EducatorItem,
  FriendRequestItem,
  LessonItem,
} from '../types/teachgram';
import { VerifiedBadge } from './VerifiedBadge';

interface UserProfileModalProps {
  educator: EducatorItem | null;
  lessons: LessonItem[];
  currentUserId: string | null;
  isFollowing: boolean;
  isFriend: boolean;
  isVerifiedAccount?: boolean;
  incomingRequest?: FriendRequestItem;
  outgoingRequest?: FriendRequestItem;
  onClose: () => void;
  onToggleFollow: (educatorId: string, educatorName: string) => void;
  onSendFriendRequest: (target: EducatorItem) => Promise<void>;
  onAcceptFriendRequest: (req: FriendRequestItem) => Promise<void>;
  onCancelRequest: (requestId: string) => Promise<void>;
  onOpenMessage: (educator: EducatorItem) => void;
  onSelectLesson: (lesson: LessonItem) => void;
  onOpenVerificationModal?: () => void;
}

export function UserProfileModal({
  educator,
  lessons,
  currentUserId,
  isFollowing,
  isFriend,
  isVerifiedAccount,
  incomingRequest,
  outgoingRequest,
  onClose,
  onToggleFollow,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onCancelRequest,
  onOpenMessage,
  onSelectLesson,
  onOpenVerificationModal,
}: UserProfileModalProps) {
  if (!educator) return null;

  const isSelf = currentUserId === educator.uid;
  const userLessons = lessons.filter((l) => l.authorId === educator.uid);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Profile of ${educator.displayName}`}
      className="fixed inset-0 z-50 bg-neutral-950/65 flex items-center justify-center p-4"
    >
      <div className="bg-white w-full max-w-2xl max-h-[88vh] rounded-xl border border-neutral-200 overflow-hidden shadow-xl flex flex-col">
        <div className="px-5 py-3 border-b border-neutral-200 flex items-center justify-between">
          <span className="text-sm font-semibold text-neutral-900 inline-flex items-center gap-1.5">
            <span>@{educator.handle}</span>
            {isVerifiedAccount && <VerifiedBadge className="w-4 h-4" />}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="p-[2.5px] rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-indigo-600 shrink-0">
              <div className="w-18 h-18 rounded-full bg-white p-[2.5px]">
                <div className="w-full h-full rounded-full bg-neutral-900 text-white font-display text-xl font-semibold flex items-center justify-center">
                  {educator.avatarInitials}
                </div>
              </div>
            </div>

            <div className="flex-1 min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-neutral-900">
                  {educator.displayName}
                </h2>
                <span className="text-xs text-neutral-500">
                  · {educator.discipline}
                </span>
              </div>

              <p className="text-xs text-neutral-600 leading-relaxed">
                {educator.bio}
              </p>

              <div className="text-xs text-neutral-700 tabular-nums">
                <span className="font-semibold">{userLessons.length}</span>{' '}
                lessons published
              </div>

              {isSelf && !isVerifiedAccount && onOpenVerificationModal && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVerificationModal();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>Get Verified · 2,500 FRW</span>
                  </button>
                </div>
              )}

              {!isSelf && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onToggleFollow(educator.uid, educator.displayName)
                    }
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      isFollowing
                        ? 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                        : 'bg-blue-500 text-white hover:bg-blue-600'
                    }`}
                  >
                    {isFollowing ? 'Following' : 'Follow'}
                  </button>

                  {educator.isCommunity && currentUserId && (
                    <>
                      {isFriend ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-lg">
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Friends</span>
                        </span>
                      ) : incomingRequest ? (
                        <button
                          type="button"
                          onClick={() => onAcceptFriendRequest(incomingRequest)}
                          className="px-3.5 py-1.5 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
                        >
                          Accept Friend Request
                        </button>
                      ) : outgoingRequest ? (
                        <button
                          type="button"
                          onClick={() =>
                            onCancelRequest(outgoingRequest.requestId)
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-neutral-100 text-neutral-700 rounded-lg hover:bg-neutral-200 cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Requested</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSendFriendRequest(educator)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Add Friend</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenMessage(educator);
                        }}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-lg cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Message</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 3-Column Instagram Posts Grid */}
          <div className="border-t border-neutral-200 pt-4 space-y-3">
            <div className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
              Lessons ({userLessons.length})
            </div>

            {userLessons.length === 0 ? (
              <p className="text-xs text-neutral-500 py-6 text-center">
                No lessons published by @{educator.handle} yet.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {userLessons.map((lesson) => (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectLesson(lesson);
                    }}
                    className="group relative aspect-square bg-slate-900 overflow-hidden text-left cursor-pointer"
                  >
                    {lesson.imageUrl ? (
                      <img
                        src={lesson.imageUrl}
                        alt={lesson.imageAlt || lesson.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full p-3 flex flex-col justify-between text-white">
                        <span className="font-mono text-[10px] text-sky-300 truncate">
                          {lesson.discipline}
                        </span>
                        <span className="font-display text-xs font-semibold leading-snug line-clamp-3">
                          {lesson.title}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {lesson.durationMinutes}m
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 text-white text-xs font-semibold tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5 fill-white" />
                        {lesson.likesCount}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
