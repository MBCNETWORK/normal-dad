import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as TX from './textures.js';
import { createDad, animateDad } from './dad.js';
import * as AU from './audio.js';
import './style.css';

// ---------------- Design data (from the original Normal Dad design) ----------------
const HAZARDS = [
  { type: 'phone', name: 'XXX Phone', outcome: 'Your kid is glued to the phone with three X\u2019s open. Not good.' },
  { type: 'sculpture', name: 'Modern Art', outcome: 'Your kid became an art critic who thinks a twisted pipe is profound.' },
  { type: 'pills', name: 'Pills', outcome: 'Your kid is gaunt and chasing the next high.' },
  { type: 'cartoon', name: 'Corrupted Cartoon', outcome: 'Your kid quotes rainbow-wig characters and thinks that\u2019s normal.' },
  { type: 'boombox', name: 'Degenerate Rap', outcome: 'Your kid wears a do-rag and the headphones never come off.' },
  { type: 'frame', name: 'Empty Frame', outcome: 'Your kid thinks the universe is an accident and nothing matters.' },
  { type: 'trophy', name: 'Participation Trophy', outcome: 'Your kid is soft, entitled, and expects a trophy for existing.' },
  { type: 'kiosk', name: 'Self-Checkout', outcome: 'Your kid screams at machines and can\u2019t handle real life.' },
  { type: 'tiktok', name: 'Vape Influencer', outcome: 'Your kid is a vape cloud with a phone for a face.' },
  { type: 'chain', name: 'Gold Chain', outcome: 'Your kid sags the pants and pretends he\u2019s from the streets.' },
  { type: 'lottery', name: 'Lottery Cash', outcome: 'Your kid chases get-rich-quick schemes and never builds anything.' },
];
const POWERS = [
  { type: 'rosary', name: 'Rosary Shield' },
  { type: 'coffee', name: 'Coffee Speed' },
  { type: 'books', name: 'Library Force Field' },
  { type: 'confession', name: 'Confession Grace' },
];
const STANDEES = ['cartoon', 'tiktok', 'kiosk', 'sculpture']; // tall hazards: must change lanes
const WIN_DIST = 2000, MAX_HITS = 3;
const LANE_X = [-2.3, 0, 2.3];
const $ = (id) => document.getElementById(id);

// ---------------- Renderer / scene ----------------
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
let dpr = Math.min(window.devicePixelRatio || 1, 2), maxDpr = dpr;
renderer.setPixelRatio(dpr);

const scene = new THREE.Scene();
scene.background = TX.skyTexture();
scene.fog = new THREE.Fog(0xcfe6f2, 55, 150);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 260);
const hemi = new THREE.HemisphereLight(0xbfe3ff, 0x6a5a3a, 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d6, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 10, bottom: -14, near: 1, far: 40 });
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w < h ? 68 : 55; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------------- Assets ----------------
const images = {};
async function loadImages(onProgress) {
  const keys = ['dad', ...HAZARDS.map((h) => h.type), ...POWERS.map((p) => p.type)];
  let done = 0;
  await Promise.all(keys.map((k) => new Promise((res) => {
    const img = new Image();
    img.onload = () => { images[k] = img; onProgress(++done / keys.length); res(); };
    img.onerror = () => { onProgress(++done / keys.length); res(); };
    img.src = import.meta.env.BASE_URL + 'sprites/' + k + '.webp';
  })));
}
const spriteTex = {};
function getSpriteTex(k) {
  if (!spriteTex[k]) { const t = new THREE.Texture(images[k]); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.anisotropy = 4; spriteTex[k] = t; }
  return spriteTex[k];
}

// ---------------- World: track, ground, skyline ----------------
const TRACK_LEN = 220;
const world = new THREE.Group(); scene.add(world);
const trackTex = TX.trackTexture(); trackTex.repeat.set(1, TRACK_LEN / 4);
const trackMat = new THREE.MeshStandardMaterial({ map: trackTex, roughness: 0.95 });
for (const x of LANE_X) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, TRACK_LEN), trackMat);
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.01, -TRACK_LEN / 2 + 20); m.receiveShadow = true; world.add(m);
}
const railMat = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.9, roughness: 0.3 });
const railGeo = new THREE.BoxGeometry(0.09, 0.12, TRACK_LEN);
for (const x of LANE_X) for (const o of [-0.55, 0.55]) {
  const r = new THREE.Mesh(railGeo, railMat); r.position.set(x + o, 0.07, -TRACK_LEN / 2 + 20); r.receiveShadow = true; world.add(r);
}
const groundTex = TX.groundTexture(); groundTex.repeat.set(4, TRACK_LEN / 6);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(10, TRACK_LEN), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -TRACK_LEN / 2 + 20); ground.receiveShadow = true; world.add(ground);
const grassTex = TX.grassTexture(); grassTex.repeat.set(10, TRACK_LEN / 6);
for (const s of [-1, 1]) {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(60, TRACK_LEN), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
  g.rotation.x = -Math.PI / 2; g.position.set(s * 35, -0.02, -TRACK_LEN / 2 + 20); g.receiveShadow = true; world.add(g);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, TRACK_LEN), new THREE.MeshStandardMaterial({ color: 0xc9c2b4, roughness: 0.9 }));
  wall.position.set(s * 5.1, 0.3, -TRACK_LEN / 2 + 20); wall.receiveShadow = true; world.add(wall);
}
const skyline = new THREE.Mesh(new THREE.PlaneGeometry(520, 130), new THREE.MeshBasicMaterial({ map: TX.skylineTexture(), transparent: true, fog: false, depthWrite: false }));
skyline.position.set(0, 40, -230); scene.add(skyline);

