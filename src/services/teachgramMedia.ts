import {
  getDownloadURL,
  getStorage,
  ref,
  uploadBytesResumable,
  type UploadTask,
} from 'firebase/storage';
import { app } from '../firebase';
import {
  BLUEPRINT_LIMITS,
  type MediaAspect,
  type MediaFilter,
} from '../types/teachgram';

export type LessonMediaType = 'image' | 'video';

export const MEDIA_FILTERS: {
  id: MediaFilter;
  label: string;
  className: string;
}[] = [
  { id: 'normal', label: 'Normal', className: '' },
  {
    id: 'clarendon',
    label: 'Clarendon',
    className: 'contrast-125 saturate-125',
  },
  {
    id: 'gingham',
    label: 'Gingham',
    className: 'brightness-105 contrast-90 sepia-[0.18]',
  },
  {
    id: 'moon',
    label: 'Moon',
    className: 'grayscale contrast-115 brightness-105',
  },
  {
    id: 'lark',
    label: 'Lark',
    className: 'brightness-110 contrast-95 saturate-115',
  },
  {
    id: 'warm',
    label: 'Warm',
    className: 'sepia-[0.28] saturate-130 contrast-105',
  },
];

export const MEDIA_ASPECTS: {
  id: MediaAspect;
  label: string;
  ratioLabel: string;
  className: string;
}[] = [
  {
    id: 'square',
    label: 'Square',
    ratioLabel: '1:1',
    className: 'aspect-square',
  },
  {
    id: 'portrait',
    label: 'Portrait',
    ratioLabel: '4:5',
    className: 'aspect-[4/5]',
  },
  {
    id: 'landscape',
    label: 'Landscape',
    ratioLabel: '4:3',
    className: 'aspect-[4/3]',
  },
];

export function getFilterClassName(filter?: MediaFilter): string {
  if (!filter) return '';
  return MEDIA_FILTERS.find((f) => f.id === filter)?.className || '';
}

export function getAspectClassName(aspect?: MediaAspect): string {
  if (!aspect) return 'aspect-[4/3]';
  return (
    MEDIA_ASPECTS.find((a) => a.id === aspect)?.className || 'aspect-[4/3]'
  );
}

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const ALLOWED_VIDEO_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const;

export const MEDIA_ACCEPT_ATTR = [
  ...ALLOWED_IMAGE_TYPES,
  ...ALLOWED_VIDEO_TYPES,
].join(',');

