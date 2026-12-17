import { Check, Copy, HelpCircle, Send, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SendDirectMessageInput } from '../services/teachgramDb';
import type {
  EducatorItem,
  FriendConnectionItem,
  LessonItem,
} from '../types/teachgram';

interface ShareToDmModalProps {
  lesson: LessonItem | null;
  currentUserId: string | null;
  friends: FriendConnectionItem[];
  educators: EducatorItem[];
  onClose: () => void;
  onSendToUser: (
    recipient: {
      uid: string;
      displayName: string;
      handle: string;
      avatarInitials: string;
    },
    input: SendDirectMessageInput
  ) => Promise<void>;
  onCopySummary: (lesson: LessonItem) => void;
}

export function ShareToDmModal({
  lesson,
  currentUserId,
  friends,
  educators,
  onClose,
  onSendToUser,
  onCopySummary,
}: ShareToDmModalProps) {
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<'lesson_share' | 'quiz_challenge'>(
    'lesson_share'
  );
  const [note, setNote] = useState('');
  const [sentToIds, setSentToIds] = useState<Set<string>>(new Set());
  const [sendingUid, setSendingUid] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const recipients = useMemo(() => {
    const map = new Map<
      string,
      {
        uid: string;
        displayName: string;
        handle: string;
        avatarInitials: string;
        subtitle: string;
      }
    >();

    friends.forEach((f) => {
      map.set(f.friendId, {
        uid: f.friendId,
        displayName: f.friendName,
        handle: f.friendHandle,
        avatarInitials: f.friendInitials,
        subtitle: `Friend · ${f.friendDiscipline}`,
      });
    });

    educators
      .filter((e) => e.isCommunity && e.uid !== currentUserId)
      .forEach((e) => {
        if (!map.has(e.uid)) {
          map.set(e.uid, {
            uid: e.uid,
            displayName: e.displayName,
            handle: e.handle,
            avatarInitials: e.avatarInitials,
            subtitle: e.discipline,
          });
        }
      });

    const q = search.trim().toLowerCase();
    return Array.from(map.values()).filter((r) => {
      if (!q) return true;
      return (
        r.displayName.toLowerCase().includes(q) ||
        r.handle.toLowerCase().includes(q)
      );
    });
  }, [friends, educators, currentUserId, search]);

  if (!lesson) return null;

  const handleSend = async (r: {
    uid: string;
    displayName: string;
    handle: string;
    avatarInitials: string;
  }) => {
    if (sendingUid) return;
    setSendingUid(r.uid);
    try {
      await onSendToUser(r, {
        messageType: mode,
        body:
          mode === 'quiz_challenge'
            ? lesson.quizQuestion
            : note.trim() ||
              `Check out this ${lesson.discipline} micro-lesson: ${lesson.title}`,
        attachmentTitle: lesson.title,
        attachmentRefId: lesson.id,
        attachmentDiscipline: lesson.discipline,
        attachmentFormula: lesson.slides[0]?.formula || '',
      });
      setSentToIds((prev) => new Set(prev).add(r.uid));
    } finally {
      setSendingUid(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share lesson"
      className="fixed inset-0 z-50 bg-neutral-950/65 flex items-center justify-center p-4"
    >
      <div className="bg-white w-full max-w-md rounded-xl border border-neutral-200 overflow-hidden shadow-xl">
        <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between">
          <span className="text-sm font-semibold text-neutral-900">Share</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 border-b border-neutral-100">
          <div className="flex items-center gap-2 p-1 bg-neutral-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('lesson_share')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                mode === 'lesson_share'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600'
              }`}
            >
              Send Lesson
            </button>
            <button
              type="button"
              onClick={() => setMode('quiz_challenge')}
              className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                mode === 'quiz_challenge'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Send Quiz Duel</span>
            </button>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search friends or peers..."
            className="w-full px-3 py-2 text-xs bg-neutral-100 rounded-lg focus:outline-none"
          />

          {mode === 'lesson_share' && (
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              placeholder="Write a message (optional)..."
              className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400"
            />
          )}
        </div>

        <div className="max-h-64 overflow-y-auto divide-y divide-neutral-100">
          {!currentUserId ? (
            <div className="p-6 text-center text-xs text-neutral-500">
              Sign in to send lessons directly to friends in Messages. You can
              still copy the lesson summary below.
            </div>
          ) : recipients.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500">
              No friends or signed-in members match your search yet.
            </div>
          ) : (
            recipients.map((r) => {
              const sent = sentToIds.has(r.uid);
              return (
                <div
                  key={r.uid}
                  className="px-4 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-neutral-900 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
                      {r.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-neutral-900 truncate">
                        {r.displayName}
                      </div>
                      <div className="text-[11px] text-neutral-500 truncate">
                        @{r.handle} · {r.subtitle}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={sent || sendingUid === r.uid}
                    onClick={() => handleSend(r)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer shrink-0 ${
                      sent
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-blue-500 hover:bg-blue-600 text-white'
                    }`}
                  >
                    {sent ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Sent</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3 h-3" />
                        <span>{sendingUid === r.uid ? '...' : 'Send'}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="px-4 py-3 border-t border-neutral-200 bg-neutral-50 flex items-center justify-between">
          <span className="text-xs text-neutral-500 truncate pr-3">
            {lesson.title}
          </span>
          <button
            type="button"
            onClick={() => {
              onCopySummary(lesson);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1800);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-neutral-200 hover:bg-neutral-100 text-neutral-800 rounded-lg shrink-0 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
