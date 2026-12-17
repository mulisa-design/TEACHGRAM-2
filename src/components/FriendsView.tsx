import {
  Bell,
  Check,
  Clock,
  LogIn,
  MessageCircle,
  Search,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  ConversationItem,
  EducatorItem,
  FriendConnectionItem,
  FriendRequestItem,
} from '../types/teachgram';
import { VerifiedBadge } from './VerifiedBadge';

interface FriendsViewProps {
  currentUserId: string | null;
  currentProfile: EducatorItem | null;
  educators: EducatorItem[];
  friends: FriendConnectionItem[];
  friendRequests: FriendRequestItem[];
  followingIds: Set<string>;
  verifiedUserIds?: Set<string>;
  conversations: ConversationItem[];
  onRequestSignIn: () => void;
  onSendFriendRequest: (target: EducatorItem) => Promise<void>;
  onAcceptFriendRequest: (req: FriendRequestItem) => Promise<void>;
  onDeclineOrCancelRequest: (requestId: string) => Promise<void>;
  onRemoveFriend: (friendUid: string) => Promise<void>;
  onToggleFollow: (educatorId: string, educatorName: string) => void;
  onOpenMessageWith: (member: {
    uid: string;
    displayName: string;
    handle: string;
    avatarInitials: string;
  }) => void;
  onOpenConversation: (conversationId: string) => void;
  onOpenProfile: (uid: string) => void;
}

type FriendsSubTab = 'discover' | 'requests' | 'friends';

