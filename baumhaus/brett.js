/* Das Baumhaus: das Schaltbrett in 2D (Konzept 6.4).
   Zwei Ansichten (Bauteile, Schaltplan), Kabel mit zwei Tipps oder Ziehen, Bauteile aus der Kiste, Kreislauf zeigen, Rundgang, Pläne merken.
   Zeichenregeln (Konzept 0.3): Kabel neutral in Tinte mit Kupferenden, nur die Pole farbig. Modellgrößen (Punkte, Rundgang) flach ohne Kontur.
   Schrift unter 10 px am Bildschirm wird ausgeblendet (Klassen t12 … t22 nach Zoomstufe). */
import * as M from './modell.js';

const NS = 'http://www.w3.org/2000/svg';
const K = { ink: '#3f3c38', mech: '#5a5650', front: '#fbf6ef', kupfer: '#c98a4b', metall: '#b8bcc4', gelb: '#f6bd3b', rot: '#de5a3c', blau: '#4a97f2',
  orange: '#e9602b', licht: '#ffd457', glas: '#d8e6f0', sand: '#f1ebe3', holz: '#b89a74', holzD: '#8a6a4a', gruen: '#46a35f', braun: '#a8763e', weiss: '#ffffff' };
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); t = cl(t, 0, 1); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const T = (x, y, s, cls, o = '') => '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" class="' + cls + '" ' + o + '>' + esc(s) + '</text>';
const PY = f => M.REIHE[f.r];

/* Mini-Bilder für die Kiste (Zeichnungen der Bauteile, keine Symbole) */
const MINI = {
  schalter: '<rect x="6" y="28" width="36" height="9" rx="3" fill="#5a5650"/><path d="M12 28 L34 12" stroke="#c98a4b" stroke-width="4" stroke-linecap="round"/><circle cx="34" cy="12" r="4.5" fill="#3f3c38"/>',
  taster: '<rect x="8" y="27" width="32" height="10" rx="3" fill="#5a5650"/><circle cx="24" cy="21" r="9" fill="#fbf6ef" stroke="#3f3c38" stroke-width="2.4"/><circle cx="24" cy="21" r="4" fill="#4a97f2"/>',
  sicherung: '<rect x="8" y="18" width="32" height="12" rx="5" fill="#d8e6f0" stroke="#3f3c38" stroke-width="2"/><rect x="4" y="17" width="8" height="14" rx="2" fill="#b8bcc4" stroke="#3f3c38" stroke-width="1.6"/><rect x="36" y="17" width="8" height="14" rx="2" fill="#b8bcc4" stroke="#3f3c38" stroke-width="1.6"/><path d="M12 24 H36" stroke="#5a5650" stroke-width="1.4"/>',
  lampe: '<circle cx="24" cy="18" r="11" fill="#d8e6f0" stroke="#3f3c38" stroke-width="2.2"/><rect x="18" y="28" width="12" height="10" rx="2" fill="#b8bcc4" stroke="#3f3c38" stroke-width="1.8"/>',
  zelle: '<rect x="8" y="17" width="30" height="14" rx="4" fill="#f6bd3b" stroke="#3f3c38" stroke-width="2"/><rect x="38" y="20" width="4" height="8" rx="1" fill="#b8bcc4" stroke="#3f3c38" stroke-width="1.4"/>',
  block: '<rect x="12" y="12" width="24" height="28" rx="4" fill="#f6bd3b" stroke="#3f3c38" stroke-width="2"/><rect x="15" y="6" width="6" height="6" rx="1" fill="#b8bcc4" stroke="#3f3c38" stroke-width="1.4"/><rect x="27" y="6" width="6" height="6" rx="3" fill="#b8bcc4" stroke="#3f3c38" stroke-width="1.4"/>',
  spule: '<rect x="10" y="14" width="28" height="20" rx="4" fill="#c98a4b" stroke="#3f3c38" stroke-width="2"/><path d="M16 14 V34 M22 14 V34 M28 14 V34 M34 14 V34" stroke="#8a6a4a" stroke-width="1.6"/>',
  eisen: '<rect x="6" y="20" width="36" height="9" rx="3" fill="#b8bcc4" stroke="#3f3c38" stroke-width="2"/>',
  holz: '<rect x="6" y="20" width="36" height="9" rx="3" fill="#b89a74" stroke="#3f3c38" stroke-width="2"/>',
  pruefkabel: '<rect x="14" y="10" width="20" height="22" rx="5" fill="#7558cc" stroke="#3f3c38" stroke-width="2"/><path d="M20 32 Q14 42 6 40 M28 32 Q34 42 42 40" fill="none" stroke="#5a5650" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="18" r="4" fill="#ffd457"/>',
  fund: '<circle cx="24" cy="24" r="10" fill="#b8bcc4" stroke="#3f3c38" stroke-width="2"/>' };
/* Farbe und Form der Fundstücke (Zeichnung) */
export const FUNDBILD = { schluessel: [K.metall, 'schl'], muenze: [K.kupfer, 'rund'], nagel: [K.metall, 'stab'], alu: [K.metall, 'knaeuel'], bleistift: [K.holz, 'stift'],
  stiefel: [K.mech, 'stiefel'], murmel: [K.glas, 'rund'], loeffel: [K.weiss, 'loeffel'], stock: [K.holz, 'stab'], kastanie: [K.braun, 'rund'] };
function fundSvg(id, cx, cy, s = 1) { const [f, form] = FUNDBILD[id] || [K.metall, 'rund']; const st = 'stroke="' + K.ink + '" stroke-width="2"';
  const g = c => '<g transform="translate(' + cx + ' ' + cy + ') scale(' + s + ')">' + c + '</g>';
  if (form === 'rund') return g('<circle r="9" fill="' + f + '" ' + st + '/>' + (id === 'kastanie' ? '<path d="M-6 -4 Q0 -9 6 -4" fill="none" stroke="#f1ebe3" stroke-width="2"/>' : ''));
  if (form === 'stab') return g('<rect x="-4" y="-14" width="8" height="28" rx="3" fill="' + f + '" ' + st + '/>' + (id === 'nagel' ? '<rect x="-7" y="-16" width="14" height="5" rx="2" fill="' + f + '" ' + st + '/>' : ''));
  if (form === 'stift') return g('<rect x="-4" y="-12" width="8" height="24" fill="' + f + '" ' + st + '/><path d="M-4 -12 L0 -19 L4 -12 Z M-4 12 L0 19 L4 12 Z" fill="' + K.sand + '" ' + st + '/><path d="M0 -19 V-16 M0 19 V16" stroke="' + K.ink + '" stroke-width="3"/>');
  if (form === 'schl') return g('<circle cy="-8" r="7" fill="' + f + '" ' + st + '/><rect x="-2.5" y="-2" width="5" height="16" fill="' + f + '" ' + st + '/><rect x="2" y="8" width="5" height="4" fill="' + f + '"/>');
  if (form === 'knaeuel') return g('<path d="M-10 -6 L-2 -11 L9 -7 L11 4 L3 11 L-9 8 Z" fill="' + f + '" ' + st + '/><path d="M-5 -2 L4 1 M-2 5 L6 -4" stroke="' + K.weiss + '" stroke-width="1.4"/>');
  if (form === 'stiefel') return g('<path d="M-7 -14 H5 V4 H11 Q13 10 9 12 H-7 Z" fill="' + f + '" ' + st + '/>');
  if (form === 'loeffel') return g('<ellipse cy="-8" rx="6" ry="8" fill="' + f + '" ' + st + '/><rect x="-2" y="0" width="4" height="14" rx="2" fill="' + f + '" ' + st + '/>');
  return g('<circle r="8" fill="' + f + '" ' + st + '/>'); }

