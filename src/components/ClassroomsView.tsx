import { Hand, Plus, Send, Users, Video } from 'lucide-react';
import { useState } from 'react';
import type { TranslationBundle } from '../i18n/translations';
import type { CreateTeachGramDbInput } from '../services/teachgramDb';
import {
  DISCIPLINES,
  type Discipline,
  type TeachGramDbRecord,
  type TeachGramRole,
} from '../types/teachgram';

interface ClassroomsViewProps {
  t: TranslationBundle;
  records: TeachGramDbRecord[];
  currentUserId: string | null;
  role: TeachGramRole;
  onRequestSignIn: () => void;
  onCreateRecord: (input: CreateTeachGramDbInput) => Promise<void>;
  onCheckInSession: (session: TeachGramDbRecord) => Promise<void>;
}

export function ClassroomsView({
  t,
  records,
  currentUserId,
  role,
  onRequestSignIn,
  onCreateRecord,
  onCheckInSession,
}: ClassroomsViewProps) {
  const [joinedIds, setJoinedIds] = useState<Set<string>>(new Set());
  const [handRaisedIds, setHandRaisedIds] = useState<Set<string>>(new Set());
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionDiscipline, setSessionDiscipline] = useState<Discipline>('Physics');
  const [sessionSummary, setSessionSummary] = useState('');
  const [sessionTime, setSessionTime] = useState('Friday · 14:00 CAT');
  const [recordingConsent, setRecordingConsent] = useState(true);
  const [channelInput, setChannelInput] = useState('');
  const [posting, setPosting] = useState(false);

  const sessions = records.filter((r) => r.recordType === 'live_session');
  const channelMessages = records
    .filter((r) => r.recordType === 'channel_message')
    .sort((a, b) => a.createdAtMs - b.createdAtMs);

  const canSchedule = role === 'teacher' || role === 'admin';

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      onRequestSignIn();
      return;
    }
    if (!sessionTitle.trim() || !sessionSummary.trim()) return;
    setPosting(true);
    try {
      await onCreateRecord({
        recordType: 'live_session',
        discipline: sessionDiscipline,
        title: sessionTitle.trim(),
        summary: sessionSummary.trim(),
        visibility: 'public',
        status: 'scheduled',
        tags: ['virtual-classroom', sessionDiscipline.toLowerCase()],
        details: {
          scheduledLabel: sessionTime.trim() || 'Scheduled',
          recordingConsentRequired: recordingConsent,
          handRaisedCount: 0,
          roomCode: `TG-${Math.floor(100 + Math.random() * 900)}`,
        },
      });
      setSessionTitle('');
      setSessionSummary('');
      setShowScheduleForm(false);
    } finally {
      setPosting(false);
    }
  };

  const handleJoinSession = async (session: TeachGramDbRecord) => {
    if (!joinedIds.has(session.recordId)) {
      setJoinedIds((prev) => new Set(prev).add(session.recordId));
      await onCheckInSession(session);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      onRequestSignIn();
      return;
    }
    if (!channelInput.trim() || posting) return;
    setPosting(true);
    try {
      await onCreateRecord({
        recordType: 'channel_message',
        discipline: 'Computer Science',
        title: 'General Study Channel',
        summary: channelInput.trim(),
        visibility: 'public',
        status: 'active',
        tags: ['channel', 'discussion'],
        details: {
          channelName: 'General Study Channel',
        },
      });
      setChannelInput('');
    } finally {
      setPosting(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            {t.classroomsHeading}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">{t.classroomsSubtitle}</p>
        </div>

        {canSchedule && (
          <button
            type="button"
            onClick={() => setShowScheduleForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Schedule Class</span>
          </button>
        )}
      </div>

      {showScheduleForm && (
        <form
          onSubmit={handleSchedule}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Schedule Virtual Classroom Session
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Session Title
              </label>
              <input
                type="text"
                required
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder="e.g., Live Q&A: Wave Interference Lab Walkthrough"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Discipline
              </label>
              <select
                value={sessionDiscipline}
                onChange={(e) => setSessionDiscipline(e.target.value as Discipline)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {DISCIPLINES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Schedule & Timezone
              </label>
              <input
                type="text"
                value={sessionTime}
                onChange={(e) => setSessionTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordingConsent}
                  onChange={(e) => setRecordingConsent(e.target.checked)}
                  className="accent-blue-700"
                />
                <span>Require explicit participant recording consent</span>
              </label>
            </div>
          </div>

          <textarea
            rows={2}
            required
            value={sessionSummary}
            onChange={(e) => setSessionSummary(e.target.value)}
            placeholder="Agenda and pre-reading materials..."
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowScheduleForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={posting}
              className="px-4 py-2 text-xs font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 cursor-pointer"
            >
              {posting ? 'Scheduling...' : 'Save Session'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-6 items-start">
        {/* Live & Scheduled Classrooms */}
        <div className="space-y-4">
          {sessions.map((session) => {
            const isLive = session.status === 'live';
            const joined = joinedIds.has(session.recordId);
            const handRaised = handRaisedIds.has(session.recordId);

            return (
              <div
                key={session.recordId}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500">
                    <span className="font-medium text-blue-700">
                      {session.discipline}
                    </span>{' '}
                    · {String(session.details.scheduledLabel || 'Scheduled')} · Room{' '}
                    <span className="font-mono">
                      {String(session.details.roomCode || 'TG-101')}
                    </span>
                  </span>
                  <span
                    className={`font-medium ${
                      isLive ? 'text-emerald-700' : 'text-slate-600'
                    }`}
                  >
                    {isLive ? 'Live Session' : 'Scheduled'}
                  </span>
                </div>

                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {session.title}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {session.summary}
                </p>

                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                  <span>Host: {session.ownerName}</span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">
                    {session.metrics.completions} checked in
                  </span>
                  {session.details.recordingConsentRequired && (
                    <>
                      <span>·</span>
                      <span>Recording consent policy active</span>
                    </>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleJoinSession(session)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        joined
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-blue-700 text-white hover:bg-blue-800'
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {joined ? 'Attendance Checked In' : 'Join & Check In'}
                      </span>
                    </button>

                    {joined && (
                      <button
                        type="button"
                        onClick={() =>
                          setHandRaisedIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(session.recordId))
                              next.delete(session.recordId);
                            else next.add(session.recordId);
                            return next;
                          })
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          handRaised
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{handRaised ? 'Hand Raised' : 'Raise Hand'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Class Channel / Study Group Feed */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Class Study Channel
              </h2>
            </div>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {channelMessages.length} posts
            </span>
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {channelMessages.map((msg) => (
              <div
                key={msg.recordId}
                className="p-3.5 bg-slate-50 border border-slate-100 rounded-lg space-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">
                    {msg.ownerName}{' '}
                    <span className="font-normal text-slate-500">
                      @{msg.ownerHandle} · {msg.ownerRole}
                    </span>
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {msg.summary}
                </p>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendMessage} className="flex gap-2 pt-2 border-t border-slate-100">
            <input
              type="text"
              value={channelInput}
              onChange={(e) => setChannelInput(e.target.value)}
              placeholder={
                currentUserId
                  ? 'Share a question or study note in the channel...'
                  : 'Sign in with Google to message the class'
              }
              className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={posting || !channelInput.trim()}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
