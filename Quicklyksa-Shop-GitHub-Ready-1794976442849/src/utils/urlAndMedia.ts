import { authService } from '../services/authService';
import { MediaAttachment, MediaKind } from '../types';

export const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml'
]);

export const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/ogg',
  'video/quicktime'
]);

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

export function sanitizePublicUrl(rawUrl?: string, allowDataImage = false): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/') ||
    lower.startsWith('data:application/')
  ) {
    return '';
  }

  if (lower.startsWith('data:image/')) {
    return allowDataImage ? trimmed : '';
  }

  if (lower.startsWith('data:')) {
    return '';
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  if (lower.startsWith('https://') || lower.startsWith('http://') || lower.startsWith('mailto:')) {
    return trimmed;
  }

  return '';
}

/**
 * Validates an outbound merchant or affiliate HTTPS URL (including official short links
 * such as amzn.to / a.co and full URLs with exact tracking parameters preserved).
 * Rejects '#', relative routes, empty values, localhost, or self-site homepages.
 */
export function validateExternalHttpsUrl(rawUrl?: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || trimmed === '#' || trimmed.startsWith('/')) {
    return '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return '';
    }
    const host = parsed.hostname.toLowerCase();
    if (!host || !host.includes('.') || host === 'localhost') {
      return '';
    }
    if (
      typeof window !== 'undefined' &&
      window.location?.hostname &&
      host === window.location.hostname.toLowerCase() &&
      (parsed.pathname === '/' || parsed.pathname === '')
    ) {
      return '';
    }
    return trimmed;
  } catch {
    return '';
  }
}

export interface OutboundMerchantResolution {
  url: string;
  isAffiliate: boolean;
}

/**
 * Resolves the active outbound merchant CTA URL with valid optional affiliate URL first,
 * falling back to the regular product URL. Returns empty url when neither is valid.
 */
export function resolveOutboundMerchantUrl(
  affiliateUrl?: string,
  productUrl?: string
): OutboundMerchantResolution {
  const validAffiliate = validateExternalHttpsUrl(affiliateUrl);
  if (validAffiliate) {
    return { url: validAffiliate, isAffiliate: true };
  }
  const validProduct = validateExternalHttpsUrl(productUrl);
  if (validProduct) {
    return { url: validProduct, isAffiliate: false };
  }
  return { url: '', isAffiliate: false };
}

export function isValidMediaUrl(rawUrl: string, kind: MediaKind): { valid: boolean; reason?: string; sanitized: string } {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, reason: 'Please enter a URL.', sanitized: '' };
  }
  const sanitized = sanitizePublicUrl(trimmed, kind === 'image');
  if (!sanitized) {
    return {
      valid: false,
      reason: 'Only https://, http://, or local /images/ or /videos/ URLs are allowed.',
      sanitized: ''
    };
  }
  if (sanitized.startsWith('mailto:')) {
    return { valid: false, reason: 'mailto: links cannot be used as media URLs.', sanitized: '' };
  }
  return { valid: true, sanitized };
}

export function resolveMediaSrc(src?: string): string {
  const cleaned = sanitizePublicUrl(src, true);
  if (!cleaned) return '';
  return cleaned.replace('/src/assets/images/', '/images/');
}

export interface VideoEmbedInfo {
  mode: 'youtube' | 'vimeo' | 'native';
  embedUrl: string;
}

export function getVideoEmbedInfo(rawUrl: string): VideoEmbedInfo | null {
  const safe = sanitizePublicUrl(rawUrl, false);
  if (!safe) return null;

  try {
    if (safe.startsWith('http://') || safe.startsWith('https://')) {
      const parsed = new URL(safe);
      const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

      if (host === 'youtube.com' || host === 'm.youtube.com') {
        if (parsed.pathname === '/watch') {
          const v = parsed.searchParams.get('v');
          if (v) {
            return { mode: 'youtube', embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(v)}?rel=0` };
          }
        }
        if (parsed.pathname.startsWith('/shorts/')) {
          const id = parsed.pathname.split('/')[2];
          if (id) {
            return { mode: 'youtube', embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(id)}?rel=0` };
          }
        }
        if (parsed.pathname.startsWith('/embed/')) {
          return { mode: 'youtube', embedUrl: safe };
        }
      }

      if (host === 'youtu.be') {
        const id = parsed.pathname.slice(1).split('/')[0];
        if (id) {
          return { mode: 'youtube', embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(id)}?rel=0` };
        }
      }

      if (host === 'vimeo.com' || host === 'player.vimeo.com') {
        const match = parsed.pathname.match(/\/(\d+)/);
        if (match?.[1]) {
          return { mode: 'vimeo', embedUrl: `https://player.vimeo.com/video/${match[1]}` };
        }
      }
    }
  } catch {
    // Fall back to native check below
  }

  return { mode: 'native', embedUrl: safe };
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function sanitizeBannerHtml(rawHtml?: string): string {
  if (!rawHtml) return '';
  return rawHtml
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/javascript:/gi, '');
}

