import { type UploadTask } from 'firebase/storage';
import { ImagePlus, Link2, Upload, Video, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  MEDIA_ACCEPT_ATTR,
  detectMediaTypeFromUrl,
  formatFileSize,
  formatStorageError,
  getVideoEmbedUrl,
  isValidMediaUrl,
  uploadMediaFile,
  validateMediaFile,
  type LessonMediaType,
} from '../services/teachgramMedia';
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
  currentUserId: string | null;
  defaultDiscipline?: Discipline;
  onClose: () => void;
  onRequestSignIn: () => void;
  onPublishStory: (draft: ConceptStoryDraft) => Promise<void>;
}

export function CreateStoryModal({
  isOpen,
  isSignedIn,
  currentUserId,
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
  const [mediaMode, setMediaMode] = useState<'upload' | 'url'>('upload');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [mediaType, setMediaType] = useState<LessonMediaType | undefined>(
    undefined
  );
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [selectedFileMeta, setSelectedFileMeta] = useState<{
    name: string;
    size: number;
    type: LessonMediaType;
  } | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [storageNeedsSetup, setStorageNeedsSetup] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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
    setSelectedFileMeta(null);
    setUploadProgress(null);
    setUploading(false);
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
      setMediaError('Please sign in first to upload story photos or videos.');
      return;
    }

    uploadTaskRef.current?.cancel();
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    const preview = URL.createObjectURL(file);
    setLocalPreviewUrl(preview);
    setSelectedFileMeta({
      name: file.name,
      size: file.size,
      type: validation.mediaType,
    });
    setMediaType(validation.mediaType);
    setMediaUrl('');
    setUploading(true);
    setUploadProgress(0);

    try {
      const result = await uploadMediaFile(
        'stories',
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
      setUploading(false);
      uploadTaskRef.current = null;
    }
  };

  const handleUrlChange = (raw: string) => {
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
    setMediaUrl(trimmed);
    setMediaType(detectMediaTypeFromUrl(trimmed));
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
      setLocalPreviewUrl(null);
    }
    setSelectedFileMeta(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (uploading) {
      setErrorMsg('Please wait for your story photo or video to finish uploading.');
      return;
    }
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
        mediaUrl: mediaUrl || undefined,
        mediaType: mediaUrl ? mediaType : undefined,
        mediaAlt: mediaUrl ? headline.trim() : undefined,
      });
      setHeadline('');
      setDetail('');
      setFormula('');
      clearMedia();
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not publish story.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create story"
      className="fixed inset-0 z-50 bg-neutral-950/65 flex items-center justify-center p-4"
    >
      <div className="bg-white w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-neutral-200 overflow-hidden shadow-xl">
        <div className="px-5 py-3.5 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-neutral-900">
            Add to Your Story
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
              Sign in with your verified account to share a photo, video, or
              Concept Drop story with friends and followers.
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
          <form
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto p-5 space-y-4"
          >
            {errorMsg && (
              <div className="px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {errorMsg}
              </div>
            )}

            {/* Story Photo or Video Upload */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-neutral-800">
                  Photo or Video{' '}
                  <span className="font-normal text-neutral-500">(Optional)</span>
                </label>
                <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-neutral-100">
                  <button
                    type="button"
                    onClick={() => {
                      setMediaMode('upload');
                      setMediaError(null);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                      mediaMode === 'upload'
                        ? 'bg-white text-neutral-900 shadow-xs'
                        : 'text-neutral-600'
                    }`}
                  >
                    <Upload className="w-3 h-3" />
                    <span>Upload</span>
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
                        ? 'bg-white text-neutral-900 shadow-xs'
                        : 'text-neutral-600'
                    }`}
                  >
                    <Link2 className="w-3 h-3" />
                    <span>Link</span>
                  </button>
                </div>
              </div>

              {mediaMode === 'upload' ? (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={MEDIA_ACCEPT_ATTR}
                    onChange={(e) => handleFileSelected(e.target.files?.[0])}
                    className="hidden"
                    id="story-media-input"
                  />
                  <label
                    htmlFor="story-media-input"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleFileSelected(e.dataTransfer.files?.[0]);
                    }}
                    className="flex items-center justify-center gap-2 px-4 py-4 border border-dashed border-neutral-300 rounded-xl bg-neutral-50 hover:bg-neutral-100 text-xs font-medium text-neutral-700 cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <Video className="w-4 h-4" />
                    <span>
                      {selectedFileMeta
                        ? 'Replace story photo or video'
                        : 'Upload story photo or video (9:16 looks best)'}
                    </span>
                  </label>
                  <p className="text-[11px] text-neutral-500">
                    JPG/PNG/WebP/GIF ≤25 MB · MP4/WebM/MOV ≤200 MB
                  </p>
                  {uploading && uploadProgress !== null && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-neutral-600 tabular-nums">
                        <span>Uploading {selectedFileMeta?.name || 'story'}...</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-neutral-200 overflow-hidden">
                        <div
                          className="h-full bg-blue-500 transition-all duration-150"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <input
                  type="url"
                  value={mediaUrlInput}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.mediaUrlMax}
                  placeholder="https://... (image, .mp4/.webm video, YouTube, or Vimeo)"
                  className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              )}

              {mediaError && (
                <div className="px-3 py-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg space-y-1.5">
                  <p>{mediaError}</p>
                  {storageNeedsSetup && (
                    <button
                      type="button"
                      onClick={() => {
                        setMediaMode('url');
                        setMediaError(null);
                        setStorageNeedsSetup(false);
                      }}
                      className="text-[11px] font-semibold text-amber-900 underline cursor-pointer"
                    >
                      Switch to Paste Link
                    </button>
                  )}
                </div>
              )}

              {(localPreviewUrl || mediaUrl) && (
                <div className="space-y-1">
                  <div className="relative rounded-xl overflow-hidden bg-black aspect-[16/9] border border-neutral-200">
                    {mediaType === 'video' ? (
                      getVideoEmbedUrl(mediaUrl) ? (
                        <iframe
                          src={getVideoEmbedUrl(mediaUrl) || undefined}
                          title="Story video preview"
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
                          className="w-full h-full object-contain"
                        />
                      )
                    ) : (
                      <img
                        src={mediaUrl || localPreviewUrl || undefined}
                        alt="Story preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={clearMedia}
                      aria-label="Remove story media"
                      className="absolute top-2 right-2 p-1 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {selectedFileMeta && (
                    <p className="text-[10px] text-neutral-500">
                      {selectedFileMeta.name} ({formatFileSize(selectedFileMeta.size)})
                      {mediaUrl && !uploading ? ' · Uploaded' : ''}
                    </p>
                  )}
                </div>
              )}
            </div>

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
                  Background Theme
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
                rows={2}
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
                disabled={saving || uploading}
                className="px-4 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
              >
                {uploading
                  ? 'Uploading...'
                  : saving
                  ? 'Publishing...'
                  : 'Share to Stories'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
