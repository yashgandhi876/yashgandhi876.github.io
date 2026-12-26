// The plane, built from simple shapes. Nose points along +x, the left side faces the camera (+z).
import * as THREE from './three.min.js';
const L = 10, R0 = .52;
const radius = t => { // t: 0 nose, 1 tail
  if (t < .13) return R0 * Math.sqrt(1 - Math.pow(1 - t / .13, 2.1)) ;
  if (t < .66) return R0;
  return R0 * (1 - .86 * Math.pow((t - .66) / .34, 1.55));
};
function skin(night) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d');
  // Across: nose to tail. Down: once around the body, starting at the belly.
  g.fillStyle = night ? '#000' : '#f7f8fb'; g.fillRect(0, 0, 2048, 1024);
  if (!night) {
    g.fillStyle = '#c9d0dc'; g.fillRect(0, 0, 2048, 120); g.fillRect(0, 904, 2048, 120);
    g.fillStyle = '#f03c08';
    for (const f of [1, -1]) { g.save(); if (f < 0) { g.translate(0, 1024); g.scale(1, -1); } g.beginPath(); g.moveTo(1420, 0); g.lineTo(1700, 512); g.lineTo(2048, 512); g.lineTo(2048, 0); g.fill(); g.restore(); }
  }
  for (const f of [1, -1]) {
    g.save(); g.translate(0, f > 0 ? 256 : 768);
    for (let x = 330; x < 1560; x += 27) { if (x > 800 && x < 822) continue; g.fillStyle = night ? '#ffdc9a' : (x > 1450 ? '#3a1c10' : '#26314a'); g.beginPath(); g.roundRect(x, f * 16 - 13, 11, 26, 5); g.fill(); }
    g.fillStyle = night ? '#5a4a2c' : '#131a29'; g.beginPath(); // cockpit
    g.moveTo(72, f * 52); g.lineTo(150, f * 40); g.lineTo(168, f * 88); g.lineTo(104, f * 108); g.closePath(); g.fill();
    if (!night) { g.fillStyle = '#10214f'; g.font = '700 104px "Familjen Grotesk", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.save(); g.translate(610, f * 92); if (f > 0) g.rotate(Math.PI); g.fillText('Yash Gandhi', 0, 0); g.restore(); }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function body() {
  const A = 72, B = 56, pos = [], uv = [], ix = [];
  for (let i = 0; i <= A; i++) { const t = Math.pow(i / A, 1.25), r = Math.max(.002, radius(t)), x = L / 2 - t * L, lift = t > .66 ? .36 * Math.pow((t - .66) / .34, 1.6) : t < .13 ? -.1 * Math.pow(1 - t / .13, 2) : 0;
    for (let j = 0; j <= B; j++) { const v = j / B, a = v * Math.PI * 2; pos.push(x, -Math.cos(a) * r + lift, Math.sin(a) * r); uv.push(t, 1 - v); } }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// A wing with a real aerofoil section, from root to tip.
function wing(st, side) {
  const M = 14, pos = [], ix = [], ring = 2 * M;
  st.forEach(s => { for (let k = 0; k < ring; k++) { const up = k < M, u = up ? k / M : 1 - (k - M) / M, th = s.th * (1.48 * Math.sqrt(u) - .63 * u - 1.76 * u * u + 1.42 * u ** 3 - .51 * u ** 4) * (up ? 1 : -.6);
    pos.push(s.x - u * s.c, s.y + (s.v ? 0 : th * s.c), (s.v ? 0 : 1) * s.z * side + (s.v ? th * s.c : 0)); } });
  for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < ring; k++) { const a = i * ring + k, b = i * ring + (k + 1) % ring, c = a + ring, d = b + ring; side > 0 ? ix.push(a, b, c, c, b, d) : ix.push(a, c, b, c, d, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function makePlane(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 400); cam.position.z = 40;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8899bb, 1.4), sun = new THREE.DirectionalLight(0xffffff, 3); scene.add(hemi, sun);
  // Soft reflections: a small sky-to-cloud room.
  const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=normalize(p).y;vec3 c=mix(vec3(.95,.93,.92),vec3(.2,.34,.62),smoothstep(-.05,.6,h));c=mix(c,vec3(.5,.55,.66),smoothstep(0.,-.4,h));gl_FragColor=vec4(c,1.);}' })));
  scene.environment = new THREE.PMREMGenerator(r).fromScene(env, .03).texture; scene.environmentIntensity = .55;
  const plane = new THREE.Group(), glow = skin(true);
  const paint = new THREE.MeshPhysicalMaterial({ map: skin(false), roughness: .34, metalness: .05, clearcoat: .7, clearcoatRoughness: .2, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 0 });
  const white = new THREE.MeshPhysicalMaterial({ color: 0xe9ecf2, roughness: .38, metalness: .15, clearcoat: .4, side: THREE.DoubleSide });
  const flame = new THREE.MeshPhysicalMaterial({ color: 0xf03c08, roughness: .36, clearcoat: .6, side: THREE.DoubleSide });
  const dark = new THREE.MeshStandardMaterial({ color: 0x151a26, roughness: .5, side: THREE.DoubleSide }), steel = new THREE.MeshStandardMaterial({ color: 0xb9c0cc, roughness: .25, metalness: .8 });
  plane.add(new THREE.Mesh(body(), paint));
  const tips = [];
  for (const s of [1, -1]) {
    plane.add(new THREE.Mesh(wing([{ x: 1.35, y: -.28, z: .3, c: 2.5, th: .13 }, { x: .35, y: -.12, z: 1.75, c: 1.55, th: .11 }, { x: -1.5, y: .24, z: 4.7, c: .72, th: .09 }], s), white));
    plane.add(new THREE.Mesh(wing([{ x: -1.5, y: .24, z: 4.7, c: .72, th: .09 }, { x: -1.68, y: .36, z: 4.86, c: .54, th: .08 }, { x: -1.98, y: .74, z: 4.97, c: .26, th: .07 }], s), flame));
    plane.add(new THREE.Mesh(wing([{ x: -3.65, y: .3, z: .1, c: 1.15, th: .1 }, { x: -4.75, y: .44, z: 1.85, c: .5, th: .08 }], s), white));
    const pod = new THREE.Group(); pod.position.set(1.05, -.62, 1.72 * s); pod.scale.set(1, .82, .82);
    const lathe = (p, m) => { const q = new THREE.Mesh(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), 36), m); q.rotation.z = -Math.PI / 2; pod.add(q); };
    lathe([[.3, .62], [.36, .72], [.41, .68], [.43, .45], [.42, -.1], [.33, -.62], [.3, -.62]], white); lathe([[.3, .62], [.36, .73], [.4, .68]], steel);
    lathe([[0, .52], [.31, .5]], dark); lathe([[0, .74], [.05, .68], [.09, .52]], steel); lathe([[.3, -.6], [.22, -.8], [.12, -.82], [0, -1.05]], dark);
    plane.add(pod); const py = new THREE.Mesh(new THREE.BoxGeometry(1.2, .34, .07), white); py.position.set(.75, -.35, 1.72 * s); plane.add(py);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), new THREE.MeshBasicMaterial({ color: s > 0 ? 0xff3b30 : 0x30ff7a })); lamp.position.set(-1.6, .3, 4.86 * s); plane.add(lamp); tips.push(lamp);
  }
  plane.add(new THREE.Mesh(wing([{ x: -2.75, y: .42, z: 0, c: 1.95, th: .09, v: 1 }, { x: -3.45, y: .95, z: 0, c: 1.42, th: .09, v: 1 }, { x: -4.6, y: 2.35, z: 0, c: .72, th: .08, v: 1 }], 1), flame));
  const halo = document.createElement('canvas'); halo.width = halo.height = 64; { const g = halo.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#ffffff88'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const ht = new THREE.CanvasTexture(halo), spr = (c, x, y, z, k) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: ht, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(x, y, z); m.scale.setScalar(k); plane.add(m); return m; };
  const lights = [spr(0xff4030, -1.6, .3, 4.95, .9), spr(0x30ff80, -1.6, .3, -4.95, .9)], strobe = spr(0xffffff, -4.95, .4, 0, 1.6), nose = spr(0xfff0cc, 2, -.45, .5, 1.3);
  // Vapour behind the engines
  const vt = document.createElement('canvas'); vt.width = 256; vt.height = 32; { const g = vt.getContext('2d'), im = g.createImageData(256, 32); for (let y = 0; y < 32; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4, e = 1 - Math.abs(y - 15.5) / 16; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * e * e * Math.pow(1 - x / 255, 1.4) * Math.min(1, x / 14); } g.putImageData(im, 0, 0); }
  const vm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(vt), transparent: true, depthWrite: false, opacity: .5, side: THREE.DoubleSide }), vap = [];
  for (const s of [1, -1]) for (const q of [0, Math.PI / 2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(26, .62), vm); m.scale.x = -1; m.position.set(-13.4, -.62, 1.72 * s); m.rotation.x = q; plane.add(m); vap.push(m); }
  // Landing gear, folded away soon after take-off
  const gear = new THREE.Group(), tyre = new THREE.CylinderGeometry(.2, .2, .13, 20), leg = new THREE.CylinderGeometry(.045, .045, 1, 8);
  for (const [x, z, h] of [[3.5, 0, .62], [-.35, .85, .66], [-.35, -.85, .66]]) { const l = new THREE.Mesh(leg, steel); l.scale.y = h; l.position.set(x, -.4 - h / 2, z); gear.add(l);
    for (const o of [-.13, .13]) { const w = new THREE.Mesh(tyre, dark); w.rotation.x = Math.PI / 2; w.position.set(x, -.42 - h, z + o); gear.add(w); } if (x < 0) for (const o of [-.13, .13]) { const w = new THREE.Mesh(tyre, dark); w.rotation.x = Math.PI / 2; w.position.set(x - .42, -.42 - h, z + o); gear.add(w); } }
  plane.add(gear);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 5.4), new THREE.MeshBasicMaterial({ map: ht, color: 0x05070f, transparent: true, depthWrite: false, opacity: .8 }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = -1.27; shade.renderOrder = -1;
  // The moon: craters drawn once on a canvas, used for both colour and relief
  const mc = document.createElement('canvas'); mc.width = 2048; mc.height = 1024; { const g = mc.getContext('2d'); g.fillStyle = '#d2cfc7'; g.fillRect(0, 0, 2048, 1024); let sd = 11; const rd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const dab = (x, y, q, stops) => { const f = g.createRadialGradient(x, y, 0, x, y, q); for (const [a, c] of stops) f.addColorStop(a, c); g.fillStyle = f; g.fillRect(x - q, y - q, q * 2, q * 2); };
    for (let i = 0; i < 500; i++) dab(rd() * 2048, rd() * 1024, 20 + rd() * 90, [[0, rd() > .5 ? 'rgba(236,233,224,.10)' : 'rgba(120,119,122,.10)'], [1, 'rgba(160,160,160,0)']]);
    // The dark seas, roughly where they are on the side we see
    for (const [x, y, a, b] of [[300, 440, 70, 120], [345, 560, 60, 70], [440, 330, 105, 85], [592, 365, 62, 56], [655, 455, 82, 62], [735, 545, 42, 66], [672, 595, 36, 36], [778, 390, 38, 32], [465, 640, 80, 46], [362, 662, 40, 38], [500, 215, 150, 16], [545, 470, 46, 30]])
      for (let i = 0; i < 70; i++) { const t = rd() * 6.28, l = Math.sqrt(rd()); dab(x + Math.cos(t) * a * l, y + Math.sin(t) * b * l, 14 + rd() * Math.min(a, b) * .75, [[0, 'rgba(92,94,104,.085)'], [.6, 'rgba(92,94,104,.06)'], [1, 'rgba(74,76,86,0)']]); }
    for (let i = 0; i < 3800; i++) { const south = rd() < .5, x = rd() * 2048, y = south ? 640 + rd() * 384 : rd() * 1024, q = 1.2 + Math.pow(rd(), 10) * 20; dab(x, y, q * 1.4, [[0, 'rgba(120,119,120,.32)'], [.6, 'rgba(130,130,130,.24)'], [.76, 'rgba(240,238,230,.15)'], [1, 'rgba(210,208,200,0)']]); }
    for (const [x, y, q, k] of [[486, 792, 300, 60], [432, 458, 90, 40], [338, 470, 60, 30], [560, 300, 34, 20]]) { for (let i = 0; i < k; i++) { const a = rd() * 6.28, l = q * (.3 + rd() * .7), f = g.createLinearGradient(x, y, x + Math.cos(a) * l * 1.25, y + Math.sin(a) * l); f.addColorStop(0, 'rgba(248,246,238,.16)'); f.addColorStop(1, 'rgba(248,246,238,0)'); g.strokeStyle = f; g.lineWidth = 2 + rd() * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l * 1.25, y + Math.sin(a) * l); g.stroke(); } dab(x, y, q * .12 + 5, [[0, 'rgba(250,248,240,.8)'], [1, 'rgba(250,248,240,0)']]); } }
  const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace; mt.anisotropy = 8; const bt = new THREE.CanvasTexture(mc);
  const moonScene = new THREE.Scene(), moon = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshStandardMaterial({ map: mt, bumpMap: bt, bumpScale: 1.1, roughness: 1 })), ml = new THREE.DirectionalLight(0xfff4e2, 3.6), aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: ht, color: 0x8fa8e8, transparent: true, opacity: .34, depthWrite: false }));
  ml.position.set(-6, 4, 7); aura.scale.setScalar(3.9); aura.position.z = -2; moon.rotation.set(.08, -.1, .3); const mg = new THREE.Group(); mg.add(moon, aura); mg.position.z = -30; moonScene.add(ml, new THREE.AmbientLight(0x30406a, .7), mg);
  r.autoClear = false;
  // Birds: three white gulls that pass once
  const sky3 = new THREE.Scene(), flock = new THREE.Group(), birds = [], air = new THREE.HemisphereLight(0xffffff, 0xb9c4de, 2.1), key = new THREE.DirectionalLight(0xffe2c4, 1.9); key.position.set(4, 7, 9); sky3.add(flock, air, key);
  const feather = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, emissive: 0x3a4468, side: THREE.DoubleSide }), down = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, emissive: 0x3a4468 }), beakM = new THREE.MeshStandardMaterial({ color: 0xf59a3c, roughness: .6 });
  // One stretch of wing: front and back edge at each step along it, gently arched, darkening to the tip
  const panel = st => { const P = [], C = [], I = [], M = 6; st.forEach(([z, f, k, ink]) => { for (let i = 0; i <= M; i++) { const u = i / M; P.push(f + (k - f) * u, Math.sin(Math.PI * Math.min(1, u * 1.15)) * .06 * (f - k), z); const w = 1 - ink * (.35 + .65 * u); C.push(w * .97, w * .985, w); } });
    for (let r = 0; r < st.length - 1; r++) for (let i = 0; i < M; i++) { const q = r * (M + 1) + i; I.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const armG = panel([[0, .26, -.2, 0], [.18, .29, -.17, .02], [.38, .32, -.12, .05], [.56, .31, -.09, .09]]), handG = panel([[0, .31, -.09, .09], [.2, .24, -.13, .12], [.42, .1, -.2, .2], [.62, -.08, -.28, .5], [.76, -.27, -.35, .75]]);
  const trunkG = new THREE.LatheGeometry([[0, .56], [.045, .53], [.085, .46], [.09, .4], [.085, .34], [.115, .2], [.125, .04], [.1, -.16], [.055, -.34], [.02, -.42]].map(([x, y]) => new THREE.Vector2(x, y)), 14), beakG = new THREE.ConeGeometry(.024, .13, 8), fanG = panel([[-.13, -.36, -.64, .04], [-.06, -.33, -.7, .02], [.06, -.33, -.7, .02], [.13, -.36, -.64, .04]]);
  for (const [x, y, z, k] of [[0, 0, 0, 1], [-1.9, .34, -.9, .9], [-2.7, -.55, 1, .95]]) { const b = new THREE.Group(), w = [], t = new THREE.Mesh(trunkG, down), bk = new THREE.Mesh(beakG, beakM); t.rotation.z = -Math.PI / 2; bk.rotation.z = -Math.PI / 2; bk.position.set(.61, -.01, 0); b.add(t, bk, new THREE.Mesh(fanG, feather));
    for (const s of [1, -1]) { const a = new THREE.Group(), o = new THREE.Group(); a.scale.z = s; a.position.y = .05; o.position.z = .56; o.add(new THREE.Mesh(handG, feather)); a.add(new THREE.Mesh(armG, feather), o); b.add(a); w.push([a, o, s]); }
    b.position.set(x, y, z); b.scale.setScalar(k); b.userData = { w, x, y, p: x * 1.3, s: 5.2 + z * .35 }; flock.add(b); birds.push(b); }
  let px = 0, py = 0;
  const holder = new THREE.Group(); holder.add(plane, shade); scene.add(holder);
  let W = 1, H = 1;
  return {
    size(w, h) { W = w; H = h; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    // x, y in screen parts (0 to 1), k = length of the plane in pixels
    draw(p, sky, T, m, grow = 1, near = null, look = [0, 0]) {
      if (!p && !m && !near) { if (this.shown) { r.clear(); this.shown = false; } return; } this.shown = true; r.clear();
      const vh = 2 * 40 * Math.tan(12 * Math.PI / 180), u = vh / H;
      // The camera drifts a little by itself and follows the pointer, so near things move against far ones.
      px = look[0] * 1.5; py = look[1] * .8;
      if (near) { const tall = H > W, x = (near.t * 1.5 - .16) * W, y = (tall ? (.7 - .05 * near.t) : .2 - .06 * Math.sin(near.t * 3.1)) * H, k = Math.max(26, Math.min(44, W * .028)) * u;
        cam.position.set(0, 0, 40); cam.rotation.set(0, 0, 0); flock.position.set((x - W / 2) * u, (H / 2 - y) * u, 0); flock.scale.setScalar(k); flock.rotation.set(.42, -.38, .06);
        for (const b of birds) { const q = b.userData, glide = Math.max(0, Math.sin(T * .55 + q.p)) ** 2, amp = 1 - glide * .88, w = T * q.s + q.p; b.position.set(q.x + Math.sin(T * .4 + q.p) * .25, q.y + Math.sin(T * .7 + q.p) * .16 - Math.sin(w) * .05 * amp, b.position.z); b.rotation.x = Math.sin(T * .5 + q.p) * .1;
          for (const [g, o, s] of q.w) { g.rotation.x = -s * (.1 + Math.sin(w) * .5 * amp); o.rotation.x = .2 - Math.sin(w - 1) * .5 * amp; } }
        r.render(sky3, cam); r.clearDepth(); }
      cam.position.set(0, 0, 40); cam.rotation.set(0, 0, 0);
      if (m) { moon.rotation.y = -.1 + Math.sin(T * .06) * .3; const w = u * 70 / 40; mg.position.set((m.x - .5) * W * w, (.5 - m.y) * H * w, -30); mg.scale.setScalar(m.r * w); aura.material.opacity = .34; r.render(moonScene, cam); r.clearDepth(); }
      if (!p || grow < .02) return;
      gear.visible = (p.gear || 0) > .02; gear.scale.y = p.gear || .01; gear.position.y = -.4 * (1 - (p.gear || 0)); shade.visible = (p.shade || 0) > .01; shade.material.opacity = (p.shade || 0) * .85;
      holder.position.set((p.x - .5) * W * u, (.5 - p.y) * H * u, 0); holder.scale.setScalar(p.k * grow * u / L); holder.rotation.set(p.pitchx || 0, p.yaw || 0, 0, 'XYZ'); plane.rotation.set(p.roll || 0, 0, p.nose || 0);
      const n = sky.star, col = (a, m = 1) => new THREE.Color().setRGB(a[0] * m, a[1] * m, a[2] * m, THREE.SRGBColorSpace);
      hemi.color.copy(col(sky.mid)).lerp(new THREE.Color(1, 1, 1), .35); hemi.groundColor.copy(col(sky.lit)); hemi.intensity = 1.7 - n * .75;
      const lum = Math.max(...sky.sunC); sun.color.copy(lum > .05 ? col(sky.sunC, 1 / lum) : new THREE.Color(.6, .7, 1)).lerp(new THREE.Color(1, 1, 1), .3); sun.intensity = 3.1 - n * 1.9; sun.position.set(sky.sun[0] * 10, 5 + sky.sun[1] * 8, 9);
      scene.environmentIntensity = .6 - n * .38; paint.emissiveIntensity = Math.min(1, n * 1.3) * .95;
      lights.forEach(l => { l.material.opacity = .25 + n * .75; }); strobe.material.opacity = (T % 1.4 < .09 ? 1 : 0) * (.3 + n * .7); nose.material.opacity = Math.max(0, n - .6) * 1.6;
      vm.opacity = (p.v ?? .5) * (1 - n * .6) * (.86 + .14 * Math.sin(T * 9));
      const cx = holder.position.x, cy = holder.position.y; cam.position.set(cx + px, cy + py * (1 - (p.gear || 0)), 40); cam.lookAt(cx, cy, 0); cam.setViewOffset(W, H, -cx / u, cy / u, W, H); r.render(scene, cam); cam.clearViewOffset(); cam.position.set(0, 0, 40); cam.rotation.set(0, 0, 0);
    }
  };
}
