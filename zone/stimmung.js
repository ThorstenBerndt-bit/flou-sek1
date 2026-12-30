/* Die Sperrzone: Stimmung. Später Herbstnachmittag, tiefe Sonne, Dunst. Nur Aussehen, keine Physik.
   Himmel als Verlauf mit Sonnenschein und Wolkenschleiern, Kiefernwald bis zum Horizont, Bodennebel in den Senken. */
import * as THREE from 'three';

const zusammen = gs => { const P = [], N = []; for (const g0 of gs) { const g = g0.toNonIndexed(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return o; };
export const kiefernForm = () => zusammen([[2.5, 3.8, 4.1], [1.95, 3.3, 6.2], [1.35, 2.9, 8.1]].map(([r, h, y], i) => new THREE.ConeGeometry(r, h, 7).rotateY(i).translate(0, y, 0)));
export const birkenForm = () => zusammen([[0, 6.4, 0, 2.0], [1.2, 5.3, 0.4, 1.35], [-1.0, 5.1, -0.6, 1.4], [0.1, 8.0, 0.2, 1.25]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).scale(1, 1.12, 1).translate(x, y, z)));

export function stimmung(scene, { hoehe, flussX, instanz, kronK, F }) {
  const hm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sonne: { value: new THREE.Vector3(-112, 40, 34).normalize() }, t: { value: 0 }, oben: { value: new THREE.Color(0x7d9ab4) }, mitte: { value: new THREE.Color(0xc9ccd0) }, unten: { value: new THREE.Color(0xe8d6c0) } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 sonne, oben, mitte, unten; uniform float t; varying vec3 p;
      float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 d = normalize(p); float y = max(d.y, 0.0); vec3 c = mix(unten, mitte, smoothstep(0.0, 0.18, y)); c = mix(c, oben, smoothstep(0.12, 0.7, y));
        vec2 q = d.xz / (0.12 + y) * vec2(0.7, 1.6) + t * 0.006; float w = n(q) * 0.55 + n(q * 2.1) * 0.3 + n(q * 4.3) * 0.15; c = mix(c, vec3(0.90, 0.86, 0.82), smoothstep(0.45, 0.8, w) * 0.65 * smoothstep(0.02, 0.2, y));
        float s = max(dot(d, sonne), 0.0); c += vec3(0.95, 0.62, 0.30) * (pow(s, 6.0) * 0.28 + pow(s, 60.0) * 0.45); gl_FragColor = vec4(c, 1.0); }` });
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), hm); himmel.userData.modell = true; himmel.frustumCulled = false; himmel.renderOrder = -10; scene.add(himmel);

  /* Wald bis zum Horizont, außerhalb der begehbaren Zone */
  let sz = 11; const z = () => { sz = (sz * 16807) % 2147483647; return sz / 2147483647; };
  { const L = []; for (let v = 0; v < 9000 && L.length < 1500; v++) { const w = z() * 6.283, r = 185 + Math.pow(z(), 1.3) * 380, x = Math.cos(w) * r, y = Math.sin(w) * r; if (Math.max(Math.abs(x), Math.abs(y)) < 172 || Math.abs(x - 120) < 24 || Math.abs(x) < 7) continue; if (Math.sin(x * 0.021 + 1) + Math.cos(y * 0.018) + Math.sin((x + y) * 0.011) < -0.35) continue; L.push([x, y, 0.95 + z() * 0.8]); }
    const m = instanz(kronK, F.kiefer, L.length), o = new THREE.Object3D(); L.forEach(([x, y, s], i) => { o.position.set(x, -1.6, y); o.rotation.y = i; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.userData.modell = true; }

  /* Bodennebel: weiche, flache Schwaden über Wald, Fluss und Senken */
  const c = document.createElement('canvas'); c.width = c.height = 128; { const g = c.getContext('2d'), v = g.createRadialGradient(64, 64, 2, 64, 64, 63); v.addColorStop(0, 'rgba(255,255,255,.75)'); v.addColorStop(0.5, 'rgba(255,255,255,.3)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); }
  const tx = new THREE.CanvasTexture(c), nebel = []; for (let i = 0; i < 34; i++) { const fl = i % 3 === 0, y = -140 + z() * 280, x = fl ? flussX(y) : -145 + z() * 115; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, color: 0xf0e4d6, transparent: true, depthWrite: false, opacity: 0.3 })); const b = 38 + z() * 34; s.scale.set(b, b * 0.2, 1); s.position.set(x, hoehe(x, y) + 4 + z() * 3, y); s.userData.modell = true; scene.add(s); nebel.push({ s, x, p: z() * 6.28 }); }
  let t = 0; return { zeit() {}, bild(dt, gehen, cam) { t += dt; hm.uniforms.t.value = t; himmel.position.copy(cam.position).setY(0); nebel.forEach(q => { q.s.position.x = q.x + Math.sin(t * 0.05 + q.p) * 9; const d = q.s.position.distanceTo(cam.position); q.s.material.opacity = 0.34 * Math.min(1, Math.max(0, (d - 12) / 40)); }); } };
}