export function getMediaTypeFromFile(file: File): LessonMediaType | null {
  if ((ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return 'image';
  }
  if ((ALLOWED_VIDEO_TYPES as readonly string[]).includes(file.type)) {
    return 'video';
  }
  return null;
}

export function validateMediaFile(file: File): {
  ok: boolean;
  mediaType?: LessonMediaType;
  error?: string;
} {
  const mediaType = getMediaTypeFromFile(file);
  if (!mediaType) {
    return {
      ok: false,
      error:
        'Unsupported file type. Upload a JPG, PNG, WebP, or GIF image, or an MP4, WebM, or MOV video.',
    };
  }
  const maxBytes =
    mediaType === 'image'
      ? BLUEPRINT_LIMITS.imageUploadMaxBytes
      : BLUEPRINT_LIMITS.videoUploadMaxBytes;
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      ok: false,
      error: `${mediaType === 'image' ? 'Image' : 'Video'} is too large (max ${maxMb} MB).`,
    };
  }
  return { ok: true, mediaType };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isValidMediaUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > BLUEPRINT_LIMITS.mediaUrlMax) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getVideoEmbedUrl(rawUrl: string): string | null {
  if (!isValidMediaUrl(rawUrl)) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const videoId = parsed.searchParams.get('v');
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
      const shortsMatch = parsed.pathname.match(/^\/(shorts|embed)\/([a-zA-Z0-9_-]{6,20})/);
      if (shortsMatch) {
        return `https://www.youtube.com/embed/${shortsMatch[2]}`;
      }
    }

    if (host === 'youtu.be') {
      const videoId = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
    }

    if (host === 'vimeo.com') {
      const vimeoMatch = parsed.pathname.match(/^\/(\d{5,15})/);
      if (vimeoMatch) {
        return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function detectMediaTypeFromUrl(
  rawUrl: string,
  hint?: LessonMediaType
): LessonMediaType {
  if (getVideoEmbedUrl(rawUrl)) return 'video';
  const clean = rawUrl.trim().toLowerCase().split('?')[0].split('#')[0];
  if (/\.(mp4|webm|mov|m4v|ogv)$/.test(clean)) return 'video';
  if (/\.(jpe?g|png|webp|gif|avif|svg)$/.test(clean)) return 'image';
  return hint || 'image';
}

export interface StorageUploadError {
  code: string;
  message: string;
  storageNotReady?: boolean;
}

export function formatStorageError(error: unknown): StorageUploadError {
  const errObj = (error || {}) as { code?: string; message?: string };
  const code = typeof errObj.code === 'string' ? errObj.code : '';
  const msg =
    error instanceof Error ? error.message : String(error || 'Upload failed.');

  if (
    code === 'storage/bucket-not-found' ||
    code === 'storage/project-not-found' ||
    msg.includes('404') ||
    msg.toLowerCase().includes('not found')
  ) {
    return {
      code: code || 'storage/bucket-not-found',
      storageNotReady: true,
      message:
        'Firebase Storage is not enabled yet for this project. Enable Storage in Firebase Console (Get started) or switch to "Paste Link" to attach an image or video right now.',
    };
  }

  if (code === 'storage/unauthorized' || code === 'storage/unauthenticated') {
    return {
      code,
      storageNotReady: true,
      message:
        'Storage permissions blocked this upload. Verify your email/phone, publish storage.rules in Firebase Console, or switch to "Paste Link".',
    };
  }

  if (code === 'storage/canceled') {
    return { code, message: 'Upload canceled.' };
  }

  if (code === 'storage/quota-exceeded') {
    return {
      code,
      message:
        'Firebase Storage quota reached. Try pasting an image or video link instead.',
    };
  }

  if (code === 'storage/retry-limit-exceeded') {
    return {
      code,
      message:
        'Network interrupted while uploading. Check your connection and try again.',
    };
  }

  return {
    code: code || 'storage/unknown',
    storageNotReady: msg.toLowerCase().includes('cors') || code === 'storage/unknown',
    message:
      'Unable to upload directly to Firebase Storage right now. Make sure Storage is enabled in Firebase Console, or switch to "Paste Link" to add your image or video.',
  };
}

function sanitizeFileName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]/g, '_')
    .replace(/_+/g, '_')
    .slice(-64);
  return cleaned || 'lesson_media';
}

export interface UploadLessonMediaResult {
  url: string;
  mediaType: LessonMediaType;
}

export function uploadMediaFile(
  folder: 'lessons' | 'stories',
  userId: string,
  file: File,
  onProgress?: (percent: number) => void,
  onTaskCreated?: (task: UploadTask) => void
): Promise<UploadLessonMediaResult> {
  const validation = validateMediaFile(file);
  if (!validation.ok || !validation.mediaType) {
    return Promise.reject(new Error(validation.error || 'Invalid media file.'));
  }

  const mediaType = validation.mediaType;
  const storage = getStorage(app);
  const safeName = sanitizeFileName(file.name);
  const storagePath = `${folder}/${userId}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });
    onTaskCreated?.(task);

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const pct = Math.round(
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          );
          onProgress?.(pct);
        }
      },
      (err) => reject(err),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({ url, mediaType });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export function uploadLessonMedia(
  userId: string,
  file: File,
  onProgress?: (percent: number) => void,
  onTaskCreated?: (task: UploadTask) => void
): Promise<UploadLessonMediaResult> {
  return uploadMediaFile('lessons', userId, file, onProgress, onTaskCreated);
}
