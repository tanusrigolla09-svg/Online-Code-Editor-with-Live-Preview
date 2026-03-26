const KEY = 'playground-library-v1';

function isValidEntry(x) {
  return (
    x &&
    typeof x.id === 'string' &&
    typeof x.name === 'string' &&
    typeof x.html === 'string' &&
    typeof x.css === 'string' &&
    typeof x.js === 'string'
  );
}

export function loadLibrary() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter(isValidEntry).sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveLibrary(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* quota */
  }
}

export function addSnippet(items, { name, html, css, js }) {
  const entry = {
    id: crypto.randomUUID(),
    name: (name || '').trim() || 'Untitled',
    html,
    css,
    js,
    updatedAt: Date.now(),
  };
  const next = [entry, ...items];
  saveLibrary(next);
  return next;
}

export function removeSnippet(items, id) {
  const next = items.filter((x) => x.id !== id);
  saveLibrary(next);
  return next;
}
