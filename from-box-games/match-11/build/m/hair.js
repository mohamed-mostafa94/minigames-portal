// قصّات الشعر وخصله
import * as THREE from 'three';
export const STYLES = [[0, 'عادي'], [1, 'قصير'], [9, 'طويل'], [2, 'أصلع']];
// القصّات القديمة اللي اتشالت بترجع لأقرب واحدة
export const styleOf = s => ({ 0: 0, 1: 1, 2: 2, 3: 0, 4: 0, 5: 1, 6: 1, 7: 0, 8: 8, 9: 9 })[s] ?? 0;
// خصل الشعر: 0 ناعم، 1 كيرلي. فاتح وغامق، والتلوين بييجي من لون الشعر
const STR = [], NRM = [], blank = () => { const c = document.createElement('canvas'); c.width = c.height = 256; return [c, c.getContext('2d', { willReadFrequently: true })]; };
export function strands(k = 0) {
  if (STR[k]) return STR[k]; const [c, g] = blank(); g.fillStyle = k ? '#5a5a5a' : '#808080'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round';
  if (k) for (let i = 0; i < 2600; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = 2 + Math.random() * 4.5, a = Math.random() * 6.3, v = 70 + i / 2600 * 150 + Math.random() * 35 | 0; g.strokeStyle = `rgba(20,20,20,.55)`; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y, r, a, a + 3.9); g.stroke(); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1.3; g.stroke(); }
  else for (let i = 0; i < 5200; i++) { const x = Math.random() * 256, y = Math.random() * 270 - 7, l = 12 + Math.random() * 22, a = 1.5 + (Math.random() - .5) * .75, v = 40 + Math.random() * 200 | 0, b = (Math.random() - .5) * 7; g.strokeStyle = `rgba(${v},${v},${v},.62)`; g.lineWidth = .7 + Math.random() * 1.1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + b, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  return STR[k] = c;
}
export function strandN(k = 0) { if (NRM[k]) return NRM[k]; const s = strands(k).getContext('2d').getImageData(0, 0, 256, 256).data, [c, g] = blank(), o = g.createImageData(256, 256), H = (x, y) => s[(((y + 256) & 255) * 256 + ((x + 256) & 255)) * 4] / 255, q = k ? 2.6 : 2.2; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) * q, dy = (H(x, y + 1) - H(x, y - 1)) * q, l = 1 / Math.hypot(dx, dy, 1), i = (y * 256 + x) * 4; o.data[i] = (dx * l * .5 + .5) * 255; o.data[i + 1] = (dy * l * .5 + .5) * 255; o.data[i + 2] = (l * .5 + .5) * 255; o.data[i + 3] = 255; } g.putImageData(o, 0, 0); return NRM[k] = c; }
export function hairTex(g, x, y, s, color, k = 0) { g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip(); g.globalCompositeOperation = 'source-over'; g.fillStyle = color; g.fillRect(x, y, s, s); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .9; g.drawImage(strands(k), x, y, s, s); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .10; g.drawImage(strands(k), x, y, s, s); g.restore(); }
// تحويل القصّة لمجسم مربوط بعظمة الراس
export function rig(q, bone, map) { const g = q.clone(), n = g.attributes.position.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1; } if (map) { const p = g.attributes.position; for (let i = 0; i < n; i++) p.setXYZ(i, (p.getX(i) - map.t.x) / map.s, (p.getY(i) - map.t.y) / map.s, (p.getZ(i) - map.t.z) / map.s); } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g; }
