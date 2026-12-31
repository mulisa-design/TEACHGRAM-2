export type Discipline =
  | 'Physics'
  | 'Biology'
  | 'Mathematics'
  | 'Chemistry'
  | 'Architecture'
  | 'Literature'
  | 'Computer Science';

export const DISCIPLINES: Discipline[] = [
  'Physics',
  'Biology',
  'Mathematics',
  'Chemistry',
  'Architecture',
  'Literature',
  'Computer Science',
];

export type VisualTheme = 'slate' | 'cobalt' | 'emerald' | 'amber' | 'stone';

export const VISUAL_THEMES: VisualTheme[] = [
  'slate',
  'cobalt',
  'emerald',
  'amber',
  'stone',
];

export type TeachGramRole =
  | 'student'
  | 'teacher'
  | 'guardian'
  | 'admin'
  | 'moderator';

export const TEACHGRAM_ROLES: { id: TeachGramRole; label: string }[] = [
  { id: 'student', label: 'Student' },
  { id: 'teacher', label: 'Teacher' },
  { id: 'guardian', label: 'Guardian' },
  { id: 'admin', label: 'Institution Admin' },
  { id: 'moderator', label: 'Moderator' },
];

export type LocaleCode = 'en' | 'rw' | 'fr';

export type TeachGramRecordType =
  | 'profile'
  | 'lesson_post'
  | 'course'
  | 'assignment'
  | 'submission'
  | 'live_session'
  | 'study_group'
  | 'channel_message'
  | 'moderation_report';

export type TeachGramVisibility = 'public' | 'institution' | 'private';

export type TeachGramStatus =
  | 'published'
  | 'active'
  | 'scheduled'
  | 'live'
  | 'submitted'
  | 'graded'
  | 'open'
  | 'resolved';

// Verbatim synchronized with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  handlePattern: /^[a-z0-9_]+$/,
  maxIdLength: 128,
  displayNameMin: 1,
  displayNameMax: 80,
  handleMin: 2,
  handleMax: 40,
  bioMax: 280,
  initialsMax: 4,
  institutionMax: 100,
  titleMin: 1,
  titleMax: 120,
  dbTitleMax: 140,
  captionMin: 1,
  captionMax: 1200,
  subtopicMin: 2,
  subtopicMax: 60,
  slideHeadingMax: 80,
  slideBodyMax: 400,
  slideFormulaMax: 120,
  maxSlides: 5,
  maxTags: 8,
  tagMax: 40,
  quizQuestionMin: 5,
  quizQuestionMax: 240,
  quizOptionMax: 120,
  quizExplanationMin: 5,
  quizExplanationMax: 320,
  commentMax: 500,
  studyNoteMax: 600,
  dmMessageMax: 1000,
  dmPreviewMax: 300,
  storyKickerMax: 60,
  storyHeadlineMax: 120,
  storyDetailMax: 400,
  payerPhoneMax: 24,
  transactionRefMax: 64,
  adminNoteMax: 240,
  mediaUrlMax: 1200,
  mediaAltMax: 160,
  maxCarouselMedia: 6,
  imageUploadMaxBytes: 25 * 1024 * 1024,
  videoUploadMaxBytes: 200 * 1024 * 1024,
} as const;

export type MediaAspect = 'square' | 'portrait' | 'landscape';

export type MediaFilter =
  | 'normal'
  | 'clarendon'
  | 'gingham'
  | 'moon'
  | 'lark'
  | 'warm';

export interface LessonMediaItem {
  url: string;
  type: 'image' | 'video';
  alt?: string;
  filter?: MediaFilter;
}

export const VERIFICATION_PAYMENT = {
  amountFrw: 2500,
  currency: 'FRW' as const,
  momoPhone: '0795500613' as const,
  momoCode: '1654972' as const,
} as const;

export interface TeachGramMetrics {
  likes: number;
  views: number;
  completions: number;
  score: number;
  maxScore: number;
}

export interface TeachGramDbRecord {
  recordId: string;
  recordType: TeachGramRecordType;
  ownerId: string;
  ownerName: string;
  ownerHandle: string;
  ownerRole: TeachGramRole;
  institutionName: string;
  discipline: Discipline;
  title: string;
  summary: string;
  visibility: TeachGramVisibility;
  status: TeachGramStatus;
  locale: LocaleCode;
  tags: string[];
  metrics: TeachGramMetrics;
  details: Record<string, string | number | boolean>;
  createdAtMs: number;
  updatedAtMs: number;
  isStarter?: boolean;
}