// ---------------- Scenery pool (houses, church, trees, lamps) recycled along the track ----------------
const scenery = [];
const SCENERY_SPAN = 180;
function buildScenery() {
  const houseMats = [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial({ map: TX.houseTexture(i), roughness: 0.85 }));
  const roofMats = ['#b8442e', '#4a5a7a', '#6b4a3a', '#2f6b4f'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
  const roofGeo = new THREE.CylinderGeometry(0, 1, 1, 4, 1); roofGeo.rotateY(Math.PI / 4);
  const churchMat = new THREE.MeshStandardMaterial({ map: TX.churchTexture(), roughness: 0.85 });
  const stone = new THREE.MeshStandardMaterial({ color: 0xe0d4ba, roughness: 0.9 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc84a, metalness: 1, roughness: 0.25, emissive: 0x3a2400 });
  const trunk = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 1 });
  const leaf = [0x3f9a3a, 0x58b343, 0x2f7f3a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true }));
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, metalness: 0.6, roughness: 0.4 });
  const bulb = new THREE.MeshStandardMaterial({ color: 0xfff1c0, emissive: 0xffd27a, emissiveIntensity: 1.5 });
  const box = new THREE.BoxGeometry(1, 1, 1), ico = new THREE.IcosahedronGeometry(1, 0), cyl = new THREE.CylinderGeometry(1, 1, 1, 8);

  function house() {
    const g = new THREE.Group(), w = 6 + Math.random() * 3, h = 4.5 + Math.random() * 4, d = 7 + Math.random() * 4;
    const b = new THREE.Mesh(box, houseMats[(Math.random() * 6) | 0]); b.scale.set(w, h, d); b.position.y = h / 2; b.castShadow = false; b.receiveShadow = true; g.add(b);
    const r = new THREE.Mesh(roofGeo, roofMats[(Math.random() * 4) | 0]); r.scale.set(w * 0.78, 2.6, d * 0.78); r.position.y = h + 1.3; g.add(r);
    g.userData.len = d + 2; return g;
  }
  function church() {
    const g = new THREE.Group();
    const b = new THREE.Mesh(box, churchMat); b.scale.set(8, 8, 12); b.position.y = 4; g.add(b);
    const r = new THREE.Mesh(roofGeo, roofMats[0]); r.scale.set(6.5, 3.5, 9.5); r.position.y = 9.75; g.add(r);
    const tower = new THREE.Mesh(box, stone); tower.scale.set(3, 14, 3); tower.position.set(0, 7, 6); g.add(tower);
    const sp = new THREE.Mesh(roofGeo, roofMats[1]); sp.scale.set(2.4, 6, 2.4); sp.position.set(0, 17, 6); g.add(sp);
    const c1 = new THREE.Mesh(box, gold); c1.scale.set(0.25, 2.2, 0.25); c1.position.set(0, 21, 6); g.add(c1);
    const c2 = new THREE.Mesh(box, gold); c2.scale.set(1.3, 0.25, 0.25); c2.position.set(0, 21.4, 6); g.add(c2);
    g.userData.len = 16; return g;
  }
  function tree() {
    const g = new THREE.Group(), s = 0.8 + Math.random() * 0.6;
    const t = new THREE.Mesh(cyl, trunk); t.scale.set(0.25 * s, 2.4 * s, 0.25 * s); t.position.y = 1.2 * s; t.castShadow = true; g.add(t);
    for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(ico, leaf[i % 3]); const r = (1.4 - i * 0.25) * s; l.scale.setScalar(r); l.position.set((Math.random() - .5) * .6, (2.6 + i * 0.9) * s, (Math.random() - .5) * .6); l.castShadow = i === 0; g.add(l); }
    g.userData.len = 4; return g;
  }
  function lamp() {
    const g = new THREE.Group();
    const p = new THREE.Mesh(cyl, lampMat); p.scale.set(0.08, 4.2, 0.08); p.position.y = 2.1; g.add(p);
    const a = new THREE.Mesh(box, lampMat); a.scale.set(1, 0.08, 0.08); a.position.set(-0.45, 4.15, 0); g.add(a);
    const bl = new THREE.Mesh(box, bulb); bl.scale.set(0.35, 0.16, 0.25); bl.position.set(-0.85, 4.05, 0); g.add(bl);
    g.userData.len = 0; g.userData.lamp = true; return g;
  }
  for (const side of [-1, 1]) {
    let d = -20;
    while (d < SCENERY_SPAN - 20) {
      const r = Math.random();
      const obj = r < 0.05 ? church() : r < 0.62 ? house() : tree();
      const len = obj.userData.len;
      obj.userData.side = side; obj.userData.d = d + len / 2;
      obj.userData.x = side * (len === 4 ? 7 + Math.random() * 2 : len === 16 ? 16 : 11 + Math.random() * 1.5);
      if (len === 16) obj.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      world.add(obj); scenery.push(obj); d += len + 1 + Math.random() * 2;
    }
    for (let d2 = 0; d2 < SCENERY_SPAN; d2 += 30) {
      const l = lamp(); l.userData.d = d2; l.userData.x = side * 4.6; if (side < 0) l.rotation.y = Math.PI; world.add(l); scenery.push(l);
    }
  }
}

