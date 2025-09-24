export const API_BASE = (typeof window !== 'undefined' && window.__API_BASE__) ? window.__API_BASE__ : 'http://localhost:8000';
export const PUBLIC_BASE = (typeof window !== 'undefined' && window.__PUBLIC_BASE__) ? window.__PUBLIC_BASE__ : API_BASE;

export function buildApiUrl(path) {
  if (!path) return API_BASE;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function buildPublicUrl(path) {
  if (!path) return PUBLIC_BASE;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${PUBLIC_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
}


