// The 3D map: real terrain, night lights or paper relief, moving ships, arcs and markers.
import { WebGLRenderer, Scene, PerspectiveCamera, ShaderMaterial, TextureLoader, Mesh, BufferGeometry, BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute, Vector2, Vector3, Vector4, Color, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, DoubleSide, LinearSRGBColorSpace } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { X, Z, merc, BOX, curve, clamp, mix, ease, seeded } from './geo.js';
const ASSETS = new URL('../', import.meta.url).href;  // works from any folder

// Every colour below is written exactly as it should look, with no conversion on the way to the screen.
const raw = c => typeof c === 'number' ? new Color().setHex(c, LinearSRGBColorSpace) : new Color().setStyle(c, LinearSRGBColorSpace);
const FOV = 28;
const INK = { night: raw(0x04050f), day: raw(0xf1eadb) };
const box4 = ([w, s, e, n]) => new Vector4(X(w), Z(n), X(e), Z(s));

const LAND_V = `
  uniform float ex; uniform vec4 box; varying vec2 vUv; varying float vD; varying vec3 vP; varying float vH;
  void main(){ vec3 p = (modelMatrix*vec4(position,1.)).xyz; vH = p.y; p.y *= ex; vP = p; vUv = vec2((p.x-box.x)/(box.z-box.x), 1.-(p.z-box.y)/(box.w-box.y));
    vec4 m = viewMatrix*vec4(p,1.); vD = -m.z; gl_Position = projectionMatrix*m; }`;
const LAND_F = `
  uniform sampler2D night, day; uniform float mixDay, feather, dist, dim, time; uniform vec3 ink; varying vec2 vUv; varying float vD; varying vec3 vP; varying float vH;
  float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  void main(){ vec3 a = texture2D(night,vUv).rgb; vec3 c = a; if(mixDay>.001) c = mix(a, texture2D(day,vUv).rgb, mixDay);
    vec2 e = min(vUv,1.-vUv); float edge = smoothstep(0.,feather,min(e.x,e.y));
    float sea = smoothstep(2.4e-3,0.,vH)*(1.-mixDay)*step(a.r,.12); float near = smoothstep(18.,3.,dist);
    if(sea*near>.01){ vec2 q = vP.xz*vec2(15.,34.); float w = ns(q+vec2(time*.10,time*.16))*ns(q*1.7-vec2(time*.12,-time*.09)); c += sea*near*vec3(.10,.13,.26)*smoothstep(.30,.85,w)*.55; }
    c *= dim; float far = smoothstep(dist*1.9, dist*4.2, vD);
    #ifdef INSET
      c = mix(c, ink, far); gl_FragColor = vec4(c, edge);
    #else
      c = mix(ink, c, edge); c = mix(c, ink, far); gl_FragColor = vec4(c,1.);
    #endif
  }`;

// Ships are drawn at a constant size on screen: a filled, glowing hull when tracked, an outline when dark.
const SHIP_V = `
  attribute vec3 pos; attribute vec4 st; uniform vec2 px; uniform float scale; varying vec2 q; varying vec4 vS; varying float vA;
  void main(){ vS = st; vec4 c = projectionMatrix*viewMatrix*vec4(pos.x,.0004,pos.y,1.); vec4 d = projectionMatrix*viewMatrix*vec4(pos.x+cos(pos.z)*.02,.0004,pos.y+sin(pos.z)*.02,1.);
    vec2 a = c.xy/c.w*px, b = d.xy/d.w*px; vec2 h = normalize(b-a+1e-5), n = vec2(-h.y,h.x); q = position.xy*vec2(26.,20.); vec2 o = (h*q.x+n*q.y)*scale; c.xy += o/px*c.w; vA = 1.; gl_Position = c; }`;
