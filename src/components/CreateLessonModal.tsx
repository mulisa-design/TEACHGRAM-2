import { type UploadTask } from 'firebase/storage';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Film,
  ImagePlus,
  Layers,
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
  MEDIA_ASPECTS,
  MEDIA_FILTERS,
  detectMediaTypeFromUrl,
  formatFileSize,
  formatStorageError,
  getAspectClassName,
  getFilterClassName,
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
  type LessonMediaItem,
  type LessonSlide,
  type MediaAspect,
  type MediaFilter,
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

interface ComposerMediaEntry {
  id: string;
  localPreviewUrl?: string;
  remoteUrl: string;
  type: LessonMediaType;
  alt: string;
  fileName?: string;
  fileSize?: number;
  progress: number | null;
  uploading: boolean;
  error?: string;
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
  const [step, setStep] = useState<'media' | 'details'>('media');
  const [mediaMode, setMediaMode] = useState<'upload' | 'url'>('upload');
  const [mediaEntries, setMediaEntries] = useState<ComposerMediaEntry[]>([]);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [mediaAspect, setMediaAspect] = useState<MediaAspect>('square');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('normal');
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [storageNeedsSetup, setStorageNeedsSetup] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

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
  const [includeLessonDeck, setIncludeLessonDeck] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTasksRef = useRef<Map<string, UploadTask>>(new Map());
  const entriesRef = useRef<ComposerMediaEntry[]>([]);

  useEffect(() => {
    entriesRef.current = mediaEntries;
  }, [mediaEntries]);

  // Cancel active uploads and revoke object URLs on unmount only
  useEffect(() => {
    const tasks = uploadTasksRef.current;
    return () => {
      tasks.forEach((task) => task.cancel());
      tasks.clear();
      entriesRef.current.forEach((entry) => {
        if (entry.localPreviewUrl) {
          URL.revokeObjectURL(entry.localPreviewUrl);
        }
      });
    };
  }, []);

  if (!isOpen) return null;

  const activeEntry =
    mediaEntries[Math.min(activeMediaIndex, Math.max(0, mediaEntries.length - 1))] ||
    null;
  const anyUploading = mediaEntries.some((m) => m.uploading);
  const readyEntries = mediaEntries.filter((m) => m.remoteUrl);
  const isMediaOnlyMode = readyEntries.length > 0 && !includeLessonDeck;
  const filterClass = getFilterClassName(mediaFilter);
  const aspectClass = getAspectClassName(mediaAspect);