export interface UploadedMediaResult {
  url: string;
  kind: MediaKind;
  mimeType: string;
  sizeBytes: number;
  filename: string;
}

export async function uploadMediaFileToBackend(
  file: File,
  expectedKind?: MediaKind
): Promise<UploadedMediaResult> {
  const mime = (file.type || '').toLowerCase();
  const isImage = ALLOWED_IMAGE_MIMES.has(mime);
  const isVideo = ALLOWED_VIDEO_MIMES.has(mime);

  if (expectedKind === 'image' && !isImage) {
    throw new Error('Unsupported image format. Allowed: JPG, PNG, WEBP, GIF, SVG.');
  }
  if (expectedKind === 'video' && !isVideo) {
    throw new Error('Unsupported video format. Allowed: MP4, WEBM, OGG, MOV.');
  }
  if (!isImage && !isVideo) {
    throw new Error(
      'Unsupported file type. Upload JPG/PNG/WEBP/GIF/SVG images or MP4/WEBM/OGG/MOV videos.'
    );
  }

  const kind: MediaKind = isVideo ? 'video' : 'image';
  const maxBytes = kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size > maxBytes) {
    throw new Error(
      kind === 'video'
        ? `Video exceeds ${MAX_VIDEO_BYTES / (1024 * 1024)} MB limit (file is ${formatBytes(file.size)}).`
        : `Image exceeds ${MAX_IMAGE_BYTES / (1024 * 1024)} MB limit (file is ${formatBytes(file.size)}).`
    );
  }

  try {
    const authHeaders = await authService.getAuthHeadersAsync();
    const res = await fetch('/api/upload-media', {
      method: 'POST',
      headers: {
        'Content-Type': mime,
        'X-Filename': encodeURIComponent(file.name),
        ...authHeaders
      },
      body: file
    });

    const ct = res.headers.get('content-type') || '';
    if (res.status === 401 && ct.includes('application/json')) {
      throw new Error('Admin login session required to upload media files.');
    }

    if (ct.includes('application/json')) {
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.url) {
        throw new Error(data?.error || `Media upload failed (status ${res.status}).`);
      }

      return {
        url: data.url as string,
        kind,
        mimeType: (data.mimeType as string) || mime,
        sizeBytes: Number(data.sizeBytes) || file.size,
        filename: (data.filename as string) || file.name
      };
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Media upload failed')) {
      throw err;
    }
    // Fall through to Firebase Cloud inline image fallback on static hosting (Netlify)
  }

  if (kind === 'video') {
    throw new Error(
      'Direct video file upload is unavailable on static hosting. Please paste a YouTube, Vimeo, or external HTTPS .mp4 video URL instead.'
    );
  }

  // Static / Firebase Cloud mode: encode compact image as data URL (<= 430 KB raw => <= 580,000 base64 chars)
  if (file.size > 430 * 1024) {
    throw new Error(
      `Compressed image is ${formatBytes(file.size)}, which exceeds Firebase document storage limits (430 KB max per uploaded image). Use a smaller image or an external HTTPS image URL.`
    );
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed reading image file.'));
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unexpected image read format.'));
      }
    };
    reader.readAsDataURL(file);
  });

  return {
    url: dataUrl,
    kind: 'image',
    mimeType: mime,
    sizeBytes: file.size,
    filename: file.name
  };
}

export function normalizeMediaAttachment(
  attachment?: MediaAttachment,
  fallbackImageUrl?: string
): MediaAttachment | undefined {
  if (attachment && attachment.url?.trim()) {
    const safeUrl = resolveMediaSrc(attachment.url);
    if (!safeUrl) return undefined;
    return {
      ...attachment,
      url: safeUrl,
      posterUrl: attachment.posterUrl ? resolveMediaSrc(attachment.posterUrl) : undefined
    };
  }
  const safeFallback = resolveMediaSrc(fallbackImageUrl);
  if (safeFallback) {
    return {
      url: safeFallback,
      kind: 'image'
    };
  }
  return undefined;
}