const SHIP_F = `
  uniform float mixDay, scale; varying vec2 q; varying vec4 vS;
  float hull(vec2 p){ float w = 2.7*(p.x>1.5 ? sqrt(max(0.,1.-pow((p.x-1.5)/7.2,1.7))) : mix(.80,1.,smoothstep(-8.,-5.6,p.x))); return max(max(abs(p.y)-w, -p.x-8.), p.x-8.7); }
  void main(){ float lit = vS.x, show = vS.y, ping = vS.z; if(show<.004) discard; float d = hull(q), aa = 1./scale*.8; float fill = smoothstep(aa,-aa,d), line = smoothstep(aa,-aa,abs(d+.45)-.72);
    float glow = exp(-dot(q*vec2(.12,.17),q*vec2(.12,.17)))*.75; float wake = smoothstep(1.6+(-q.x-7.)*.16,.2,abs(q.y))*smoothstep(-26.,-8.,q.x)*step(q.x,-7.)*.34;
    vec3 lamp = mix(vec3(1.,.86,.65), vec3(.66,.27,.13), mixDay), rim = mix(vec3(.72,.78,1.), vec3(.16,.22,.36), mixDay), body = mix(vec3(.03,.04,.1), vec3(.86,.88,.9), mixDay);
    vec4 L = vec4(lamp, max(fill, max(glow*(1.-mixDay*.6), wake))); vec4 K = vec4(mix(body,rim,max(line, ping*.9*fill)), max(max(fill*.82,line), max(ping*glow*1.2, wake*.45)));
    vec4 c = mix(K,L,lit); c.a *= show; gl_FragColor = c; }`;

// Ribbons: lines with a constant width on screen, optional dashes, a moving head and a fading tail.
const RIB_V = `
  attribute vec3 prv, nxt; attribute vec2 us; uniform vec2 px; uniform float width; varying vec2 vU;
  void main(){ mat4 M = projectionMatrix*viewMatrix; vec4 c = M*vec4(position,1.), a = M*vec4(prv,1.), b = M*vec4(nxt,1.); vec2 d = normalize(b.xy/b.w*px-a.xy/a.w*px+1e-6); vU = us; c.xy += vec2(-d.y,d.x)*us.y*(width*.5+1.)/px*c.w; gl_Position = c; }`;
const RIB_F = `
  uniform vec3 color; uniform float alpha, width, dash, head, tail, total, time, march; varying vec2 vU;
  void main(){ float e = 1.-smoothstep(width*.5-.6, width*.5+.6, abs(vU.y)*(width*.5+1.)); float a = alpha*e; float s = vU.x;
    if(dash>0.) a *= smoothstep(.0,.06,.52-abs(fract(s*total/dash-time*march)-.5)*2.+.02);
    if(head<1.) a *= step(s,head); if(tail>0.) a *= smoothstep(head-tail,head,s); if(a<.004) discard; gl_FragColor = vec4(color,a); }`;

