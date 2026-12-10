// Utilitários de imagem compartilhados entre o proxy (/api/image) e a interface.
const ALLOWED_HOST_SUFFIXES = ['.cdninstagram.com', '.fbcdn.net'];

export const isAllowedImageUrl = (value: unknown): value is string => {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return false;
    const host = url.hostname.toLowerCase();
    return ALLOWED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
  } catch {
    return false;
  }
};

/** Devolve a URL pelo proxy quando é do CDN do Instagram; caso contrário, undefined. */
export const proxiedImage = (url?: string): string | undefined =>
  isAllowedImageUrl(url) ? `/api/image?url=${encodeURIComponent(url)}` : undefined;
