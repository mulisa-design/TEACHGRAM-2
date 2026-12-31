import {
  getDownloadURL,
  getStorage,
  ref,
  uploadBytesResumable,
  type UploadTask,
} from 'firebase/storage';
import { app, auth } from '../firebase';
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

const EXT_TO_NORMALIZED_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
};

export function resolveNormalizedMime(file: File): string | null {
  const raw = (file.type || '').toLowerCase().trim();
  if (raw === 'image/jpg' || raw === 'image/pjpeg') return 'image/jpeg';
  if ((ALLOWED_IMAGE_TYPES as readonly string[]).includes(raw)) return raw;
  if ((ALLOWED_VIDEO_TYPES as readonly string[]).includes(raw)) return raw;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return EXT_TO_NORMALIZED_MIME[ext] || null;
}

export function getMediaTypeFromFile(file: File): LessonMediaType | null {
  const mime = resolveNormalizedMime(file);
  if (!mime) return null;
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  return null;
}

export function validateMediaFile(file: File): {
  ok: boolean;
  mediaType?: LessonMediaType;
  mimeType?: string;
  error?: string;
} {
  const mimeType = resolveNormalizedMime(file);
  const mediaType = mimeType
    ? mimeType.startsWith('image/')
      ? 'image'
      : 'video'
    : null;
  if (!mediaType || !mimeType) {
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
  return { ok: true, mediaType, mimeType };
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
  const errObj = (error || {}) as {
    code?: string;
    message?: string;
    fromServer?: boolean;
  };
  const code = typeof errObj.code === 'string' ? errObj.code : '';
  const msg =
    error instanceof Error ? error.message : String(error || 'Upload failed.');

  if (code === 'storage/canceled') {
    return { code, message: 'Upload canceled.' };
  }

  if (errObj.fromServer && msg) {
    return {
      code: code || 'storage/unknown',
      storageNotReady: code === 'storage/bucket-not-found',
      message: msg,
    };
  }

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
      'Unable to upload directly right now. Make sure you are signed in with a verified account, or switch to "Paste Link".',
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

let storageAvailabilityPromise: Promise<boolean> | null = null;

async function isFirebaseStorageReady(): Promise<boolean> {
  if (!app.options.storageBucket) return false;
  if (!storageAvailabilityPromise) {
    storageAvailabilityPromise = fetch('/api/storage-status', { method: 'GET' })
      .then(async (resp) => {
        if (!resp.ok) return false;
        const data = (await resp.json()) as { ready?: boolean };
        return Boolean(data.ready);
      })
      .catch(() => false);
  }
  return storageAvailabilityPromise;
}

async function uploadViaServer(
  folder: 'lessons' | 'stories',
  file: File,
  mediaType: LessonMediaType,
  mimeType: string,
  onProgress?: (percent: number) => void,
  onTaskCreated?: (task: UploadTask) => void
): Promise<UploadLessonMediaResult> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    const err = new Error('Please sign in first to upload photos or videos.') as Error & {
      code?: string;
      fromServer?: boolean;
    };
    err.code = 'storage/unauthenticated';
    err.fromServer = true;
    throw err;
  }

  const idToken = await currentUser.getIdToken();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload-media', true);
    xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);
    xhr.setRequestHeader('Content-Type', mimeType);
    xhr.setRequestHeader('X-Upload-Folder', folder);

    const cancelHandle = {
      cancel: () => {
        xhr.abort();
        return true;
      },
    } as unknown as UploadTask;
    onTaskCreated?.(cancelHandle);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        onProgress?.(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
      }
    };

    xhr.onabort = () => {
      const err = new Error('Upload canceled.') as Error & { code?: string };
      err.code = 'storage/canceled';
      reject(err);
    };

    xhr.onerror = () => {
      const err = new Error(
        'Upload server could not be reached. Please enable Firebase Storage in Firebase Console or paste a media link.'
      ) as Error & { code?: string; fromServer?: boolean };
      err.code = 'storage/bucket-not-found';
      err.fromServer = true;
      reject(err);
    };

    xhr.onload = () => {
      let payload: { url?: string; mediaType?: LessonMediaType; error?: string } =
        {};
      try {
        payload = JSON.parse(xhr.responseText || '{}') as typeof payload;
      } catch {
        // Non-JSON response (e.g. static host returning HTML 404/405)
      }

      if (xhr.status >= 200 && xhr.status < 300 && payload.url) {
        onProgress?.(100);
        const absoluteUrl = new URL(
          payload.url,
          window.location.origin
        ).toString();
        resolve({
          url: absoluteUrl,
          mediaType: payload.mediaType || mediaType,
        });
        return;
      }

      const err = new Error(
        payload.error ||
          'Direct file upload failed on this host. Enable Firebase Storage in Firebase Console or switch to "Paste Link".'
      ) as Error & { code?: string; fromServer?: boolean };
      err.fromServer = true;
      if (xhr.status === 401 || xhr.status === 403) {
        err.code = 'storage/unauthorized';
      } else if (xhr.status === 404 || xhr.status === 405) {
        err.code = 'storage/bucket-not-found';
      } else {
        err.code = 'storage/unknown';
      }
      reject(err);
    };

    xhr.send(file);
  });
}

function uploadToFirebaseStorage(
  folder: 'lessons' | 'stories',
  userId: string,
  file: File,
  mediaType: LessonMediaType,
  mimeType: string,
  onProgress?: (percent: number) => void,
  onTaskCreated?: (task: UploadTask) => void
): Promise<UploadLessonMediaResult> {
  const storage = getStorage(app);
  storage.maxUploadRetryTime = 12000;
  storage.maxOperationRetryTime = 12000;
  const safeName = sanitizeFileName(file.name);
  const storagePath = `${folder}/${userId}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: mimeType,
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

export async function uploadMediaFile(
  folder: 'lessons' | 'stories',
  userId: string,
  file: File,
  onProgress?: (percent: number) => void,
  onTaskCreated?: (task: UploadTask) => void
): Promise<UploadLessonMediaResult> {
  const validation = validateMediaFile(file);
  if (!validation.ok || !validation.mediaType || !validation.mimeType) {
    throw new Error(validation.error || 'Invalid media file.');
  }

  const { mediaType, mimeType } = validation;
  const storageReady = await isFirebaseStorageReady();

  if (storageReady) {
    try {
      return await uploadToFirebaseStorage(
        folder,
        userId,
        file,
        mediaType,
        mimeType,
        onProgress,
        onTaskCreated
      );
    } catch (err) {
      const errCode = ((err || {}) as { code?: string }).code || '';
      if (errCode === 'storage/canceled') {
        throw err;
      }
      // Fall back to server upload when Storage bucket is unavailable or blocks CORS/rules
      storageAvailabilityPromise = Promise.resolve(false);
    }
  }

  return uploadViaServer(
    folder,
    file,
    mediaType,
    mimeType,
    onProgress,
    onTaskCreated
  );
}

export function uploadLessonMedia(
  userId: string,
  file: File,
  onProgress?: (percent: number) => void,
  onTaskCreated?: (task: UploadTask) => void
): Promise<UploadLessonMediaResult> {
  return uploadMediaFile('lessons', userId, file, onProgress, onTaskCreated);
}
