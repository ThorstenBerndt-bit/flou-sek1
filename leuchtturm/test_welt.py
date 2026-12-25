"""Browsertest für den Leuchtturm in der Gewitternacht (Playwright, Chrome).

Aufruf:  python3 leuchtturm/test_welt.py            (prüft leuchtturm/ im Repo)
         python3 leuchtturm/test_welt.py --app      (prüft die Kopie in app/leuchtturm/)
         python3 leuchtturm/test_welt.py --shots    (zusätzlich Bildschirmfotos nach /home/user/sek1/shots/)

Geprüft wird bei 1280×800 und 390×844:
- keine Konsolenfehler, kein waagerechtes Überlaufen
- Schrift in der Szene mindestens 10 px, im Blatt mindestens 13 px, [hidden] bleibt verborgen
- Ruhe durch weniger gleichzeitig: eine Schrift, ein Zurück-Knopf, das Labor wartet eingeklappt, solange die Vermutung fehlt
- Ökosystem-Treue: Farbwerte nur als :root-Tokens (orientierung.css, index.html), keine backdrop-filter, Knöpfe als Pillen mit Radius 30px in Figtree 700/800,
  Rahmen nur in Token-Farben
- Start (Orientierung, ../stadt/orientierung.js): stiller Kameraflug, „Überspringen“, Titelkarte mit „Los geht's“, erst danach Flou (höchstens zwei Sätze),
  beim Neuladen wieder Flug und Karte, aber keine Begrüßung
- Ortsleiste nummeriert mit Stand je Abschnitt, erreicht jeden Ort, „Totale“ führt zurück; Zeile „Abschnitt … · Als Nächstes …“
- Flou spricht beim Ankommen (Vermutung), „Hinführen“ fährt hin und lässt das Bedienelement aufleuchten, Dreischritt, nur der aktuelle Auftrag offen
- „Flou fragen“ gibt einen Tipp, Zuklappen und Wieder-Öffnen; in jeder Nahansicht verdeckt die offene Blase keine Griffe, kein Messgerät,
  keine Leisten und nicht die Mitte der Ansicht
- Messgerät mit Bedeutungssatz, Wert gleichzeitig in der Szene, Messleitungen, Tabelle
- Handy: Schublade zu / halb / voll, die Szene behält mindestens die halbe Höhe, Flou und Pfeilknöpfe sitzen über der Schublade
- alle neun Aufträge einmal per Skript durchgespielt (Desktop)
Szenenklicks (Griffe) werden über window.__lt.AKT ausgelöst, alles andere über das Seitenblatt.
"""
import functools, http.server, json, socketserver, sys, tempfile, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
APP = REPO / 'app'
QUELLE = APP / 'leuchtturm' if '--app' in sys.argv else REPO / 'leuchtturm'
SHOTS = Path('/home/user/sek1/shots') if '--shots' in sys.argv else None
CHROME = '/usr/bin/google-chrome'
KEY = 'sek1-leuchtturm'

fehler = []
def pruef(ok, text):
    print(('  ok   ' if ok else '  FEHL ') + text)
    if not ok: fehler.append(text)

def server():
    w = Path(tempfile.mkdtemp(prefix='leuchtturm-'))
    for e in APP.iterdir():
        if e.name not in ('leuchtturm', 'stadt'): (w / e.name).symlink_to(e)
    (w / 'leuchtturm').symlink_to(QUELLE)
    (w / 'stadt').symlink_to(APP / 'stadt' if '--app' in sys.argv else REPO / 'stadt')   # stadt/orientierung.js
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(w)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, 'http://127.0.0.1:%d/leuchtturm/index.html' % s.server_address[1]

def foto(pg, name):
    if SHOTS:
        SHOTS.mkdir(parents=True, exist_ok=True); pg.screenshot(path=str(SHOTS / (name + '.png')))

def ruhig(pg, extra=300):
    pg.wait_for_function('window.__lt && __lt.ruhig', timeout=60000); pg.wait_for_timeout(extra)

LAYOUT_JS = r"""() => {
  const r = { over: document.documentElement.scrollWidth - innerWidth, klein: [], blatt: [], hiddenSichtbar: [] };
  const sicht = el => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05 && b.width > 0 && b.height > 0; };
  for (const el of document.querySelectorAll('#labels *')) { if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue; if (!sicht(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 10) r.klein.push(el.className + ':' + fs); }
  for (const el of document.querySelectorAll('#ui *, #or-zeile *, #or-flou *, #or-start *, #bar *, #zustand *, #foto *')) { if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue; if (!sicht(el)) continue;
    if (el.closest('svg')) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 13 && !el.closest('#zustand')) r.blatt.push((el.id || el.className || el.tagName) + ':' + fs + ':' + el.textContent.trim().slice(0, 30));
    if (fs < 12 && el.closest('#zustand')) r.blatt.push('zustand:' + fs); }
  for (const el of document.querySelectorAll('[hidden]')) if (getComputedStyle(el).display !== 'none') r.hiddenSichtbar.push(el.id || el.className);
  r.svg = []; for (const t of document.querySelectorAll('#ui svg text')) { if (!sicht(t)) continue; const h = t.getBoundingClientRect().height; if (h && h < 10) r.svg.push(t.textContent + ':' + h.toFixed(1)); }
  return r; }"""

