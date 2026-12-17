import { X } from 'lucide-react';
import { useState } from 'react';
import {
  BLUEPRINT_LIMITS,
  DISCIPLINES,
  VISUAL_THEMES,
  type ConceptStoryDraft,
  type Discipline,
  type VisualTheme,
} from '../types/teachgram';

interface CreateStoryModalProps {
  isOpen: boolean;
  isSignedIn: boolean;
  defaultDiscipline?: Discipline;
  onClose: () => void;
  onRequestSignIn: () => void;
  onPublishStory: (draft: ConceptStoryDraft) => Promise<void>;
}

export function CreateStoryModal({
  isOpen,
  isSignedIn,
  defaultDiscipline = 'Physics',
  onClose,
  onRequestSignIn,
  onPublishStory,
}: CreateStoryModalProps) {
  const [discipline, setDiscipline] = useState<Discipline>(defaultDiscipline);
  const [theme, setTheme] = useState<VisualTheme>('cobalt');
  const [kicker, setKicker] = useState('60-Second Drop');
  const [headline, setHeadline] = useState('');
  const [detail, setDetail] = useState('');
  const [formula, setFormula] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!headline.trim() || !detail.trim() || saving) return;
    setSaving(true);
    try {
      await onPublishStory({
        discipline,
        theme,
        kicker: kicker.trim() || '60-Second Drop',
        headline: headline.trim(),
        detail: detail.trim(),
        formula: formula.trim(),
      });
      setHeadline('');
      setDetail('');
      setFormula('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create concept drop story"
      className="fixed inset-0 z-50 bg-neutral-950/65 flex items-center justify-center p-4"
    >
      <div className="bg-white w-full max-w-lg rounded-xl border border-neutral-200 overflow-hidden shadow-xl">
        <div className="px-5 py-3.5 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-neutral-900">
            Post a 60-Second Concept Story
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isSignedIn ? (
          <div className="p-8 text-center space-y-4">
            <p className="text-sm text-neutral-600">
              Sign in with your verified account to share a quick Concept Drop
              story with friends and followers.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestSignIn();
              }}
              className="px-4 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
            >
              Sign in to Post Story
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Discipline
                </label>
                <select
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value as Discipline)}
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-200 rounded-lg focus:outline-none"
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
                  Card Theme
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as VisualTheme)}
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-200 rounded-lg focus:outline-none capitalize"
                >
                  {VISUAL_THEMES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Kicker Label
              </label>
              <input
                type="text"
                value={kicker}
                onChange={(e) => setKicker(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.storyKickerMax}
                required
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Headline Idea
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.storyHeadlineMax}
                minLength={2}
                required
                placeholder="Why Binary Search cuts a billion items to 30 steps"
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                60-Second Explanation
              </label>
              <textarea
                rows={3}
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.storyDetailMax}
                minLength={4}
                required
                placeholder="Each comparison eliminates half the sorted range..."
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg focus:outline-none resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Key Equation / Formula (optional)
              </label>
              <input
                type="text"
                value={formula}
                onChange={(e) => setFormula(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.slideFormulaMax}
                placeholder="T(n) = O(log2 n)"
                className="w-full px-3 py-2 text-xs font-mono border border-neutral-200 rounded-lg focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Publishing...' : 'Share to Stories'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
