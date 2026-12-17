import { Flag, Send, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { TranslationBundle } from '../i18n/translations';
import {
  DISCIPLINES,
  type Discipline,
  type LessonItem,
  type LocaleCode,
  type TeachGramRole,
} from '../types/teachgram';

type TutorMode = 'explain' | 'hint' | 'practice' | 'educator_outline' | 'rubric';

interface TutorTurn {
  id: string;
  question: string;
  answer: string;
  mode: TutorMode;
  groundedIn: string | null;
}

interface AiTutorViewProps {
  t: TranslationBundle;
  locale: LocaleCode;
  role: TeachGramRole;
  lessons: LessonItem[];
  onFlagOutput: (turn: TutorTurn) => Promise<void>;
}

const MODE_OPTIONS: { id: TutorMode; label: string }[] = [
  { id: 'explain', label: 'Guided Explanation' },
  { id: 'hint', label: 'Socratic Hint' },
  { id: 'practice', label: 'Practice Check' },
  { id: 'educator_outline', label: 'Lesson Outline' },
  { id: 'rubric', label: 'Grading Rubric' },
];

export function AiTutorView({
  t,
  locale,
  role,
  lessons,
  onFlagOutput,
}: AiTutorViewProps) {
  const [mode, setMode] = useState<TutorMode>(
    role === 'teacher' ? 'educator_outline' : 'explain'
  );
  const [discipline, setDiscipline] = useState<Discipline>('Physics');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    lessons[0]?.id || ''
  );
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [turns, setTurns] = useState<TutorTurn[]>([]);
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());

  const groundedLesson = lessons.find((l) => l.id === selectedLessonId) || null;

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || loading) return;
    setErrorMsg(null);
    setLoading(true);

    try {
      const response = await fetch('/api/ai-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          role,
          locale,
          discipline: groundedLesson?.discipline || discipline,
          contextTitle: groundedLesson?.title || '',
          contextSummary: groundedLesson?.caption || '',
          question: question.trim(),
        }),
      });
      const data = (await response.json()) as {
        answer?: string;
        error?: string;
        groundedIn?: string | null;
      };

      if (!response.ok || !data.answer) {
        setErrorMsg(data.error || 'Unable to generate a tutor response.');
        return;
      }

      setTurns((prev) => [
        {
          id: `turn_${Date.now()}`,
          question: question.trim(),
          answer: data.answer!,
          mode,
          groundedIn: data.groundedIn || null,
        },
        ...prev,
      ]);
      setQuestion('');
    } catch {
      setErrorMsg('Network error reaching TeachGram AI Tutor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
        <div className="flex items-center gap-2 text-blue-700 text-xs font-semibold">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>Human-Reviewed Learning Assistance</span>
        </div>
        <h1 className="font-display text-2xl font-semibold text-slate-900">
          {t.aiTutorHeading}
        </h1>
        <p className="text-sm text-slate-600">{t.aiTutorSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-6 items-start">
        {/* Controls Panel */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Assistance Mode
            </label>
            <div className="flex flex-col gap-1.5">
              {MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg text-left transition-colors cursor-pointer ${
                    mode === opt.id
                      ? 'bg-blue-50 text-blue-800 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ground in Course / Lesson
            </label>
            <select
              value={selectedLessonId}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-600"
            >
              <option value="">General Discipline Context</option>
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.discipline}: {l.title.slice(0, 48)}
                </option>
              ))}
            </select>
          </div>

          {!groundedLesson && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Discipline
              </label>
              <select
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as Discipline)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {DISCIPLINES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          )}

          <p className="text-[11px] text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
            AI responses are guidance only and never access private student records. Flag any inaccurate output for moderator review.
          </p>
        </div>

        {/* Prompt + Response Stream */}
        <div className="space-y-5">
          <form
            onSubmit={handleAsk}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <label
              htmlFor="ai-tutor-input"
              className="block text-xs font-semibold text-slate-700"
            >
              Ask a Question or Describe What You Are Teaching
            </label>
            <textarea
              id="ai-tutor-input"
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                mode === 'hint'
                  ? 'Describe where you are stuck so the tutor gives a hint without spoiling the answer...'
                  : 'e.g., Why does crown glass refract violet light more steeply than red light?'
              }
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 resize-none"
            />
            {errorMsg && (
              <div className="px-3.5 py-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {errorMsg}
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Output language: <span className="font-medium uppercase">{locale}</span>
              </span>
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-45 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{loading ? 'Thinking...' : 'Ask AI Tutor'}</span>
              </button>
            </div>
          </form>

          {turns.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
              <p className="font-display text-base font-semibold text-slate-900">
                Ready for your question
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Select a mode on the left and ask about any lesson concept, request a Socratic hint, or generate a 3-slide teaching outline.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {turns.map((turn) => {
                const isFlagged = flaggedIds.has(turn.id);
                return (
                  <div
                    key={turn.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        Mode: <span className="font-medium text-slate-800">{turn.mode}</span>
                        {turn.groundedIn ? ` · Grounded in "${turn.groundedIn}"` : ''}
                      </span>
                      <button
                        type="button"
                        disabled={isFlagged}
                        onClick={async () => {
                          await onFlagOutput(turn);
                          setFlaggedIds((prev) => new Set(prev).add(turn.id));
                        }}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-700 disabled:text-emerald-700 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isFlagged ? 'Reported to Moderation' : 'Flag Output'}</span>
                      </button>
                    </div>
                    <div className="text-sm font-semibold text-slate-900">
                      {turn.question}
                    </div>
                    <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed bg-slate-50 border border-slate-100 rounded-lg p-4">
                      {turn.answer}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
