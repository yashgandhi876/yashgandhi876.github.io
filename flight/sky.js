// The sky: one shader, drawn small and stretched, because clouds are soft anyway.
const FS = `#version 300 es
precision highp float;
out vec4 o; uniform vec2 R; uniform float T, hz, star, trav, la, gnd, ceil, fog, dk, disc, run, rise, pan; uniform vec3 zen, mid, hor, lit, shd, sunC, sun; uniform sampler2D N;
float n(vec2 p, float l){ return textureLod(N, p, l).r; }
float fbm(vec2 p, float l){ return n(p*.031,l)*.56 + n(p*.083+.37,l+1.4)*.27 + n(p*.21+.11,l+2.7)*.12 + n(p*.53,l+4.)*.05; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 uv = (gl_FragCoord.xy - .5*R)/R.y;
  vec3 d = normalize(vec3(uv.x + pan, uv.y - hz, 1.15));
  float h = max(d.y, 0.);
  vec3 c = mix(hor, mid, smoothstep(0., .17, h)); c = mix(c, zen, smoothstep(.1, .52, h));
  float s = max(dot(d, normalize(sun)), 0.);
  // A soft sun: warm in the middle, melting into its own glow, never pure white
  float sx = (1. - s)/disc, lum = smoothstep(.0, .4, max(sunC.r, sunC.b));
  c += sunC*(pow(s, 6.)*.15 + pow(s, 70.)*.2);
  vec3 warm = mix(sunC, vec3(1., .93, .78), .55); c += (1. - c)*warm*(exp(-sx*.45)*.34 + exp(-sx*.09)*.2)*lum*(1. + .05*sin(T*.5));
  c = mix(c, mix(vec3(1., .985, .94), mix(sunC, vec3(1., .96, .84), .8), smoothstep(.1, 1.2, sx)), smoothstep(1.45, .4, sx)*lum);
  if (star > 0. && h > 0.) { float w = T*.0045; vec2 sp = d.xy/d.z - vec2(.1, 1.5); vec2 g = mat2(cos(w), sin(w), -sin(w), cos(w))*sp*95.; vec2 i = floor(g); float r = hash(i); vec2 q = fract(g) - .5 - (vec2(hash(i+3.), hash(i+7.)) - .5)*.6;
    c += star*smoothstep(.13, .0, length(q))*step(.9, r)*1.25*(.35 + .65*hash(i+11.))*smoothstep(.02, .3, h)*(.6 + .4*sin(T*(1.2 + 2.4*hash(i + 5.)) + r*90.));
    float k = floor(T/7.), ph = fract(T/7.)*7./1.1; if (ph < 1.) { vec2 a = vec2((hash(vec2(k, 1.)) - .5)*R.x/R.y*.9, .12 + .3*hash(vec2(k, 2.))), v = normalize(vec2(hash(vec2(k, 3.)) > .5 ? 1. : -1., -.42)); vec2 q2 = uv - (a + v*ph*.55); float al = dot(q2, -v), ac = abs(dot(q2, vec2(-v.y, v.x)));
      c += star*vec3(.9, .95, 1.)*smoothstep(.0028, 0., ac)*smoothstep(.2, 0., al)*step(0., al)*sin(ph*3.14)*1.3; } }
  if (h > 0.) { vec2 p = d.xz/(d.y + .12)*3.; float w = fbm(p*vec2(.7, 2.6) + vec2(T*.06 + trav*.6, 4.), 0.); c = mix(c, mix(mid, lit, .55), smoothstep(.52, .8, w)*.3*smoothstep(.0, .12, h)); }
  if (ceil > 0. && d.y > .015) { // the underside of the clouds, seen from below
    vec2 p = d.xz/d.y*1.5; float f = fbm(p + vec2(trav*3. + T*.09, 1.), log2(1. + length(p)*.3)), e = fbm(p + vec2(trav*3. + T*.09, 1.) + sun.xz*.5, 1.);
    float a = smoothstep(.62 - ceil*.42, .8 - ceil*.3, f)*smoothstep(.015, .16, d.y)*min(1., ceil*1.6);
    c = mix(c, mix(shd, lit, clamp(.45 + (f - e)*4., 0., 1.)), a*.92); }
  if (gnd > 0.) {
    float alt = exp(la), px = 1./(1.15*R.y);
    if (d.y > -.001) { // hills and a far town on the horizon
      float g = d.x/d.z, low = exp(-alt*.05), see = gnd*min(1., low*4.);
      float h1 = (.012 + .062*fbm(vec2(g*9. + 3., 2.), 0.))*low, h2 = (.004 + .042*fbm(vec2(g*17. + 9., 7.), 0.))*low;
      float bx = floor(g*95.), bh = (hash(vec2(bx, 4.)) > .45 ? 1. : 0.)*(.008 + .03*pow(hash(vec2(bx, 9.)), 3.))*smoothstep(.25, .5, n(vec2(bx*.004, .3), 0.))*low;
      float y = d.y/d.z;
      c = mix(c, mix(hor, mid, .55), see*smoothstep(px*1.5, -px*1.5, y - h1));
      c = mix(c, mix(shd, hor, .22), see*smoothstep(px, -px, y - bh));
      vec2 wi = vec2(fract(g*95.*4.), fract(y*420.)); c += see*vec3(1., .72, .35)*step(y, bh - .001)*step(.72, hash(vec2(floor(g*380.), floor(y*420.))))*step(.3, wi.x)*step(.35, wi.y)*.55;
      c = mix(c, mix(shd, hor, .1)*.8, see*smoothstep(px, -px, y - h2*.6));
    } else {
      float t = alt/-d.y, fx = t*px, fz = t*t*px/alt; vec2 p = d.xz*t; p.x += run; float l = log2(1. + fz*2.);
      float g1 = n(p*.021, l), g2 = n(p*.17, l + 1.), up = smoothstep(2.2, 4.2, la);
      vec3 grass = mix(vec3(.05,.085,.06), vec3(.13,.17,.085), g1*.75 + g2*.4);
      vec2 q = mat2(.94,-.34,.34,.94)*p/46.; q += (n(q*.02, log2(1. + fz*.25)) - .5)*2.2; vec2 id = floor(q), fq = fract(q); float k = hash(id), ed = min(min(fq.x, 1. - fq.x), min(fq.y, 1. - fq.y));
      vec3 field = mix(mix(vec3(.10,.20,.07), vec3(.42,.36,.15), step(.55, k)), vec3(.24,.15,.09), step(.84, k))*(.75 + .5*g2);
      field = mix(vec3(.035,.07,.045), field, smoothstep(.012, .03 + fz/46., ed)); field = mix(field, vec3(.03,.075,.05), smoothstep(.58, .66, n(p*.0016 + .2, l*.4)));
      float rv = abs(n(p*.00022 + .55, 2.5 + log2(1. + fz*.1)) - .5); field = mix(field, mix(mid, hor, .45), smoothstep(.016, .009, rv)*exp(-fz*.12));
      vec3 G = mix(grass, field, up);
      float z = p.y - 14.2, az = abs(z), rw = 1. - up, B = 1.1*fz;
      G = mix(G, vec3(.075,.08,.1)*(.8 + .5*g2), rw*smoothstep(5.2 + B, 5.2 - B, az));
      float wh = smoothstep(.13 + B, max(.13 - B, 0.), abs(az - 4.7)) + smoothstep(.16 + B, max(.16 - B, 0.), az)*smoothstep(.5 + fx/3., .5 - fx/3., abs(fract(p.x/9.) - .5)*2.);
      G += rw*vec3(.62,.64,.68)*wh*min(1., .13/B + .2);
      vec3 sunny = mix(vec3(.62,.66,.9), sunC*.9 + .75, .55); G *= sunny*mix(1.25, 1.55, up);
      vec2 lp = vec2((fract(p.x/7.) - .5)*7., az - 5.7); float s2 = max(fx*2.6, .1); vec2 lq = vec2(lp.x, lp.y*alt/t); // round on screen
      G += (1. - smoothstep(3., 4.6, la))*vec3(1., .78, .42)*(.55 + 1.1*pow(.5 + .5*sin(floor(p.x/7.)*.9 - T*3.2), 6.))*(exp(-dot(lq, lq)/(s2*s2*.35)) *1.6 + exp(-dot(lq, lq)/(s2*s2*5.))*.35);
      float hz2 = 1. - exp(-t*min(.0105, .075/alt)); G = mix(G, hor, hz2);
      G += sunC*pow(s, 14.)*.28*hz2;
      c = mix(c, G, gnd);
    }
  }
  if (dk > 0. && d.y < -.004) {
    float t0 = .42/-d.y, t1 = 1./-d.y, far = dk, a = 0.; vec3 acc = vec3(0.);
    vec2 mv = vec2(T*.09, T*.34 + trav*9.);
    float j = hash(gl_FragCoord.xy); const int K = 20;
    vec2 sd = normalize(sun.xz + 1e-4)*.55;
    for (int i = 0; i < K; i++) {
      float t = mix(t0, min(t1, 46.), (float(i) + j)/float(K)); if (t > 46.) break;
      vec3 q = d*t; float l = log2(1. + t*.16);
      vec2 p = q.xz*1.9*far + mv; float f = fbm(p, l);
      float top = -1.02 + smoothstep(.3, .74, f)*.62;
      float den = smoothstep(0., .13, top - q.y);
      if (den > .01) { float g = fbm(p + sd*1.9, l); float li = clamp(.52 + (f - g)*4.2 + (q.y + .75)*.75, 0., 1.);
        vec3 k = mix(shd, lit, li); k = mix(k, hor, 1. - exp(-t*.055)); float al = den*.62*(1. - a); acc += k*al; a += al; if (a > .97) break; }
    }
    vec3 under = mix(shd*.72, hor, 1. - exp(-1./-d.y*.05));
    c = mix(c, under*(1. - a) + acc, smoothstep(-.004, -.03, d.y));
  }
  if (fog > 0.) { // inside the cloud, streaming down past us as we rise
    vec2 p = vec2(uv.x*5., uv.y*3.4 + rise*46.); float w = fbm(p*2.2 + T*.05, 0.)*.6 + fbm(p*5.5 + vec2(T*.12, rise*30.), 0.)*.4;
    vec3 k = mix(shd, lit, clamp(.35 + (w - .35)*1.7 + uv.y*.35, 0., 1.)); c = mix(c, k, smoothstep(0., 1., fog*1.75 - (1. - w)*.95 + fog*fog*.4)); }
  c += (hash(gl_FragCoord.xy + T) - .5)/160.;
  o = vec4(c, 1.);
}`;
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
// Each stop is one section's sky. hz is the horizon, from -.5 (bottom) to .5 (top).
export const STOPS = [
  // 0 on the runway at first light
  { hz: -.2, la: .47, gnd: 1, ceil: 0, fog: 0, dk: 0, disc: .0011, zen: '#152252', mid: '#4a5796', hor: '#ffb184', lit: '#ffc9a6', shd: '#4d5078', sunC: '#ff9a5c', sun: [.3, .05, 1.1], star: .2 },
  // 1 just off the ground
  { hz: -.25, la: 2.9, gnd: 1, ceil: .12, fog: 0, dk: 0, disc: .0011, zen: '#173a80', mid: '#4a77b8', hor: '#ffcfa6', lit: '#ffe2c8', shd: '#6d83b0', sunC: '#ffb27a', sun: [.4, .12, 1.1], star: 0 },
  // 2 climbing, clouds overhead
  { hz: -.29, la: 4.75, gnd: 1, ceil: .34, fog: 0, dk: 0, disc: .0011, zen: '#14478f', mid: '#2f70b8', hor: '#a9cbe8', lit: '#c3d9f0', shd: '#5784b8', sunC: '#ffe9c4', sun: [.8, .95, 1], star: 0 },
  // 3 inside the cloud
  { hz: -.4, la: 5.3, gnd: 1, ceil: 1, fog: 1, dk: 0, disc: .0011, zen: '#4f80b8', mid: '#8fb4da', hor: '#dbe8f5', lit: '#f7faff', shd: '#9fb9d8', sunC: '#fff0d0', sun: [.42, .04, 1.1], star: 0 },
  // 4 out on top, beside the sun
  { hz: -.3, la: 5.8, gnd: 0, ceil: 0, fog: 0, dk: 1, disc: .0036, zen: '#123f8a', mid: '#3a74bd', hor: '#ffdcae', lit: '#fff3e0', shd: '#7f93bd', sunC: '#ffcf85', sun: [.42, .2, 1.1], star: 0 },
  // 5 high in the day
  { hz: -.41, la: 5.8, gnd: 0, ceil: 0, fog: 0, dk: 1.3, disc: .00002, zen: '#0b3a80', mid: '#1b59a6', hor: '#4f8bcb', lit: '#8db6e0', shd: '#3767a6', sunC: '#e8d6b4', sun: [.5, .9, 1], star: 0 },
  // 6 sunset, 7 afterglow, 8 first stars
  { hz: -.41, la: 5.8, gnd: 0, ceil: 0, fog: 0, dk: 1.6, disc: .0011, zen: '#26356f', mid: '#6d446f', hor: '#b96236', lit: '#a5664a', shd: '#5a3f63', sunC: '#ff9a4d', sun: [-.7, -.07, 1.1], star: 0 },
  { hz: -.42, la: 5.8, gnd: 0, ceil: 0, fog: 0, dk: 1.9, disc: .0011, zen: '#1d1c4e', mid: '#51305f', hor: '#a5473a', lit: '#a8584f', shd: '#3c2a52', sunC: '#e8583a', sun: [-.5, -.14, 1.1], star: .15 },
  { hz: -.43, la: 5.8, gnd: 0, ceil: 0, fog: 0, dk: 2.3, disc: .0011, zen: '#0d1236', mid: '#20255a', hor: '#5d3a6c', lit: '#4b4272', shd: '#1f2047', sunC: '#5a2a48', sun: [-.4, -.22, 1.1], star: .6 },
  // 9 night, 10 beside the moon
  { hz: -.44, la: 5.8, gnd: 0, ceil: 0, fog: 0, dk: 2.7, disc: .0011, zen: '#050a1e', mid: '#0c1636', hor: '#25346a', lit: '#4a5b8c', shd: '#121b3e', sunC: '#000000', sun: [-.4, -.22, 1.1], star: 1 },
  { hz: -.45, la: 5.8, gnd: 0, ceil: 0, fog: 0, dk: 3, disc: .0011, zen: '#03060f', mid: '#070e24', hor: '#1c2a58', lit: '#5a6b9c', shd: '#101838', sunC: '#000000', sun: [-.4, -.22, 1.1], star: 1.3 }
].map(s => { for (const k of ['zen', 'mid', 'hor', 'lit', 'shd', 'sunC']) s[k] = hex(s[k]); return s; });
export const mixStop = f => {
  const i = Math.min(STOPS.length - 2, Math.max(0, Math.floor(f))), t = Math.min(1, Math.max(0, f - i)), a = STOPS[i], b = STOPS[i + 1], r = {};
  for (const k in a) r[k] = Array.isArray(a[k]) ? a[k].map((v, j) => v + (b[k][j] - v) * t) : a[k] + (b[k] - a[k]) * t;
  return r;
};
export function makeSky(canvas) {
  const g = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!g) return null;
  const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; };
  const P = g.createProgram();
  g.attachShader(P, sh(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'));
  g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); g.useProgram(P);
  // Smooth tiling noise: a few sizes of blobs added together, the same on every visit.
  const S = 512, px = new Uint8Array(S * S); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const oct = [[8, .5], [16, .28], [32, .14], [64, .08]].map(([c, w]) => ({ c, w, v: Float32Array.from({ length: c * c }, rnd) }));
  const e = t => t * t * t * (t * (t * 6 - 15) + 10);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let s = 0;
    for (const { c, w, v } of oct) { const u = x / S * c, q = y / S * c, i = u | 0, j = q | 0, a = e(u - i), b = e(q - j), i1 = (i + 1) % c, j1 = (j + 1) % c; s += w * ((v[j * c + i] * (1 - a) + v[j * c + i1] * a) * (1 - b) + (v[j1 * c + i] * (1 - a) + v[j1 * c + i1] * a) * b); }
    px[y * S + x] = Math.max(0, Math.min(255, (s - .5) * 1.75 * 255 + 128)); }
  g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
  g.texImage2D(g.TEXTURE_2D, 0, g.R8, S, S, 0, g.RED, g.UNSIGNED_BYTE, px); g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  const U = {}; for (const k of ['R', 'T', 'hz', 'star', 'trav', 'la', 'gnd', 'ceil', 'fog', 'dk', 'disc', 'run', 'rise', 'pan', 'zen', 'mid', 'hor', 'lit', 'shd', 'sunC', 'sun']) U[k] = g.getUniformLocation(P, k);
  return {
    size(w, h, budget = 300000) { const k = Math.min(1, Math.sqrt(budget / (w * h))); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); g.viewport(0, 0, canvas.width, canvas.height); },
    draw(s, T, trav, run, rise, pan = 0) { g.uniform2f(U.R, canvas.width, canvas.height); g.uniform1f(U.T, T); g.uniform1f(U.trav, trav); g.uniform1f(U.run, run); g.uniform1f(U.rise, rise); g.uniform1f(U.pan, pan); for (const k of ['hz', 'star', 'la', 'gnd', 'ceil', 'fog', 'dk', 'disc']) g.uniform1f(U[k], s[k]); for (const k of ['zen', 'mid', 'hor', 'lit', 'shd', 'sunC', 'sun']) g.uniform3fv(U[k], s[k]); g.drawArrays(g.TRIANGLES, 0, 3); }
  };
}
