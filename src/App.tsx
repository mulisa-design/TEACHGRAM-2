import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminPanelView } from './components/AdminPanelView';
import { AiTutorView } from './components/AiTutorView';
import { AuthModal } from './components/AuthModal';
import { ClassroomsView } from './components/ClassroomsView';
import { CoursesView } from './components/CoursesView';
import { CreateLessonModal } from './components/CreateLessonModal';
import { CreateStoryModal } from './components/CreateStoryModal';
import { EducatorsView } from './components/EducatorsView';
import { ExploreView } from './components/ExploreView';
import { FriendsView } from './components/FriendsView';
import { InstagramSidebar, type NavTab } from './components/InstagramSidebar';
import { LessonCard } from './components/LessonCard';
import { LessonDetailModal } from './components/LessonDetailModal';
import { MessagesView } from './components/MessagesView';
import { SavedView } from './components/SavedView';
import { ShareToDmModal } from './components/ShareToDmModal';
import { StoriesStrip } from './components/StoriesStrip';
import { StoryModal } from './components/StoryModal';
import { StudyPulseCard } from './components/StudyPulseCard';
import { UserProfileModal } from './components/UserProfileModal';
import { VerificationModal } from './components/VerificationModal';
import { VerifiedBadge } from './components/VerifiedBadge';
import { STARTER_DB_RECORDS } from './data/starterEcosystem';
import {
  STARTER_EDUCATORS,
  STARTER_LESSONS,
  STARTER_STORIES,
} from './data/starterLessons';
import { auth } from './firebase';
import { TRANSLATIONS } from './i18n/translations';
import {
  acceptFriendRequest,
  addLessonComment,
  adminDeleteLesson,
  adminGrantVerifiedBadge,
  adminRevokeVerifiedBadge,
  adminUpdateLessonVisibility,
  answerQuizChallengeMessage,
  approveVerificationRequest,
  buildFallbackProfile,
  checkUserIsAdmin,
  createTeachGramDbRecord,
  declineOrCancelFriendRequest,
  deleteLesson,
  deleteTeachGramDbRecord,
  ensureUserRecords,
  fetchAdminMembers,
  fetchAllLessonsForAdmin,
  fetchAllTeachGramDbRecordsForAdmin,
  fetchAllVerificationRequestsForAdmin,
  fetchCommunityEducators,
  fetchCommunityStories,
  fetchLessonComments,
  fetchPublishedLessons,
  fetchTeachGramDbRecords,
  fetchUserBookmarks,
  fetchUserFollowing,
  fetchUserLikedCommunityIds,
  fetchUserQuizProgress,
  fetchUserStudyNotes,
  fetchVerifiedUserIds,
  finishGoogleRedirectSignIn,
  formatAuthError,
  getConversationId,
  grantAdminAccess,
  handleGoogleSignIn,
  incrementTeachGramDbMetric,
  isUserAccountVerified,
  loginWithGoogle,
  markConversationRead,
  publishConceptStory,
  publishLesson,
  registerWithEmail,
  rejectVerificationRequest,
  removeFriendConnection,
  resendVerificationEmail,
  resetDatabaseCollections,
  revokeAdminAccess,
  saveUserQuizProgress,
  saveUserStudyNote,
  sendDirectMessage,
  sendFriendRequest,
  signInWithEmail,
  signInWithGoogleSmart,
  signOutUser,
  submitVerificationPayment,
  subscribeConversations,
  subscribeFriendRequests,
  subscribeFriends,
  subscribeMyVerificationRequest,
  syncProfileToTeachGramDb,
  toggleCommunityLike,
  toggleUserBookmark,
  toggleUserFollow,
  updateEducatorProfile,
  updateTeachGramDbRecord,
  type CreateTeachGramDbInput,
  type NewLessonDraft,
  type SendDirectMessageInput,
} from './services/teachgramDb';
import {
  DISCIPLINES,
  type AdminMemberItem,
  type ConceptDropStory,
  type ConceptStoryDraft,
  type ConversationItem,
  type Discipline,
  type EducatorItem,
  type FriendConnectionItem,
  type FriendRequestItem,
  type LessonCommentItem,
  type LessonItem,
  type LocaleCode,
  type QuizProgressRecord,
  type TeachGramDbRecord,
  type TeachGramRole,
  type VerificationRequestItem,
  type VerificationSubmissionDraft,
} from './types/teachgram';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<EducatorItem | null>(null);

  const [role, setRole] = useState<TeachGramRole>('student');
  const [locale, setLocale] = useState<LocaleCode>('en');
  const [institutionName, setInstitutionName] = useState(
    'TeachGram Open Campus'
  );

  const [activeTab, setActiveTab] = useState<NavTab>('feed');
  const [selectedDiscipline, setSelectedDiscipline] = useState<
    Discipline | 'All'
  >('All');
  const [feedScope, setFeedScope] = useState<'all' | 'following'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [communityLessons, setCommunityLessons] = useState<LessonItem[]>([]);
  const [communityEducators, setCommunityEducators] = useState<EducatorItem[]>(
    []
  );
  const [dbRecords, setDbRecords] = useState<TeachGramDbRecord[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);

  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [starterLikeOffsets, setStarterLikeOffsets] = useState<
    Record<string, number>
  >({});
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [quizProgressMap, setQuizProgressMap] = useState<
    Record<string, QuizProgressRecord>
  >({});
  const [studyNotesMap, setStudyNotesMap] = useState<Record<string, string>>(
    {}
  );
  const [commentsByLesson, setCommentsByLesson] = useState<
    Record<string, LessonCommentItem[]>
  >({});
  const [loadedCommentsIds, setLoadedCommentsIds] = useState<Set<string>>(
    new Set()
  );

  const [viewedStoryIds, setViewedStoryIds] = useState<Set<string>>(new Set());
  const [activeStory, setActiveStory] = useState<ConceptDropStory | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [detailLessonId, setDetailLessonId] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'register'>('signin');
  const [authRefreshTick, setAuthRefreshTick] = useState(0);
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState(false);
  const [adminMembers, setAdminMembers] = useState<AdminMemberItem[]>([]);

  // Friends, Real-Time DMs, Community Stories, Profile Modal & Study Focus
  const [friends, setFriends] = useState<FriendConnectionItem[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequestItem[]>([]);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [communityStories, setCommunityStories] = useState<ConceptDropStory[]>(
    []
  );
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [shareTargetLesson, setShareTargetLesson] = useState<LessonItem | null>(
    null
  );
  const [createStoryOpen, setCreateStoryOpen] = useState(false);
  const [profileModalUid, setProfileModalUid] = useState<string | null>(null);
  const [focusSessionsCompleted, setFocusSessionsCompleted] = useState(0);

  // Verification Payments (2,500 FRW via 0795500613 or 1654972) & Verified Badges
  const [verifiedUserIds, setVerifiedUserIds] = useState<Set<string>>(
    new Set()
  );
  const [myVerificationRequest, setMyVerificationRequest] =
    useState<VerificationRequestItem | null>(null);
  const [adminVerificationRequests, setAdminVerificationRequests] = useState<
    VerificationRequestItem[]
  >([]);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);

  const t = TRANSLATIONS[locale];

  const showNotice = (msg: string) => {
    setNoticeMessage(msg);
    window.setTimeout(() => {
      setNoticeMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Load persisted focus session count per user
  useEffect(() => {
    const key = `teachgram_focus_${user?.uid || 'guest'}`;
    try {
      const saved = window.localStorage.getItem(key);
      setFocusSessionsCompleted(saved ? Math.max(0, Number(saved) || 0) : 0);
    } catch {
      setFocusSessionsCompleted(0);
    }
  }, [user?.uid]);

  // Auth listener + complete any pending Google redirect sign-in on mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });

    finishGoogleRedirectSignIn()
      .then((redirectUser) => {
        if (redirectUser) {
          setAuthError(null);
          showNotice(
            `Signed in as ${redirectUser.displayName || redirectUser.email || 'Educator'}.`
          );
        }
      })
      .catch((err) => {
        const formatted = formatAuthError(err);
        if (!formatted.silent) {
          console.error('Google redirect sign-in error:', formatted.code, err);
          setAuthError(formatted.message);
        }
      });

    return unsubscribe;
  }, []);

  // Load public community lessons, educators, stories & TEACHGRAM-DB records
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    async function loadPublicData() {
      try {
        const [
          lessonsRes,
          educatorsRes,
          ecosystemRes,
          storiesRes,
          verifiedIdsRes,
        ] = await Promise.allSettled([
          fetchPublishedLessons(),
          fetchCommunityEducators(),
          fetchTeachGramDbRecords(user?.uid || null),
          fetchCommunityStories(),
          fetchVerifiedUserIds(),
        ]);
        if (!cancelled) {
          if (lessonsRes.status === 'fulfilled') setCommunityLessons(lessonsRes.value);
          if (educatorsRes.status === 'fulfilled') setCommunityEducators(educatorsRes.value);
          if (ecosystemRes.status === 'fulfilled') setDbRecords(ecosystemRes.value);
          if (storiesRes.status === 'fulfilled') setCommunityStories(storiesRes.value);
          if (verifiedIdsRes.status === 'fulfilled') setVerifiedUserIds(verifiedIdsRes.value);
        }
      } finally {
        if (!cancelled) setLoadingFeed(false);
      }
    }

    loadPublicData();
    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid]);

  // Real-time Firestore listeners for Friends, Requests, DMs & Verification Status
  const activeUid = user?.uid || null;
  useEffect(() => {
    if (!authReady || !activeUid) {
      setFriends([]);
      setFriendRequests([]);
      setConversations([]);
      setActiveConversationId(null);
      setMyVerificationRequest(null);
      setAdminVerificationRequests([]);
      return;
    }

    const ignoreListenerError = () => {
      // Transient permission/sign-out errors are handled safely without uncaught throws
    };
    const unsubFriends = subscribeFriends(activeUid, setFriends, ignoreListenerError);
    const unsubRequests = subscribeFriendRequests(
      activeUid,
      setFriendRequests,
      ignoreListenerError
    );
    const unsubConversations = subscribeConversations(
      activeUid,
      setConversations,
      ignoreListenerError
    );
    const unsubVerification = subscribeMyVerificationRequest(
      activeUid,
      setMyVerificationRequest,
      ignoreListenerError
    );

    return () => {
      unsubFriends();
      unsubRequests();
      unsubConversations();
      unsubVerification();
    };
  }, [authReady, activeUid]);

  // Load user-specific records once authenticated
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setUserProfile(null);
      setBookmarkedIds(new Set());
      setFollowingIds(new Set());
      setQuizProgressMap({});
      setStudyNotesMap({});
      setIsVerifiedAdmin(false);
      setAdminMembers([]);
      return;
    }

    const activeUser = user;
    let cancelled = false;

    async function hydrateUser() {
      // Unverified email/password accounts cannot write to Firestore until verified
      if (!isUserAccountVerified(activeUser)) {
        if (!cancelled) {
          setUserProfile(buildFallbackProfile(activeUser));
          setIsVerifiedAdmin(false);
          setAdminMembers([]);
        }
        return;
      }

      let profile: EducatorItem;
      try {
        profile = await ensureUserRecords(activeUser);
      } catch (err) {
        console.error('Error ensuring user records:', err);
        profile = buildFallbackProfile(activeUser);
      }
      if (cancelled) return;
      setUserProfile(profile);

      const [bookmarksRes, followingRes, quizzesRes, notesRes] =
        await Promise.allSettled([
          fetchUserBookmarks(activeUser.uid),
          fetchUserFollowing(activeUser.uid),
          fetchUserQuizProgress(activeUser.uid),
          fetchUserStudyNotes(activeUser.uid),
        ]);

      if (cancelled) return;
      if (bookmarksRes.status === 'fulfilled') setBookmarkedIds(bookmarksRes.value);
      if (followingRes.status === 'fulfilled') setFollowingIds(followingRes.value);
      if (quizzesRes.status === 'fulfilled') setQuizProgressMap(quizzesRes.value);
      if (notesRes.status === 'fulfilled') setStudyNotesMap(notesRes.value);

      // Sync member profile into TEACHGRAM-DB
      try {
        const syncedDbProfile = await syncProfileToTeachGramDb(
          activeUser,
          profile,
          role,
          institutionName,
          locale
        );
        if (!cancelled) {
          setDbRecords((prev) => {
            const filtered = prev.filter(
              (r) => r.recordId !== syncedDbProfile.recordId
            );
            return [syncedDbProfile, ...filtered];
          });
        }
      } catch (err) {
        console.error('Error syncing profile to TEACHGRAM-DB:', err);
      }

      setCommunityEducators((prev) => {
        const exists = prev.some((e) => e.uid === profile.uid);
        return exists
          ? prev.map((e) => (e.uid === profile.uid ? profile : e))
          : [profile, ...prev];
      });

      // Verify Admin privilege against Firestore rules & load admin registry if authorized
      const adminOk = await checkUserIsAdmin(activeUser);
      if (!cancelled) {
        setIsVerifiedAdmin(adminOk);
        if (adminOk) {
          const [
            adminsRes,
            allAdminRecordsRes,
            allAdminLessonsRes,
            verificationReqsRes,
            verifiedIdsRes,
          ] = await Promise.allSettled([
            fetchAdminMembers(),
            fetchAllTeachGramDbRecordsForAdmin(),
            fetchAllLessonsForAdmin(),
            fetchAllVerificationRequestsForAdmin(),
            fetchVerifiedUserIds(),
          ]);
          if (!cancelled) {
            if (adminsRes.status === 'fulfilled') setAdminMembers(adminsRes.value);
            if (allAdminRecordsRes.status === 'fulfilled') setDbRecords(allAdminRecordsRes.value);
            if (allAdminLessonsRes.status === 'fulfilled') setCommunityLessons(allAdminLessonsRes.value);
            if (verificationReqsRes.status === 'fulfilled') {
              setAdminVerificationRequests(verificationReqsRes.value);
            }
            if (verifiedIdsRes.status === 'fulfilled') setVerifiedUserIds(verifiedIdsRes.value);
          }
        }
      }
    }

    hydrateUser().catch((err) => {
      console.error('Error hydrating user records:', err);
    });

    return () => {
      cancelled = true;
    };
  }, [authReady, user, authRefreshTick]);

  // Sync user's liked state for published community lessons
  useEffect(() => {
    if (!authReady || !activeUid || communityLessons.length === 0) return;
    const ids = communityLessons
      .filter((l) => l.visibility === 'published')
      .map((l) => l.id);
    if (ids.length === 0) return;
    let cancelled = false;

    fetchUserLikedCommunityIds(activeUid, ids)
      .then((communityLiked) => {
        if (cancelled) return;
        setLikedIds((prev) => {
          const next = new Set(prev);
          communityLiked.forEach((id) => next.add(id));
          return next;
        });
      })
      .catch(() => {
        // Ignore transient permission/deletion errors while refreshing feed
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, activeUid, communityLessons]);

  const allLessons = useMemo(() => {
    const starterAdjusted = STARTER_LESSONS.map((lesson) => ({
      ...lesson,
      likesCount: lesson.likesCount + (starterLikeOffsets[lesson.id] || 0),
    }));
    return [...communityLessons, ...starterAdjusted];
  }, [communityLessons, starterLikeOffsets]);

  const allEducators = useMemo(() => {
    const map = new Map<string, EducatorItem>();
    communityEducators.forEach((e) => map.set(e.uid, e));
    STARTER_EDUCATORS.forEach((e) => {
      if (!map.has(e.uid)) map.set(e.uid, e);
    });
    return Array.from(map.values());
  }, [communityEducators]);

  const allDbRecords = useMemo(() => {
    const map = new Map<string, TeachGramDbRecord>();
    dbRecords.forEach((r) => map.set(r.recordId, r));
    STARTER_DB_RECORDS.forEach((r) => {
      if (!map.has(r.recordId)) map.set(r.recordId, r);
    });
    return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [dbRecords]);

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allLessons.filter((lesson) => {
      if (selectedDiscipline !== 'All' && lesson.discipline !== selectedDiscipline) {
        return false;
      }
      if (
        activeTab === 'feed' &&
        feedScope === 'following' &&
        !followingIds.has(lesson.authorId)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        lesson.title.toLowerCase().includes(q) ||
        lesson.caption.toLowerCase().includes(q) ||
        lesson.subtopic.toLowerCase().includes(q) ||
        lesson.authorName.toLowerCase().includes(q) ||
        lesson.authorHandle.toLowerCase().includes(q) ||
        lesson.discipline.toLowerCase().includes(q)
      );
    });
  }, [
    allLessons,
    selectedDiscipline,
    activeTab,
    feedScope,
    followingIds,
    searchQuery,
  ]);

  const detailLesson = useMemo(
    () => allLessons.find((l) => l.id === detailLessonId) || null,
    [allLessons, detailLessonId]
  );

  const allStories = useMemo(
    () => [...communityStories, ...STARTER_STORIES],
    [communityStories]
  );

  const friendIds = useMemo(
    () => new Set(friends.map((f) => f.friendId)),
    [friends]
  );

  const unreadDmCount = useMemo(() => {
    if (!user) return 0;
    return conversations.reduce((total, c) => {
      const unread = c.participantA === user.uid ? c.unreadForA : c.unreadForB;
      return total + unread;
    }, 0);
  }, [conversations, user]);

  const pendingRequestsCount = useMemo(() => {
    if (!user) return 0;
    return friendRequests.filter(
      (r) => r.toUid === user.uid && r.status === 'pending'
    ).length;
  }, [friendRequests, user]);

  const profileModalEducator = useMemo(
    () =>
      profileModalUid
        ? allEducators.find((e) => e.uid === profileModalUid) || null
        : null,
    [allEducators, profileModalUid]
  );

  const profileModalIncomingReq = useMemo(
    () =>
      profileModalUid
        ? friendRequests.find(
            (r) =>
              r.fromUid === profileModalUid &&
              r.toUid === user?.uid &&
              r.status === 'pending'
          )
        : undefined,
    [friendRequests, profileModalUid, user?.uid]
  );

  const profileModalOutgoingReq = useMemo(
    () =>
      profileModalUid
        ? friendRequests.find(
            (r) =>
              r.fromUid === user?.uid &&
              r.toUid === profileModalUid &&
              r.status === 'pending'
          )
        : undefined,
    [friendRequests, profileModalUid, user?.uid]
  );

  const openAuthModal = (mode: 'signin' | 'register' = 'signin') => {
    setAuthError(null);
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setAuthError(null);
    try {
      const cred = await handleGoogleSignIn(auth, setAuthError);
      if (cred?.user) {
        setAuthError(null);
        showNotice(
          `Signed in as ${cred.user.displayName || cred.user.email || 'Educator'}.`
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleSignInFromModal = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setAuthError(null);
    try {
      const signedInUser = await signInWithGoogleSmart();
      if (!signedInUser) {
        showNotice('Popup was blocked by your browser. Redirecting to Google sign-in...');
        return;
      }
      setAuthError(null);
      showNotice(
        `Signed in as ${signedInUser.displayName || signedInUser.email || 'Educator'}.`
      );
    } catch (err) {
      const formatted = formatAuthError(err);
      if (formatted.silent) {
        return;
      }
      console.error('Google sign-in error:', formatted.code, err);
      throw err;
    } finally {
      setSigningIn(false);
    }
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    setAuthError(null);
    await signInWithEmail(email, password);
    showNotice(`Signed in as ${email}.`);
  };

  const handleEmailRegister = async (
    email: string,
    password: string,
    displayName?: string,
    phone?: string
  ) => {
    setAuthError(null);
    await registerWithEmail(email, password, displayName, phone);
    showNotice(`Account created for ${email}. Please verify your email inbox.`);
  };

  const handleResendVerification = async () => {
    if (!user) return;
    try {
      await resendVerificationEmail(user);
      showNotice(`Verification email sent to ${user.email}.`);
    } catch (err) {
      const formatted = formatAuthError(err);
      setAuthError(formatted.message || 'Unable to send verification email right now.');
    }
  };

  const handleRefreshAuth = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setUser(refreshed);
    setAuthRefreshTick((n) => n + 1);
    if (refreshed.emailVerified) {
      const adminOk = await checkUserIsAdmin(refreshed);
      setIsVerifiedAdmin(adminOk);
      if (adminOk) {
        const [
          adminsList,
          allAdminRecords,
          allAdminLessons,
          verificationReqs,
          verifiedIdsData,
        ] = await Promise.all([
          fetchAdminMembers(),
          fetchAllTeachGramDbRecordsForAdmin(),
          fetchAllLessonsForAdmin(),
          fetchAllVerificationRequestsForAdmin(),
          fetchVerifiedUserIds(),
        ]);
        setAdminMembers(adminsList);
        setDbRecords(allAdminRecords);
        setCommunityLessons(allAdminLessons);
        setAdminVerificationRequests(verificationReqs);
        setVerifiedUserIds(verifiedIdsData);
        showNotice('Email verified. Full admin controls unlocked.');
        return;
      }
      showNotice('Email verified! Your TeachGram account is ready.');
      return;
    }
    showNotice('Email is not verified yet. Check your inbox and click the link.');
  };

  const handleSignOut = async () => {
    setAuthError(null);
    await signOutUser();
    showNotice('Signed out of TeachGram.');
  };

  const handleRoleChange = (nextRole: TeachGramRole) => {
    setRole(nextRole);
    if (user && userProfile) {
      syncProfileToTeachGramDb(
        user,
        userProfile,
        nextRole,
        institutionName,
        locale
      ).catch(() => {});
    }
  };

  const handleLocaleChange = (nextLocale: LocaleCode) => {
    setLocale(nextLocale);
    if (user && userProfile) {
      syncProfileToTeachGramDb(
        user,
        userProfile,
        role,
        institutionName,
        nextLocale
      ).catch(() => {});
    }
  };

  const handleOpenStory = (story: ConceptDropStory) => {
    setActiveStory(story);
    setViewedStoryIds((prev) => new Set(prev).add(story.id));
  };

  const handleToggleLike = async (lesson: LessonItem) => {
    const currentlyLiked = likedIds.has(lesson.id);

    if (lesson.source === 'starter') {
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (currentlyLiked) next.delete(lesson.id);
        else next.add(lesson.id);
        return next;
      });
      setStarterLikeOffsets((prev) => ({
        ...prev,
        [lesson.id]: (prev[lesson.id] || 0) + (currentlyLiked ? -1 : 1),
      }));
      return;
    }

    if (!user) {
      showNotice('Sign in with Google to appreciate community lessons.');
      return;
    }

    setLikedIds((prev) => {
      const next = new Set(prev);
      if (currentlyLiked) next.delete(lesson.id);
      else next.add(lesson.id);
      return next;
    });
    setCommunityLessons((prev) =>
      prev.map((l) =>
        l.id === lesson.id
          ? {
              ...l,
              likesCount: Math.max(
                0,
                l.likesCount + (currentlyLiked ? -1 : 1)
              ),
            }
          : l
      )
    );

    try {
      await toggleCommunityLike(
        user,
        lesson.id,
        currentlyLiked,
        lesson.likesCount
      );
    } catch (err) {
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (currentlyLiked) next.add(lesson.id);
        else next.delete(lesson.id);
        return next;
      });
      setCommunityLessons((prev) =>
        prev.map((l) =>
          l.id === lesson.id ? { ...l, likesCount: lesson.likesCount } : l
        )
      );
      throw err;
    }
  };

  const handleToggleBookmark = async (lesson: LessonItem) => {
    const currentlyBookmarked = bookmarkedIds.has(lesson.id);
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (currentlyBookmarked) next.delete(lesson.id);
      else next.add(lesson.id);
      return next;
    });

    if (!user) {
      showNotice(
        currentlyBookmarked
          ? 'Removed from session Study Deck. Sign in to save permanently.'
          : 'Saved for this session. Sign in with Google to sync your Study Deck.'
      );
      return;
    }

    await toggleUserBookmark(user.uid, lesson, currentlyBookmarked);
  };

  const handleToggleFollow = async (
    educatorId: string,
    educatorName: string
  ) => {
    const currentlyFollowing = followingIds.has(educatorId);
    setFollowingIds((prev) => {
      const next = new Set(prev);
      if (currentlyFollowing) next.delete(educatorId);
      else next.add(educatorId);
      return next;
    });

    if (!user) {
      showNotice(
        currentlyFollowing
          ? `Unfollowed ${educatorName} for this session.`
          : `Following ${educatorName}. Sign in to keep your following list.`
      );
      return;
    }

    await toggleUserFollow(user.uid, educatorId, educatorName, currentlyFollowing);
  };

  const handleAnswerQuiz = async (lesson: LessonItem, optionIndex: number) => {
    const isCorrect = optionIndex === lesson.quizCorrectIndex;
    const record: QuizProgressRecord = {
      lessonId: lesson.id,
      selectedOptionIndex: optionIndex,
      isCorrect,
    };
    setQuizProgressMap((prev) => ({
      ...prev,
      [lesson.id]: record,
    }));

    if (user) {
      await saveUserQuizProgress(user.uid, lesson.id, optionIndex, isCorrect);
    }
  };

  const handleOpenComments = async (lesson: LessonItem) => {
    if (lesson.source !== 'community' || loadedCommentsIds.has(lesson.id)) {
      return;
    }
    const fetched = await fetchLessonComments(lesson.id);
    setCommentsByLesson((prev) => ({
      ...prev,
      [lesson.id]: fetched,
    }));
    setLoadedCommentsIds((prev) => new Set(prev).add(lesson.id));
  };

  const handleSubmitComment = async (lesson: LessonItem, body: string) => {
    if (!user || !userProfile) {
      showNotice('Sign in with Google to post a comment.');
      return;
    }
    const created = await addLessonComment(user, userProfile, lesson.id, body);
    setCommentsByLesson((prev) => ({
      ...prev,
      [lesson.id]: [...(prev[lesson.id] || []), created],
    }));
    setLoadedCommentsIds((prev) => new Set(prev).add(lesson.id));
  };

  const handleSaveStudyNote = async (lessonId: string, note: string) => {
    if (!user) {
      setStudyNotesMap((prev) => {
        const next = { ...prev };
        if (note.trim()) next[lessonId] = note.trim();
        else delete next[lessonId];
        return next;
      });
      showNotice('Saved note for this session. Sign in to sync across devices.');
      return;
    }
    const saved = await saveUserStudyNote(user.uid, lessonId, note);
    setStudyNotesMap((prev) => {
      const next = { ...prev };
      if (saved) next[lessonId] = saved;
      else delete next[lessonId];
      return next;
    });
  };

  const handlePublishLesson = async (draft: NewLessonDraft) => {
    if (!user || !userProfile) return;
    const created = await publishLesson(
      user,
      userProfile,
      draft,
      role,
      institutionName,
      locale
    );
    setCommunityLessons((prev) => [created, ...prev]);
    setUserProfile((prev) =>
      prev ? { ...prev, lessonsCount: prev.lessonsCount + 1 } : prev
    );
    setActiveTab('feed');
    setSelectedDiscipline('All');
    setFeedScope('all');
    showNotice('Micro-lesson published to TeachGram and TEACHGRAM-DB.');
  };

  const handleDeleteLesson = async (lesson: LessonItem) => {
    if (!user || !userProfile || lesson.source !== 'community') return;
    await deleteLesson(user, lesson.id, userProfile.lessonsCount);
    setCommunityLessons((prev) => prev.filter((l) => l.id !== lesson.id));
    setDbRecords((prev) => prev.filter((r) => r.recordId !== lesson.id));
    setUserProfile((prev) =>
      prev
        ? { ...prev, lessonsCount: Math.max(0, prev.lessonsCount - 1) }
        : prev
    );
    if (detailLessonId === lesson.id) {
      setDetailLessonId(null);
    }
    showNotice('Lesson deleted.');
  };

  const handleCreateDbRecord = async (input: CreateTeachGramDbInput) => {
    if (!user || !userProfile) {
      showNotice('Sign in with Google to save records to TEACHGRAM-DB.');
      return;
    }
    const created = await createTeachGramDbRecord(
      user,
      userProfile,
      role,
      institutionName,
      locale,
      input
    );
    setDbRecords((prev) => [created, ...prev]);
    showNotice('Saved record to TEACHGRAM-DB.');
  };

  const handleCompleteCourse = async (course: TeachGramDbRecord) => {
    if (!user || course.isStarter) {
      setDbRecords((prev) => {
        const exists = prev.some((r) => r.recordId === course.recordId);
        if (exists) {
          return prev.map((r) =>
            r.recordId === course.recordId
              ? {
                  ...r,
                  metrics: {
                    ...r.metrics,
                    completions: r.metrics.completions + 1,
                  },
                }
              : r
          );
        }
        return [
          {
            ...course,
            metrics: {
              ...course.metrics,
              completions: course.metrics.completions + 1,
            },
          },
          ...prev,
        ];
      });
      showNotice(`Marked module completed for "${course.title}".`);
      return;
    }
    try {
      const nextMetrics = await incrementTeachGramDbMetric(course, 'completions');
      setDbRecords((prev) =>
        prev.map((r) =>
          r.recordId === course.recordId ? { ...r, metrics: nextMetrics } : r
        )
      );
      showNotice('Course progress updated in TEACHGRAM-DB.');
    } catch (err) {
      console.error('Failed updating course progress:', err);
      showNotice(
        'Could not save course progress to Firestore. Please verify your account email or refresh and try again.'
      );
    }
  };

  const handleCheckInSession = async (session: TeachGramDbRecord) => {
    if (!user || session.isStarter) {
      showNotice(`Checked in to "${session.title}".`);
      return;
    }
    try {
      const nextMetrics = await incrementTeachGramDbMetric(session, 'completions');
      setDbRecords((prev) =>
        prev.map((r) =>
          r.recordId === session.recordId ? { ...r, metrics: nextMetrics } : r
        )
      );
      showNotice('Classroom attendance recorded in TEACHGRAM-DB.');
    } catch (err) {
      console.error('Failed recording classroom check-in:', err);
      showNotice(
        'Could not save attendance to Firestore. Please refresh and try again.'
      );
    }
  };

  const handleGradeSubmission = async (
    submission: TeachGramDbRecord,
    score: number,
    feedback: string
  ) => {
    const nextMetrics = { ...submission.metrics, score };
    const nextDetails = { ...submission.details, gradeFeedback: feedback };
    await updateTeachGramDbRecord(submission.recordId, {
      status: 'graded',
      metrics: nextMetrics,
      details: nextDetails,
    });
    setDbRecords((prev) =>
      prev.map((r) =>
        r.recordId === submission.recordId
          ? { ...r, status: 'graded', metrics: nextMetrics, details: nextDetails }
          : r
      )
    );
    showNotice('Grade saved to TEACHGRAM-DB.');
  };

  const handleReportLesson = async (lesson: LessonItem) => {
    if (!user || !userProfile) {
      showNotice('Sign in with Google to submit a moderation report.');
      return;
    }
    await handleCreateDbRecord({
      recordType: 'moderation_report',
      discipline: lesson.discipline,
      title: `Content Report: ${lesson.title.slice(0, 90)}`,
      summary: `User flagged lesson ${lesson.id} by @${lesson.authorHandle} for moderation review.`,
      visibility: 'public',
      status: 'open',
      tags: ['moderation', 'lesson-report'],
      details: {
        targetId: lesson.id,
      },
    });
  };

  const handleResolveReport = async (report: TeachGramDbRecord) => {
    await updateTeachGramDbRecord(report.recordId, { status: 'resolved' });
    setDbRecords((prev) =>
      prev.map((r) =>
        r.recordId === report.recordId ? { ...r, status: 'resolved' } : r
      )
    );
    showNotice('Moderation report marked resolved.');
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    handle: string;
    discipline: Discipline;
    bio: string;
  }) => {
    if (!user || !userProfile) return;
    const updated = await updateEducatorProfile(
      user.uid,
      updates,
      userProfile.lessonsCount
    );
    setUserProfile(updated);
    setCommunityEducators((prev) =>
      prev.map((e) => (e.uid === updated.uid ? updated : e))
    );
    await syncProfileToTeachGramDb(
      user,
      updated,
      role,
      institutionName,
      locale
    );
    showNotice('Profile & TEACHGRAM-DB directory record updated.');
  };

  const handleRefreshAdminData = async () => {
    if (isVerifiedAdmin) {
      const [
        adminsList,
        allAdminRecords,
        allAdminLessons,
        eduList,
        verificationReqs,
        verifiedIdsData,
      ] = await Promise.all([
        fetchAdminMembers(),
        fetchAllTeachGramDbRecordsForAdmin(),
        fetchAllLessonsForAdmin(),
        fetchCommunityEducators(),
        fetchAllVerificationRequestsForAdmin(),
        fetchVerifiedUserIds(),
      ]);
      setAdminMembers(adminsList);
      setDbRecords(allAdminRecords);
      setCommunityLessons(allAdminLessons);
      setCommunityEducators(eduList);
      setAdminVerificationRequests(verificationReqs);
      setVerifiedUserIds(verifiedIdsData);
      showNotice('Admin data refreshed from Firestore.');
      return;
    }
    const [lessonsData, educatorsData, ecosystemData, verifiedIdsData] =
      await Promise.all([
        fetchPublishedLessons(),
        fetchCommunityEducators(),
        fetchTeachGramDbRecords(user?.uid || null),
        fetchVerifiedUserIds(),
      ]);
    setCommunityLessons(lessonsData);
    setCommunityEducators(educatorsData);
    setDbRecords(ecosystemData);
    setVerifiedUserIds(verifiedIdsData);
    showNotice('Public data refreshed from Firestore.');
  };

  const handleResetDatabase = async (onProgress: (status: string) => void) => {
    if (!isVerifiedAdmin) {
      throw new Error('Verified administrator session required.');
    }
    const summary = await resetDatabaseCollections(onProgress);
    setCommunityLessons([]);
    setCommunityEducators([]);
    setDbRecords([]);
    setCommunityStories([]);
    setConversations([]);
    setFriendRequests([]);
    setFriends([]);
    setVerifiedUserIds(new Set());
    setAdminVerificationRequests([]);
    setBookmarkedIds(new Set());
    setFollowingIds(new Set());
    setLikedIds(new Set());
    setQuizProgressMap({});
    setStudyNotesMap({});
    showNotice(
      `Database reset complete (${summary.totalDeleted} documents deleted).`
    );
    return summary;
  };

  const handleAdminUpdateDbRecord = async (
    recordId: string,
    patch: Partial<
      Pick<
        TeachGramDbRecord,
        'status' | 'visibility' | 'ownerRole' | 'institutionName'
      >
    >
  ) => {
    await updateTeachGramDbRecord(recordId, patch);
    setDbRecords((prev) =>
      prev.map((r) => (r.recordId === recordId ? { ...r, ...patch } : r))
    );
    showNotice('TEACHGRAM-DB record updated.');
  };

  const handleAdminDeleteDbRecord = async (recordId: string) => {
    await deleteTeachGramDbRecord(recordId);
    setDbRecords((prev) => prev.filter((r) => r.recordId !== recordId));
    showNotice('TEACHGRAM-DB record deleted.');
  };

  const handleAdminToggleLessonVisibility = async (lesson: LessonItem) => {
    const nextVis = lesson.visibility === 'published' ? 'draft' : 'published';
    await adminUpdateLessonVisibility(lesson.id, nextVis);
    setCommunityLessons((prev) =>
      prev.map((l) => (l.id === lesson.id ? { ...l, visibility: nextVis } : l))
    );
    showNotice(
      nextVis === 'published' ? 'Lesson published.' : 'Lesson moved to draft.'
    );
  };

  const handleAdminDeleteLesson = async (lesson: LessonItem) => {
    await adminDeleteLesson(lesson.id);
    setCommunityLessons((prev) => prev.filter((l) => l.id !== lesson.id));
    setDbRecords((prev) => prev.filter((r) => r.recordId !== lesson.id));
    if (detailLessonId === lesson.id) {
      setDetailLessonId(null);
    }
    showNotice('Lesson removed by admin.');
  };

  const handleGrantAdmin = async (target: {
    uid: string;
    email: string;
    displayName: string;
  }) => {
    if (!user) return;
    const created = await grantAdminAccess(user, target);
    setAdminMembers((prev) => {
      const rest = prev.filter((m) => m.uid !== created.uid);
      return [created, ...rest];
    });
    showNotice(`Admin access granted to ${created.email}.`);
  };

  const handleRevokeAdmin = async (uid: string) => {
    await revokeAdminAccess(uid);
    setAdminMembers((prev) => prev.filter((m) => m.uid !== uid));
    showNotice('Admin access revoked.');
  };

  const handleSubmitVerificationPayment = async (
    draft: VerificationSubmissionDraft,
    isResubmit: boolean
  ) => {
    if (!user || !userProfile) {
      showNotice('Sign in to submit your 2,500 FRW verification payment.');
      return;
    }
    const saved = await submitVerificationPayment(
      user,
      userProfile,
      draft,
      isResubmit
    );
    setMyVerificationRequest(saved);
    showNotice(
      '2,500 FRW payment proof submitted! An admin will confirm your badge shortly.'
    );
  };

  const handleApproveVerification = async (
    req: VerificationRequestItem,
    adminNote?: string
  ) => {
    if (!user) return;
    await approveVerificationRequest(user, req, adminNote);
    setAdminVerificationRequests((prev) =>
      prev.map((item) =>
        item.userId === req.userId
          ? {
              ...item,
              status: 'approved',
              adminNote: adminNote || 'Payment of 2,500 FRW verified.',
              updatedAtMs: Date.now(),
            }
          : item
      )
    );
    setVerifiedUserIds((prev) => {
      const next = new Set(prev);
      next.add(req.userId);
      return next;
    });
    showNotice(`Verified badge activated for @${req.userHandle}.`);
  };

  const handleRejectVerification = async (
    req: VerificationRequestItem,
    adminNote?: string
  ) => {
    await rejectVerificationRequest(req, adminNote);
    setAdminVerificationRequests((prev) =>
      prev.map((item) =>
        item.userId === req.userId
          ? {
              ...item,
              status: 'rejected',
              adminNote:
                adminNote ||
                'Payment reference not confirmed yet. Please check and resubmit.',
              updatedAtMs: Date.now(),
            }
          : item
      )
    );
    setVerifiedUserIds((prev) => {
      const next = new Set(prev);
      next.delete(req.userId);
      return next;
    });
    showNotice(`Marked @${req.userHandle} payment proof for resubmission.`);
  };

  const handleGrantVerifiedBadge = async (target: {
    uid: string;
    handle: string;
  }) => {
    if (!user) return;
    await adminGrantVerifiedBadge(user, target);
    setVerifiedUserIds((prev) => {
      const next = new Set(prev);
      next.add(target.uid);
      return next;
    });
    showNotice(`Verified badge granted to @${target.handle}.`);
  };

  const handleRevokeVerifiedBadge = async (uid: string) => {
    await adminRevokeVerifiedBadge(uid);
    setVerifiedUserIds((prev) => {
      const next = new Set(prev);
      next.delete(uid);
      return next;
    });
    showNotice('Verified badge removed.');
  };

  const getCommentsForLesson = (lesson: LessonItem): LessonCommentItem[] => {
    if (lesson.source === 'starter') {
      return lesson.starterComments || [];
    }
    return commentsByLesson[lesson.id] || [];
  };

  const checksPassedCount = Object.values(quizProgressMap).filter(
    (r) => r.isCorrect
  ).length;

  const handleSendFriendRequest = async (target: EducatorItem) => {
    if (!user || !userProfile) {
      showNotice('Sign in to send friend requests.');
      return;
    }
    await sendFriendRequest(user, userProfile, target);
    showNotice(`Friend request sent to ${target.displayName}.`);
  };

  const handleAcceptFriendRequest = async (req: FriendRequestItem) => {
    if (!user || !userProfile) return;
    await acceptFriendRequest(user, userProfile, req);
    showNotice(`You and ${req.fromName} are now study friends!`);
  };

  const handleDeclineOrCancelRequest = async (requestId: string) => {
    await declineOrCancelFriendRequest(requestId);
    showNotice('Friend request updated.');
  };

  const handleRemoveFriend = async (friendUid: string) => {
    if (!user) return;
    await removeFriendConnection(user.uid, friendUid);
    showNotice('Friend removed.');
  };

  const handleSendMessage = async (
    recipient: {
      uid: string;
      displayName: string;
      handle: string;
      avatarInitials: string;
    },
    input: SendDirectMessageInput
  ) => {
    if (!user || !userProfile) {
      showNotice('Sign in to send direct messages.');
      return;
    }
    return sendDirectMessage(user, userProfile, recipient, input);
  };

  const handleMarkConversationRead = useCallback(
    (conv: ConversationItem) => {
      if (!user) return;
      markConversationRead(conv, user.uid).catch((err) => {
        console.error('Failed marking conversation read:', err);
      });
    },
    [user]
  );

  const handleAnswerQuizChallenge = async (
    conversationId: string,
    messageId: string,
    resultText: string
  ) => {
    await answerQuizChallengeMessage(conversationId, messageId, resultText);
    showNotice('Quiz Duel answer sent in chat!');
  };

  const handleOpenMessageWith = (member: {
    uid: string;
    displayName: string;
    handle: string;
    avatarInitials: string;
  }) => {
    if (!user) {
      showNotice('Sign in to open direct messages.');
      return;
    }
    const cid = getConversationId(user.uid, member.uid);
    setActiveConversationId(cid);
    setActiveTab('messages');
  };

  const handleRefreshUsers = useCallback(async () => {
    try {
      const [educatorsData, verifiedIdsData] = await Promise.all([
        fetchCommunityEducators(),
        fetchVerifiedUserIds(),
      ]);
      setCommunityEducators(educatorsData);
      setVerifiedUserIds(verifiedIdsData);
    } catch (err) {
      console.error('Failed refreshing registered users:', err);
    }
  }, []);

  const handlePublishStory = async (draft: ConceptStoryDraft) => {
    if (!user || !userProfile) return;
    const created = await publishConceptStory(user, userProfile, draft);
    setCommunityStories((prev) => [created, ...prev]);
    showNotice('Concept Drop shared to Stories!');
  };

  const handleCopyLessonSummary = (lesson: LessonItem) => {
    const summary = `${lesson.title} (${lesson.discipline}) by @${lesson.authorHandle} — TeachGram`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(summary).catch(() => {});
    }
    showNotice('Lesson summary copied to clipboard.');
  };

  const handleCompleteFocusSession = useCallback(() => {
    setFocusSessionsCompleted((prev) => {
      const next = prev + 1;
      try {
        window.localStorage.setItem(
          `teachgram_focus_${user?.uid || 'guest'}`,
          String(next)
        );
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
    showNotice('Focus session complete! +20 Mastery XP earned.');
  }, [user?.uid]);

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <InstagramSidebar
        activeTab={activeTab}
        t={t}
        locale={locale}
        userInitials={userProfile?.avatarInitials || null}
        userName={userProfile?.displayName || null}
        unreadDmCount={unreadDmCount}
        pendingRequestsCount={pendingRequestsCount}
        onSelectTab={setActiveTab}
        onOpenComposer={() => setComposerOpen(true)}
        onChangeLocale={handleLocaleChange}
      />

      {noticeMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 md:bottom-5 right-5 z-40 max-w-sm bg-neutral-900 text-white text-xs px-4 py-3 rounded-lg shadow-lg border border-neutral-700"
        >
          {noticeMessage}
        </div>
      )}

      <main className="md:pl-[76px] xl:pl-[244px] pb-16 md:pb-8 min-h-screen">
        {authError && (
          <div
            role="alert"
            className="mx-3 sm:mx-4 mt-3 max-w-[935px] md:mx-auto border border-red-200 bg-red-50 text-red-800 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <span className="font-medium leading-relaxed">{authError}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="px-3 py-1.5 font-semibold bg-red-600 hover:bg-red-700 text-white rounded-md cursor-pointer disabled:opacity-50"
              >
                {signingIn ? 'Opening...' : 'Retry Google'}
              </button>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                className="px-2 py-1.5 font-semibold text-red-700 hover:text-red-900 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {user && !isUserAccountVerified(user) && (
          <div className="mx-3 sm:mx-4 mt-3 max-w-[935px] md:mx-auto border border-amber-200 bg-amber-50 text-amber-900 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span>
              Signed in as <strong>{user.email}</strong>. Please verify your email
              address to save lessons, send messages, or unlock admin controls.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResendVerification}
                className="px-3 py-1.5 font-semibold bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded-md cursor-pointer"
              >
                Resend email
              </button>
              <button
                type="button"
                onClick={handleRefreshAuth}
                className="px-3 py-1.5 font-semibold bg-amber-700 hover:bg-amber-800 text-white rounded-md cursor-pointer"
              >
                I verified — Refresh
              </button>
            </div>
          </div>
        )}

        {activeTab === 'feed' && (
          <div className="max-w-[970px] mx-auto flex justify-center gap-12 pt-4 sm:pt-7 px-3 sm:px-4">
            {/* Center Instagram Feed Column */}
            <div className="w-full max-w-[470px] min-w-0 space-y-4">
              <StoriesStrip
                stories={allStories}
                viewedStoryIds={viewedStoryIds}
                userInitials={userProfile?.avatarInitials || null}
                onOpenStory={handleOpenStory}
                onCreateStory={() => setCreateStoryOpen(true)}
              />

              {/* Subtle Feed Filter Bar */}
              <div className="flex items-center justify-between gap-3 px-1 pb-1 border-b border-neutral-100">
                <div className="flex items-center gap-4 text-xs">
                  <button
                    type="button"
                    onClick={() => setFeedScope('all')}
                    className={`pb-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      feedScope === 'all'
                        ? 'border-neutral-900 font-semibold text-neutral-900'
                        : 'border-transparent text-neutral-500 hover:text-neutral-900'
                    }`}
                  >
                    {t.curatedAndCommunity}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedScope('following')}
                    className={`pb-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      feedScope === 'following'
                        ? 'border-neutral-900 font-semibold text-neutral-900'
                        : 'border-transparent text-neutral-500 hover:text-neutral-900'
                    }`}
                  >
                    {t.following} ({followingIds.size})
                  </button>
                </div>

                <div className="flex items-center gap-2 pb-1.5">
                  <select
                    aria-label={t.disciplines}
                    value={selectedDiscipline}
                    onChange={(e) =>
                      setSelectedDiscipline(e.target.value as Discipline | 'All')
                    }
                    className="text-xs text-neutral-600 bg-neutral-100 hover:bg-neutral-200 rounded-md px-2 py-1 focus:outline-none cursor-pointer"
                  >
                    <option value="All">{t.allDisciplines}</option>
                    {DISCIPLINES.map((discipline) => (
                      <option key={discipline} value={discipline}>
                        {discipline}
                      </option>
                    ))}
                  </select>
                  {(selectedDiscipline !== 'All' || searchQuery.trim()) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDiscipline('All');
                        setSearchQuery('');
                      }}
                      className="text-xs font-semibold text-blue-500 hover:text-blue-700 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {loadingFeed ? (
                <div className="py-12 text-center text-sm text-neutral-500">
                  Loading TeachGram feed...
                </div>
              ) : filteredLessons.length === 0 ? (
                <div className="border border-neutral-200 rounded-lg p-10 text-center space-y-3">
                  <h2 className="font-display text-lg font-semibold text-neutral-900">
                    {feedScope === 'following'
                      ? 'No lessons from followed educators yet'
                      : 'No lessons match your current filter'}
                  </h2>
                  <p className="text-sm text-neutral-500 max-w-md mx-auto">
                    {feedScope === 'following'
                      ? 'Follow educators in the feed or Suggested list to customize your stream.'
                      : 'Switch back to All Disciplines or clear your search filter.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedScope('all');
                      setSelectedDiscipline('All');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
                  >
                    Show All Lessons
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {filteredLessons.map((lesson) => (
                    <LessonCard
                      key={lesson.id}
                      lesson={lesson}
                      currentUserId={user?.uid || null}
                      isAuthorVerified={verifiedUserIds.has(lesson.authorId)}
                      isLiked={likedIds.has(lesson.id)}
                      isBookmarked={bookmarkedIds.has(lesson.id)}
                      isFollowingAuthor={followingIds.has(lesson.authorId)}
                      quizProgress={quizProgressMap[lesson.id]}
                      studyNote={studyNotesMap[lesson.id] || ''}
                      comments={getCommentsForLesson(lesson)}
                      commentsLoaded={loadedCommentsIds.has(lesson.id)}
                      onToggleLike={handleToggleLike}
                      onToggleBookmark={handleToggleBookmark}
                      onToggleFollow={handleToggleFollow}
                      onAnswerQuiz={handleAnswerQuiz}
                      onOpenComments={handleOpenComments}
                      onSubmitComment={handleSubmitComment}
                      onSaveStudyNote={handleSaveStudyNote}
                      onDeleteLesson={handleDeleteLesson}
                      onReportLesson={handleReportLesson}
                      onShareLesson={setShareTargetLesson}
                      onOpenAuthorProfile={setProfileModalUid}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Right Instagram Suggestions Rail */}
            <aside className="hidden lg:block w-[319px] shrink-0 pt-2 space-y-6">
              {/* Current Account Row */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('educators')}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-full bg-neutral-900 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
                      {userProfile?.avatarInitials || 'TG'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-sm font-semibold text-neutral-900 truncate">
                        <span className="truncate">
                          {userProfile ? `@${userProfile.handle}` : 'teachgram_guest'}
                        </span>
                        {user && verifiedUserIds.has(user.uid) && (
                          <VerifiedBadge />
                        )}
                      </div>
                      <div className="text-xs text-neutral-500 truncate">
                        {userProfile ? userProfile.displayName : 'Sign in to save & publish'}
                      </div>
                    </div>
                  </button>

                  {user ? (
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="text-xs font-semibold text-blue-500 hover:text-neutral-900 shrink-0 cursor-pointer"
                    >
                      {t.signOut}
                    </button>
                  ) : (
                    <div className="flex flex-col items-end gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openAuthModal('signin')}
                        disabled={!authReady || signingIn}
                        className="text-xs font-semibold text-blue-500 hover:text-blue-700 disabled:opacity-50 cursor-pointer"
                      >
                        {signingIn ? 'Signing in...' : 'Sign in'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openAuthModal('register')}
                        disabled={!authReady || signingIn}
                        className="text-[11px] font-medium text-neutral-500 hover:text-neutral-900 disabled:opacity-50 cursor-pointer"
                      >
                        Create account
                      </button>
                    </div>
                  )}
                </div>

                {(!user || !verifiedUserIds.has(user.uid)) && (
                  <button
                    type="button"
                    onClick={() => setVerificationModalOpen(true)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-50 text-xs transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
                      <VerifiedBadge />
                      <span>
                        {myVerificationRequest?.status === 'pending'
                          ? 'Verification Pending'
                          : 'Get Verified'}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-blue-600 tabular-nums">
                      2,500 FRW
                    </span>
                  </button>
                )}
              </div>

              {/* Suggested Educators */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-neutral-500">
                    Suggested for you
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('educators')}
                    className="font-semibold text-neutral-900 hover:text-neutral-500 cursor-pointer"
                  >
                    See All
                  </button>
                </div>

                <ul className="space-y-3">
                  {allEducators
                    .filter((edu) => edu.uid !== user?.uid)
                    .slice(0, 5)
                    .map((edu) => {
                      const isFollowing = followingIds.has(edu.uid);
                      return (
                        <li
                          key={edu.uid}
                          className="flex items-center justify-between gap-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => setProfileModalUid(edu.uid)}
                            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                          >
                            <div className="w-9 h-9 rounded-full bg-neutral-900 text-white font-display text-xs font-semibold flex items-center justify-center shrink-0">
                              {edu.avatarInitials}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1 text-xs font-semibold text-neutral-900 truncate">
                                <span className="truncate">{edu.handle}</span>
                                {verifiedUserIds.has(edu.uid) && (
                                  <VerifiedBadge className="w-3 h-3" />
                                )}
                              </div>
                              <div className="text-[11px] text-neutral-500 truncate">
                                {edu.discipline}
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleFollow(edu.uid, edu.displayName)
                            }
                            className={`text-xs font-semibold shrink-0 cursor-pointer ${
                              isFollowing
                                ? 'text-neutral-500 hover:text-neutral-900'
                                : 'text-blue-500 hover:text-blue-700'
                            }`}
                          >
                            {isFollowing ? 'Following' : 'Follow'}
                          </button>
                        </li>
                      );
                    })}
                </ul>
              </div>

              {/* Unique TeachGram Study Focus Mode & Mastery XP */}
              <StudyPulseCard
                checksPassedCount={checksPassedCount}
                friendsCount={friends.length}
                focusSessionsCompleted={focusSessionsCompleted}
                onCompleteFocusSession={handleCompleteFocusSession}
              />

              {/* Compact Study Progress */}
              <div className="pt-4 border-t border-neutral-100 space-y-2 text-xs">
                <div className="flex items-center justify-between text-neutral-500">
                  <span>{t.studyProgress}</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('saved')}
                    className="font-semibold text-blue-500 hover:text-blue-700 cursor-pointer"
                  >
                    {t.savedDeck} ({bookmarkedIds.size})
                  </button>
                </div>
                <div className="flex items-center justify-between text-neutral-700 tabular-nums">
                  <span>{t.checksPassed}</span>
                  <span className="font-semibold">
                    {checksPassedCount} / {allLessons.length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-neutral-700 tabular-nums">
                  <span>{t.studyNotes}</span>
                  <span className="font-semibold">
                    {Object.keys(studyNotesMap).length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-neutral-700 tabular-nums">
                  <span>Study Friends</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('friends')}
                    className="font-semibold text-blue-500 hover:text-blue-700 cursor-pointer"
                  >
                    {friends.length}
                  </button>
                </div>
              </div>

              {/* Quiet Instagram-style Footer */}
              <footer className="pt-2 space-y-2 text-[11px] text-neutral-400 leading-relaxed">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('courses')}
                    className="hover:underline cursor-pointer"
                  >
                    {t.navCourses}
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('classrooms')}
                    className="hover:underline cursor-pointer"
                  >
                    {t.navClassrooms}
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ai-tutor')}
                    className="hover:underline cursor-pointer"
                  >
                    {t.navAiTutor}
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('educators')}
                    className="hover:underline cursor-pointer"
                  >
                    Portal
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('admin')}
                    className="hover:underline cursor-pointer"
                  >
                    {t.navAdmin}
                  </button>
                </div>
                <p className="uppercase tracking-wide">
                  {institutionName} · {locale.toUpperCase()}
                </p>
              </footer>
            </aside>
          </div>
        )}

        {activeTab !== 'feed' && (
          <div className="max-w-[935px] mx-auto px-4 py-6 sm:py-8">
            {activeTab === 'courses' && (
              <CoursesView
                t={t}
                records={allDbRecords}
                currentUserId={user?.uid || null}
                role={role}
                onRequestSignIn={() => openAuthModal('signin')}
                onCreateRecord={handleCreateDbRecord}
                onCompleteCourse={handleCompleteCourse}
                onGradeSubmission={handleGradeSubmission}
              />
            )}

            {activeTab === 'classrooms' && (
              <ClassroomsView
                t={t}
                records={allDbRecords}
                currentUserId={user?.uid || null}
                role={role}
                onRequestSignIn={() => openAuthModal('signin')}
                onCreateRecord={handleCreateDbRecord}
                onCheckInSession={handleCheckInSession}
              />
            )}

            {activeTab === 'ai-tutor' && (
              <AiTutorView
                t={t}
                locale={locale}
                role={role}
                lessons={allLessons}
                onFlagOutput={async (turn) => {
                  await handleCreateDbRecord({
                    recordType: 'moderation_report',
                    discipline: 'Computer Science',
                    title: `AI Tutor Flag: ${turn.question.slice(0, 80)}`,
                    summary: `Flagged AI Tutor output (${turn.mode}): ${turn.answer.slice(0, 240)}`,
                    visibility: 'public',
                    status: 'open',
                    tags: ['ai-safety', 'moderation'],
                    details: { turnId: turn.id },
                  });
                }}
              />
            )}

            {activeTab === 'explore' && (
              <ExploreView
                lessons={filteredLessons}
                selectedDiscipline={selectedDiscipline}
                searchQuery={searchQuery}
                onSelectDiscipline={setSelectedDiscipline}
                onSearchChange={setSearchQuery}
                onSelectLesson={(lesson) => setDetailLessonId(lesson.id)}
              />
            )}

            {activeTab === 'saved' && (
              <SavedView
                lessons={allLessons}
                bookmarkedIds={bookmarkedIds}
                quizProgressMap={quizProgressMap}
                studyNotesMap={studyNotesMap}
                isSignedIn={Boolean(user)}
                onRequestSignIn={() => openAuthModal('signin')}
                onSelectLesson={(lesson) => setDetailLessonId(lesson.id)}
                onToggleBookmark={handleToggleBookmark}
              />
            )}

            {activeTab === 'messages' && (
              <MessagesView
                currentUserId={user?.uid || null}
                currentProfile={userProfile}
                conversations={conversations}
                friends={friends}
                educators={allEducators}
                lessons={allLessons}
                verifiedUserIds={verifiedUserIds}
                activeConversationId={activeConversationId}
                onSelectConversation={setActiveConversationId}
                onMarkConversationRead={handleMarkConversationRead}
                onSendMessage={handleSendMessage}
                onAnswerQuizChallenge={handleAnswerQuizChallenge}
                onRefreshUsers={handleRefreshUsers}
                onOpenLesson={(lesson) => setDetailLessonId(lesson.id)}
                onOpenProfile={setProfileModalUid}
                onRequestSignIn={() => openAuthModal('signin')}
              />
            )}

            {activeTab === 'friends' && (
              <FriendsView
                currentUserId={user?.uid || null}
                currentProfile={userProfile}
                educators={allEducators}
                friends={friends}
                friendRequests={friendRequests}
                followingIds={followingIds}
                conversations={conversations}
                verifiedUserIds={verifiedUserIds}
                onRequestSignIn={() => openAuthModal('signin')}
                onSendFriendRequest={handleSendFriendRequest}
                onAcceptFriendRequest={handleAcceptFriendRequest}
                onDeclineOrCancelRequest={handleDeclineOrCancelRequest}
                onRemoveFriend={handleRemoveFriend}
                onToggleFollow={handleToggleFollow}
                onOpenMessageWith={handleOpenMessageWith}
                onOpenConversation={(cid) => {
                  setActiveConversationId(cid);
                  setActiveTab('messages');
                }}
                onOpenProfile={setProfileModalUid}
              />
            )}

            {activeTab === 'educators' && (
              <EducatorsView
                educators={allEducators}
                lessons={allLessons}
                currentProfile={userProfile}
                currentUserId={user?.uid || null}
                role={role}
                institutionName={institutionName}
                dbRecords={allDbRecords}
                followingIds={followingIds}
                friendsCount={friends.length}
                friendIds={friendIds}
                checksPassedCount={checksPassedCount}
                verifiedUserIds={verifiedUserIds}
                myVerificationRequest={myVerificationRequest}
                onRequestSignIn={() => openAuthModal('signin')}
                onSignOut={handleSignOut}
                onChangeRole={handleRoleChange}
                onChangeInstitution={setInstitutionName}
                onToggleFollow={handleToggleFollow}
                onSaveProfile={handleSaveProfile}
                onResolveReport={handleResolveReport}
                onFilterByEducator={(handle) => {
                  setSearchQuery(handle);
                  setSelectedDiscipline('All');
                  setActiveTab('explore');
                }}
                onSelectLesson={(lesson) => setDetailLessonId(lesson.id)}
                onOpenFriendsTab={() => setActiveTab('friends')}
                onOpenProfile={setProfileModalUid}
                onOpenMessage={handleOpenMessageWith}
                onOpenVerificationModal={() => setVerificationModalOpen(true)}
              />
            )}

            {activeTab === 'admin' && (
              <AdminPanelView
                userEmail={user?.email || null}
                currentUserId={user?.uid || null}
                emailVerified={Boolean(user?.emailVerified)}
                isVerifiedAdmin={isVerifiedAdmin}
                signingIn={signingIn}
                dbRecords={allDbRecords}
                lessons={allLessons}
                educators={allEducators}
                adminMembers={adminMembers}
                verificationRequests={adminVerificationRequests}
                verifiedUserIds={verifiedUserIds}
                onRequestSignIn={handleSignIn}
                onEmailSignIn={handleEmailSignIn}
                onEmailRegister={handleEmailRegister}
                onResendVerification={handleResendVerification}
                onRefreshAuth={handleRefreshAuth}
                onRefreshAdminData={handleRefreshAdminData}
                onUpdateDbRecord={handleAdminUpdateDbRecord}
                onDeleteDbRecord={handleAdminDeleteDbRecord}
                onToggleLessonVisibility={handleAdminToggleLessonVisibility}
                onDeleteLesson={handleAdminDeleteLesson}
                onSelectLesson={(lesson) => setDetailLessonId(lesson.id)}
                onGrantAdmin={handleGrantAdmin}
                onRevokeAdmin={handleRevokeAdmin}
                onApproveVerification={handleApproveVerification}
                onRejectVerification={handleRejectVerification}
                onGrantVerifiedBadge={handleGrantVerifiedBadge}
                onRevokeVerifiedBadge={handleRevokeVerifiedBadge}
                onResetDatabase={handleResetDatabase}
              />
            )}
          </div>
        )}
      </main>

      {activeStory && (
        <StoryModal
          story={activeStory}
          onClose={() => setActiveStory(null)}
          onFilterDiscipline={(discipline) => {
            setSelectedDiscipline(discipline);
            setFeedScope('all');
            setActiveTab('feed');
          }}
        />
      )}

      <CreateLessonModal
        isOpen={composerOpen}
        isSignedIn={Boolean(user)}
        currentUserId={user?.uid || null}
        onClose={() => setComposerOpen(false)}
        onRequestSignIn={() => openAuthModal('signin')}
        onPublish={handlePublishLesson}
      />

      <LessonDetailModal
        lesson={detailLesson}
        currentUserId={user?.uid || null}
        isAuthorVerified={
          detailLesson ? verifiedUserIds.has(detailLesson.authorId) : false
        }
        isLiked={detailLesson ? likedIds.has(detailLesson.id) : false}
        isBookmarked={detailLesson ? bookmarkedIds.has(detailLesson.id) : false}
        isFollowingAuthor={
          detailLesson ? followingIds.has(detailLesson.authorId) : false
        }
        quizProgress={
          detailLesson ? quizProgressMap[detailLesson.id] : undefined
        }
        studyNote={detailLesson ? studyNotesMap[detailLesson.id] || '' : ''}
        comments={detailLesson ? getCommentsForLesson(detailLesson) : []}
        commentsLoaded={
          detailLesson ? loadedCommentsIds.has(detailLesson.id) : false
        }
        onClose={() => setDetailLessonId(null)}
        onToggleLike={handleToggleLike}
        onToggleBookmark={handleToggleBookmark}
        onToggleFollow={handleToggleFollow}
        onAnswerQuiz={handleAnswerQuiz}
        onOpenComments={handleOpenComments}
        onSubmitComment={handleSubmitComment}
        onSaveStudyNote={handleSaveStudyNote}
        onDeleteLesson={handleDeleteLesson}
        onReportLesson={handleReportLesson}
        onShareLesson={setShareTargetLesson}
        onOpenAuthorProfile={(authorId) => {
          setDetailLessonId(null);
          setProfileModalUid(authorId);
        }}
      />

      <ShareToDmModal
        lesson={shareTargetLesson}
        currentUserId={user?.uid || null}
        friends={friends}
        educators={allEducators}
        onClose={() => setShareTargetLesson(null)}
        onSendToUser={async (recipient, input) => {
          await handleSendMessage(recipient, input);
          showNotice(`Sent to @${recipient.handle}!`);
        }}
        onCopySummary={handleCopyLessonSummary}
      />

      <CreateStoryModal
        isOpen={createStoryOpen}
        isSignedIn={Boolean(user)}
        currentUserId={user?.uid || null}
        defaultDiscipline={userProfile?.discipline || 'Physics'}
        onClose={() => setCreateStoryOpen(false)}
        onRequestSignIn={() => openAuthModal('signin')}
        onPublishStory={handlePublishStory}
      />

      <UserProfileModal
        educator={profileModalEducator}
        lessons={allLessons}
        currentUserId={user?.uid || null}
        isVerifiedAccount={
          profileModalEducator
            ? verifiedUserIds.has(profileModalEducator.uid)
            : false
        }
        isFollowing={
          profileModalEducator
            ? followingIds.has(profileModalEducator.uid)
            : false
        }
        isFriend={
          profileModalEducator ? friendIds.has(profileModalEducator.uid) : false
        }
        incomingRequest={profileModalIncomingReq}
        outgoingRequest={profileModalOutgoingReq}
        onClose={() => setProfileModalUid(null)}
        onToggleFollow={handleToggleFollow}
        onSendFriendRequest={handleSendFriendRequest}
        onAcceptFriendRequest={handleAcceptFriendRequest}
        onCancelRequest={handleDeclineOrCancelRequest}
        onOpenMessage={handleOpenMessageWith}
        onSelectLesson={(lesson) => setDetailLessonId(lesson.id)}
        onOpenVerificationModal={() => setVerificationModalOpen(true)}
      />

      <VerificationModal
        isOpen={verificationModalOpen}
        isSignedIn={Boolean(user)}
        isVerifiedAccount={user ? verifiedUserIds.has(user.uid) : false}
        currentRequest={myVerificationRequest}
        onClose={() => setVerificationModalOpen(false)}
        onRequestSignIn={() => openAuthModal('signin')}
        onSubmitPayment={handleSubmitVerificationPayment}
      />

      <AuthModal
        isOpen={authModalOpen}
        defaultMode={authModalMode}
        googleLoading={signingIn}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignInFromModal}
        onGoogleRedirectSignIn={loginWithGoogle}
        onEmailSignIn={handleEmailSignIn}
        onEmailRegister={handleEmailRegister}
        onPhoneSuccess={(msg) => {
          setAuthError(null);
          showNotice(msg);
        }}
      />
    </div>
  );
}
