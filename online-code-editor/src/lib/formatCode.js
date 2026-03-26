const base = { printWidth: 90, tabWidth: 2 };

/**
 * @param {'html' | 'css' | 'js'} kind
 * @param {string} source
 * @returns {Promise<string>}
 */
export async function formatActiveFile(kind, source) {
  const prettier = await import('prettier/standalone');

  if (kind === 'html') {
    const html = await import('prettier/plugins/html');
    return prettier.format(source, {
      ...base,
      parser: 'html',
      plugins: [html],
    });
  }

  if (kind === 'css') {
    const postcss = await import('prettier/plugins/postcss');
    return prettier.format(source, {
      ...base,
      parser: 'css',
      plugins: [postcss],
    });
  }

  const babel = await import('prettier/plugins/babel');
  const estree = await import('prettier/plugins/estree');
  return prettier.format(source, {
    ...base,
    parser: 'babel',
    plugins: [babel, estree],
  });
}