RUHE_JS = r"""() => {
  const sicht = el => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const els = [...document.querySelectorAll('#ui *, #or-zeile *, #bar *, #or-flou *, #zustand *')].filter(e => !e.closest('svg') && sicht(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  const schriften = [...new Set(els.map(e => getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim()))].filter(f => f !== 'Figtree');
  const bunt = c => { const m = c.match(/\d+(\.\d+)?/g); if (!m) return false; const [r, g, b] = m.map(Number); return Math.max(r, g, b) - Math.min(r, g, b) > 40; };
  const rahmen = [...document.querySelectorAll('#ui *, #zustand')].filter(e => sicht(e) && !e.closest('svg') && !e.classList.contains('or-leuchten') && parseFloat(getComputedStyle(e).borderTopWidth) > 0 && bunt(getComputedStyle(e).borderTopColor)).map(e => e.className);
  const zurueck = [...document.querySelectorAll('#ui a, #ui button')].filter(e => sicht(e) && /Zurück|← /.test(e.textContent)).length;
  return { schriften, rahmen, zurueck, wartet: document.querySelector('#st').classList.contains('or-wartet') };
}"""

def ruhe(pg, wo, vermutung_offen=None):
    r = pg.evaluate(RUHE_JS)
    pruef(not r['schriften'], wo + ': eine Schrift ' + str(r['schriften'][:3]))
    oeko(pg, wo)
    pruef(r['zurueck'] == 1, wo + ': genau ein Zurück-Knopf (%d)' % r['zurueck'])
    if vermutung_offen is not None: pruef(r['wartet'] == vermutung_offen, wo + ': Labor wartet eingeklappt, solange die Vermutung fehlt')

# ---------- Ökosystem-Treue (Thorsten 14.12.2026 spät: nur vorhandene Tokens und Bausteine) ----------
import re as _re
_FARBE = _re.compile(r'#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|:\s*(?:white|black|red|green|blue|yellow|orange|gray|grey|purple)\b')
def oeko_statisch(dateien):
    """Farbwerte nur in :root (Tokens), keine Glas-/Blur-Leisten. Geprüft werden <style> der index.html und orientierung.css."""
    for f in dateien:
        t = f.read_text(encoding='utf-8')
        if f.suffix == '.html': t = ''.join(_re.findall(r'<style>(.*?)</style>', t, _re.S))
        t = _re.sub(r'/\*.*?\*/', '', t, flags=_re.S); t = _re.sub(r':root\{[^}]*\}', '', t)
        farben = sorted(set(m.group(0) for m in _FARBE.finditer(t)))
        pruef(not farben, '%s/%s: Farbwerte nur als Tokens aus :root %s' % (f.parent.name, f.name, farben[:5]))
        pruef('backdrop-filter' not in t, '%s/%s: keine Glas-/Blur-Leisten (backdrop-filter)' % (f.parent.name, f.name))

OEKO_JS = r"""() => {
  const sicht = el => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const knoepfe = [...document.querySelectorAll('.btn, .pill, .or-hin, .or-fragen, .or-los, .or-skip, .or-b-zu, .zur, .zur2')].filter(sicht);
  const eckig = knoepfe.filter(b => getComputedStyle(b).borderTopLeftRadius !== '30px').map(b => (b.id || b.className) + ':' + getComputedStyle(b).borderTopLeftRadius);
  const duenn = knoepfe.filter(b => +getComputedStyle(b).fontWeight < 700).map(b => (b.id || b.className) + ':' + getComputedStyle(b).fontWeight);
  const probe = document.createElement('i'); document.body.appendChild(probe);
  const tok = ['--bg', '--bg2', '--bg3', '--ink', '--ink2', '--line', '--blue', '--lila', '--sun', '--acc', '--acc-ink', '--lcd', '--lcd-ink'].map(v => { probe.style.color = 'var(' + v + ')'; return getComputedStyle(probe).color.match(/\d+/g).slice(0, 3).join(','); });
  probe.remove();
  const rahmen = [...document.querySelectorAll('#ui *, #or-zeile, #or-flou *, #bar *')].filter(e => sicht(e) && !e.closest('svg') && parseFloat(getComputedStyle(e).borderTopWidth) > 0)
    .filter(e => { const m = getComputedStyle(e).borderTopColor.match(/[\d.]+/g); return m && (m.length < 4 || +m[3] > 0) && !tok.includes(m.slice(0, 3).join(',')); }).map(e => e.className + ':' + getComputedStyle(e).borderTopColor);
  return { eckig, duenn, rahmen };
}"""
def oeko(pg, wo):
    r = pg.evaluate(OEKO_JS)
    pruef(not r['eckig'], wo + ': Knöpfe als Pillen mit Radius 30px ' + str(r['eckig'][:4]))
    pruef(not r['duenn'], wo + ': Knöpfe in Figtree 700/800 ' + str(r['duenn'][:4]))
    pruef(not r['rahmen'], wo + ': Rahmen nur in Token-Farben ' + str(r['rahmen'][:4]))

