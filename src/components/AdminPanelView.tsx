import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  FileText,
  Lock,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  AUTHORIZED_ADMIN_EMAILS,
  BLUEPRINT_LIMITS,
  DISCIPLINES,
  PRIMARY_ADMIN_EMAIL,
  TEACHGRAM_ROLES,
  type AdminMemberItem,
  type EducatorItem,
  type LessonItem,
  type TeachGramDbRecord,
  type TeachGramRecordType,
  type TeachGramRole,
  type TeachGramStatus,
  type TeachGramVisibility,
  type VerificationRequestItem,
} from '../types/teachgram';
import {
  formatAuthError,
  type DatabaseResetSummary,
} from '../services/teachgramDb';
import { VerifiedBadge } from './VerifiedBadge';

interface AdminPanelViewProps {
  userEmail: string | null;
  currentUserId: string | null;
  emailVerified: boolean;
  isVerifiedAdmin: boolean;
  signingIn?: boolean;
  dbRecords: TeachGramDbRecord[];
  lessons: LessonItem[];
  educators: EducatorItem[];
  adminMembers: AdminMemberItem[];
  verificationRequests: VerificationRequestItem[];
  verifiedUserIds: Set<string>;
  onRequestSignIn: () => void;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailRegister: (email: string, password: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshAuth: () => Promise<void>;
  onRefreshAdminData: () => Promise<void>;
  onUpdateDbRecord: (
    recordId: string,
    patch: Partial<
      Pick<
        TeachGramDbRecord,
        'status' | 'visibility' | 'ownerRole' | 'institutionName'
      >
    >
  ) => Promise<void>;
  onDeleteDbRecord: (recordId: string) => Promise<void>;
  onToggleLessonVisibility: (lesson: LessonItem) => Promise<void>;
  onDeleteLesson: (lesson: LessonItem) => Promise<void>;
  onSelectLesson: (lesson: LessonItem) => void;
  onGrantAdmin: (target: {
    uid: string;
    email: string;
    displayName: string;
  }) => Promise<void>;
  onRevokeAdmin: (uid: string) => Promise<void>;
  onApproveVerification: (
    req: VerificationRequestItem,
    adminNote?: string
  ) => Promise<void>;
  onRejectVerification: (
    req: VerificationRequestItem,
    adminNote?: string
  ) => Promise<void>;
  onGrantVerifiedBadge: (target: {
    uid: string;
    handle: string;
  }) => Promise<void>;
  onRevokeVerifiedBadge: (uid: string) => Promise<void>;
  onResetDatabase?: (
    onProgress: (status: string) => void
  ) => Promise<DatabaseResetSummary>;
}

type AdminTab =
  | 'overview'
  | 'database'
  | 'lessons'
  | 'verifications'
  | 'users'
  | 'reports';

const RECORD_TYPES: TeachGramRecordType[] = [
  'profile',
  'lesson_post',
  'course',
  'assignment',
  'submission',
  'live_session',
  'study_group',
  'channel_message',
  'moderation_report',
];

const DB_STATUSES: TeachGramStatus[] = [
  'published',
  'active',
  'scheduled',
  'live',
  'submitted',
  'graded',
  'open',
  'resolved',
];

const DB_VISIBILITIES: TeachGramVisibility[] = [
  'public',
  'institution',
  'private',
];

export function AdminPanelView({
  userEmail,
  currentUserId,
  emailVerified,
  isVerifiedAdmin,
  signingIn = false,
  dbRecords,
  lessons,
  educators,
  adminMembers,
  verificationRequests,
  verifiedUserIds,
  onRequestSignIn,
  onEmailSignIn,
  onEmailRegister,
  onResendVerification,
  onRefreshAuth,
  onRefreshAdminData,
  onUpdateDbRecord,
  onDeleteDbRecord,
  onToggleLessonVisibility,
  onDeleteLesson,
  onSelectLesson,
  onGrantAdmin,
  onRevokeAdmin,
  onApproveVerification,
  onRejectVerification,
  onGrantVerifiedBadge,
  onRevokeVerifiedBadge,
  onResetDatabase,
}: AdminPanelViewProps) {
  const [subTab, setSubTab] = useState<AdminTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TeachGramRecordType | 'all'>(
    'all'
  );
  const [reportFilter, setReportFilter] = useState<'all' | 'open' | 'resolved'>(
    'all'
  );
  const [verifFilter, setVerifFilter] = useState<
    'all' | 'pending' | 'approved' | 'rejected'
  >('all');
  const [verifNotes, setVerifNotes] = useState<Record<string, string>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Admin Email/Password Sign-In form state (never hardcode passwords)
  const [loginEmail, setLoginEmail] = useState(PRIMARY_ADMIN_EMAIL);
  const [loginPassword, setLoginPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Grant Admin form state
  const [adminUid, setAdminUid] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminName, setAdminName] = useState('');
  const [granting, setGranting] = useState(false);

  // Temporary Reset Database state
  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resettingDb, setResettingDb] = useState(false);
  const [resetStatus, setResetStatus] = useState('');
  const [resetResult, setResetResult] = useState<DatabaseResetSummary | null>(
    null
  );
  const [resetError, setResetError] = useState<string | null>(null);

