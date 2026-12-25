// The model viewer: turn a machine by hand, zoom in, see it lit like the studio pictures.
import { WebGLRenderer, Scene, PerspectiveCamera, Group, Box3, Vector3, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, DirectionalLight, ACESFilmicToneMapping, Color, BackSide, DoubleSide, BoxGeometry, ShaderMaterial, SRGBColorSpace } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const UP = new Vector3(0, 1, 0), FOV = 26, rad = d => d * Math.PI / 180;

// The studio from the still pictures, rebuilt as reflections: warm key, strong cool rim, warm second rim, soft top, quiet fill.
// Angles are measured from the camera, so the lamps travel with it and the machine seems to turn on a table.
const LAMPS = [[48, 46, 8, '#ffe9cb', 11], [196, 24, 7, '#b4c3ff', 26], [140, 12, 5, '#ffd9a8', 17], [-20, 82, 13, '#eef0ff', 2.6], [-62, 12, 11, '#aab6dc', 1.5]];
const aim = (a, e, d = 1) => new Vector3(Math.sin(rad(a)) * Math.cos(rad(e)) * d, Math.sin(rad(e)) * d, Math.cos(rad(a)) * Math.cos(rad(e)) * d);
function softboxes(gl) {
  const s = new Scene(); s.add(new Mesh(new BoxGeometry(60, 60, 60), new MeshBasicMaterial({ color: new Color('#7f86a0').multiplyScalar(.30), side: BackSide })));
  for (const [a, e, w, c, k] of LAMPS) { const m = new Mesh(new PlaneGeometry(w, w), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide })); m.position.copy(aim(a, e, 12)); m.lookAt(0, 0, 0); s.add(m); }
  const g = new PMREMGenerator(gl), t = g.fromScene(s, .02).texture; g.dispose(); return t;
}
const SHADOW = { vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float k;void main(){float d=length(u);gl_FragColor=vec4(c,k*pow(max(0.,1.-d),1.7));}' };

export function createHangar(host, opt = {}) {
  const canvas = document.createElement('canvas'); canvas.className = 'hangar-canvas'; canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); host.prepend(canvas);
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); gl.outputColorSpace = SRGBColorSpace; gl.toneMapping = ACESFilmicToneMapping; gl.toneMappingExposure = .95;
  const scene = new Scene(), cam = new PerspectiveCamera(FOV, 1, .1, 5000), rig = new Group(); scene.add(rig); scene.environment = softboxes(gl); scene.environmentIntensity = 1;
  const key = new DirectionalLight('#ffe9cb', 1.1), rim = new DirectionalLight('#b4c3ff', 1.2); scene.add(key, rim);
  const floor = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({ ...SHADOW, transparent: true, depthWrite: false, uniforms: { c: { value: new Color(0, 0, 0) }, k: { value: .55 } } })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); const cache = new Map();
  let W = 1, H = 1, az = 40, el = 16, vAz = 0, zoom = 1, goalZoom = 1, idle = true, model = null, spins = [], R = 10, raf = 0, last = 0, visible = true, token = 0, grow = 1, centre = new Vector3(); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function frameBox() { // distance so the whole machine fits from any side
    const half = Math.max(R * .74 / Math.min(1, W / H * .92), R * .5); return half / Math.tan(rad(FOV / 2)) / zoom * 1.06; }
  function place() { const d = frameBox(), a = rad(az), e = rad(el); cam.position.set(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); cam.near = d * .02; cam.far = d * 6; cam.setViewOffset(W, H, -(opt.ox?.() || 0) * W, -(opt.oy?.() || 0) * H, W, H); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); const y = Math.PI / 2 - a; scene.environmentRotation.set(0, y, 0); key.position.copy(aim(48, 46)).applyAxisAngle(UP, y); rim.position.copy(aim(196, 24)).applyAxisAngle(UP, y); }
  function frame(now) { raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!drag) { az += vAz * dt; vAz *= Math.pow(.04, dt); if (idle && !calm) az += dt * 7; } zoom += (goalZoom - zoom) * Math.min(1, dt * 9); grow += (1 - grow) * Math.min(1, dt * 6); if (model) rig.scale.setScalar(.95 + .05 * grow); spins.forEach(([o, ax]) => { if (!calm) o.rotation[ax] += dt * 9; }); place(); gl.render(scene, cam);
    if (visible && ((idle && !calm) || drag || Math.abs(vAz) > .2 || Math.abs(goalZoom - zoom) > .002 || grow < .995 || (spins.length && !calm))) kick(); }
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };

  async function show(url, o = {}) {
    const my = ++token; let g = cache.get(url); if (!g) { g = loader.loadAsync(url).then(r => r.scene); cache.set(url, g); } const node = await g; if (my !== token) return;
    if (model) rig.remove(model); model = node; rig.add(node); spins = []; node.traverse(x => { const m = /^spin_([xyz])_/.exec(x.name); if (m) spins.push([x, { x: 'x', y: 'z', z: 'y' }[m[1]]]); if (x.isMesh && x.material) { x.material.envMapIntensity = 1; x.frustumCulled = false; } });
    const b = new Box3().setFromObject(node); if (!node.userData.home) { b.getCenter(centre); node.userData.home = node.position.clone().sub(centre); node.userData.size = b.getSize(new Vector3()); } node.position.copy(node.userData.home); const s = node.userData.size; R = s.length() / 2; const flat = Math.max(s.x, s.z) * 1.25; floor.scale.set(s.x * 1.3 + flat * .12, s.z * 1.3 + flat * .12, 1); floor.position.y = -s.y / 2 - R * .06;
    az = o.az != null ? -o.az : -40; el = o.el ?? 16; zoom = goalZoom = o.zoom || 1; vAz = 0; idle = true; grow = 0; canvas.setAttribute('aria-label', `${o.name || 'Model'}, 3D model. Drag or use the arrow keys to turn it.`); kick(); return s;
  }

  // Drag to turn, pinch or use the buttons to zoom. Vertical swipes still scroll the page.
  let drag = null; const touch = new Map(); let pinch = 0;
  canvas.addEventListener('pointerdown', e => { touch.set(e.pointerId, e); if (touch.size === 2) { const [a, b] = [...touch.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } drag = { x: e.clientX, y: e.clientY, t: performance.now() }; idle = false; canvas.setPointerCapture(e.pointerId); host.classList.add('held'); kick(); });
  canvas.addEventListener('pointermove', e => { if (!drag || !touch.has(e.pointerId)) return; touch.set(e.pointerId, e); if (touch.size === 2) { const [a, b] = [...touch.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); goalZoom = Math.min(4, Math.max(.8, goalZoom * d / (pinch || d))); pinch = d; return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now(); az += dx * .38; el = Math.min(80, Math.max(-28, el + dy * .28)); vAz = vAz * .5 + dx * .38 / Math.max(8, now - drag.t) * 1000 * .5; drag = { x: e.clientX, y: e.clientY, t: now }; kick(); });
  const up = e => { touch.delete(e.pointerId); if (!touch.size) { if (drag && performance.now() - drag.t > 90) vAz = 0; drag = null; host.classList.remove('held'); } kick(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key]; if (k) { e.preventDefault(); idle = false; az += k[0]; el = Math.min(80, Math.max(-28, el + k[1])); kick(); } if (e.key === '+' || e.key === '=') zoomBy(1.25); if (e.key === '-') zoomBy(.8); });
  function zoomBy(k) { goalZoom = Math.min(4, Math.max(.8, goalZoom * k)); idle = false; kick(); }
  function resize() { const r = host.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(W, H, false); cam.aspect = W / H; kick(); }
  new ResizeObserver(resize).observe(host); resize(); new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) { last = performance.now(); kick(); } }, { rootMargin: '60px' }).observe(host);
  function theme(light) { floor.material.uniforms.k.value = light ? .3 : .6; gl.toneMappingExposure = light ? 1.1 : .95; kick(); }
  return { _: { gl, scene, key, rim, kick }, show, zoomBy, theme, canvas, look: (a, e) => { az = -a; el = e; idle = false; kick(); }, get spinning() { return idle; }, set spinning(v) { idle = v; kick(); } };
}
