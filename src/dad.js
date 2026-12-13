// Procedural low-poly "Normal Dad": gray tee, jeans, short brown hair, brown shoes (matches the original sprite).
import * as THREE from 'three';

export function createDad() {
  const M = (color, rough = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
  const skin = M('#f1c29a', 0.6), shirt = M('#9a9ea6'), jeans = M('#3b62a3', 0.85), shoe = M('#6b4126', 0.6), hair = M('#4a3122', 0.9), sole = M('#e8e2d6');
  const root = new THREE.Group(); // feet at y=0
  const body = new THREE.Group(); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
  const cap = (r, l, mat) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), mat); m.castShadow = true; return m; };

  const torso = cap(0.25, 0.42, shirt); torso.scale.set(1.15, 1, 0.8); torso.position.y = 0.36; hips.add(torso);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12), M('#3a2a20')); belt.scale.set(1.15, 1, 0.8); belt.position.y = 0.06; hips.add(belt);
  const neck = cap(0.08, 0.06, skin); neck.position.y = 0.72; hips.add(neck);
  const head = new THREE.Group(); head.position.y = 0.92; hips.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), skin); skull.scale.set(0.95, 1.1, 1); skull.castShadow = true; head.add(skull);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.212, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair); hairM.scale.set(0.97, 1.08, 1.03); hairM.position.y = 0.025; hairM.rotation.x = 0.25; head.add(hairM);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), skin); ear.position.set(0.19 * s, -0.01, 0); head.add(ear); }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), skin); nose.position.set(0, -0.02, -0.2); head.add(nose);

  const limbs = {};
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'L' : 'R';
    // legs
    const thigh = new THREE.Group(); thigh.position.set(0.13 * s, 0.02, 0); hips.add(thigh);
    const t = cap(0.11, 0.32, jeans); t.position.y = -0.22; thigh.add(t);
    const knee = new THREE.Group(); knee.position.y = -0.44; thigh.add(knee);
    const sh = cap(0.095, 0.3, jeans); sh.position.y = -0.2; knee.add(sh);
    const foot = new THREE.Group(); foot.position.y = -0.42; knee.add(foot);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.3), shoe); f.position.set(0, -0.02, -0.06); f.castShadow = true; foot.add(f);
    const so = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.31), sole); so.position.set(0, -0.075, -0.06); foot.add(so);
    // arms
    const shoulder = new THREE.Group(); shoulder.position.set(0.33 * s, 0.6, 0); hips.add(shoulder);
    const sleeve = cap(0.1, 0.14, shirt); sleeve.position.y = -0.1; shoulder.add(sleeve);
    const upper = cap(0.075, 0.18, skin); upper.position.y = -0.2; shoulder.add(upper);
    const elbow = new THREE.Group(); elbow.position.y = -0.34; shoulder.add(elbow);
    const fore = cap(0.07, 0.2, skin); fore.position.y = -0.14; elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skin); hand.position.y = -0.3; elbow.add(hand);
    shoulder.rotation.z = 0.12 * s;
    limbs[side] = { thigh, knee, foot, shoulder, elbow };
  }
  root.userData = { body, hips, head, limbs };
  return root;
}

// t: run phase time; state: 'run'|'jump'|'slide'|'fall'; k: 0..1 progress for slide/fall
export function animateDad(dad, t, state, k = 0, lean = 0) {
  const { body, hips, head, limbs } = dad.userData;
  const L = limbs.L, R = limbs.R;
  body.rotation.set(0, 0, 0); body.position.set(0, 0, 0); hips.rotation.set(0, 0, 0); hips.position.y = 0.95;
  if (state === 'run') {
    const p = t * 11;
    const s = Math.sin(p), c = Math.cos(p);
    L.thigh.rotation.x = s * 0.9; R.thigh.rotation.x = -s * 0.9;
    L.knee.rotation.x = -(Math.max(0, -c) * 1.4 + 0.2); R.knee.rotation.x = -(Math.max(0, c) * 1.4 + 0.2);
    L.foot.rotation.x = -0.2; R.foot.rotation.x = -0.2;
    L.shoulder.rotation.x = -s * 0.9; R.shoulder.rotation.x = s * 0.9;
    L.elbow.rotation.x = 1.3; R.elbow.rotation.x = 1.3;
    hips.position.y = 0.95 + Math.abs(Math.sin(p)) * 0.07; hips.rotation.y = s * 0.12; hips.rotation.x = -0.12;
    head.rotation.x = 0.1;
  } else if (state === 'jump') {
    L.thigh.rotation.x = 1.1; L.knee.rotation.x = -1.6; R.thigh.rotation.x = -0.3; R.knee.rotation.x = -0.9;
    L.shoulder.rotation.x = 2.6; R.shoulder.rotation.x = 2.2; L.elbow.rotation.x = 0.3; R.elbow.rotation.x = 0.4;
    hips.rotation.x = -0.15;
  } else if (state === 'slide') { // tuck-and-roll like the classic runners
    L.thigh.rotation.x = R.thigh.rotation.x = 1.9; L.knee.rotation.x = R.knee.rotation.x = -2.3;
    L.shoulder.rotation.x = R.shoulder.rotation.x = 1.0; L.elbow.rotation.x = R.elbow.rotation.x = 1.8;
    hips.position.y = 0.55; body.rotation.x = -Math.min(1, k * 1.15) * Math.PI * 2; body.position.y = 0;
    // rotate around body center
    body.position.y = 0.55 - Math.cos(body.rotation.x) * 0.55; body.position.z = -Math.sin(body.rotation.x) * 0.55;
  } else if (state === 'fall') {
    body.rotation.x = -Math.min(1, k * 2) * 1.45; L.shoulder.rotation.x = R.shoulder.rotation.x = 2.6;
    L.thigh.rotation.x = 0.3; R.thigh.rotation.x = -0.2;
  }
  body.rotation.z = lean;
}
