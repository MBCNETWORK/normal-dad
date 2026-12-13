// Procedural canvas textures (no big downloads; generated once at load).
import * as THREE from 'three';

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function finish(c, repeat = false, aniso = 4) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}

export function trackTexture() { // one lane: gravel bed + wooden sleepers, tiles along length
  const [c, g] = canvas(256, 512);
  g.fillStyle = '#7a6f66'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 5000; i++) { const v = rnd(70, 160) | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 8) + ',' + (v - 16) + ')'; g.fillRect(rnd(0, 256), rnd(0, 512), rnd(1, 4), rnd(1, 4)); }
  for (let k = 0; k < 4; k++) {
    const y = k * 128 + 40;
    g.fillStyle = '#4a3020'; g.fillRect(14, y, 228, 40);
    g.fillStyle = '#5d3d28'; g.fillRect(14, y, 228, 8);
    g.fillStyle = '#2b1a10'; g.fillRect(14, y + 34, 228, 6);
    for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(rnd(16, 236), y + rnd(8, 34), rnd(10, 40), 2); }
    g.fillStyle = '#888'; g.fillRect(50, y + 12, 14, 16); g.fillRect(192, y + 12, 14, 16);
  }
  return finish(c, true, 8);
}
export function groundTexture() { // asphalt/concrete between & beside tracks
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#8f8a80'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) { const v = rnd(115, 165) | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 6) + ')'; g.fillRect(rnd(0, 256), rnd(0, 256), 2, 2); }
  g.strokeStyle = 'rgba(60,55,50,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
  return finish(c, true, 8);
}
export function grassTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#5fae3e'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) { g.fillStyle = Math.random() < .5 ? '#4e9a32' : '#74c24c'; g.fillRect(rnd(0, 256), rnd(0, 256), 2, rnd(2, 6)); }
  return finish(c, true, 8);
}
export function stripeTexture() {
  const [c, g] = canvas(256, 64);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#e8322b'; for (let x = -64; x < 320; x += 64) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 32, 0); g.lineTo(x + 64, 0); g.lineTo(x + 32, 64); g.fill(); }
  g.strokeStyle = '#0003'; g.lineWidth = 6; g.strokeRect(0, 0, 256, 64);
  return finish(c);
}
const WALLS = ['#f3d9a4', '#e9a07c', '#a9cbe8', '#f2f0e8', '#c8e3b0', '#f0b8c8'];
export function houseTexture(i) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = WALLS[i % WALLS.length]; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 600; k++) { g.fillStyle = 'rgba(0,0,0,' + rnd(0, .05) + ')'; g.fillRect(rnd(0, 256), rnd(0, 256), 3, 3); }
  for (let r = 0; r < 2; r++) for (let col = 0; col < 3; col++) {
    const x = 22 + col * 78, y = 30 + r * 110;
    g.fillStyle = '#fff'; g.fillRect(x - 5, y - 5, 64, 74);
    const grd = g.createLinearGradient(x, y, x + 54, y + 64); grd.addColorStop(0, '#9fd3ff'); grd.addColorStop(1, '#3d6e9e');
    g.fillStyle = grd; g.fillRect(x, y, 54, 64);
    g.fillStyle = '#fff'; g.fillRect(x + 25, y, 4, 64); g.fillRect(x, y + 30, 54, 4);
    g.fillStyle = '#5a3a28'; g.fillRect(x - 12, y, 7, 64); g.fillRect(x + 59, y, 7, 64);
  }
  return finish(c);
}
export function churchTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? 0 : 16; x < 256; x += 32) { g.strokeStyle = '#cbbd9f'; g.strokeRect(x, y, 32, 16); }
  for (const x of [40, 168]) { // stained glass arches
    g.fillStyle = '#5a4a3a'; g.beginPath(); g.moveTo(x - 4, 200); g.lineTo(x - 4, 90); g.arc(x + 24, 90, 28, Math.PI, 0); g.lineTo(x + 52, 200); g.fill();
    const cols = ['#e33', '#36f', '#fc3', '#3c6', '#a3f'];
    for (let i = 0; i < 40; i++) { g.fillStyle = cols[i % 5]; g.fillRect(x + (i % 4) * 12, 70 + Math.floor(i / 4) * 13, 11, 12); }
  }
  g.fillStyle = '#6b3b1f'; g.fillRect(104, 150, 48, 106); g.beginPath(); g.arc(128, 150, 24, Math.PI, 0); g.fill();
  return finish(c);
}
export function trainSide(img, color, label) {
  const [c, g] = canvas(1024, 256);
  const grd = g.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, color[0]); grd.addColorStop(1, color[1]);
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#ffffff30'; g.fillRect(0, 18, 1024, 6); g.fillStyle = '#0003'; g.fillRect(0, 210, 1024, 46);
  for (let x = 30; x < 1000; x += 110) { if (x > 330 && x < 700) continue; g.fillStyle = '#1b2738'; g.fillRect(x, 50, 80, 70); g.fillStyle = '#ffffff40'; g.fillRect(x + 6, 56, 20, 58); }
  // advertising poster for the hazard
  g.fillStyle = '#fff'; g.fillRect(350, 36, 330, 170); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(350, 36, 330, 170);
  if (img) g.drawImage(img, 360, 42, 150, 150);
  g.fillStyle = '#d11'; g.font = 'bold 34px Arial Black, sans-serif'; g.fillText('DON\'T', 520, 95);
  g.fillStyle = '#111'; g.font = 'bold 24px Arial, sans-serif';
  const words = label.toUpperCase().split(' '); words.forEach((w, i) => g.fillText(w, 520, 130 + i * 28));
  g.fillStyle = '#ffffff80'; g.fillRect(800, 60, 4, 140); g.fillRect(860, 60, 4, 140);
  return finish(c);
}
export function trainFront(color) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = color[0]; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#1b2738'; g.beginPath(); g.roundRect(28, 30, 200, 90, 14); g.fill();
  g.fillStyle = '#ffffff50'; g.beginPath(); g.moveTo(40, 40); g.lineTo(100, 40); g.lineTo(60, 110); g.lineTo(40, 110); g.fill();
  g.fillStyle = '#222'; g.fillRect(0, 190, 256, 66);
  g.fillStyle = '#fff6b0'; for (const x of [52, 204]) { g.beginPath(); g.arc(x, 160, 18, 0, 7); g.fill(); }
  g.fillStyle = color[1]; g.fillRect(100, 140, 56, 40); g.fillStyle = '#fff'; g.font = 'bold 28px Arial'; g.fillText('ND', 108, 172);
  return finish(c);
}
export function signBoard(img, label) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(4, 4, 248, 248, 28); g.fill();
  g.lineWidth = 14; g.strokeStyle = '#e02020'; g.beginPath(); g.roundRect(10, 10, 236, 236, 24); g.stroke();
  if (img) g.drawImage(img, 30, 22, 196, 196);
  g.strokeStyle = '#e02020cc'; g.lineWidth = 16; g.beginPath(); g.arc(128, 120, 96, 0, 7); g.moveTo(60, 52); g.lineTo(196, 188); g.stroke();
  g.fillStyle = '#111'; g.font = 'bold 20px Arial Black, sans-serif'; g.textAlign = 'center'; g.fillText(label.toUpperCase(), 128, 240);
  return finish(c);
}
export function radial(inner, outer) {
  const [c, g] = canvas(128, 128);
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64); grd.addColorStop(0, inner); grd.addColorStop(1, outer);
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  return finish(c);
}
export function skyTexture() {
  const [c, g] = canvas(16, 512);
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#2f7fd8'); grd.addColorStop(0.55, '#8fd0f5'); grd.addColorStop(0.8, '#ffe3b0'); grd.addColorStop(1, '#ffd08a');
  g.fillStyle = grd; g.fillRect(0, 0, 16, 512);
  return finish(c);
}
export function skylineTexture() { // distant hills, city, steeples and clouds
  const [c, g] = canvas(2048, 512);
  g.fillStyle = '#ffffff'; g.globalAlpha = 0.85;
  for (let i = 0; i < 10; i++) { const x = rnd(0, 2048), y = rnd(40, 200); for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + k * 34, y + Math.sin(k) * 12, rnd(26, 46), 0, 7); g.fill(); } }
  g.globalAlpha = 1;
  g.fillStyle = '#9db8d6';
  g.beginPath(); g.moveTo(0, 512); for (let x = 0; x <= 2048; x += 32) g.lineTo(x, 360 + Math.sin(x / 210) * 40 + Math.sin(x / 77) * 12); g.lineTo(2048, 512); g.fill();
  g.fillStyle = '#7f9cc0';
  for (let x = 0; x < 2048;) { const w = rnd(40, 110), h = rnd(60, 200); g.fillRect(x, 470 - h, w, h + 50); if (Math.random() < .18) { g.fillRect(x + w / 2 - 8, 470 - h - 90, 16, 90); g.beginPath(); g.moveTo(x + w / 2 - 22, 470 - h - 80); g.lineTo(x + w / 2, 470 - h - 160); g.lineTo(x + w / 2 + 22, 470 - h - 80); g.fill(); g.fillRect(x + w / 2 - 2, 470 - h - 190, 4, 34); g.fillRect(x + w / 2 - 12, 470 - h - 180, 24, 4); } x += w + rnd(0, 20); }
  const t = finish(c); t.wrapS = THREE.RepeatWrapping; return t;
}