def layout(pg, wo):
    r = pg.evaluate(LAYOUT_JS)
    pruef(r['over'] <= 0, wo + ': kein waagerechtes Überlaufen (%d px)' % r['over'])
    pruef(not r['klein'], wo + ': Szenentext ≥ 10 px ' + str(r['klein'][:3]))
    pruef(not r['blatt'], wo + ': Blatttext ≥ 13 px ' + str(r['blatt'][:4]))
    pruef(not r['hiddenSichtbar'], wo + ': [hidden] bleibt verborgen ' + str(r['hiddenSichtbar'][:4]))
    pruef(not r['svg'], wo + ': Diagrammschrift ≥ 10 px ' + str(r['svg'][:3]))

# ---------- Bedienung ----------
def ev(pg, js, arg=None):
    return pg.evaluate(js, arg) if arg is not None else pg.evaluate(js)

def vermutung(pg):
    """Falls die Vermutung im Blatt offen ist: erste Antwort wählen.
    In SwiftShader kommen Bilder langsam; das Blatt scrollt die Vermutung weich in die Mitte, ein Zeigerklick kann dabei danebengehen.
    Deshalb wartet der Test großzügig und klickt die Antwort im Seitenkontext an."""
    try: pg.wait_for_selector('#st .or-verm .fq-o', state='attached', timeout=8000)
    except Exception: return False
    ev(pg, "() => document.querySelector('#st .or-verm .fq-o')?.click()"); pg.wait_for_timeout(300)
    return ev(pg, "() => !document.querySelector('#st .or-verm')")

def dialog_zu(pg):
    """Es gibt keine Flou-Dialoge mehr über der Szene (die Vermutung steht im Blatt)."""
    pass

def antworten(pg, runden=6):
    """Alle offenen Erklärfragen im Blatt richtig beantworten (richtige Antwort trägt data-i = 0)."""
    neu = False
    for _ in range(runden):
        offen = pg.locator('#st .or-auftrag:not(.or-zu) .fq:not(:has(.fq-o.r))')
        if not offen.count():
            if neu: return
            ort = ev(pg, '() => __lt.Z.ansicht')   # Blatt neu aufbauen: Folgefragen erscheinen erst dann
            if ort in ('blitz', 'feuer', 'haus'): oeffne(pg, ort)
            neu = True; continue
        neu = False; offen.first.locator('.fq-o[data-i="0"]').click(); pg.wait_for_timeout(250); dialog_zu(pg)

def oeffne(pg, k):
    ev(pg, 'k => __lt.oeffne(k)', k); pg.wait_for_timeout(500); dialog_zu(pg)

def bedien(pg, ort):
    """Erste Bedienung an einem Ort: Vermutung abgeben."""
    ev(pg, 'k => __lt.A.bedien(k, () => {})', ort); vermutung(pg); dialog_zu(pg)

def erl(pg, k):
    return bool(ev(pg, 'k => !!__lt.SP.erl[k]', k))

def klick(pg, sel):
    pg.locator(sel).first.click(); pg.wait_for_timeout(200)

def knopf(pg, text):
    pg.locator('#st button', has_text=text).first.click(); pg.wait_for_timeout(200)

# ---------- Aufträge ----------
def teil1(pg):
    oeffne(pg, 'blitz'); bedien(pg, 'blitz')
    ev(pg, '() => __lt.AKT.aufwind(1)'); pg.wait_for_function('__lt.Z.blitz.q >= 0.62', timeout=30000); ev(pg, '() => __lt.AKT.aufwind(0)')
    oeffne(pg, 'blitz'); antworten(pg); pruef(erl(pg, 'laden'), 'Auftrag 1 Ladung trennen erledigt')
    ev(pg, '() => __lt.AKT.aufwind(1)'); pg.wait_for_function('__lt.Z.blitz.einschlag > 0', timeout=30000); ev(pg, '() => __lt.AKT.aufwind(0)')
    pg.wait_for_timeout(1500); dialog_zu(pg); oeffne(pg, 'blitz')
    knopf(pg, 'Zeitlupe'); pg.wait_for_function('!__lt.Z.blitz.zeitlupe', timeout=30000); pg.wait_for_timeout(500); dialog_zu(pg)
    oeffne(pg, 'blitz'); antworten(pg); pruef(erl(pg, 'einschlag'), 'Auftrag 2 Einschlag erledigt')
    knopf(pg, 'Auflösen')
    for s in ev(pg, '() => __lt.M.SPANNUNGEN'):
        klick(pg, '#st [data-q="%s"]' % s['id']); klick(pg, '#st [data-w="%s"]' % s['wert'])
    antworten(pg); pruef(erl(pg, 'groesse'), 'Auftrag 3 Größenordnungen erledigt')

