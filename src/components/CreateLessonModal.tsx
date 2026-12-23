import { type UploadTask } from 'firebase/storage';
import {
  ImagePlus,
  Link2,
  Plus,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { NewLessonDraft } from '../services/teachgramDb';
import {
  MEDIA_ACCEPT_ATTR,
  detectMediaTypeFromUrl,
  formatFileSize,
  formatStorageError,
  getVideoEmbedUrl,
  isValidMediaUrl,
  uploadLessonMedia,
  validateMediaFile,
  type LessonMediaType,
} from '../services/teachgramMedia';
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
  currentUserId: string | null;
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
  currentUserId,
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
  const [mediaMode, setMediaMode] = useState<'upload' | 'url'>('upload');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [mediaType, setMediaType] = useState<LessonMediaType | undefined>(undefined);
  const [mediaAlt, setMediaAlt] = useState('');
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [selectedFileMeta, setSelectedFileMeta] = useState<{
    name: string;
    size: number;
    type: LessonMediaType;
  } | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [storageNeedsSetup, setStorageNeedsSetup] = useState(false);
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

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTaskRef = useRef<UploadTask | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    previewUrlRef.current = localPreviewUrl;
  }, [localPreviewUrl]);

  useEffect(() => {
    return () => {
      uploadTaskRef.current?.cancel();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const clearMedia = () => {
    uploadTaskRef.current?.cancel();
    uploadTaskRef.current = null;
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
      setLocalPreviewUrl(null);
    }
    setMediaUrl('');
    setMediaUrlInput('');
    setMediaType(undefined);
    setMediaAlt('');
    setSelectedFileMeta(null);
    setUploadProgress(null);
    setUploadingMedia(false);
    setMediaError(null);
    setStorageNeedsSetup(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setMediaError(null);
    setStorageNeedsSetup(false);

    const validation = validateMediaFile(file);
    if (!validation.ok || !validation.mediaType) {
      setMediaError(validation.error || 'Unsupported file.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (!currentUserId) {
      setMediaError('Please sign in first to upload images or videos.');
      return;
    }

    uploadTaskRef.current?.cancel();
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }
    const preview = URL.createObjectURL(file);
    setLocalPreviewUrl(preview);
    setSelectedFileMeta({
      name: file.name,
      size: file.size,
      type: validation.mediaType,
    });
    setMediaType(validation.mediaType);
    setMediaUrl('');
    setUploadingMedia(true);
    setUploadProgress(0);

    try {
      const result = await uploadLessonMedia(
        currentUserId,
        file,
        (pct) => setUploadProgress(pct),
        (task) => {
          uploadTaskRef.current = task;
        }
      );
      setMediaUrl(result.url);
      setMediaType(result.mediaType);
      setUploadProgress(100);
    } catch (err) {
      const formatted = formatStorageError(err);
      if (formatted.code !== 'storage/canceled') {
        setMediaError(formatted.message);
        setStorageNeedsSetup(Boolean(formatted.storageNotReady));
      }
      setMediaUrl('');
    } finally {
      setUploadingMedia(false);
      uploadTaskRef.current = null;
    }
  };

  const handleMediaUrlApply = (raw: string) => {
    setMediaUrlInput(raw);
    setMediaError(null);
    setStorageNeedsSetup(false);
    const trimmed = raw.trim();
    if (!trimmed) {
      setMediaUrl('');
      setMediaType(undefined);
      return;
    }
    if (!isValidMediaUrl(trimmed)) {
      setMediaUrl('');
      setMediaType(undefined);
      setMediaError('Enter a valid http:// or https:// image or video URL.');
      return;
    }
    const detected = detectMediaTypeFromUrl(trimmed);
    setMediaUrl(trimmed);
    setMediaType(detected);
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
      setLocalPreviewUrl(null);
    }
    setSelectedFileMeta(null);
  };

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

    if (uploadingMedia) {
      setErrorMsg('Please wait for your image or video upload to finish before publishing.');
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
        mediaUrl: mediaUrl || undefined,
        mediaType: mediaUrl ? mediaType : undefined,
        mediaAlt: mediaUrl ? mediaAlt.trim() || title.trim() : undefined,
        slides: validSlides,
        quizQuestion: quizQuestion.trim(),
        quizOptions: filledOptions,
        quizCorrectIndex: Math.min(quizCorrectIndex, filledOptions.length - 1),
        quizExplanation: quizExplanation.trim(),
      });
      setTitle('');
      setSubtopic('');
      setCaption('');
      clearMedia();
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

            {/* Cover Image or Video Section */}
            <div className="space-y-3 pt-4 border-t border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Cover Photo or Video <span className="font-normal text-slate-500">(Optional)</span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Upload JPG/PNG/WebP/GIF (max 10 MB) or MP4/WebM/MOV (max 50 MB), or paste a link
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setMediaMode('upload');
                      setMediaError(null);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                      mediaMode === 'upload'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Upload className="w-3 h-3" aria-hidden="true" />
                    <span>Upload File</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMediaMode('url');
                      setMediaError(null);
                      setStorageNeedsSetup(false);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                      mediaMode === 'url'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Link2 className="w-3 h-3" aria-hidden="true" />
                    <span>Paste Link</span>
                  </button>
                </div>
              </div>

              {mediaMode === 'upload' ? (
                <div className="space-y-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={MEDIA_ACCEPT_ATTR}
                    onChange={(e) => handleFileSelected(e.target.files?.[0])}
                    className="hidden"
                    id="lesson-media-input"
                  />
                  <label
                    htmlFor="lesson-media-input"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleFileSelected(e.dataTransfer.files?.[0]);
                    }}
                    className="flex flex-col items-center justify-center gap-1.5 px-4 py-5 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100/80 transition-colors cursor-pointer text-center"
                  >
                    <div className="flex items-center gap-2 text-slate-600">
                      <ImagePlus className="w-5 h-5" aria-hidden="true" />
                      <Video className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-medium text-slate-800">
                      {selectedFileMeta
                        ? 'Click to replace photo or video'
                        : 'Click or drag a photo or video here'}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Images up to 10 MB · Videos up to 50 MB
                    </span>
                  </label>

                  {uploadingMedia && uploadProgress !== null && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-600 tabular-nums">
                        <span>Uploading {selectedFileMeta?.name || 'media'}...</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 transition-all duration-150"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    type="url"
                    value={mediaUrlInput}
                    onChange={(e) => handleMediaUrlApply(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.mediaUrlMax}
                    placeholder="https://... (image URL, .mp4/.webm video, YouTube, or Vimeo)"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
              )}

              {mediaError && (
                <div className="px-3.5 py-2.5 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg space-y-2">
                  <p className="leading-relaxed">{mediaError}</p>
                  {storageNeedsSetup && (
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href="https://console.firebase.google.com/project/gen-lang-client-0011137385/storage"
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 text-[11px] font-semibold bg-amber-700 hover:bg-amber-800 text-white rounded-md"
                      >
                        Open Firebase Storage
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setMediaMode('url');
                          setMediaError(null);
                          setStorageNeedsSetup(false);
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-white border border-amber-300 text-amber-900 rounded-md hover:bg-amber-100 cursor-pointer"
                      >
                        Switch to Paste Link
                      </button>
                    </div>
                  )}
                </div>
              )}

              {(localPreviewUrl || mediaUrl) && (
                <div className="space-y-2">
                  <div className="relative rounded-lg overflow-hidden bg-slate-950 aspect-[16/9] border border-slate-200">
                    {mediaType === 'video' ? (
                      getVideoEmbedUrl(mediaUrl) ? (
                        <iframe
                          src={getVideoEmbedUrl(mediaUrl) || undefined}
                          title="Lesson video preview"
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          src={mediaUrl || localPreviewUrl || undefined}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-contain bg-black"
                        />
                      )
                    ) : (
                      <img
                        src={mediaUrl || localPreviewUrl || undefined}
                        alt={mediaAlt || title || 'Lesson cover preview'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={clearMedia}
                      aria-label="Remove cover media"
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                    <span>
                      {selectedFileMeta
                        ? `${selectedFileMeta.type === 'video' ? 'Video' : 'Image'} · ${selectedFileMeta.name} (${formatFileSize(selectedFileMeta.size)})`
                        : `${mediaType === 'video' ? 'Video link' : 'Image link'} ready`}
                      {mediaUrl && !uploadingMedia ? ' · Uploaded' : ''}
                    </span>
                  </div>

                  <input
                    type="text"
                    value={mediaAlt}
                    onChange={(e) => setMediaAlt(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.mediaAltMax}
                    placeholder="Optional short description (alt text) for this photo or video..."
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-blue-600"
                  />
                </div>
              )}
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
                disabled={submitting || uploadingMedia}
                className="px-5 py-2 text-xs font-medium bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {uploadingMedia
                  ? 'Uploading media...'
                  : submitting
                  ? 'Publishing...'
                  : 'Publish Micro-Lesson'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
