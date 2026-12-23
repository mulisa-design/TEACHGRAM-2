import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  Grid3X3,
  Heart,
  LogIn,
  LogOut,
  MessageCircle,
  Shield,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import {
  BLUEPRINT_LIMITS,
  DISCIPLINES,
  TEACHGRAM_ROLES,
  type Discipline,
  type EducatorItem,
  type LessonItem,
  type TeachGramDbRecord,
  type TeachGramRole,
  type VerificationRequestItem,
} from '../types/teachgram';
import { VerifiedBadge } from './VerifiedBadge';

interface EducatorsViewProps {
  educators: EducatorItem[];
  lessons: LessonItem[];
  currentProfile: EducatorItem | null;
  currentUserId: string | null;
  role: TeachGramRole;
  institutionName: string;
  dbRecords: TeachGramDbRecord[];
  followingIds: Set<string>;
  friendsCount: number;
  friendIds: Set<string>;
  verifiedUserIds: Set<string>;
  myVerificationRequest: VerificationRequestItem | null;
  checksPassedCount: number;
  onRequestSignIn: () => void;
  onSignOut: () => void;
  onChangeRole: (role: TeachGramRole) => void;
  onChangeInstitution: (name: string) => void;
  onToggleFollow: (educatorId: string, educatorName: string) => void;
  onSaveProfile: (updates: {
    displayName: string;
    handle: string;
    discipline: Discipline;
    bio: string;
  }) => Promise<void>;
  onResolveReport: (report: TeachGramDbRecord) => Promise<void>;
  onFilterByEducator: (handle: string) => void;
  onSelectLesson: (lesson: LessonItem) => void;
  onOpenFriendsTab: () => void;
  onOpenProfile: (uid: string) => void;
  onOpenMessage: (edu: EducatorItem) => void;
  onOpenVerificationModal: () => void;
}

type ProfileTab = 'posts' | 'educators' | 'portal';