def teil2(pg):
    oeffne(pg, 'feuer'); bedien(pg, 'feuer')
    knopf(pg, 'Ein'); dialog_zu(pg)
    for k in ['elektronen', 'energie']: ev(pg, 'k => __lt.AKT.sicht(k, true)', k); pg.wait_for_timeout(300)
    oeffne(pg, 'feuer'); antworten(pg); pruef(erl(pg, 'schnell'), 'Auftrag 4 Elektronen und Energie erledigt')
    knopf(pg, 'V · Spannung')
    for p in ['AD', 'BC', 'AB', 'CD']: klick(pg, '#st [data-p="%s"]' % p)
    antworten(pg); pruef(erl(pg, 'spannung'), 'Auftrag 5 Spannung messen erledigt')
    ev(pg, '() => __lt.AKT.querschnitt(4)'); oeffne(pg, 'feuer'); knopf(pg, 'V · Spannung'); klick(pg, '#st [data-p="BC"]')
    antworten(pg); pruef(erl(pg, 'kabel'), 'Auftrag 6 Kabel erledigt')

def teil3(pg):
    oeffne(pg, 'haus'); bedien(pg, 'haus'); ev(pg, "() => __lt.BLATT.haus.springe('knoten')"); pg.wait_for_timeout(300)
    for g in ['lampe', 'kuehl', 'funk']:
        if ev(pg, 'g => !__lt.Z.haus.an.has(g)', g): klick(pg, '#st [data-g="%s"]' % g)
    knopf(pg, 'A · el. Stromstärke')
    for s in ['zu', 'lampe', 'kuehl', 'funk']: klick(pg, '#st [data-s="%s"]' % s)
    antworten(pg); pruef(erl(pg, 'knoten'), 'Auftrag 7 Knotenregel erledigt')
    ev(pg, "() => __lt.BLATT.haus.springe('kennlinie')"); pg.wait_for_timeout(300)
    for k in ['U', 'I', 'R']: klick(pg, '#st [data-b="%s"]' % k)
    for p in ['Drahtwendel', 'Reservelampe']:
        knopf(pg, p)
        for u in [2, 6, 10, 14, 18]:
            ev(pg, 'u => __lt.AKT.netzU(u)', u); knopf(pg, 'Messpunkt in die Tabelle')
    antworten(pg)
    f = pg.locator('#st .zf:not(.ok)').first; f.locator('input').fill('0,75'); f.locator('button').click(); pg.wait_for_timeout(300)
    pruef(erl(pg, 'kennlinie'), 'Auftrag 8 Kennlinie erledigt')
    ev(pg, "() => __lt.BLATT.haus.springe('notstrom')"); pg.wait_for_timeout(300)
    knopf(pg, 'Festlandkabel fällt aus')
    for g in ['lampe', 'funk', 'kuehl']:
        if ev(pg, 'g => !__lt.Z.not.has(g)', g): klick(pg, '#st [data-g="%s"]' % g)
    knopf(pg, 'Plan festhalten'); knopf(pg, 'Vier Sichtweisen zeigen')
    pruef(erl(pg, 'notstrom'), 'Auftrag 9 Notstrom erledigt')