// ---------------- Pools: obstacles, coins, power-ups, particles ----------------
const objects = []; // active gameplay objects
const stripeMat = new THREE.MeshStandardMaterial({ map: TX.stripeTexture(), roughness: 0.6 });
const postMat = new THREE.MeshStandardMaterial({ color: 0x404754, metalness: 0.7, roughness: 0.35 });
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const planeGeo = new THREE.PlaneGeometry(1, 1);
const signMats = {}, spriteMats = {}, trainMats = {};
const TRAIN_COLORS = [['#2f6fd6', '#1d47a0'], ['#ffc21a', '#e08a00'], ['#d83a3a', '#9e1f1f'], ['#3aa65a', '#22703a']];
function signMat(k) { const h = HAZARDS.find((x) => x.type === k); return signMats[k] ??= new THREE.MeshStandardMaterial({ map: TX.signBoard(images[k], h.name), roughness: 0.5 }); }
function spriteMat(k) { return spriteMats[k] ??= new THREE.MeshBasicMaterial({ map: getSpriteTex(k), transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, toneMapped: false }); }
function trainMat(k, ci) {
  const key = k + ci;
  if (!trainMats[key]) {
    const h = HAZARDS.find((x) => x.type === k), col = TRAIN_COLORS[ci];
    const side = new THREE.MeshStandardMaterial({ map: TX.trainSide(images[k], col, h.name), roughness: 0.45, metalness: 0.2 });
    const front = new THREE.MeshStandardMaterial({ map: TX.trainFront(col), roughness: 0.4, metalness: 0.2 });
    const top = new THREE.MeshStandardMaterial({ color: 0x8d949e, roughness: 0.5, metalness: 0.5 });
    trainMats[key] = [side, side, top, top, front, front];
  }
  return trainMats[key];
}
const glowTex = TX.radial('rgba(255,240,170,1)', 'rgba(255,200,60,0)');
const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const blobMat = new THREE.MeshBasicMaterial({ map: TX.radial('rgba(0,0,0,0.55)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false });

function addObj(group, data) { group.userData = data; world.add(group); objects.push(group); return group; }

function makeLow(lane, d, k) { // knee-high barricade with hazard sign: JUMP
  const g = new THREE.Group();
  for (const s of [-0.85, 0.85]) { const p = new THREE.Mesh(boxGeo, postMat); p.scale.set(0.12, 1.0, 0.12); p.position.set(s, 0.5, 0); p.castShadow = true; g.add(p); }
  const bar = new THREE.Mesh(boxGeo, stripeMat); bar.scale.set(1.95, 0.42, 0.14); bar.position.y = 0.78; bar.castShadow = true; g.add(bar);
  const sign = new THREE.Mesh(planeGeo, signMat(k)); sign.scale.set(0.95, 0.95, 1); sign.position.set(0, 0.62, 0.09); g.add(sign);
  return addObj(g, { kind: 'low', lane, d, k, zLen: 0.5 });
}
function makeHigh(lane, d, k) { // overhead gantry with hanging hazard sign: SLIDE
  const g = new THREE.Group();
  for (const s of [-0.98, 0.98]) { const p = new THREE.Mesh(boxGeo, postMat); p.scale.set(0.14, 2.9, 0.14); p.position.set(s, 1.45, 0); p.castShadow = true; g.add(p); }
  const bar = new THREE.Mesh(boxGeo, stripeMat); bar.scale.set(2.1, 0.5, 0.16); bar.position.y = 2.65; bar.castShadow = true; g.add(bar);
  const sign = new THREE.Mesh(boxGeo, [postMat, postMat, postMat, postMat, signMat(k), signMat(k)]); sign.scale.set(1.5, 1.35, 0.06); sign.position.set(0, 1.78, 0); sign.castShadow = true; g.add(sign);
  return addObj(g, { kind: 'high', lane, d, k, zLen: 0.4 });
}
function makeStandee(lane, d, k) { // tall character cut-out on a base: CHANGE LANES
  const g = new THREE.Group();
  const base = new THREE.Mesh(boxGeo, stripeMat); base.scale.set(1.7, 0.35, 0.8); base.position.y = 0.17; base.castShadow = true; g.add(base);
  const sp = new THREE.Mesh(planeGeo, spriteMat(k)); sp.scale.set(2.3, 2.3, 1); sp.position.y = 1.5; sp.castShadow = true; g.add(sp);
  const back = new THREE.Mesh(planeGeo, glowMat); back.scale.set(3.2, 3.2, 1); back.position.set(0, 1.5, -0.05); back.material = new THREE.MeshBasicMaterial({ map: TX.radial('rgba(255,60,90,.55)', 'rgba(255,0,60,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); g.add(back);
  return addObj(g, { kind: 'stand', lane, d, k, zLen: 0.6, bob: Math.random() * 6 });
}
function makeTrain(lane, d, k, moving) {
  const g = new THREE.Group();
  const len = 13;
  const body = new THREE.Mesh(boxGeo, trainMat(k, (Math.random() * TRAIN_COLORS.length) | 0)); body.scale.set(2.05, 3.0, len); body.position.y = 1.75; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, len, 12, 1, false, 0, Math.PI), postMat); roof.rotation.set(Math.PI / 2, Math.PI / 2, 0); roof.rotation.order = 'YXZ'; roof.scale.set(1, 1, 0.35); roof.position.y = 3.25;
  const under = new THREE.Mesh(boxGeo, postMat); under.scale.set(1.7, 0.5, len - 1); under.position.y = 0.28; g.add(under);
  if (moving) { const l = new THREE.PointLight(0xfff2c0, 0, 0); g.userData.light = l; }
  return addObj(g, { kind: 'train', lane, d: d + len / 2, k, zLen: len, moving });
}
// coins: one InstancedMesh
const MAX_COINS = 120;
const coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 20); coinGeo.rotateX(Math.PI / 2);
const coinMat = new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 1, roughness: 0.22, emissive: 0x6a4200, emissiveIntensity: 0.6 });
const coinMesh = new THREE.InstancedMesh(coinGeo, coinMat, MAX_COINS); coinMesh.castShadow = true; coinMesh.frustumCulled = false; world.add(coinMesh);
const coins = []; // {lane,d,y,alive}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
function addCoin(lane, d, y = 0.75) { if (coins.length < MAX_COINS) coins.push({ lane, d, y, x: LANE_X[lane], alive: true }); }

function makePower(lane, d, k) {
  const g = new THREE.Group();
  const glow = new THREE.Mesh(planeGeo, glowMat); glow.scale.setScalar(2.2); g.add(glow);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: 0xfff1a0, toneMapped: false })); g.add(ring);
  const sp = new THREE.Mesh(planeGeo, spriteMat(k)); sp.scale.setScalar(1.1); sp.position.z = 0.02; g.add(sp);
  g.userData.sp = sp; g.userData.ring = ring;
  return addObj(g, { kind: 'power', lane, d, k, zLen: 0.8, sp, ring });
}

