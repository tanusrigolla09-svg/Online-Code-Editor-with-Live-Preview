import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import { buildPreviewDocument, buildStandaloneHtml } from './lib/buildDoc';
import { decodeShare, encodeShare } from './lib/shareCodec';
import { loadLocal, saveLocal } from './lib/storage';
import { formatActiveFile } from './lib/formatCode';
import { addSnippet, loadLibrary, removeSnippet } from './lib/snippetLibrary';
import { TEMPLATES, TEMPLATE_KEYS } from './lib/templates';
import './App.css';

const DEFAULT_TEMPLATE = 'hello';

function readShareFromLocation() {
  const url = new URL(window.location.href);
  const q = url.searchParams.get('s');
  if (q) return decodeShare(q);
  const hash = url.hash;
  if (hash.startsWith('#s=')) return decodeShare(hash.slice(3));
  return null;
}

function showToast(setToast, msg, isError) {
  setToast({ msg, isError: Boolean(isError) });
  setTimeout(() => setToast(null), 2200);
}

export default function App() {
  const [html, setHtml] = useState('');
  const [css, setCss] = useState('');
  const [js, setJs] = useState('');
  const [activeFile, setActiveFile] = useState('html');
  const [layout, setLayout] = useState('split');
  const [livePreview, setLivePreview] = useState(true);
  const [debounced, setDebounced] = useState({ html: '', css: '', js: '' });
  const [toast, setToast] = useState(null);
  const [iframeKey, setIframeKey] = useState(0);
  const [templateSelectKey, setTemplateSelectKey] = useState(0);
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [consoleLines, setConsoleLines] = useState([]);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryItems, setLibraryItems] = useState([]);
  const [editorTheme, setEditorTheme] = useState('vs-dark');
  const [device, setDevice] = useState('full');
  const [consoleFilter, setConsoleFilter] = useState('all');
  const [consoleH, setConsoleH] = useState(176);
  const [previewFullscreen, setPreviewFullscreen] = useState(false);
  const [formatting, setFormatting] = useState(false);
  const [resizingConsole, setResizingConsole] = useState(false);
  const hydrated = useRef(false);
  const libraryRef = useRef(null);
  const codeRef = useRef({ html: '', css: '', js: '' });
  const resizeStart = useRef({ y: 0, h: 176 });
  const formatBusyRef = useRef(false);

  useEffect(() => {
    codeRef.current = { html, css, js };
  }, [html, css, js]);

  useEffect(() => {
    setLibraryItems(loadLibrary());
  }, []);

  useEffect(() => {
    const shared = readShareFromLocation();
    if (shared) {
      setHtml(shared.html);
      setCss(shared.css);
      setJs(shared.js);
      setDebounced(shared);
      setIframeKey((k) => k + 1);
    } else {
      const local = loadLocal();
      if (local) {
        setHtml(local.html);
        setCss(local.css);
        setJs(local.js);
        setDebounced(local);
        setIframeKey((k) => k + 1);
      } else {
        const t = TEMPLATES[DEFAULT_TEMPLATE];
        const initial = { html: t.html, css: t.css, js: t.js };
        setHtml(t.html);
        setCss(t.css);
        setJs(t.js);
        setDebounced(initial);
        setIframeKey((k) => k + 1);
      }
    }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!livePreview) return;
    const t = setTimeout(() => {
      setDebounced({ html, css, js });
      setIframeKey((k) => k + 1);
    }, 320);
    return () => clearTimeout(t);
  }, [html, css, js, livePreview]);

  useEffect(() => {
    if (!hydrated.current) return;
    saveLocal({ html, css, js });
  }, [html, css, js]);

  useEffect(() => {
    function onMessage(e) {
      if (e.data?.source !== 'playground-console') return;
      const level = e.data.level || 'log';
      const parts = Array.isArray(e.data.parts) ? e.data.parts : [];
      const text = parts.join(' ');
      setConsoleLines((prev) => {
        const row = {
          id: crypto.randomUUID(),
          level,
          text,
          at: Date.now(),
        };
        return [...prev.slice(-250), row];
      });
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (!libraryOpen) return;
    function onDocDown(ev) {
      if (libraryRef.current && !libraryRef.current.contains(ev.target)) {
        setLibraryOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [libraryOpen]);

  useEffect(() => {
    function onKey(ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 's') {
        ev.preventDefault();
        showToast(setToast, 'Draft saved in this browser (localStorage)');
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    function onKey(ev) {
      if (ev.key === 'Escape' && previewFullscreen) {
        ev.preventDefault();
        setPreviewFullscreen(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewFullscreen]);

  useEffect(() => {
    if (!resizingConsole) return;
    function onMove(e) {
      const dy = resizeStart.current.y - e.clientY;
      const next = Math.min(480, Math.max(96, resizeStart.current.h + dy));
      setConsoleH(next);
    }
    function onUp() {
      setResizingConsole(false);
    }
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [resizingConsole]);

  useEffect(() => {
    if (!previewFullscreen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [previewFullscreen]);

  const previewSrcDoc = useMemo(
    () => buildPreviewDocument(debounced.html, debounced.css, debounced.js),
    [debounced]
  );

  const editorValue =
    activeFile === 'html' ? html : activeFile === 'css' ? css : js;
  const editorLanguage =
    activeFile === 'html' ? 'html' : activeFile === 'css' ? 'css' : 'javascript';

  const onEditorChange = useCallback(
    (value) => {
      const v = value ?? '';
      if (activeFile === 'html') setHtml(v);
      else if (activeFile === 'css') setCss(v);
      else setJs(v);
    },
    [activeFile]
  );

  const applyTemplate = useCallback((key) => {
    const t = TEMPLATES[key];
    if (!t) return;
    setHtml(t.html);
    setCss(t.css);
    setJs(t.js);
    setTemplateSelectKey((k) => k + 1);
    setConsoleLines([]);
  }, []);

  const copyShareLink = useCallback(() => {
    const encoded = encodeShare({ html, css, js });
    const url = new URL(window.location.href);
    url.searchParams.set('s', encoded);
    url.hash = '';
    const link = url.toString();
    navigator.clipboard.writeText(link).then(
      () => showToast(setToast, 'Share link copied'),
      () => showToast(setToast, 'Could not copy', true)
    );
  }, [html, css, js]);

  const refreshPreview = useCallback(() => {
    setDebounced({ html, css, js });
    setIframeKey((k) => k + 1);
    setConsoleLines([]);
    showToast(setToast, 'Preview refreshed');
  }, [html, css, js]);

  const downloadHtml = useCallback(() => {
    const doc = buildStandaloneHtml(html, css, js);
    const blob = new Blob([doc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `playground-${new Date().toISOString().slice(0, 10)}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(setToast, 'HTML file downloaded');
  }, [html, css, js]);

  const saveToLibrary = useCallback(() => {
    const name = window.prompt('Snippet name', 'My snippet');
    if (name === null) return;
    const next = addSnippet(libraryItems, { name, html, css, js });
    setLibraryItems(next);
    showToast(setToast, 'Saved to library');
    setLibraryOpen(true);
  }, [libraryItems, html, css, js]);

  const loadFromLibrary = useCallback(
    (entry) => {
      setHtml(entry.html);
      setCss(entry.css);
      setJs(entry.js);
      setLibraryOpen(false);
      setConsoleLines([]);
      if (livePreview) {
        setDebounced({ html: entry.html, css: entry.css, js: entry.js });
        setIframeKey((k) => k + 1);
      } else {
        showToast(setToast, 'Loaded — turn Live on or Refresh preview');
      }
    },
    [livePreview]
  );

  const deleteFromLibrary = useCallback((id, ev) => {
    ev.stopPropagation();
    const next = removeSnippet(libraryItems, id);
    setLibraryItems(next);
    showToast(setToast, 'Snippet removed');
  }, [libraryItems]);

  const toggleLive = useCallback(() => {
    setLivePreview((prev) => {
      const next = !prev;
      if (next) {
        queueMicrotask(() => {
          const c = codeRef.current;
          setDebounced({ ...c });
          setIframeKey((k) => k + 1);
        });
      }
      return next;
    });
  }, []);

  const clearConsole = useCallback(() => setConsoleLines([]), []);

  const runFormat = useCallback(async () => {
    if (formatBusyRef.current) return;
    const kind =
      activeFile === 'html' ? 'html' : activeFile === 'css' ? 'css' : 'js';
    const src = kind === 'html' ? html : kind === 'css' ? css : js;
    formatBusyRef.current = true;
    setFormatting(true);
    try {
      const out = await formatActiveFile(kind, src);
      if (kind === 'html') setHtml(out);
      else if (kind === 'css') setCss(out);
      else setJs(out);
      showToast(setToast, 'Formatted with Prettier');
    } catch (e) {
      showToast(setToast, e?.message || 'Format failed', true);
    } finally {
      formatBusyRef.current = false;
      setFormatting(false);
    }
  }, [activeFile, css, html, js]);

  useEffect(() => {
    function onKey(ev) {
      if (ev.shiftKey && ev.altKey && ev.key.toLowerCase() === 'f') {
        ev.preventDefault();
        void runFormat();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [runFormat]);

  const visibleConsoleLines = useMemo(() => {
    if (consoleFilter === 'all') return consoleLines;
    return consoleLines.filter((l) => l.level === consoleFilter);
  }, [consoleLines, consoleFilter]);

  const onConsoleResizeDown = useCallback((e) => {
    e.preventDefault();
    resizeStart.current = { y: e.clientY, h: consoleH };
    setResizingConsole(true);
  }, [consoleH]);

  return (
    <div className={`shell layout-${layout}`}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark mono" aria-hidden>
            {'</>'}
          </span>
          <div>
            <h1 className="brand-title">Playground</h1>
            <p className="brand-sub">
              Monaco · Prettier · Devices · Console filters · Fullscreen
            </p>
          </div>
        </div>

        <div className="topbar-actions">
          <label className="field-inline">
            <span className="sr-only">Template</span>
            <span className="field-label">Template</span>
            <select
              key={templateSelectKey}
              className="select"
              onChange={(e) => applyTemplate(e.target.value)}
              defaultValue=""
              aria-label="Load template"
            >
              <option value="" disabled>
                Load template…
              </option>
              {TEMPLATE_KEYS.map((k) => (
                <option key={k} value={k}>
                  {TEMPLATES[k].label}
                </option>
              ))}
            </select>
          </label>

          <div className="dropdown-wrap" ref={libraryRef}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setLibraryOpen((o) => !o)}
              aria-expanded={libraryOpen}
            >
              Library ({libraryItems.length})
            </button>
            {libraryOpen && (
              <div className="dropdown-panel" role="menu">
                <button type="button" className="dropdown-item primary" onClick={saveToLibrary}>
                  Save current as snippet…
                </button>
                <div className="dropdown-divider" />
                {libraryItems.length === 0 && (
                  <p className="dropdown-empty">No saved snippets yet.</p>
                )}
                <ul className="library-list">
                  {libraryItems.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className="library-row"
                        onClick={() => loadFromLibrary(item)}
                      >
                        <span className="library-name">{item.name}</span>
                        <span className="library-date mono">
                          {new Date(item.updatedAt).toLocaleDateString()}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="library-delete"
                        title="Delete"
                        aria-label={`Delete ${item.name}`}
                        onClick={(e) => deleteFromLibrary(item.id, e)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <button type="button" className="btn btn-ghost" onClick={downloadHtml}>
            Download .html
          </button>
          <button type="button" className="btn btn-ghost" onClick={refreshPreview}>
            Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={copyShareLink}>
            Copy link
          </button>

          <label className="field-inline">
            <span className="field-label">Theme</span>
            <select
              className="select select-compact"
              value={editorTheme}
              onChange={(e) => setEditorTheme(e.target.value)}
              aria-label="Editor theme"
            >
              <option value="vs-dark">Dark</option>
              <option value="vs">Light</option>
            </select>
          </label>
        </div>

        <div className="layout-toggle" role="group" aria-label="Layout">
          <button
            type="button"
            className={layout === 'split' ? 'seg active' : 'seg'}
            onClick={() => setLayout('split')}
          >
            Split
          </button>
          <button
            type="button"
            className={layout === 'editor' ? 'seg active' : 'seg'}
            onClick={() => setLayout('editor')}
          >
            Editor
          </button>
          <button
            type="button"
            className={layout === 'preview' ? 'seg active' : 'seg'}
            onClick={() => setLayout('preview')}
          >
            Preview
          </button>
        </div>
      </header>

      {toast && (
        <div className={`toast mono ${toast.isError ? 'toast-error' : ''}`}>{toast.msg}</div>
      )}

      <div className="workspace">
        <section className="pane editor-pane" aria-label="Code editor">
          <div className="tabs-row">
            <div className="tabs mono" role="tablist">
              {[
                { id: 'html', label: 'index.html' },
                { id: 'css', label: 'styles.css' },
                { id: 'js', label: 'script.js' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeFile === tab.id}
                  className={activeFile === tab.id ? 'tab active' : 'tab'}
                  onClick={() => setActiveFile(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="tab-action mono"
              onClick={() => void runFormat()}
              disabled={formatting}
              title="Format current file (Shift+Alt+F)"
            >
              {formatting ? 'Formatting…' : 'Format'}
            </button>
          </div>
          <div className="monaco-wrap">
            <Editor
              height="100%"
              theme={editorTheme}
              path={activeFile}
              language={editorLanguage}
              value={editorValue}
              onChange={onEditorChange}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                fontFamily: "'JetBrains Mono', monospace",
                wordWrap: 'on',
                tabSize: 2,
                scrollBeyondLastLine: false,
                automaticLayout: true,
              }}
            />
          </div>
        </section>

        <section className="pane preview-pane" aria-label="Live preview">
          <div className="preview-chrome">
            <span className="preview-label mono">preview</span>
            <div className="preview-chrome-actions">
              <label className="chrome-field">
                <span className="chrome-field-label">Device</span>
                <select
                  className="chrome-select"
                  value={device}
                  onChange={(e) => setDevice(e.target.value)}
                  aria-label="Preview device width"
                >
                  <option value="full">Full width</option>
                  <option value="mobile">Mobile (390px)</option>
                  <option value="tablet">Tablet (834px)</option>
                </select>
              </label>
              <button
                type="button"
                className="chrome-btn primary"
                onClick={() => setPreviewFullscreen(true)}
              >
                Fullscreen
              </button>
              <button
                type="button"
                className={`chrome-btn ${livePreview ? 'on' : ''}`}
                onClick={toggleLive}
                title="Auto-update preview while typing"
              >
                Live
              </button>
              <button
                type="button"
                className={`chrome-btn ${consoleOpen ? 'on' : ''}`}
                onClick={() => setConsoleOpen((o) => !o)}
              >
                Console
              </button>
              <button type="button" className="chrome-btn" onClick={clearConsole}>
                Clear log
              </button>
              <span className="preview-hint">sandbox · postMessage</span>
            </div>
          </div>
          <div className="preview-stack">
            {!previewFullscreen && (
              <>
                <div className={`preview-viewport device-${device}`}>
                  <iframe
                    key={iframeKey}
                    title="Live preview"
                    className="preview-frame"
                    sandbox="allow-scripts allow-modals"
                    srcDoc={previewSrcDoc}
                  />
                </div>
                {consoleOpen && (
                  <div
                    className="console-resize-handle"
                    onMouseDown={onConsoleResizeDown}
                    role="separator"
                    aria-orientation="horizontal"
                    aria-label="Resize console"
                  />
                )}
                {consoleOpen && (
                  <div
                    className="console-panel mono"
                    style={{ height: consoleH, flex: 'none' }}
                    aria-label="Preview console"
                  >
                    <div className="console-header">
                      <div className="console-header-left">
                        <span>Console</span>
                        <div className="console-filters" role="group" aria-label="Filter by level">
                          {[
                            { id: 'all', label: 'All' },
                            { id: 'log', label: 'Log' },
                            { id: 'warn', label: 'Warn' },
                            { id: 'error', label: 'Error' },
                          ].map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              className={
                                consoleFilter === f.id ? 'cfilt active' : 'cfilt'
                              }
                              onClick={() => setConsoleFilter(f.id)}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <span className="console-count">
                        {visibleConsoleLines.length}
                        {consoleFilter !== 'all' ? ` / ${consoleLines.length}` : ''} lines
                      </span>
                    </div>
                    <div className="console-body">
                      {visibleConsoleLines.length === 0 && (
                        <span className="console-placeholder">
                          {consoleLines.length === 0
                            ? 'console.log / warn / error appear here'
                            : 'Nothing for this filter'}
                        </span>
                      )}
                      {visibleConsoleLines.map((line) => (
                        <div key={line.id} className={`console-line level-${line.level}`}>
                          <span className="console-time">
                            {new Date(line.at).toLocaleTimeString(undefined, {
                              hour12: false,
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </span>
                          <span className="console-text">{line.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
            {previewFullscreen && (
              <div className="preview-fs-hint mono">
                Preview is fullscreen — press Esc or Close
              </div>
            )}
          </div>
        </section>
      </div>

      {previewFullscreen && (
        <div className="fs-overlay" role="dialog" aria-modal="true" aria-label="Fullscreen preview">
          <div className="fs-bar">
            <span className="mono fs-title">Fullscreen preview</span>
            <div className="fs-bar-actions">
              <label className="chrome-field">
                <span className="chrome-field-label">Device</span>
                <select
                  className="chrome-select"
                  value={device}
                  onChange={(e) => setDevice(e.target.value)}
                  aria-label="Fullscreen device width"
                >
                  <option value="full">Full width</option>
                  <option value="mobile">Mobile (390px)</option>
                  <option value="tablet">Tablet (834px)</option>
                </select>
              </label>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setPreviewFullscreen(false)}
              >
                Close · Esc
              </button>
            </div>
          </div>
          <div className={`fs-body device-${device}`}>
            <iframe
              key={iframeKey}
              title="Fullscreen preview"
              className="fs-iframe"
              sandbox="allow-scripts allow-modals"
              srcDoc={previewSrcDoc}
            />
          </div>
        </div>
      )}
    </div>
  );
}