# ---------- Verschieben (Pan) ----------
ZIEL = '() => __lt.ctl.target.toArray()'
def weg(a, b): return sum((x - y) ** 2 for x, y in zip(a, b)) ** 0.5
def verschieben(pg, tag, mobil):
    pg.locator('#p-feuer').click(); pg.wait_for_timeout(300); dialog_zu(pg); ruhig(pg, 300)
    t0 = ev(pg, ZIEL)
    if mobil:
        b = pg.locator('#pan [data-d="r"]'); bb = b.bounding_box()
        pruef(b.is_visible() and bb['width'] >= 44 and bb['height'] >= 44, tag + ': Pfeilknöpfe sichtbar, mindestens 44 px')
        b.tap(); pg.wait_for_timeout(300); t1 = ev(pg, ZIEL)
        pruef(weg(t0, t1) > 0.2, tag + ': Pfeilknopf verschiebt die Ansicht (%.2f m)' % weg(t0, t1))
    else:
        pruef(not pg.locator('#pan').is_visible(), tag + ': keine Pfeilknöpfe am Desktop')
        pg.evaluate('() => document.activeElement && document.activeElement.blur()')
        pg.keyboard.down('ArrowRight'); pg.wait_for_timeout(500); pg.keyboard.up('ArrowRight'); t1 = ev(pg, ZIEL)
        pruef(weg(t0, t1) > 0.3, tag + ': Pfeiltaste verschiebt die Ansicht (%.2f m)' % weg(t0, t1))
        pg.keyboard.down('w'); pg.wait_for_timeout(400); pg.keyboard.up('w'); t2 = ev(pg, ZIEL)
        pruef(t2[1] - t1[1] > 0.2, tag + ': W verschiebt nach oben (%.2f m)' % (t2[1] - t1[1]))
        w, h = 1280, 800; pg.mouse.move(w * 0.7, h * 0.5); pg.mouse.down(button='right'); pg.mouse.move(w * 0.6, h * 0.5, steps=8); pg.mouse.up(button='right'); pg.wait_for_timeout(400)
        t3 = ev(pg, ZIEL); pruef(weg(t2, t3) > 0.2, tag + ': rechte Maustaste verschiebt die Ansicht (%.2f m)' % weg(t2, t3))
    # Grenzen: weit schieben, Ziel bleibt im Rahmen, Kamera über Wasser
    for k in ['feuer', 'totale']:
        if k == 'totale': pg.locator('#p-totale').click(); pg.wait_for_timeout(300); ruhig(pg, 200)
        ev(pg, """() => { for (let i = 0; i < 40; i++) __lt.panBy(0.5, -0.5); }"""); pg.wait_for_timeout(300)
        r = ev(pg, """() => { const t = __lt.ctl.target, b = __lt.panBasis, R = __lt.PAN_R[__lt.Z.ansicht];
          return [Math.hypot(t.x - b.x, t.z - b.z), Math.abs(t.y - b.y), R[0], R[1], __lt.cam.position.y]; }""")
        pruef(r[0] <= r[2] + 0.01 and r[1] <= r[3] + 0.01 and r[4] > 2, tag + ': Grenzen beim Verschieben (%s): %.1f/%.1f m, Kamera %.1f m hoch' % (k, r[0], r[1], r[4]))
    pg.locator('#p-totale').click(); pg.wait_for_timeout(300); ruhig(pg, 300)
    d = ev(pg, '() => { const b = __lt.A && window.__rahmen.blick("totale")[1]; const t = __lt.ctl.target.toArray(); return Math.hypot(t[0]-b[0], t[1]-b[1], t[2]-b[2]); }')
    pruef(d < 0.5, tag + ': „Totale“ setzt das Verschieben zurück (%.2f m)' % d)

def bilder(pg):
    """Bildschirmfotos: Elektronen im Turmkreis, Werkbank mit Lampe und mit Drahtwendel."""
    oeffne(pg, 'feuer'); ev(pg, '() => __lt.AKT.schalter(true)'); knopf(pg, 'Elektronen'); pg.locator('#st button', has_text='Elektronen').first.scroll_into_view_if_needed(); ruhig(pg, 2500)
    n = ev(pg, '() => __lt.scene.children.find(o => o.isInstancedMesh && o.renderOrder === 25)?.count || 0')
    pruef(n > 40, 'Elektronen im Turmkreis sichtbar (%d)' % n); foto(pg, '07_turm_elektronen_kreis')
    oeffne(pg, 'haus'); ev(pg, "() => __lt.BLATT.haus.springe('kennlinie')"); ev(pg, '() => __lt.AKT.sicht("elektronen", false)')
    for p, name in [('Reservelampe', 'lampe'), ('Drahtwendel', 'draht')]:
        knopf(pg, p); ev(pg, 'u => __lt.AKT.netzU(u)', 12); ruhig(pg, 1200)
        r = ev(pg, """p => { const H = __lt.H.haus, B = H.bank, an = p === 'lampe' ? H.reserve : H.wendel, ab = p === 'lampe' ? H.wendel : H.reserve;
          return [an.position.distanceTo(B.PP), ab.position.distanceTo(B.PP), __lt.Z.bank.pruef]; }""", name)
        pruef(r[0] < 0.01 and r[1] > 0.5 and r[2] == name, 'Werkbank: %s eingesetzt, der andere abgeklemmt' % p)
        pruef(pg.locator('#st .skizze svg').get_attribute('aria-label').find(p) >= 0, 'Schaltskizze zeigt ' + p)
        foto(pg, '08_werkbank_' + name)
    knopf(pg, 'Elektronen'); ruhig(pg, 800)
    n = ev(pg, '() => __lt.scene.children.find(o => o.isInstancedMesh && o.renderOrder === 25)?.count || 0')
    pruef(n > 40, 'Elektronen im Werkbank-Kreis sichtbar (%d)' % n); knopf(pg, 'Keine Sicht')