// particles (one Points cloud)
const PCOUNT = 260;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(PCOUNT * 3), pCol = new Float32Array(PCOUNT * 3);
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pMat = new THREE.PointsMaterial({ size: 0.22, map: TX.radial('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const points = new THREE.Points(pGeo, pMat); points.frustumCulled = false; scene.add(points);
const parts = Array.from({ length: PCOUNT }, () => ({ life: 0, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, g: 0 }));
let pIdx = 0;
function burst(x, y, z, n, color, spd = 4, grav = 9) {
  const c = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    const p = parts[pIdx]; const j = pIdx; pIdx = (pIdx + 1) % PCOUNT;
    p.life = 0.5 + Math.random() * 0.5; p.x = x; p.y = y; p.z = z;
    p.vx = (Math.random() - .5) * spd; p.vy = Math.random() * spd; p.vz = (Math.random() - .5) * spd; p.g = grav;
    pCol[j * 3] = c.r; pCol[j * 3 + 1] = c.g; pCol[j * 3 + 2] = c.b;
  }
  pGeo.attributes.color.needsUpdate = true;
}

// ---------------- Player ----------------
const dad = createDad(); dad.rotation.y = 0; scene.add(dad);
const blob = new THREE.Mesh(planeGeo, blobMat); blob.rotation.x = -Math.PI / 2; blob.scale.set(1.2, 1.2, 1); blob.position.y = 0.03; scene.add(blob);
const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 16), new THREE.MeshBasicMaterial({ color: 0x66e0ff, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
bubble.visible = false; scene.add(bubble);
const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffe27a, toneMapped: false })); halo.rotation.x = Math.PI / 2; halo.visible = false; scene.add(halo);
const aura = new THREE.Mesh(planeGeo, glowMat); aura.scale.setScalar(3); aura.visible = false; scene.add(aura);

// ---------------- Game state ----------------
const S = {
  mode: 'loading', dist: 0, speed: 14, lane: 1, x: 0, prevLane: 1, y: 0, vy: 0, grounded: true,
  slideT: 0, runT: 0, hits: 0, hitCounts: {}, inv: 0, shield: 0, coffee: 0, books: 0, confession: 0,
  coins: 0, score: 0, nextRow: 40, nextPower: 180, shake: 0, fallT: 0, best: +(localStorage.getItem('normalDadHigh') || 0), lean: 0,
};
const SLIDE_TIME = 0.75, GRAV = 34, JUMP_V = 11.5;

function resetGame() {
  for (const o of objects) world.remove(o);
  objects.length = 0; coins.length = 0;
  Object.assign(S, { dist: 0, speed: 14, lane: 1, x: 0, prevLane: 1, y: 0, vy: 0, grounded: true, slideT: 0, runT: 0, hits: 0, hitCounts: {}, inv: 0, shield: 0, coffee: 0, books: 0, confession: 0, coins: 0, score: 0, nextRow: 45, nextPower: 160, shake: 0, fallT: 0, lean: 0 });
  for (let i = 0; i < 10; i++) addCoin(1, 14 + i * 2.2);
}

