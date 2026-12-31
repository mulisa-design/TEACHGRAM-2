import {
  createUserWithEmailAndPassword,
  RecaptchaVerifier,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  finishGoogleRedirectSignIn,
  getReadableAuthError,
  googleProvider,
  handleFirestoreError,
  handleGoogleSignIn,
  OperationType,
  signInWithGoogleSmart,
} from '../firebase';
import {
  AUTHORIZED_ADMIN_EMAILS,
  BLUEPRINT_LIMITS,
  DISCIPLINES,
  VERIFICATION_PAYMENT,
  type AdminMemberItem,
  type ConceptDropStory,
  type ConceptStoryDraft,
  type ConversationItem,
  type DirectMessageItem,
  type DirectMessageType,
  type Discipline,
  type EducatorItem,
  type FriendConnectionItem,
  type FriendRequestItem,
  type LessonCommentItem,
  type LessonItem,
  type LessonMediaItem,
  type LessonSlide,
  type LocaleCode,
  type MediaAspect,
  type MediaFilter,
  type QuizProgressRecord,
  type TeachGramDbRecord,
  type TeachGramMetrics,
  type TeachGramRecordType,
  type TeachGramRole,
  type TeachGramStatus,
  type TeachGramVisibility,
  type VerificationPaymentMethod,
  type VerificationPayToTarget,
  type VerificationRequestItem,
  type VerificationStatus,
  type VerificationSubmissionDraft,
  type VisualTheme,
} from '../types/teachgram';

function clampText(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function makeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'TG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase().slice(0, 4);
}

function sanitizeHandle(raw: string, fallbackUid: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, BLUEPRINT_LIMITS.handleMax);
  if (cleaned.length >= BLUEPRINT_LIMITS.handleMin) {
    return cleaned;
  }
  return `edu_${fallbackUid.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'user'}`;
}

function sanitizeTags(tags: string[]): string[] {
  return tags
    .map((t) => clampText(t, BLUEPRINT_LIMITS.tagMax))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.maxTags);
}

function mapTeachGramDbDoc(id: string, d: Record<string, unknown>): TeachGramDbRecord {
  const createdAtMs =
    d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
  const updatedAtMs =
    d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : createdAtMs;
  const rawMetrics = (d.metrics || {}) as Partial<TeachGramMetrics>;
  const rawDetails = (d.details || {}) as Record<string, string | number | boolean>;

  return {
    recordId: String(d.recordId || id),
    recordType: String(d.recordType || 'course') as TeachGramRecordType,
    ownerId: String(d.ownerId || ''),
    ownerName: String(d.ownerName || 'TeachGram User'),
    ownerHandle: String(d.ownerHandle || 'user'),
    ownerRole: String(d.ownerRole || 'student') as TeachGramRole,
    institutionName: String(d.institutionName || 'TeachGram Open Campus'),
    discipline: String(d.discipline || 'Physics') as Discipline,
    title: String(d.title || 'Untitled'),
    summary: String(d.summary || ''),
    visibility: String(d.visibility || 'public') as TeachGramVisibility,
    status: String(d.status || 'active') as TeachGramStatus,
    locale: String(d.locale || 'en') as LocaleCode,
    tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
    metrics: {
      likes: Number(rawMetrics.likes ?? 0),
      views: Number(rawMetrics.views ?? 0),
      completions: Number(rawMetrics.completions ?? 0),
      score: Number(rawMetrics.score ?? 0),
      maxScore: Number(rawMetrics.maxScore ?? 100),
    },
    details: rawDetails,
    createdAtMs,
    updatedAtMs,
  };
}

export interface FormattedAuthError {
  code: string;
  message: string;
  silent?: boolean;
}

export function formatAuthError(error: unknown): FormattedAuthError {
  const errObj = (error || {}) as { code?: string; message?: string };
  const code = typeof errObj.code === 'string' ? errObj.code : '';
  const rawMessage =
    error instanceof Error ? error.message : String(error || 'Sign-in failed.');

  const resolvedCode =
    code ||
    (rawMessage.includes('PASSWORD_LOGIN_DISABLED') ||
    rawMessage.includes('ADMIN_ONLY_OPERATION')
      ? 'auth/operation-not-allowed'
      : rawMessage.includes('INVALID_LOGIN_CREDENTIALS')
      ? 'auth/invalid-credential'
      : '');

  switch (resolvedCode) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return { code: resolvedCode, message: '', silent: true };
    case 'auth/popup-blocked':
      return {
        code: resolvedCode,
        message:
          'Popup blocked by your browser. Allow popups for this site (or open TeachGram in a new tab) and click Sign in again.',
      };
    case 'auth/unauthorized-domain': {
      const host =
        typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return {
        code: resolvedCode,
        message: `Domain "${host}" yanze kuri authDomain (${auth.app.options.authDomain}).`,
      };
    }
    case 'auth/operation-not-allowed':
      return {
        code: resolvedCode,
        message:
          'This sign-in method (Email/Password or Phone) is disabled in Firebase Console. Use Google Sign-In instead, or enable it under Authentication → Sign-in method.',
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return {
        code: resolvedCode,
        message:
          'Invalid email or password. Double-check your credentials or switch to Create Account if this account has not been created yet.',
      };
    case 'auth/user-not-found':
      return {
        code: resolvedCode,
        message:
          'No account found for this email. Switch to Create Account to register it first.',
      };
    case 'auth/email-already-in-use':
      return {
        code: resolvedCode,
        message: 'This email already has an account. Switch to Sign in.',
      };
    case 'auth/invalid-email':
      return {
        code: resolvedCode,
        message: 'Please enter a valid email address.',
      };
    case 'auth/weak-password':
      return {
        code: resolvedCode,
        message: 'Password must be at least 6 characters long.',
      };
    case 'auth/too-many-requests':
      return {
        code: resolvedCode,
        message:
          'Too many failed sign-in attempts. Please wait a few minutes and try again.',
      };
    case 'auth/network-request-failed':
      return {
        code: resolvedCode,
        message:
          'Network error contacting Firebase Auth. Check your internet connection and try again.',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code: resolvedCode,
        message:
          'An account already exists with this email using a different sign-in method. Please sign in with Google.',
      };
    case 'auth/user-disabled':
      return {
        code: resolvedCode,
        message: 'This account has been disabled by an administrator.',
      };
    case 'auth/invalid-phone-number':
    case 'auth/missing-phone-number':
      return {
        code: resolvedCode,
        message:
          'Enter a valid phone number with country code (for example, +250795500613).',
      };
    case 'auth/invalid-verification-code':
      return {
        code: resolvedCode,
        message: 'Invalid 6-digit verification code. Please check the SMS and try again.',
      };
    case 'auth/code-expired':
      return {
        code: resolvedCode,
        message: 'That verification code expired. Please request a new SMS code.',
      };
    case 'auth/captcha-check-failed':
      return {
        code: resolvedCode,
        message: 'Security verification failed. Refresh the page and try sending the SMS code again.',
      };
    case 'auth/quota-exceeded':
      return {
        code: resolvedCode,
        message: 'SMS quota exceeded for this project. Try signing in with Email or Google.',
      };
    case 'auth/internal-error':
      return {
        code: resolvedCode,
        message:
          'Firebase sign-in hit an internal error. Refresh the page and try again, or open the app in a new tab.',
      };
    default:
      return {
        code: resolvedCode || 'auth/unknown',
        message: rawMessage || 'Unable to complete sign-in. Please try again.',
      };
  }
}

export function isUserAccountVerified(user: User | null): boolean {
  if (!user) return false;
  return Boolean(
    user.emailVerified || (user.phoneNumber && user.phoneNumber.length >= 6)
  );
}

export function normalizePhoneNumber(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-()]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) return cleaned;
  // Local Rwanda mobile number convenience (078/079/072/073 -> +2507...)
  if (/^07\d{8}$/.test(cleaned)) {
    return `+250${cleaned.slice(1)}`;
  }
  if (/^2507\d{8}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  return cleaned;
}

function sanitizeStoredPhone(raw: string): string {
  return raw.replace(/[^0-9+\-\s]/g, '').trim().slice(0, BLUEPRINT_LIMITS.payerPhoneMax);
}

let activeRecaptchaVerifier: RecaptchaVerifier | null = null;
let pendingRegistrationPhone = '';

export {
  finishGoogleRedirectSignIn,
  getReadableAuthError,
  googleProvider,
  handleGoogleSignIn,
  signInWithGoogleSmart,
};

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

// Call directly on button click (no await before it)
export async function loginWithGoogle(): Promise<void> {
  await signInWithRedirect(auth, googleProvider);
}

// Run once on app mount to finish redirect sign-in
export const handleGoogleRedirect = finishGoogleRedirectSignIn;

export async function signInWithEmail(
  email: string,
  password: string
): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName?: string,
  phone?: string
): Promise<User> {
  pendingRegistrationPhone = phone ? sanitizeStoredPhone(phone) : '';
  const cred = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
  const cleanName = clampText(displayName || '', BLUEPRINT_LIMITS.displayNameMax);
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
  }
  await sendEmailVerification(cred.user);
  return cred.user;
}

export function clearRecaptchaVerifier(): void {
  if (activeRecaptchaVerifier) {
    try {
      activeRecaptchaVerifier.clear();
    } catch {
      // ignore cleanup errors if DOM node already unmounted
    }
    activeRecaptchaVerifier = null;
  }
}

