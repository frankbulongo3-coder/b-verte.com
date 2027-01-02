export const MAX_VIDEO_MB = 100;
export const MAX_IMAGE_MB = 20;

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  heic: 'image/heic',
  heif: 'image/heif',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  '3gp': 'video/3gpp',
  m4v: 'video/x-m4v',
  ogv: 'video/ogg',
  mpeg: 'video/mpeg',
  mpg: 'video/mpeg',
};

export function mediaMime(file: File): string {
  if (file.type && file.type !== 'application/octet-stream') return file.type;
  const extension = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() || '' : '';
  return MIME_BY_EXTENSION[extension] || '';
}

export function normalizedMediaFile(file: File): File {
  const mime = mediaMime(file);
  if (!mime || mime === file.type) return file;
  return new File([file], file.name, { type: mime, lastModified: file.lastModified });
}

export function mediaKind(file: File): 'video' | 'image' | 'unknown' {
  if (file.type.startsWith('video/') || /\.(mp4|mov|webm|3gp|m4v|ogv|avi)$/i.test(file.name)) return 'video';
  if (file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|avif|heic|heif)$/i.test(file.name)) return 'image';
  return 'unknown';
}

export function mediaTooLarge(file: File): 'video' | 'image' | null {
  const kind = mediaKind(file);
  if (kind === 'video' && file.size > MAX_VIDEO_MB * 1024 * 1024) return 'video';
  if (kind === 'image' && file.size > MAX_IMAGE_MB * 1024 * 1024) return 'image';
  return null;
}