// ---------------- Level generator (always leaves a way through) ----------------
const pick = (a) => a[(Math.random() * a.length) | 0];
function hazardK() { return pick(HAZARDS).type; }
function spawnRow(d) {
  const lvl = Math.min(1, S.dist / 1500);
  const r = Math.random();
  const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
  let gap = 20 + Math.random() * 10 - lvl * 4;
  if (r < 0.26) { // trains block 1-2 lanes; free lane gets coins
    const n = Math.random() < 0.35 + lvl * 0.3 ? 2 : 1;
    for (let i = 0; i < n; i++) makeTrain(lanes[i], d, hazardK(), S.dist > 450 && Math.random() < 0.25 + lvl * 0.3);
    for (let i = 0; i < 6; i++) addCoin(lanes[2], d + i * 2.2);
    gap += 14;
  } else if (r < 0.5) { // 2 barriers + 1 free lane
    makeLow(lanes[0], d, hazardK());
    (Math.random() < 0.5 ? makeHigh : makeLow)(lanes[1], d, hazardK());
    for (let i = 0; i < 5; i++) addCoin(lanes[2], d - 4 + i * 2.2);
  } else if (r < 0.72) { // single jump/slide barrier with coin arc over it
    const low = Math.random() < 0.55;
    const k = hazardK();
    (low ? makeLow : makeHigh)(lanes[0], d, k);
    for (let i = -3; i <= 3; i++) addCoin(lanes[0], d + i * 1.6, low ? 0.75 + 1.6 * (1 - (i / 3.5) ** 2) : 0.55);
    if (lvl > 0.3 && Math.random() < 0.5) makeStandee(lanes[1], d + 6, pick(STANDEES));
  } else if (r < 0.88) { // character standees
    makeStandee(lanes[0], d, pick(STANDEES));
    if (Math.random() < 0.4 + lvl * 0.4) makeLow(lanes[1], d + 8, hazardK());
    for (let i = 0; i < 6; i++) addCoin(lanes[2], d - 2 + i * 2.2);
  } else { // all three lanes barred, but each jumpable/slidable
    for (const l of lanes) (Math.random() < 0.5 ? makeLow : makeHigh)(l, d, hazardK());
    gap += 4;
  }
  if (S.dist + 120 > S.nextPower) {
    const used = new Set(objects.filter((o) => Math.abs(o.userData.d - (d + gap / 2)) < 10).map((o) => o.userData.lane));
    const free = [0, 1, 2].find((l) => !used.has(l));
    if (free !== undefined) makePower(free, d + gap / 2, pick(POWERS).type);
    S.nextPower += 220 + Math.random() * 120;
  }
  return gap * (S.speed / 14) ** 0.6;
}

// ---------------- Input: swipe + tap + keyboard ----------------
let sx = 0, sy = 0, swiping = false, swiped = false;
canvas.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; swiping = true; swiped = false; AU.unlock(); });
canvas.addEventListener('pointermove', (e) => {
  if (!swiping || swiped) return;
  const dx = e.clientX - sx, dy = e.clientY - sy, th = Math.min(40, innerWidth * 0.06);
  if (Math.hypot(dx, dy) < th) return;
  swiped = true;
  if (Math.abs(dx) > Math.abs(dy)) act(dx > 0 ? 'right' : 'left'); else act(dy < 0 ? 'up' : 'down');
});
const endSwipe = () => { if (swiping && !swiped) act('up'); swiping = false; }; // tap = jump
canvas.addEventListener('pointerup', endSwipe);
canvas.addEventListener('pointercancel', () => { swiping = false; });
addEventListener('keydown', (e) => {
  const map = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down' };
  if (map[e.code]) { e.preventDefault(); if (!e.repeat) act(map[e.code]); }
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  if (e.code === 'Enter' && (S.mode === 'title' || S.mode === 'over' || S.mode === 'win')) startGame();
});
function act(a) {
  if (S.mode !== 'play') return;
  if (a === 'left' || a === 'right') {
    const nl = Math.max(0, Math.min(2, S.lane + (a === 'left' ? -1 : 1)));
    if (nl !== S.lane) { S.prevLane = S.lane; S.lane = nl; S.lean = a === 'left' ? 0.35 : -0.35; AU.sfx('lane'); }
  } else if (a === 'up') {
    if (S.grounded) { S.vy = JUMP_V; S.grounded = false; S.slideT = 0; AU.sfx('jump'); }
  } else if (a === 'down') {
    if (!S.grounded) S.vy = -22; // fast drop
    S.slideT = SLIDE_TIME; AU.sfx('slide');
  }
}

