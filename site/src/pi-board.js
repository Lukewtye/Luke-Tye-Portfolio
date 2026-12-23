// The Raspberry Pi 5 board that sits inside the case: the live site's hand-drawn board,
// as a texture on the PCB plus its components as solid blocks.
//
// Coordinates: the drawing is 480 x 300 units (board-top.svg). The case model's PCB spans
// U -72..13 and V -28..28 (85 x 56 mm) with its top face at W = 28.5. The USB/Ethernet end
// sits at U = -72 and the HDMI/power edge at V = +28, which is how the case's port cutouts
// are laid out, so drawing x runs toward -U and drawing y toward +V.
import * as THREE from 'three';

const U0 = 13, V0 = -28, SX = -85 / 480, SY = 56 / 300, TOP = 28.5;
const u = x => U0 + x * SX, v = y => V0 + y * SY;

// x, y, w, h in drawing units (from the live site's PARTS list); hmm is height in mm.
// Port blocks run past the board edge the way the real connectors do.
export const COMPONENTS = [
  { id: 'gpio', x: 34, y: 18, w: 230, h: 16, hmm: 8.5, color: '#111214', title: '40-pin GPIO header' },
  { id: 'soc', x: 184, y: 96, w: 76, h: 76, hmm: 1.3, color: '#15171a', title: 'BCM2712, quad-core Cortex-A76 SoC' },
  { id: 'rp1', x: 278, y: 118, w: 42, h: 42, hmm: 1.0, color: '#15171a', title: 'RP1 I/O controller' },
  { id: 'usbc', x: 38, y: 252, w: 30, h: 54, hmm: 3.2, color: '#c7cad0', metal: true, title: 'USB-C power, 5 V / 5 A' },
  { id: 'hdmi0', x: 86, y: 255, w: 19, h: 51, hmm: 3.0, color: '#c7cad0', metal: true, title: 'micro-HDMI, 4Kp60' },
  { id: 'hdmi1', x: 110, y: 255, w: 19, h: 51, hmm: 3.0, color: '#c7cad0', metal: true, title: 'micro-HDMI, 4Kp60' },
  { id: 'usb', x: 400, y: 32, w: 97, h: 78, hmm: 16, color: '#c7cad0', metal: true, title: '2× USB 3.0 + 2× USB 2.0' },
  { id: 'eth', x: 400, y: 118, w: 97, h: 44, hmm: 13.5, color: '#b7bcc4', metal: true, title: 'Gigabit Ethernet' },
];

export function buildBoard(texture) {
  const g = new THREE.Group();
  g.name = 'pi_board';
  // the artwork, on a quad laid exactly over the PCB's top face
  const geo = new THREE.BufferGeometry();
  const q = [[0, 0], [480, 0], [480, 300], [0, 300]].map(([x, y]) => [u(x), v(y), TOP + 0.05]);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q.flat()), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]), 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals(); geo.computeBoundingBox();
  texture.colorSpace = THREE.SRGBColorSpace;
  const art = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: texture, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  art.receiveShadow = true;
  g.add(art);
  for (const c of COMPONENTS) {
    const w = Math.abs(c.w * SX), d = c.h * SY;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, d, c.hmm),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(c.color), roughness: c.metal ? 0.35 : 0.6, metalness: c.metal ? 0.75 : 0 }));
    m.position.set(u(c.x) + c.w * SX / 2, v(c.y) + d / 2, TOP + c.hmm / 2);
    m.castShadow = m.receiveShadow = true;
    m.geometry.computeBoundingBox();
    m.userData.component = c.id;
    g.add(m);
  }
  return g;
}

// The flat flex cable from the Pi's PCIe connector up to the X1001 HAT: a thin amber strip
// with copper traces and gold contacts at each end, folded around the board's edge.
// Built with its bottom at W = 0 so it can be stretched between the Pi and the HAT when the
// case comes apart (the caller sets position.z to the Pi's top and scale.z to the gap).
export const RIBBON_SPAN = 45.4 - TOP;   // Pi top face to the HAT's underside, assembled
export function buildRibbon() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = '#b5691c'; g.fillRect(0, 0, 128, 512);                       // polyimide
  g.fillStyle = 'rgba(255,214,150,.55)';
  for (let i = 0; i < 16; i++) g.fillRect(10 + i * 7, 0, 2.4, 512);          // traces
  for (const y of [0, 482]) {                                                // contacts + stiffener
    g.fillStyle = '#e8c46a'; for (let i = 0; i < 16; i++) g.fillRect(10 + i * 7, y, 3.6, 30);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y === 0 ? 30 : 476, 128, 6);
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;

  // path in the U-W plane: out from the connector, round the edge, up, and back in under the HAT
  const pts = [], arc = (cu, cw, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cu + r * Math.cos(a), cw + r * Math.sin(a)]); } };
  pts.push([10.5, 0.2]);
  arc(14.5, 2.2, 2.0, -Math.PI / 2, 0, 8);            // turn up at the board edge
  arc(14.5, RIBBON_SPAN - 2.2, 2.0, 0, Math.PI / 2, 8); // turn back in at the HAT
  pts.push([10.5, RIBBON_SPAN - 0.2]);
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const W2 = 5, pos = [], uv = [], idx = [];
  pts.forEach(([pu, pw], i) => {
    pos.push(pu, -W2, pw, pu, W2, pw);
    const t = len[i] / len[len.length - 1]; uv.push(0, t, 1, t);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingBox();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide }));
  m.castShadow = true;
  const pivot = new THREE.Group(); pivot.name = 'pi_ribbon'; pivot.add(m);
  return pivot;
}
