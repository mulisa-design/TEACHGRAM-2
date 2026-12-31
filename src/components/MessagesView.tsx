import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  LogIn,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  SquarePen,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SendDirectMessageInput } from '../services/teachgramDb';
import {
  getConversationId,
  subscribeConversationMessages,
} from '../services/teachgramDb';
import {
  BLUEPRINT_LIMITS,
  type ConversationItem,
  type DirectMessageItem,
  type EducatorItem,
  type FriendConnectionItem,
  type LessonItem,
} from '../types/teachgram';
import { VerifiedBadge } from './VerifiedBadge';

interface MessagesViewProps {
  currentUserId: string | null;
  currentProfile: EducatorItem | null;
  conversations: ConversationItem[];
  friends: FriendConnectionItem[];
  educators: EducatorItem[];
  lessons: LessonItem[];
  verifiedUserIds?: Set<string>;
  activeConversationId: string | null;
  onSelectConversation: (conversationId: string | null) => void;
  onMarkConversationRead: (conv: ConversationItem) => void;
  onSendMessage: (
    recipient: {
      uid: string;
      displayName: string;
      handle: string;
      avatarInitials: string;
    },
    input: SendDirectMessageInput
  ) => Promise<string | void>;
  onAnswerQuizChallenge: (
    conversationId: string,
    messageId: string,
    resultText: string
  ) => Promise<void>;
  onRefreshUsers?: () => Promise<void>;
  onOpenLesson: (lesson: LessonItem) => void;
  onOpenProfile: (uid: string) => void;
  onRequestSignIn: () => void;
}