export interface LessonSlide {
  heading: string;
  body: string;
  formula: string;
}

export interface LessonCommentItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  body: string;
  createdAtLabel: string;
}

export interface LessonItem {
  id: string;
  source: 'starter' | 'community';
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorDiscipline: string;
  authorInitials: string;
  title: string;
  caption: string;
  discipline: Discipline;
  subtopic: string;
  durationMinutes: number;
  visibility: 'published' | 'draft';
  visualTheme: VisualTheme;
  imageUrl?: string;
  imageAlt?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  mediaAspect?: MediaAspect;
  mediaFilter?: MediaFilter;
  mediaItems?: LessonMediaItem[];
  interactiveVisual?: 'binary-search';
  slides: LessonSlide[];
  quizQuestion: string;
  quizOptions: string[];
  quizCorrectIndex: number;
  quizExplanation: string;
  likesCount: number;
  commentsCount: number;
  createdAtMs: number;
  starterComments?: LessonCommentItem[];
}

export interface EducatorItem {
  uid: string;
  displayName: string;
  handle: string;
  discipline: Discipline;
  bio: string;
  avatarInitials: string;
  lessonsCount: number;
  isCommunity: boolean;
}

export interface ConceptDropStory {
  id: string;
  educatorName: string;
  educatorHandle: string;
  avatarInitials: string;
  discipline: Discipline;
  theme: VisualTheme;
  isCommunity?: boolean;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  mediaAlt?: string;
  cards: {
    kicker: string;
    headline: string;
    detail: string;
    formula?: string;
  }[];
}

export interface QuizProgressRecord {
  lessonId: string;
  selectedOptionIndex: number;
  isCorrect: boolean;
}

export const PRIMARY_ADMIN_EMAIL = 'irakaramabernard@gmail.com';
export const AUTHORIZED_ADMIN_EMAILS = [
  'irakaramabernard@gmail.com',
  'popkabaka5@gmail.com',
];

export interface AdminMemberItem {
  uid: string;
  email: string;
  displayName: string;
  grantedBy: string;
  createdAtMs: number;
}

export interface FriendRequestItem {
  requestId: string;
  fromUid: string;
  fromName: string;
  fromHandle: string;
  fromInitials: string;
  fromDiscipline: Discipline;
  toUid: string;
  toName: string;
  toHandle: string;
  toInitials: string;
  toDiscipline: Discipline;
  status: 'pending' | 'accepted' | 'declined';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface FriendConnectionItem {
  userId: string;
  friendId: string;
  friendName: string;
  friendHandle: string;
  friendInitials: string;
  friendDiscipline: Discipline;
  connectedAtMs: number;
}

export interface ConversationItem {
  conversationId: string;
  participantA: string;
  participantAName: string;
  participantAHandle: string;
  participantAInitials: string;
  participantB: string;
  participantBName: string;
  participantBHandle: string;
  participantBInitials: string;
  lastMessageText: string;
  lastSenderId: string;
  unreadForA: number;
  unreadForB: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export type DirectMessageType =
  | 'text'
  | 'lesson_share'
  | 'quiz_challenge'
  | 'study_note';

export interface DirectMessageItem {
  messageId: string;
  senderId: string;
  senderName: string;
  senderHandle: string;
  messageType: DirectMessageType;
  body: string;
  attachmentTitle: string;
  attachmentRefId: string;
  attachmentDiscipline: string;
  attachmentFormula: string;
  quizChallengeResult: string;
  createdAtMs: number;
}

export interface ConceptStoryDraft {
  discipline: Discipline;
  theme: VisualTheme;
  kicker: string;
  headline: string;
  detail: string;
  formula: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  mediaAlt?: string;
}

export type VerificationPaymentMethod = 'momo_phone' | 'momo_code';
export type VerificationPayToTarget = '0795500613' | '1654972';
export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export interface VerificationRequestItem {
  userId: string;
  userName: string;
  userHandle: string;
  amountFrw: number;
  currency: 'FRW';
  paymentMethod: VerificationPaymentMethod;
  payToTarget: VerificationPayToTarget;
  payerPhone: string;
  transactionRef: string;
  status: VerificationStatus;
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface VerificationSubmissionDraft {
  paymentMethod: VerificationPaymentMethod;
  payerPhone: string;
  transactionRef: string;
}