  const resetAllMedia = () => {
    uploadTasksRef.current.forEach((task) => task.cancel());
    uploadTasksRef.current.clear();
    mediaEntries.forEach((entry) => {
      if (entry.localPreviewUrl) URL.revokeObjectURL(entry.localPreviewUrl);
    });
    setMediaEntries([]);
    setActiveMediaIndex(0);
    setMediaAspect('square');
    setMediaFilter('normal');
    setMediaUrlInput('');
    setMediaError(null);
    setStorageNeedsSetup(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const resetComposer = () => {
    resetAllMedia();
    setStep('media');
    setMediaMode('upload');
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
    setIncludeLessonDeck(false);
    setErrorMsg('');
  };

  const handleFilesSelected = async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    setMediaError(null);
    setStorageNeedsSetup(false);

    if (!currentUserId) {
      setMediaError('Please sign in first to upload photos or videos.');
      return;
    }

    const remaining = BLUEPRINT_LIMITS.maxCarouselMedia - mediaEntries.length;
    if (remaining <= 0) {
      setMediaError(
        `You can add up to ${BLUEPRINT_LIMITS.maxCarouselMedia} photos or videos per post.`
      );
      return;
    }

    const incomingFiles = Array.from(fileList).slice(0, remaining);
    if (fileList.length > remaining) {
      setMediaError(
        `Only the first ${remaining} item${remaining === 1 ? '' : 's'} were added (max ${BLUEPRINT_LIMITS.maxCarouselMedia} per post).`
      );
    }

    const validPairs: { entry: ComposerMediaEntry; file: File }[] = [];
    for (const file of incomingFiles) {
      const validation = validateMediaFile(file);
      if (!validation.ok || !validation.mediaType) {
        setMediaError(validation.error || 'Unsupported file selected.');
        continue;
      }
      const id = `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const localPreviewUrl = URL.createObjectURL(file);
      validPairs.push({
        file,
        entry: {
          id,
          localPreviewUrl,
          remoteUrl: '',
          type: validation.mediaType,
          alt: '',
          fileName: file.name,
          fileSize: file.size,
          progress: 0,
          uploading: true,
        },
      });
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
    if (validPairs.length === 0) return;

    const firstNewIdx = mediaEntries.length;
    setMediaEntries((prev) => [...prev, ...validPairs.map((p) => p.entry)]);
    setActiveMediaIndex(firstNewIdx);

    // Upload each file cleanly with independent progress tracking
    validPairs.forEach(async ({ entry, file }) => {
      try {
        const result = await uploadLessonMedia(
          currentUserId,
          file,
          (pct) => {
            setMediaEntries((prev) =>
              prev.map((m) =>
                m.id === entry.id ? { ...m, progress: pct } : m
              )
            );
          },
          (task) => {
            uploadTasksRef.current.set(entry.id, task);
          }
        );
        setMediaEntries((prev) =>
          prev.map((m) =>
            m.id === entry.id
              ? {
                  ...m,
                  remoteUrl: result.url,
                  type: result.mediaType,
                  progress: 100,
                  uploading: false,
                }
              : m
          )
        );
      } catch (err) {
        const formatted = formatStorageError(err);
        if (formatted.code !== 'storage/canceled') {
          setMediaError(formatted.message);
          setStorageNeedsSetup(Boolean(formatted.storageNotReady));
          setMediaEntries((prev) =>
            prev.map((m) =>
              m.id === entry.id
                ? {
                    ...m,
                    uploading: false,
                    progress: null,
                    error: formatted.message,
                  }
                : m
            )
          );
        }
      } finally {
        uploadTasksRef.current.delete(entry.id);
      }
    });
  };

  const handleAddMediaUrl = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setMediaError(null);
    setStorageNeedsSetup(false);
    const trimmed = mediaUrlInput.trim();
    if (!trimmed) return;

    if (mediaEntries.length >= BLUEPRINT_LIMITS.maxCarouselMedia) {
      setMediaError(
        `You can add up to ${BLUEPRINT_LIMITS.maxCarouselMedia} photos or videos per post.`
      );
      return;
    }

    if (!isValidMediaUrl(trimmed)) {
      setMediaError('Enter a valid http:// or https:// image or video URL.');
      return;
    }

    const detected = detectMediaTypeFromUrl(trimmed);
    const id = `u_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const nextEntry: ComposerMediaEntry = {
      id,
      remoteUrl: trimmed,
      type: detected,
      alt: '',
      progress: 100,
      uploading: false,
    };
    const nextIndex = mediaEntries.length;
    setMediaEntries((prev) => [...prev, nextEntry]);
    setActiveMediaIndex(nextIndex);
    setMediaUrlInput('');
  };

  const removeMediaEntry = (id: string) => {
    const task = uploadTasksRef.current.get(id);
    if (task) {
      task.cancel();
      uploadTasksRef.current.delete(id);
    }
    setMediaEntries((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target?.localPreviewUrl) URL.revokeObjectURL(target.localPreviewUrl);
      const next = prev.filter((m) => m.id !== id);
      setActiveMediaIndex((cur) => Math.max(0, Math.min(cur, next.length - 1)));
      return next;
    });
  };

  const moveMediaEntry = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= mediaEntries.length) return;
    setMediaEntries((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, item);
      return copy;
    });
    setActiveMediaIndex(targetIdx);
  };

  const updateActiveAlt = (val: string) => {
    if (!activeEntry) return;
    setMediaEntries((prev) =>
      prev.map((m) => (m.id === activeEntry.id ? { ...m, alt: val } : m))
    );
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

    if (anyUploading) {
      setErrorMsg('Please wait for your photos or videos to finish uploading.');
      return;
    }

    if (isMediaOnlyMode) {
      const hasVideo = readyEntries.some((m) => m.type === 'video');
      const fallbackLabel =
        readyEntries.length > 1
          ? 'Shared post'
          : hasVideo
          ? 'Shared video'
          : 'Shared photo';
      const trimmedCaption = caption.trim();
      const safeCaption = (trimmedCaption || fallbackLabel).slice(
        0,
        BLUEPRINT_LIMITS.captionMax
      );
      const safeTitle = (trimmedCaption || fallbackLabel).slice(0, 60);
      const safeSubtopic =
        readyEntries.length > 1
          ? 'Gallery'
          : readyEntries[0].type === 'video'
          ? 'Video Post'
          : 'Photo Post';

      const finalMediaItems: LessonMediaItem[] = readyEntries.map((m) => ({
        url: m.remoteUrl,
        type: m.type,
        alt: m.alt.trim() || safeTitle,
        filter: mediaFilter,
      }));

      setSubmitting(true);
      try {
        await onPublish({
          title: safeTitle,
          caption: safeCaption,
          discipline,
          subtopic: safeSubtopic,
          durationMinutes: 1,
          visualTheme: 'slate',
          mediaUrl: finalMediaItems[0]?.url,
          mediaType: finalMediaItems[0]?.type,
          mediaAlt: finalMediaItems[0]?.alt,
          mediaAspect,
          mediaFilter,
          mediaItems: finalMediaItems,
          slides: [
            {
              heading: 'Caption',
              body: safeCaption.slice(0, BLUEPRINT_LIMITS.slideBodyMax),
              formula: '',
            },
          ],
          quizQuestion: 'Quick check for this post',
          quizOptions: ['Got it', 'Review later'],
          quizCorrectIndex: 0,
          quizExplanation: 'Thanks for checking out this post!',
        });
        resetComposer();
        onClose();
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to share post right now.'
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (title.trim().length < BLUEPRINT_LIMITS.titleMin) {
      setErrorMsg('Please enter a post title.');
      return;
    }
    if (subtopic.trim().length < BLUEPRINT_LIMITS.subtopicMin) {
      setErrorMsg('Please enter a subtopic (at least 2 characters).');
      return;
    }
    if (caption.trim().length < BLUEPRINT_LIMITS.captionMin) {
      setErrorMsg('Please enter a brief caption.');
      return;
    }
    const validSlides = slides.filter((s) => s.heading.trim() && s.body.trim());
    if (validSlides.length === 0) {
      setErrorMsg(
        'Add at least one breakdown slide with a heading and explanation.'
      );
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

    const finalMediaItems: LessonMediaItem[] = readyEntries.map((m) => ({
      url: m.remoteUrl,
      type: m.type,
      alt: m.alt.trim() || title.trim(),
      filter: mediaFilter,
    }));

    setSubmitting(true);
    try {
      await onPublish({
        title: title.trim(),
        caption: caption.trim(),
        discipline,
        subtopic: subtopic.trim(),
        durationMinutes,
        visualTheme,
        mediaUrl: finalMediaItems[0]?.url,
        mediaType: finalMediaItems[0]?.type,
        mediaAlt: finalMediaItems[0]?.alt,
        mediaAspect: finalMediaItems.length > 0 ? mediaAspect : undefined,
        mediaFilter: finalMediaItems.length > 0 ? mediaFilter : undefined,
        mediaItems: finalMediaItems.length > 0 ? finalMediaItems : undefined,
        slides: validSlides,
        quizQuestion: quizQuestion.trim(),
        quizOptions: filledOptions,
        quizCorrectIndex: Math.min(quizCorrectIndex, filledOptions.length - 1),
        quizExplanation: quizExplanation.trim(),
      });
      resetComposer();
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to publish post right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create new post"
      className="fixed inset-0 z-50 bg-neutral-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white border border-neutral-200 rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Instagram-Style Modal Header */}
        <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between gap-3">
          {isSignedIn && step === 'details' ? (
            <button
              type="button"
              onClick={() => setStep('media')}
              aria-label="Back to media"
              className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-700 hover:text-neutral-950 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Media</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close composer"
              className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="text-center">
            <h2 className="font-display text-sm sm:text-base font-semibold text-neutral-900">
              {!isSignedIn
                ? 'Create new post'
                : step === 'media'
                ? 'Create new post'
                : isMediaOnlyMode
                ? 'New post'
                : 'Add caption & lesson deck'}
            </h2>
            {isSignedIn && (
              <p className="text-[11px] text-neutral-500">
                {step === 'media'
                  ? `Step 1 of 2 · Photos & videos (${mediaEntries.length}/${BLUEPRINT_LIMITS.maxCarouselMedia})`
                  : isMediaOnlyMode
                  ? 'Add a caption and share'
                  : 'Step 2 of 2 · Caption, slides & Quick Check'}
              </p>
            )}
          </div>

          {isSignedIn && step === 'media' ? (
            <button
              type="button"
              onClick={() => setStep('details')}
              disabled={anyUploading}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 disabled:opacity-40 cursor-pointer"
            >
              <span>{mediaEntries.length > 0 ? 'Next' : 'Skip'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close composer"
              className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {!isSignedIn ? (
          <div className="p-10 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full border-2 border-neutral-900 flex items-center justify-center">
              <ImagePlus className="w-8 h-8 text-neutral-900 stroke-[1.5]" />
            </div>
            <h3 className="font-display text-lg font-semibold text-neutral-900">
              Sign in to share photos & videos
            </h3>
            <p className="text-sm text-neutral-600 max-w-md mx-auto">
              Connect your account to upload multi-photo carousels, videos,
              stories, and interactive micro-lessons on TeachGram.
            </p>
            <button
              type="button"
              onClick={onRequestSignIn}
              className="px-5 py-2.5 text-sm font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors cursor-pointer"
            >
              Sign in to Create
            </button>
          </div>
        ) : step === 'media' ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {/* Hidden multi-file picker */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={MEDIA_ACCEPT_ATTR}
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="hidden"
              id="ig-post-media-input"
            />

            {/* Upload vs Paste Link switch */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-neutral-100">
                <button
                  type="button"
                  onClick={() => {
                    setMediaMode('upload');
                    setMediaError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    mediaMode === 'upload'
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Photos & Videos</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMediaMode('url');
                    setMediaError(null);
                    setStorageNeedsSetup(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    mediaMode === 'url'
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Paste Link</span>
                </button>
              </div>

              {mediaEntries.length > 0 && (
                <button
                  type="button"
                  onClick={resetAllMedia}
                  className="text-xs font-medium text-neutral-500 hover:text-rose-600 cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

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

            {/* Empty Dropzone OR Live Instagram Preview Stage */}
            {mediaEntries.length === 0 ? (
              mediaMode === 'upload' ? (
                <label
                  htmlFor="ig-post-media-input"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFilesSelected(e.dataTransfer.files);
                  }}
                  className={`flex flex-col items-center justify-center gap-3 px-6 py-16 border-2 border-dashed rounded-xl transition-colors cursor-pointer text-center ${
                    isDragging
                      ? 'border-blue-500 bg-blue-50/60'
                      : 'border-neutral-300 bg-neutral-50 hover:bg-neutral-100/70'
                  }`}
                >
                  <div className="flex items-center gap-2 text-neutral-800">
                    <ImagePlus className="w-10 h-10 stroke-[1.4]" />
                    <Film className="w-10 h-10 stroke-[1.4]" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-lg font-medium text-neutral-900">
                      Drag photos and videos here
                    </p>
                    <p className="text-xs text-neutral-500">
                      Select up to {BLUEPRINT_LIMITS.maxCarouselMedia} items for an
                      Instagram-style carousel (JPG/PNG/WebP/GIF ≤25 MB, MP4/WebM/MOV ≤800 MB)
                    </p>
                  </div>
                  <span className="px-4 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600">
                    Select from computer
                  </span>
                </label>
              ) : (
                <form
                  onSubmit={handleAddMediaUrl}
                  className="p-8 border border-neutral-200 rounded-xl bg-neutral-50 space-y-3"
                >
                  <div className="text-sm font-semibold text-neutral-900">
                    Add an image or video URL
                  </div>
                  <p className="text-xs text-neutral-500">
                    Paste direct image links, .mp4/.webm videos, or YouTube / Vimeo links.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={mediaUrlInput}
                      onChange={(e) => setMediaUrlInput(e.target.value)}
                      maxLength={BLUEPRINT_LIMITS.mediaUrlMax}
                      placeholder="https://..."
                      className="flex-1 px-3 py-2 text-xs bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
                    >
                      Add Media
                    </button>
                  </div>
                </form>
              )
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-[1fr_240px] gap-4 items-start">
                {/* Preview Stage */}
                <div className="space-y-3">
                  <div
                    className={`relative mx-auto w-full max-w-[440px] ${aspectClass} max-h-[420px] rounded-xl overflow-hidden bg-black border border-neutral-200`}
                  >
                    {activeEntry && activeEntry.type === 'video' ? (
                      getVideoEmbedUrl(activeEntry.remoteUrl) ? (
                        <iframe
                          src={getVideoEmbedUrl(activeEntry.remoteUrl) || undefined}
                          title="Video preview"
                          className={`w-full h-full ${filterClass}`}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          key={activeEntry.id}
                          src={activeEntry.remoteUrl || activeEntry.localPreviewUrl}
                          controls
                          playsInline
                          preload="metadata"
                          className={`w-full h-full object-cover ${filterClass}`}
                        />
                      )
                    ) : activeEntry ? (
                      <img
                        src={activeEntry.remoteUrl || activeEntry.localPreviewUrl}
                        alt={activeEntry.alt || 'Upload preview'}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover transition-all ${filterClass}`}
                      />
                    ) : null}

                    {/* Carousel prev/next on preview */}
                    {mediaEntries.length > 1 && activeMediaIndex > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveMediaIndex((i) => Math.max(0, i - 1))}
                        aria-label="Previous media"
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 text-neutral-900 hover:bg-white flex items-center justify-center shadow-sm cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    )}
                    {mediaEntries.length > 1 &&
                      activeMediaIndex < mediaEntries.length - 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveMediaIndex((i) =>
                              Math.min(mediaEntries.length - 1, i + 1)
                            )
                          }
                          aria-label="Next media"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 text-neutral-900 hover:bg-white flex items-center justify-center shadow-sm cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )}

                    {/* Progress overlay while uploading active item */}
                    {activeEntry?.uploading && activeEntry.progress !== null && (
                      <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center gap-2 text-white px-6">
                        <span className="text-xs font-semibold tabular-nums">
                          Uploading {activeEntry.progress}%
                        </span>
                        <div className="w-full max-w-[200px] h-1.5 rounded-full bg-white/25 overflow-hidden">
                          <div
                            className="h-full bg-blue-400 transition-all duration-150"
                            style={{ width: `${activeEntry.progress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Top slide badge */}
                    <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/65 text-white text-[11px] font-mono tabular-nums flex items-center gap-1">
                      {mediaEntries.length > 1 && <Layers className="w-3 h-3" />}
                      <span>
                        {activeMediaIndex + 1}/{mediaEntries.length}
                      </span>
                    </div>

                    {activeEntry && (
                      <button
                        type="button"
                        onClick={() => removeMediaEntry(activeEntry.id)}
                        aria-label="Remove this item"
                        className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Thumbnail Carousel Strip */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {mediaEntries.map((item, idx) => (
                      <div key={item.id} className="relative shrink-0 group">
                        <button
                          type="button"
                          onClick={() => setActiveMediaIndex(idx)}
                          className={`relative w-14 h-14 rounded-lg overflow-hidden border-2 cursor-pointer block ${
                            idx === activeMediaIndex
                              ? 'border-blue-500'
                              : 'border-transparent opacity-75 hover:opacity-100'
                          }`}
                        >
                          {item.type === 'video' ? (
                            <div className="w-full h-full bg-neutral-900 text-white flex items-center justify-center">
                              <Video className="w-5 h-5" />
                            </div>
                          ) : (
                            <img
                              src={item.remoteUrl || item.localPreviewUrl}
                              alt=""
                              referrerPolicy="no-referrer"
                              className={`w-full h-full object-cover ${filterClass}`}
                            />
                          )}
                          {item.uploading && (
                            <span className="absolute inset-0 bg-black/55 text-white text-[10px] font-mono flex items-center justify-center">
                              {item.progress ?? 0}%
                            </span>
                          )}
                          {item.error && (
                            <span className="absolute inset-0 bg-rose-900/70 text-white text-[10px] font-semibold flex items-center justify-center">
                              Err
                            </span>
                          )}
                        </button>
                        {idx === activeMediaIndex && mediaEntries.length > 1 && (
                          <div className="flex items-center justify-center gap-0.5 mt-1">
                            <button
                              type="button"
                              onClick={() => moveMediaEntry(idx, -1)}
                              disabled={idx === 0}
                              aria-label="Move left"
                              className="p-0.5 rounded bg-neutral-100 hover:bg-neutral-200 disabled:opacity-30 cursor-pointer"
                            >
                              <ChevronLeft className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveMediaEntry(idx, 1)}
                              disabled={idx === mediaEntries.length - 1}
                              aria-label="Move right"
                              className="p-0.5 rounded bg-neutral-100 hover:bg-neutral-200 disabled:opacity-30 cursor-pointer"
                            >
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}

                    {mediaEntries.length < BLUEPRINT_LIMITS.maxCarouselMedia &&
                      mediaMode === 'upload' && (
                        <label
                          htmlFor="ig-post-media-input"
                          title="Add more photos or videos"
                          className="w-14 h-14 rounded-lg border-2 border-dashed border-neutral-300 hover:border-blue-500 text-neutral-500 hover:text-blue-600 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Plus className="w-5 h-5" />
                        </label>
                      )}
                  </div>

                  {/* Quick Add Link when in URL mode */}
                  {mediaMode === 'url' &&
                    mediaEntries.length < BLUEPRINT_LIMITS.maxCarouselMedia && (
                      <form onSubmit={handleAddMediaUrl} className="flex gap-2">
                        <input
                          type="url"
                          value={mediaUrlInput}
                          onChange={(e) => setMediaUrlInput(e.target.value)}
                          maxLength={BLUEPRINT_LIMITS.mediaUrlMax}
                          placeholder="Add another image/video URL..."
                          className="flex-1 px-3 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-500"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 text-xs font-semibold bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 cursor-pointer"
                        >
                          Add
                        </button>
                      </form>
                    )}
                </div>

                {/* Right Edit Controls: Crop Ratio, Instagram Filters, Alt Text */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-neutral-900">
                      Aspect Ratio
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {MEDIA_ASPECTS.map((aspect) => (
                        <button
                          key={aspect.id}
                          type="button"
                          onClick={() => setMediaAspect(aspect.id)}
                          className={`py-2 px-1 text-center rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                            mediaAspect === aspect.id
                              ? 'border-blue-500 bg-blue-50 text-blue-700'
                              : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                          }`}
                        >
                          <div className="font-semibold">{aspect.ratioLabel}</div>
                          <div className="text-[10px] opacity-75">
                            {aspect.label}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-neutral-900">
                      Filter
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {MEDIA_FILTERS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setMediaFilter(preset.id)}
                          className="space-y-1 text-center cursor-pointer group"
                        >
                          <div
                            className={`aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                              mediaFilter === preset.id
                                ? 'border-blue-500'
                                : 'border-transparent group-hover:border-neutral-300'
                            }`}
                          >
                            {activeEntry?.type === 'image' ? (
                              <img
                                src={
                                  activeEntry.remoteUrl ||
                                  activeEntry.localPreviewUrl
                                }
                                alt=""
                                referrerPolicy="no-referrer"
                                className={`w-full h-full object-cover ${preset.className}`}
                              />
                            ) : (
                              <div
                                className={`w-full h-full bg-gradient-to-br from-amber-400 via-rose-500 to-indigo-600 ${preset.className}`}
                              />
                            )}
                          </div>
                          <span
                            className={`block text-[10px] truncate ${
                              mediaFilter === preset.id
                                ? 'font-semibold text-blue-600'
                                : 'text-neutral-600'
                            }`}
                          >
                            {preset.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {activeEntry && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-neutral-900">
                        Alt text (optional)
                      </label>
                      <input
                        type="text"
                        value={activeEntry.alt}
                        onChange={(e) => updateActiveAlt(e.target.value)}
                        maxLength={BLUEPRINT_LIMITS.mediaAltMax}
                        placeholder="Describe this photo or video..."
                        className="w-full px-3 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                      />
                      {activeEntry.fileName && activeEntry.fileSize && (
                        <p className="text-[10px] text-neutral-500 truncate">
                          {activeEntry.fileName} ·{' '}
                          {formatFileSize(activeEntry.fileSize)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 1 Footer CTA */}
            <div className="pt-3 border-t border-neutral-200 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep('details')}
                className="text-xs font-medium text-neutral-500 hover:text-neutral-900 cursor-pointer"
              >
                Skip media (text slides only)
              </button>
              <button
                type="button"
                onClick={() => setStep('details')}
                disabled={anyUploading}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
              >
                <span>
                  {anyUploading
                    ? 'Uploading media...'
                    : mediaEntries.length > 0
                    ? `Next (${readyEntries.length} ready)`
                    : 'Continue'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5"
          >
            {errorMsg && (
              <div className="px-4 py-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {errorMsg}
              </div>
            )}

            {/* Compact Media Preview Strip */}
            {readyEntries.length > 0 && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 overflow-x-auto">
                {readyEntries.map((item) => (
                  <div
                    key={item.id}
                    className="w-12 h-12 rounded-md overflow-hidden bg-black shrink-0"
                  >
                    {item.type === 'video' ? (
                      <div className="w-full h-full flex items-center justify-center text-white">
                        <Video className="w-4 h-4" />
                      </div>
                    ) : (
                      <img
                        src={item.remoteUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover ${filterClass}`}
                      />
                    )}
                  </div>
                ))}
                <div className="text-xs text-neutral-600 px-1 shrink-0">
                  <div className="font-semibold text-neutral-900">
                    {readyEntries.length} media item
                    {readyEntries.length === 1 ? '' : 's'} attached
                  </div>
                  <div className="text-[11px] capitalize">
                    {mediaAspect} · {mediaFilter} filter
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('media')}
                  className="ml-auto text-xs font-semibold text-blue-600 hover:text-blue-800 shrink-0 px-2 cursor-pointer"
                >
                  Edit
                </button>
              </div>
            )}

            {isMediaOnlyMode ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Caption{' '}
                    <span className="font-normal text-neutral-500">(optional)</span>
                  </label>
                  <textarea
                    rows={4}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.captionMax}
                    placeholder="Write a caption..."
                    autoFocus
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:border-blue-500 resize-none"
                  />
                  <div className="mt-1 flex items-center justify-between text-[11px] text-neutral-400">
                    <button
                      type="button"
                      onClick={() => setIncludeLessonDeck(true)}
                      className="text-blue-600 hover:text-blue-800 font-medium cursor-pointer"
                    >
                      + Add study lesson deck &amp; quiz (optional)
                    </button>
                    <span className="tabular-nums">
                      {caption.length}/{BLUEPRINT_LIMITS.captionMax}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <>
            {readyEntries.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setIncludeLessonDeck(false)}
                  className="text-xs font-medium text-neutral-500 hover:text-neutral-900 cursor-pointer"
                >
                  Hide lesson deck (post media only)
                </button>
              </div>
            )}

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Post / Lesson Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.titleMax}
                  placeholder="e.g., Why Soap Breaks Surface Tension in 30 Seconds"
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Discipline
                </label>
                <select
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value as Discipline)}
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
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
                  Subtopic
                </label>
                <input
                  type="text"
                  value={subtopic}
                  onChange={(e) => setSubtopic(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.subtopicMax}
                  placeholder="e.g., Fluid Mechanics"
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Lesson Length (minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={durationMinutes}
                  onChange={(e) =>
                    setDurationMinutes(
                      Math.max(1, Math.min(30, Number(e.target.value) || 1))
                    )
                  }
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-lg tabular-nums focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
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
                          ? 'border-blue-500 scale-110'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Feed Caption & Summary
                </label>
                <textarea
                  rows={2}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.captionMax}
                  placeholder="Write a caption explaining your photos, video, or lesson..."
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>
            </div>

            {/* Slides Section */}
            <div className="space-y-3 pt-4 border-t border-neutral-200">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-neutral-900">
                  Breakdown Slides ({slides.length} / {BLUEPRINT_LIMITS.maxSlides})
                </h3>
                {slides.length < BLUEPRINT_LIMITS.maxSlides && (
                  <button
                    type="button"
                    onClick={addSlide}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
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
                    className="p-4 bg-neutral-50 border border-neutral-200 rounded-lg space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-neutral-600">
                        Slide {idx + 1}
                      </span>
                      {slides.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSlide(idx)}
                          aria-label={`Remove slide ${idx + 1}`}
                          className="text-neutral-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={slide.heading}
                      onChange={(e) =>
                        updateSlide(idx, 'heading', e.target.value)
                      }
                      maxLength={BLUEPRINT_LIMITS.slideHeadingMax}
                      placeholder="Slide heading (e.g., 1. Hydrophilic vs. Hydrophobic Tails)"
                      className="w-full px-3 py-1.5 text-xs bg-white border border-neutral-200 rounded-md focus:outline-none focus:border-blue-500"
                    />
                    <textarea
                      rows={2}
                      value={slide.body}
                      onChange={(e) => updateSlide(idx, 'body', e.target.value)}
                      maxLength={BLUEPRINT_LIMITS.slideBodyMax}
                      placeholder="Explain the step clearly in 2-3 sentences..."
                      className="w-full px-3 py-1.5 text-xs bg-white border border-neutral-200 rounded-md focus:outline-none focus:border-blue-500 resize-none"
                    />
                    <input
                      type="text"
                      value={slide.formula}
                      onChange={(e) =>
                        updateSlide(idx, 'formula', e.target.value)
                      }
                      maxLength={BLUEPRINT_LIMITS.slideFormulaMax}
                      placeholder="Optional key formula or rule (e.g., γ = F / 2L)"
                      className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-neutral-200 rounded-md focus:outline-none focus:border-blue-500"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Check Quiz Section */}
            <div className="space-y-3 pt-4 border-t border-neutral-200">
              <h3 className="text-sm font-semibold text-neutral-900">
                Embedded Quick Check
              </h3>
              <input
                type="text"
                value={quizQuestion}
                onChange={(e) => setQuizQuestion(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.quizQuestionMax}
                placeholder="Ask 1 conceptual question to test comprehension..."
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-500"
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
                      className="accent-blue-600 cursor-pointer"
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
                      className="flex-1 px-3 py-1.5 text-xs border border-neutral-200 rounded-md focus:outline-none focus:border-blue-500"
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
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
              </>
            )}

            <div className="pt-4 border-t border-neutral-200 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep('media')}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100 rounded-lg cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Media</span>
              </button>
              <button
                type="submit"
                disabled={submitting || anyUploading}
                className="px-5 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
              >
                {submitting
                  ? 'Sharing...'
                  : isMediaOnlyMode
                  ? 'Share'
                  : 'Share Post'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