// ---------------- UI ----------------
const ui = { hud: $('hud'), score: $('score'), coins: $('coins'), hearts: $('hearts'), dist: $('dist'), fill: $('journeyFill'), powers: $('powers'), toast: $('toast') };
function show(id) { for (const s of ['loading', 'title', 'paused', 'over', 'win']) $(s).classList.toggle('hidden', s !== id); ui.hud.classList.toggle('hidden', !(id === null || id === 'paused')); }
let toastTimer = 0;
function toast(msg) { ui.toast.textContent = msg; ui.toast.classList.add('show'); toastTimer = 1.4; }
function renderHearts() { ui.hearts.innerHTML = ''; for (let i = 0; i < MAX_HITS; i++) { const s = document.createElement('span'); s.textContent = '\u2764\uFE0F'; if (i >= MAX_HITS - S.hits) s.className = 'lost'; ui.hearts.appendChild(s); } }
let powersKey = '';
function renderPowers() {
  const list = [];
  if (S.shield) list.push(['rosary', 1, 'x' + S.shield]);
  if (S.coffee > 0) list.push(['coffee', S.coffee / 6, '']);
  if (S.books > 0) list.push(['books', S.books / 6, '']);
  if (S.confession > 0) list.push(['confession', S.confession / 7, '']);
  const key = list.map((l) => l[0] + l[2]).join();
  if (key !== powersKey) {
    powersKey = key;
    ui.powers.innerHTML = list.map((l) => '<div class="power"><img src="' + import.meta.env.BASE_URL + 'sprites/' + l[0] + '.webp"><div class="bar"></div><span class="n">' + l[2] + '</span></div>').join('');
  }
  ui.powers.querySelectorAll('.bar').forEach((b, i) => { b.style.width = (Math.max(0, Math.min(1, list[i][1])) * 100) + '%'; });
}
function updateMute() { $('muteBtn').textContent = 'Sound: ' + (AU.isMuted() ? 'Off' : 'On'); }
$('muteBtn').onclick = () => { AU.unlock(); AU.setMuted(!AU.isMuted()); updateMute(); AU.sfx('click'); };
$('startBtn').onclick = $('retryBtn').onclick = $('againBtn').onclick = () => startGame();
$('menuBtn').onclick = $('winMenuBtn').onclick = $('quitBtn').onclick = () => toTitle();
$('pauseBtn').onclick = () => togglePause();
$('resumeBtn').onclick = () => togglePause();
document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'play') togglePause(); });

function toTitle() { S.mode = 'title'; AU.stopMusic(); $('bestTitle').textContent = S.best; resetGame(); show('title'); }
function startGame() {
  AU.unlock(); AU.sfx('click'); resetGame(); S.mode = 'play'; show(null); renderHearts(); AU.startMusic();
}
function togglePause() {
  if (S.mode === 'play') { S.mode = 'paused'; show('paused'); AU.stopMusic(); }
  else if (S.mode === 'paused') { S.mode = 'play'; show(null); AU.unlock(); AU.startMusic(); }
}
function saveBest() { const nb = S.score > S.best; if (nb) { S.best = S.score; localStorage.setItem('normalDadHigh', String(S.best)); } return nb; }
function gameOver() {
  S.mode = 'dying'; S.fallT = 0; AU.stopMusic(); AU.sfx('over');
  let worst = 'trophy', max = 0;
  for (const k in S.hitCounts) if (S.hitCounts[k] > max) { max = S.hitCounts[k]; worst = k; }
  const hz = HAZARDS.find((h) => h.type === worst) || HAZARDS[0];
  const nb = saveBest();
  $('outcomeText').textContent = hz.outcome;
  $('outcomeImg').src = import.meta.env.BASE_URL + 'sprites/' + hz.type + '.webp';
  $('finalScore').textContent = S.score; $('finalDist').textContent = Math.floor(S.dist) + 'm'; $('finalBest').textContent = S.best;
  $('newBest').classList.toggle('hidden', !nb);
  setTimeout(() => { if (S.mode === 'dying') { S.mode = 'over'; show('over'); } }, 1300);
}
function winGame() {
  S.mode = 'win'; AU.stopMusic(); AU.sfx('win'); saveBest();
  $('winScore').textContent = S.score; $('winBest').textContent = S.best; show('win');
}

// ---------------- Hit handling ----------------
function protectedNow() { return S.inv > 0 || S.books > 0 || S.confession > 0; }
function takeHit(o) {
  o.userData.hit = true;
  const px = S.x, py = S.y + 1;
  if (S.books > 0 || S.confession > 0) { burst(px, py, -0.8, 24, S.books > 0 ? '#66e0ff' : '#ffe27a', 7); AU.sfx('shield'); if (o.userData.kind !== 'train') o.visible = false; return; }
  if (S.inv > 0) return;
  if (S.shield > 0) { S.shield--; S.inv = 1.2; burst(px, py, -0.8, 30, '#ffd86b', 7); AU.sfx('shield'); toast('Rosary saved you!'); if (o.userData.kind !== 'train') o.visible = false; return; }
  S.hits++; S.hitCounts[o.userData.k] = (S.hitCounts[o.userData.k] || 0) + 1; renderHearts();
  S.inv = 1.6; S.shake = 0.45; S.speed = Math.max(12, S.speed * 0.8);
  burst(px, py, -0.6, 30, '#ff5a5a', 6); AU.sfx('hit');
  const h = HAZARDS.find((x) => x.type === o.userData.k);
  toast(h ? 'Hit by ' + h.name + '!' : 'Ouch!');
  if (S.hits >= MAX_HITS) gameOver();
}
function collectPower(k) {
  AU.sfx('power');
  if (k === 'rosary') { S.shield = Math.min(3, S.shield + 1); toast('Rosary Shield +1'); }
  if (k === 'coffee') { S.coffee = 6; toast('Coffee Speed! 2x coins'); }
  if (k === 'books') { S.books = 6; toast('Library Force Field!'); }
  if (k === 'confession') { S.confession = 7; toast('Confession Grace! Invincible'); }
  burst(S.x, 1.4, -0.4, 36, '#fff1a0', 6, 3);
}