# ---------- Orientierung ----------
def start(pg, tag, erstes):
    pg.wait_for_selector('.or-skip:visible', timeout=60000); pg.wait_for_timeout(600)
    pruef(not pg.locator('#ui').is_visible() and not pg.locator('#or-flou').is_visible() and not pg.locator('.or-blase').is_visible(), tag + ': stiller Kameraflug (Blatt zu, Flou still)')
    pg.locator('.or-skip').click(); pg.wait_for_selector('.or-los:visible', timeout=10000)
    pruef(ev(pg, '() => __lt.ruhig'), tag + ': „Überspringen“ beendet den Flug')
    pruef(pg.locator('.or-karte h1').inner_text().startswith('Leuchtturm'), tag + ': Totale mit Titel und „Los geht’s“')
    ruhig(pg, 400); layout(pg, tag + ' Start')
    if erstes: foto(pg, '10_start_handy' if '390' in tag else '10_start_desktop')
    pg.locator('.or-los').click(); pg.wait_for_timeout(1200)
    t = pg.locator('.or-b-t').inner_text() if pg.locator('.or-blase').is_visible() else ''
    if erstes:
        n = t.count('.')
        pruef(t and n <= 2 and ev(pg, '() => __lt.OR.flou.art') == 'begruessung', tag + ': nach „Los geht’s“ stellt Flou die Insel vor (%d Sätze)' % n)
    else:
        pruef(not t, tag + ': beim zweiten Mal keine Begrüßung')
    pruef(pg.locator('#ui').is_visible() and pg.locator('#bar').is_visible() and pg.locator('#or-zeile').is_visible(), tag + ': danach Blatt, Ortsleiste und Zeile sichtbar')

def zeile(pg):
    return pg.locator('#or-zeile .or-z-t').inner_text()

def ortsleiste(pg, tag, mobil):
    nr = [pg.locator('#p-%s .or-nr' % k).inner_text() for k in ['blitz', 'feuer', 'haus']]
    pruef(nr == ['1', '2', '3'], tag + ': Ortsleiste nummeriert in empfohlener Reihenfolge ' + str(nr))
    pruef(ev(pg, "() => ['blitz','feuer','haus'].every(k => document.querySelector('#p-' + k + ' .or-stand').classList.contains('offen'))"), tag + ': Stand je Abschnitt zuerst „offen“')
    z = zeile(pg)
    pruef(('Als Nächstes' in z and 'Abschnitt 1 von 3' in z) if not mobil else ('1/3' in z), tag + ': Zeile oben: ' + z)
    for k in ['blitz', 'feuer', 'haus']:
        pg.locator('#p-' + k).click(); pg.wait_for_timeout(500)
        pruef(ev(pg, '() => __lt.Z.ansicht') == k and pg.locator('#st').is_visible(), tag + ': Ortsleiste erreicht ' + k)
        pruef(ev(pg, '() => __lt.OR.flou.art') == 'ankommen' and pg.locator('.or-blase').is_visible(), tag + ': Flou spricht beim Ankommen (Vermutung) in ' + k)
        ruhig(pg, 400); layout(pg, tag + ' ' + k)
        if k == 'feuer':
            L = ev(pg, FREI_JS); pruef(L is not None and not L, tag + ': Ankommen im Leuchtfeuer: Blase verdeckt nichts Wichtiges ' + str((L or [])[:4]))
            ruhe(pg, tag + ' Leuchtfeuer', vermutung_offen=True)
            foto(pg, '12_leuchtfeuer_handy' if mobil else '12_leuchtfeuer_flou_desktop')
    pruef(ev(pg, "() => document.querySelector('#p-blitz .or-stand').classList.contains('halb')"), tag + ': besuchter Abschnitt „angefangen“ (halber Ring)')
    pg.locator('#p-totale').click(); pg.wait_for_timeout(400)
    pruef(ev(pg, '() => __lt.Z.ansicht') == 'totale', tag + ': „Totale“ führt zurück')

def hinfuehren(pg, tag):
    pg.locator('#p-totale').click(); ruhig(pg, 300)
    pg.locator('.or-hin').click()
    try: pg.wait_for_selector('#st .or-verm.or-leuchten', timeout=5000); ok = True
    except Exception: ok = False
    pruef(ev(pg, '() => __lt.Z.ansicht') == 'blitz' and ok, tag + ': „Hinführen“ fährt zum Blitzableiter, die Vermutung im Blatt leuchtet auf')
    pruef(ev(pg, "() => document.querySelectorAll('#st .or-auftrag:not(.or-zu)').length") == 1, tag + ': nur der aktuelle Auftrag ist aufgeklappt')
    pg.wait_for_timeout(800); pg.locator('#st .or-verm .fq-o').first.click(); pg.wait_for_timeout(500)
    pruef(ev(pg, "() => __lt.stufe('laden')") == 1 and pg.locator('#st .or-auftrag[data-auftrag=laden] .or-drei i.jetzt').inner_text() == 'Tun', tag + ': Dreischritt springt nach der Vermutung auf „Tun“')
    pruef('Ladung trennen' in zeile(pg), tag + ': Zeile nennt den nächsten Schritt: ' + zeile(pg))
    ruhig(pg, 300); pg.locator('.or-hin').click()
    try: pg.wait_for_selector('#labels .gr.halten.or-leuchten, #st .halt.or-leuchten', timeout=4000); ok = True
    except Exception: ok = False
    wo = 'Szene' if pg.locator('#labels .gr.halten.or-leuchten').count() else 'Blatt'
    pruef(ok, tag + ': „Hinführen“ lässt „Aufwind“ aufleuchten (%s)' % wo)

