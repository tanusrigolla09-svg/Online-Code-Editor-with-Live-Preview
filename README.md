# Playground — Online Code Editor

Browser-based **HTML / CSS / JavaScript** editor with **Monaco**, **live iframe preview**, **Prettier**, and **shareable links**. Built for the internship “Online Code Editor with Live Preview” scope (React + Monaco + iframe).

## Requirements

- **Node.js** 18+ (includes `npm`)
- **Internet** on first load (Monaco editor assets load from jsDelivr)

## Setup

```bash
cd online-code-editor
npm install
```

## Run (development)

```bash
npm run dev
```

Open the URL Vite prints (e.g. `http://localhost:5173`). If the port is busy, Vite picks another (e.g. `5174`).

From the monorepo root (`project1`):

```bash
npm run dev:playground
```

## Build (production)

```bash
npm run build
```

Output is in `dist/`. Preview locally:

```bash
npm run preview
```

## Features

| Feature | Description |
|--------|-------------|
| **Editor** | Monaco — tabs for HTML, CSS, JS |
| **Preview** | Sandboxed `iframe` (`srcDoc`), optional Live on/off |
| **Format** | Prettier (per file) — **Shift+Alt+F** |
| **Share** | **Copy link** — LZ-compressed state in `?s=` |
| **Export** | **Download .html** — standalone file |
| **Snippets** | Local library + auto-save draft (`localStorage`) |
| **Console** | Iframe `console.*` forwarded via `postMessage` |
| **UI** | Device width presets, fullscreen preview, editor light/dark |

## Environment

No API keys required. Optional: none.

## Tech stack

- **React** + **Vite**
- **@monaco-editor/react** + **monaco-editor** (CDN loader in `src/main.jsx`)
- **Prettier** (dynamic import for formatting)
- **lz-string** (share URLs)

## Project structure (high level)

- `src/App.jsx` — main UI, preview, library, console
- `src/lib/buildDoc.js` — build preview / export HTML
- `src/lib/shareCodec.js` — share link encode/decode
- `src/lib/formatCode.js` — Prettier wrappers
- `src/lib/templates.js` — starter templates
- `src/lib/storage.js` — draft persistence