function formatMessageTime(ms: number): string {
  return new Date(ms).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRelativeShort(ms: number): string {
  const diffMin = Math.max(1, Math.floor((Date.now() - ms) / 60000));
  if (diffMin < 60) return `${diffMin}m`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h`;
  return `${Math.floor(diffH / 24)}d`;
}

export function MessagesView({
  currentUserId,
  currentProfile,
  conversations,
  friends,
  educators,
  lessons,
  verifiedUserIds,
  activeConversationId,
  onSelectConversation,
  onMarkConversationRead,
  onSendMessage,
  onAnswerQuizChallenge,
  onRefreshUsers,
  onOpenLesson,
  onOpenProfile,
  onRequestSignIn,
}: MessagesViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [messages, setMessages] = useState<DirectMessageItem[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [refreshingUsers, setRefreshingUsers] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Composer picker & educational quick attachments
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatQuery, setNewChatQuery] = useState('');
  const [pendingRecipient, setPendingRecipient] = useState<{
    uid: string;
    displayName: string;
    handle: string;
    avatarInitials: string;
  } | null>(null);

  const [attachPanel, setAttachPanel] = useState<
    'none' | 'lesson' | 'quiz' | 'formula'
  >('none');
  const [formulaText, setFormulaText] = useState('');
  const [formulaTopic, setFormulaTopic] = useState('');

  const activeConversation = useMemo(
    () =>
      conversations.find((c) => c.conversationId === activeConversationId) ||
      null,
    [conversations, activeConversationId]
  );
  const activeConversationExists = Boolean(activeConversation);

  // Refresh registered users when signed-in user opens Messages view
  useEffect(() => {
    if (!currentUserId || !onRefreshUsers) return;
    onRefreshUsers().catch(() => {
      // Errors logged in App
    });
  }, [currentUserId, onRefreshUsers]);

  // Subscribe to real-time messages for active conversation (stable deps)
  useEffect(() => {
    setChatError(null);
    if (!currentUserId || !activeConversationId || !activeConversationExists) {
      setMessages([]);
      setLoadingMessages(false);
      return;
    }
    setLoadingMessages(true);
    const unsub = subscribeConversationMessages(
      activeConversationId,
      (items) => {
        setMessages(items);
        setLoadingMessages(false);
      },
      (err) => {
        setLoadingMessages(false);
        setChatError(
          err.message || 'Unable to load messages right now. Please try again.'
        );
      }
    );
    return unsub;
  }, [currentUserId, activeConversationId, activeConversationExists]);

  // Auto-scroll to latest message when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeConversationId]);

  // Mark conversation as read when opened
  useEffect(() => {
    if (!currentUserId || !activeConversation) return;
    const isA = activeConversation.participantA === currentUserId;
    const unread = isA
      ? activeConversation.unreadForA
      : activeConversation.unreadForB;
    if (unread > 0) {
      onMarkConversationRead(activeConversation);
    }
  }, [currentUserId, activeConversation, onMarkConversationRead]);

  const activePeer = useMemo(() => {
    if (activeConversation && currentUserId) {
      const isA = activeConversation.participantA === currentUserId;
      return {
        uid: isA
          ? activeConversation.participantB
          : activeConversation.participantA,
        displayName: isA
          ? activeConversation.participantBName
          : activeConversation.participantAName,
        handle: isA
          ? activeConversation.participantBHandle
          : activeConversation.participantAHandle,
        avatarInitials: isA
          ? activeConversation.participantBInitials
          : activeConversation.participantAInitials,
      };
    }
    if (pendingRecipient) return pendingRecipient;
    if (activeConversationId && currentUserId) {
      const parts = activeConversationId.split('__');
      const peerUid = parts.find((p) => p !== currentUserId);
      if (peerUid) {
        const friend = friends.find((f) => f.friendId === peerUid);
        if (friend) {
          return {
            uid: friend.friendId,
            displayName: friend.friendName,
            handle: friend.friendHandle,
            avatarInitials: friend.friendInitials,
          };
        }
        const edu = educators.find((e) => e.uid === peerUid);
        if (edu) {
          return {
            uid: edu.uid,
            displayName: edu.displayName,
            handle: edu.handle,
            avatarInitials: edu.avatarInitials,
          };
        }
      }
    }
    return null;
  }, [
    activeConversation,
    currentUserId,
    pendingRecipient,
    activeConversationId,
    friends,
    educators,
  ]);

  const filteredConversations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q || !currentUserId) return conversations;
    return conversations.filter((c) => {
      const isA = c.participantA === currentUserId;
      const peerName = (
        isA ? c.participantBName : c.participantAName
      ).toLowerCase();
      const peerHandle = (
        isA ? c.participantBHandle : c.participantAHandle
      ).toLowerCase();
      return (
        peerName.includes(q) ||
        peerHandle.includes(q) ||
        c.lastMessageText.toLowerCase().includes(q)
      );
    });
  }, [conversations, searchTerm, currentUserId]);

  const existingConversationIds = useMemo(
    () => new Set(conversations.map((c) => c.conversationId)),
    [conversations]
  );

  const friendsWithoutThread = useMemo(() => {
    if (!currentUserId) return [];
    const q = searchTerm.trim().toLowerCase();
    return friends.filter((f) => {
      const cid = getConversationId(currentUserId, f.friendId);
      if (existingConversationIds.has(cid)) return false;
      if (!q) return true;
      return (
        f.friendName.toLowerCase().includes(q) ||
        f.friendHandle.toLowerCase().includes(q) ||
        f.friendDiscipline.toLowerCase().includes(q)
      );
    });
  }, [friends, existingConversationIds, currentUserId, searchTerm]);

  const otherRegisteredUsers = useMemo(() => {
    if (!currentUserId) return [];
    const friendIds = new Set(friends.map((f) => f.friendId));
    const q = searchTerm.trim().toLowerCase();
    return educators.filter((e) => {
      if (!e.isCommunity || e.uid === currentUserId) return false;
      if (friendIds.has(e.uid)) return false;
      const cid = getConversationId(currentUserId, e.uid);
      if (existingConversationIds.has(cid)) return false;
      if (!q) return true;
      return (
        e.displayName.toLowerCase().includes(q) ||
        e.handle.toLowerCase().includes(q) ||
        e.discipline.toLowerCase().includes(q)
      );
    });
  }, [educators, friends, existingConversationIds, currentUserId, searchTerm]);

  const messageableMembers = useMemo(() => {
    const q = newChatQuery.trim().toLowerCase();
    return educators.filter((e) => {
      if (!e.isCommunity || e.uid === currentUserId) return false;
      if (!q) return true;
      return (
        e.displayName.toLowerCase().includes(q) ||
        e.handle.toLowerCase().includes(q) ||
        e.discipline.toLowerCase().includes(q)
      );
    });
  }, [educators, currentUserId, newChatQuery]);

  if (!currentUserId || !currentProfile) {
    return (
      <section className="max-w-[680px] mx-auto border border-neutral-200 rounded-xl bg-white p-10 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-full border-2 border-neutral-900 flex items-center justify-center">
          <MessageCircle className="w-8 h-8 text-neutral-900 stroke-[1.5]" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-xl font-semibold text-neutral-900">
            Your TeachGram Messages
          </h1>
          <p className="text-sm text-neutral-500 max-w-md mx-auto">
            Send real-time messages, share micro-lessons, and challenge study
            friends with quick quizzes right inside chat.
          </p>
        </div>
        <button
          type="button"
          onClick={onRequestSignIn}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          <span>Sign in to Message</span>
        </button>
      </section>
    );
  }

  const startThreadWith = (member: {
    uid: string;
    displayName: string;
    handle: string;
    avatarInitials: string;
  }) => {
    const cid = getConversationId(currentUserId, member.uid);
    const existing = conversations.find((c) => c.conversationId === cid);
    if (existing) {
      setPendingRecipient(null);
      onSelectConversation(cid);
    } else {
      setPendingRecipient(member);
      onSelectConversation(cid);
    }
    setNewChatOpen(false);
  };

  const handleRefreshDirectory = async () => {
    if (!onRefreshUsers || refreshingUsers) return;
    setRefreshingUsers(true);
    try {
      await onRefreshUsers();
    } finally {
      setRefreshingUsers(false);
    }
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeer || !draft.trim() || sending) return;
    setChatError(null);
    setSending(true);
    try {
      const cid = await onSendMessage(activePeer, {
        messageType: 'text',
        body: draft.trim(),
      });
      setDraft('');
      setPendingRecipient(null);
      if (typeof cid === 'string') {
        onSelectConversation(cid);
      }
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : 'Could not send your message. Check your connection and account verification.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSendLessonOrQuiz = async (
    lesson: LessonItem,
    mode: 'lesson_share' | 'quiz_challenge'
  ) => {
    if (!activePeer || sending) return;
    setChatError(null);
    setSending(true);
    try {
      const cid = await onSendMessage(activePeer, {
        messageType: mode,
        body:
          mode === 'quiz_challenge'
            ? lesson.quizQuestion
            : `Check out this ${lesson.durationMinutes}-min ${lesson.discipline} micro-lesson: ${lesson.title}`,
        attachmentTitle: lesson.title,
        attachmentRefId: lesson.id,
        attachmentDiscipline: lesson.discipline,
        attachmentFormula: lesson.slides[0]?.formula || '',
      });
      setAttachPanel('none');
      setPendingRecipient(null);
      if (typeof cid === 'string') {
        onSelectConversation(cid);
      }
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : 'Could not send attachment. Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSendFormulaNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeer || !formulaText.trim() || sending) return;
    setChatError(null);
    setSending(true);
    try {
      const cid = await onSendMessage(activePeer, {
        messageType: 'study_note',
        body: formulaTopic.trim() || 'Shared study formula card',
        attachmentTitle: formulaTopic.trim() || 'Formula Card',
        attachmentDiscipline: currentProfile.discipline,
        attachmentFormula: formulaText.trim(),
      });
      setFormulaText('');
      setFormulaTopic('');
      setAttachPanel('none');
      setPendingRecipient(null);
      if (typeof cid === 'string') {
        onSelectConversation(cid);
      }
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : 'Could not send formula card. Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  const showMobileThread = Boolean(activePeer);

  return (
    <section className="max-w-[935px] mx-auto border border-neutral-200 rounded-xl bg-white overflow-hidden grid grid-cols-1 md:grid-cols-[320px_1fr] h-[calc(100vh-145px)] md:h-[calc(100vh-80px)] min-h-[540px]">
      {/* Left Inbox Pane */}
      <div
        className={`border-r border-neutral-200 flex flex-col min-h-0 ${
          showMobileThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="px-4 py-3.5 border-b border-neutral-200 flex items-center justify-between gap-2">
          <div className="font-semibold text-base text-neutral-900 truncate">
            @{currentProfile.handle}
          </div>
          <button
            type="button"
            onClick={() => setNewChatOpen(true)}
            aria-label="New message"
            className="p-2 text-neutral-800 hover:bg-neutral-100 rounded-lg cursor-pointer"
          >
            <SquarePen className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 border-b border-neutral-100">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search conversations or any user..."
              className="w-full pl-9 pr-8 py-1.5 text-xs bg-neutral-100 rounded-lg text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:bg-neutral-50 focus:ring-1 focus:ring-neutral-300"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                className="p-0.5 text-neutral-400 hover:text-neutral-700 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-neutral-100">
          {filteredConversations.map((conv) => {
            const isA = conv.participantA === currentUserId;
            const peerName = isA ? conv.participantBName : conv.participantAName;
            const peerHandle = isA
              ? conv.participantBHandle
              : conv.participantAHandle;
            const peerInitials = isA
              ? conv.participantBInitials
              : conv.participantAInitials;
            const unread = isA ? conv.unreadForA : conv.unreadForB;
            const selected = conv.conversationId === activeConversationId;

            return (
              <button
                key={conv.conversationId}
                type="button"
                onClick={() => {
                  setPendingRecipient(null);
                  onSelectConversation(conv.conversationId);
                }}
                className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                  selected ? 'bg-neutral-100' : 'hover:bg-neutral-50'
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-neutral-900 text-white font-display text-sm font-semibold flex items-center justify-center shrink-0">
                  {peerInitials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm truncate flex items-center gap-1 ${
                        unread > 0
                          ? 'font-bold text-neutral-950'
                          : 'font-medium text-neutral-900'
                      }`}
                    >
                      <span className="truncate">{peerName}</span>
                      {verifiedUserIds?.has(
                        isA ? conv.participantB : conv.participantA
                      ) && <VerifiedBadge />}
                    </span>
                    <span className="text-[11px] text-neutral-400 tabular-nums shrink-0">
                      {formatRelativeShort(conv.updatedAtMs)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span
                      className={`text-xs truncate ${
                        unread > 0
                          ? 'font-semibold text-neutral-900'
                          : 'text-neutral-500'
                      }`}
                    >
                      {conv.lastSenderId === currentUserId ? 'You: ' : ''}
                      {conv.lastMessageText}
                    </span>
                    {unread > 0 && (
                      <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] text-neutral-400 truncate">
                    @{peerHandle}
                  </div>
                </div>
              </button>
            );
          })}

          {friendsWithoutThread.length > 0 && (
            <div className="pt-2">
              <div className="px-4 py-2 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                Friends — Start a chat
              </div>
              {friendsWithoutThread.map((f) => (
                <button
                  key={f.friendId}
                  type="button"
                  onClick={() =>
                    startThreadWith({
                      uid: f.friendId,
                      displayName: f.friendName,
                      handle: f.friendHandle,
                      avatarInitials: f.friendInitials,
                    })
                  }
                  className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-neutral-50 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-neutral-800 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
                    {f.friendInitials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-neutral-900 truncate flex items-center gap-1">
                      <span className="truncate">{f.friendName}</span>
                      {verifiedUserIds?.has(f.friendId) && <VerifiedBadge />}
                    </div>
                    <div className="text-xs text-neutral-500 truncate">
                      @{f.friendHandle} · {f.friendDiscipline}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-blue-500">
                    Chat
                  </span>
                </button>
              ))}
            </div>
          )}

          {otherRegisteredUsers.length > 0 && (
            <div className="pt-2">
              <div className="px-4 py-2 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                {searchTerm.trim()
                  ? 'All users matching search'
                  : 'All users — Start a chat'}
              </div>
              {otherRegisteredUsers.map((member) => (
                <button
                  key={member.uid}
                  type="button"
                  onClick={() =>
                    startThreadWith({
                      uid: member.uid,
                      displayName: member.displayName,
                      handle: member.handle,
                      avatarInitials: member.avatarInitials,
                    })
                  }
                  className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-neutral-50 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-neutral-700 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
                    {member.avatarInitials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-neutral-900 truncate flex items-center gap-1">
                      <span className="truncate">{member.displayName}</span>
                      {verifiedUserIds?.has(member.uid) && <VerifiedBadge />}
                    </div>
                    <div className="text-xs text-neutral-500 truncate">
                      @{member.handle} · {member.discipline}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-blue-500 shrink-0">
                    Chat
                  </span>
                </button>
              ))}
            </div>
          )}

          {filteredConversations.length === 0 &&
            friendsWithoutThread.length === 0 &&
            otherRegisteredUsers.length === 0 && (
              <div className="p-8 text-center space-y-2">
                <p className="text-xs text-neutral-500">
                  {searchTerm.trim()
                    ? `No users or conversations match "${searchTerm.trim()}".`
                    : 'No conversations yet. Start a direct chat with any registered user.'}
                </p>
                {searchTerm.trim() ? (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                  >
                    Clear search
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setNewChatOpen(true)}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                  >
                    Send a message
                  </button>
                )}
              </div>
            )}
        </div>
      </div>

      {/* Right Active Thread Pane */}
      <div
        className={`flex flex-col min-h-0 bg-white ${
          showMobileThread ? 'flex' : 'hidden md:flex'
        }`}
      >
        {!activePeer ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <div className="w-20 h-20 rounded-full border-2 border-neutral-900 flex items-center justify-center">
              <Send className="w-9 h-9 text-neutral-900 stroke-[1.4]" />
            </div>
            <h2 className="font-display text-lg font-semibold text-neutral-900">
              Your Study Messages
            </h2>
            <p className="text-xs text-neutral-500 max-w-xs">
              Chat in real time, drop lesson cards, and challenge friends with
              inline Quick Checks.
            </p>
            <button
              type="button"
              onClick={() => setNewChatOpen(true)}
              className="px-4 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
            >
              Send message
            </button>
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <header className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setPendingRecipient(null);
                    onSelectConversation(null);
                  }}
                  aria-label="Back to inbox"
                  className="md:hidden p-1.5 -ml-1 text-neutral-700 hover:bg-neutral-100 rounded-lg cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProfile(activePeer.uid)}
                  className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-neutral-900 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
                    {activePeer.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-neutral-900 truncate flex items-center gap-1.5">
                      <span className="truncate">{activePeer.displayName}</span>
                      {verifiedUserIds?.has(activePeer.uid) && (
                        <VerifiedBadge />
                      )}
                    </div>
                    <div className="text-xs text-neutral-500 truncate">
                      @{activePeer.handle}
                    </div>
                  </div>
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setAttachPanel((p) => (p === 'quiz' ? 'none' : 'quiz'))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Quiz Duel</span>
                </button>
              </div>
            </header>

            {/* Inline error banner */}
            {chatError && (
              <div
                role="alert"
                className="mx-4 mt-3 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start justify-between gap-2"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="break-words">{chatError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setChatError(null)}
                  aria-label="Dismiss error"
                  className="p-0.5 text-red-500 hover:text-red-800 shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Real-time Message List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loadingMessages ? (
                <div className="py-12 text-center text-xs text-neutral-400">
                  Loading messages...
                </div>
              ) : messages.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <div className="w-14 h-14 mx-auto rounded-full bg-neutral-900 text-white font-display text-base font-semibold flex items-center justify-center">
                    {activePeer.avatarInitials}
                  </div>
                  <div className="text-sm font-semibold text-neutral-900 flex items-center justify-center gap-1.5">
                    <span>{activePeer.displayName}</span>
                    {verifiedUserIds?.has(activePeer.uid) && <VerifiedBadge />}
                  </div>
                  <div className="text-xs text-neutral-500">
                    @{activePeer.handle} · Say hello or share a micro-lesson!
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderId === currentUserId;
                  const linkedLesson = msg.attachmentRefId
                    ? lessons.find((l) => l.id === msg.attachmentRefId)
                    : undefined;

                  return (
                    <div
                      key={msg.messageId}
                      className={`flex flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      {msg.messageType === 'text' && (
                        <div
                          className={`max-w-[78%] sm:max-w-[68%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                            isMine
                              ? 'bg-blue-500 text-white rounded-br-sm'
                              : 'bg-neutral-100 text-neutral-900 rounded-bl-sm'
                          }`}
                        >
                          {msg.body}
                        </div>
                      )}

                      {msg.messageType === 'lesson_share' && (
                        <div className="max-w-[85%] sm:max-w-[340px] border border-neutral-200 rounded-xl overflow-hidden bg-white shadow-xs">
                          <div className="bg-slate-900 text-white p-3.5 space-y-1">
                            <div className="text-[11px] font-mono text-sky-300">
                              {msg.attachmentDiscipline || 'Micro-Lesson'}
                            </div>
                            <div className="font-display text-sm font-semibold leading-snug">
                              {msg.attachmentTitle || 'Shared Lesson'}
                            </div>
                          </div>
                          <div className="p-3 space-y-2">
                            <p className="text-xs text-neutral-700 leading-relaxed">
                              {msg.body}
                            </p>
                            {linkedLesson && (
                              <button
                                type="button"
                                onClick={() => onOpenLesson(linkedLesson)}
                                className="w-full py-1.5 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-lg cursor-pointer"
                              >
                                Open Micro-Lesson
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {msg.messageType === 'study_note' && (
                        <div className="max-w-[85%] sm:max-w-[340px] border border-neutral-200 rounded-xl bg-neutral-50 p-3.5 space-y-2">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800">
                            <FlaskConical className="w-3.5 h-3.5 text-blue-600" />
                            <span>{msg.attachmentTitle || 'Study Formula'}</span>
                          </div>
                          {msg.attachmentFormula && (
                            <div className="px-3 py-2 rounded-lg bg-slate-900 text-sky-200 font-mono text-xs overflow-x-auto">
                              {msg.attachmentFormula}
                            </div>
                          )}
                          <p className="text-xs text-neutral-600">{msg.body}</p>
                        </div>
                      )}

                      {msg.messageType === 'quiz_challenge' && (
                        <div className="max-w-[88%] sm:max-w-[360px] border border-neutral-200 rounded-xl bg-white p-4 space-y-2.5 shadow-xs">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-blue-600 inline-flex items-center gap-1">
                              <HelpCircle className="w-3.5 h-3.5" />
                              <span>Peer Quiz Duel</span>
                            </span>
                            <span className="text-neutral-400">
                              {msg.attachmentDiscipline}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-neutral-900">
                            {msg.body}
                          </div>

                          {linkedLesson && !msg.quizChallengeResult && !isMine && (
                            <div className="space-y-1.5 pt-1">
                              {linkedLesson.quizOptions.map((opt, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    const correct =
                                      idx === linkedLesson.quizCorrectIndex;
                                    const label = correct
                                      ? `@${currentProfile.handle} solved it: "${opt}" (Correct)`
                                      : `@${currentProfile.handle} answered: "${opt}" (Reviewing)`;
                                    if (activeConversationId) {
                                      onAnswerQuizChallenge(
                                        activeConversationId,
                                        msg.messageId,
                                        label
                                      ).catch((err) => {
                                        setChatError(
                                          err instanceof Error
                                            ? err.message
                                            : 'Could not submit quiz answer.'
                                        );
                                      });
                                    }
                                  }}
                                  className="w-full text-left px-3 py-1.5 text-xs border border-neutral-200 rounded-lg hover:border-blue-500 hover:bg-blue-50/40 cursor-pointer"
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          )}

                          {msg.quizChallengeResult ? (
                            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-lg">
                              {msg.quizChallengeResult.includes('Correct') ? (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <XCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              )}
                              <span>{msg.quizChallengeResult}</span>
                            </div>
                          ) : (
                            isMine && (
                              <div className="text-[11px] text-neutral-400">
                                Waiting for @{activePeer.handle} to answer...
                              </div>
                            )
                          )}
                        </div>
                      )}

                      <span className="mt-1 text-[10px] text-neutral-400 tabular-nums px-1">
                        {formatMessageTime(msg.createdAtMs)}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Educational Quick Attachment Drawer */}
            {attachPanel !== 'none' && (
              <div className="border-t border-neutral-200 bg-neutral-50 p-3 space-y-2 max-h-56 overflow-y-auto">
                <div className="flex items-center justify-between text-xs font-semibold text-neutral-800">
                  <span>
                    {attachPanel === 'lesson'
                      ? 'Share a Micro-Lesson Card'
                      : attachPanel === 'quiz'
                      ? 'Send a Peer Quiz Duel'
                      : 'Send a Formula / Study Flashcard'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachPanel('none')}
                    className="p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {(attachPanel === 'lesson' || attachPanel === 'quiz') && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {lessons.slice(0, 6).map((lesson) => (
                      <button
                        key={lesson.id}
                        type="button"
                        disabled={sending}
                        onClick={() =>
                          handleSendLessonOrQuiz(
                            lesson,
                            attachPanel === 'quiz'
                              ? 'quiz_challenge'
                              : 'lesson_share'
                          )
                        }
                        className="p-2.5 bg-white border border-neutral-200 hover:border-blue-500 rounded-lg text-left space-y-0.5 cursor-pointer"
                      >
                        <div className="text-[11px] text-blue-600 font-medium truncate">
                          {lesson.discipline}
                        </div>
                        <div className="text-xs font-semibold text-neutral-900 truncate">
                          {lesson.title}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {attachPanel === 'formula' && (
                  <form onSubmit={handleSendFormulaNote} className="space-y-2">
                    <input
                      type="text"
                      value={formulaTopic}
                      onChange={(e) => setFormulaTopic(e.target.value)}
                      placeholder="Topic (e.g., Kinematic Energy Conservation)"
                      maxLength={80}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-neutral-200 rounded-lg focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={formulaText}
                        onChange={(e) => setFormulaText(e.target.value)}
                        placeholder="Formula or key equation (e.g., E = mc^2)"
                        maxLength={160}
                        required
                        className="flex-1 px-3 py-1.5 text-xs font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sending}
                        className="px-3 py-1.5 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
                      >
                        Send Card
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Chat Input & Unique Study Tools Bar */}
            <form
              onSubmit={handleSendText}
              className="p-3 border-t border-neutral-200 space-y-2 bg-white"
            >
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    setAttachPanel((p) => (p === 'lesson' ? 'none' : 'lesson'))
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md cursor-pointer ${
                    attachPanel === 'lesson'
                      ? 'bg-neutral-900 text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Lesson</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAttachPanel((p) => (p === 'quiz' ? 'none' : 'quiz'))
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md cursor-pointer ${
                    attachPanel === 'quiz'
                      ? 'bg-neutral-900 text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  <HelpCircle className="w-3 h-3" />
                  <span>Quiz Duel</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAttachPanel((p) =>
                      p === 'formula' ? 'none' : 'formula'
                    )
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md cursor-pointer ${
                    attachPanel === 'formula'
                      ? 'bg-neutral-900 text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  <FlaskConical className="w-3 h-3" />
                  <span>Formula</span>
                </button>
              </div>

              <div className="flex items-center gap-2 border border-neutral-300 rounded-full pl-4 pr-1.5 py-1.5 focus-within:border-neutral-500">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.dmMessageMax}
                  placeholder={`Message @${activePeer.handle}...`}
                  className="flex-1 text-sm bg-transparent text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors shrink-0 ${
                    draft.trim() && !sending
                      ? 'bg-blue-500 text-white hover:bg-blue-600 cursor-pointer'
                      : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sending ? 'Sending' : 'Send'}</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>

      {/* New Message Recipient Modal */}
      {newChatOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="New message"
          className="fixed inset-0 z-50 bg-neutral-950/60 flex items-center justify-center p-4"
        >
          <div className="bg-white w-full max-w-md rounded-xl border border-neutral-200 overflow-hidden shadow-xl">
            <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-neutral-900">
                New message
              </span>
              <div className="flex items-center gap-1">
                {onRefreshUsers && (
                  <button
                    type="button"
                    onClick={handleRefreshDirectory}
                    disabled={refreshingUsers}
                    aria-label="Refresh users"
                    title="Refresh registered users"
                    className="p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${
                        refreshingUsers ? 'animate-spin' : ''
                      }`}
                    />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNewChatOpen(false)}
                  aria-label="Close new message dialog"
                  className="p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-3 border-b border-neutral-100">
              <div className="relative">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={newChatQuery}
                  onChange={(e) => setNewChatQuery(e.target.value)}
                  placeholder="Search all registered users by name, @handle, or subject..."
                  className="w-full pl-9 pr-8 py-2 text-xs bg-neutral-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-neutral-300"
                />
                {newChatQuery && (
                  <button
                    type="button"
                    onClick={() => setNewChatQuery('')}
                    aria-label="Clear search"
                    className="p-0.5 text-neutral-400 hover:text-neutral-700 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-neutral-100">
              {messageableMembers.length === 0 ? (
                <div className="p-6 text-center text-xs text-neutral-500 space-y-2">
                  <p>
                    {newChatQuery.trim()
                      ? `No registered users match "${newChatQuery.trim()}".`
                      : 'No other registered users found yet. Invite classmates or educators to sign in so you can message live!'}
                  </p>
                </div>
              ) : (
                messageableMembers.map((m) => {
                  const hasThread = existingConversationIds.has(
                    getConversationId(currentUserId, m.uid)
                  );
                  return (
                    <button
                      key={m.uid}
                      type="button"
                      onClick={() => startThreadWith(m)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-neutral-50 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-neutral-900 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
                          {m.avatarInitials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-neutral-900 truncate flex items-center gap-1.5">
                            <span className="truncate">{m.displayName}</span>
                            {verifiedUserIds?.has(m.uid) && <VerifiedBadge />}
                          </div>
                          <div className="text-xs text-neutral-500 truncate">
                            @{m.handle} · {m.discipline}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          hasThread ? 'text-neutral-500' : 'text-blue-500'
                        }`}
                      >
                        {hasThread ? 'Open' : 'Chat'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