// ---------------- Main loop ----------------
let lastT = performance.now();
const camPos = new THREE.Vector3(0, 3.6, 6.4), camLook = new THREE.Vector3();
let fpsAcc = 0, fpsN = 0, t = 0;
window.__ND = S; // debug hook for automated tests

function update(dt) {
  t += dt;
  const playing = S.mode === 'play';
  const moving = playing || S.mode === 'title';
  if (playing) {
    S.speed = Math.min(31, S.speed + dt * 0.12 + (14 + S.dist * 0.0075 - S.speed) * dt * 0.5);
    const v = S.speed * (S.coffee > 0 ? 1.3 : 1);
    S.dist += v * dt; S.runT += dt * (v / 14);
    S.score = Math.floor(S.dist) + S.coins * 5;
    S.inv = Math.max(0, S.inv - dt); S.coffee = Math.max(0, S.coffee - dt); S.books = Math.max(0, S.books - dt); S.confession = Math.max(0, S.confession - dt);
    if (S.dist >= WIN_DIST) { winGame(); }
    while (S.nextRow < S.dist + 130) S.nextRow += spawnRow(S.nextRow);
  } else if (S.mode === 'title') { S.dist += 9 * dt; S.runT += dt * 0.7; }
  // player physics
  if (S.mode !== 'dying') {
    const tx = LANE_X[S.lane];
    S.x += (tx - S.x) * Math.min(1, dt * 14);
    S.lean *= Math.pow(0.02, dt);
  }
  if (!S.grounded) { S.vy -= GRAV * dt; S.y += S.vy * dt; if (S.y <= 0) { S.y = 0; S.vy = 0; S.grounded = true; if (playing) { AU.sfx('land'); burst(S.x, 0.1, 0.2, 8, '#d8c8a8', 2.5); } } }
  if (S.slideT > 0 && S.grounded) S.slideT -= dt;

  // world-relative positions
  const D = S.dist;
  trackTex.offset.y = (D / 4) % 1; groundTex.offset.y = (D / 6) % 1; grassTex.offset.y = (D / 6) % 1;
  for (const s of scenery) {
    let z = D - s.userData.d;
    if (z > 25) { s.userData.d += SCENERY_SPAN; z -= SCENERY_SPAN; }
    s.position.set(s.userData.x, 0, z);
  }
  skyline.position.x = -S.x * 2;

  // objects
  const sliding = S.slideT > 0 && S.grounded;
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i], u = o.userData;
    if (u.moving && playing) u.d -= 9 * dt;
    const z = D - u.d;
    if (z > 20) { world.remove(o); objects.splice(i, 1); continue; }
    o.position.set(LANE_X[u.lane], 0, z);
    if (u.kind === 'power') { u.sp.position.y = 0; o.position.y = 1.2 + Math.sin(t * 3 + u.d) * 0.15; o.rotation.y = Math.sin(t * 2) * 0.4; u.ring.rotation.z = t * 2; }
    if (u.kind === 'stand') o.children[1].position.y = 1.5 + Math.sin(t * 4 + u.bob) * 0.06;
    if (!playing || u.hit || !o.visible) continue;
    // collision (player occupies z in [-0.35, 0.35])
    if (Math.abs(z) > u.zLen / 2 + 0.35) continue;
    if (Math.abs(S.x - LANE_X[u.lane]) > (u.kind === 'train' ? 1.45 : 1.25)) continue;
    if (u.kind === 'power') { u.hit = true; o.visible = false; collectPower(u.k); continue; }
    if (u.kind === 'low' && S.y > 0.95) continue;
    if (u.kind === 'high' && sliding) continue;
    if (u.kind === 'train' && Math.abs(S.x - LANE_X[S.lane]) > 0.35 && z < u.zLen / 2 - 0.6) { // side-swipe: bounce back
      if (!protectedNow()) { S.lane = S.prevLane; AU.sfx('hit'); S.shake = 0.3; }
    }
    takeHit(o);
  }
  // coins
  let ci = 0;
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i], z = D - c.d;
    if (z > 12 || !c.alive) { coins.splice(i, 1); continue; }
    if (playing) {
      const magnet = S.confession > 0 && z > -10 && z < 1;
      if (magnet) { c.x += (S.x - c.x) * Math.min(1, dt * 10); c.y += (S.y + 1 - c.y) * Math.min(1, dt * 10); }
      if (Math.abs(z) < 0.7 && Math.abs(c.x - S.x) < 0.9 && Math.abs(c.y - (S.y + (sliding ? 0.4 : 0.9))) < 1.1) {
        c.alive = false; S.coins += S.coffee > 0 ? 2 : 1; AU.sfx('coin'); burst(c.x, c.y, z, 6, '#ffd84a', 3, 4); continue;
      }
    }
  }
  for (const c of coins) {
    if (ci >= MAX_COINS) break;
    _e.set(0, t * 4 + c.d * 0.3, 0); _q.setFromEuler(_e); _v.set(c.x, c.y + Math.sin(t * 5 + c.d) * 0.06, D - c.d);
    _m.compose(_v, _q, _s); coinMesh.setMatrixAt(ci++, _m);
  }
  coinMesh.count = ci; coinMesh.instanceMatrix.needsUpdate = true;

  // particles
  for (let i = 0; i < PCOUNT; i++) {
    const p = parts[i];
    if (p.life > 0) { p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt + (playing ? S.speed * dt * 0.6 : 0); if (p.life <= 0) p.y = -99; }
    pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z;
  }
  pGeo.attributes.position.needsUpdate = true;

  // dad pose
  dad.position.set(S.x, S.y, 0);
  if (S.mode === 'dying') { S.fallT += dt; animateDad(dad, S.runT, 'fall', S.fallT); }
  else if (!S.grounded) animateDad(dad, S.runT, 'jump', 0, S.lean);
  else if (sliding) animateDad(dad, S.runT, 'slide', 1 - S.slideT / SLIDE_TIME, S.lean);
  else animateDad(dad, S.runT, 'run', 0, S.lean);
  dad.visible = !(S.inv > 0 && S.books <= 0 && S.confession <= 0 && Math.floor(t * 14) % 2 === 0 && playing);
  dad.rotation.y = 0; // model faces -z, i.e. down the track, away from the camera
  blob.position.set(S.x, 0.03, 0); blob.scale.setScalar(1.3 - Math.min(0.6, S.y * 0.25));
  bubble.visible = S.books > 0; bubble.position.set(S.x, S.y + 1, 0); bubble.scale.setScalar(1 + Math.sin(t * 8) * 0.03);
  halo.visible = S.confession > 0; halo.position.set(S.x, S.y + 2.05, 0);
  aura.visible = S.confession > 0; aura.position.set(S.x, S.y + 1, -0.6); aura.material.opacity = 0.5 + Math.sin(t * 6) * 0.2;

  // camera
  const tgtX = S.x * 0.75, tgtY = 3.5 + S.y * 0.35;
  camPos.x += (tgtX - camPos.x) * Math.min(1, dt * 6); camPos.y += (tgtY - camPos.y) * Math.min(1, dt * 4);
  camera.position.copy(camPos);
  if (S.shake > 0) { S.shake -= dt; camera.position.x += (Math.random() - .5) * S.shake; camera.position.y += (Math.random() - .5) * S.shake; }
  camLook.set(S.x * 0.6, 1.3 + S.y * 0.2, -9);
  camera.lookAt(camLook);
  const fovBase = innerWidth < innerHeight ? 68 : 55, fovT = fovBase + (S.coffee > 0 ? 6 : 0) + (S.speed - 14) * 0.15;
  if (Math.abs(camera.fov - fovT) > 0.05) { camera.fov += (fovT - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  sun.position.set(S.x + 4, 12, 5); sun.target.position.set(S.x, 0, -3);

  // HUD
  if (playing) {
    ui.score.textContent = S.score; ui.coins.textContent = S.coins; ui.dist.textContent = Math.floor(S.dist);
    ui.fill.style.width = Math.min(100, S.dist / WIN_DIST * 100) + '%';
    renderPowers();
  }
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) ui.toast.classList.remove('show'); }

  // dynamic resolution: keep 60 fps on phones
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 2) { const avg = fpsAcc / fpsN; if (avg > 0.019 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); resize(); } else if (avg < 0.0145 && dpr < maxDpr) { dpr = Math.min(maxDpr, dpr + 0.25); renderer.setPixelRatio(dpr); resize(); } fpsAcc = 0; fpsN = 0; }
}

renderer.setAnimationLoop(() => {
  const now = performance.now(); const dt = Math.min((now - lastT) / 1000, 1 / 20); lastT = now;
  if (S.mode !== 'paused' && S.mode !== 'loading') update(dt);
  renderer.render(scene, camera);
});
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (S.mode === 'play') togglePause(); });

// ---------------- Boot ----------------
(async () => {
  updateMute();
  await loadImages((p) => { $('loadFill').style.width = (p * 100) + '%'; });
  buildScenery();
  for (const h of HAZARDS) signMat(h.type);
  resetGame();
  // warm up shaders so the first obstacles don't hitch
  const warm = [makeLow(0, -500, 'phone'), makeHigh(1, -500, 'pills'), makeStandee(2, -500, 'cartoon'), makeTrain(0, -520, 'boombox'), makePower(1, -530, 'rosary')];
  warm.forEach((o) => o.position.set(0, 0, -20));
  if (renderer.compileAsync) await renderer.compileAsync(scene, camera); else renderer.compile(scene, camera);
  resetGame();
  S.mode = 'title'; $('bestTitle').textContent = S.best; show('title');
  if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {});
})();
