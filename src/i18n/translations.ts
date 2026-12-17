import type { LocaleCode } from '../types/teachgram';

export interface TranslationBundle {
  navFeed: string;
  navCourses: string;
  navClassrooms: string;
  navAiTutor: string;
  navExplore: string;
  navMessages: string;
  navFriends: string;
  navNotifications: string;
  navAdmin: string;
  createLesson: string;
  savedDeck: string;
  educatorsPortal: string;
  disciplines: string;
  allDisciplines: string;
  curatedAndCommunity: string;
  following: string;
  studyProgress: string;
  checksPassed: string;
  studyNotes: string;
  signInGoogle: string;
  signOut: string;
  roleLabel: string;
  institutionLabel: string;
  languageLabel: string;
  coursesHeading: string;
  coursesSubtitle: string;
  classroomsHeading: string;
  classroomsSubtitle: string;
  aiTutorHeading: string;
  aiTutorSubtitle: string;
}

export const TRANSLATIONS: Record<LocaleCode, TranslationBundle> = {
  en: {
    navFeed: 'Feed',
    navCourses: 'Courses',
    navClassrooms: 'Classrooms',
    navAiTutor: 'AI Tutor',
    navExplore: 'Explore',
    navMessages: 'Messages',
    navFriends: 'Friends',
    navNotifications: 'Activity',
    navAdmin: 'Admin',
    createLesson: 'Create Lesson',
    savedDeck: 'Saved Deck',
    educatorsPortal: 'Educators & Portal',
    disciplines: 'Disciplines',
    allDisciplines: 'All Disciplines',
    curatedAndCommunity: 'Curated & Community',
    following: 'Following',
    studyProgress: 'Study Progress',
    checksPassed: 'Checks Passed',
    studyNotes: 'Study Notes',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign Out',
    roleLabel: 'Workspace Role',
    institutionLabel: 'Institution',
    languageLabel: 'Language',
    coursesHeading: 'Courses & Assessments',
    coursesSubtitle:
      'Structured modules, assignments, rubric grading, and completion records stored in TEACHGRAM-DB.',
    classroomsHeading: 'Virtual Classrooms & Channels',
    classroomsSubtitle:
      'Scheduled live sessions, attendance check-in, hand raising, and class discussion channels.',
    aiTutorHeading: 'TeachGram AI Tutor',
    aiTutorSubtitle:
      'Guided explanations, Socratic hints, practice checks, and educator outlines grounded in your course.',
  },
  rw: {
    navFeed: 'Ahabanza',
    navCourses: 'Amasomo',
    navClassrooms: 'Ishuri',
    navAiTutor: 'Umwarimu AI',
    navExplore: 'Shakisha',
    navMessages: 'Ubutumwa',
    navFriends: 'Inshuti',
    navNotifications: 'Ibikorwa',
    navAdmin: 'Ubuyobozi',
    createLesson: 'Andika Isomo',
    savedDeck: 'Ibyabitswe',
    educatorsPortal: 'Abarimu & Ikigo',
    disciplines: 'Ibyiciro',
    allDisciplines: 'Ibyiciro Byose',
    curatedAndCommunity: 'Amasomo Yose',
    following: 'Abo Ukurikira',
    studyProgress: 'Iterambere',
    checksPassed: 'Ibyatsinzwe',
    studyNotes: 'Inyandiko',
    signInGoogle: 'Injira na Google',
    signOut: 'Sohoka',
    roleLabel: 'Uruhare',
    institutionLabel: 'Ikigo',
    languageLabel: 'Ururimi',
    coursesHeading: 'Amasomo & Isuzuma',
    coursesSubtitle:
      'Ibice by’amasomo, imikoro, amanota n’iterambere bibikwa muri TEACHGRAM-DB.',
    classroomsHeading: 'Ishuri Ryifashisha Ikoranabuhanga',
    classroomsSubtitle:
      'Amasomo ateganyijwe imbonankubone, kwitabira, gushyira ukuboko hejuru n’ibiganiro.',
    aiTutorHeading: 'Umwarimu w’Inyunganizi AI',
    aiTutorSubtitle:
      'Ibisobanuro birambuye, inama z’imyitozo n’imfashanyigisho zishingiye ku isomo.',
  },
  fr: {
    navFeed: 'Fil',
    navCourses: 'Cours',
    navClassrooms: 'Classes',
    navAiTutor: 'Tuteur IA',
    navExplore: 'Explorer',
    navMessages: 'Messages',
    navFriends: 'Amis',
    navNotifications: 'Activité',
    navAdmin: 'Admin',
    createLesson: 'Créer Leçon',
    savedDeck: 'Enregistrés',
    educatorsPortal: 'Éducateurs & Portail',
    disciplines: 'Disciplines',
    allDisciplines: 'Toutes Disciplines',
    curatedAndCommunity: 'Tout le Fil',
    following: 'Abonnements',
    studyProgress: 'Progression',
    checksPassed: 'Quiz Réussis',
    studyNotes: 'Notes',
    signInGoogle: 'Connexion Google',
    signOut: 'Déconnexion',
    roleLabel: 'Rôle',
    institutionLabel: 'Établissement',
    languageLabel: 'Langue',
    coursesHeading: 'Cours & Évaluations',
    coursesSubtitle:
      'Modules structurés, devoirs, grilles d’évaluation et suivis stockés dans TEACHGRAM-DB.',
    classroomsHeading: 'Classes Virtuelles & Canaux',
    classroomsSubtitle:
      'Sessions en direct planifiées, présence, main levée et discussions de classe.',
    aiTutorHeading: 'Tuteur IA TeachGram',
    aiTutorSubtitle:
      'Explications guidées, indices socratiques, exercices et plans de cours contextualisés.',
  },
};