export function brett(app, root) {
  root.innerHTML = '<div class="b-reihe" id="b-ber" role="group" aria-label="Bereiche des Schaltbretts"></div>'
    + '<div class="b-reihe" id="b-werk" role="group" aria-label="Werkzeuge"><div class="toggle b-ans" role="group" aria-label="Ansicht"><button type="button" data-v="bau" class="on">Bauteile</button><button type="button" data-v="plan">Schaltplan</button></div>'
    + '<button type="button" class="pill" id="b-kreis" aria-pressed="false">Kreislauf zeigen</button><button type="button" class="pill" id="b-rund" aria-pressed="false">Rundgang</button>'
    + '<button type="button" class="pill" id="b-undo">Rückgängig</button><button type="button" class="pill" id="b-leer">Bereich leeren</button><button type="button" class="pill" id="b-plaene">Pläne merken</button></div>'
    + '<div id="b-fl"><svg id="brett" role="application" aria-label="Schaltbrett. Klemmen mit Tab wählen, Eingabe legt ein Kabel, Entfernen löst es." xmlns="' + NS + '"></svg><div id="b-pop" class="b-pop" hidden></div><p id="b-status" aria-live="polite"></p><button type="button" class="btn" id="b-auf" hidden>Aufräumen und Zellen einsetzen</button></div>'
    + '<div id="kiste" role="group" aria-label="Kiste mit Bauteilen"></div>';
  const svg = root.querySelector('#brett'), fl = root.querySelector('#b-fl'), pop = root.querySelector('#b-pop'), status = root.querySelector('#b-status'), kiste = root.querySelector('#kiste');
  const st = { plan: false, kreis: false, rund: false, wahl: null, arm: null, bereich: 'alle', drag: null, rg: null, flash: 0, sel: null };
  const phase = new Map(); let t = 0;
  const say = s => { status.textContent = s || ''; };

  /* ---------- Ansicht: viewBox, Zoomen, Verschieben */
  const vb = { x: -10, y: -6, w: M.BW + 20, h: M.BH + 12 }; let pxw = 1, pxh = 1, sk = 1;
  function passe() { const r = svg.getBoundingClientRect(); pxw = Math.max(1, r.width); pxh = Math.max(1, r.height); vb.h = vb.w * pxh / pxw; sk = pxw / vb.w; grenze();
    svg.setAttribute('viewBox', vb.x.toFixed(1) + ' ' + vb.y.toFixed(1) + ' ' + vb.w.toFixed(1) + ' ' + vb.h.toFixed(1));
    ['12', '14', '15', '17', '22'].forEach(f => svg.classList.toggle('lod' + f, sk * +f < 10));
    const hr = Math.max(16, 22 / sk); svg.querySelectorAll('.kl-hit').forEach(c => c.setAttribute('r', hr.toFixed(1))); }
  function grenze() { const maxW = Math.max(M.BW + 40, (M.BH + 20) * pxw / pxh); vb.w = cl(vb.w, 200, maxW); vb.h = vb.w * pxh / pxw;
    const mx = Math.max(0, vb.w - M.BW) / 2 + 40, my = Math.max(0, vb.h - M.BH) / 2 + 40;
    vb.x = cl(vb.x, -mx, M.BW + mx - vb.w); vb.y = cl(vb.y, -my, M.BH + my - vb.h); }
  let flug = null;
  function zeigeBereich(id, sofort) { st.bereich = id; const b = M.BEREICHE.find(x => x.id === id);
    const r = svg.getBoundingClientRect(); pxw = Math.max(1, r.width); pxh = Math.max(1, r.height);
    let x0, x1; if (!b) { x0 = -10; x1 = M.BW + 10; } else { x0 = b.x0 - 16; x1 = b.x1 + 16; const minW = 300; if (x1 - x0 < minW) { const c = (x0 + x1) / 2; x0 = c - minW / 2; x1 = c + minW / 2; } }
    let w = x1 - x0, h = w * pxh / pxw; if (h < M.BH + 12) { w = (M.BH + 12) * pxw / pxh; if (b) w = Math.min(w, Math.max(x1 - x0, 380)); }
    const ziel = { x: (x0 + x1) / 2 - w / 2, y: 0, w }; ziel.y = M.BH / 2 - (w * pxh / pxw) / 2;
    if (sofort || RM) { Object.assign(vb, ziel); passe(); } else flug = { von: { x: vb.x, y: vb.y, w: vb.w }, ziel, t: 0 };
    root.querySelectorAll('#b-ber button').forEach(x => x.classList.toggle('on', x.dataset.b === id)); }
  const pt = e => { const r = svg.getBoundingClientRect(); return { x: vb.x + (e.clientX - r.left) / r.width * vb.w, y: vb.y + (e.clientY - r.top) / r.height * vb.h }; };
  new ResizeObserver(() => { const w0 = pxw; passe(); if (Math.abs(w0 - pxw) > 40) zeigeBereich(st.bereich, true); }).observe(svg);
  root.querySelector('#b-ber').innerHTML = M.BEREICHE.map(b => '<button type="button" class="pill" data-b="' + b.id + '">' + b.name + '</button>').join('') + '<button type="button" class="pill on" data-b="alle">Ganzes Brett</button>';
  root.querySelector('#b-ber').onclick = e => { const b = e.target.closest('button'); if (b) { zeigeBereich(b.dataset.b); app.emit('bereich', b.dataset.b); } };

  /* ---------- Geometrie */
  const KL = M.KLEMMEN;
  function kabelGeo(k) { const a = KL[k.a], b = KL[k.b]; let pts = [];
    if (st.plan) { const x1 = a.x, y1 = a.y, x2 = b.x, y2 = b.y;
      if (Math.abs(x1 - x2) < 1) pts = [[x1, y1], [x2, y2]];
      else { let ym = (y1 + y2) / 2; if (Math.abs(y1 - y2) < 12) { const dir = a.seite === 'a' || a.seite === 'u' ? -1 : 1; ym = y1 + 26 * dir; } pts = [[x1, y1], [x1, ym], [x2, ym], [x2, y2]]; } }
    else { const d = Math.hypot(b.x - a.x, b.y - a.y), h = (parseInt(String(k.id).replace(/\D/g, ''), 10) || 0) % 4;
      const sag = Math.min(70, 14 + d * 0.16) + h * 6, dx = b.x - a.x;
      const c1 = [a.x + dx * 0.22, a.y + sag], c2 = [b.x - dx * 0.22, b.y + sag];
      for (let i = 0; i <= 24; i++) { const u = i / 24, v = 1 - u; pts.push([v * v * v * a.x + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * b.x, v * v * v * a.y + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * b.y]); } }
    return linie(pts); }
  function linie(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, L: cum[cum.length - 1] || 1 }; }
  function bei(g, s) { s = cl(s, 0, g.L); let i = 1; while (i < g.cum.length - 1 && g.cum[i] < s) i++; const a = g.pts[i - 1], b = g.pts[i], d = (g.cum[i] - g.cum[i - 1]) || 1, u = (s - g.cum[i - 1]) / d; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }
  const pfadD = g => g.pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const feldGeo = id => { const a = KL[id + '.a'], b = KL[id + '.b']; return linie([[a.x, a.y], [b.x, b.y]]); };
  let GEO = {};

  /* ---------- Zeichnen */
  const platte = (f, extra = '') => { const y = PY(f); return '<rect x="' + (f.x - 35) + '" y="' + (y - 49) + '" width="70" height="98" rx="14" fill="' + K.front + '" stroke="' + K.ink + '" stroke-width="2.2" ' + extra + '/>'; };
  const leitung = f => { const y = PY(f); return '<path d="M' + f.x + ' ' + (y - 49) + ' V' + (y - M.KL_DY + 8) + ' M' + f.x + ' ' + (y + 49) + ' V' + (y + M.KL_DY - 8) + '" stroke="' + K.kupfer + '" stroke-width="4"/>'; };
  const name = (f, s) => { const n = s || f.kurz || f.name; return T(f.x, PY(f) + 41, n, 't15 nm', 'text-anchor="middle"' + (n.length > 7 ? ' textLength="58" lengthAdjust="spacingAndGlyphs"' : '')); };
  /* Typenschild „6 V“ rechts oben im Feld (wie auf einer echten Lampe), nicht mehr auf dem Sockel */
  const typ6 = (x, y) => '<g class="t12"><rect x="' + (x + 8) + '" y="' + (y - 47) + '" width="26" height="15" rx="7.5" fill="#fff" stroke="' + K.ink + '" stroke-width="1.4"/>' + T(x + 21, y - 35.5, '6 V', 'wert', 'text-anchor="middle"') + '</g>';
  function zeichneFeld(f) { const S = app.S, y = PY(f), x = f.x; let o = '';
    if (st.plan) return zeichnePlan(f);
    const tt = '<title>' + esc(f.name) + '</title>';
    if (f.typ === 'quelle') { o += leitung(f);
      if (S.block) { o += '<rect x="' + (x - 27) + '" y="' + (y - 40) + '" width="54" height="80" rx="8" fill="' + K.gelb + '" stroke="' + K.ink + '" stroke-width="2.2"/>' + T(x, y + 6, '9 V', 't22 wert', 'text-anchor="middle"') + T(x, y + 28, 'Block', 't14', 'text-anchor="middle"'); }
      else { o += '<rect id="bat-box" x="' + (x - 36) + '" y="' + (y - 49) + '" width="72" height="98" rx="10" fill="' + K.gelb + '" stroke="' + K.ink + '" stroke-width="2.2"/><rect x="' + (x - 27) + '" y="' + (y - 40) + '" width="54" height="50" rx="6" fill="' + K.front + '" stroke="' + K.ink + '" stroke-width="1.8"/>';
        for (let i = 0; i < 4; i++) { const cy = y - 33 + i * 11.5, da = i < S.zellen && !S.notaus;
          o += da ? '<rect x="' + (x - 20) + '" y="' + cy + '" width="36" height="8.5" rx="3" fill="' + K.gelb + '" stroke="' + K.ink + '" stroke-width="1.4"/><rect x="' + (x + 16) + '" y="' + (cy + 2) + '" width="4" height="4.5" fill="' + K.metall + '"/>'
            : '<rect x="' + (x - 20) + '" y="' + cy + '" width="40" height="8.5" rx="3" fill="none" stroke="' + K.mech + '" stroke-width="1.2" stroke-dasharray="3 3" opacity=".6"/>'; }
        o += T(x, y + 27, (S.notaus ? 0 : S.zellen) + ' × 1,5 V', 't14', 'text-anchor="middle"') + T(x, y + 44, '= ' + M.fmtV((S.notaus ? 0 : S.zellen) * 1.5), 't17 wert', 'text-anchor="middle"'); }
      o += T(x - 26, y - M.KL_DY + 6, '+', 't22 pol', 'text-anchor="middle" fill="' + K.rot + '"') + T(x - 26, y + M.KL_DY + 7, '−', 't22 pol', 'text-anchor="middle" fill="' + K.blau + '"');
      o += '<rect id="bat-heiss" x="' + (x - 39) + '" y="' + (y - 52) + '" width="78" height="104" rx="12" fill="none" stroke="' + K.rot + '" stroke-width="5" opacity="0"/>';
      return '<g class="feld" data-feld="bat" tabindex="0" role="button" aria-label="Batteriekasten">' + tt + o + '</g>'; }
    if (f.typ === 'anzeige') { const of = app.anz.riegel || 0;
      o += platte(f) + '<rect x="' + (x - 18) + '" y="' + (y - 38) + '" width="30" height="56" rx="3" fill="' + K.holz + '" stroke="' + K.ink + '" stroke-width="2"/><circle cx="' + (x + 6) + '" cy="' + (y - 8) + '" r="2.6" fill="' + K.ink + '"/>'
        + '<g id="riegel-b" transform="translate(' + (-of * 14).toFixed(1) + ' 0)"><rect x="' + (x + 10) + '" y="' + (y - 12) + '" width="22" height="8" rx="2" fill="' + K.metall + '" stroke="' + K.ink + '" stroke-width="1.6"/></g>'
        + T(x, y + 41, app.R.riegel.offen ? 'Tür offen' : 'Tür zu', 't15 nm', 'text-anchor="middle" id="tuer-t"');
      return '<g class="feld" data-feld="tuer">' + tt + o + '</g>'; }
    o += leitung(f) + platte(f);
    if (f.typ === 'lampe' || f.typ === 'kette') { const L = S.lampe[f.id], r = f.typ === 'lampe' ? 17 : 13, by = y - 14 - (L.locker ? 7 : 0), rot = L.locker ? ' rotate(14 ' + x + ' ' + (y + 4) + ')' : '';
      o += '<circle id="gl-' + f.id + '" cx="' + x + '" cy="' + by + '" r="' + (r + 26) + '" fill="url(#schein)" opacity="0"/>';
      o += '<rect x="' + (x - 10) + '" y="' + (y + 3) + '" width="20" height="17" rx="3" fill="' + K.metall + '" stroke="' + K.ink + '" stroke-width="1.8"/><path d="M' + (x - 10) + ' ' + (y + 9) + ' h20 M' + (x - 10) + ' ' + (y + 14) + ' h20" stroke="' + K.ink + '" stroke-width="1"/>' + typ6(x, y);
      o += '<g transform="' + rot + '"><circle id="bl-' + f.id + '" cx="' + x + '" cy="' + by + '" r="' + r + '" fill="' + (L.kaputt ? K.metall : K.glas) + '" stroke="' + K.ink + '" stroke-width="2.2"/>'
        + (L.kaputt ? '<path d="M' + (x - 7) + ' ' + (by + 6) + ' l4 -8 M' + (x + 7) + ' ' + (by + 6) + ' l-3 -6" stroke="' + K.mech + '" stroke-width="2" fill="none"/>'
          : '<path id="fa-' + f.id + '" d="M' + (x - 6) + ' ' + (by + r - 4) + ' L' + (x - 6) + ' ' + by + ' l3 -4 l3 4 l3 -4 l3 4 L' + (x + 6) + ' ' + (by + r - 4) + '" stroke="' + K.mech + '" stroke-width="2" fill="none" stroke-linejoin="round"/>') + '</g>';
      o += name(f, f.typ === 'kette' ? f.name : f.name);
      if (L.locker) o += T(x, y - 38, 'locker', 't12 hint', 'text-anchor="middle"'); }
    else if (f.typ === 'sich') { const ok = S.sich === 'ok';
      o += '<rect x="' + (x - 12) + '" y="' + (y - 34) + '" width="24" height="10" rx="2" fill="' + K.metall + '" stroke="' + K.ink + '" stroke-width="1.6"/><rect x="' + (x - 12) + '" y="' + (y + 14) + '" width="24" height="10" rx="2" fill="' + K.metall + '" stroke="' + K.ink + '" stroke-width="1.6"/>';
      if (ok) o += '<g id="sich-r"><rect x="' + (x - 8) + '" y="' + (y - 30) + '" width="16" height="50" rx="6" fill="' + K.glas + '" stroke="' + K.ink + '" stroke-width="2"/><path d="M' + x + ' ' + (y - 26) + ' V' + (y + 16) + '" stroke="' + K.mech + '" stroke-width="1.4"/></g>' + T(x + 22, y - 2, '2 A', 't12 wert', 'text-anchor="middle"');
      else o += T(x, y, 'leer', 't14 hint', 'text-anchor="middle"');
      o += name(f, 'Sicherung'); }
    else if (f.typ === 'pruef') { o += '<path d="M' + (x - 8) + ' ' + (y - 34) + ' h16 l-4 14 h-8 Z M' + (x - 8) + ' ' + (y + 22) + ' h16 l-4 -14 h-8 Z" fill="' + K.kupfer + '" stroke="' + K.ink + '" stroke-width="1.8"/>';
      if (S.pruef) o += fundSvg(S.pruef, x, y - 6, 1.05); else o += '<path d="M' + (x - 16) + ' ' + (y - 6) + ' h32" stroke="' + K.mech + '" stroke-width="1.6" stroke-dasharray="3 4"/>';
      o += name(f, 'Lücke'); }
    else if (f.typ === 'platz') { const p = S.platz[f.id];
      if (!p) o = leitung(f) + '<rect x="' + (x - 35) + '" y="' + (y - 49) + '" width="70" height="98" rx="14" fill="none" stroke="' + K.mech + '" stroke-width="2" stroke-dasharray="6 6" opacity=".55"/>' + T(x, y - 2, 'frei', 't14 hint', 'text-anchor="middle"') + name(f);
      else o += (p.typ === 'schalter' ? schalterSvg(f.id, x, y) : tasterSvg(f.id, x, y)) + name(f); }
    else if (f.typ === 'schalter') o += schalterSvg(f.id, x, y) + name(f);
    else if (f.typ === 'taster') o += tasterSvg(f.id, x, y) + name(f);
    else if (f.typ === 'klingel') { o += '<g id="kl-h"><path d="M' + (x + 4) + ' ' + (y + 6) + ' L' + (x + 4) + ' ' + (y - 10) + '" stroke="' + K.mech + '" stroke-width="3"/><circle cx="' + (x + 4) + '" cy="' + (y - 12) + '" r="4.5" fill="' + K.ink + '"/></g>'
        + '<path d="M' + (x - 22) + ' ' + (y - 6) + ' A22 22 0 0 1 ' + (x + 22) + ' ' + (y - 6) + ' Z" fill="' + K.metall + '" stroke="' + K.ink + '" stroke-width="2.2" transform="translate(0 -6)"/><rect x="' + (x - 3) + '" y="' + (y - 36) + '" width="6" height="8" fill="' + K.mech + '"/>'
        + '<rect x="' + (x - 14) + '" y="' + (y + 8) + '" width="28" height="12" rx="3" fill="' + K.mech + '"/>' + typ6(x, y) + name(f); }
    else if (f.typ === 'spule') { const sp = S.spule;
      if (!sp) o += '<rect x="' + (x - 22) + '" y="' + (y - 30) + '" width="44" height="40" rx="6" fill="none" stroke="' + K.mech + '" stroke-width="2" stroke-dasharray="5 5" opacity=".6"/>' + T(x, y - 6, 'Spule', 't12 hint', 'text-anchor="middle"') + T(x, y + 8, 'fehlt', 't12 hint', 'text-anchor="middle"');
      else { const n = sp.n / 10; let w = ''; for (let i = 1; i < n; i++) { const xx = x - 20 + 40 * i / n; w += 'M' + xx.toFixed(1) + ' ' + (y - 28) + ' V' + (y + 4); }
        o += (sp.kern ? '<rect x="' + (x - 30) + '" y="' + (y - 17) + '" width="60" height="10" rx="3" fill="' + (sp.kern === 'eisen' ? K.metall : K.holz) + '" stroke="' + K.ink + '" stroke-width="1.8"/>' : '')
          + '<rect x="' + (x - 21) + '" y="' + (y - 30) + '" width="42" height="36" rx="5" fill="' + K.kupfer + '" stroke="' + K.ink + '" stroke-width="2.2"/><path d="' + w + '" stroke="' + K.holzD + '" stroke-width="1.3"/>'
          + T(x, y + 22, sp.n + ' Wdg.', 't12 wert', 'text-anchor="middle"'); }
      o += name(f); }
    else if (f.typ === 'motor') { o += '<circle cx="' + x + '" cy="' + (y - 8) + '" r="22" fill="' + K.metall + '" stroke="' + K.ink + '" stroke-width="2.2"/><g id="mo-rad"><circle cx="' + x + '" cy="' + (y - 8) + '" r="11" fill="' + K.front + '" stroke="' + K.ink + '" stroke-width="2"/><path d="M' + x + ' ' + (y - 19) + ' V' + (y + 3) + ' M' + (x - 11) + ' ' + (y - 8) + ' H' + (x + 11) + '" stroke="' + K.ink + '" stroke-width="2"/></g>'
        + typ6(x, y) + name(f); }
    return '<g class="feld" data-feld="' + f.id + '" tabindex="0" role="button" aria-label="' + esc(f.name) + '">' + tt + o + '</g>'; }
  function schalterSvg(id, x, y) { const zu = M.zuIst(app.S, id), w = app.anz.hebel[id] ?? (zu ? 0 : 1);
    return '<rect x="' + (x - 26) + '" y="' + (y + 2) + '" width="52" height="14" rx="4" fill="' + K.mech + '"/><rect x="' + (x - 22) + '" y="' + (y - 4) + '" width="9" height="8" fill="' + K.kupfer + '" stroke="' + K.ink + '" stroke-width="1.4"/><rect x="' + (x + 13) + '" y="' + (y - 4) + '" width="9" height="8" fill="' + K.kupfer + '" stroke="' + K.ink + '" stroke-width="1.4"/>'
      + '<g class="hebel" id="hb-' + id + '" data-zone="hebel" data-feld="' + id + '" transform="rotate(' + (-42 * w).toFixed(1) + ' ' + (x - 17) + ' ' + (y - 4) + ')"><rect x="' + (x - 40) + '" y="' + (y - 40) + '" width="80" height="44" fill="transparent"/><path d="M' + (x - 17) + ' ' + (y - 4) + ' L' + (x + 17) + ' ' + (y - 6) + '" stroke="' + K.kupfer + '" stroke-width="5" stroke-linecap="round"/><circle cx="' + (x + 19) + '" cy="' + (y - 6) + '" r="6.5" fill="' + K.ink + '"/></g>'
      + T(x, y + 30, zu ? 'zu' : 'offen', 't12 hint', 'text-anchor="middle" id="sz-' + id + '"'); }
  function tasterSvg(id, x, y) { const zu = M.zuIst(app.S, id, { druck: app.druck });
    return '<rect x="' + (x - 24) + '" y="' + (y + 2) + '" width="48" height="14" rx="4" fill="' + K.mech + '"/><g data-zone="knopf" data-feld="' + id + '" class="knopf"><rect x="' + (x - 34) + '" y="' + (y - 40) + '" width="68" height="44" fill="transparent"/><g id="kn-' + id + '" transform="translate(0 ' + (zu ? 6 : 0) + ')"><rect x="' + (x - 5) + '" y="' + (y - 12) + '" width="10" height="14" fill="' + K.metall + '"/><circle cx="' + x + '" cy="' + (y - 16) + '" r="14" fill="' + K.front + '" stroke="' + K.ink + '" stroke-width="2.2"/><circle cx="' + x + '" cy="' + (y - 16) + '" r="6.5" fill="' + K.blau + '"/></g></g>'
      + T(x, y + 30, zu ? 'gedrückt' : 'Taster', 't12 hint', 'text-anchor="middle"'); }
  /* Schaltplan: dieselben Bauteile als Schaltzeichen, die Lage bleibt */
  function zeichnePlan(f) { const S = app.S, y = PY(f), x = f.x, s = 'stroke="' + K.ink + '" stroke-width="2.6" fill="none" stroke-linecap="round"'; let o = '';
    const zl = (y1, y2) => '<path d="M' + x + ' ' + (y - M.KL_DY) + ' V' + y1 + ' M' + x + ' ' + y2 + ' V' + (y + M.KL_DY) + '" ' + s + '/>';
    const tt = '<title>' + esc(f.name) + '</title>';
    if (f.typ === 'anzeige') return '<g class="feld" data-feld="tuer">' + tt + T(x, y - 4, app.R.riegel.offen ? 'Tür offen' : 'Tür zu', 't15 nm', 'text-anchor="middle"') + '</g>';
    if (f.typ === 'quelle') { const n = S.block ? 1 : (S.notaus ? 0 : S.zellen); const h = Math.max(1, n) * 12, y0 = y - h / 2;
      o += zl(y0, y0 + Math.max(1, n) * 12 - 6);
      for (let i = 0; i < Math.max(1, n); i++) { const yy = y0 + i * 12; o += '<path d="M' + (x - 18) + ' ' + yy + ' H' + (x + 18) + '" ' + s + '/><path d="M' + (x - 9) + ' ' + (yy + 6) + ' H' + (x + 9) + '" stroke="' + K.ink + '" stroke-width="6"/>'; }
      if (!n) o += '<path d="M' + (x - 18) + ' ' + y0 + ' H' + (x + 18) + '" ' + s + ' stroke-dasharray="4 4"/>';
      o += T(x - 26, y - M.KL_DY + 6, '+', 't22 pol', 'text-anchor="middle" fill="' + K.rot + '"') + T(x - 26, y + M.KL_DY + 7, '−', 't22 pol', 'text-anchor="middle" fill="' + K.blau + '"') + T(x + 26, y + 5, S.block ? '9 V' : M.fmtV(n * 1.5), 't15 wert', 'text-anchor="start"');
      return '<g class="feld" data-feld="bat" tabindex="0" role="button" aria-label="Batteriekasten">' + tt + o + '</g>'; }
    if (f.typ === 'lampe' || f.typ === 'kette') { const r = f.typ === 'lampe' ? 16 : 13, L = S.lampe[f.id];
      o += zl(y - r, y + r) + '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" ' + s + '/><path d="M' + (x - r * 0.7) + ' ' + (y - r * 0.7) + ' L' + (x + r * 0.7) + ' ' + (y + r * 0.7) + ' M' + (x + r * 0.7) + ' ' + (y - r * 0.7) + ' L' + (x - r * 0.7) + ' ' + (y + r * 0.7) + '" ' + s + '/>'
        + '<circle id="gl-' + f.id + '" cx="' + x + '" cy="' + y + '" r="' + (r + 14) + '" fill="url(#schein)" opacity="0"/>' + (L.locker || L.kaputt ? T(x, y + r + 18, L.kaputt ? 'kaputt' : 'locker', 't12 hint', 'text-anchor="middle"') : ''); }
    else if (f.typ === 'sich') { if (S.sich === 'ok') o += zl(y - 18, y + 18) + '<rect x="' + (x - 8) + '" y="' + (y - 18) + '" width="16" height="36" ' + s + '/><path d="M' + x + ' ' + (y - 18) + ' V' + (y + 18) + '" ' + s + '/>';
      else o += zl(y - 18, y + 18) + T(x, y + 4, 'leer', 't12 hint', 'text-anchor="middle"'); }
    else if (f.typ === 'pruef') { const fu = S.pruef && M.fund(S.pruef); o += zl(y - 18, y + 18) + '<circle cx="' + x + '" cy="' + (y - 18) + '" r="3.5" fill="' + K.ink + '"/><circle cx="' + x + '" cy="' + (y + 18) + '" r="3.5" fill="' + K.ink + '"/>';
      if (fu && isFinite(fu.R)) o += '<rect x="' + (x - 7) + '" y="' + (y - 18) + '" width="14" height="36" fill="' + K.front + '" ' + s.replace('fill="none"', '') + '/>'; else if (fu) o += fundSvg(S.pruef, x + 24, y, 0.7); }
    else if (f.typ === 'platz' || f.typ === 'schalter' || f.typ === 'taster') { const p = f.typ === 'platz' ? S.platz[f.id] : { typ: f.typ };
      if (!p) o += '<rect x="' + (x - 22) + '" y="' + (y - 26) + '" width="44" height="52" rx="8" fill="none" stroke="' + K.mech + '" stroke-dasharray="4 5" opacity=".4"/>';
      else { const zu = M.zuIst(S, f.id, { druck: app.druck }); o += zl(y - 18, y + 18) + '<circle cx="' + x + '" cy="' + (y + 18) + '" r="3.5" fill="' + K.ink + '"/><circle cx="' + x + '" cy="' + (y - 18) + '" r="3.5" fill="' + K.ink + '"/>'
          + '<g data-zone="' + (p.typ === 'taster' ? 'knopf' : 'hebel') + '" data-feld="' + f.id + '"><rect x="' + (x - 30) + '" y="' + (y - 30) + '" width="60" height="60" fill="transparent"/><path d="M' + x + ' ' + (y + 18) + ' L' + (zu ? x : x - 17) + ' ' + (y - 17) + '" ' + s + '/>'
          + (p.typ === 'taster' ? '<path d="M' + (zu ? x - 8 : x - 25) + ' ' + (y - 2) + ' h-10 M' + (zu ? x - 18 : x - 35) + ' ' + (y - 8) + ' v12" ' + s + '/>' : '') + '</g>'; } }
    else if (f.typ === 'klingel') o += zl(y - 6, y + 14) + '<path d="M' + (x - 16) + ' ' + (y + 2) + ' A16 16 0 0 1 ' + (x + 16) + ' ' + (y + 2) + ' Z" ' + s + '/><path d="M' + (x - 9) + ' ' + (y + 2) + ' V' + (y + 14) + ' H' + x + ' M' + (x + 9) + ' ' + (y + 2) + ' V' + (y + 14) + ' H' + x + '" ' + s + '/>';
    else if (f.typ === 'spule') { if (S.spule) o += zl(y - 20, y + 20) + '<rect x="' + (x - 9) + '" y="' + (y - 20) + '" width="18" height="40" fill="' + K.ink + '"/>' + (S.spule.kern === 'eisen' ? '<path d="M' + (x + 15) + ' ' + (y - 22) + ' V' + (y + 22) + ' M' + (x + 20) + ' ' + (y - 22) + ' V' + (y + 22) + '" ' + s + '/>' : '');
      else o += '<rect x="' + (x - 22) + '" y="' + (y - 26) + '" width="44" height="52" rx="8" fill="none" stroke="' + K.mech + '" stroke-dasharray="4 5" opacity=".4"/>'; }
    else if (f.typ === 'motor') o += zl(y - 17, y + 17) + '<circle cx="' + x + '" cy="' + y + '" r="17" ' + s + '/>' + T(x, y + 6, 'M', 't17', 'text-anchor="middle" font-weight="800"');
    { const n = f.kurz || f.name; o += T(x + 2, y + 44, n, 't15 nm', 'text-anchor="middle"' + (n.length > 7 ? ' textLength="62" lengthAdjust="spacingAndGlyphs"' : '')); }
    return '<g class="feld" data-feld="' + f.id + '" tabindex="0" role="button" aria-label="' + esc(f.name) + '">' + tt + o + '</g>'; }

  function zeichne() { const S = app.S; GEO = {};
    let o = '<defs><radialGradient id="schein"><stop offset="0" stop-color="' + K.licht + '" stop-opacity=".95"/><stop offset=".45" stop-color="' + K.licht + '" stop-opacity=".55"/><stop offset="1" stop-color="' + K.licht + '" stop-opacity="0"/></radialGradient>'
      + '<pattern id="raster" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0 H0 V20" fill="none" stroke="' + K.ink + '" stroke-opacity=".05" stroke-width="1"/></pattern></defs>';
    o += '<rect x="0" y="0" width="' + M.BW + '" height="' + M.BH + '" rx="22" fill="' + (st.plan ? K.weiss : K.sand) + '" stroke="' + K.ink + '" stroke-width="2.2"/><rect x="0" y="0" width="' + M.BW + '" height="' + M.BH + '" rx="22" fill="url(#raster)"/>';
    M.BEREICHE.forEach((b, i) => { if (i) o += '<path d="M' + b.x0 + ' 64 V536" stroke="' + K.mech + '" stroke-width="1.6" stroke-dasharray="2 7" opacity=".45"/>'; o += T(b.x0 + 10, 84, b.name, 't22 kopf'); });
    /* Schienen */
    ['o', 'u'].forEach(s => { const y = M.SCHIENE[s]; o += st.plan ? '<path d="M' + M.SCHIENE.x0 + ' ' + y + ' H' + M.SCHIENE.x1 + '" stroke="' + K.ink + '" stroke-width="4"/>'
      : '<rect x="' + M.SCHIENE.x0 + '" y="' + (y - 8) + '" width="' + (M.SCHIENE.x1 - M.SCHIENE.x0) + '" height="16" rx="8" fill="' + K.kupfer + '" stroke="' + K.ink + '" stroke-width="2.2"/><path d="M' + (M.SCHIENE.x0 + 10) + ' ' + (y - 3) + ' H' + (M.SCHIENE.x1 - 10) + '" stroke="#fff" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round"/>'; });
    o += T(M.SCHIENE.x1 - 4, M.SCHIENE.o - 14, 'Schiene oben', 't14 hint', 'text-anchor="end"') + T(M.SCHIENE.x1 - 4, M.SCHIENE.u + 28, 'Schiene unten', 't14 hint', 'text-anchor="end"');
    /* Schmorspuren */
    (S.schmor || []).forEach(k => { const g = kabelGeo(k); o += '<path d="' + pfadD(g) + '" stroke="' + K.ink + '" stroke-opacity=".28" stroke-width="18" fill="none" stroke-linecap="round"/>'; });
    o += '<g id="g-felder">' + M.FELDER.map(zeichneFeld).join('') + '</g>';
    /* Kabel */
    o += '<g id="g-kabel">'; S.kabel.forEach(k => { const g = kabelGeo(k); GEO['k:' + k.id] = g; const d = pfadD(g), a = KL[k.a], b = KL[k.b], sel = st.sel === k.id;
      o += '<g class="kabel' + (sel ? ' sel' : '') + '" data-kabel="' + k.id + '" tabindex="0" role="button" aria-label="Kabel von ' + kname(k.a) + ' zu ' + kname(k.b) + '"><path d="' + d + '" stroke="transparent" stroke-width="22" fill="none"/>'
        + (st.plan ? '<path id="ka-' + k.id + '" d="' + d + '" stroke="' + K.ink + '" stroke-width="2.6" fill="none" stroke-linejoin="round"/>'
          : '<path id="kg-' + k.id + '" d="' + d + '" stroke="' + K.orange + '" stroke-opacity="0" stroke-width="18" fill="none" stroke-linecap="round"/><path d="' + d + '" stroke="' + K.ink + '" stroke-width="8.5" fill="none" stroke-linecap="round"/><path id="ka-' + k.id + '" d="' + d + '" stroke="' + K.mech + '" stroke-width="5" fill="none" stroke-linecap="round"/>'
            + '<circle cx="' + a.x + '" cy="' + a.y + '" r="7" fill="' + K.kupfer + '" stroke="' + K.ink + '" stroke-width="1.8"/><circle cx="' + b.x + '" cy="' + b.y + '" r="7" fill="' + K.kupfer + '" stroke="' + K.ink + '" stroke-width="1.8"/>'
            + (k.bruch ? (() => { const m = bei(g, g.L * 0.5), m2 = bei(g, g.L * 0.5 + 7); return '<circle class="biss" cx="' + m[0].toFixed(1) + '" cy="' + (m[1] - 3).toFixed(1) + '" r="1.8" fill="' + K.front + '"/><circle class="biss" cx="' + m2[0].toFixed(1) + '" cy="' + (m2[1] + 2.5).toFixed(1) + '" r="1.5" fill="' + K.front + '"/>'; })() : ''))
        + (sel ? '<path d="' + d + '" stroke="' + K.blau + '" stroke-width="3" fill="none" stroke-dasharray="6 6"/>' : '') + '</g>'; });
    o += '</g>';
    /* Klemmen und Verbindungspunkte */
    const zahl = {}; S.kabel.forEach(k => { zahl[k.a] = (zahl[k.a] || 0) + 1; zahl[k.b] = (zahl[k.b] || 0) + 1; });
    const hr = Math.max(16, 22 / sk); o += '<g id="g-kl">';
    M.KL_IDS.slice().sort((p, q) => KL[p].y - KL[q].y || KL[p].x - KL[q].x).forEach(id => { const k = KL[id];
      const farbe = id === 'bat.a' ? K.rot : id === 'bat.b' ? K.blau : K.kupfer;
      if (st.plan) { const n = (zahl[id] || 0) + (k.feld === 'so' || k.feld === 'su' ? 1 : 0); o += '<g class="kl" data-kl="' + id + '" tabindex="0" role="button" aria-label="' + kname(id) + '"><circle class="kl-hit" cx="' + k.x + '" cy="' + k.y + '" r="' + hr + '" fill="transparent"/>'
          + (n >= 2 ? '<circle cx="' + k.x + '" cy="' + k.y + '" r="5.5" fill="' + K.ink + '"/>' : '<circle cx="' + k.x + '" cy="' + k.y + '" r="5" fill="' + K.weiss + '" stroke="' + K.ink + '" stroke-width="2"/>') + '</g>'; }
      else o += '<g class="kl" data-kl="' + id + '" tabindex="0" role="button" aria-label="' + kname(id) + '"><circle class="kl-hit" cx="' + k.x + '" cy="' + k.y + '" r="' + hr + '" fill="transparent"/><circle cx="' + k.x + '" cy="' + k.y + '" r="10.5" fill="' + farbe + '" stroke="' + K.ink + '" stroke-width="2.2"/><path d="M' + (k.x - 4) + ' ' + (k.y - 4) + ' L' + (k.x + 4) + ' ' + (k.y + 4) + '" stroke="' + K.ink + '" stroke-width="2.2" stroke-linecap="round"/></g>'; });
    o += '</g><g id="g-ziel"></g><g id="g-punkte"></g><g id="g-rund"></g><path id="g-gummi" fill="none" stroke="' + K.blau + '" stroke-width="4" stroke-dasharray="8 7" stroke-linecap="round" opacity="0"/><circle id="g-wahl" r="16" fill="none" stroke="' + K.blau + '" stroke-width="3.5" opacity="0"/>';
    svg.innerHTML = o;
    M.FELDER.forEach(f => { if (f.typ !== 'anzeige') GEO['f:' + f.id] = feldGeo(f.id); });
    ['so', 'su'].forEach(s => { for (let i = 0; i + 1 < M.SCHIENE.n; i++) { const a = KL[s + '.' + i], b = KL[s + '.' + (i + 1)]; GEO['s:' + s + i] = linie([[a.x, a.y], [b.x, b.y]]); } });
    ziele(); passe(); kisteZeichnen(); { const au = root.querySelector('#b-auf'); au.hidden = !((S.schmor && S.schmor.length) || S.notaus); au.textContent = S.notaus ? 'Aufräumen und Zellen einsetzen' : 'Schmorspuren wegwischen'; } }
  function kname(id) { const k = KL[id]; if (k.feld === 'so') return 'Klemme ' + (+id.split('.')[1] + 1) + ' an der Schiene oben'; if (k.feld === 'su') return 'Klemme ' + (+id.split('.')[1] + 1) + ' an der Schiene unten';
    if (id === 'bat.a') return 'Pluspol'; if (id === 'bat.b') return 'Minuspol'; return (k.seite === 'a' ? 'obere' : 'untere') + ' Klemme ' + M.FELD[k.feld].name; }

  /* ---------- Kiste */
  function vorrat() { const S = app.S, gesetzt = t => M.PLAETZE.filter(p => S.platz[p] && S.platz[p].typ === t).length;
    const L = [{ id: 'schalter', name: 'Schalter', n: 4 - gesetzt('schalter') }, { id: 'taster', name: 'Taster', n: 2 - gesetzt('taster') },
      { id: 'sicherung', name: 'Sicherung', n: Infinity, sub: 'gebraucht: ' + (app.SP.sichGebraucht || 0) }, { id: 'lampe', name: 'Ersatzlämpchen', n: Infinity },
      { id: 'zelle', name: 'Zelle 1,5 V', n: 4 - S.zellen }, { id: 'block', name: 'Blockbatterie 9 V', n: S.block ? 0 : 1 }];
    [20, 60, 120].forEach(n => L.push({ id: 'spule' + n, name: 'Spule ' + n + ' Wdg.', n: S.spule && S.spule.n === n ? 0 : 1, mini: 'spule' }));
    L.push({ id: 'eisen', name: 'Eisenkern', n: S.spule && S.spule.kern === 'eisen' ? 0 : 1 }, { id: 'holz', name: 'Holzkern', n: S.spule && S.spule.kern === 'holz' ? 0 : 1 });
    L.push({ id: 'pruefkabel', name: 'Prüfkabel', n: Infinity, werkzeug: true });
    M.FUNDE.forEach(f => { if ((app.SP.funde || {})[f.id] && S.pruef !== f.id) L.push({ id: 'f:' + f.id, name: f.name, n: 1, fund: f.id }); });
    return L; }
  function kisteZeichnen() { kiste.innerHTML = '<span class="ki-t">Kiste</span>' + vorrat().map(v => '<button type="button" class="ki' + (st.arm === v.id ? ' on' : '') + '" data-ki="' + v.id + '"' + (v.n <= 0 ? ' disabled' : '') + ' aria-pressed="' + (st.arm === v.id) + '">'
      + '<svg viewBox="0 0 48 48" aria-hidden="true">' + (v.fund ? fundSvg(v.fund, 24, 24, 1.2) : MINI[v.mini || v.id] || MINI.fund) + '</svg><span>' + v.name + '</span><i>' + (v.sub || (v.werkzeug ? 'Leiter-Tester' : v.n === Infinity ? 'genug da' : v.n + ' da')) + '</i></button>').join(''); }
  kiste.onclick = e => { const b = e.target.closest('.ki'); if (!b || b.disabled) return; const id = b.dataset.ki;
    if (id === 'pruefkabel') { app.emit('tester'); return; }
    st.arm = st.arm === id ? null : id; st.wahl = null; kisteZeichnen(); ziele();
    say(st.arm ? zielText(st.arm) : ''); };
  function zielText(id) { if (id === 'schalter' || id === 'taster') return 'Tipp einen freien Platz an. Dort sitzt der ' + (id === 'schalter' ? 'Schalter' : 'Taster') + ' dann auch im Baumhaus.';
    if (id === 'sicherung') return 'Tipp den Sicherungshalter an.'; if (id === 'lampe') return 'Tipp ein kaputtes Lämpchen an.'; if (id === 'zelle' || id === 'block') return 'Tipp den Batteriekasten an.';
    if (id.startsWith('spule') || id === 'eisen' || id === 'holz') return 'Tipp den Türmagneten an.'; if (id.startsWith('f:')) return 'Tipp die Lücke an. So schließt das Fundstück den Weg, oder nicht.'; return ''; }
  function zielFelder(id) { const S = app.S;
    if (id === 'schalter' || id === 'taster') return M.PLAETZE.filter(p => !S.platz[p]); if (id === 'sicherung') return S.sich === 'leer' ? ['sich'] : [];
    if (id === 'lampe') return [...M.LAMPEN, ...M.KETTE].filter(l => S.lampe[l].kaputt); if (id === 'zelle') return !S.block && S.zellen < 4 ? ['bat'] : []; if (id === 'block') return S.block ? [] : ['bat'];
    if (id.startsWith('spule')) return ['tm']; if (id === 'eisen' || id === 'holz') return S.spule ? ['tm'] : []; if (id.startsWith('f:')) return ['pr']; return []; }
  function ziele() { const g = svg.querySelector('#g-ziel'); if (!g) return; if (!st.arm) { g.innerHTML = ''; return; }
    g.innerHTML = zielFelder(st.arm).map(id => { const f = M.FELD[id], y = PY(f); return '<rect class="ziel" x="' + (f.x - 40) + '" y="' + (y - 54) + '" width="80" height="108" rx="18" fill="none" stroke="' + K.blau + '" stroke-width="4" stroke-dasharray="10 8"/>'; }).join('');
    if (st.arm === 'spule20' || st.arm === 'spule60' || st.arm === 'spule120') if (!app.S.spule) say('Tipp den Türmagneten an. Danach braucht die Spule noch einen Kern.'); }
  function setze(id, feld) { if (!zielFelder(id).includes(feld)) { say(zielText(id) || 'Das passt hier nicht.'); return false; }
    app.aendern(S => {
      if (id === 'schalter' || id === 'taster') S.platz[feld] = { typ: id, zu: false };
      else if (id === 'sicherung') { S.sich = 'ok'; app.sichEingesetzt = performance.now(); }
      else if (id === 'lampe') { S.lampe[feld].kaputt = false; S.lampe[feld].locker = false; }
      else if (id === 'zelle') S.zellen++;
      else if (id === 'block') S.block = true;
      else if (id.startsWith('spule')) S.spule = { n: +id.slice(5), kern: S.spule ? S.spule.kern : null };
      else if (id === 'eisen' || id === 'holz') S.spule.kern = id;
      else if (id.startsWith('f:')) S.pruef = id.slice(2); }, { was: 'setzen', id, feld });
    st.arm = null; say(''); return true; }

  /* ---------- Kabel */
  function kabelNeu(a, b) { if (a === b) return; const S = app.S;
    if (M.knotenVon(a) === M.knotenVon(b)) { say('Beide Klemmen gehören zur selben Schiene. Dort ist schon alles verbunden.'); return; }
    if ((a === 'pr.a' && b === 'pr.b') || (a === 'pr.b' && b === 'pr.a')) { say('Für diese Lücke gibt es kein Kabel. Nimm ein Fundstück aus der Kiste.'); app.emit('lueckeKabel'); return; }
    if (S.kabel.some(k => (k.a === a && k.b === b) || (k.a === b && k.b === a))) { say('Diese beiden Klemmen sind schon verbunden.'); return; }
    app.aendern(S => { S.kabel.push({ id: 'k' + S.nId++, a, b }); }, { was: 'kabel', a, b }); say('Kabel gelegt: ' + kname(a) + ' bis ' + kname(b) + '.'); }
  function kabelWeg(id) { app.aendern(S => { S.kabel = S.kabel.filter(k => k.id !== id); }, { was: 'kabelWeg', id }); st.sel = null; say('Kabel gelöst.'); }
  function waehle(id) { if (!st.wahl) { st.wahl = id; say('Jetzt die zweite Klemme antippen.'); app.emit('klemme', id); } else if (st.wahl === id) { st.wahl = null; say(''); } else { const a = st.wahl; st.wahl = null; kabelNeu(a, id); } }
  function naechsteKlemme(p, r) { let best = null, bd = r; for (const id of M.KL_IDS) { const k = KL[id], d = Math.hypot(k.x - p.x, k.y - p.y); if (d < bd) { bd = d; best = id; } } return best; }

  /* ---------- Bedienen: Tippen, Ziehen, Verschieben, Zoomen */
  const zeiger = new Map(); let geste = null;
  svg.addEventListener('pointerdown', e => { if (e.button > 0) return; svg.setPointerCapture(e.pointerId); zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    schliessePop();
    if (zeiger.size === 2) { const [p, q] = [...zeiger.values()]; geste = { art: 'pinch', d0: Math.hypot(p.x - q.x, p.y - q.y), w0: vb.w, c: pt({ clientX: (p.x + q.x) / 2, clientY: (p.y + q.y) / 2 }) }; return; }
    const p = pt(e), kl = naechsteKlemme(p, Math.max(16, 22 / sk));
    const zone = e.target.closest('[data-zone]'), feld = e.target.closest('[data-feld]'), kab = e.target.closest('[data-kabel]');
    geste = { art: 'tipp', x: e.clientX, y: e.clientY, p, kl, zone, feld: feld && feld.dataset.feld, kab: kab && kab.dataset.kabel, bewegt: false, vb0: { x: vb.x, y: vb.y } };
    if (!kl && zone && zone.dataset.zone === 'knopf' && !st.rund && !st.arm) { geste.art = 'knopf'; app.drueck(zone.dataset.feld, true); } });
  svg.addEventListener('pointermove', e => { if (!zeiger.has(e.pointerId)) return; zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!geste) return;
    if (geste.art === 'pinch' && zeiger.size === 2) { const [p, q] = [...zeiger.values()]; const d = Math.hypot(p.x - q.x, p.y - q.y); const w = geste.w0 * geste.d0 / Math.max(10, d);
      const c = geste.c, k = w / vb.w; vb.x = c.x - (c.x - vb.x) * k; vb.y = c.y - (c.y - vb.y) * k; vb.w = w; passe(); return; }
    const dx = e.clientX - geste.x, dy = e.clientY - geste.y; if (!geste.bewegt && Math.hypot(dx, dy) > 7) { geste.bewegt = true; if (geste.art === 'tipp') geste.art = geste.kl && !st.rund ? 'zieh' : 'schieb'; }
    if (geste.art === 'schieb') { vb.x = geste.vb0.x - dx / sk; vb.y = geste.vb0.y - dy / sk; passe(); }
    if (geste.art === 'zieh') { const a = KL[geste.kl], p = pt(e); const g = svg.querySelector('#g-gummi'); g.setAttribute('d', 'M' + a.x + ' ' + a.y + ' L' + p.x.toFixed(1) + ' ' + p.y.toFixed(1)); g.setAttribute('opacity', '1');
      const z = naechsteKlemme(p, Math.max(16, 22 / sk)); const w = svg.querySelector('#g-wahl'); if (z && z !== geste.kl) { w.setAttribute('cx', KL[z].x); w.setAttribute('cy', KL[z].y); w.setAttribute('opacity', '1'); } else w.setAttribute('opacity', '0'); } });
  const ende = e => { if (!zeiger.has(e.pointerId)) return; zeiger.delete(e.pointerId); const g = geste; if (!g) return;
    if (g.art === 'pinch') { if (zeiger.size === 0) geste = null; return; }
    geste = null; svg.querySelector('#g-gummi')?.setAttribute('opacity', '0'); svg.querySelector('#g-wahl')?.setAttribute('opacity', '0');
    if (g.art === 'knopf') { app.drueck(g.zone.dataset.feld, false); return; }
    if (g.art === 'zieh') { const z = naechsteKlemme(pt(e), Math.max(16, 22 / sk)); if (z && z !== g.kl) { st.wahl = null; kabelNeu(g.kl, z); } return; }
    if (g.art !== 'tipp' || e.type === 'pointercancel') return;
    tippe(g, e); };
  svg.addEventListener('pointerup', ende); svg.addEventListener('pointercancel', ende);
  svg.addEventListener('wheel', e => { e.preventDefault(); const c = pt(e), k = Math.exp(e.deltaY * 0.0015); vb.x = c.x - (c.x - vb.x) * k; vb.y = c.y - (c.y - vb.y) * k; vb.w *= k; passe(); }, { passive: false });
  function tippe(g, e) { const S = app.S;
    if (st.arm) { const f = g.feld || (g.kl && KL[g.kl].feld); if (f && M.FELD[f]) { if (setze(st.arm, f)) { kisteZeichnen(); ziele(); } } else { st.arm = null; say(''); kisteZeichnen(); ziele(); } return; }
    if (st.rund && (g.feld || g.kl)) { const f = g.feld || KL[g.kl].feld; if (M.FELD[f] && M.FELD[f].typ !== 'quelle' && M.FELD[f].typ !== 'anzeige') { starteRundgang(f); return; } }
    if (g.kl) { st.sel = null; waehle(g.kl); markiere(); return; }
    if (g.zone && g.zone.dataset.zone === 'hebel') { app.umlegen(g.zone.dataset.feld); return; }
    if (g.kab) { st.sel = g.kab; st.wahl = null; markiere(); zeigePop(e, [['Kabel lösen', () => kabelWeg(g.kab)], ['Lassen', () => { st.sel = null; markiere(); }]], 'Kabel'); return; }
    if (g.feld) { st.wahl = null; feldMenue(g.feld, e); return; }
    st.wahl = null; st.sel = null; say(''); markiere(); }
  function markiere() { const w = svg.querySelector('#g-wahl'); svg.querySelectorAll('.kabel').forEach(k => k.classList.toggle('sel', k.dataset.kabel === st.sel));
    if (st.wahl) { const k = KL[st.wahl]; w.setAttribute('cx', k.x); w.setAttribute('cy', k.y); w.setAttribute('opacity', '1'); } else w.setAttribute('opacity', '0');
    svg.querySelectorAll('.kabel').forEach(k => { const sel = k.dataset.kabel === st.sel; let h = k.querySelector('.selp'); if (sel && !h) { h = document.createElementNS(NS, 'path'); h.setAttribute('class', 'selp'); h.setAttribute('d', k.querySelector('path').getAttribute('d')); h.setAttribute('stroke', K.blau); h.setAttribute('stroke-width', '3'); h.setAttribute('fill', 'none'); h.setAttribute('stroke-dasharray', '6 6'); k.appendChild(h); } if (!sel && h) h.remove(); }); }
  /* Tastatur: Tab geht die Klemmen in Lesereihenfolge durch, Eingabe wählt, Entfernen löst ein Kabel */
  svg.addEventListener('keydown', e => { const kl = e.target.closest('[data-kl]'), kab = e.target.closest('[data-kabel]'), feld = e.target.closest('[data-feld]');
    if ((e.key === 'Enter' || e.key === ' ') && kl) { e.preventDefault(); if (st.rund) return; waehle(kl.dataset.kl); markiere(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && kab) { e.preventDefault(); kabelWeg(kab.dataset.kabel); }
    else if ((e.key === 'Enter' || e.key === ' ') && kab) { e.preventDefault(); st.sel = kab.dataset.kabel; markiere(); say('Kabel gewählt. Entfernen löst es.'); }
    else if ((e.key === 'Enter' || e.key === ' ') && feld) { e.preventDefault(); const r = feld.getBoundingClientRect(); const id = feld.dataset.feld;
      if (st.arm) { setze(st.arm, id); kisteZeichnen(); ziele(); } else if (st.rund) starteRundgang(id); else feldMenue(id, { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); } });

  /* ---------- Menü an einem Bauteil */
  function feldMenue(id, e) { const S = app.S, f = M.FELD[id], A = [];
    if (f.typ === 'quelle') { if (S.block) A.push(['Blockbatterie abnehmen', () => app.aendern(S => { S.block = false; })]);
      else { if (S.zellen > 0) A.push(['Eine Zelle herausnehmen', () => app.aendern(S => { S.zellen--; })]); if (S.zellen < 4) A.push(['Eine Zelle einlegen', () => app.aendern(S => { S.zellen++; })]); } }
    if (f.typ === 'sich' && S.sich === 'ok') A.push(['Sicherung herausnehmen', () => app.aendern(S => { S.sich = 'leer'; })]);
    if (f.typ === 'lampe' || f.typ === 'kette') { const L = S.lampe[id];
      if (L.kaputt) A.push(['Lämpchen ersetzen', () => app.aendern(S => { S.lampe[id].kaputt = false; })]);
      else A.push([L.locker ? 'Lämpchen eindrehen' : 'Lämpchen herausdrehen', () => app.aendern(S => { S.lampe[id].locker = !S.lampe[id].locker; })]); }
    if (f.typ === 'pruef' && S.pruef) A.push(['Fundstück herausnehmen', () => app.aendern(S => { S.pruef = null; })]);
    if (f.typ === 'platz' && S.platz[id]) { if (S.platz[id].typ === 'schalter') A.push(['Schalter umlegen', () => app.umlegen(id)]); A.push([(S.platz[id].typ === 'schalter' ? 'Schalter' : 'Taster') + ' herausnehmen', () => app.aendern(S => { delete S.platz[id]; })]); }
    if (f.typ === 'platz' && !S.platz[id]) A.push(['Schalter einsetzen', () => { setze('schalter', id); }], ['Taster einsetzen', () => { setze('taster', id); }]);
    if (f.typ === 'schalter') A.push(['Schalter umlegen', () => app.umlegen(id)]);
    if (f.typ === 'spule' && S.spule) { A.push(['Spule herausnehmen', () => app.aendern(S => { S.spule = null; })]); if (S.spule.kern) A.push(['Kern herausziehen', () => app.aendern(S => { S.spule.kern = null; })]); }
    if (f.typ === 'spule' && !S.spule) A.push(['Spule aus der Kiste wählen', () => { st.arm = 'spule60'; kisteZeichnen(); ziele(); say('Wähle in der Kiste eine Spule, dann tipp den Türmagneten an.'); }]);
    if (f.typ === 'taster' || (f.typ === 'platz' && S.platz[id] && S.platz[id].typ === 'taster')) say('Taster: auf den runden Knopf drücken und halten.');
    if (f.typ !== 'quelle' && f.typ !== 'anzeige' && !(f.typ === 'platz' && !S.platz[id])) A.push(['Rundgang zu diesem Gerät', () => starteRundgang(id)]);
    if (A.length) zeigePop(e, A, f.name); }
  function zeigePop(e, A, titel) { const r = fl.getBoundingClientRect(); pop.innerHTML = '<b>' + esc(titel) + '</b>' + A.map((a, i) => '<button type="button" class="pill" data-i="' + i + '">' + esc(a[0]) + '</button>').join('');
    pop.hidden = false; const w = pop.offsetWidth, h = pop.offsetHeight; let x = e.clientX - r.left + 10, y = e.clientY - r.top + 10; if (x + w > r.width - 6) x = Math.max(6, e.clientX - r.left - w - 10); if (y + h > r.height - 6) y = Math.max(6, r.height - h - 6);
    pop.style.left = x + 'px'; pop.style.top = y + 'px'; pop.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const a = A[+b.dataset.i]; schliessePop(); a[1](); }; pop.querySelector('button').focus({ preventScroll: true }); }
  function schliessePop() { pop.hidden = true; }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) schliessePop(); });
  document.addEventListener('pointerdown', e => { if (!pop.hidden && !pop.contains(e.target) && !svg.contains(e.target)) schliessePop(); });

  /* ---------- Werkzeuge */
  root.querySelector('.b-ans').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.plan = b.dataset.v === 'plan'; root.querySelectorAll('.b-ans button').forEach(x => x.classList.toggle('on', x === b)); zeichne(); app.emit('ansicht', st.plan); };
  const pille = (id, k) => { const b = root.querySelector(id); b.onclick = () => { st[k] = !st[k]; b.classList.toggle('on', st[k]); b.setAttribute('aria-pressed', st[k]); if (k === 'rund') { st.rg = null; svg.querySelector('#g-rund').innerHTML = ''; say(st.rund ? 'Rundgang: Tipp ein Gerät an. Ein Punkt sucht den Weg vom Pluspol durch das Gerät zum Minuspol.' : ''); }
    if (k === 'kreis' && !st.kreis) svg.querySelector('#g-punkte').innerHTML = ''; app.emit(k, st[k]); }; };
  pille('#b-kreis', 'kreis'); pille('#b-rund', 'rund');
  root.querySelector('#b-undo').onclick = () => { if (!app.zurueck()) say('Nichts mehr zum Rückgängigmachen.'); };
  root.querySelector('#b-leer').onclick = () => { const b = M.BEREICHE.find(x => x.id === st.bereich);
    zeigePop({ clientX: root.querySelector('#b-leer').getBoundingClientRect().left, clientY: root.querySelector('#b-leer').getBoundingClientRect().bottom }, [[b ? 'Bereich ' + b.name + ' leeren' : 'Ganzes Brett leeren', () => leeren(b)], ['Lieber nicht', () => {}]], 'Wirklich leeren? Kabel und eingesetzte Teile kommen zurück in die Kiste.'); };
  function leeren(b) { const drin = id => { if (!b) return true; const f = M.FELD[id]; return f && f.b === b.id; };
    app.aendern(S => { S.kabel = S.kabel.filter(k => { const fa = KL[k.a].feld, fb = KL[k.b].feld; return !(drin(fa) || drin(fb)); });
      M.PLAETZE.forEach(p => { if (drin(p)) delete S.platz[p]; }); if (drin('sich')) S.sich = 'leer'; if (drin('pr')) S.pruef = null; if (drin('tm')) S.spule = null; }); say(b ? 'Bereich ' + b.name + ' ist leer.' : 'Das Brett ist leer.'); }
  root.querySelector('#b-auf').onclick = () => { app.aendern(S => { S.schmor = []; if (S.notaus) { S.notaus = false; } }); app.emit('aufgeraeumt'); say('Aufgeräumt. Die Zellen sitzen wieder im Kasten.'); };
  root.querySelector('#b-plaene').onclick = () => { const r = root.querySelector('#b-plaene').getBoundingClientRect(); const P = app.SP.plaene || [];
    const A = []; for (let i = 0; i < 3; i++) { A.push(['Platz ' + (i + 1) + ': merken' + (P[i] ? ' (überschreibt)' : ''), () => { app.SP.plaene = app.SP.plaene || []; app.SP.plaene[i] = { S: JSON.parse(JSON.stringify(app.S)), zeit: new Date().toLocaleString('de-DE', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) }; app.sichern(); say('Plan in Platz ' + (i + 1) + ' gemerkt.'); }]);
      if (P[i]) A.push(['Platz ' + (i + 1) + ' laden (' + P[i].zeit + ', ' + P[i].S.kabel.length + ' Kabel)', () => { app.aendern(S => { const Q = JSON.parse(JSON.stringify(P[i].S)); Object.keys(S).forEach(k => delete S[k]); Object.assign(S, Q); S.notaus = false; }); say('Plan aus Platz ' + (i + 1) + ' geladen.'); }]); }
    zeigePop({ clientX: r.left, clientY: r.bottom }, A, 'Pläne merken'); };

  /* ---------- Rundgang */
  function starteRundgang(feld) { const rg = M.rundgang(app.S, feld); const segs = [];
    rg.schritte.forEach((s, i) => { let g; if (s.e.kabel) { g = GEO['k:' + s.e.kabel]; const k = app.S.kabel.find(x => x.id === s.e.kabel); if (k && k.a !== s.von) g = umkehr(g); }
      else if (s.e.schiene) { const a = KL[s.von], b = KL[s.nach]; g = linie([[a.x, a.y], [b.x, b.y]]); } else if (s.e.feld || s.e.geraet) { const a = KL[s.von], b = KL[s.nach]; g = linie([[a.x, a.y], [b.x, b.y]]); }
      else { const a = KL[s.von], b = KL[s.nach]; g = linie([[a.x, a.y], [b.x, b.y]]); } segs.push({ g, art: s.art, s, i }); });
    const bis = rg.lucke < 0 ? segs.length : rg.lucke; st.rg = { segs, bis, rg, feld, s: 0, L: segs.slice(0, bis).reduce((a, x) => a + x.g.L, 0), fertig: false, t: 0 };
    say('Rundgang zu ' + M.FELD[feld].name + ': Der Punkt startet am Pluspol.'); app.emit('rundgang', { feld, ok: rg.ok }); }
  const umkehr = g => linie(g.pts.slice().reverse());
  function rundTick(dt) { const R = st.rg, gr = svg.querySelector('#g-rund'); if (!R || !gr) return; R.t += dt;
    if (!R.fertig) { R.s += dt * (RM ? 1e6 : 300); if (R.s >= R.L) { R.s = R.L; R.fertig = true; R.tEnde = R.t;
      if (R.rg.ok) say('Der Weg ist geschlossen: vom Pluspol durch ' + M.FELD[R.feld].name + ' zurück zum Minuspol.');
      else { const s = R.rg.schritte[R.rg.lucke]; say(R.rg.lucke >= 0 ? (s.art === 'luft' ? 'Hier geht es nicht weiter: An dieser Klemme fehlt eine Verbindung.' : 'Hier geht es nicht weiter: ' + lueckeName(s) + '.') : 'Im Kasten steckt keine Zelle.'); } } }
    let o = '', rest = R.s, kopf = null;
    for (let i = 0; i < R.bis; i++) { const g = R.segs[i].g; const d = Math.min(rest, g.L); if (d <= 0) break; const teil = []; for (let j = 0; j < g.pts.length && g.cum[j] <= d; j++) teil.push(g.pts[j]); teil.push(bei(g, d));
      o += '<path d="' + teil.map((p, k) => (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + '" stroke="' + K.orange + '" stroke-opacity="' + (R.fertig && R.rg.ok ? (0.35 + 0.35 * Math.max(0, Math.sin((R.t - R.tEnde) * 9)) * (R.t - R.tEnde < 1.2 ? 1 : 0)).toFixed(2) : '0.35') + '" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
      kopf = bei(g, d); rest -= g.L; }
    if (!kopf) { const a = KL['bat.a']; kopf = [a.x, a.y]; }
    if (R.fertig && !R.rg.ok && R.rg.lucke >= 0) { const s = R.rg.schritte[R.rg.lucke], a = KL[s.von], b = KL[s.nach], p = 1 + 0.5 * Math.abs(Math.sin(R.t * 4));
      o += '<circle cx="' + a.x + '" cy="' + a.y + '" r="' + (16 * p).toFixed(1) + '" fill="none" stroke="' + K.orange + '" stroke-width="4"/>';
      if (s.art === 'luft') o += '<path d="M' + a.x + ' ' + a.y + ' L' + b.x + ' ' + b.y + '" stroke="' + K.orange + '" stroke-width="2.5" stroke-dasharray="4 7" opacity=".7"/><circle cx="' + b.x + '" cy="' + b.y + '" r="' + (14 * p).toFixed(1) + '" fill="none" stroke="' + K.orange + '" stroke-width="3" opacity=".7"/>';
      o += T(a.x, a.y - 26, 'Hier geht es nicht weiter', 't15 rund-t', 'text-anchor="middle"'); }
    o += '<circle cx="' + kopf[0].toFixed(1) + '" cy="' + kopf[1].toFixed(1) + '" r="10" fill="' + K.orange + '"/><circle cx="' + kopf[0].toFixed(1) + '" cy="' + kopf[1].toFixed(1) + '" r="4" fill="#fff"/>';
    gr.innerHTML = o; if (R.fertig && R.t - R.tEnde > 9) { st.rg = null; gr.innerHTML = ''; } }
  function lueckeName(s) { if (s.e.kabel) return 'Dieses Kabel leitet nicht'; const f = M.FELD[s.e.feld]; if (!f) return 'eine Lücke';
    if (f.typ === 'lampe' || f.typ === 'kette') return app.S.lampe[f.id].kaputt ? f.name + ' ist durchgebrannt' : f.name + ' sitzt locker';
    if (f.typ === 'sich') return 'Im Sicherungshalter steckt keine Sicherung'; if (f.typ === 'pruef') return app.S.pruef ? 'Das Fundstück in der Lücke leitet nicht' : 'Die Lücke ist offen';
    if (f.typ === 'platz') return app.S.platz[f.id] ? (app.S.platz[f.id].typ === 'schalter' ? 'Der Schalter ' + f.kurz + ' ist offen' : 'Der Taster ' + f.kurz + ' ist nicht gedrückt') : 'Der Platz ' + f.kurz + ' ist leer';
    if (f.typ === 'taster') return f.name + ' ist nicht gedrückt'; if (f.typ === 'schalter') return f.name + ' ist offen'; if (f.typ === 'spule') return 'Im Türmagneten fehlt die Spule'; return f.name; }

  /* ---------- Kreislauf zeigen: wandernde Punkte (Konzept 0.2) */
  const tempo = I => { I = Math.abs(I); if (I < 1e-4) return [0, 1]; if (I <= 0.1) return [60 * I / 0.1, 1]; if (I <= 0.4) return [60, I / 0.1]; return [Math.min(360, 60 * Math.pow(I / 0.4, 0.6)), 4]; };
  function punkte(dt) { const g = svg.querySelector('#g-punkte'); if (!g) return; if (!st.kreis) return; const R = app.R, S = app.S; let o = '';
    const seg = (key, geo, I) => { if (!geo) return; const [v, dichte] = tempo(I); const gap = 22 / dichte; let ph = phase.get(key) || 0; if (!RM) ph = (ph + Math.sign(I) * v * dt) % gap; if (ph < 0) ph += gap; phase.set(key, ph);
      for (let s = ph; s < geo.L; s += gap) { const p = bei(geo, s); o += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.6"/>'; } };
    S.kabel.forEach(k => seg('k:' + k.id, GEO['k:' + k.id], k.bruch ? 0 : (R.kabel[k.id] || 0)));
    /* Felder: von a nach b positiv. Die Quelle treibt von b (Minus) innen nach a (Plus). */
    M.FELDER.forEach(f => { if (f.typ === 'anzeige') return; let I = R.feld[f.id] || 0; if (f.id === 'bat') I = -(R.Iq || 0); if (f.typ === 'platz' && !S.platz[f.id]) return; if (f.id === 'tm' && !S.spule) return; if (f.id === 'pr' && !S.pruef) return; if (f.id === 'sich' && S.sich !== 'ok') return; seg('f:' + f.id, GEO['f:' + f.id], I); });
    /* Schienen: Strom zwischen zwei Nachbarklemmen = Summe dessen, was links davon hineinfließt */
    ['so', 'su'].forEach(s => { const inj = new Array(M.SCHIENE.n).fill(0); S.kabel.forEach(k => { if (k.bruch) return; const I = R.kabel[k.id] || 0;
      if (k.a.startsWith(s + '.')) inj[+k.a.split('.')[1]] -= I; if (k.b.startsWith(s + '.')) inj[+k.b.split('.')[1]] += I; });
      let sum = 0; for (let i = 0; i + 1 < M.SCHIENE.n; i++) { sum += inj[i]; seg('s:' + s + i, GEO['s:' + s + i], sum); } });
    g.innerHTML = '<g fill="' + K.orange + '" fill-opacity=".85">' + o + '</g>'; }

  /* ---------- Bild pro Schritt: Lampen, Wärme, Hebel, Taster */
  function tick(dt) { t += dt;
    if (flug) { flug.t = Math.min(1, flug.t + dt / 0.45); const e = 1 - Math.pow(1 - flug.t, 3); vb.x = flug.von.x + (flug.ziel.x - flug.von.x) * e; vb.y = flug.von.y + (flug.ziel.y - flug.von.y) * e; vb.w = flug.von.w + (flug.ziel.w - flug.von.w) * e; passe(); if (flug.t >= 1) flug = null; }
    const S = app.S;
    [...M.LAMPEN, ...M.KETTE].forEach(id => { const h = app.anz.lampe[id]?.x || 0, b = svg.querySelector('#bl-' + id), gl = svg.querySelector('#gl-' + id), fa = svg.querySelector('#fa-' + id);
      if (gl) gl.setAttribute('opacity', cl((h - 0.12) / 0.7, 0, 1).toFixed(3)); if (b && !S.lampe[id].kaputt) b.setAttribute('fill', mix(K.glas, K.licht, cl(h * 1.1, 0, 1)));
      if (fa) fa.setAttribute('stroke', h < M.DUNKEL ? K.mech : h < M.GLIMMT ? K.orange : mix(K.licht, K.weiss, cl(h - 1, 0, 0.6))); });
    S.kabel.forEach(k => { const w = app.hitze[k.id] || 0, e = svg.querySelector('#ka-' + k.id), gg = svg.querySelector('#kg-' + k.id); if (!e || st.plan) return;
      e.setAttribute('stroke', w < 0.01 ? K.mech : w < 0.5 ? mix(K.mech, K.orange, w * 2) : mix(K.orange, K.licht, (w - 0.5) * 2)); if (gg) gg.setAttribute('stroke-opacity', (w * 0.45).toFixed(2)); });
    const bh = svg.querySelector('#bat-heiss'); if (bh) bh.setAttribute('opacity', cl(app.anz.waerme || 0, 0, 1).toFixed(2));
    M.PLAETZE.concat(['hs']).forEach(id => { const e = svg.querySelector('#hb-' + id); if (!e) return; const f = M.FELD[id], w = app.anz.hebel[id] ?? 0; e.setAttribute('transform', 'rotate(' + (-42 * w).toFixed(1) + ' ' + (f.x - 17) + ' ' + (PY(f) - 4) + ')');
      const tz = svg.querySelector('#sz-' + id); if (tz) { const s = M.zuIst(S, id) ? 'zu' : 'offen'; if (tz.textContent !== s) tz.textContent = s; } });
    const kh = svg.querySelector('#kl-h'); if (kh) { const r = app.R.klingel; kh.setAttribute('transform', r.laeutet && !RM ? 'rotate(' + (Math.sin(t * 60) * 14).toFixed(1) + ' ' + (M.FELD.kl.x + 4) + ' ' + (PY(M.FELD.kl) + 6) + ')' : ''); }
    const mr = svg.querySelector('#mo-rad'); if (mr) { const f = M.FELD.mo; mr.setAttribute('transform', 'rotate(' + ((app.anz.motorWinkel || 0) * 57.3 % 360).toFixed(1) + ' ' + f.x + ' ' + (PY(f) - 8) + ')'); }
    const rb = svg.querySelector('#riegel-b'); if (rb) rb.setAttribute('transform', 'translate(' + (-(app.anz.riegel || 0) * 14).toFixed(1) + ' 0)');
    const tt = svg.querySelector('#tuer-t'); if (tt) { const s = app.R.riegel.offen ? 'Tür offen' : 'Tür zu'; if (tt.textContent !== s) tt.textContent = s; }
    const w = svg.querySelector('#g-wahl'); if (w && st.wahl) w.setAttribute('r', (15 + 3 * Math.sin(t * 6)).toFixed(1));
    svg.querySelectorAll('.ziel').forEach(z => z.setAttribute('stroke-dashoffset', (-t * 30).toFixed(1)));
    punkte(dt); rundTick(dt); }
  zeichne();
  return { zeichne, tick, zeigeBereich, svg, st, starteRundgang, say, kisteZeichnen, passe, arm(id) { st.arm = id; kisteZeichnen(); ziele(); say(zielText(id)); }, pulsKlemmen(ids) { st.wahl = null; const g = svg.querySelector('#g-ziel'); if (g) g.innerHTML = ids.map(id => { const k = KL[id]; return '<circle class="ziel" cx="' + k.x + '" cy="' + k.y + '" r="20" fill="none" stroke="' + K.blau + '" stroke-width="4" stroke-dasharray="8 6"/>'; }).join(''); } };
}
