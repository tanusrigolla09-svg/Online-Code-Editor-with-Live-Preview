/**
 * Escapes closing script tags inside user-authored JS so srcDoc stays valid.
 */
function escapeScriptContent(js) {
  return String(js ?? '').replace(/<\/script/gi, '<\\/script');
}

function escapeClosingStyle(css) {
  return String(css ?? '').replace(/<\/style/gi, '<\\/style');
}

function wrapUserScript(js) {
  const safe = escapeScriptContent(js);
  return `try {
${safe}
} catch (e) {
  console.error(e);
  document.body.insertAdjacentHTML('beforeend', '<pre style="color:#c00;font:12px monospace;padding:8px;white-space:pre-wrap;">JS error: ' + String(e) + '</pre>');
}`;
}

/** Console bridge: forwards iframe console + errors to parent via postMessage */
const CONSOLE_BRIDGE = `(function () {
  function serialize(arg) {
    if (arg === undefined) return 'undefined';
    if (arg === null) return 'null';
    if (typeof arg === 'string') return arg;
    try {
      return JSON.stringify(arg, null, 0);
    } catch (e) {
      return String(arg);
    }
  }
  function emit(level, args) {
    try {
      if (!window.parent || window.parent === window) return;
      var parts = [];
      for (var i = 0; i < args.length; i++) parts.push(serialize(args[i]));
      window.parent.postMessage({ source: 'playground-console', level: level, parts: parts }, '*');
    } catch (e) {}
  }
  ['log', 'warn', 'error', 'info', 'debug'].forEach(function (level) {
    var orig = console[level];
    if (!orig) return;
    console[level] = function () {
      emit(level, arguments);
      return orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function (ev) {
    emit('error', [ev.message || 'Error', (ev.filename || '') + ':' + (ev.lineno || 0)]);
  });
  window.addEventListener('unhandledrejection', function (ev) {
    emit('error', ['Unhandled rejection', String(ev.reason)]);
  });
})();`;

/**
 * Single-file HTML for download — no parent bridge, runs anywhere.
 */
export function buildStandaloneHtml(html, css, js) {
  const style = escapeClosingStyle(css);
  const bodyHtml = html ?? '';
  const script = wrapUserScript(js);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Playground export</title>
  <style>${style}</style>
</head>
<body>
${bodyHtml}
<script>
${script}
</script>
</body>
</html>`;
}

/**
 * Preview document: bridge + user script (errors still visible in preview).
 */
export function buildPreviewDocument(html, css, js) {
  const style = escapeClosingStyle(css);
  const bodyHtml = html ?? '';
  const script = wrapUserScript(js);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>${style}</style>
</head>
<body>
${bodyHtml}
<script>
${CONSOLE_BRIDGE.replace(/<\/script/gi, '<\\/script')}
</script>
<script>
${script}
</script>
</body>
</html>`;
}