  const communityLessons = useMemo(
    () => lessons.filter((l) => l.source === 'community'),
    [lessons]
  );
  const reports = useMemo(
    () => dbRecords.filter((r) => r.recordType === 'moderation_report'),
    [dbRecords]
  );
  const openReports = useMemo(
    () => reports.filter((r) => r.status !== 'resolved'),
    [reports]
  );
  const pendingVerifications = useMemo(
    () => verificationRequests.filter((v) => v.status === 'pending'),
    [verificationRequests]
  );
  const filteredVerifications = useMemo(
    () =>
      verificationRequests.filter((v) =>
        verifFilter === 'all' ? true : v.status === verifFilter
      ),
    [verificationRequests, verifFilter]
  );

  const filteredDbRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dbRecords.filter((rec) => {
      if (typeFilter !== 'all' && rec.recordType !== typeFilter) return false;
      if (!q) return true;
      return (
        rec.title.toLowerCase().includes(q) ||
        rec.recordId.toLowerCase().includes(q) ||
        rec.ownerHandle.toLowerCase().includes(q) ||
        rec.ownerName.toLowerCase().includes(q) ||
        rec.institutionName.toLowerCase().includes(q) ||
        rec.discipline.toLowerCase().includes(q)
      );
    });
  }, [dbRecords, typeFilter, searchQuery]);

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return lessons;
    return lessons.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.authorHandle.toLowerCase().includes(q) ||
        l.discipline.toLowerCase().includes(q)
    );
  }, [lessons, searchQuery]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((rep) => {
      if (reportFilter === 'open' && rep.status === 'resolved') return false;
      if (reportFilter === 'resolved' && rep.status !== 'resolved') return false;
      if (!q) return true;
      return (
        rep.title.toLowerCase().includes(q) ||
        rep.summary.toLowerCase().includes(q) ||
        rep.ownerName.toLowerCase().includes(q)
      );
    });
  }, [reports, reportFilter, searchQuery]);

  const recordTypeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    RECORD_TYPES.forEach((rt) => {
      counts[rt] = 0;
    });
    dbRecords.forEach((r) => {
      counts[r.recordType] = (counts[r.recordType] || 0) + 1;
    });
    return counts;
  }, [dbRecords]);

  const disciplineCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    DISCIPLINES.forEach((d) => {
      counts[d] = 0;
    });
    lessons.forEach((l) => {
      counts[l.discipline] = (counts[l.discipline] || 0) + 1;
    });
    return counts;
  }, [lessons]);

  const profileDbByOwner = useMemo(() => {
    const map = new Map<string, TeachGramDbRecord>();
    dbRecords
      .filter((r) => r.recordType === 'profile')
      .forEach((r) => map.set(r.ownerId, r));
    return map;
  }, [dbRecords]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefreshAdminData();
    } finally {
      setRefreshing(false);
    }
  };

  const handleGrantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isVerifiedAdmin || granting) return;
    const cleanUid = adminUid.trim();
    const cleanEmail = adminEmail.trim();
    if (!cleanUid || !cleanEmail) return;
    setGranting(true);
    try {
      await onGrantAdmin({
        uid: cleanUid,
        email: cleanEmail,
        displayName: adminName.trim() || cleanEmail.split('@')[0] || 'Admin',
      });
      setAdminUid('');
      setAdminEmail('');
      setAdminName('');
    } finally {
      setGranting(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authLoading || !loginEmail.trim() || !loginPassword) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      if (authMode === 'register') {
        await onEmailRegister(loginEmail.trim(), loginPassword);
      } else {
        await onEmailSignIn(loginEmail.trim(), loginPassword);
      }
      setLoginPassword('');
    } catch (err) {
      const formatted = formatAuthError(err);
      if (!formatted.silent) {
        setAuthError(formatted.message);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleConfirmResetDatabase = async () => {
    if (
      !isVerifiedAdmin ||
      !onResetDatabase ||
      resettingDb ||
      resetConfirmText.trim() !== 'RESET'
    ) {
      return;
    }
    setResettingDb(true);
    setResetError(null);
    setResetResult(null);
    setResetStatus('Starting database reset...');
    try {
      const summary = await onResetDatabase((msg) => setResetStatus(msg));
      setResetResult(summary);
      setResetConfirmText('');
      setResetPanelOpen(false);
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : 'Unable to reset database.'
      );
    } finally {
      setResettingDb(false);
      setResetStatus('');
    }
  };

  return (
    <section className="max-w-[935px] mx-auto space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
        <div>
          <h1 className="font-display text-2xl font-semibold text-neutral-900">
            Admin Console
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Platform governance · TEACHGRAM-DB records · Content moderation · Role access
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-lg transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{refreshing ? 'Syncing...' : 'Refresh Firestore'}</span>
          </button>
        </div>
      </header>

      {/* Admin Authorization Status */}
      {isVerifiedAdmin ? (
        <div className="border border-neutral-200 rounded-lg px-4 py-3 flex items-center justify-between gap-3 bg-neutral-50">
          <div className="flex items-center gap-2.5 text-xs text-neutral-700">
            <Shield className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              Verified administrator session active ({userEmail || currentUserId}). Full write and moderation controls enabled.
            </span>
          </div>
          <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
            Authorized
          </span>
        </div>
      ) : (
        <div className="border border-neutral-200 rounded-lg p-5 space-y-4 bg-neutral-50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-neutral-700">
              <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="font-semibold text-neutral-900">
                  {currentUserId && !emailVerified
                    ? 'Email verification required for admin access'
                    : 'Admin sign-in required'}
                </div>
                <p className="text-neutral-600">
                  {currentUserId && !emailVerified
                    ? `Signed in as ${userEmail}. Verify the link sent to your inbox, then click Refresh Status.`
                    : userEmail
                    ? `Signed in as ${userEmail}. Live admin actions require ${AUTHORIZED_ADMIN_EMAILS.join(' or ')}, or an authorized entry in /admins.`
                    : `Sign in with Google using ${AUTHORIZED_ADMIN_EMAILS.join(' or ')} to unlock full admin controls immediately.`}
                </p>
              </div>
            </div>

            {currentUserId && !emailVerified && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onResendVerification}
                  className="px-3 py-1.5 text-xs font-semibold bg-neutral-200 hover:bg-neutral-300 text-neutral-900 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  Resend Email
                </button>
                <button
                  type="button"
                  onClick={onRefreshAuth}
                  className="px-3 py-1.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg cursor-pointer whitespace-nowrap"
                >
                  Refresh Status
                </button>
              </div>
            )}
          </div>

          {!currentUserId && (
            <div className="pt-3 border-t border-neutral-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-neutral-200 rounded-lg p-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-neutral-900">
                    Recommended: Sign in with Google
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    Google Sign-in is already enabled and works right away with authorized admin accounts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRequestSignIn}
                  disabled={signingIn}
                  className="px-4 py-2 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  {signingIn ? 'Opening Google...' : 'Sign in with Google'}
                </button>
              </div>

              <form
                onSubmit={handleEmailAuthSubmit}
                className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end"
              >
                <div>
                  <label
                    htmlFor="admin-login-email"
                    className="block text-[11px] font-medium text-neutral-600 mb-1"
                  >
                    Admin Email (requires Email/Password enabled)
                  </label>
                  <input
                    id="admin-login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder={PRIMARY_ADMIN_EMAIL}
                    required
                    className="w-full px-3 py-2 text-xs bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-login-password"
                    className="block text-[11px] font-medium text-neutral-600 mb-1"
                  >
                    Password
                  </label>
                  <input
                    id="admin-login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter admin password"
                    required
                    minLength={6}
                    className="w-full px-3 py-2 text-xs bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="px-4 py-2 text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  {authLoading
                    ? 'Working...'
                    : authMode === 'register'
                    ? 'Create Account'
                    : 'Sign in with Email'}
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode((m) => (m === 'signin' ? 'register' : 'signin'));
                    setAuthError(null);
                  }}
                  className="font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  {authMode === 'signin'
                    ? 'First time? Create the Email/Password admin account'
                    : 'Already created? Switch to Sign in'}
                </button>
                <span>
                  Enable Email/Password in Firebase Console → Authentication → Sign-in method
                </span>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 font-medium"
                >
                  {authError}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="border border-neutral-200 rounded-lg p-4 bg-white">
          <div className="text-xs text-neutral-500">TEACHGRAM-DB Records</div>
          <div className="font-mono text-2xl font-semibold text-neutral-900 tabular-nums mt-1">
            {dbRecords.length}
          </div>
          <div className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">
            {dbRecords.filter((r) => !r.isStarter).length} live in Firestore
          </div>
        </div>

        <div className="border border-neutral-200 rounded-lg p-4 bg-white">
          <div className="text-xs text-neutral-500">Published Lessons</div>
          <div className="font-mono text-2xl font-semibold text-neutral-900 tabular-nums mt-1">
            {lessons.filter((l) => l.visibility === 'published').length}
          </div>
          <div className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">
            {communityLessons.length} community · {lessons.length - communityLessons.length} curated
          </div>
        </div>

        <div className="border border-neutral-200 rounded-lg p-4 bg-white">
          <div className="text-xs text-neutral-500">Educators & Admins</div>
          <div className="font-mono text-2xl font-semibold text-neutral-900 tabular-nums mt-1">
            {educators.length}
          </div>
          <div className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">
            {1 + adminMembers.length} authorized admins
          </div>
        </div>

        <div className="border border-neutral-200 rounded-lg p-4 bg-white">
          <div className="text-xs text-neutral-500">Moderation Queue</div>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={`font-mono text-2xl font-semibold tabular-nums ${
                openReports.length > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {openReports.length}
            </span>
            {openReports.length > 0 ? (
              <AlertTriangle className="w-4 h-4 text-amber-700" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            )}
          </div>
          <div className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">
            {reports.length} total reports
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-neutral-200 flex items-center gap-6 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'overview', label: 'Overview', icon: Database },
            { id: 'database', label: 'TEACHGRAM-DB', icon: FileText },
            { id: 'lessons', label: 'Lessons', icon: Eye },
            {
              id: 'verifications',
              label: `Verifications (${pendingVerifications.length})`,
              icon: BadgeCheck,
            },
            { id: 'users', label: 'Users & Admins', icon: Users },
            {
              id: 'reports',
              label: `Reports (${openReports.length})`,
              icon: AlertTriangle,
            },
          ] as { id: AdminTab; label: string; icon: typeof Database }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-neutral-900 text-neutral-900'
                  : 'border-transparent text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border border-neutral-200 rounded-lg p-5 space-y-4">
              <h2 className="font-display text-base font-semibold text-neutral-900">
                TEACHGRAM-DB Distribution
              </h2>
              <div className="space-y-2.5">
                {RECORD_TYPES.map((rt) => {
                  const count = recordTypeCounts[rt] || 0;
                  const pct =
                    dbRecords.length > 0
                      ? Math.round((count / dbRecords.length) * 100)
                      : 0;
                  return (
                    <div key={rt} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-neutral-700">{rt}</span>
                        <span className="font-mono tabular-nums text-neutral-900 font-semibold">
                          {count}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-neutral-900 rounded-full"
                          style={{ width: `${Math.max(count > 0 ? 6 : 0, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border border-neutral-200 rounded-lg p-5 space-y-4">
              <h2 className="font-display text-base font-semibold text-neutral-900">
                Curriculum by Discipline
              </h2>
              <div className="space-y-2.5">
                {DISCIPLINES.map((disc) => {
                  const count = disciplineCounts[disc] || 0;
                  const pct =
                    lessons.length > 0
                      ? Math.round((count / lessons.length) * 100)
                      : 0;
                  return (
                    <div key={disc} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-neutral-700">{disc}</span>
                        <span className="font-mono tabular-nums text-neutral-900 font-semibold">
                          {count} lessons
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full"
                          style={{ width: `${Math.max(count > 0 ? 8 : 0, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="border border-neutral-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 bg-neutral-50 flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-neutral-900">
                Recent TEACHGRAM-DB Activity
              </h2>
              <button
                type="button"
                onClick={() => setSubTab('database')}
                className="text-xs font-semibold text-blue-500 hover:text-blue-700 cursor-pointer"
              >
                Explore all
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-200 text-neutral-500">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Title</th>
                    <th className="py-2.5 px-4 font-medium">Type</th>
                    <th className="py-2.5 px-4 font-medium">Owner</th>
                    <th className="py-2.5 px-4 font-medium">Visibility</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {dbRecords.slice(0, 6).map((rec) => (
                    <tr key={rec.recordId} className="hover:bg-neutral-50">
                      <td className="py-2.5 px-4 font-medium text-neutral-900 max-w-[240px] truncate">
                        {rec.title}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-neutral-600 whitespace-nowrap">
                        {rec.recordType}
                      </td>
                      <td className="py-2.5 px-4 text-neutral-600 whitespace-nowrap">
                        @{rec.ownerHandle}
                      </td>
                      <td className="py-2.5 px-4 text-neutral-600 whitespace-nowrap">
                        {rec.visibility}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-neutral-800 whitespace-nowrap">
                        {rec.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {isVerifiedAdmin && onResetDatabase && (
            <div className="border border-rose-200 rounded-xl p-5 bg-rose-50/50 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-rose-800">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <h2 className="font-display text-sm font-semibold">
                      Temporary: Reset Database
                    </h2>
                  </div>
                  <p className="text-xs text-rose-900/80 leading-relaxed">
                    Permanently deletes all documents in{' '}
                    <span className="font-mono font-semibold">posts</span> (
                    <span className="font-mono">lessons</span>, likes, comments,{' '}
                    <span className="font-mono">stories</span>,{' '}
                    <span className="font-mono">posts</span>, lesson mirrors),{' '}
                    <span className="font-mono font-semibold">chats</span> (
                    <span className="font-mono">conversations</span>, messages,{' '}
                    <span className="font-mono">chats</span>, chat mirrors), and{' '}
                    <span className="font-mono font-semibold">users</span> (
                    <span className="font-mono">users</span> &amp; subcollections,{' '}
                    <span className="font-mono">educators</span>,{' '}
                    <span className="font-mono">friendRequests</span>,{' '}
                    <span className="font-mono">verificationRequests</span>,{' '}
                    <span className="font-mono">verifiedUsers</span>, profile
                    mirrors). Keeps <span className="font-mono">/admins</span> and
                    Firebase Auth logins intact.
                  </p>
                </div>

                {!resetPanelOpen && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetPanelOpen(true);
                      setResetError(null);
                      setResetConfirmText('');
                    }}
                    disabled={resettingDb}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset Database</span>
                  </button>
                )}
              </div>

              {resetPanelOpen && (
                <div className="p-4 bg-white border border-rose-200 rounded-lg space-y-3">
                  <p className="text-xs text-neutral-800">
                    This action cannot be undone. Type{' '}
                    <span className="font-mono font-bold text-rose-700">RESET</span>{' '}
                    below to confirm deleting all posts, chats, and users.
                  </p>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      type="text"
                      value={resetConfirmText}
                      onChange={(e) => setResetConfirmText(e.target.value)}
                      placeholder="Type RESET"
                      disabled={resettingDb}
                      className="flex-1 px-3 py-2 text-xs font-mono border border-rose-300 rounded-lg focus:outline-none focus:border-rose-500"
                    />
                    <button
                      type="button"
                      onClick={handleConfirmResetDatabase}
                      disabled={resettingDb || resetConfirmText.trim() !== 'RESET'}
                      className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg disabled:opacity-40 cursor-pointer whitespace-nowrap"
                    >
                      {resettingDb
                        ? resetStatus || 'Resetting...'
                        : 'Delete All Posts, Chats & Users'}
                    </button>
                    <button
                      type="button"
                      disabled={resettingDb}
                      onClick={() => {
                        setResetPanelOpen(false);
                        setResetConfirmText('');
                      }}
                      className="px-3 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg disabled:opacity-40 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {resetError && (
                <div className="px-3 py-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
                  {resetError}
                </div>
              )}

              {resetResult && (
                <div className="p-3.5 bg-white border border-emerald-200 rounded-lg space-y-2 text-xs">
                  <div className="font-semibold text-emerald-800">
                    Reset finished · {resetResult.totalDeleted} records deleted
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-neutral-600">
                    {Object.entries(resetResult.counts)
                      .filter(([, n]) => n > 0)
                      .map(([k, n]) => (
                        <span key={k}>
                          {k}: {n}
                        </span>
                      ))}
                  </div>
                  {resetResult.errors.length > 0 && (
                    <div className="pt-2 border-t border-neutral-100 text-[11px] text-amber-800 space-y-0.5">
                      <div className="font-semibold">Some paths reported issues:</div>
                      {resetResult.errors.slice(0, 8).map((errText, idx) => (
                        <div key={idx} className="font-mono break-all">
                          {errText}
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-[11px] text-neutral-500">
                    Remember to ask me to remove this temporary button once you are done resetting.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TEACHGRAM-DB Explorer Tab */}
      {subTab === 'database' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search record title, ID, handle, or institution..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-neutral-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-neutral-300"
              />
            </div>
            <select
              aria-label="Filter by record type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as TeachGramRecordType | 'all')
              }
              className="px-3 py-2 text-xs bg-neutral-100 rounded-lg text-neutral-800 focus:outline-none cursor-pointer"
            >
              <option value="all">All Record Types ({dbRecords.length})</option>
              {RECORD_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {rt} ({recordTypeCounts[rt] || 0})
                </option>
              ))}
            </select>
          </div>

          <div className="border border-neutral-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Record</th>
                    <th className="py-2.5 px-4 font-medium">Owner & Role</th>
                    <th className="py-2.5 px-4 font-medium">Institution</th>
                    <th className="py-2.5 px-4 font-medium">Visibility</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                    <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredDbRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-neutral-500"
                      >
                        No matching TEACHGRAM-DB records found.
                      </td>
                    </tr>
                  ) : (
                    filteredDbRecords.map((rec) => {
                      const canEdit = isVerifiedAdmin && !rec.isStarter;
                      const isBusy = busyId === rec.recordId;
                      return (
                        <tr key={rec.recordId} className="hover:bg-neutral-50">
                          <td className="py-3 px-4 max-w-[240px]">
                            <div className="font-semibold text-neutral-900 truncate">
                              {rec.title}
                            </div>
                            <div className="text-[11px] font-mono text-neutral-500 truncate">
                              {rec.recordType} · {rec.discipline}
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="text-neutral-800">@{rec.ownerHandle}</div>
                            {canEdit ? (
                              <select
                                aria-label={`Role for ${rec.title}`}
                                value={rec.ownerRole}
                                disabled={isBusy}
                                onChange={async (e) => {
                                  setBusyId(rec.recordId);
                                  try {
                                    await onUpdateDbRecord(rec.recordId, {
                                      ownerRole: e.target.value as TeachGramRole,
                                    });
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="mt-1 text-[11px] bg-neutral-100 rounded px-1.5 py-0.5 text-neutral-700 cursor-pointer"
                              >
                                {TEACHGRAM_ROLES.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.id}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <div className="text-[11px] text-neutral-500">
                                {rec.ownerRole}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 max-w-[160px] truncate">
                            {rec.institutionName}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {canEdit ? (
                              <select
                                aria-label={`Visibility for ${rec.title}`}
                                value={rec.visibility}
                                disabled={isBusy}
                                onChange={async (e) => {
                                  setBusyId(rec.recordId);
                                  try {
                                    await onUpdateDbRecord(rec.recordId, {
                                      visibility: e.target
                                        .value as TeachGramVisibility,
                                    });
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="text-xs bg-neutral-100 rounded px-2 py-1 text-neutral-800 cursor-pointer"
                              >
                                {DB_VISIBILITIES.map((v) => (
                                  <option key={v} value={v}>
                                    {v}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-neutral-600">{rec.visibility}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {canEdit ? (
                              <select
                                aria-label={`Status for ${rec.title}`}
                                value={rec.status}
                                disabled={isBusy}
                                onChange={async (e) => {
                                  setBusyId(rec.recordId);
                                  try {
                                    await onUpdateDbRecord(rec.recordId, {
                                      status: e.target.value as TeachGramStatus,
                                    });
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="text-xs bg-neutral-100 rounded px-2 py-1 text-neutral-800 cursor-pointer"
                              >
                                {DB_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-neutral-600">
                                {rec.isStarter ? `${rec.status} (starter)` : rec.status}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {canEdit ? (
                              confirmDeleteId === rec.recordId ? (
                                <span className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={async () => {
                                      setBusyId(rec.recordId);
                                      try {
                                        await onDeleteDbRecord(rec.recordId);
                                        setConfirmDeleteId(null);
                                      } finally {
                                        setBusyId(null);
                                      }
                                    }}
                                    className="font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-neutral-500 hover:text-neutral-900 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(rec.recordId)}
                                  aria-label={`Delete ${rec.title}`}
                                  className="p-1 text-neutral-400 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )
                            ) : (
                              <span className="text-[11px] text-neutral-400">
                                {rec.isStarter ? 'Seeded' : 'Locked'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Lessons Moderation Tab */}
      {subTab === 'lessons' && (
        <div className="space-y-4">
          <div className="relative">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter lessons by title, author handle, or discipline..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-neutral-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-neutral-300"
            />
          </div>

          <div className="border border-neutral-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Lesson</th>
                    <th className="py-2.5 px-4 font-medium">Source</th>
                    <th className="py-2.5 px-4 font-medium">Visibility</th>
                    <th className="py-2.5 px-4 font-medium">Likes</th>
                    <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredLessons.map((lesson) => {
                    const canModerate =
                      isVerifiedAdmin && lesson.source === 'community';
                    const isBusy = busyId === lesson.id;
                    return (
                      <tr key={lesson.id} className="hover:bg-neutral-50">
                        <td className="py-3 px-4 max-w-[280px]">
                          <div className="font-semibold text-neutral-900 truncate">
                            {lesson.title}
                          </div>
                          <div className="text-[11px] text-neutral-500 truncate">
                            @{lesson.authorHandle} · {lesson.discipline}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-neutral-600 whitespace-nowrap">
                          {lesson.source === 'community' ? 'Firestore' : 'Curated'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              lesson.visibility === 'published'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {lesson.visibility === 'published' ? (
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{lesson.visibility}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-neutral-700 whitespace-nowrap">
                          {lesson.likesCount}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                          <button
                            type="button"
                            onClick={() => onSelectLesson(lesson)}
                            className="font-semibold text-blue-500 hover:text-blue-700 cursor-pointer"
                          >
                            Inspect
                          </button>
                          {canModerate && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  setBusyId(lesson.id);
                                  try {
                                    await onToggleLessonVisibility(lesson);
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="font-medium text-neutral-700 hover:text-neutral-900 cursor-pointer"
                              >
                                {lesson.visibility === 'published'
                                  ? 'Move to Draft'
                                  : 'Publish'}
                              </button>
                              {confirmDeleteId === lesson.id ? (
                                <span className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={async () => {
                                      setBusyId(lesson.id);
                                      try {
                                        await onDeleteLesson(lesson);
                                        setConfirmDeleteId(null);
                                      } finally {
                                        setBusyId(null);
                                      }
                                    }}
                                    className="font-semibold text-red-600 cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-neutral-500 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(lesson.id)}
                                  className="text-red-600 hover:text-red-700 cursor-pointer"
                                >
                                  Delete
                                </button>
                              )}
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Verifications (2,500 FRW MoMo) Tab */}
      {subTab === 'verifications' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-neutral-900">
                Account Verification Payments (2,500 FRW)
              </h2>
              <p className="text-xs text-neutral-500">
                Confirm Mobile Money payments sent to{' '}
                <span className="font-mono font-semibold">0795500613</span> or
                code <span className="font-mono font-semibold">1654972</span>.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              {(['all', 'pending', 'approved', 'rejected'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setVerifFilter(st)}
                    className={`px-3 py-1.5 rounded-lg font-semibold capitalize cursor-pointer ${
                      verifFilter === st
                        ? 'bg-neutral-900 text-white'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>

          {!isVerifiedAdmin ? (
            <div className="border border-neutral-200 rounded-lg p-8 text-center text-xs text-neutral-500">
              Sign in as an authorized administrator above to inspect user MoMo
              payment proofs and approve Verified Badges.
            </div>
          ) : filteredVerifications.length === 0 ? (
            <div className="border border-neutral-200 rounded-lg p-10 text-center text-sm text-neutral-500">
              No verification payment submissions match this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredVerifications.map((req) => {
                const isBusy = busyId === req.userId;
                const noteVal =
                  verifNotes[req.userId] ?? req.adminNote ?? '';
                return (
                  <div
                    key={req.userId}
                    className="border border-neutral-200 rounded-xl p-4 bg-white space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-neutral-900">
                            {req.userName}
                          </span>
                          <span className="text-xs text-neutral-500">
                            @{req.userHandle}
                          </span>
                          {verifiedUserIds.has(req.userId) && (
                            <VerifiedBadge className="w-4 h-4" />
                          )}
                        </div>
                        <div className="text-xs text-neutral-600 mt-0.5 tabular-nums">
                          Paid{' '}
                          <span className="font-mono font-semibold text-neutral-900">
                            {req.amountFrw} {req.currency}
                          </span>{' '}
                          to{' '}
                          <span className="font-mono font-semibold text-blue-600">
                            {req.payToTarget}
                          </span>{' '}
                          from{' '}
                          <span className="font-mono">{req.payerPhone}</span> ·
                          Ref:{' '}
                          <span className="font-mono font-semibold">
                            {req.transactionRef}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`text-xs font-semibold capitalize self-start sm:self-center ${
                          req.status === 'approved'
                            ? 'text-emerald-700'
                            : req.status === 'rejected'
                            ? 'text-rose-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        value={noteVal}
                        onChange={(e) =>
                          setVerifNotes((prev) => ({
                            ...prev,
                            [req.userId]: e.target.value,
                          }))
                        }
                        maxLength={BLUEPRINT_LIMITS.adminNoteMax}
                        placeholder="Optional admin confirmation or rejection note..."
                        className="flex-1 px-3 py-1.5 text-xs border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            setBusyId(req.userId);
                            try {
                              await onApproveVerification(
                                req,
                                noteVal.trim() ||
                                  'Payment of 2,500 FRW verified.'
                              );
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="px-3.5 py-1.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg disabled:opacity-50 cursor-pointer"
                        >
                          Approve & Verify
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            setBusyId(req.userId);
                            try {
                              await onRejectVerification(
                                req,
                                noteVal.trim() ||
                                  'Payment reference not confirmed yet. Please check and resubmit.'
                              );
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="px-3 py-1.5 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-rose-700 rounded-lg disabled:opacity-50 cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Users & Admins Tab */}
      {subTab === 'users' && (
        <div className="space-y-6">
          {/* Authorized Admins Section */}
          <div className="border border-neutral-200 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-neutral-900">
                  Authorized Administrators (/admins)
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Enforced server-side via Firestore security rules.
                </p>
              </div>
            </div>

            <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-lg">
              <div className="px-4 py-3 flex items-center justify-between gap-4 text-xs bg-neutral-50">
                <div>
                  <div className="font-semibold text-neutral-900">
                    Primary Platform Admin
                  </div>
                  <div className="text-neutral-500">{PRIMARY_ADMIN_EMAIL}</div>
                </div>
                <span className="font-semibold text-emerald-700">
                  Bootstrapped Root
                </span>
              </div>

              {adminMembers.map((adm) => (
                <div
                  key={adm.uid}
                  className="px-4 py-3 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-neutral-900 truncate">
                      {adm.displayName}
                    </div>
                    <div className="text-neutral-500 truncate">
                      {adm.email} · <span className="font-mono">{adm.uid}</span>
                    </div>
                  </div>
                  {isVerifiedAdmin && (
                    <button
                      type="button"
                      onClick={() => onRevokeAdmin(adm.uid)}
                      className="text-xs font-medium text-red-600 hover:text-red-700 shrink-0 cursor-pointer"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>

            {isVerifiedAdmin && (
              <form
                onSubmit={handleGrantSubmit}
                className="pt-2 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
              >
                <div>
                  <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                    Firebase User UID
                  </label>
                  <input
                    type="text"
                    value={adminUid}
                    onChange={(e) => setAdminUid(e.target.value)}
                    placeholder="uid_..."
                    maxLength={BLUEPRINT_LIMITS.maxIdLength}
                    required
                    className="w-full px-3 py-2 text-xs font-mono border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="educator@school.org"
                    maxLength={160}
                    required
                    className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Full Name"
                    maxLength={BLUEPRINT_LIMITS.displayNameMax}
                    className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={granting}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{granting ? 'Granting...' : 'Grant Admin'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Educators Directory Table */}
          <div className="border border-neutral-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 bg-neutral-50">
              <h2 className="font-display text-sm font-semibold text-neutral-900">
                Registered Educators & Campus Members ({educators.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-200 text-neutral-500">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Member</th>
                    <th className="py-2.5 px-4 font-medium">Discipline</th>
                    <th className="py-2.5 px-4 font-medium">Lessons</th>
                    <th className="py-2.5 px-4 font-medium">TEACHGRAM-DB Role</th>
                    <th className="py-2.5 px-4 font-medium text-right">
                      Verified Badge
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {educators.map((edu) => {
                    const dbProf = profileDbByOwner.get(edu.uid);
                    const isVerifiedUser = verifiedUserIds.has(edu.uid);
                    return (
                      <tr key={edu.uid} className="hover:bg-neutral-50">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-neutral-900 flex items-center gap-1.5">
                            <span>{edu.displayName}</span>
                            {isVerifiedUser && <VerifiedBadge />}
                          </div>
                          <div className="text-[11px] text-neutral-500">
                            @{edu.handle}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-neutral-600">
                          {edu.discipline}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-neutral-700">
                          {edu.lessonsCount}
                        </td>
                        <td className="py-3 px-4">
                          {dbProf && isVerifiedAdmin && !dbProf.isStarter ? (
                            <select
                              aria-label={`Workspace role for ${edu.displayName}`}
                              value={dbProf.ownerRole}
                              onChange={(e) =>
                                onUpdateDbRecord(dbProf.recordId, {
                                  ownerRole: e.target.value as TeachGramRole,
                                })
                              }
                              className="text-xs bg-neutral-100 rounded px-2 py-1 text-neutral-800 cursor-pointer"
                            >
                              {TEACHGRAM_ROLES.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-neutral-500">
                              {dbProf
                                ? TEACHGRAM_ROLES.find(
                                    (r) => r.id === dbProf.ownerRole
                                  )?.label || dbProf.ownerRole
                                : edu.isCommunity
                                ? 'Member'
                                : 'Curated Educator'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {!edu.isCommunity ? (
                            <span className="text-[11px] text-neutral-400">
                              Starter
                            </span>
                          ) : isVerifiedAdmin ? (
                            isVerifiedUser ? (
                              <button
                                type="button"
                                onClick={() => onRevokeVerifiedBadge(edu.uid)}
                                className="text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
                              >
                                Revoke Badge
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  onGrantVerifiedBadge({
                                    uid: edu.uid,
                                    handle: edu.handle,
                                  })
                                }
                                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                              >
                                Grant Badge
                              </button>
                            )
                          ) : isVerifiedUser ? (
                            <span className="text-xs font-semibold text-blue-600">
                              Verified
                            </span>
                          ) : (
                            <span className="text-[11px] text-neutral-400">
                              Unverified
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Moderation Reports Tab */}
      {subTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              {(['all', 'open', 'resolved'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setReportFilter(status)}
                  className={`px-3 py-1.5 rounded-lg font-semibold capitalize cursor-pointer ${
                    reportFilter === status
                      ? 'bg-neutral-900 text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {filteredReports.length === 0 ? (
            <div className="border border-neutral-200 rounded-lg p-10 text-center text-sm text-neutral-500">
              No moderation reports match the selected filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map((rep) => (
                <div
                  key={rep.recordId}
                  className="border border-neutral-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs text-neutral-500">
                      Reported by {rep.ownerName} (@{rep.ownerHandle}) ·{' '}
                      <span
                        className={`font-semibold ${
                          rep.status === 'resolved'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {rep.status}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-neutral-900">
                      {rep.title}
                    </div>
                    <p className="text-xs text-neutral-600">{rep.summary}</p>
                  </div>

                  {isVerifiedAdmin && !rep.isStarter && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDbRecord(rep.recordId, {
                            status:
                              rep.status === 'resolved' ? 'open' : 'resolved',
                          })
                        }
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                          rep.status === 'resolved'
                            ? 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                            : 'bg-emerald-700 text-white hover:bg-emerald-800'
                        }`}
                      >
                        {rep.status === 'resolved'
                          ? 'Reopen'
                          : 'Mark Resolved'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDbRecord(rep.recordId)}
                        aria-label={`Delete report ${rep.title}`}
                        className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