export async function sendPhoneOtp(
  rawPhone: string,
  containerElement: HTMLElement
): Promise<ConfirmationResult> {
  const formatted = normalizePhoneNumber(rawPhone);
  if (!/^\+\d{8,15}$/.test(formatted)) {
    const err = new Error(
      'Enter a valid phone number with country code (for example, +250795500613).'
    ) as Error & { code?: string };
    err.code = 'auth/invalid-phone-number';
    throw err;
  }
  clearRecaptchaVerifier();
  activeRecaptchaVerifier = new RecaptchaVerifier(auth, containerElement, {
    size: 'invisible',
  });
  try {
    return await signInWithPhoneNumber(auth, formatted, activeRecaptchaVerifier);
  } catch (err) {
    clearRecaptchaVerifier();
    throw err;
  }
}

export async function confirmPhoneOtp(
  confirmation: ConfirmationResult,
  code: string,
  displayName?: string
): Promise<User> {
  const cred = await confirmation.confirm(code.trim());
  const cleanName = clampText(displayName || '', BLUEPRINT_LIMITS.displayNameMax);
  if (cleanName && !cred.user.displayName) {
    await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
  }
  clearRecaptchaVerifier();
  return cred.user;
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function signOutUser(): Promise<void> {
  clearRecaptchaVerifier();
  pendingRegistrationPhone = '';
  await signOut(auth);
}

export function buildFallbackProfile(user: User): EducatorItem {
  const rawBase =
    (user.displayName || '').trim() ||
    (user.email?.split('@')[0] || '').trim() ||
    (user.phoneNumber ? `member_${user.phoneNumber.replace(/\D/g, '').slice(-4)}` : '') ||
    'Educator';
  const displayName =
    clampText(rawBase, BLUEPRINT_LIMITS.displayNameMax) || 'Educator';
  const handle = sanitizeHandle(
    user.email?.split('@')[0] ||
      (user.phoneNumber ? `user_${user.phoneNumber.replace(/\D/g, '').slice(-6)}` : displayName),
    user.uid
  );
  const initials = makeInitials(displayName);
  return {
    uid: user.uid,
    displayName,
    handle,
    discipline: 'Physics',
    bio: 'Sharing concise visual micro-lessons and studio notes on TeachGram.',
    avatarInitials: initials,
    lessonsCount: 0,
    isCommunity: true,
  };
}

export async function ensureUserRecords(user: User): Promise<EducatorItem> {
  const uid = user.uid;
  const educatorPath = `educators/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  const fallback = buildFallbackProfile(user);
  const displayName = fallback.displayName;
  const handle = fallback.handle;
  const initials = fallback.avatarInitials;
  const resolvedPhone = sanitizeStoredPhone(
    user.phoneNumber || pendingRegistrationPhone || ''
  );

  // Ensure private PII document exists
  try {
    const privateRef = doc(db, 'users', uid, 'private', 'info');
    const privateSnap = await getDoc(privateRef);
    const emailValue =
      clampText((user.email || '').trim(), 160) ||
      `phone_${uid.slice(0, 10)}@teachgram.app`;
    if (!privateSnap.exists()) {
      await setDoc(privateRef, {
        uid,
        email: emailValue,
        displayName,
        ...(resolvedPhone ? { phone: resolvedPhone } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (resolvedPhone && !privateSnap.data()?.phone) {
      await updateDoc(privateRef, {
        phone: resolvedPhone,
        updatedAt: serverTimestamp(),
      });
    }
    pendingRegistrationPhone = '';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  // Ensure public educator profile exists
  try {
    const educatorRef = doc(db, 'educators', uid);
    const educatorSnap = await getDoc(educatorRef);
    if (!educatorSnap.exists()) {
      await setDoc(educatorRef, {
        uid,
        displayName,
        handle,
        discipline: 'Physics',
        bio: 'Sharing concise visual micro-lessons and studio notes on TeachGram.',
        avatarInitials: initials,
        lessonsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return fallback;
    }

    const d = educatorSnap.data();
    return {
      uid: String(d.uid || uid),
      displayName: String(d.displayName || displayName),
      handle: String(d.handle || handle),
      discipline: (d.discipline || 'Physics') as Discipline,
      bio: String(d.bio || ''),
      avatarInitials: String(d.avatarInitials || initials),
      lessonsCount: Number(d.lessonsCount ?? 0),
      isCommunity: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, educatorPath);
  }
}

export async function syncProfileToTeachGramDb(
  user: User,
  profile: EducatorItem,
  role: TeachGramRole,
  institutionName: string,
  locale: LocaleCode
): Promise<TeachGramDbRecord> {
  const recordId = `profile_${user.uid}`;
  const path = `TEACHGRAM-DB/${recordId}`;
  const cleanInstitution =
    clampText(institutionName || '', BLUEPRINT_LIMITS.institutionMax) ||
    'TeachGram Open Campus';
  const cleanOwnerName =
    clampText(profile.displayName || '', BLUEPRINT_LIMITS.displayNameMax) ||
    'Educator';
  const cleanSummary =
    clampText(profile.bio || '', BLUEPRINT_LIMITS.captionMax) ||
    'TeachGram member profile.';

  try {
    const ref = doc(db, 'TEACHGRAM-DB', recordId);
    const existingSnap = await getDoc(ref);
    const existingData = existingSnap.exists()
      ? (existingSnap.data() as Record<string, unknown>)
      : null;
    const prevMetrics = (existingData?.metrics || {}) as Partial<TeachGramMetrics>;

    const mutablePayload = {
      ownerName: cleanOwnerName,
      ownerHandle: sanitizeHandle(profile.handle, user.uid),
      ownerRole: role,
      institutionName: cleanInstitution,
      discipline: profile.discipline,
      title: clampText(`${cleanOwnerName} (${role})`, BLUEPRINT_LIMITS.dbTitleMax),
      summary: cleanSummary,
      visibility: 'public' as const,
      status: 'active' as const,
      locale,
      tags: sanitizeTags([role, profile.discipline.toLowerCase()]),
      metrics: {
        likes: Number(prevMetrics.likes ?? 0),
        views: Math.max(1, Number(prevMetrics.views ?? 1)),
        completions: Math.max(0, profile.lessonsCount),
        score: Number(prevMetrics.score ?? 0),
        maxScore: Math.max(0, Number(prevMetrics.maxScore ?? 100)),
      },
      details: {
        avatarInitials: profile.avatarInitials,
        lessonsCount: profile.lessonsCount,
      },
      updatedAt: serverTimestamp(),
    };

    if (!existingSnap.exists()) {
      await setDoc(ref, {
        recordId,
        recordType: 'profile' as const,
        ownerId: user.uid,
        ...mutablePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, mutablePayload);
    }

    return {
      recordId,
      recordType: 'profile' as const,
      ownerId: user.uid,
      ...mutablePayload,
      createdAtMs:
        existingData?.createdAt instanceof Timestamp
          ? existingData.createdAt.toMillis()
          : Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchTeachGramDbRecords(
  uid: string | null
): Promise<TeachGramDbRecord[]> {
  const path = 'TEACHGRAM-DB';
  try {
    const publicQuery = query(
      collection(db, 'TEACHGRAM-DB'),
      where('visibility', '==', 'public'),
      limit(60)
    );
    const publicSnap = await getDocs(publicQuery);
    const byId = new Map<string, TeachGramDbRecord>();
    publicSnap.docs.forEach((d) => {
      byId.set(d.id, mapTeachGramDbDoc(d.id, d.data() as Record<string, unknown>));
    });

    if (uid) {
      const ownQuery = query(
        collection(db, 'TEACHGRAM-DB'),
        where('ownerId', '==', uid),
        limit(40)
      );
      const ownSnap = await getDocs(ownQuery);
      ownSnap.docs.forEach((d) => {
        byId.set(d.id, mapTeachGramDbDoc(d.id, d.data() as Record<string, unknown>));
      });
    }

    return Array.from(byId.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateTeachGramDbInput {
  recordType: TeachGramRecordType;
  discipline: Discipline;
  title: string;
  summary: string;
  visibility?: TeachGramVisibility;
  status?: TeachGramStatus;
  tags?: string[];
  metrics?: Partial<TeachGramMetrics>;
  details?: Record<string, string | number | boolean>;
}

export async function createTeachGramDbRecord(
  user: User,
  profile: EducatorItem,
  role: TeachGramRole,
  institutionName: string,
  locale: LocaleCode,
  input: CreateTeachGramDbInput
): Promise<TeachGramDbRecord> {
  const recordId = `${input.recordType}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `TEACHGRAM-DB/${recordId}`;

  const cleanTitle = clampText(input.title || 'Untitled Record', BLUEPRINT_LIMITS.dbTitleMax);
  const cleanSummary = clampText(input.summary || 'No summary provided.', BLUEPRINT_LIMITS.captionMax);
  const cleanInstitution = clampText(
    institutionName || 'TeachGram Open Campus',
    BLUEPRINT_LIMITS.institutionMax
  );
  const cleanTags = sanitizeTags(input.tags || [input.discipline.toLowerCase()]);
  const metrics: TeachGramMetrics = {
    likes: Math.max(0, Math.round(input.metrics?.likes ?? 0)),
    views: Math.max(0, Math.round(input.metrics?.views ?? 1)),
    completions: Math.max(0, Math.round(input.metrics?.completions ?? 0)),
    score: Math.max(0, Math.round(input.metrics?.score ?? 0)),
    maxScore: Math.max(0, Math.round(input.metrics?.maxScore ?? 100)),
  };

  const docData = {
    recordId,
    recordType: input.recordType,
    ownerId: user.uid,
    ownerName: clampText(profile.displayName, BLUEPRINT_LIMITS.displayNameMax),
    ownerHandle: sanitizeHandle(profile.handle, user.uid),
    ownerRole: role,
    institutionName: cleanInstitution,
    discipline: input.discipline,
    title: cleanTitle,
    summary: cleanSummary,
    visibility: input.visibility || 'public',
    status: input.status || 'active',
    locale,
    tags: cleanTags,
    metrics,
    details: input.details || {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'TEACHGRAM-DB', recordId), docData);
    return {
      ...docData,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTeachGramDbRecord(
  recordId: string,
  patch: Partial<
    Pick<
      TeachGramDbRecord,
      | 'title'
      | 'summary'
      | 'status'
      | 'visibility'
      | 'ownerRole'
      | 'institutionName'
      | 'metrics'
      | 'details'
      | 'tags'
    >
  >
): Promise<void> {
  const path = `TEACHGRAM-DB/${recordId}`;
  try {
    const cleanPatch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.title !== undefined) {
      cleanPatch.title = clampText(patch.title, BLUEPRINT_LIMITS.dbTitleMax);
    }
    if (patch.summary !== undefined) {
      cleanPatch.summary = clampText(patch.summary, BLUEPRINT_LIMITS.captionMax);
    }
    if (patch.status !== undefined) cleanPatch.status = patch.status;
    if (patch.visibility !== undefined) cleanPatch.visibility = patch.visibility;
    if (patch.ownerRole !== undefined) cleanPatch.ownerRole = patch.ownerRole;
    if (patch.institutionName !== undefined) {
      cleanPatch.institutionName = clampText(
        patch.institutionName,
        BLUEPRINT_LIMITS.institutionMax
      );
    }
    if (patch.metrics !== undefined) cleanPatch.metrics = patch.metrics;
    if (patch.details !== undefined) cleanPatch.details = patch.details;
    if (patch.tags !== undefined) cleanPatch.tags = sanitizeTags(patch.tags);

    await updateDoc(doc(db, 'TEACHGRAM-DB', recordId), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function incrementTeachGramDbMetric(
  record: TeachGramDbRecord,
  metricKey: 'likes' | 'views' | 'completions'
): Promise<TeachGramMetrics> {
  const path = `TEACHGRAM-DB/${record.recordId}`;
  const baseMetrics: TeachGramMetrics = {
    likes: Math.max(0, Math.round(Number(record.metrics?.likes) || 0)),
    views: Math.max(0, Math.round(Number(record.metrics?.views) || 0)),
    completions: Math.max(0, Math.round(Number(record.metrics?.completions) || 0)),
    score: Math.max(0, Math.round(Number(record.metrics?.score) || 0)),
    maxScore: Math.max(0, Math.round(Number(record.metrics?.maxScore) || 0)),
  };
  const nextMetrics: TeachGramMetrics = {
    ...baseMetrics,
    [metricKey]: baseMetrics[metricKey] + 1,
  };
  try {
    await updateDoc(doc(db, 'TEACHGRAM-DB', record.recordId), {
      metrics: nextMetrics,
      updatedAt: serverTimestamp(),
    });
    return nextMetrics;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTeachGramDbRecord(recordId: string): Promise<void> {
  const path = `TEACHGRAM-DB/${recordId}`;
  try {
    await deleteDoc(doc(db, 'TEACHGRAM-DB', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateEducatorProfile(
  uid: string,
  updates: {
    displayName: string;
    handle: string;
    discipline: Discipline;
    bio: string;
  },
  currentLessonsCount: number
): Promise<EducatorItem> {
  const path = `educators/${uid}`;
  const displayName = clampText(updates.displayName || 'Educator', BLUEPRINT_LIMITS.displayNameMax);
  const handle = sanitizeHandle(updates.handle, uid);
  const bio = clampText(updates.bio, BLUEPRINT_LIMITS.bioMax);
  const avatarInitials = makeInitials(displayName);

  try {
    await updateDoc(doc(db, 'educators', uid), {
      displayName,
      handle,
      discipline: updates.discipline,
      bio,
      avatarInitials,
      lessonsCount: currentLessonsCount,
      updatedAt: serverTimestamp(),
    });
    return {
      uid,
      displayName,
      handle,
      discipline: updates.discipline,
      bio,
      avatarInitials,
      lessonsCount: currentLessonsCount,
      isCommunity: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

const ALLOWED_ASPECTS = new Set<string>(['square', 'portrait', 'landscape']);
const ALLOWED_FILTERS = new Set<string>([
  'normal',
  'clarendon',
  'gingham',
  'moon',
  'lark',
  'warm',
]);

function isAllowedAspect(value: unknown): value is MediaAspect {
  return typeof value === 'string' && ALLOWED_ASPECTS.has(value);
}

function isAllowedFilter(value: unknown): value is MediaFilter {
  return typeof value === 'string' && ALLOWED_FILTERS.has(value);
}

function parseMediaItems(raw: unknown): LessonMediaItem[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const parsed: LessonMediaItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const url = typeof rec.url === 'string' ? rec.url.trim() : '';
    const type =
      rec.type === 'image' || rec.type === 'video' ? rec.type : null;
    if (!url || !type || !/^https?:\/\/.+/.test(url)) continue;
    parsed.push({
      url: url.slice(0, BLUEPRINT_LIMITS.mediaUrlMax),
      type,
      alt:
        typeof rec.alt === 'string' && rec.alt.trim()
          ? clampText(rec.alt, BLUEPRINT_LIMITS.mediaAltMax)
          : undefined,
      filter: isAllowedFilter(rec.filter) ? rec.filter : undefined,
    });
    if (parsed.length >= BLUEPRINT_LIMITS.maxCarouselMedia) break;
  }
  return parsed.length > 0 ? parsed : undefined;
}

export async function fetchPublishedLessons(): Promise<LessonItem[]> {
  const path = 'lessons';
  try {
    const q = query(
      collection(db, 'lessons'),
      where('visibility', '==', 'published'),
      limit(30)
    );
    const snap = await getDocs(q);
    const items: LessonItem[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const createdAtMs =
        d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
      return {
        id: docSnap.id,
        source: 'community',
        authorId: String(d.authorId),
        authorName: String(d.authorName),
        authorHandle: String(d.authorHandle),
        authorDiscipline: String(d.authorDiscipline),
        authorInitials: makeInitials(String(d.authorName)),
        title: String(d.title),
        caption: String(d.caption),
        discipline: d.discipline as Discipline,
        subtopic: String(d.subtopic),
        durationMinutes: Number(d.durationMinutes ?? 3),
        visibility: d.visibility === 'draft' ? 'draft' : 'published',
        visualTheme: (d.visualTheme || 'slate') as VisualTheme,
        mediaUrl: typeof d.mediaUrl === 'string' && d.mediaUrl ? d.mediaUrl : undefined,
        mediaType:
          d.mediaType === 'image' || d.mediaType === 'video'
            ? d.mediaType
            : undefined,
        imageUrl:
          d.mediaType === 'image' && typeof d.mediaUrl === 'string' && d.mediaUrl
            ? d.mediaUrl
            : undefined,
        imageAlt:
          typeof d.mediaAlt === 'string' && d.mediaAlt ? d.mediaAlt : undefined,
        mediaAspect: isAllowedAspect(d.mediaAspect) ? d.mediaAspect : undefined,
        mediaFilter: isAllowedFilter(d.mediaFilter) ? d.mediaFilter : undefined,
        mediaItems: parseMediaItems(d.mediaItems),
        slides: Array.isArray(d.slides) ? (d.slides as LessonSlide[]) : [],
        quizQuestion: String(d.quizQuestion || ''),
        quizOptions: Array.isArray(d.quizOptions) ? d.quizOptions.map(String) : [],
        quizCorrectIndex: Number(d.quizCorrectIndex ?? 0),
        quizExplanation: String(d.quizExplanation || ''),
        likesCount: Number(d.likesCount ?? 0),
        commentsCount: Number(d.commentsCount ?? 0),
        createdAtMs,
      };
    });
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCommunityEducators(): Promise<EducatorItem[]> {
  const path = 'educators';
  try {
    const q = query(
      collection(db, 'educators'),
      where('discipline', 'in', DISCIPLINES),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        uid: String(d.uid),
        displayName: String(d.displayName),
        handle: String(d.handle),
        discipline: d.discipline as Discipline,
        bio: String(d.bio || ''),
        avatarInitials: String(d.avatarInitials || makeInitials(String(d.displayName))),
        lessonsCount: Number(d.lessonsCount ?? 0),
        isCommunity: true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface NewLessonDraft {
  title: string;
  caption: string;
  discipline: Discipline;
  subtopic: string;
  durationMinutes: number;
  visualTheme: VisualTheme;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  mediaAlt?: string;
  mediaAspect?: MediaAspect;
  mediaFilter?: MediaFilter;
  mediaItems?: LessonMediaItem[];
  slides: LessonSlide[];
  quizQuestion: string;
  quizOptions: string[];
  quizCorrectIndex: number;
  quizExplanation: string;
}

export async function publishLesson(
  user: User,
  profile: EducatorItem,
  draft: NewLessonDraft,
  role: TeachGramRole = 'teacher',
  institutionName = 'TeachGram Open Campus',
  locale: LocaleCode = 'en'
): Promise<LessonItem> {
  const lessonId = `lesson_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `lessons/${lessonId}`;

  const cleanSlides: LessonSlide[] = draft.slides
    .slice(0, BLUEPRINT_LIMITS.maxSlides)
    .map((s) => ({
      heading: clampText(s.heading || 'Key Concept', BLUEPRINT_LIMITS.slideHeadingMax),
      body: clampText(s.body || 'Concept summary.', BLUEPRINT_LIMITS.slideBodyMax),
      formula: clampText(s.formula || '', BLUEPRINT_LIMITS.slideFormulaMax),
    }));

  if (cleanSlides.length === 0) {
    cleanSlides.push({
      heading: 'Core Idea',
      body: clampText(draft.caption, BLUEPRINT_LIMITS.slideBodyMax),
      formula: '',
    });
  }

  const cleanOptions = draft.quizOptions
    .map((o) => clampText(o, BLUEPRINT_LIMITS.quizOptionMax))
    .filter(Boolean)
    .slice(0, 4);

  const safeCorrectIdx = Math.min(
    Math.max(0, draft.quizCorrectIndex),
    Math.max(0, cleanOptions.length - 1)
  );

  const title = clampText(draft.title, BLUEPRINT_LIMITS.titleMax);
  const caption = clampText(draft.caption, BLUEPRINT_LIMITS.captionMax);
  const subtopic = clampText(draft.subtopic, BLUEPRINT_LIMITS.subtopicMax);
  const durationMinutes = Math.min(30, Math.max(1, Math.round(draft.durationMinutes)));
  const quizQuestion = clampText(draft.quizQuestion, BLUEPRINT_LIMITS.quizQuestionMax);
  const quizExplanation = clampText(
    draft.quizExplanation,
    BLUEPRINT_LIMITS.quizExplanationMax
  );
  const cleanHandle = sanitizeHandle(profile.handle, user.uid);
  const cleanName = clampText(profile.displayName, BLUEPRINT_LIMITS.displayNameMax);
  const cleanMediaUrl =
    draft.mediaUrl && /^https?:\/\/.+/.test(draft.mediaUrl.trim())
      ? draft.mediaUrl.trim().slice(0, BLUEPRINT_LIMITS.mediaUrlMax)
      : '';
  const cleanMediaType =
    cleanMediaUrl && (draft.mediaType === 'image' || draft.mediaType === 'video')
      ? draft.mediaType
      : undefined;
  const cleanMediaAlt = cleanMediaUrl
    ? clampText(draft.mediaAlt || title, BLUEPRINT_LIMITS.mediaAltMax)
    : '';

  try {
    const batch = writeBatch(db);
    const lessonRef = doc(db, 'lessons', lessonId);
    const lessonDoc: Record<string, unknown> = {
      authorId: user.uid,
      authorName: cleanName,
      authorHandle: cleanHandle,
      authorDiscipline: profile.discipline,
      title,
      caption,
      discipline: draft.discipline,
      subtopic,
      durationMinutes,
      visibility: 'published',
      visualTheme: draft.visualTheme,
      slides: cleanSlides,
      quizQuestion,
      quizOptions: cleanOptions,
      quizCorrectIndex: safeCorrectIdx,
      quizExplanation,
      likesCount: 0,
      commentsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const cleanMediaItems: LessonMediaItem[] = (draft.mediaItems || [])
      .filter(
        (m) =>
          m &&
          typeof m.url === 'string' &&
          /^https?:\/\/.+/.test(m.url.trim()) &&
          (m.type === 'image' || m.type === 'video')
      )
      .slice(0, BLUEPRINT_LIMITS.maxCarouselMedia)
      .map((m) => {
        const entry: LessonMediaItem = {
          url: m.url.trim().slice(0, BLUEPRINT_LIMITS.mediaUrlMax),
          type: m.type,
        };
        const alt = m.alt ? clampText(m.alt, BLUEPRINT_LIMITS.mediaAltMax) : '';
        if (alt) entry.alt = alt;
        if (isAllowedFilter(m.filter)) entry.filter = m.filter;
        return entry;
      });
    const firstMediaUrl = cleanMediaItems[0]?.url || cleanMediaUrl;
    const firstMediaType = cleanMediaItems[0]?.type || cleanMediaType;
    const firstMediaAlt =
      cleanMediaItems[0]?.alt ||
      cleanMediaAlt ||
      (firstMediaUrl ? title : '');

    if (firstMediaUrl && firstMediaType) {
      lessonDoc.mediaUrl = firstMediaUrl;
      lessonDoc.mediaType = firstMediaType;
      if (firstMediaAlt) {
        lessonDoc.mediaAlt = clampText(firstMediaAlt, BLUEPRINT_LIMITS.mediaAltMax);
      }
    }
    if (isAllowedAspect(draft.mediaAspect)) {
      lessonDoc.mediaAspect = draft.mediaAspect;
    }
    if (isAllowedFilter(draft.mediaFilter)) {
      lessonDoc.mediaFilter = draft.mediaFilter;
    }
    if (cleanMediaItems.length > 0) {
      lessonDoc.mediaItems = cleanMediaItems;
    }
    batch.set(lessonRef, lessonDoc);

    // Mirror into unified TEACHGRAM-DB collection
    const dbRef = doc(db, 'TEACHGRAM-DB', lessonId);
    const dbDetails: Record<string, string | number | boolean> = {
      subtopic,
      durationMinutes,
      slidesCount: cleanSlides.length,
      quizQuestion,
    };
    if (firstMediaType) {
      dbDetails.mediaType = firstMediaType;
    }
    if (cleanMediaItems.length > 1) {
      dbDetails.mediaCount = cleanMediaItems.length;
    }
    batch.set(dbRef, {
      recordId: lessonId,
      recordType: 'lesson_post',
      ownerId: user.uid,
      ownerName: cleanName,
      ownerHandle: cleanHandle,
      ownerRole: role,
      institutionName: clampText(institutionName, BLUEPRINT_LIMITS.institutionMax),
      discipline: draft.discipline,
      title,
      summary: caption,
      visibility: 'public',
      status: 'published',
      locale,
      tags: sanitizeTags([draft.discipline.toLowerCase(), subtopic.toLowerCase()]),
      metrics: {
        likes: 0,
        views: 1,
        completions: 0,
        score: 0,
        maxScore: 100,
      },
      details: dbDetails,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const educatorRef = doc(db, 'educators', user.uid);
    batch.update(educatorRef, {
      lessonsCount: profile.lessonsCount + 1,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      id: lessonId,
      source: 'community',
      authorId: user.uid,
      authorName: profile.displayName,
      authorHandle: profile.handle,
      authorDiscipline: profile.discipline,
      authorInitials: profile.avatarInitials,
      title,
      caption,
      discipline: draft.discipline,
      subtopic,
      durationMinutes,
      visibility: 'published',
      visualTheme: draft.visualTheme,
      mediaUrl:
        (draft.mediaItems?.[0]?.url || cleanMediaUrl) || undefined,
      mediaType: draft.mediaItems?.[0]?.type || cleanMediaType,
      mediaAspect: isAllowedAspect(draft.mediaAspect)
        ? draft.mediaAspect
        : undefined,
      mediaFilter: isAllowedFilter(draft.mediaFilter)
        ? draft.mediaFilter
        : undefined,
      mediaItems: parseMediaItems(draft.mediaItems),
      imageUrl:
        (draft.mediaItems?.[0]?.type || cleanMediaType) === 'image'
          ? draft.mediaItems?.[0]?.url || cleanMediaUrl || undefined
          : undefined,
      imageAlt: draft.mediaItems?.[0]?.alt || cleanMediaAlt || undefined,
      slides: cleanSlides,
      quizQuestion,
      quizOptions: cleanOptions,
      quizCorrectIndex: safeCorrectIdx,
      quizExplanation,
      likesCount: 0,
      commentsCount: 0,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteLesson(
  user: User,
  lessonId: string,
  currentLessonsCount: number
): Promise<void> {
  const path = `lessons/${lessonId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'lessons', lessonId));
    batch.delete(doc(db, 'TEACHGRAM-DB', lessonId));
    if (currentLessonsCount > 0) {
      batch.update(doc(db, 'educators', user.uid), {
        lessonsCount: currentLessonsCount - 1,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleCommunityLike(
  user: User,
  lessonId: string,
  currentlyLiked: boolean,
  currentLikesCount: number
): Promise<boolean> {
  const path = `lessons/${lessonId}/likes/${user.uid}`;
  try {
    const batch = writeBatch(db);
    const likeRef = doc(db, 'lessons', lessonId, 'likes', user.uid);
    const lessonRef = doc(db, 'lessons', lessonId);

    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(lessonRef, {
        likesCount: Math.max(0, currentLikesCount - 1),
      });
    } else {
      batch.set(likeRef, {
        userId: user.uid,
        lessonId,
        createdAt: serverTimestamp(),
      });
      batch.update(lessonRef, {
        likesCount: currentLikesCount + 1,
      });
    }

    await batch.commit();
    return !currentlyLiked;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserLikedCommunityIds(
  uid: string,
  communityLessonIds: string[]
): Promise<Set<string>> {
  const liked = new Set<string>();
  const bounded = communityLessonIds.slice(0, 15);
  for (const lessonId of bounded) {
    const path = `lessons/${lessonId}/likes/${uid}`;
    try {
      const snap = await getDoc(doc(db, 'lessons', lessonId, 'likes', uid));
      if (snap.exists()) {
        liked.add(lessonId);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }
  return liked;
}

export async function fetchLessonComments(
  lessonId: string
): Promise<LessonCommentItem[]> {
  const path = `lessons/${lessonId}/comments`;
  try {
    const q = query(collection(db, 'lessons', lessonId, 'comments'), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ms =
          data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
        return {
          id: d.id,
          authorId: String(data.authorId),
          authorName: String(data.authorName),
          authorHandle: String(data.authorHandle),
          body: String(data.body),
          createdAtLabel: new Date(ms).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
          }),
          _ms: ms,
        };
      })
      .sort((a, b) => a._ms - b._ms)
      .map(({ _ms: _, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addLessonComment(
  user: User,
  profile: EducatorItem,
  lessonId: string,
  body: string
): Promise<LessonCommentItem> {
  const commentId = `c_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `lessons/${lessonId}/comments/${commentId}`;
  const cleanBody = clampText(body, BLUEPRINT_LIMITS.commentMax);

  try {
    await setDoc(doc(db, 'lessons', lessonId, 'comments', commentId), {
      authorId: user.uid,
      authorName: clampText(profile.displayName, BLUEPRINT_LIMITS.displayNameMax),
      authorHandle: sanitizeHandle(profile.handle, user.uid),
      body: cleanBody,
      createdAt: serverTimestamp(),
    });
    return {
      id: commentId,
      authorId: user.uid,
      authorName: profile.displayName,
      authorHandle: profile.handle,
      body: cleanBody,
      createdAtLabel: 'Just now',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserBookmarks(uid: string): Promise<Set<string>> {
  const path = `users/${uid}/bookmarks`;
  try {
    const q = query(
      collection(db, 'users', uid, 'bookmarks'),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleUserBookmark(
  uid: string,
  lesson: LessonItem,
  currentlyBookmarked: boolean
): Promise<boolean> {
  const path = `users/${uid}/bookmarks/${lesson.id}`;
  try {
    const ref = doc(db, 'users', uid, 'bookmarks', lesson.id);
    if (currentlyBookmarked) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      userId: uid,
      lessonId: lesson.id,
      lessonTitle: clampText(lesson.title, 140),
      discipline: lesson.discipline,
      savedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserFollowing(uid: string): Promise<Set<string>> {
  const path = `users/${uid}/following`;
  try {
    const q = query(
      collection(db, 'users', uid, 'following'),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleUserFollow(
  uid: string,
  educatorId: string,
  educatorName: string,
  currentlyFollowing: boolean
): Promise<boolean> {
  const path = `users/${uid}/following/${educatorId}`;
  try {
    const ref = doc(db, 'users', uid, 'following', educatorId);
    if (currentlyFollowing) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      userId: uid,
      educatorId,
      educatorName: clampText(educatorName, BLUEPRINT_LIMITS.displayNameMax),
      followedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserQuizProgress(
  uid: string
): Promise<Record<string, QuizProgressRecord>> {
  const path = `users/${uid}/quizProgress`;
  try {
    const q = query(
      collection(db, 'users', uid, 'quizProgress'),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const result: Record<string, QuizProgressRecord> = {};
    snap.docs.forEach((d) => {
      const data = d.data();
      result[d.id] = {
        lessonId: d.id,
        selectedOptionIndex: Number(data.selectedOptionIndex ?? 0),
        isCorrect: Boolean(data.isCorrect),
      };
    });
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserQuizProgress(
  uid: string,
  lessonId: string,
  selectedOptionIndex: number,
  isCorrect: boolean
): Promise<void> {
  const path = `users/${uid}/quizProgress/${lessonId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'quizProgress', lessonId), {
      userId: uid,
      lessonId,
      selectedOptionIndex,
      isCorrect,
      answeredAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserStudyNotes(
  uid: string
): Promise<Record<string, string>> {
  const path = `users/${uid}/studyNotes`;
  try {
    const q = query(
      collection(db, 'users', uid, 'studyNotes'),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const result: Record<string, string> = {};
    snap.docs.forEach((d) => {
      result[d.id] = String(d.data().note || '');
    });
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserStudyNote(
  uid: string,
  lessonId: string,
  note: string
): Promise<string> {
  const path = `users/${uid}/studyNotes/${lessonId}`;
  const cleanNote = clampText(note, BLUEPRINT_LIMITS.studyNoteMax);
  try {
    if (!cleanNote) {
      await deleteDoc(doc(db, 'users', uid, 'studyNotes', lessonId));
      return '';
    }
    await setDoc(doc(db, 'users', uid, 'studyNotes', lessonId), {
      userId: uid,
      lessonId,
      note: cleanNote,
      updatedAt: serverTimestamp(),
    });
    return cleanNote;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  const emailLower = user.email?.toLowerCase() || '';
  if (
    AUTHORIZED_ADMIN_EMAILS.some(
      (allowed) => allowed.toLowerCase() === emailLower
    )
  ) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchAdminMembers(): Promise<AdminMemberItem[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, 'admins'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ms =
        data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
      return {
        uid: String(data.uid || d.id),
        email: String(data.email || ''),
        displayName: String(data.displayName || 'Admin'),
        grantedBy: String(data.grantedBy || ''),
        createdAtMs: ms,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function grantAdminAccess(
  granter: User,
  target: { uid: string; email: string; displayName: string }
): Promise<AdminMemberItem> {
  const cleanUid = clampText(target.uid, BLUEPRINT_LIMITS.maxIdLength);
  const cleanEmail = clampText(target.email, 160);
  const cleanName = clampText(target.displayName || 'Admin', BLUEPRINT_LIMITS.displayNameMax);
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: cleanEmail,
      displayName: cleanName,
      grantedBy: granter.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid: cleanUid,
      email: cleanEmail,
      displayName: cleanName,
      grantedBy: granter.uid,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function revokeAdminAccess(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllTeachGramDbRecordsForAdmin(): Promise<
  TeachGramDbRecord[]
> {
  const path = 'TEACHGRAM-DB';
  try {
    const q = query(collection(db, 'TEACHGRAM-DB'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapTeachGramDbDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllLessonsForAdmin(): Promise<LessonItem[]> {
  const path = 'lessons';
  try {
    const q = query(collection(db, 'lessons'), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        const createdAtMs =
          d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
        return {
          id: docSnap.id,
          source: 'community' as const,
          authorId: String(d.authorId),
          authorName: String(d.authorName),
          authorHandle: String(d.authorHandle),
          authorDiscipline: String(d.authorDiscipline),
          authorInitials: makeInitials(String(d.authorName)),
          title: String(d.title),
          caption: String(d.caption),
          discipline: d.discipline as Discipline,
          subtopic: String(d.subtopic),
          durationMinutes: Number(d.durationMinutes ?? 3),
          visibility: d.visibility === 'draft' ? ('draft' as const) : ('published' as const),
          visualTheme: (d.visualTheme || 'slate') as VisualTheme,
          mediaUrl: typeof d.mediaUrl === 'string' && d.mediaUrl ? d.mediaUrl : undefined,
          mediaType:
            d.mediaType === 'image' || d.mediaType === 'video'
              ? d.mediaType
              : undefined,
          imageUrl:
            d.mediaType === 'image' && typeof d.mediaUrl === 'string' && d.mediaUrl
              ? d.mediaUrl
              : undefined,
          imageAlt:
            typeof d.mediaAlt === 'string' && d.mediaAlt ? d.mediaAlt : undefined,
          mediaAspect: isAllowedAspect(d.mediaAspect) ? d.mediaAspect : undefined,
          mediaFilter: isAllowedFilter(d.mediaFilter) ? d.mediaFilter : undefined,
          mediaItems: parseMediaItems(d.mediaItems),
          slides: Array.isArray(d.slides) ? (d.slides as LessonSlide[]) : [],
          quizQuestion: String(d.quizQuestion || ''),
          quizOptions: Array.isArray(d.quizOptions) ? d.quizOptions.map(String) : [],
          quizCorrectIndex: Number(d.quizCorrectIndex ?? 0),
          quizExplanation: String(d.quizExplanation || ''),
          likesCount: Number(d.likesCount ?? 0),
          commentsCount: Number(d.commentsCount ?? 0),
          createdAtMs,
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateLessonVisibility(
  lessonId: string,
  visibility: 'published' | 'draft'
): Promise<void> {
  const path = `lessons/${lessonId}`;
  try {
    await updateDoc(doc(db, 'lessons', lessonId), {
      visibility,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteLesson(lessonId: string): Promise<void> {
  const path = `lessons/${lessonId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'lessons', lessonId));
    batch.delete(doc(db, 'TEACHGRAM-DB', lessonId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Friends & Peer Friend Requests ---

function mapFriendRequestDoc(
  id: string,
  d: Record<string, unknown>
): FriendRequestItem {
  const createdAtMs =
    d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
  const updatedAtMs =
    d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : createdAtMs;
  return {
    requestId: String(d.requestId || id),
    fromUid: String(d.fromUid || ''),
    fromName: String(d.fromName || 'TeachGram Member'),
    fromHandle: String(d.fromHandle || 'member'),
    fromInitials: String(d.fromInitials || 'TG'),
    fromDiscipline: String(d.fromDiscipline || 'Physics') as Discipline,
    toUid: String(d.toUid || ''),
    toName: String(d.toName || 'TeachGram Member'),
    toHandle: String(d.toHandle || 'member'),
    toInitials: String(d.toInitials || 'TG'),
    toDiscipline: String(d.toDiscipline || 'Physics') as Discipline,
    status: (d.status || 'pending') as 'pending' | 'accepted' | 'declined',
    createdAtMs,
    updatedAtMs,
  };
}

export function subscribeFriends(
  uid: string,
  onUpdate: (friends: FriendConnectionItem[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = `users/${uid}/friends`;
  const q = query(
    collection(db, 'users', uid, 'friends'),
    where('userId', '==', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: FriendConnectionItem[] = snap.docs
        .map((d) => {
          const data = d.data();
          const connectedAtMs =
            data.connectedAt instanceof Timestamp
              ? data.connectedAt.toMillis()
              : Date.now();
          return {
            userId: String(data.userId || uid),
            friendId: String(data.friendId || d.id),
            friendName: String(data.friendName || 'Friend'),
            friendHandle: String(data.friendHandle || 'friend'),
            friendInitials: String(data.friendInitials || 'TG'),
            friendDiscipline: String(
              data.friendDiscipline || 'Physics'
            ) as Discipline,
            connectedAtMs,
          };
        })
        .sort((a, b) => b.connectedAtMs - a.connectedAtMs);
      onUpdate(list);
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeFriendRequests(
  uid: string,
  onUpdate: (requests: FriendRequestItem[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'friendRequests';
  let incomingList: FriendRequestItem[] = [];
  let outgoingList: FriendRequestItem[] = [];

  const emitMerged = () => {
    const map = new Map<string, FriendRequestItem>();
    [...incomingList, ...outgoingList].forEach((r) => map.set(r.requestId, r));
    onUpdate(
      Array.from(map.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs)
    );
  };

  const incomingQ = query(
    collection(db, 'friendRequests'),
    where('toUid', '==', uid),
    limit(60)
  );
  const outgoingQ = query(
    collection(db, 'friendRequests'),
    where('fromUid', '==', uid),
    limit(60)
  );

  const unsubIn = onSnapshot(
    incomingQ,
    (snap) => {
      incomingList = snap.docs.map((d) =>
        mapFriendRequestDoc(d.id, d.data() as Record<string, unknown>)
      );
      emitMerged();
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );

  const unsubOut = onSnapshot(
    outgoingQ,
    (snap) => {
      outgoingList = snap.docs.map((d) =>
        mapFriendRequestDoc(d.id, d.data() as Record<string, unknown>)
      );
      emitMerged();
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );

  return () => {
    unsubIn();
    unsubOut();
  };
}

export async function sendFriendRequest(
  user: User,
  myProfile: EducatorItem,
  target: EducatorItem
): Promise<FriendRequestItem> {
  const requestId = `${user.uid}_${target.uid}`;
  const path = `friendRequests/${requestId}`;
  const fromName = clampText(myProfile.displayName, BLUEPRINT_LIMITS.displayNameMax);
  const fromHandle = sanitizeHandle(myProfile.handle, user.uid);
  const toName = clampText(target.displayName, BLUEPRINT_LIMITS.displayNameMax);
  const toHandle = sanitizeHandle(target.handle, target.uid);

  const payload = {
    requestId,
    fromUid: user.uid,
    fromName,
    fromHandle,
    fromInitials: clampText(myProfile.avatarInitials || makeInitials(fromName), 4),
    fromDiscipline: myProfile.discipline,
    toUid: target.uid,
    toName,
    toHandle,
    toInitials: clampText(target.avatarInitials || makeInitials(toName), 4),
    toDiscipline: target.discipline,
    status: 'pending' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'friendRequests', requestId), payload);
    return {
      ...payload,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acceptFriendRequest(
  user: User,
  myProfile: EducatorItem,
  req: FriendRequestItem
): Promise<void> {
  const path = `friendRequests/${req.requestId}`;
  const myName = clampText(myProfile.displayName, BLUEPRINT_LIMITS.displayNameMax);
  const myHandle = sanitizeHandle(myProfile.handle, user.uid);
  const myInitials = clampText(
    myProfile.avatarInitials || makeInitials(myName),
    4
  );

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'friendRequests', req.requestId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', user.uid, 'friends', req.fromUid), {
      userId: user.uid,
      friendId: req.fromUid,
      friendName: clampText(req.fromName, BLUEPRINT_LIMITS.displayNameMax),
      friendHandle: sanitizeHandle(req.fromHandle, req.fromUid),
      friendInitials: clampText(req.fromInitials || makeInitials(req.fromName), 4),
      friendDiscipline: req.fromDiscipline,
      connectedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', req.fromUid, 'friends', user.uid), {
      userId: req.fromUid,
      friendId: user.uid,
      friendName: myName,
      friendHandle: myHandle,
      friendInitials: myInitials,
      friendDiscipline: myProfile.discipline,
      connectedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function declineOrCancelFriendRequest(
  requestId: string
): Promise<void> {
  const path = `friendRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function removeFriendConnection(
  myUid: string,
  friendUid: string
): Promise<void> {
  const path = `users/${myUid}/friends/${friendUid}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', myUid, 'friends', friendUid));
    batch.delete(doc(db, 'users', friendUid, 'friends', myUid));
    batch.delete(doc(db, 'friendRequests', `${myUid}_${friendUid}`));
    batch.delete(doc(db, 'friendRequests', `${friendUid}_${myUid}`));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Direct Messaging (Real-time Conversations & Messages) ---

export function getConversationId(uid1: string, uid2: string): string {
  return uid1 < uid2 ? `${uid1}__${uid2}` : `${uid2}__${uid1}`;
}

function mapConversationDoc(
  id: string,
  d: Record<string, unknown>
): ConversationItem {
  const createdAtMs =
    d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
  const updatedAtMs =
    d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : createdAtMs;
  return {
    conversationId: String(d.conversationId || id),
    participantA: String(d.participantA || ''),
    participantAName: String(d.participantAName || 'Member'),
    participantAHandle: String(d.participantAHandle || 'member'),
    participantAInitials: String(d.participantAInitials || 'TG'),
    participantB: String(d.participantB || ''),
    participantBName: String(d.participantBName || 'Member'),
    participantBHandle: String(d.participantBHandle || 'member'),
    participantBInitials: String(d.participantBInitials || 'TG'),
    lastMessageText: String(d.lastMessageText || ''),
    lastSenderId: String(d.lastSenderId || ''),
    unreadForA: Number(d.unreadForA ?? 0),
    unreadForB: Number(d.unreadForB ?? 0),
    createdAtMs,
    updatedAtMs,
  };
}

export function subscribeConversations(
  uid: string,
  onUpdate: (conversations: ConversationItem[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'conversations';
  let listA: ConversationItem[] = [];
  let listB: ConversationItem[] = [];

  const emit = () => {
    const map = new Map<string, ConversationItem>();
    [...listA, ...listB].forEach((c) => map.set(c.conversationId, c));
    onUpdate(
      Array.from(map.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs)
    );
  };

  const qA = query(
    collection(db, 'conversations'),
    where('participantA', '==', uid),
    limit(50)
  );
  const qB = query(
    collection(db, 'conversations'),
    where('participantB', '==', uid),
    limit(50)
  );

  const unsubA = onSnapshot(
    qA,
    (snap) => {
      listA = snap.docs.map((d) =>
        mapConversationDoc(d.id, d.data() as Record<string, unknown>)
      );
      emit();
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );

  const unsubB = onSnapshot(
    qB,
    (snap) => {
      listB = snap.docs.map((d) =>
        mapConversationDoc(d.id, d.data() as Record<string, unknown>)
      );
      emit();
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );

  return () => {
    unsubA();
    unsubB();
  };
}

export function subscribeConversationMessages(
  conversationId: string,
  onUpdate: (messages: DirectMessageItem[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = `conversations/${conversationId}/messages`;
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'desc'),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: DirectMessageItem[] = snap.docs
        .map((d) => {
          const data = d.data();
          const createdAtMs =
            data.createdAt instanceof Timestamp
              ? data.createdAt.toMillis()
              : Date.now();
          return {
            messageId: String(data.messageId || d.id),
            senderId: String(data.senderId || ''),
            senderName: String(data.senderName || 'Member'),
            senderHandle: String(data.senderHandle || 'member'),
            messageType: String(
              data.messageType || 'text'
            ) as DirectMessageType,
            body: String(data.body || ''),
            attachmentTitle: String(data.attachmentTitle || ''),
            attachmentRefId: String(data.attachmentRefId || ''),
            attachmentDiscipline: String(data.attachmentDiscipline || ''),
            attachmentFormula: String(data.attachmentFormula || ''),
            quizChallengeResult: String(data.quizChallengeResult || ''),
            createdAtMs,
          };
        })
        .reverse();
      onUpdate(items);
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export interface SendDirectMessageInput {
  messageType?: DirectMessageType;
  body: string;
  attachmentTitle?: string;
  attachmentRefId?: string;
  attachmentDiscipline?: string;
  attachmentFormula?: string;
}

export async function sendDirectMessage(
  user: User,
  myProfile: EducatorItem,
  recipient: {
    uid: string;
    displayName: string;
    handle: string;
    avatarInitials: string;
  },
  input: SendDirectMessageInput
): Promise<string> {
  const conversationId = getConversationId(user.uid, recipient.uid);
  const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `conversations/${conversationId}/messages/${messageId}`;

  const aIsMe = user.uid < recipient.uid;
  const pA = aIsMe
    ? {
        uid: user.uid,
        name: clampText(myProfile.displayName, BLUEPRINT_LIMITS.displayNameMax),
        handle: sanitizeHandle(myProfile.handle, user.uid),
        initials: clampText(myProfile.avatarInitials || 'TG', 4),
      }
    : {
        uid: recipient.uid,
        name: clampText(recipient.displayName, BLUEPRINT_LIMITS.displayNameMax),
        handle: sanitizeHandle(recipient.handle, recipient.uid),
        initials: clampText(recipient.avatarInitials || 'TG', 4),
      };
  const pB = aIsMe
    ? {
        uid: recipient.uid,
        name: clampText(recipient.displayName, BLUEPRINT_LIMITS.displayNameMax),
        handle: sanitizeHandle(recipient.handle, recipient.uid),
        initials: clampText(recipient.avatarInitials || 'TG', 4),
      }
    : {
        uid: user.uid,
        name: clampText(myProfile.displayName, BLUEPRINT_LIMITS.displayNameMax),
        handle: sanitizeHandle(myProfile.handle, user.uid),
        initials: clampText(myProfile.avatarInitials || 'TG', 4),
      };

  const cleanBody = clampText(
    (input.body || '').trim() || 'Hello!',
    BLUEPRINT_LIMITS.dmMessageMax
  );
  const preview = clampText(
    input.messageType === 'lesson_share'
      ? `Shared lesson: ${input.attachmentTitle || cleanBody}`
      : input.messageType === 'quiz_challenge'
      ? `Quiz challenge: ${input.attachmentTitle || cleanBody}`
      : cleanBody,
    BLUEPRINT_LIMITS.dmPreviewMax
  );

  try {
    const convRef = doc(db, 'conversations', conversationId);
    const convSnap = await getDoc(convRef);
    const batch = writeBatch(db);

    if (!convSnap.exists()) {
      batch.set(convRef, {
        conversationId,
        participantA: pA.uid,
        participantAName: pA.name,
        participantAHandle: pA.handle,
        participantAInitials: pA.initials,
        participantB: pB.uid,
        participantBName: pB.name,
        participantBHandle: pB.handle,
        participantBInitials: pB.initials,
        lastMessageText: preview,
        lastSenderId: user.uid,
        unreadForA: aIsMe ? 0 : 1,
        unreadForB: aIsMe ? 1 : 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const prev = convSnap.data();
      const prevUnreadA = Number(prev.unreadForA ?? 0);
      const prevUnreadB = Number(prev.unreadForB ?? 0);
      batch.update(convRef, {
        lastMessageText: preview,
        lastSenderId: user.uid,
        unreadForA: aIsMe ? 0 : prevUnreadA + 1,
        unreadForB: aIsMe ? prevUnreadB + 1 : 0,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'conversations', conversationId, 'messages', messageId), {
      messageId,
      senderId: user.uid,
      senderName: clampText(myProfile.displayName, BLUEPRINT_LIMITS.displayNameMax),
      senderHandle: sanitizeHandle(myProfile.handle, user.uid),
      messageType: input.messageType || 'text',
      body: cleanBody,
      attachmentTitle: clampText(input.attachmentTitle || '', 140),
      attachmentRefId: clampText(input.attachmentRefId || '', 128),
      attachmentDiscipline: clampText(input.attachmentDiscipline || '', 40),
      attachmentFormula: clampText(input.attachmentFormula || '', 160),
      quizChallengeResult: '',
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return conversationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markConversationRead(
  conv: ConversationItem,
  myUid: string
): Promise<void> {
  const isA = conv.participantA === myUid;
  const myUnread = isA ? conv.unreadForA : conv.unreadForB;
  if (myUnread === 0) return;

  const path = `conversations/${conv.conversationId}`;
  try {
    await updateDoc(doc(db, 'conversations', conv.conversationId), {
      ...(isA ? { unreadForA: 0 } : { unreadForB: 0 }),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function answerQuizChallengeMessage(
  conversationId: string,
  messageId: string,
  resultText: string
): Promise<void> {
  const path = `conversations/${conversationId}/messages/${messageId}`;
  try {
    await updateDoc(
      doc(db, 'conversations', conversationId, 'messages', messageId),
      {
        quizChallengeResult: clampText(resultText, 120),
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Community 60-Second Concept Drop Stories ---

export async function fetchCommunityStories(): Promise<ConceptDropStory[]> {
  const path = 'stories';
  try {
    const q = query(
      collection(db, 'stories'),
      where('visibility', '==', 'public'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ms =
          data.createdAt instanceof Timestamp
            ? data.createdAt.toMillis()
            : Date.now();
        return {
          id: d.id,
          educatorName: String(data.authorName || 'Educator'),
          educatorHandle: String(data.authorHandle || 'educator'),
          avatarInitials: String(data.avatarInitials || 'TG'),
          discipline: String(data.discipline || 'Physics') as Discipline,
          theme: (data.theme || 'slate') as VisualTheme,
          isCommunity: true,
          mediaUrl:
            typeof data.mediaUrl === 'string' && data.mediaUrl
              ? data.mediaUrl
              : undefined,
          mediaType:
            data.mediaType === 'image' || data.mediaType === 'video'
              ? data.mediaType
              : undefined,
          mediaAlt:
            typeof data.mediaAlt === 'string' && data.mediaAlt
              ? data.mediaAlt
              : undefined,
          cards: [
            {
              kicker: String(data.kicker || 'Concept Drop'),
              headline: String(data.headline || ''),
              detail: String(data.detail || ''),
              formula: String(data.formula || '') || undefined,
            },
          ],
          _ms: ms,
        };
      })
      .sort((a, b) => b._ms - a._ms)
      .map(({ _ms: _, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishConceptStory(
  user: User,
  profile: EducatorItem,
  draft: ConceptStoryDraft
): Promise<ConceptDropStory> {
  const storyId = `story_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `stories/${storyId}`;

  const cleanAuthorName = clampText(
    profile.displayName,
    BLUEPRINT_LIMITS.displayNameMax
  );
  const cleanHandle = sanitizeHandle(profile.handle, user.uid);
  const cleanInitials = clampText(
    profile.avatarInitials || makeInitials(cleanAuthorName),
    4
  );
  const cleanKicker = clampText(
    draft.kicker || '60-Second Drop',
    BLUEPRINT_LIMITS.storyKickerMax
  );
  const cleanHeadline = clampText(
    draft.headline,
    BLUEPRINT_LIMITS.storyHeadlineMax
  );
  const cleanDetail = clampText(draft.detail, BLUEPRINT_LIMITS.storyDetailMax);
  const cleanFormula = clampText(
    draft.formula || '',
    BLUEPRINT_LIMITS.slideFormulaMax
  );

  const cleanStoryMediaUrl =
    draft.mediaUrl && /^https?:\/\/.+/.test(draft.mediaUrl.trim())
      ? draft.mediaUrl.trim().slice(0, BLUEPRINT_LIMITS.mediaUrlMax)
      : '';
  const cleanStoryMediaType =
    cleanStoryMediaUrl &&
    (draft.mediaType === 'image' || draft.mediaType === 'video')
      ? draft.mediaType
      : undefined;
  const cleanStoryMediaAlt = cleanStoryMediaUrl
    ? clampText(draft.mediaAlt || cleanHeadline, BLUEPRINT_LIMITS.mediaAltMax)
    : '';

  try {
    const storyDoc: Record<string, unknown> = {
      storyId,
      authorId: user.uid,
      authorName: cleanAuthorName,
      authorHandle: cleanHandle,
      avatarInitials: cleanInitials,
      discipline: draft.discipline,
      theme: draft.theme,
      kicker: cleanKicker,
      headline: cleanHeadline,
      detail: cleanDetail,
      formula: cleanFormula,
      visibility: 'public',
      createdAt: serverTimestamp(),
    };
    if (cleanStoryMediaUrl && cleanStoryMediaType) {
      storyDoc.mediaUrl = cleanStoryMediaUrl;
      storyDoc.mediaType = cleanStoryMediaType;
      if (cleanStoryMediaAlt) {
        storyDoc.mediaAlt = cleanStoryMediaAlt;
      }
    }
    await setDoc(doc(db, 'stories', storyId), storyDoc);

    return {
      id: storyId,
      educatorName: cleanAuthorName,
      educatorHandle: cleanHandle,
      avatarInitials: cleanInitials,
      discipline: draft.discipline,
      theme: draft.theme,
      isCommunity: true,
      mediaUrl: cleanStoryMediaUrl || undefined,
      mediaType: cleanStoryMediaType,
      mediaAlt: cleanStoryMediaAlt || undefined,
      cards: [
        {
          kicker: cleanKicker,
          headline: cleanHeadline,
          detail: cleanDetail,
          formula: cleanFormula || undefined,
        },
      ],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Account Verification Payments (2,500 FRW via 0795500613 or 1654972) & Verified Badges ---

function mapVerificationRequestDoc(
  id: string,
  d: Record<string, unknown>
): VerificationRequestItem {
  const createdAtMs =
    d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
  const updatedAtMs =
    d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : createdAtMs;
  const method =
    d.paymentMethod === 'momo_code' ? 'momo_code' : 'momo_phone';
  const target: VerificationPayToTarget =
    d.payToTarget === VERIFICATION_PAYMENT.momoCode
      ? VERIFICATION_PAYMENT.momoCode
      : VERIFICATION_PAYMENT.momoPhone;
  const status = (
    d.status === 'approved' || d.status === 'rejected' ? d.status : 'pending'
  ) as VerificationStatus;

  return {
    userId: String(d.userId || id),
    userName: String(d.userName || 'Member'),
    userHandle: String(d.userHandle || 'member'),
    amountFrw: Number(d.amountFrw ?? VERIFICATION_PAYMENT.amountFrw),
    currency: 'FRW',
    paymentMethod: method as VerificationPaymentMethod,
    payToTarget: target,
    payerPhone: String(d.payerPhone || ''),
    transactionRef: String(d.transactionRef || ''),
    status,
    adminNote: String(d.adminNote || ''),
    createdAtMs,
    updatedAtMs,
  };
}

export async function fetchVerifiedUserIds(): Promise<Set<string>> {
  const path = 'verifiedUsers';
  try {
    const q = query(
      collection(db, 'verifiedUsers'),
      where('uid', '>', ''),
      limit(200)
    );
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeMyVerificationRequest(
  uid: string,
  onUpdate: (req: VerificationRequestItem | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = `verificationRequests/${uid}`;
  return onSnapshot(
    doc(db, 'verificationRequests', uid),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(
        mapVerificationRequestDoc(snap.id, snap.data() as Record<string, unknown>)
      );
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function submitVerificationPayment(
  user: User,
  profile: EducatorItem,
  draft: VerificationSubmissionDraft,
  isResubmit = false
): Promise<VerificationRequestItem> {
  const path = `verificationRequests/${user.uid}`;
  const cleanName = clampText(profile.displayName, BLUEPRINT_LIMITS.displayNameMax);
  const cleanHandle = sanitizeHandle(profile.handle, user.uid);
  const cleanPhone = clampText(
    draft.payerPhone.replace(/[^0-9+\-\s]/g, ''),
    BLUEPRINT_LIMITS.payerPhoneMax
  );
  const cleanRef = clampText(
    draft.transactionRef,
    BLUEPRINT_LIMITS.transactionRefMax
  );
  const payToTarget: VerificationPayToTarget =
    draft.paymentMethod === 'momo_code'
      ? VERIFICATION_PAYMENT.momoCode
      : VERIFICATION_PAYMENT.momoPhone;

  try {
    const docRef = doc(db, 'verificationRequests', user.uid);
    if (isResubmit) {
      await updateDoc(docRef, {
        userName: cleanName,
        userHandle: cleanHandle,
        paymentMethod: draft.paymentMethod,
        payToTarget,
        payerPhone: cleanPhone,
        transactionRef: cleanRef,
        status: 'pending',
        adminNote: '',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        userId: user.uid,
        userName: cleanName,
        userHandle: cleanHandle,
        amountFrw: VERIFICATION_PAYMENT.amountFrw,
        currency: VERIFICATION_PAYMENT.currency,
        paymentMethod: draft.paymentMethod,
        payToTarget,
        payerPhone: cleanPhone,
        transactionRef: cleanRef,
        status: 'pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      userId: user.uid,
      userName: cleanName,
      userHandle: cleanHandle,
      amountFrw: VERIFICATION_PAYMENT.amountFrw,
      currency: 'FRW',
      paymentMethod: draft.paymentMethod,
      payToTarget,
      payerPhone: cleanPhone,
      transactionRef: cleanRef,
      status: 'pending',
      adminNote: '',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllVerificationRequestsForAdmin(): Promise<
  VerificationRequestItem[]
> {
  const path = 'verificationRequests';
  try {
    const q = query(collection(db, 'verificationRequests'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) =>
        mapVerificationRequestDoc(d.id, d.data() as Record<string, unknown>)
      )
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function approveVerificationRequest(
  adminUser: User,
  req: VerificationRequestItem,
  adminNote = 'Payment of 2,500 FRW verified.'
): Promise<void> {
  const path = `verificationRequests/${req.userId}`;
  const cleanNote = clampText(adminNote, BLUEPRINT_LIMITS.adminNoteMax);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'verificationRequests', req.userId), {
      status: 'approved',
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'verifiedUsers', req.userId), {
      uid: req.userId,
      handle: sanitizeHandle(req.userHandle, req.userId),
      verifiedBy: adminUser.uid,
      verifiedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function rejectVerificationRequest(
  req: VerificationRequestItem,
  adminNote = 'Payment reference not confirmed yet. Please check and resubmit.'
): Promise<void> {
  const path = `verificationRequests/${req.userId}`;
  const cleanNote = clampText(adminNote, BLUEPRINT_LIMITS.adminNoteMax);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'verificationRequests', req.userId), {
      status: 'rejected',
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
    batch.delete(doc(db, 'verifiedUsers', req.userId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminGrantVerifiedBadge(
  adminUser: User,
  target: { uid: string; handle: string }
): Promise<void> {
  const path = `verifiedUsers/${target.uid}`;
  try {
    await setDoc(doc(db, 'verifiedUsers', target.uid), {
      uid: target.uid,
      handle: sanitizeHandle(target.handle, target.uid),
      verifiedBy: adminUser.uid,
      verifiedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminRevokeVerifiedBadge(uid: string): Promise<void> {
  const path = `verifiedUsers/${uid}`;
  try {
    await deleteDoc(doc(db, 'verifiedUsers', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface DatabaseResetSummary {
  totalDeleted: number;
  counts: Record<string, number>;
  errors: string[];
}

async function deleteDocsInQueryBatches(
  collectionPath: [string, ...string[]],
  whereField?: string,
  whereValue?: string,
  batchSize = 250
): Promise<{ deleted: number; error?: string }> {
  let deleted = 0;
  const maxRounds = 60;
  try {
    for (let round = 0; round < maxRounds; round += 1) {
      const colRef = collection(db, ...collectionPath);
      const q =
        whereField && whereValue !== undefined
          ? query(colRef, where(whereField, '==', whereValue), limit(batchSize))
          : query(colRef, limit(batchSize));
      const snap = await getDocs(q);
      if (snap.empty) break;

      const batch = writeBatch(db);
      snap.docs.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
      deleted += snap.size;

      if (snap.size < batchSize) break;
    }
    return { deleted };
  } catch (error) {
    const label = collectionPath.join('/');
    const msg =
      error instanceof Error ? error.message : 'Permission denied or network error';
    return { deleted, error: `${label}: ${msg}` };
  }
}

async function listAllDocIds(
  collectionPath: [string, ...string[]]
): Promise<{ ids: string[]; error?: string }> {
  try {
    const snap = await getDocs(query(collection(db, ...collectionPath), limit(500)));
    return { ids: snap.docs.map((d) => d.id) };
  } catch (error) {
    const label = collectionPath.join('/');
    const msg =
      error instanceof Error ? error.message : 'Permission denied or network error';
    return { ids: [], error: `${label}: ${msg}` };
  }
}

export async function resetDatabaseCollections(
  onProgress?: (status: string) => void
): Promise<DatabaseResetSummary> {
  const counts: Record<string, number> = {};
  const errors: string[] = [];
  const record = (key: string, deleted: number, error?: string) => {
    counts[key] = (counts[key] || 0) + deleted;
    if (error) errors.push(error);
  };

  // Gather all known user IDs before deleting parent user/educator documents
  onProgress?.('Scanning user, post, and chat collections...');
  const knownUserIds = new Set<string>();
  for (const col of ['educators', 'users', 'verificationRequests', 'verifiedUsers'] as const) {
    const res = await listAllDocIds([col]);
    res.ids.forEach((id) => knownUserIds.add(id));
    if (res.error) errors.push(res.error);
  }

  // 1) POSTS: lessons (+ likes/comments), stories, literal 'posts', TEACHGRAM-DB lesson_post mirrors
  onProgress?.('Deleting posts, lesson likes, and comments...');
  const lessonIdsRes = await listAllDocIds(['lessons']);
  if (lessonIdsRes.error) errors.push(lessonIdsRes.error);
  for (const lessonId of lessonIdsRes.ids) {
    const likesRes = await deleteDocsInQueryBatches(['lessons', lessonId, 'likes']);
    record('lessonLikes', likesRes.deleted, likesRes.error);
    const commentsRes = await deleteDocsInQueryBatches(['lessons', lessonId, 'comments']);
    record('lessonComments', commentsRes.deleted, commentsRes.error);
  }
  const lessonsRes = await deleteDocsInQueryBatches(['lessons']);
  record('lessons', lessonsRes.deleted, lessonsRes.error);

  const storiesRes = await deleteDocsInQueryBatches(['stories']);
  record('stories', storiesRes.deleted, storiesRes.error);

  const postsRes = await deleteDocsInQueryBatches(['posts']);
  record('posts', postsRes.deleted, postsRes.error);

  const dbPostsRes = await deleteDocsInQueryBatches(['TEACHGRAM-DB'], 'recordType', 'lesson_post');
  record('TEACHGRAM-DB (lesson_post)', dbPostsRes.deleted, dbPostsRes.error);

  // 2) CHATS: conversations (+ messages), literal 'chats', TEACHGRAM-DB channel_message mirrors
  onProgress?.('Deleting chats and direct messages...');
  const convIdsRes = await listAllDocIds(['conversations']);
  if (convIdsRes.error) errors.push(convIdsRes.error);
  for (const convId of convIdsRes.ids) {
    const msgsRes = await deleteDocsInQueryBatches(['conversations', convId, 'messages']);
    record('messages', msgsRes.deleted, msgsRes.error);
  }
  const convsRes = await deleteDocsInQueryBatches(['conversations']);
  record('conversations', convsRes.deleted, convsRes.error);

  const chatsRes = await deleteDocsInQueryBatches(['chats']);
  record('chats', chatsRes.deleted, chatsRes.error);

  const dbChatsRes = await deleteDocsInQueryBatches(['TEACHGRAM-DB'], 'recordType', 'channel_message');
  record('TEACHGRAM-DB (channel_message)', dbChatsRes.deleted, dbChatsRes.error);

  // 3) USERS: user subcollections, private/info, literal 'users', educators, friendRequests, verifications, profiles
  onProgress?.('Deleting user profiles and subcollections...');
  for (const uid of knownUserIds) {
    for (const sub of [
      'bookmarks',
      'following',
      'friends',
      'quizProgress',
      'studyNotes',
    ] as const) {
      const subRes = await deleteDocsInQueryBatches(['users', uid, sub]);
      record(`users/${sub}`, subRes.deleted, subRes.error);
    }
    try {
      await deleteDoc(doc(db, 'users', uid, 'private', 'info'));
      counts['users/private'] = (counts['users/private'] || 0) + 1;
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unable to delete private info';
      errors.push(`users/${uid}/private/info: ${msg}`);
    }
  }

  const usersRootRes = await deleteDocsInQueryBatches(['users']);
  record('users', usersRootRes.deleted, usersRootRes.error);

  const educatorsRes = await deleteDocsInQueryBatches(['educators']);
  record('educators', educatorsRes.deleted, educatorsRes.error);

  const friendReqRes = await deleteDocsInQueryBatches(['friendRequests']);
  record('friendRequests', friendReqRes.deleted, friendReqRes.error);

  const verifReqRes = await deleteDocsInQueryBatches(['verificationRequests']);
  record('verificationRequests', verifReqRes.deleted, verifReqRes.error);

  const verifiedRes = await deleteDocsInQueryBatches(['verifiedUsers']);
  record('verifiedUsers', verifiedRes.deleted, verifiedRes.error);

  const dbProfilesRes = await deleteDocsInQueryBatches(['TEACHGRAM-DB'], 'recordType', 'profile');
  record('TEACHGRAM-DB (profile)', dbProfilesRes.deleted, dbProfilesRes.error);

  const totalDeleted = Object.values(counts).reduce((sum, n) => sum + n, 0);
  onProgress?.('Reset complete.');
  return { totalDeleted, counts, errors };
}




