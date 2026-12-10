/* Polaroids für die offenen Umgebungen (Baumhaus, Hütte, Fundbüro-Insel).
   Je Ort hängt eine kurze Schnur mit Holzklammern, an jeder Klammer ein Polaroid mit genau einem Foto.
   Liegt das Foto vor, zeigt das Polaroid eine Miniatur; sonst ein ruhiges Platzhalterfeld mit dem Bildtitel.
   Antippen öffnet genau dieses Foto (HTML-Knopf über dem Polaroid: 44 px, Tastatur, Titel beim Zeigen).

   const P = polaroids(THREE, { orte: { ort: [x, y, z], … }, fotos: [{ ort, n, titel, datei }], basis: './',
                               labels: <div über dem Canvas>, oeffne: (ort, n) => …, gesehen: (ort, n) => bool,
                               farben: { schnur, klammer }, groesse: 0.24, richtung: { ort: Winkel um y } (optional, für Wände),
                               pfosten: { ort: true | Bodenhöhe } (optional, draußen: zwei Pfosten bis y = 0 bzw. bis zur Bodenhöhe) });
   Eine Ortsgruppe mit O.g.visible = false (z. B. im Nebel) blendet auch ihre Knöpfe aus; O.g.scale/position darf die Umgebung im Bildlauf setzen.
   scene.add(P.gruppe); im Bildlauf: P.update(t, dt, cam, W, H, { ruhig, wipp: ort => Ausschlag });
   P.markiere() nach dem Ansehen eines Fotos (frischt den Haken auf). P.zeige(false) blendet alles aus (z. B. im Wärmebild).
   Zeiger und Finger (empfohlen): Knöpfe per CSS mit pointer-events:none nur für die Tastatur lassen und im Canvas
   P.tippe(x, y, cam, canvas, szene) beim Antippen bzw. P.zeiger(x, y, …) beim Bewegen aufrufen: Strahl in die Szene, verdeckte Polaroids
   (hinter Wänden) zählen nicht, und Ziehen auf einem Polaroid dreht weiter die Kamera.
   Optional je Foto fokus: [x, y] (0…1) für den quadratischen Ausschnitt, ortName(ort) für die Ansage.
   Ein Foto mit -klein.jpg: einfach diese Datei als datei übergeben. Rahmen #fbfaf6, Klammer #c9a46e (abgestimmt mit Hütte und Insel). */

const TEX_W = 384, TEX_H = 468, RAND = 24, FOTO_H = 336; /* klassisches Polaroid: Foto quadratisch, unten breiter Rand */

function zeilen(g, text, x, y, maxB, lh, maxZ) {
  const w = text.split(' '); let z = '', n = 0;
  for (let i = 0; i < w.length; i++) {
    const t = z ? z + ' ' + w[i] : w[i];
    if (g.measureText(t).width > maxB && z) { g.fillText(z, x, y + n * lh); n++; z = w[i]; if (n >= maxZ - 1) { z = w.slice(i).join(' '); break; } }
    else z = t;
  }
  if (g.measureText(z).width > maxB) { while (z.length > 3 && g.measureText(z + '…').width > maxB) z = z.slice(0, -1); z += '…'; }
  g.fillText(z, x, y + n * lh);
}

