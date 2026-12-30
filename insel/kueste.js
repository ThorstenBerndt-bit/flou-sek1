/* Fundbüro-Insel: Himmel, Meer mit Brandung, ferne Inselchen, Ufersteine. Nur Aussehen, keine Physik. */
import * as THREE from 'three';
export function kueste(scene, { hoehe, toon, F, palme, stein, welt }) {
  const rauschen = `float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }`;
  /* Himmel mit Sommerwolken am Horizont */
  const hm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t; varying vec3 p; ${rauschen}
      void main(){ vec3 d = normalize(p); float y = max(d.y, 0.0); vec3 c = mix(vec3(0.93, 0.95, 0.94), vec3(0.62, 0.81, 0.95), smoothstep(0.0, 0.22, y)); c = mix(c, vec3(0.30, 0.58, 0.88), smoothstep(0.15, 0.8, y));
        float w = atan(d.z, d.x); vec2 q = vec2(w * 7.0 + t * 0.004, y * 22.0); float b = n(q) * 0.5 + n(q * 2.3) * 0.3 + n(q * 5.1) * 0.2; float k = smoothstep(0.50, 0.62, b) * smoothstep(0.015, 0.06, y) * (1.0 - smoothstep(0.16, 0.34, y));
        c = mix(c, mix(vec3(0.86, 0.89, 0.95), vec3(1.0, 0.99, 0.96), smoothstep(0.5, 0.75, n(q + vec2(0.0, -0.35)) * 0.5 + b * 0.5)), k * 0.92); gl_FragColor = vec4(c, 1.0); }` });
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(850, 40, 24), hm); himmel.userData.modell = true; himmel.frustumCulled = false; himmel.renderOrder = -10; scene.add(himmel);
  /* Tiefenkarte des Geländes: daraus Türkis im Flachen, Blau im Tiefen und Schaum am Ufer */
  const N = 256, A = 190, dat = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const y = hoehe((i / (N - 1) - 0.5) * A, (j / (N - 1) - 0.5) * A), k = (j * N + i) * 4; dat[k] = Math.round(255 * Math.min(1, Math.max(0, -y / 2.6))); dat[k + 1] = Math.round(255 * Math.min(1, Math.max(0, y / 2))); dat[k + 3] = 255; }
  const tk = new THREE.DataTexture(dat, N, N); tk.minFilter = tk.magFilter = THREE.LinearFilter; tk.needsUpdate = true;
  const wm = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: hm.uniforms.t, tk: { value: tk }, nebelF: { value: new THREE.Color(0xdfeaf0) }, nah: { value: 100 }, fern: { value: 700 } },
    vertexShader: 'varying vec3 w; varying float z; void main(){ w = position; vec4 m = modelViewMatrix * vec4(position, 1.0); z = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: `uniform sampler2D tk; uniform float t, nah, fern; uniform vec3 nebelF; varying vec3 w; varying float z; ${rauschen}
      void main(){ vec2 q = w.xz; float r = length(q); vec2 uv = q / ${A.toFixed(1)} + 0.5; float ti = r < 90.0 ? texture2D(tk, uv).r : 1.0; float weit = smoothstep(70.0, 150.0, r);
        vec3 c = mix(vec3(0.62, 0.90, 0.86), vec3(0.24, 0.69, 0.78), smoothstep(0.05, 0.75, ti)); c = mix(c, vec3(0.13, 0.45, 0.70), smoothstep(0.7, 1.0, ti) * 0.45 + weit * 0.5);
        float a = n(q * 0.16 + t * 0.12) * 0.6 + n(q * vec2(0.42, 0.55) - t * 0.18) * 0.4; float fein = 1.0 - smoothstep(120.0, 380.0, z); c += (a - 0.5) * 0.13 * fein; float bl = smoothstep(0.66, 0.70, n(q * vec2(0.28, 0.9) + vec2(t * 0.25, -t * 0.2)) * 0.7 + a * 0.3); c = mix(c, vec3(0.88, 0.97, 0.98), bl * 0.35 * fein);
        float s = ti * 2.6 + (n(q * 0.5) - 0.5) * 0.22; float lauf = fract(t * 0.09); float w1 = smoothstep(0.075, 0.0, abs(s - 1.15 * (1.0 - lauf))) * lauf * (1.0 - smoothstep(0.85, 1.0, lauf)) * 1.3; float l2 = fract(t * 0.09 + 0.5); float w2 = smoothstep(0.075, 0.0, abs(s - 1.15 * (1.0 - l2))) * l2 * (1.0 - smoothstep(0.85, 1.0, l2)) * 1.3;
        float rand = smoothstep(0.16, 0.05, s); float sch = clamp((w1 + w2) * step(r, 88.0) + rand * 0.85, 0.0, 1.0); c = mix(c, vec3(0.99), sch);
        c = mix(c, nebelF, smoothstep(nah, fern, z)); gl_FragColor = vec4(c, clamp(mix(0.45, 0.94, smoothstep(0.0, 0.5, ti)) + sch * 0.5 + weit, 0.0, 1.0)); }` });
  const g = new THREE.RingGeometry(0, 840, 96, 12); g.rotateX(-Math.PI / 2); const meer = new THREE.Mesh(g, wm); meer.position.y = 0.02; meer.userData.ohneKontur = true; scene.add(meer);
  /* ferne Inselchen und Felsen, ganz im Dunst */
  const sand = toon({ color: F.sand }), gruen = toon({ color: F.gras2 }); for (const [w, r, b] of [[-1.95, 250, 26], [-1.55, 330, 40], [-1.02, 290, 18], [-2.5, 300, 30], [0.2, 260, 20], [2.4, 280, 26]]) { const x = Math.cos(w) * r, z = Math.sin(w) * r; const k = new THREE.Mesh(new THREE.SphereGeometry(b, 20, 10), sand); k.scale.y = 0.10; k.position.set(x, -0.6, z); const o = new THREE.Mesh(new THREE.SphereGeometry(b * 0.72, 9, 6), gruen); o.scale.y = 0.36; o.position.set(x + b * 0.1, 0.6, z); for (const m of [k, o]) { m.userData.modell = true; scene.add(m); } }
  /* Ufersteine in kleinen Gruppen */
  for (const [w, r, s] of [[0.42, 59, 1.7], [0.47, 61.5, 1.0], [0.38, 62.5, 0.8], [-0.5, 58, 1.9], [-0.44, 60.5, 1.1], [-2.35, 58, 1.6], [-2.3, 61, 1.0], [2.75, 59, 1.5], [2.8, 61.5, 0.9], [-1.2, 59.5, 1.3]]) stein(Math.cos(w) * r, Math.sin(w) * r, s);
  let t = 0; return { himmel, bild(dt, cam, fog, nebel) { t += dt; hm.uniforms.t.value = t; himmel.position.set(cam.position.x, 0, cam.position.z); himmel.visible = nebel < 0.001; if (nebel > 0.001) { wm.uniforms.nebelF.value.copy(fog.color); wm.uniforms.nah.value = fog.near; wm.uniforms.fern.value = fog.far; } else { wm.uniforms.nebelF.value.setHex(0xdfeaf0); wm.uniforms.nah.value = 140; wm.uniforms.fern.value = 640; } } };
}
