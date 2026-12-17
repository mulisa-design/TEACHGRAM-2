import { Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { NewLessonDraft } from '../services/teachgramDb';
import {
  BLUEPRINT_LIMITS,
  DISCIPLINES,
  VISUAL_THEMES,
  type Discipline,
  type LessonSlide,
  type VisualTheme,
} from '../types/teachgram';

interface CreateLessonModalProps {
  isOpen: boolean;
  isSignedIn: boolean;
  onClose: () => void;
  onRequestSignIn: () => void;
  onPublish: (draft: NewLessonDraft) => Promise<void>;
}

const THEME_LABELS: Record<VisualTheme, { label: string; swatch: string }> = {
  slate: { label: 'Slate Chalkboard', swatch: 'bg-slate-900' },
  cobalt: { label: 'Cobalt Blueprint', swatch: 'bg-blue-950' },
  emerald: { label: 'Botanical Green', swatch: 'bg-emerald-950' },
  amber: { label: 'Archival Amber', swatch: 'bg-stone-800' },
  stone: { label: 'Limestone Studio', swatch: 'bg-stone-900' },
};

export function CreateLessonModal({
  isOpen,
  isSignedIn,
  onClose,
  onRequestSignIn,
  onPublish,
}: CreateLessonModalProps) {
  const [title, setTitle] = useState('');
  const [discipline, setDiscipline] = useState<Discipline>('Physics');
  const [subtopic, setSubtopic] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(3);
  const [visualTheme, setVisualTheme] = useState<VisualTheme>('slate');
  const [caption, setCaption] = useState('');
  const [slides, setSlides] = useState<LessonSlide[]>([
    { heading: '', body: '', formula: '' },
    { heading: '', body: '', formula: '' },
  ]);
  const [quizQuestion, setQuizQuestion] = useState('');
  const [quizOptions, setQuizOptions] = useState(['', '', '']);
  const [quizCorrectIndex, setQuizCorrectIndex] = useState(0);
  const [quizExplanation, setQuizExplanation] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const updateSlide = (idx: number, field: keyof LessonSlide, val: string) => {
    setSlides((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, [field]: val } : s))
    );
  };

  const addSlide = () => {
    if (slides.length >= BLUEPRINT_LIMITS.maxSlides) return;
    setSlides((prev) => [...prev, { heading: '', body: '', formula: '' }]);
  };

  const removeSlide = (idx: number) => {
    if (slides.length <= 1) return;
    setSlides((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (title.trim().length < BLUEPRINT_LIMITS.titleMin) {
      setErrorMsg('Please enter a lesson title (at least 3 characters).');
      return;
    }
    if (subtopic.trim().length < BLUEPRINT_LIMITS.subtopicMin) {
      setErrorMsg('Please enter a subtopic (at least 2 characters).');
      return;
    }
    if (caption.trim().length < BLUEPRINT_LIMITS.captionMin) {
      setErrorMsg('Please enter a brief explanation (at least 10 characters).');
      return;
    }
    const validSlides = slides.filter((s) => s.heading.trim() && s.body.trim());
    if (validSlides.length === 0) {
      setErrorMsg('Add at least one complete breakdown slide with a heading and explanation.');
      return;
    }
    if (quizQuestion.trim().length < BLUEPRINT_LIMITS.quizQuestionMin) {
      setErrorMsg('Please enter a Quick Check question (at least 5 characters).');
      return;
    }
    const filledOptions = quizOptions.map((o) => o.trim()).filter(Boolean);
    if (filledOptions.length < 2) {
      setErrorMsg('Please provide at least 2 Quick Check answer choices.');
      return;
    }
    if (quizExplanation.trim().length < BLUEPRINT_LIMITS.quizExplanationMin) {
      setErrorMsg('Please enter a short Quick Check explanation.');
      return;
    }

    setSubmitting(true);
    try {
      await onPublish({
        title: title.trim(),
        caption: caption.trim(),
        discipline,
        subtopic: subtopic.trim(),
        durationMinutes,
        visualTheme,
        slides: validSlides,
        quizQuestion: quizQuestion.trim(),
        quizOptions: filledOptions,
        quizCorrectIndex: Math.min(quizCorrectIndex, filledOptions.length - 1),
        quizExplanation: quizExplanation.trim(),
      });
      setTitle('');
      setSubtopic('');
      setCaption('');
      setSlides([
        { heading: '', body: '', formula: '' },
        { heading: '', body: '', formula: '' },
      ]);
      setQuizQuestion('');
      setQuizOptions(['', '', '']);
      setQuizCorrectIndex(0);
      setQuizExplanation('');
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to publish lesson right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create visual micro-lesson"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Publish a Micro-Lesson
            </h2>
            <p className="text-xs text-slate-500">
              Build a swipeable concept deck with a 1-question Quick Check
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close composer"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isSignedIn ? (
          <div className="p-8 text-center space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Sign in to publish on TeachGram
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Connect your Google account to create an educator profile, publish
              visual micro-lessons, and save your study deck.
            </p>
            <button
              type="button"
              onClick={onRequestSignIn}
              className="px-5 py-2.5 text-sm font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto px-6 py-5 space-y-6"
          >
            {errorMsg && (
              <div className="px-4 py-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {errorMsg}
              </div>
            )}

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lesson Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.titleMax}
                  placeholder="e.g., Why Soap Breaks Surface Tension in 30 Seconds"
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

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Subtopic
                </label>
                <input
                  type="text"
                  value={subtopic}
                  onChange={(e) => setSubtopic(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.subtopicMax}
                  placeholder="e.g., Fluid Mechanics"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lesson Length (minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={durationMinutes}
                  onChange={(e) =>
                    setDurationMinutes(Math.max(1, Math.min(30, Number(e.target.value) || 1)))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Card Surface Theme
                </label>
                <div className="flex items-center gap-2 pt-1">
                  {VISUAL_THEMES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setVisualTheme(t)}
                      title={THEME_LABELS[t].label}
                      className={`w-8 h-8 rounded-lg ${THEME_LABELS[t].swatch} border-2 transition-transform cursor-pointer ${
                        visualTheme === t
                          ? 'border-blue-600 scale-110'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Feed Caption & Summary
                </label>
                <textarea
                  rows={2}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.captionMax}
                  placeholder="Write a concise hook explaining why this concept matters..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 resize-none"
                />
              </div>
            </div>

            {/* Slides Section */}
            <div className="space-y-3 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Breakdown Slides ({slides.length} / {BLUEPRINT_LIMITS.maxSlides})
                </h3>
                {slides.length < BLUEPRINT_LIMITS.maxSlides && (
                  <button
                    type="button"
                    onClick={addSlide}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Slide</span>
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {slides.map((slide, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">
                        Slide {idx + 1}
                      </span>
                      {slides.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSlide(idx)}
                          aria-label={`Remove slide ${idx + 1}`}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={slide.heading}
                      onChange={(e) => updateSlide(idx, 'heading', e.target.value)}
                      maxLength={BLUEPRINT_LIMITS.slideHeadingMax}
                      placeholder="Slide heading (e.g., 1. Hydrophilic vs. Hydrophobic Tails)"
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-blue-600"
                    />
                    <textarea
                      rows={2}
                      value={slide.body}
                      onChange={(e) => updateSlide(idx, 'body', e.target.value)}
                      maxLength={BLUEPRINT_LIMITS.slideBodyMax}
                      placeholder="Explain the step clearly in 2-3 sentences..."
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-blue-600 resize-none"
                    />
                    <input
                      type="text"
                      value={slide.formula}
                      onChange={(e) => updateSlide(idx, 'formula', e.target.value)}
                      maxLength={BLUEPRINT_LIMITS.slideFormulaMax}
                      placeholder="Optional key formula or rule (e.g., γ = F / 2L)"
                      className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md focus:outline-none focus:border-blue-600"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Check Quiz Section */}
            <div className="space-y-3 pt-4 border-t border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">
                Embedded Quick Check
              </h3>
              <input
                type="text"
                value={quizQuestion}
                onChange={(e) => setQuizQuestion(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.quizQuestionMax}
                placeholder="Ask 1 conceptual question to test comprehension..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />

              <div className="space-y-2">
                {quizOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctOption"
                      checked={quizCorrectIndex === idx}
                      onChange={() => setQuizCorrectIndex(idx)}
                      aria-label={`Mark option ${idx + 1} as correct`}
                      className="accent-blue-700 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        setQuizOptions((prev) =>
                          prev.map((o, i) => (i === idx ? e.target.value : o))
                        )
                      }
                      maxLength={BLUEPRINT_LIMITS.quizOptionMax}
                      placeholder={`Choice ${idx + 1}${quizCorrectIndex === idx ? ' (Correct Answer)' : ''}`}
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-blue-600"
                    />
                  </div>
                ))}
              </div>

              <input
                type="text"
                value={quizExplanation}
                onChange={(e) => setQuizExplanation(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.quizExplanationMax}
                placeholder="Brief explanation shown after the learner answers..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-xs font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Publishing...' : 'Publish Micro-Lesson'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