function zeichne(cv, f, img, gesehen) {
  const g = cv.getContext('2d'); g.clearRect(0, 0, TEX_W, TEX_H);
  /* Papier mit leichtem Verlauf, Kante etwas dunkler */
  const pg = g.createLinearGradient(0, 0, 0, TEX_H); pg.addColorStop(0, '#fbfaf6'); pg.addColorStop(1, '#f1ebe3');
  g.fillStyle = pg; g.fillRect(0, 0, TEX_W, TEX_H); g.strokeStyle = 'rgba(63,60,56,.18)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, TEX_W - 3, TEX_H - 3);
  const fx = RAND, fy = RAND, fw = TEX_W - 2 * RAND, fh = FOTO_H;
  if (img) { /* quadratischer Ausschnitt, mittig oder nach f.fokus */
    const s = Math.max(fw / img.naturalWidth, fh / img.naturalHeight), sw = fw / s, sh = fh / s, fk = f.fokus || [0.5, 0.5];
    g.drawImage(img, (img.naturalWidth - sw) * fk[0], (img.naturalHeight - sh) * fk[1], sw, sh, fx, fy, fw, fh);
  } else {
    const gr = g.createLinearGradient(0, fy, 0, fy + fh); gr.addColorStop(0, '#dfe8ef'); gr.addColorStop(1, '#f1ebe3');
    g.fillStyle = gr; g.fillRect(fx, fy, fw, fh);
    g.fillStyle = '#77716a'; g.font = '700 23px Figtree, system-ui, sans-serif'; g.textAlign = 'center';
    zeilen(g, f.titel, TEX_W / 2, fy + fh / 2 - 12, fw - 36, 29, 3);
    g.font = '600 18px Figtree, system-ui, sans-serif'; g.fillStyle = '#9a948c'; g.fillText('Foto folgt', TEX_W / 2, fy + fh - 21);
  }
  /* leichter Glanz über dem Foto */
  const gl = g.createLinearGradient(fx, fy, fx + fw, fy + fh); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(.45, 'rgba(255,255,255,0)');
  g.fillStyle = gl; g.fillRect(fx, fy, fw, fh);
  g.strokeStyle = 'rgba(63,60,56,.25)'; g.lineWidth = 1.5; g.strokeRect(fx + .75, fy + .75, fw - 1.5, fh - 1.5);
  /* Bildtitel auf dem breiten Rand, groß und fett, höchstens zwei Zeilen */
  g.fillStyle = '#3f3c38'; g.font = '800 27px Figtree, system-ui, sans-serif'; g.textAlign = 'center';
  zeilen(g, f.titel, TEX_W / 2 - (gesehen ? 16 : 0), fy + fh + 44, fw - (gesehen ? 44 : 8), 31, 2);
  if (gesehen) { /* grüner Haken unten rechts: angesehen */
    g.strokeStyle = '#2f8a4a'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(TEX_W - 51, TEX_H - 39); g.lineTo(TEX_W - 40, TEX_H - 28); g.lineTo(TEX_W - 22, TEX_H - 51); g.stroke();
  }
}