def flou_fragen(pg, tag):
    pg.locator('.or-fragen').click(); pg.wait_for_timeout(400)
    t = pg.locator('.or-b-t').inner_text()
    pruef(pg.locator('.or-blase').is_visible() and 'Aufwind' in t, tag + ': „Flou fragen“ gibt einen Tipp zum nächsten Schritt: ' + t[:60])
    pg.locator('.or-b-zu').click(); pg.wait_for_timeout(300)
    pruef(not pg.locator('.or-blase').is_visible() and pg.locator('.or-punkte').is_visible(), tag + ': Blase klappt zur Figur mit „…“ zusammen')
    pg.locator('.or-figur').click(); pg.wait_for_timeout(300)
    pruef(pg.locator('.or-blase').is_visible() and pg.locator('.or-b-t').inner_text() == t, tag + ': Antippen der Figur öffnet die Blase wieder')
    pg.locator('.or-b-zu').click(); pg.wait_for_timeout(200)

FREI_JS = r"""() => { const b = document.querySelector('.or-blase'); if (!b || b.hidden) return null; const q = b.getBoundingClientRect();
  const hit = r => r.width > 0 && r.height > 0 && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top;
  const sicht = el => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && !el.closest('[style*="display: none"]'); };
  const L = [];
  for (const el of document.querySelectorAll('#labels .gr, #labels .gr > span, #labels .mw, #labels .pol, #labels .op')) if (sicht(el) && hit(el.getBoundingClientRect())) L.push(el.className + ':' + el.textContent.trim().slice(0, 20));
  for (const sel of ['#bar', '#ui', '#or-zeile', '#zustand', '#pan'])   /* Flou und „Flou fragen“ sitzen im Dialog selbst (wie im Hafen) */
  { const e = document.querySelector(sel); if (e && sicht(e) && hit(e.getBoundingClientRect())) L.push(sel); }
  const fr = window.__rahmen.freiRect(), cx = (fr.x0 + fr.x1) / 2, cy = (fr.y0 + fr.y1) / 2; if (hit({ left: cx - 40, right: cx + 40, top: cy - 40, bottom: cy + 40, width: 80, height: 80 })) L.push('Mitte der Ansicht');
  return L; }"""

def flou_frei(pg, tag, mobil):
    """In jeder Nahansicht: Die offene Blase verdeckt keine Griffe, kein Messgerät, keine Leisten und nicht die Mitte."""
    schritte = [('blitz', "() => __lt.oeffne('blitz')"), ('feuer', "() => __lt.oeffne('feuer')"),
                ('feuerUnten', "() => __lt.geheZu('feuer', undefined, 'feuerUnten')"), ('feuerOben', "() => __lt.geheZu('feuer', undefined, 'feuerOben')"),
                ('haus', "() => { __lt.oeffne('haus'); __lt.BLATT.haus.springe('knoten'); }"), ('bank', "() => __lt.BLATT.haus.springe('kennlinie')")]
    for name, js in schritte:
        ev(pg, js); ruhig(pg, 600)
        pg.locator('.or-fragen').click(); pg.wait_for_timeout(700)
        L = ev(pg, FREI_JS)
        pruef(L is not None and not L, tag + ': Flous Blase verdeckt in „%s“ nichts Wichtiges %s' % (name, (L or [])[:4]))
        if SHOTS: foto(pg, 'flou_%s_%s' % ('handy' if mobil else 'desktop', name))
        pg.locator('.or-b-zu').click(); pg.wait_for_timeout(200)
    ev(pg, "() => __lt.uebersicht()"); pg.locator('#p-totale').click(); ruhig(pg, 300)