export function FriendsView({
  currentUserId,
  currentProfile,
  educators,
  friends,
  friendRequests,
  followingIds,
  verifiedUserIds,
  conversations,
  onRequestSignIn,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onDeclineOrCancelRequest,
  onRemoveFriend,
  onToggleFollow,
  onOpenMessageWith,
  onOpenConversation,
  onOpenProfile,
}: FriendsViewProps) {
  const incomingPending = useMemo(
    () =>
      friendRequests.filter(
        (r) => r.toUid === currentUserId && r.status === 'pending'
      ),
    [friendRequests, currentUserId]
  );

  const outgoingPending = useMemo(
    () =>
      friendRequests.filter(
        (r) => r.fromUid === currentUserId && r.status === 'pending'
      ),
    [friendRequests, currentUserId]
  );

  const unreadConversations = useMemo(() => {
    if (!currentUserId) return [];
    return conversations.filter((c) => {
      const unread =
        c.participantA === currentUserId ? c.unreadForA : c.unreadForB;
      return unread > 0;
    });
  }, [conversations, currentUserId]);

  const [subTab, setSubTab] = useState<FriendsSubTab>(
    incomingPending.length > 0 ? 'requests' : 'discover'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmUnfriendUid, setConfirmUnfriendUid] = useState<string | null>(
    null
  );

  const friendUidSet = useMemo(
    () => new Set(friends.map((f) => f.friendId)),
    [friends]
  );

  const communityPeers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return educators
      .filter((e) => e.uid !== currentUserId)
      .filter((e) => {
        if (!q) return true;
        return (
          e.displayName.toLowerCase().includes(q) ||
          e.handle.toLowerCase().includes(q) ||
          e.discipline.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Real community accounts first, then matching discipline
        if (a.isCommunity !== b.isCommunity) return a.isCommunity ? -1 : 1;
        if (currentProfile) {
          const aMatch = a.discipline === currentProfile.discipline ? 0 : 1;
          const bMatch = b.discipline === currentProfile.discipline ? 0 : 1;
          if (aMatch !== bMatch) return aMatch - bMatch;
        }
        return a.displayName.localeCompare(b.displayName);
      });
  }, [educators, currentUserId, currentProfile, searchQuery]);

  if (!currentUserId || !currentProfile) {
    return (
      <section className="max-w-[680px] mx-auto border border-neutral-200 rounded-xl bg-white p-10 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-full border-2 border-neutral-900 flex items-center justify-center">
          <Users className="w-8 h-8 text-neutral-900 stroke-[1.5]" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-xl font-semibold text-neutral-900">
            Study Friends & Activity
          </h1>
          <p className="text-sm text-neutral-500 max-w-md mx-auto">
            Add classmates and educators as study friends, accept requests, and
            jump into real-time study chats.
          </p>
        </div>
        <button
          type="button"
          onClick={onRequestSignIn}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          <span>Sign in to Connect</span>
        </button>
      </section>
    );
  }

  const getRelationState = (
    targetUid: string
  ):
    | { kind: 'friend' }
    | { kind: 'incoming'; req: FriendRequestItem }
    | { kind: 'outgoing'; req: FriendRequestItem }
    | { kind: 'none' } => {
    if (friendUidSet.has(targetUid)) return { kind: 'friend' };
    const inc = incomingPending.find((r) => r.fromUid === targetUid);
    if (inc) return { kind: 'incoming', req: inc };
    const out = outgoingPending.find((r) => r.toUid === targetUid);
    if (out) return { kind: 'outgoing', req: out };
    return { kind: 'none' };
  };

  return (
    <section className="max-w-[935px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-neutral-900">
            Friends & Activity
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Connect with mutual study partners, manage friend requests, and
            check unread message activity.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSubTab('discover')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'discover'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Find Friends
          </button>
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'requests'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Requests ({incomingPending.length + unreadConversations.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('friends')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'friends'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            My Friends ({friends.length})
          </button>
        </div>
      </div>

      {/* Tab 1: Discover / Find Friends */}
      {subTab === 'discover' && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search people by name, @handle, or discipline..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-neutral-100 rounded-lg focus:outline-none focus:bg-white focus:ring-1 focus:ring-neutral-300"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {communityPeers.map((peer) => {
              const rel = getRelationState(peer.uid);
              const isFollowing = followingIds.has(peer.uid);
              const isSameDiscipline =
                peer.discipline === currentProfile.discipline;

              return (
                <div
                  key={peer.uid}
                  className="bg-white border border-neutral-200 rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProfile(peer.uid)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-full bg-neutral-900 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
                      {peer.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-neutral-900 truncate flex items-center gap-1.5">
                        <span className="truncate">{peer.displayName}</span>
                        {verifiedUserIds?.has(peer.uid) && <VerifiedBadge />}
                      </div>
                      <div className="text-xs text-neutral-500 truncate">
                        @{peer.handle} · {peer.discipline}
                        {isSameDiscipline ? ' · Same track' : ''}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    {!peer.isCommunity ? (
                      <button
                        type="button"
                        onClick={() =>
                          onToggleFollow(peer.uid, peer.displayName)
                        }
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                          isFollowing
                            ? 'bg-neutral-100 text-neutral-800'
                            : 'bg-blue-500 text-white hover:bg-blue-600'
                        }`}
                      >
                        {isFollowing ? 'Following' : 'Follow'}
                      </button>
                    ) : rel.kind === 'friend' ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenMessageWith({
                              uid: peer.uid,
                              displayName: peer.displayName,
                              handle: peer.handle,
                              avatarInitials: peer.avatarInitials,
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-lg cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Message</span>
                        </button>
                      </>
                    ) : rel.kind === 'incoming' ? (
                      <button
                        type="button"
                        disabled={busyId === rel.req.requestId}
                        onClick={async () => {
                          setBusyId(rel.req.requestId);
                          try {
                            await onAcceptFriendRequest(rel.req);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : rel.kind === 'outgoing' ? (
                      <button
                        type="button"
                        disabled={busyId === rel.req.requestId}
                        onClick={async () => {
                          setBusyId(rel.req.requestId);
                          try {
                            await onDeclineOrCancelRequest(rel.req.requestId);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Requested</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={busyId === peer.uid}
                          onClick={async () => {
                            setBusyId(peer.uid);
                            try {
                              await onSendFriendRequest(peer);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Add Friend</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenMessageWith({
                              uid: peer.uid,
                              displayName: peer.displayName,
                              handle: peer.handle,
                              avatarInitials: peer.avatarInitials,
                            })
                          }
                          aria-label={`Message ${peer.displayName}`}
                          className="p-1.5 text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Requests & Notifications Activity */}
      {subTab === 'requests' && (
        <div className="space-y-6">
          {/* Incoming Friend Requests */}
          <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-neutral-900">
              Friend Requests ({incomingPending.length})
            </h2>
            {incomingPending.length === 0 ? (
              <p className="text-xs text-neutral-500">
                No pending incoming friend requests right now.
              </p>
            ) : (
              <div className="divide-y divide-neutral-100">
                {incomingPending.map((req) => (
                  <div
                    key={req.requestId}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenProfile(req.fromUid)}
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-full bg-neutral-900 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
                        {req.fromInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-neutral-900 truncate">
                          {req.fromName}
                        </div>
                        <div className="text-xs text-neutral-500 truncate">
                          @{req.fromHandle} · {req.fromDiscipline}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === req.requestId}
                        onClick={async () => {
                          setBusyId(req.requestId);
                          try {
                            await onAcceptFriendRequest(req);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Confirm</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.requestId}
                        onClick={async () => {
                          setBusyId(req.requestId);
                          try {
                            await onDeclineOrCancelRequest(req.requestId);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Unread Direct Messages Activity */}
          <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-neutral-900 inline-flex items-center gap-2">
              <Bell className="w-4 h-4 text-neutral-700" />
              <span>Unread Messages ({unreadConversations.length})</span>
            </h2>
            {unreadConversations.length === 0 ? (
              <p className="text-xs text-neutral-500">
                All direct messages have been read.
              </p>
            ) : (
              <div className="divide-y divide-neutral-100">
                {unreadConversations.map((conv) => {
                  const isA = conv.participantA === currentUserId;
                  const peerName = isA
                    ? conv.participantBName
                    : conv.participantAName;
                  const peerInitials = isA
                    ? conv.participantBInitials
                    : conv.participantAInitials;
                  const unreadCount = isA ? conv.unreadForA : conv.unreadForB;
                  return (
                    <div
                      key={conv.conversationId}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
                          {peerInitials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-neutral-900 truncate">
                            {peerName}{' '}
                            <span className="text-xs font-normal text-blue-600">
                              ({unreadCount} unread)
                            </span>
                          </div>
                          <div className="text-xs text-neutral-500 truncate">
                            {conv.lastMessageText}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenConversation(conv.conversationId)}
                        className="px-3.5 py-1.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg cursor-pointer shrink-0"
                      >
                        Reply
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sent Requests */}
          {outgoingPending.length > 0 && (
            <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-neutral-900">
                Sent Requests ({outgoingPending.length})
              </h2>
              <div className="divide-y divide-neutral-100">
                {outgoingPending.map((req) => (
                  <div
                    key={req.requestId}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-neutral-800 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
                        {req.toInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-neutral-900 truncate">
                          {req.toName}
                        </div>
                        <div className="text-xs text-neutral-500 truncate">
                          @{req.toHandle} · Pending
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === req.requestId}
                      onClick={async () => {
                        setBusyId(req.requestId);
                        try {
                          await onDeclineOrCancelRequest(req.requestId);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Mutual Friends List */}
      {subTab === 'friends' && (
        <div className="space-y-4">
          {friends.length === 0 ? (
            <div className="border border-neutral-200 rounded-xl p-10 text-center space-y-2 bg-white">
              <p className="text-sm font-medium text-neutral-900">
                No study friends connected yet
              </p>
              <p className="text-xs text-neutral-500">
                Send a friend request from Find Friends to collaborate on
                lessons and Quiz Duels.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('discover')}
                className="px-4 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
              >
                Find Friends
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {friends.map((f) => (
                <div
                  key={f.friendId}
                  className="bg-white border border-neutral-200 rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProfile(f.friendId)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-full bg-neutral-900 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
                      {f.friendInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-neutral-900 truncate flex items-center gap-1.5">
                        <span className="truncate">{f.friendName}</span>
                        {verifiedUserIds?.has(f.friendId) && <VerifiedBadge />}
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      </div>
                      <div className="text-xs text-neutral-500 truncate">
                        @{f.friendHandle} · {f.friendDiscipline}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenMessageWith({
                          uid: f.friendId,
                          displayName: f.friendName,
                          handle: f.friendHandle,
                          avatarInitials: f.friendInitials,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Message</span>
                    </button>

                    {confirmUnfriendUid === f.friendId ? (
                      <button
                        type="button"
                        disabled={busyId === f.friendId}
                        onClick={async () => {
                          setBusyId(f.friendId);
                          try {
                            await onRemoveFriend(f.friendId);
                            setConfirmUnfriendUid(null);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold bg-rose-600 text-white rounded-lg cursor-pointer"
                      >
                        Remove?
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmUnfriendUid(f.friendId)}
                        className="px-2.5 py-1.5 text-xs font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg cursor-pointer"
                      >
                        Unfriend
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
