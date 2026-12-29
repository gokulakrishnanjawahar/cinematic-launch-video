// three-fx.js: real 3D objects, studio-lit, rendered to a transparent canvas inside the 2D scene.
import * as THREE from './vendor/three.module.js';
import { SVGLoader } from './vendor/SVGLoader.js';
import { E, prog, spring, wobble, lerp, tracks, sample } from './core.js';
export { THREE };

// A photo-studio environment: dark room, big softboxes. Gives metal and gloss something to reflect.
function studio(renderer, bright = 1) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(.32, .33, .36).multiplyScalar(bright);
  const box = (x, y, z, w, h, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
  box(0, 9, 2, 12, 5, 9); box(-9, 3, 4, 3, 10, 6); box(9, 1, 3, 2.4, 9, 4); box(0, 1, 11, 9, 3, 1.6); box(3, -8, 2, 12, 5, .5); box(-3, 4, -9, 14, 3, 3);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(sc, .025).texture; p.dispose(); return t;
}
export function custom(s, { w = 900, h = 900, fov = 28, z = 12, build, bright, ...st } = {}) {
  const n = s.div('', { width: w + 'px', height: h + 'px' }, st), cv = document.createElement('canvas'); n.el.append(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1.5); r.setSize(w, h); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.18;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, w / h, .1, 100); cam.position.z = z; sc.environment = studio(r, bright); sc.environmentIntensity = .62;
  const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(-4, 7, 6); sc.add(key);
  n.three = { r, sc, cam }; const up = build(sc, cam, THREE); n.tick(t => { if (n.el.style.visibility === 'hidden') return; up?.(t); r.render(sc, cam); }); return n;
}
const mats = {
  gloss: c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .24, metalness: 0, clearcoat: 1, clearcoatRoughness: .08 }),
  matte: c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .62, metalness: 0, sheen: .4 }),
  chrome: () => new THREE.MeshPhysicalMaterial({ color: '#e9ebef', roughness: .07, metalness: 1 }),
  metal: c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .22, metalness: 1, clearcoat: .5 }),
};
// Turn an SVG logo into bevelled geometry, centred, `size` units tall (or wide)
async function extrude(s, src, { size = 3, depth = .35, material = 'gloss', color, bevel = .035 } = {}) {
  const svg = await s.svg(src); const data = new SVGLoader().parse(new XMLSerializer().serializeToString(svg)), g = new THREE.Group(), vb = svg.getAttribute('viewBox')?.split(/[\s,]+/).map(Number) || [0, 0, 100, 100], k = size / Math.max(vb[2], vb[3]); let i = 0;
  for (const p of data.paths) { if (p.userData.style.fill === 'none') continue; const fill = color || (/^url/.test(p.userData.style.fill) ? s.accent : p.color); for (const sh of SVGLoader.createShapes(p)) { const geo = new THREE.ExtrudeGeometry(sh, { depth: depth / k, bevelEnabled: true, bevelThickness: bevel / k, bevelSize: bevel * .7 / k, bevelSegments: 5, curveSegments: 28 }); const m = new THREE.Mesh(geo, mats[material](new THREE.Color(fill))); m.position.z = i++ * .002 / k; g.add(m); } }
  if (!g.children.length) throw new Error(`No filled shapes in ${src}: use a logo SVG with solid fills for 3D`);
  g.scale.set(k, -k, k); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()); g.position.sub(c); const o = new THREE.Group(); o.add(g); return o;
}
// The logo as a physical object, spinning in and settling with a slow sway
export async function logo3d(s, { src = s.brand.logo, material = 'gloss', color, depth = .5, at = 0, turns = 1, size = 3.6, sway = .38, w = 1100, h = 1100, sound = 'impact', ...st } = {}) {
  const obj = await extrude(s, src, { size, depth, material, color, bevel: .05 }); if (sound) s.cue(at + .15, sound);
  const n = custom(s, { w, h, ...st, build: sc => { sc.add(obj); return t => { const k = spring(t - at, 1.1, .7); obj.rotation.set(.12 + .1 * wobble(t, 2), -turns * Math.PI * 2 * (1 - k) + sway * Math.sin(t * .9 - .5), .04 * wobble(t, 4)); obj.scale.setScalar(Math.max(.001, lerp(.2, 1, k))); }; } });
  n.fx = 'drop-shadow(0 44px 36px rgba(0,0,0,.24))'; return n.fade(at, .12);
}
// Keyring with two charms (dark tile, light disc) swinging from a metal ring
export async function keyring(s, { src = s.brand.logo, at = 0, w = 720, h = 800, tileColor = '#1b1c20', discColor = '#fbfbfc', logoColor, sound = 'keys', ...st } = {}) {
  if (sound) s.cue(at, sound); const a = await extrude(s, src, { size: 1.15, depth: .1, color: logoColor, bevel: .02 }), b = await extrude(s, src, { size: 1.05, depth: .1, color: logoColor, bevel: .02 });
  st.y = (st.y ?? 540) + h * .334; // x,y is the centre of the RING, so it can sit inside a line of text
  const n = custom(s, { w, h, z: 15, ...st, build: sc => {
    const ch = mats.chrome(), ring = new THREE.Mesh(new THREE.TorusGeometry(.92, .075, 24, 90), ch); ring.position.y = 2.5; ring.rotation.y = .5; sc.add(ring);
    const charm = (body, logo, off) => { const g = new THREE.Group(); g.position.set(off * .55, 1.75, 0); for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.TorusGeometry(.17, .042, 14, 36), ch); l.position.y = -.16 - i * .25; l.rotation.y = i % 2 ? 1.4 : .15; g.add(l); } const h = new THREE.Group(); h.position.y = -2.08; body.castShadow = true; h.add(body); logo.position.z = .24; h.add(logo); g.add(h); g.userData.h = h; sc.add(g); return g; };
    const rr = new THREE.Shape(), R = .42, S = .92; rr.moveTo(-S + R, -S); rr.lineTo(S - R, -S); rr.quadraticCurveTo(S, -S, S, -S + R); rr.lineTo(S, S - R); rr.quadraticCurveTo(S, S, S - R, S); rr.lineTo(-S + R, S); rr.quadraticCurveTo(-S, S, -S, S - R); rr.lineTo(-S, -S + R); rr.quadraticCurveTo(-S, -S, -S + R, -S);
    const tg = new THREE.ExtrudeGeometry(rr, { depth: .22, bevelEnabled: true, bevelSize: .09, bevelThickness: .09, bevelSegments: 8, curveSegments: 20 }); tg.translate(0, 0, -.11); const dg = new THREE.CylinderGeometry(.98, .98, .28, 80, 1); dg.rotateX(Math.PI / 2);
    const rim = new THREE.TorusGeometry(.98, .14, 24, 90), disc = new THREE.Mesh(dg, mats.gloss(discColor)); disc.add(new THREE.Mesh(rim, mats.gloss(discColor)));
    const A = charm(new THREE.Mesh(tg, mats.gloss(tileColor)), a, -1), B = charm(disc, b, 1);
    return t => { const d = Math.max(0, t - at), sw = Math.exp(-d * 1.5); A.rotation.z = -.42 + .62 * sw * Math.cos(d * 7.2) + .03 * wobble(t, 1); B.rotation.z = .4 - .6 * sw * Math.cos(d * 6.5 + .5) + .03 * wobble(t, 3); A.userData.h.rotation.y = .28 + .9 * sw * Math.sin(d * 5.1) + .1 * wobble(t, 6); B.userData.h.rotation.y = -.3 - .9 * sw * Math.sin(d * 4.6) + .1 * wobble(t, 8); ring.rotation.z = .1 * sw * Math.sin(d * 8); };
  } }); n.fx = 'drop-shadow(16px 30px 22px rgba(0,0,0,.22))'; return n.pop(at, { from: .5, f: 2.2, z: .6 });
}

