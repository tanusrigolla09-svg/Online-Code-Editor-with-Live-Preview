const KEY = 'playground-snippets-v1';

export function loadLocal() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (
      typeof data.html === 'string' &&
      typeof data.css === 'string' &&
      typeof data.js === 'string'
    ) {
      return data;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function saveLocal({ html, css, js }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ html, css, js }));
  } catch {
    /* quota or private mode */
  }
}
