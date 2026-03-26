import LZString from 'lz-string';

export function encodeShare({ html, css, js }) {
  return LZString.compressToEncodedURIComponent(
    JSON.stringify({ html, css, js })
  );
}

export function decodeShare(encoded) {
  if (!encoded) return null;
  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const data = JSON.parse(json);
    if (typeof data.html !== 'string' || typeof data.css !== 'string' || typeof data.js !== 'string') {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}