// A device with your product on its screen. Real bezels, studio reflections, screen at true brightness
export async function device(s, src, { kind = 'laptop', x = 960, y = 540, w = 1500, h = 1000, at = 0, from = {}, pose, scroll, color, sway = 1, open = true, sound = 'whoosh', ...st } = {}) {
  const im = new Image(); im.src = s.asset(src); await im.decode().catch(() => { throw new Error('Screenshot failed to load: ' + src); }); if (sound) s.cue(at + .15, sound, { gain: .7 });
  const D = { laptop: [6.4, 4.1, .1, .14], monitor: [7, 4.05, .16, .12], tablet: [5.6, 4.1, .14, .2], phone: [2.15, 4.55, .13, .2] }[kind]; if (!D) throw new Error(`device kind "${kind}". Use laptop, monitor, tablet or phone`);
  const [dw, dh, dd, bz] = D, rad = { laptop: .16, monitor: .1, tablet: .26, phone: .38 }[kind], dark = color || (kind === 'laptop' || kind === 'monitor' ? '#b9bcc2' : '#2a2b30'), body = new THREE.MeshPhysicalMaterial({ color: dark, roughness: .32, metalness: .9, clearcoat: .3 }), black = new THREE.MeshPhysicalMaterial({ color: '#050506', roughness: .18, metalness: 0, clearcoat: 1, clearcoatRoughness: .05 });
  const rr = (a, b, r) => { const p = new THREE.Shape(), X = a / 2, Y = b / 2; p.moveTo(-X + r, -Y); p.lineTo(X - r, -Y); p.absarc(X - r, -Y + r, r, -Math.PI / 2, 0); p.lineTo(X, Y - r); p.absarc(X - r, Y - r, r, 0, Math.PI / 2); p.lineTo(-X + r, Y); p.absarc(-X + r, Y - r, r, Math.PI / 2, Math.PI); p.lineTo(-X, -Y + r); p.absarc(-X + r, -Y + r, r, Math.PI, Math.PI * 1.5); return p; };
  const slab = (a, b, r, d, m) => { const g = new THREE.ExtrudeGeometry(rr(a, b, r), { depth: d, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 5, curveSegments: 24 }); g.translate(0, 0, -d); return new THREE.Mesh(g, m); };
  const tex = new THREE.Texture(im); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.needsUpdate = true;
  const sw = dw - bz * 2, sh = dh - bz * 2, sg = new THREE.ShapeGeometry(rr(sw, sh, Math.max(.03, rad - bz * .8)), 24), uv = sg.attributes.uv, ps = sg.attributes.position, view = Math.min(1, (im.naturalWidth / im.naturalHeight) / (sw / sh)), wide = Math.min(1, (sw / sh) / (im.naturalWidth / im.naturalHeight)); // cover the screen, keep the top of the page
  for (let i = 0; i < ps.count; i++) uv.setXY(i, .5 + (ps.getX(i) / sw) * wide, 1 - (.5 - ps.getY(i) / sh) * view); const panel = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  const lid = new THREE.Group(); lid.add(slab(dw, dh, rad, dd, body)); const face = new THREE.Mesh(new THREE.ShapeGeometry(rr(dw - .02, dh - .02, rad), 24), black); face.position.z = .032; lid.add(face); panel.position.z = .036; lid.add(panel);
  const glare = new THREE.Mesh(sg.clone(), new THREE.MeshPhysicalMaterial({ color: '#000', roughness: .04, metalness: 0, clearcoat: 1, transparent: true, opacity: .07, envMapIntensity: 1.4, depthWrite: false })); glare.position.z = .04; lid.add(glare); const all = new THREE.Group();
  if (kind === 'phone') { const i = new THREE.Mesh(new THREE.ShapeGeometry(rr(.52, .15, .074), 20), black); i.position.set(0, dh / 2 - bz - .19, .05); lid.add(i); }
  let hinge; if (kind === 'laptop') { hinge = new THREE.Group(); lid.position.y = dh / 2; hinge.add(lid); hinge.position.y = -dh / 2; all.add(hinge); const base = slab(dw, 4.2, rad, .13, body); base.rotation.x = -Math.PI / 2; base.position.set(0, -dh / 2 - .06, 2.12); all.add(base); const k = new THREE.Mesh(new THREE.PlaneGeometry(dw * .86, 1.75), new THREE.MeshPhysicalMaterial({ color: '#101114', roughness: .7 })); k.rotation.x = -Math.PI / 2; k.position.set(0, -dh / 2 + .0, 1.35); all.add(k); const keyG = new THREE.BoxGeometry(.345, .03, .27), keyM = new THREE.MeshPhysicalMaterial({ color: '#1f2025', roughness: .55 }); for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) { const q = new THREE.Mesh(keyG, keyM); q.position.set((c - 6.5) * .392, -dh / 2 + .015, .66 + r * .345); all.add(q); } const pad = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.35), new THREE.MeshPhysicalMaterial({ color: '#a6a9b0', roughness: .4, metalness: .7 })); pad.rotation.x = -Math.PI / 2; pad.position.set(0, -dh / 2 + .004, 3.2); all.add(pad); }
  else all.add(lid);
  if (kind === 'monitor') { const neck = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, .16), body); neck.position.set(0, -dh / 2 - .45, -.32); all.add(neck); const foot = slab(2.5, 1.7, .12, .08, body); foot.rotation.x = -Math.PI / 2; foot.position.set(0, -dh / 2 - 1.2, .1); all.add(foot); }
  const F = { rx: 14, ry: kind === 'phone' ? -70 : -48, s: .72, x: 0, y: -1.2, ...from }, P = tracks(pose || [[at, F], [at + 1.5, { rx: 5, ry: kind === 'phone' ? -18 : -16, s: 1, x: 0, y: 0 }, 'outExpo']], 'inOutQuint'), rad_ = d => d * Math.PI / 180, SC = scroll && tracks(scroll.map(([t, y, e]) => [t, { y }, e || 'inOutQuint']));
  const n = custom(s, { w, h, z: 15, x, y, ...st, build: sc => { sc.add(all); all.position.y = 0; return t => { const g = (k, d) => (P[k] ? sample(P[k], t) : d); all.rotation.set(rad_(g('rx', 0) + 1.2 * sway * wobble(t * .8, 3)), rad_(g('ry', 0) + 2.4 * sway * wobble(t * .7, 1)), rad_(g('rz', 0))); all.position.set(g('x', 0), g('y', 0) + (kind === 'laptop' ? .5 : kind === 'monitor' ? .45 : 0) + .04 * wobble(t, 6), 0); all.scale.setScalar(g('s', 1)); if (hinge) hinge.rotation.x = open ? lerp(1.5, -.2, E('outQuint')(prog(t, at + .1, 1.3))) : -.2; if (SC) tex.offset.y = -Math.min(1 - view, sample(SC.y, t) / im.naturalHeight); }; } });
  n.fx = 'drop-shadow(0 50px 50px rgba(0,0,0,.32))'; return n.fade(at, .15);
}
