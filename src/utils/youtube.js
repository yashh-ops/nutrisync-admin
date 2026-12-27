// Same rules as the server (backend/utils/youtube.js): a YouTube link or a bare 11-character ID becomes the ID, anything
// else is rejected. The server checks again; this only gives instant feedback and builds the preview.
const ID = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com', 'youtu.be', 'www.youtu.be']);

export function parseYoutubeId(input) {
  const value = String(input ?? '').trim();
  if (!value) return null;
  if (ID.test(value)) return value;
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (!HOSTS.has(host)) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  let candidate = null;
  if (host.endsWith('youtu.be')) candidate = parts[0];
  else if (parts[0] === 'watch') candidate = url.searchParams.get('v');
  else if (['embed', 'shorts', 'live', 'v'].includes(parts[0])) candidate = parts[1];
  return candidate && ID.test(candidate) ? candidate : null;
}

export const videoFieldRule = (value) => value === '' || parseYoutubeId(value) !== null;