export function polaroids(THREE, o) {
  const groesse = o.groesse || 0.24, hoch = groesse * TEX_H / TEX_W, abst = groesse * 1.18, k = groesse / 0.24; /* k: Kleinteile wachsen mit */
  const schnurF = o.farben?.schnur ?? 0x8a6a4a, klammerF = o.farben?.klammer ?? 0xc9a46e;
  const gruppe = new THREE.Group(); gruppe.name = 'polaroids';
  const labels = o.labels, tip = document.createElement('div'); tip.className = 'tip'; labels?.appendChild(tip); let tipE = null;
  const orte = {}, alle = [], bilder = [];
  const schnurM = new THREE.MeshBasicMaterial({ color: schnurF }), klM = new THREE.MeshLambertMaterial({ color: klammerF }), pfM = new THREE.MeshLambertMaterial({ color: o.farben?.pfosten ?? 0x8a6a4a });
  const gBild = new THREE.PlaneGeometry(groesse, hoch), gKl = new THREE.BoxGeometry(0.018 * k, 0.06 * k, 0.016 * k), gNagel = new THREE.SphereGeometry(0.012 * k, 8, 6);
  const ges = e => !!o.gesehen?.(e.f.ort, e.f.n);
  const ansage = e => 'Foto: ' + e.f.titel + (o.ortName ? ', ' + o.ortName(e.ort) : '') + (e.ges ? ', angesehen' : '');
  const tipAn = e => { tipE = e; tip.textContent = e.f.titel; tip.classList.add('an'); tipSetzen(); };
  const tipAus = e => { if (tipE === e) { tipE = null; tip.classList.remove('an'); } };
  const tipSetzen = () => { if (!tipE?.el) return; const b = tipE.el; tip.style.left = b.style.left; tip.style.top = (parseFloat(b.style.top) - (parseFloat(b.style.height) || 44) / 2) + 'px'; };
  Object.entries(o.orte).forEach(([ort, pos]) => {
    const liste = o.fotos.filter(f => f.ort === ort); if (!liste.length) return;
    const g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2]); gruppe.add(g);
    const pfo = o.pfosten?.[ort]; const breit = (liste.length - 1) * abst + groesse * (pfo || pfo === 0 ? 1.35 : 0.7); /* mit Pfosten: Platz neben dem Foto */
    /* Schnur mit kleinem Durchhang zwischen zwei Nägeln */
    const pkt = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pkt.push(new THREE.Vector3(-breit / 2 + u * breit, -Math.sin(u * Math.PI) * 0.03 * k, 0)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pkt), 24, 0.004 * k, 4), schnurM));
    [-1, 1].forEach(s => { const n = new THREE.Mesh(gNagel, klM); n.position.x = s * breit / 2; g.add(n);
      /* draußen: zwei Pfosten von den Nägeln bis zum Boden (Boden bei Welt-y = 0 oder bei der angegebenen Höhe) */
      if (pfo || pfo === 0) { const boden = typeof pfo === 'number' ? pfo : 0, h = pos[1] - boden + 0.06 * k, p = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * k, 0.036 * k, h, 7), pfM); p.position.set(s * (breit / 2 + 0.03 * k), 0.06 * k - h / 2, -0.03 * k); p.castShadow = true; g.add(p); } });
    const eintraege = liste.map((f, i) => {
      const x = -((liste.length - 1) * abst) / 2 + i * abst, u = (x + breit / 2) / breit, y0 = -Math.sin(u * Math.PI) * 0.03 * k;
      const haenger = new THREE.Group(); haenger.position.set(x, y0, 0.006 * k); g.add(haenger);
      const kl = new THREE.Mesh(gKl, klM); kl.position.y = -0.012 * k; haenger.add(kl);
      const cv = document.createElement('canvas'); cv.width = TEX_W; cv.height = TEX_H;
      const tex = new THREE.CanvasTexture(cv); if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const bild = new THREE.Mesh(gBild, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
      bild.position.y = -0.03 * k - hoch / 2; bild.rotation.z = (i % 2 ? 1 : -1) * 0.04; haenger.add(bild);
      const e = { f, ort, haenger, bild, cv, tex, img: null, ph: Math.random() * 6, el: null, hover: 0, h: 0, ges: false, st: {} };
      bild.userData.polaroid = e; kl.userData.polaroid = e; bilder.push(bild, kl);
      const neu = () => { e.ges = ges(e); zeichne(cv, f, e.img, e.ges); tex.needsUpdate = true; if (e.el) e.el.setAttribute('aria-label', ansage(e)); };
      e.neu = neu;
      const im = new Image(); im.onload = () => { e.img = im; neu(); o.geaendert?.(); }; im.onerror = () => {}; im.src = (o.basis || '') + f.datei;
      if (labels) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'fp pol';
        b.onclick = () => o.oeffne(f.ort, f.n);
        b.onpointerenter = b.onfocus = () => { e.hover = 1; o.geaendert?.(); tipAn(e); };
        b.onpointerleave = b.onblur = () => { e.hover = 0; o.geaendert?.(); tipAus(e); };
        labels.appendChild(b); e.el = b;
      }
      neu(); alle.push(e); return e;
    });
    orte[ort] = { g, eintraege };
  });
  const _w = new THREE.Vector3(), _v = new THREE.Vector3(), _r = new THREE.Vector3(), ray = new THREE.Raycaster(), _n = new THREE.Vector2();
  const sichtbar = ob => { for (let x = ob; x; x = x.parent) if (!x.visible) return false; return true; };
  const setz = (e, k2, v) => { if (e.st[k2] !== v) { e.st[k2] = v; if (k2 === 'display') e.el.style.display = v; else e.el.style[k2] = v; } };
  /* Strahl von der Kamera: erstes sichtbares Ding. Ist es ein Polaroid, kommt es zurück, sonst null (z. B. hinter einer Wand). */
  function treffer(cx, cy, cam, canvas, szene) {
    if (!gruppe.visible) return null; const r = canvas.getBoundingClientRect(); _n.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
    ray.setFromCamera(_n, cam); ray.camera = cam;
    const hs = ray.intersectObjects(szene ? [szene] : bilder, true);
    for (const h of hs) { if (!sichtbar(h.object) || h.object.isSprite) continue; if (h.object.material?.transparent && h.object.material.opacity < 0.5) continue; return h.object.userData.polaroid || null; }
    return null; }
  let unter = null;
  return {
    gruppe, orte, alle,
    zeige(an) { gruppe.visible = an; alle.forEach(e => { if (e.el) e.el.hidden = !an; }); if (!an) { tipE = null; tip.classList.remove('an'); } o.geaendert?.(); },
    markiere() { let n = 0; alle.forEach(e => { if (ges(e) !== e.ges) { e.neu(); n++; } }); if (n) o.geaendert?.(); },
    /* Antippen im Canvas: true, wenn ein Polaroid getroffen und geöffnet wurde */
    tippe(cx, cy, cam, canvas, szene) { const e = treffer(cx, cy, cam, canvas, szene); if (!e) return false; o.oeffne(e.f.ort, e.f.n); return true; },
    /* Zeiger über dem Canvas: hebt das Polaroid an und zeigt den Titel; gibt das Polaroid oder null zurück */
    zeiger(cx, cy, cam, canvas, szene) { const e = cx === null ? null : treffer(cx, cy, cam, canvas, szene);
      if (e !== unter) { if (unter) { unter.hover = 0; tipAus(unter); } unter = e; if (e) { e.hover = 1; tipAn(e); } o.geaendert?.(); } return e; },
    update(t, dt, cam, W, H, opt = {}) { /* gibt true zurück, solange ein Polaroid sich hebt oder senkt */
      let lauf = false;
      Object.entries(orte).forEach(([ort, O]) => {
        if (!O.g.visible || !gruppe.visible) { O.eintraege.forEach(e => { if (e.el) setz(e, 'display', 'none'); }); return; }
        O.g.getWorldPosition(_w); const d = _w.distanceTo(cam.position);
        const fest = o.richtung?.[ort]; /* an einer Wand: feste Blickrichtung (Winkel um y), sonst zur Kamera gedreht */
        O.g.rotation.y = fest ?? Math.atan2(cam.position.x - _w.x, cam.position.z - _w.z);
        const amp = opt.ruhig ? 0 : (opt.wipp?.(ort) ?? (d < 10 ? 0.07 : 0.025));
        /* Mittelpunkte auf dem Schirm (für die Knopfbreite: nie über die Mitte zum Nachbarn hinaus) */
        O.eintraege.forEach(e => { e.bild.getWorldPosition(_v); _v.project(cam); e.px = (_v.x + 1) / 2 * W; e.py = (1 - _v.y) / 2 * H; e.pz = _v.z; e.vis = _v.z < 1 && Math.abs(_v.x) < 1.02 && Math.abs(_v.y) < 1.02 && d < (opt.weit ?? 16); });
        O.eintraege.forEach((e, i) => {
          if (opt.ruhig) e.h = e.hover; else { e.h += (e.hover - e.h) * Math.min(1, dt * 10); if (Math.abs(e.hover - e.h) > 0.01) lauf = true; } /* Zeigen hebt das Polaroid leicht an und dreht es gerade */
          e.haenger.rotation.z = Math.sin(t * 1.9 + e.ph) * amp * (1 - e.h);
          e.haenger.position.z = (0.006 + e.h * 0.05) * k; e.haenger.scale.setScalar(1 + e.h * 0.1);
          if (!e.el) return;
          /* Knopf = Umriss des Polaroids auf dem Schirm (vier Ecken); ganz schräg gesehen: kein Knopf */
          let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
          if (e.vis) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { _r.set(a * groesse / 2, b * hoch / 2, 0); e.bild.localToWorld(_r).project(cam);
            const sx = (_r.x + 1) / 2 * W, sy = (1 - _r.y) / 2 * H; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
          let bw = x1 - x0, bh = y1 - y0; const vis = e.vis && bw > 6;
          setz(e, 'display', vis ? '' : 'none'); if (!vis) return;
          /* klein gesehen: auf 44 px vergrößern, aber nie über die halbe Strecke zum Nachbarn */
          const nb = [O.eintraege[i - 1], O.eintraege[i + 1]].filter(Boolean).map(n => Math.abs(n.px - e.px));
          const maxW = nb.length ? Math.min(...nb) : 1e9; bw = Math.max(bw, Math.min(44, maxW)); bh = Math.max(bh, 44);
          setz(e, 'left', e.px.toFixed(0) + 'px'); setz(e, 'top', e.py.toFixed(0) + 'px'); setz(e, 'width', bw.toFixed(0) + 'px'); setz(e, 'height', bh.toFixed(0) + 'px');
          setz(e, 'margin', (-bh / 2).toFixed(0) + 'px 0 0 ' + (-bw / 2).toFixed(0) + 'px'); setz(e, 'zIndex', String(Math.round((1 - e.pz) * 1e4)));
        });
      });
      if (tipE) tipSetzen();
      return lauf;
    }
  };
}

/* Für Bildkarten außerhalb einer Schnur (z. B. Sprites im All): Polaroid auf ein Canvas zeichnen. */
export function polaroidCanvas(f, img, gesehen) { const cv = document.createElement('canvas'); cv.width = TEX_W; cv.height = TEX_H; zeichne(cv, f, img, gesehen); return cv; }
export const POLAROID_SEITE = TEX_H / TEX_W;
