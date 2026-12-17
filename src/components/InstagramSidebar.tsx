import {
  Bookmark,
  BookOpen,
  Compass,
  Heart,
  Home,
  MessageCircle,
  PlusSquare,
  Send,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Users,
} from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import type { LocaleCode } from '../types/teachgram';

export type NavTab =
  | 'feed'
  | 'explore'
  | 'messages'
  | 'friends'
  | 'courses'
  | 'classrooms'
  | 'ai-tutor'
  | 'saved'
  | 'educators'
  | 'admin';

interface InstagramSidebarProps {
  activeTab: NavTab;
  t: TranslationBundle;
  locale: LocaleCode;
  userInitials: string | null;
  userName: string | null;
  unreadDmCount: number;
  pendingRequestsCount: number;
  onSelectTab: (tab: NavTab) => void;
  onOpenComposer: () => void;
  onChangeLocale: (locale: LocaleCode) => void;
}

export function InstagramSidebar({
  activeTab,
  t,
  locale,
  userInitials,
  userName,
  unreadDmCount,
  pendingRequestsCount,
  onSelectTab,
  onOpenComposer,
  onChangeLocale,
}: InstagramSidebarProps) {
  const navItems: {
    id: NavTab;
    label: string;
    icon: typeof Home;
    badge?: number;
  }[] = [
    { id: 'feed', label: t.navFeed, icon: Home },
    { id: 'explore', label: t.navExplore, icon: Compass },
    {
      id: 'messages',
      label: t.navMessages,
      icon: Send,
      badge: unreadDmCount,
    },
    {
      id: 'friends',
      label: t.navFriends,
      icon: Heart,
      badge: pendingRequestsCount,
    },
    { id: 'courses', label: t.navCourses, icon: BookOpen },
    { id: 'classrooms', label: t.navClassrooms, icon: Users },
    { id: 'ai-tutor', label: t.navAiTutor, icon: Sparkles },
    { id: 'saved', label: t.savedDeck, icon: Bookmark },
    { id: 'admin', label: t.navAdmin, icon: ShieldCheck },
  ];

  const totalAlerts = unreadDmCount + pendingRequestsCount;

  return (
    <>
      {/* Desktop / Tablet Left Navigation Rail (Instagram Web style) */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex flex-col justify-between fixed top-0 left-0 bottom-0 z-30 w-[76px] xl:w-[244px] bg-white border-r border-neutral-200 px-3 py-5 overflow-y-auto"
      >
        <div className="space-y-5">
          {/* Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('feed')}
            className="w-full px-3 py-2 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg"
          >
            <span className="hidden xl:inline font-display text-2xl font-bold tracking-tight text-neutral-900 whitespace-nowrap">
              TeachGram
            </span>
            <span className="xl:hidden font-display text-xl font-bold text-neutral-900 flex justify-center">
              TG
            </span>
          </button>

          {/* Vertical Nav Stack */}
          <nav className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const count = item.badge || 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center justify-center xl:justify-between gap-3 px-3 py-2.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-neutral-950 font-bold bg-neutral-100/80'
                      : 'text-neutral-700 font-normal hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="relative shrink-0">
                      <Icon
                        className={`w-6 h-6 ${
                          isActive ? 'stroke-[2.4]' : 'stroke-[1.75]'
                        }`}
                        aria-hidden="true"
                      />
                      {count > 0 && (
                        <span className="xl:hidden absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF3040] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                          {count > 9 ? '9+' : count}
                        </span>
                      )}
                    </div>
                    <span className="hidden xl:inline text-[15px] truncate">
                      {item.label}
                    </span>
                  </div>
                  {count > 0 && (
                    <span className="hidden xl:inline-flex min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF3040] text-white text-[11px] font-bold items-center justify-center tabular-nums">
                      {count > 99 ? '99+' : count}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Create Lesson Action */}
            <button
              type="button"
              onClick={onOpenComposer}
              className="w-full flex items-center justify-center xl:justify-start gap-4 px-3 py-2.5 rounded-lg text-neutral-700 hover:bg-neutral-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <PlusSquare
                className="w-6 h-6 shrink-0 stroke-[1.75]"
                aria-hidden="true"
              />
              <span className="hidden xl:inline text-[15px]">
                {t.createLesson}
              </span>
            </button>

            {/* Profile / Portal */}
            <button
              type="button"
              onClick={() => onSelectTab('educators')}
              className={`w-full flex items-center justify-center xl:justify-start gap-4 px-3 py-2.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'educators'
                  ? 'text-neutral-950 font-bold bg-neutral-100/80'
                  : 'text-neutral-700 font-normal hover:bg-neutral-100'
              }`}
            >
              {userInitials ? (
                <div
                  className={`w-6 h-6 rounded-full bg-neutral-900 text-white text-[10px] font-semibold flex items-center justify-center shrink-0 ${
                    activeTab === 'educators'
                      ? 'ring-2 ring-neutral-900 ring-offset-1'
                      : ''
                  }`}
                >
                  {userInitials}
                </div>
              ) : (
                <UserIcon
                  className={`w-6 h-6 shrink-0 ${
                    activeTab === 'educators' ? 'stroke-[2.4]' : 'stroke-[1.75]'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span className="hidden xl:inline text-[15px] truncate">
                {userName ? 'Profile' : 'Profile & Portal'}
              </span>
            </button>
          </nav>
        </div>

        {/* Bottom Language Switcher */}
        <div className="hidden xl:block px-3 pt-4 border-t border-neutral-100 mt-4">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>{t.languageLabel}</span>
            <div className="flex items-center gap-1">
              {(['en', 'rw', 'fr'] as LocaleCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLocale(code)}
                  className={`px-1.5 py-0.5 uppercase rounded text-[11px] cursor-pointer ${
                    locale === code
                      ? 'font-bold text-neutral-900 bg-neutral-100'
                      : 'text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 h-14 bg-white border-b border-neutral-200 px-4 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onSelectTab('feed')}
          className="font-display text-xl font-bold tracking-tight text-neutral-900 whitespace-nowrap"
        >
          TeachGram
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSelectTab('friends')}
            aria-label={t.navFriends}
            className={`relative p-1.5 rounded-lg ${
              activeTab === 'friends' ? 'text-neutral-950' : 'text-neutral-700'
            }`}
          >
            <Heart className="w-5 h-5" />
            {pendingRequestsCount > 0 && (
              <span className="absolute top-0 right-0 min-w-[14px] h-3.5 px-1 rounded-full bg-[#FF3040] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {pendingRequestsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('messages')}
            aria-label={t.navMessages}
            className={`relative p-1.5 rounded-lg ${
              activeTab === 'messages' ? 'text-neutral-950' : 'text-neutral-700'
            }`}
          >
            <MessageCircle className="w-5 h-5" />
            {unreadDmCount > 0 && (
              <span className="absolute top-0 right-0 min-w-[14px] h-3.5 px-1 rounded-full bg-[#FF3040] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {unreadDmCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenComposer}
            aria-label={t.createLesson}
            className="p-1.5 text-neutral-900 rounded-lg"
          >
            <PlusSquare className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-13 bg-white border-t border-neutral-200 flex items-center justify-around px-2"
      >
        <button
          type="button"
          onClick={() => onSelectTab('feed')}
          aria-label={t.navFeed}
          className={`p-2 ${activeTab === 'feed' ? 'text-neutral-950' : 'text-neutral-500'}`}
        >
          <Home
            className={`w-6 h-6 ${activeTab === 'feed' ? 'stroke-[2.4]' : 'stroke-[1.75]'}`}
          />
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('explore')}
          aria-label={t.navExplore}
          className={`p-2 ${activeTab === 'explore' ? 'text-neutral-950' : 'text-neutral-500'}`}
        >
          <Compass
            className={`w-6 h-6 ${activeTab === 'explore' ? 'stroke-[2.4]' : 'stroke-[1.75]'}`}
          />
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('courses')}
          aria-label={t.navCourses}
          className={`p-2 ${activeTab === 'courses' ? 'text-neutral-950' : 'text-neutral-500'}`}
        >
          <BookOpen
            className={`w-6 h-6 ${activeTab === 'courses' ? 'stroke-[2.4]' : 'stroke-[1.75]'}`}
          />
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('messages')}
          aria-label={t.navMessages}
          className={`relative p-2 ${activeTab === 'messages' ? 'text-neutral-950' : 'text-neutral-500'}`}
        >
          <Send
            className={`w-6 h-6 ${activeTab === 'messages' ? 'stroke-[2.4]' : 'stroke-[1.75]'}`}
          />
          {totalAlerts > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#FF3040]" />
          )}
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('educators')}
          aria-label="Profile"
          className={`p-2 ${activeTab === 'educators' ? 'text-neutral-950' : 'text-neutral-500'}`}
        >
          {userInitials ? (
            <div
              className={`w-6 h-6 rounded-full bg-neutral-900 text-white text-[10px] font-semibold flex items-center justify-center ${
                activeTab === 'educators'
                  ? 'ring-2 ring-neutral-900 ring-offset-1'
                  : ''
              }`}
            >
              {userInitials}
            </div>
          ) : (
            <UserIcon
              className={`w-6 h-6 ${activeTab === 'educators' ? 'stroke-[2.4]' : 'stroke-[1.75]'}`}
            />
          )}
        </button>
      </nav>
    </>
  );
}

