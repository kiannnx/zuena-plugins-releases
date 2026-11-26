// ZUENA Plugins · página de descarga. Lee launcher.json y catalog.json del mismo repositorio
// (GitHub Pages los sirve junto a esta página), así siempre apunta a la última versión publicada.
// Todo texto del catálogo se inserta con textContent: son datos, nunca HTML.

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const isHttps = (u) => typeof u === 'string' && /^https:\/\//.test(u);
const fmtSize = (b) => (b >= 1e6 ? `${(b / 1048576).toFixed(0)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const fmtDate = (d) => {
  const t = Date.parse(`${d}T12:00:00`);
  return Number.isNaN(t) ? '—' : new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }).format(t);
};
const newer = (a, b) => {
  const x = String(a).split('.').map(Number); const y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i += 1) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
  return false;
};
// El * del catálogo marca la palabra en serif («La luz tiene *memoria*.»): se arma con nodos, sin HTML.
function withEmphasis(text) {
  const f = document.createDocumentFragment();
  String(text).split(/\*([^*]+)\*/).forEach((part, i) => f.append(i % 2 ? el('em', null, part) : document.createTextNode(part)));
  return f;
}

async function getJson(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

function renderLauncher(m) {
  const win = m?.downloads?.win32;
  if (!win || !isHttps(win.url)) throw new Error('launcher.json sin descarga para Windows');
  const a = $('#download');
  a.href = win.url;
  a.dataset.state = 'ready';
  $('#download-label').textContent = `Descargar ZUENA Plugins ${m.version}`;
  $('#download-meta').textContent = `Windows 10 y 11 · 64 bits · ${fmtSize(win.size)} · .zip`;
  $('#v-version').textContent = m.version;
  $('#v-date').textContent = fmtDate(m.published);
  $('#v-size').textContent = fmtSize(win.size);
  $('#v-sha').textContent = win.sha256;
  $('#v-sha').title = win.sha256;
  const copy = $('#copy-sha');
  copy.hidden = !navigator.clipboard;
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(win.sha256); copy.textContent = 'Copiado'; } catch { copy.textContent = 'No se pudo copiar'; }
    setTimeout(() => { copy.textContent = 'Copiar'; }, 1800);
  });
  $('#news-version').textContent = m.version;
  const list = $('#news-list');
  list.replaceChildren(...(m.notes ?? []).map((n) => el('li', null, n)));
  // Solo se menciona lo que existe en la versión publicada.
  if (newer(m.version, '0.2.2')) {
    $('#faq-data p').textContent = 'Nada tuyo. Lee el catálogo público en GitHub para saber si hay novedades. Desde la versión 0.2.3 podés activar estadísticas anónimas: un número al azar por instalación, la versión del launcher y de Windows y qué plugins tenés. Vienen apagadas y, si las apagás, se borra lo enviado.';
  }
}

function renderCatalog(c) {
  const list = $('#plugin-list');
  const plugins = (c?.plugins ?? []).filter((p) => p && typeof p.name === 'string');
  if (!plugins.length) { list.replaceChildren(el('p', 'empty', 'El catálogo no está disponible ahora. Lo vas a ver completo dentro del launcher.')); return; }
  list.replaceChildren(...plugins.map((p, i) => {
    const card = el('article', 'plugin reveal');
    card.style.setProperty('--i', i);
    const art = el('div', 'plugin__art');
    const [a1 = '#b9a8ff', a2 = '#5ff0ff'] = Array.isArray(p.accent) ? p.accent : [];
    const safe = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : '#b9a8ff');
    art.style.setProperty('--a1', safe(a1));
    art.style.setProperty('--a2', safe(a2));
    const poster = p.media?.posterDark || p.media?.poster;
    if (isHttps(poster)) {
      const img = el('img');
      img.src = poster; img.alt = `Presentación de ${p.name}`; img.loading = 'lazy'; img.decoding = 'async';
      img.addEventListener('error', () => { img.remove(); art.append(el('span', 'plugin__glow'), el('span', 'plugin__name-art', p.name)); });
      art.append(img);
    } else {
      art.append(el('span', 'plugin__glow'), el('span', 'plugin__name-art', p.name));
    }
    const body = el('div', 'plugin__body');
    const top = el('div', 'plugin__top');
    top.append(el('span', 'plugin__cat', p.category ?? 'Plugin'),
      p.status === 'available' ? el('span', 'chip chip--ok', 'Disponible') : el('span', 'chip chip--soon', 'Próximamente'));
    const h = el('h3');
    h.append(p.headline ? withEmphasis(p.headline) : document.createTextNode(p.name));
    const name = p.headline ? el('p', null, `${p.name} · ${p.tagline ?? ''}`) : el('p', null, p.tagline ?? '');
    body.append(top, h, name);
    if (p.status === 'available' && p.version) body.append(el('span', 'plugin__ver', `v${p.version} · VST3 · Windows`));
    card.append(art, body);
    return card;
  }));
  observe(list.querySelectorAll('.reveal'));
  if (c.updated) $('#foot-updated').textContent = `Catálogo actualizado el ${fmtDate(c.updated)}`;
}

// Entrada escalonada al entrar en pantalla.
const io = 'IntersectionObserver' in window
  ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' })
  : null;
function observe(nodes) { nodes.forEach((n) => (io ? io.observe(n) : n.classList.add('is-in'))); }

function detectOs() {
  const p = navigator.userAgentData?.platform || navigator.platform || navigator.userAgent;
  if (!/win/i.test(p)) $('#os-note').hidden = false;
}

document.documentElement.classList.add('js');
document.querySelectorAll('section > .reveal, .hero .reveal, .steps .reveal, .faq .reveal, .verify.reveal').forEach((n, i) => n.style.setProperty('--i', i % 4));
observe(document.querySelectorAll('.reveal'));
detectOs();

getJson('launcher.json').then(renderLauncher).catch(() => {
  // Sin manifiesto: el botón queda apuntando a la lista de releases (siempre válida).
  $('#download').dataset.state = 'ready';
  $('#download-label').textContent = 'Ver descargas en GitHub';
  $('#news-list').replaceChildren(el('li', null, 'Las notas de cada versión están en las releases de GitHub.'));
});
getJson('catalog.json').then(renderCatalog).catch(() => renderCatalog(null));
