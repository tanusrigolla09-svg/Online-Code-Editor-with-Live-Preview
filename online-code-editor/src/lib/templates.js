export const TEMPLATES = {
  blank: {
    label: 'Blank',
    html: '',
    css: '',
    js: '',
  },
  hello: {
    label: 'Hello card',
    html: `<main class="card">
  <h1>Hello, Playground</h1>
  <p>Edit HTML, CSS, and JS — preview updates live.</p>
  <button type="button" id="btn">Click me</button>
</main>`,
    css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  font-family: system-ui, sans-serif;
  background: linear-gradient(145deg, #1a1a2e, #16213e);
  color: #eee;
}
.card {
  padding: 2rem;
  border-radius: 16px;
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.12);
  max-width: 22rem;
  text-align: center;
}
h1 { margin: 0 0 0.5rem; font-size: 1.5rem; }
p { margin: 0 0 1rem; opacity: 0.85; font-size: 0.95rem; }
button {
  padding: 0.5rem 1rem;
  border-radius: 8px;
  border: none;
  background: #58a6ff;
  color: #0d1117;
  font-weight: 600;
  cursor: pointer;
}
button:hover { filter: brightness(1.08); }`,
    js: `document.getElementById('btn')?.addEventListener('click', () => {
  alert('It works!');
});`,
  },
  counter: {
    label: 'Counter',
    html: `<div class="wrap">
  <h1>Counter</h1>
  <p class="count" id="count">0</p>
  <div class="row">
    <button type="button" id="dec">−</button>
    <button type="button" id="inc">+</button>
  </div>
</div>`,
    css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  font-family: 'Segoe UI', system-ui, sans-serif;
  background: #0f172a;
  color: #f8fafc;
}
.wrap { text-align: center; }
h1 { font-weight: 600; letter-spacing: -0.02em; }
.count {
  font-size: 3rem;
  font-weight: 700;
  margin: 0.5rem 0 1rem;
  font-variant-numeric: tabular-nums;
}
.row { display: flex; gap: 0.75rem; justify-content: center; }
button {
  width: 3rem;
  height: 3rem;
  border-radius: 12px;
  border: 1px solid #334155;
  background: #1e293b;
  color: #f8fafc;
  font-size: 1.25rem;
  cursor: pointer;
}
button:active { transform: scale(0.96); }`,
    js: `let n = 0;
const el = document.getElementById('count');
function render() { el.textContent = String(n); }
document.getElementById('inc').onclick = () => { n++; render(); };
document.getElementById('dec').onclick = () => { n--; render(); };
render();`,
  },
  motion: {
    label: 'Motion blob',
    html: `<div class="stage">
  <div class="blob" id="blob"></div>
  <p>CSS animation + JS hue shift</p>
</div>`,
    css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #111;
  color: #ccc;
  font-family: system-ui, sans-serif;
}
.stage { text-align: center; }
.blob {
  width: 120px;
  height: 120px;
  margin: 0 auto 1rem;
  border-radius: 40% 60% 55% 45%;
  background: conic-gradient(from 180deg, #f0f, #0ff, #ff0, #f0f);
  animation: morph 6s ease-in-out infinite;
  filter: hue-rotate(0deg);
}
@keyframes morph {
  0%, 100% { border-radius: 40% 60% 55% 45%; transform: rotate(0deg); }
  50% { border-radius: 60% 40% 45% 55%; transform: rotate(180deg); }
}
p { font-size: 0.9rem; opacity: 0.8; }`,
    js: `const blob = document.getElementById('blob');
let hue = 0;
function tick() {
  hue = (hue + 0.8) % 360;
  blob.style.filter = 'hue-rotate(' + hue + 'deg)';
  requestAnimationFrame(tick);
}
tick();`,
  },
};

export const TEMPLATE_KEYS = Object.keys(TEMPLATES);
