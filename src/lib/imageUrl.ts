/**
 * Smaller, modern-format images from Cloudinary: f_auto serves WebP/AVIF when the browser supports it,
 * q_auto compresses, w_ limits the width (never upscales). Other URLs are returned unchanged.
 */
export function optimizedImage(url: string | undefined | null, width: number): string | undefined {
  if (!url) return undefined;
  const marker = '/image/upload/';
  const at = url.indexOf(marker);
  if (at === -1 || !url.includes('res.cloudinary.com')) return url;
  const rest = url.slice(at + marker.length);
  const firstSegment = rest.split('/')[0] || '';
  // Already has a transformation (e.g. "w_400,c_fill"): leave it as it is.
  if (/^[a-z]{1,3}_[^/]*$/.test(firstSegment) && !/^v\d+$/.test(firstSegment)) return url;
  const w = Math.max(40, Math.min(2000, Math.round(width)));
  return `${url.slice(0, at + marker.length)}f_auto,q_auto,c_limit,w_${w}/${rest}`;
}