export function EducatorsView({
  educators,
  lessons,
  currentProfile,
  currentUserId,
  role,
  institutionName,
  dbRecords,
  followingIds,
  friendsCount,
  friendIds,
  verifiedUserIds,
  myVerificationRequest,
  checksPassedCount,
  onRequestSignIn,
  onSignOut,
  onChangeRole,
  onChangeInstitution,
  onToggleFollow,
  onSaveProfile,
  onResolveReport,
  onFilterByEducator,
  onSelectLesson,
  onOpenFriendsTab,
  onOpenProfile,
  onOpenMessage,
  onOpenVerificationModal,
}: EducatorsViewProps) {
  const [profileTab, setProfileTab] = useState<ProfileTab>('posts');
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(
    currentProfile?.displayName || ''
  );
  const [handle, setHandle] = useState(currentProfile?.handle || '');
  const [discipline, setDiscipline] = useState<Discipline>(
    currentProfile?.discipline || 'Physics'
  );
  const [bio, setBio] = useState(currentProfile?.bio || '');
  const [instDraft, setInstDraft] = useState(institutionName);
  const [saving, setSaving] = useState(false);

  const reports = dbRecords.filter((r) => r.recordType === 'moderation_report');
  const submissions = dbRecords.filter((r) => r.recordType === 'submission');

  const userPosts = currentUserId
    ? lessons.filter((l) => l.authorId === currentUserId)
    : [];
  const displayedPosts = userPosts.length > 0 ? userPosts : lessons;

  const openEditor = () => {
    if (!currentProfile) return;
    setDisplayName(currentProfile.displayName);
    setHandle(currentProfile.handle);
    setDiscipline(currentProfile.discipline);
    setBio(currentProfile.bio);
    setInstDraft(institutionName);
    setEditing(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      onChangeInstitution(instDraft.trim() || 'TeachGram Open Campus');
      await onSaveProfile({ displayName, handle, discipline, bio });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="max-w-[935px] mx-auto space-y-6">
      {/* Instagram-style Profile Header */}
      <header className="flex flex-col sm:flex-row items-start sm:items-center gap-6 sm:gap-12 px-1 pb-2">
        <div className="shrink-0">
          <div className="p-[3px] rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-indigo-600">
            <div className="w-20 h-20 sm:w-32 sm:h-32 rounded-full bg-white p-[3px]">
              <div className="w-full h-full rounded-full bg-neutral-900 text-white font-display text-2xl sm:text-4xl font-semibold flex items-center justify-center">
                {currentProfile?.avatarInitials || 'TG'}
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-4 w-full">
          {/* Top Username + Action Row */}
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-normal text-neutral-900 truncate inline-flex items-center gap-1.5">
              <span>@{currentProfile?.handle || 'teachgram_guest'}</span>
              {currentUserId && verifiedUserIds.has(currentUserId) && (
                <VerifiedBadge className="w-4 h-4" />
              )}
            </h1>

            {currentProfile ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openEditor}
                  className="px-4 py-1.5 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-lg transition-colors cursor-pointer"
                >
                  Edit profile
                </button>
                {currentUserId && !verifiedUserIds.has(currentUserId) && (
                  <button
                    type="button"
                    onClick={onOpenVerificationModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors cursor-pointer"
                  >
                    <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {myVerificationRequest?.status === 'pending'
                        ? 'Verification Pending'
                        : 'Get Verified · 2,500 FRW'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onRequestSignIn}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign in / Create account</span>
              </button>
            )}
          </div>

          {/* Stats Row */}
          <div className="flex flex-wrap items-center gap-6 sm:gap-10 text-sm text-neutral-900 tabular-nums">
            <div>
              <span className="font-semibold">
                {currentProfile ? userPosts.length : lessons.length}
              </span>{' '}
              <span className="text-neutral-600">
                {currentProfile ? 'posts' : 'lessons'}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenFriendsTab}
              className="hover:underline cursor-pointer"
            >
              <span className="font-semibold">{friendsCount}</span>{' '}
              <span className="text-neutral-600">friends</span>
            </button>
            <div>
              <span className="font-semibold">{followingIds.size}</span>{' '}
              <span className="text-neutral-600">following</span>
            </div>
            <div>
              <span className="font-semibold">{checksPassedCount}</span>{' '}
              <span className="text-neutral-600">checks passed</span>
            </div>
          </div>

          {/* Name, Bio, Institution & Role */}
          <div className="space-y-1.5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-neutral-900">
                {currentProfile?.displayName || 'TeachGram Open Learner'}
              </span>
              <span className="text-neutral-400">·</span>
              <span className="text-xs text-neutral-500">
                {currentProfile?.discipline || 'All Disciplines'}
              </span>
            </div>
            <p className="text-neutral-700 leading-relaxed max-w-xl">
              {currentProfile?.bio ||
                'Sign in with Google to publish micro-lessons, sync your Study Deck, and connect with your institution.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-neutral-500">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{institutionName}</span>
              </span>
              <span>·</span>
              <label className="inline-flex items-center gap-1.5">
                <span>Role:</span>
                <select
                  aria-label="Active Workspace Role"
                  value={role}
                  onChange={(e) =>
                    onChangeRole(e.target.value as TeachGramRole)
                  }
                  className="bg-neutral-100 text-neutral-800 font-medium px-2 py-0.5 rounded focus:outline-none cursor-pointer"
                >
                  {TEACHGRAM_ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </div>
      </header>

      {/* Edit Profile Form */}
      {currentProfile && editing && (
        <form
          onSubmit={handleSubmit}
          className="bg-neutral-50 border border-neutral-200 rounded-xl p-5 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-neutral-900">
            Update Public Profile & Institution
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.displayNameMax}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Handle
              </label>
              <input
                type="text"
                value={handle}
                onChange={(e) =>
                  setHandle(
                    e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')
                  )
                }
                maxLength={BLUEPRINT_LIMITS.handleMax}
                required
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Primary Discipline
              </label>
              <select
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as Discipline)}
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400"
              >
                {DISCIPLINES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                School / Institution Name
              </label>
              <input
                type="text"
                value={instDraft}
                onChange={(e) => setInstDraft(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.institutionMax}
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Teaching Bio
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={BLUEPRINT_LIMITS.bioMax}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400 resize-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}

      {/* Instagram Profile Horizontal Tabs */}
      <div className="border-t border-neutral-200 flex items-center justify-center gap-10 sm:gap-14">
        <button
          type="button"
          onClick={() => setProfileTab('posts')}
          className={`inline-flex items-center gap-1.5 py-3 text-xs font-semibold tracking-wider uppercase border-t transition-colors -mt-px cursor-pointer ${
            profileTab === 'posts'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-400 hover:text-neutral-700'
          }`}
        >
          <Grid3X3 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Posts</span>
        </button>

        <button
          type="button"
          onClick={() => setProfileTab('educators')}
          className={`inline-flex items-center gap-1.5 py-3 text-xs font-semibold tracking-wider uppercase border-t transition-colors -mt-px cursor-pointer ${
            profileTab === 'educators'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-400 hover:text-neutral-700'
          }`}
        >
          <Users className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Educators</span>
        </button>

        <button
          type="button"
          onClick={() => setProfileTab('portal')}
          className={`inline-flex items-center gap-1.5 py-3 text-xs font-semibold tracking-wider uppercase border-t transition-colors -mt-px cursor-pointer ${
            profileTab === 'portal'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-400 hover:text-neutral-700'
          }`}
        >
          <Shield className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Portal & Safety</span>
        </button>
      </div>

      {/* Tab 1: Posts Square Grid */}
      {profileTab === 'posts' && (
        <div className="space-y-3">
          {currentProfile && userPosts.length === 0 && (
            <p className="text-xs text-neutral-500 text-center">
              You have not published your own micro-lessons yet — showing featured curriculum posts below.
            </p>
          )}
          <div className="grid grid-cols-3 gap-1 sm:gap-1.5">
            {displayedPosts.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onSelectLesson(lesson)}
                className="group relative aspect-square bg-neutral-900 overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                {lesson.imageUrl ? (
                  <img
                    src={lesson.imageUrl}
                    alt={lesson.imageAlt || lesson.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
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
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Educators Directory */}
      {profileTab === 'educators' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {educators.map((edu) => {
            const isSelf = currentProfile?.uid === edu.uid;
            const isFollowing = followingIds.has(edu.uid);
            const isFriend = friendIds.has(edu.uid);
            return (
              <div
                key={edu.uid}
                className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(edu.uid)}
                    className="flex items-center gap-3 min-w-0 text-left w-full cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-full bg-neutral-900 text-white font-display text-sm font-semibold flex items-center justify-center shrink-0">
                      {edu.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-neutral-900 truncate flex items-center gap-1.5">
                        <span className="truncate">{edu.displayName}</span>
                        {verifiedUserIds.has(edu.uid) && <VerifiedBadge />}
                      </h3>
                      <p className="text-xs text-neutral-500 truncate">
                        @{edu.handle} · {edu.discipline}
                      </p>
                    </div>
                  </button>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {edu.bio}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-neutral-100">
                  <button
                    type="button"
                    onClick={() => onFilterByEducator(edu.handle)}
                    className="text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
                  >
                    <span className="font-mono tabular-nums">
                      {edu.lessonsCount}
                    </span>{' '}
                    lessons
                  </button>
                  {!isSelf ? (
                    <div className="flex items-center gap-1.5">
                      {edu.isCommunity && currentUserId && (
                        <button
                          type="button"
                          onClick={() => onOpenMessage(edu)}
                          aria-label={`Message ${edu.displayName}`}
                          className="p-1.5 text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleFollow(edu.uid, edu.displayName)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          isFollowing
                            ? 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                            : 'bg-blue-500 text-white hover:bg-blue-600'
                        }`}
                      >
                        {isFriend
                          ? 'Friend'
                          : isFollowing
                          ? 'Following'
                          : 'Follow'}
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs font-semibold text-blue-500">
                      Your Profile
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 3: Institution, Guardian & Safety Portal */}
      {profileTab === 'portal' && (
        <div className="space-y-5">
          <div className="bg-white border border-neutral-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-neutral-700">
                Active Workspace Role
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TEACHGRAM_ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onChangeRole(r.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      role === r.id
                        ? 'bg-neutral-900 text-white'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 md:justify-end">
              <Building2
                className="w-5 h-5 text-neutral-400 shrink-0"
                aria-hidden="true"
              />
              <div className="text-xs">
                <div className="text-neutral-500">Current Institution</div>
                <div className="font-semibold text-neutral-900">
                  {institutionName}
                </div>
              </div>
            </div>
          </div>

          {role === 'guardian' && (
            <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-neutral-900">
                Guardian Progress Overview
              </h2>
              <p className="text-sm text-neutral-600">
                Age-appropriate academic summary for linked learners at{' '}
                {institutionName}.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 font-mono tabular-nums text-xs">
                <div className="p-4 bg-neutral-50 rounded-lg border border-neutral-200">
                  <div className="text-neutral-500">Recent Submissions</div>
                  <div className="text-xl font-semibold text-neutral-900 mt-1">
                    {submissions.length}
                  </div>
                </div>
                <div className="p-4 bg-neutral-50 rounded-lg border border-neutral-200">
                  <div className="text-neutral-500">Active Courses</div>
                  <div className="text-xl font-semibold text-neutral-900 mt-1">
                    {dbRecords.filter((r) => r.recordType === 'course').length}
                  </div>
                </div>
                <div className="p-4 bg-neutral-50 rounded-lg border border-neutral-200">
                  <div className="text-neutral-500">Live Sessions</div>
                  <div className="text-xl font-semibold text-neutral-900 mt-1">
                    {
                      dbRecords.filter((r) => r.recordType === 'live_session')
                        .length
                    }
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldAlert
                className="w-4 h-4 text-amber-600"
                aria-hidden="true"
              />
              <h2 className="font-display text-base font-semibold text-neutral-900">
                Trust & Moderation Reports ({reports.length})
              </h2>
            </div>

            {reports.length === 0 ? (
              <p className="text-xs text-neutral-500">
                No open safety or content reports in TEACHGRAM-DB.
              </p>
            ) : (
              <div className="space-y-3">
                {reports.map((rep) => (
                  <div
                    key={rep.recordId}
                    className="p-4 bg-neutral-50 border border-neutral-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-xs text-neutral-500">
                        Reported by {rep.ownerName} · Status:{' '}
                        <span className="font-semibold text-neutral-800">
                          {rep.status}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-neutral-900">
                        {rep.title}
                      </div>
                      <p className="text-xs text-neutral-600">{rep.summary}</p>
                    </div>

                    {currentUserId === rep.ownerId &&
                      rep.status !== 'resolved' && (
                        <button
                          type="button"
                          onClick={() => onResolveReport(rep)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 shrink-0 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Resolved</span>
                        </button>
                      )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
