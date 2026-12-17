import { BookOpen, CheckCircle2, ClipboardCheck, Plus } from 'lucide-react';
import { useState } from 'react';
import type { TranslationBundle } from '../i18n/translations';
import type { CreateTeachGramDbInput } from '../services/teachgramDb';
import {
  DISCIPLINES,
  type Discipline,
  type TeachGramDbRecord,
  type TeachGramRole,
} from '../types/teachgram';

interface CoursesViewProps {
  t: TranslationBundle;
  records: TeachGramDbRecord[];
  currentUserId: string | null;
  role: TeachGramRole;
  onRequestSignIn: () => void;
  onCreateRecord: (input: CreateTeachGramDbInput) => Promise<void>;
  onCompleteCourse: (course: TeachGramDbRecord) => Promise<void>;
  onGradeSubmission: (
    submission: TeachGramDbRecord,
    score: number,
    feedback: string
  ) => Promise<void>;
}

export function CoursesView({
  t,
  records,
  currentUserId,
  role,
  onRequestSignIn,
  onCreateRecord,
  onCompleteCourse,
  onGradeSubmission,
}: CoursesViewProps) {
  const [sectionTab, setSectionTab] = useState<'courses' | 'assignments' | 'submissions'>(
    'courses'
  );
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createType, setCreateType] = useState<'course' | 'assignment'>('course');
  const [title, setTitle] = useState('');
  const [discipline, setDiscipline] = useState<Discipline>('Physics');
  const [summary, setSummary] = useState('');
  const [extraField, setExtraField] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [submittingAssignment, setSubmittingAssignment] =
    useState<TeachGramDbRecord | null>(null);
  const [submissionWork, setSubmissionWork] = useState('');
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [gradeScore, setGradeScore] = useState(90);
  const [gradeFeedback, setGradeFeedback] = useState('');

  const courses = records.filter((r) => r.recordType === 'course');
  const assignments = records.filter((r) => r.recordType === 'assignment');
  const submissions = records.filter((r) => r.recordType === 'submission');

  const canAuthor = role === 'teacher' || role === 'admin';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      onRequestSignIn();
      return;
    }
    if (!title.trim() || !summary.trim()) return;
    setSubmitting(true);
    try {
      await onCreateRecord({
        recordType: createType,
        discipline,
        title: title.trim(),
        summary: summary.trim(),
        visibility: 'public',
        status: createType === 'course' ? 'published' : 'active',
        tags: [discipline.toLowerCase(), createType],
        details:
          createType === 'course'
            ? {
                modulesCount: 4,
                level: extraField.trim() || 'Intermediate',
                term: 'Term 1 · 2026',
              }
            : {
                dueDate: extraField.trim() || '2026-12-30',
                rubricSummary: 'Clarity (50 pts) · Accuracy (50 pts)',
              },
      });
      setTitle('');
      setSummary('');
      setExtraField('');
      setShowCreateForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      onRequestSignIn();
      return;
    }
    if (!submittingAssignment || !submissionWork.trim()) return;
    setSubmitting(true);
    try {
      await onCreateRecord({
        recordType: 'submission',
        discipline: submittingAssignment.discipline,
        title: `Submission: ${submittingAssignment.title}`,
        summary: submissionWork.trim(),
        visibility: 'public',
        status: 'submitted',
        tags: ['submission', submittingAssignment.discipline.toLowerCase()],
        metrics: { score: 0, maxScore: 100 },
        details: {
          assignmentId: submittingAssignment.recordId,
          assignmentTitle: submittingAssignment.title,
        },
      });
      setSubmissionWork('');
      setSubmittingAssignment(null);
      setSectionTab('submissions');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            {t.coursesHeading}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">{t.coursesSubtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canAuthor && (
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Course / Task</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
        <button
          type="button"
          onClick={() => setSectionTab('courses')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            sectionTab === 'courses'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Courses ({courses.length})
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('assignments')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            sectionTab === 'assignments'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Assignments ({assignments.length})
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('submissions')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            sectionTab === 'submissions'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Submissions & Grades ({submissions.length})
        </button>
      </div>

      {/* Create Course / Assignment Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Add Record to TEACHGRAM-DB
            </h2>
            <div className="inline-flex gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setCreateType('course')}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  createType === 'course'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Course
              </button>
              <button
                type="button"
                onClick={() => setCreateType('assignment')}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  createType === 'assignment'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Assignment
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  createType === 'course'
                    ? 'e.g., Applied Thermodynamics for Engineers'
                    : 'e.g., Problem Set 03: Heat Engine Efficiency'
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Discipline
              </label>
              <select
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as Discipline)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-600"
              >
                {DISCIPLINES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {createType === 'course' ? 'Course Overview' : 'Assignment Prompt & Rubric'}
            </label>
            <textarea
              rows={2}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {createType === 'course' ? 'Level (e.g., Foundational, Advanced)' : 'Due Date (YYYY-MM-DD)'}
            </label>
            <input
              type="text"
              value={extraField}
              onChange={(e) => setExtraField(e.target.value)}
              placeholder={createType === 'course' ? 'Intermediate' : '2026-12-30'}
              className="w-full sm:w-64 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Publish to TEACHGRAM-DB'}
            </button>
          </div>
        </form>
      )}

      {/* Courses List */}
      {sectionTab === 'courses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {courses.map((course) => (
            <div
              key={course.recordId}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    <span className="font-medium text-blue-700">
                      {course.discipline}
                    </span>{' '}
                    · {String(course.details.level || 'Intermediate')} ·{' '}
                    {course.institutionName}
                  </span>
                  <span className="font-mono tabular-nums">
                    {String(course.details.modulesCount || 4)} modules
                  </span>
                </div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {course.title}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {course.summary}
                </p>
                <p className="text-xs text-slate-500">
                  Instructor: {course.ownerName} (@{course.ownerHandle})
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="font-mono tabular-nums text-xs text-slate-500">
                  {course.metrics.completions} learners completed
                </span>
                <button
                  type="button"
                  onClick={() => onCompleteCourse(course)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mark Module Complete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assignments List */}
      {sectionTab === 'assignments' && (
        <div className="space-y-4">
          {submittingAssignment && (
            <form
              onSubmit={handleSubmitAssignment}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
            >
              <h3 className="font-display text-base font-semibold text-slate-900">
                Submit Work: {submittingAssignment.title}
              </h3>
              <textarea
                rows={3}
                required
                value={submissionWork}
                onChange={(e) => setSubmissionWork(e.target.value)}
                placeholder="Write your solution steps, lab observations, or link to methodology..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 resize-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSubmittingAssignment(null)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 text-xs font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Assignment'}
                </button>
              </div>
            </form>
          )}

          {assignments.map((assign) => (
            <div
              key={assign.recordId}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="text-xs text-slate-500">
                  <span className="font-medium text-blue-700">
                    {assign.discipline}
                  </span>{' '}
                  · Due {String(assign.details.dueDate || '2026-12-30')} ·{' '}
                  {assign.ownerName}
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  {assign.title}
                </h3>
                <p className="text-sm text-slate-600">{assign.summary}</p>
                {assign.details.rubricSummary && (
                  <p className="text-xs font-mono text-slate-500">
                    Rubric: {String(assign.details.rubricSummary)}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!currentUserId) {
                    onRequestSignIn();
                    return;
                  }
                  setSubmittingAssignment(assign);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Submit Work</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Submissions & Grading */}
      {sectionTab === 'submissions' && (
        <div className="space-y-4">
          {submissions.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <p className="font-display text-lg font-semibold text-slate-900">
                No assignment submissions yet
              </p>
              <p className="text-sm text-slate-500">
                Switch to the Assignments tab to submit coursework into TEACHGRAM-DB.
              </p>
            </div>
          ) : (
            submissions.map((sub) => {
              const isGraded = sub.status === 'graded';
              const isOwner = currentUserId === sub.ownerId;
              return (
                <div
                  key={sub.recordId}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500">
                        {sub.ownerName} (@{sub.ownerHandle}) · {sub.discipline}
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        {sub.title}
                      </h3>
                    </div>
                    <div className="text-right font-mono tabular-nums text-xs">
                      {isGraded ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {sub.metrics.score} / {sub.metrics.maxScore}
                        </span>
                      ) : (
                        <span className="text-amber-700 font-medium">
                          Submitted
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 bg-slate-50 border border-slate-100 rounded-lg p-3">
                    {sub.summary}
                  </p>
                  {sub.details.gradeFeedback && (
                    <p className="text-xs text-emerald-800">
                      Feedback: {String(sub.details.gradeFeedback)}
                    </p>
                  )}

                  {isOwner && !isGraded && gradingId !== sub.recordId && canAuthor && (
                    <button
                      type="button"
                      onClick={() => setGradingId(sub.recordId)}
                      className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                    >
                      Grade Submission
                    </button>
                  )}

                  {gradingId === sub.recordId && (
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={gradeScore}
                        onChange={(e) => setGradeScore(Number(e.target.value) || 0)}
                        className="w-20 px-2.5 py-1.5 text-xs border border-slate-200 rounded-md tabular-nums"
                      />
                      <input
                        type="text"
                        value={gradeFeedback}
                        onChange={(e) => setGradeFeedback(e.target.value)}
                        placeholder="Rubric feedback..."
                        className="flex-1 min-w-[200px] px-3 py-1.5 text-xs border border-slate-200 rounded-md"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await onGradeSubmission(
                            sub,
                            gradeScore,
                            gradeFeedback || 'Meets rubric expectations.'
                          );
                          setGradingId(null);
                          setGradeFeedback('');
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-emerald-700 text-white rounded-md cursor-pointer"
                      >
                        Save Grade
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
}
