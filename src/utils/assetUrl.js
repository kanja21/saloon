const BASE_URL = import.meta.env.BASE_URL || '/';

/**
 * Resolves a public asset path (e.g. '/images/foo.jpg' or 'images/foo.jpg')
 * so it works both at root ('/') and under a GitHub Pages subpath ('/saloon/').
 */
export function resolveAssetUrl(url) {
  if (!url || typeof url !== 'string') return url;
  if (
    url.startsWith('data:') ||
    url.startsWith('blob:') ||
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('//')
  ) {
    return url;
  }
  if (url.startsWith('/storage/')) {
    return url;
  }
  const normalizedBase = BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`;
  const cleanPath = url.replace(/^\/+/, '');
  const basePrefix = normalizedBase.replace(/^\/+/, '');
  if (basePrefix && cleanPath.startsWith(basePrefix)) {
    return `${normalizedBase.startsWith('/') ? '/' : ''}${cleanPath}`;
  }
  return `${normalizedBase}${cleanPath}`;
}