const quad = () => { const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

export async function createTheatre(host, opt = {}) {
  const small = opt.small ?? Math.min(screen.width, screen.height) < 700;
  const base = opt.base || ASSETS + 'map/';
  const canvas = document.createElement('canvas'); canvas.className = 'theatre-canvas'; canvas.setAttribute('aria-hidden', 'true'); host.prepend(canvas);
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  const scene = new Scene(), cam = new PerspectiveCamera(FOV, 1, .01, 200); let theme = opt.theme || 'night';
  gl.outputColorSpace = LinearSRGBColorSpace; gl.setClearColor(INK[theme]); const tl = new TextureLoader();
  const tex = async n => { const t = await tl.loadAsync(base + n); t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); t.generateMipmaps = true; return t; };
  const res = small || gl.capabilities.maxTextureSize < 4096 ? 2048 : 4096;
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const U = { ex: { value: .5 }, time: { value: 0 }, dist: { value: 10 }, dim: { value: 1 }, mixDay: { value: theme === 'day' ? 1 : 0 }, ink: { value: INK[theme].clone() }, px: { value: new Vector2(1, 1) } };
  const lands = {};
  async function land(name, inset) {
    const which = theme === 'day' ? 'day' : 'night', other = which === 'day' ? 'night' : 'day';
    const [g, t] = await Promise.all([loader.loadAsync(`${base}${name}.glb`), tex(`${name}_${which}_${res}.webp`)]);
    const m = new ShaderMaterial({ vertexShader: LAND_V, fragmentShader: LAND_F, defines: inset ? { INSET: 1 } : {}, transparent: !!inset, uniforms: { ...U, night: { value: t }, day: { value: t }, box: { value: box4(BOX[name]) }, feather: { value: inset ? .07 : .035 } } });
    g.scene.traverse(o => { if (o.isMesh) { o.material = m; o.frustumCulled = false; o.renderOrder = inset ? 1 : 0; } }); if (inset) g.scene.position.y = .0002; scene.add(g.scene); lands[name] = { m, have: which, node: g.scene, load: async () => { m.uniforms[other].value = await tex(`${name}_${other}_${res}.webp`); } };
  }
  await land('theatre', false); const insetReady = land('strait', true).catch(() => {});
  if (!opt.lazyInset) await insetReady;

  // ---------------------------------------------------------------- camera
  const view = { lon: 54, lat: 26, span: 12, pitch: 30, bearing: 0, ox: 0, oy: 0, ...(opt.view || {}) }; let fly = null; const tmp = new Vector3(); let W = 1, H = 1, dirty = true, shake = { x: 0, y: 0 };
  function place() {
    const asp = W / H, fit = asp > 1 ? 1 : Math.max(asp, .62), d = (view.span / 2) / Math.tan(FOV / 2 * Math.PI / 180) / Math.max(asp * fit, .62), p = view.pitch * Math.PI / 180, b = (view.bearing + shake.x) * Math.PI / 180, tx = X(view.lon), tz = Z(view.lat), pp = p + shake.y * Math.PI / 180;
    cam.position.set(tx + d * Math.sin(pp) * Math.sin(b), d * Math.cos(pp), tz + d * Math.sin(pp) * Math.cos(b)); cam.up.set(-Math.sin(b), Math.cos(Math.PI / 2 - pp) < .02 ? 0 : .0001, -Math.cos(b)).normalize(); if (pp > .02) cam.up.set(0, 1, 0); cam.lookAt(tx, 0, tz);
    cam.near = d * .05; cam.far = d * 12; cam.setViewOffset(W, H, -view.ox * W, -view.oy * H, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.dist.value = d; U.ex.value = (opt.relief ?? 1) * clamp(.16 + d * .018, .16, .62);
  }
  function flyTo(to, ms = 2200) {
    dirty = true; if (!ms) { Object.assign(view, to); fly = null; place(); return Promise.resolve(); }
    return new Promise(done => { const from = { ...view }, end = { ...view, ...to }, gap = Math.hypot(end.lon - from.lon, end.lat - from.lat), top = Math.max(from.span, end.span, gap * 1.15); fly && fly.done(); fly = { from, end, t: 0, ms, hop: Math.max(0, Math.log(top / Math.max(from.span, end.span))) , done }; });
  }
  function stepFly(dt) {
    if (!fly) return; fly.t = Math.min(1, fly.t + dt * 1000 / fly.ms); const k = ease(fly.t), { from: a, end: b } = fly;
    for (const n of ['lon', 'lat', 'pitch', 'bearing', 'ox', 'oy']) view[n] = mix(a[n], b[n], k);
    view.span = Math.exp(mix(Math.log(a.span), Math.log(b.span), k) + Math.sin(Math.PI * k) * fly.hop * .8); if (fly.t >= 1) { const f = fly; fly = null; f.done(); }
  }

  // ---------------------------------------------------------------- ships (positions are illustrative)
  const MAXS = 170, sg = quad(), sPos = new InstancedBufferAttribute(new Float32Array(MAXS * 3), 3), sSt = new InstancedBufferAttribute(new Float32Array(MAXS * 4), 4); sg.setAttribute('pos', sPos); sg.setAttribute('st', sSt); sg.instanceCount = 0;
  const shipMat = new ShaderMaterial({ vertexShader: SHIP_V, fragmentShader: SHIP_F, transparent: true, depthTest: false, uniforms: { px: U.px, mixDay: U.mixDay, scale: { value: 1 } } }); const shipMesh = new Mesh(sg, shipMat); shipMesh.frustumCulled = false; shipMesh.renderOrder = 5; scene.add(shipMesh);
  const fleet = { lit: 0, dark: 0, litNow: 0, darkNow: 0, reveal: 1, revealNow: 1, sweep: -1, list: [] };
  function setLanes(lanes) { const r = seeded(7), L = lanes.map(l => ({ ...l, c: curve(l.pts) })); const list = []; const weight = L.reduce((s, l) => s + l.w, 0); for (let i = 0; i < MAXS; i++) { let k = r() * weight, l = L[0]; for (const m of L) { if ((k -= m.w) <= 0) { l = m; break; } } list.push({ l, t: r(), off: (r() - .5) * l.wide, v: (.85 + r() * .3) / l.c.length, a: 0, k: 0, ping: 0, rank: i }); } fleet.list = list; }
  function setShips({ lit, dark, reveal, lanes }, now) { if (lanes) setLanes(lanes); if (lit != null) fleet.lit = lit; if (dark != null) fleet.dark = dark; if (reveal != null) { if (reveal > fleet.reveal && !now) fleet.sweep = 0; fleet.reveal = reveal; } if (now) { fleet.litNow = fleet.lit; fleet.darkNow = fleet.dark; fleet.revealNow = fleet.reveal; fleet.list.forEach(s => { s.a = -1; }); } dirty = true; }
  function stepShips(dt, still) {
    const f = fleet; if (!f.list.length) { sg.instanceCount = 0; return; } const k = Math.min(1, dt * 2.2); f.litNow = mix(f.litNow, f.lit, k); f.darkNow = mix(f.darkNow, f.dark, k); if (f.sweep >= 0) { f.sweep += dt / 1.9; if (f.sweep > 1.25) f.sweep = -1; }
    const n = Math.min(MAXS, Math.ceil(Math.max(f.litNow + f.darkNow, f.lit + f.dark)) + 1), cx = X(56.35), cz = Z(26.35);
    for (let i = 0; i < n; i++) {
      const s = f.list[i]; if (!still) { s.t += dt * s.v * (opt.shipSpeed ?? .011); if (s.t > 1) s.t -= 1; } const p = s.l.c.at(s.t), ox = -Math.sin(p[2]) * s.off, oz = Math.cos(p[2]) * s.off, x = p[0] + ox, z = p[1] + oz;
      const lit = i < Math.round(f.litNow) ? 1 : 0, on = i < Math.round(f.litNow + f.darkNow) ? 1 : 0; let want = on * (lit ? 1 : f.reveal); if (f.sweep >= 0 && !lit) { const ang = ((Math.atan2(z - cz, x - cx) + Math.PI / 2 + Math.PI * 4) % (Math.PI * 2)) / (Math.PI * 2); if (ang > f.sweep) want = 0; else if (want && s.a < .1) s.ping = 1; }
      const end = Math.min(1, Math.min(s.t, 1 - s.t) / .05); if (s.a < 0) { s.a = want; s.k = lit; } s.a = mix(s.a, want, Math.min(1, dt * 5)); s.k = mix(s.k, lit, Math.min(1, dt * 4)); s.ping = Math.max(0, s.ping - dt * .9);
      sPos.setXYZ(i, x, z, p[2]); sSt.setXYZW(i, s.k, s.a * end, s.ping, 0);
    }
    sg.instanceCount = n; sPos.needsUpdate = sSt.needsUpdate = true; shipMat.uniforms.scale.value = clamp(mix(1.55, .7, (view.span - 4) / 16), .55, 1.6) * (small ? .8 : 1);
  }

  // ---------------------------------------------------------------- lines and arcs
  const ribs = new Map();
  function ribbon(id, pts, o = {}) {
    drop(id); const n = pts.length, P = new Float32Array(n * 6), A = new Float32Array(n * 6), B = new Float32Array(n * 6), S = new Float32Array(n * 4), I = []; let len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(...pts[i].map((v, j) => v - pts[i - 1][j]))); const T = len[n - 1] || 1;
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; for (let s = 0; s < 2; s++) { P.set(pts[i], (i * 2 + s) * 3); A.set(a, (i * 2 + s) * 3); B.set(b, (i * 2 + s) * 3); S.set([len[i] / T, s ? 1 : -1], (i * 2 + s) * 2); } if (i < n - 1) { const q = i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('prv', new BufferAttribute(A, 3)); g.setAttribute('nxt', new BufferAttribute(B, 3)); g.setAttribute('us', new BufferAttribute(S, 2)); g.setIndex(I);
    const m = new ShaderMaterial({ vertexShader: RIB_V, fragmentShader: RIB_F, transparent: true, depthTest: false, side: DoubleSide, uniforms: { px: U.px, time: U.time, color: { value: raw(o.color || '#ffdba6') }, alpha: { value: o.alpha ?? .8 }, width: { value: (o.width || 1.6) }, dash: { value: o.dash || 0 }, head: { value: o.head ?? 1 }, tail: { value: o.tail || 0 }, total: { value: T }, march: { value: o.march || 0 } } });
    const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = o.order || 3; scene.add(mesh); ribs.set(id, { mesh, m, o, t: 0 }); dirty = true; return m.uniforms;
  }
  function drop(id) { const r = ribs.get(id); if (r) { scene.remove(r.mesh); r.mesh.geometry.dispose(); r.m.dispose(); ribs.delete(id); dirty = true; } }
  const line = (id, lls, o) => ribbon(id, curve(lls, 14).pts.map(([x, z]) => [x, .0006, z]), o);
  function arc(id, a, b, o = {}) { const ax = X(a[0]), az = Z(a[1]), bx = X(b[0]), bz = Z(b[1]), d = Math.hypot(bx - ax, bz - az), h = d * (o.lift ?? .28), p = []; for (let i = 0; i <= 48; i++) { const t = i / 48; p.push([mix(ax, bx, t), Math.sin(Math.PI * t) * h + .001, mix(az, bz, t)]); } return ribbon(id, p, { tail: .55, head: 0, loop: o.loop ?? 2.6, delay: o.delay || 0, ...o }); }
  function circle(id, [lon, lat], km, o = {}) { const p = []; for (let i = 0; i <= 120; i++) { const t = i / 120 * Math.PI * 2, dLat = km / 111.32 * Math.sin(t), la = lat + dLat, dLon = km / (111.32 * Math.cos((lat + la) / 2 * Math.PI / 180)) * Math.cos(t); p.push([X(lon + dLon), .0005, Z(la)]); } return ribbon(id, p, o); }
  function stepRibs(dt) { let live = false; ribs.forEach(r => { if (r.o.loop) { r.t += dt; const c = (r.t - r.o.delay) / r.o.loop; r.m.uniforms.head.value = c < 0 ? 0 : (c % 1.35) * 1.12; live = true; } if (r.o.march) live = true; }); return live; }

  // ---------------------------------------------------------------- frame
  function project(lon, lat, h = 0) { tmp.set(X(lon), h, Z(lat)).project(cam); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H, tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1]; }
  const listeners = new Set(); let raf = 0, last = 0, visible = true, ambient = opt.ambient ?? true, dayGoal = U.mixDay.value, stopped = false;
  function resize() { const r = host.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); gl.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2)); gl.setSize(W, H, false); U.px.value.set(W / 2, H / 2); dirty = true; }
  // Flights run on the clock, so a slow machine skips frames instead of crawling.
  function frame(now) {
    raf = 0; if (stopped) return; const gap = (now - last) / 1000 || .016, dt = Math.min(.05, gap); last = now; stepFly(Math.min(.3, gap)); const live = stepRibs(dt); stepShips(dt, !ambient);
    if (Math.abs(U.mixDay.value - dayGoal) > .002) { U.mixDay.value = mix(U.mixDay.value, dayGoal, Math.min(1, dt * 5)); U.ink.value.copy(INK.night).lerp(INK.day, U.mixDay.value); gl.setClearColor(U.ink.value); dirty = true; } else if (U.mixDay.value !== dayGoal) { U.mixDay.value = dayGoal; dirty = true; }
    if (ambient) U.time.value += dt; if (dirty || fly || live || ambient) { place(); gl.render(scene, cam); listeners.forEach(f => f(project, view)); dirty = !!fly; }
    if (visible && (ambient || live || fly || dirty || Math.abs(U.mixDay.value - dayGoal) > .002)) kick();
  }
  const kick = () => { if (!raf && visible && !stopped) raf = requestAnimationFrame(frame); };
  const ro = new ResizeObserver(() => { resize(); kick(); }); ro.observe(host); resize();
  const io = new IntersectionObserver(e => { visible = e[0].isIntersecting && !document.hidden; if (visible) { last = performance.now(); kick(); } }, { rootMargin: '80px' }); io.observe(host);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) { last = performance.now(); kick(); } });
  place(); kick();
  const wrap = f => (...a) => { const r = f(...a); dirty = true; kick(); return r; };
  return {
    canvas, view, project, flyTo: wrap(flyTo), setShips: wrap(setShips), line: wrap(line), arc: wrap(arc), circle: wrap(circle), drop: wrap(drop), clear: wrap(pre => [...ribs.keys()].filter(k => !pre || k.startsWith(pre)).forEach(drop)), insetReady,
    nudge: (x, y) => { shake = { x, y }; dirty = true; kick(); }, onFrame: f => { listeners.add(f); dirty = true; kick(); return () => listeners.delete(f); }, setAmbient: v => { ambient = v; dirty = true; kick(); },
    dim: wrap(v => { U.dim.value = v; }), async setTheme(t) { if (t === theme) return; theme = t; await Promise.all(Object.values(lands).map(l => l.have === t || l.both ? 0 : l.load().then(() => { l.both = true; }))); dayGoal = t === 'day' ? 1 : 0; kick(); },
    renderNow() { place(); stepShips(0, true); gl.render(scene, cam); listeners.forEach(f => f(project, view)); }, destroy() { stopped = true; ro.disconnect(); io.disconnect(); gl.dispose(); canvas.remove(); }
  };
}