def schublade(pg, tag):
    H = pg.viewport_size['height']
    def mass():
        return ev(pg, """() => { const u = document.querySelector('#ui').getBoundingClientRect(), f = document.querySelector('.or-figur').getBoundingClientRect(), p = document.querySelector('#pan').getBoundingClientRect();
          return [u.top, u.height, f.bottom, p.bottom, document.querySelector('#ui').className]; }""")
    pruef('or-halb' in mass()[4], tag + ': Schublade startet halb offen')
    g = pg.locator('.or-griff'); hoehen = {}
    for soll in ['voll', 'zu', 'halb']:
        g.click(); pg.wait_for_timeout(600); m = mass(); hoehen[soll] = m[1]
        pruef('or-' + soll in m[4], tag + ': Griff schaltet auf „%s“' % soll)
        pruef(m[0] >= H / 2 - 1, tag + ': Szene behält mindestens die halbe Höhe (%s: Oberkante %d px von %d)' % (soll, m[0], H))
        pruef(m[2] <= m[0] + 1 and m[3] <= m[0] + 1, tag + ': Flou und Pfeilknöpfe über der Schublade (%s)' % soll)
    pruef(hoehen['zu'] < hoehen['halb'] < hoehen['voll'], tag + ': drei Höhen zu < halb < voll ' + str([round(hoehen[k]) for k in ['zu', 'halb', 'voll']]))

def messung(pg, tag):
    oeffne(pg, 'feuer'); vermutung(pg); ev(pg, '() => __lt.AKT.schalter(true)'); knopf(pg, 'V · Spannung'); klick(pg, '#st [data-p="BC"]'); ruhig(pg, 800)
    b = pg.locator('#st .or-mg-b').inner_text(); w = pg.locator('#st .or-mg-z b').first.inner_text(); sp = pg.locator('#st .or-mg-z span').first.inner_text()
    pruef(b.startswith('Spannung an der Lampe: so viel Energie gibt jedes Elektron dort ab'), tag + ': Bedeutungssatz unter der Anzeige: ' + b[:50])
    pruef('Spannung U' in sp and 'Volt' in sp, tag + ': Größe und Einheit ausgeschrieben: ' + sp)
    s = ev(pg, "() => { const m = document.querySelector('#labels .mw'); return m && m.style.display !== 'none' ? m.textContent : ''; }")
    norm = lambda x: ''.join(x.split()).replace('\u202f', '').replace('\u2009', '').replace('\xa0', '')
    pruef(s and norm(w.split('=')[-1]) in norm(s), tag + ': Wert gleichzeitig am Gerät in der Szene (%s / %s)' % (w, s))
    pruef(ev(pg, "() => __lt.scene.children.some(o => o.isGroup && o.children.some(c => c.geometry && c.geometry.type === 'TubeGeometry' && c.renderOrder === 24 && c.material.color && c.material.color.getHex() === c.material.color.getHex() && !c.material.transparent))"), tag + ': Messleitungen führen zum Messgerät in der Szene')
    pruef(ev(pg, "() => [...document.querySelectorAll('#st table.vt td.r')].some(td => td.textContent.includes('V'))"), tag + ': Messung steht in der Tabelle')
    pg.locator('#st .or-mg').scroll_into_view_if_needed(); pg.wait_for_timeout(400)
    foto(pg, '13_messung_desktop')

# ---------- Lauf ----------
def lauf(b, url, w, h, mobil):
    tag = '%d×%d' % (w, h); print('\n' + tag)
    ctx = b.new_context(viewport={'width': w, 'height': h}, is_mobile=mobil, has_touch=mobil); pg = ctx.new_page(); err = []
    pg.on('console', lambda m: err.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: err.append(str(e)))
    pg.goto(url); start(pg, tag, True); ruhig(pg, 1500); layout(pg, tag + ' Totale')
    foto(pg, '11_totale_handy' if mobil else '11_totale_desktop')
    pg.reload(); start(pg, tag, False); ruhig(pg, 800)
    ortsleiste(pg, tag, mobil)
    if mobil: schublade(pg, tag)
    hinfuehren(pg, tag); flou_fragen(pg, tag)
    flou_frei(pg, tag, mobil)
    verschieben(pg, tag, mobil)
    if not mobil:
        messung(pg, tag)
        teil1(pg); teil2(pg); teil3(pg)
        n = ev(pg, '() => Object.keys(__lt.SP.erl).length'); pruef(n == 9, tag + ': alle neun Aufträge erledigt (%d)' % n)
        pruef(ev(pg, "() => ['blitz','feuer','haus'].every(k => document.querySelector('#p-' + k + ' .or-stand').classList.contains('fertig'))"), tag + ': alle Abschnitte in der Ortsleiste erledigt (Haken)')
        bilder(pg)
    pruef(not err, tag + ': keine Konsolenfehler ' + str(err[:3]))
    ctx.close()

def main():
    oeko_statisch([QUELLE / 'index.html', (APP if '--app' in sys.argv else REPO) / 'stadt' / 'orientierung.css'])
    s, url = server()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, headless=True, args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        lauf(b, url, 1280, 800, False); lauf(b, url, 390, 844, True); b.close()
    s.shutdown()
    print('\n' + ('Alles bestanden.' if not fehler else '%d Fehler.' % len(fehler))); sys.exit(1 if fehler else 0)

if __name__ == '__main__': main()
