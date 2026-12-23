// luketye.dev: the Pi case beside the first two pages, and the Pi's own status.
// Drag to turn it (it stays where you leave it). Shake it, or scroll into the case section, to take it apart.
import * as THREE from 'three';
import { buildBoard, buildRibbon, RIBBON_SPAN } from './pi-board.js';

const T = THREE;
const $ = s => document.querySelector(s);
const PROD = /(^|\.)luketye\.dev$/.test(location.hostname);   // off the real domain, sample numbers stand in (marked)
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- part 4's component list folds open ----------
document.querySelectorAll('.more').forEach(btn => {
  const wrap = document.getElementById(btn.getAttribute('aria-controls'));
  btn.addEventListener('click', () => { const open = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', open); wrap.classList.toggle('open', open); });
});

// ---------- header hairline once the page moves ----------
const header = $('#top');
addEventListener('scroll', () => header.classList.toggle('scrolled', scrollY > 10), { passive: true });

// ======================================================================
// Pi status: /status.json, rewritten every 60 s by pi-status.timer on lukepi
//   uptime_days, load1, temp_c, generated (ISO, Pacific offset), display ("4:00 PM PT")
//   optional: ssd_gb_day (writes per day since boot), ssd_life_pct (drive's own wear figure)
// Freshness comes from `generated`, never from the fetch succeeding, so a cached copy still reads stale.
// Values reach the page through textContent only.
// ======================================================================
const STALE_MS = 5 * 60e3, MAX_FAILS = 5;
const SAMPLE = { uptime_days: 11, load1: 0.17, temp_c: 41.4, display: '4:00 PM PT', generated: '2026-12-22T16:00:01-08:00' };
const MEASURED = { ssd_gb_day: 2.2, ssd_life_pct: 0, when: 'Dec 22, 2026' };   // taken on the Pi by hand
const pt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' });
const status = { data: PROD ? null : SAMPLE, state: PROD ? 'waiting' : 'sample', fails: 0 };
const num = v => typeof v === 'number' && isFinite(v);
const valid = d => d && num(d.uptime_days) && num(d.load1) && num(d.temp_c) && typeof d.generated === 'string' && isFinite(Date.parse(d.generated));
function evaluate() {
  const d = status.data;
  if (!PROD) status.state = 'sample';
  else if (!d) status.state = status.fails >= MAX_FAILS ? 'offline' : 'waiting';
  else status.state = Date.now() - Date.parse(d.generated) < STALE_MS ? 'live' : 'stale';
}
const clockText = () => status.state === 'live' ? pt.format(new Date()) : status.data ? String(status.data.display || '').replace(' PT', '') : '--:--';
const ssdNow = () => {
  const d = status.data || {};
  return { day: num(d.ssd_gb_day) ? d.ssd_gb_day : null, life: num(d.ssd_life_pct) ? d.ssd_life_pct : null };
};
const set = (k, v) => document.querySelectorAll(`[data-k="${k}"]`).forEach(el => { el.textContent = v; });
function showStatus() {
  const st = status.state, d = status.data, line = $('#status');
  if (line) { line.dataset.state = st; line.classList.toggle('live', st === 'live'); }
  const have = !!d;
  document.querySelectorAll('[data-k="up"],[data-k="load"],[data-k="temp"]').forEach(el => { el.hidden = !have; });
  if (have) { set('up', `up ${Math.round(d.uptime_days)}d`); set('load', `load ${d.load1.toFixed(2)}`); set('temp', `${d.temp_c.toFixed(1)}°C`); }
  set('when', { live: `${clockText()} PT`, stale: `last seen ${clockText()} PT`, sample: 'sample', waiting: 'connecting', offline: 'no reading' }[st]);
  // the storage figures: live when the Pi publishes them, otherwise the dated hand measurement
  const s = ssdNow(), liveSsd = st === 'live' && s.day !== null;
  set('ssd-day', (s.day ?? MEASURED.ssd_gb_day).toFixed(1));
  set('ssd-life', String(Math.round(s.life ?? MEASURED.ssd_life_pct)));
  set('ssd-src', liveSsd ? `live from the Pi, ${clockText()} PT` : `measured on the Pi, ${MEASURED.when}`);
}
function poll() {
  fetch('/status.json', { cache: 'no-cache', credentials: 'omit' })
    .then(r => r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)))
    .then(d => { if (!valid(d)) throw new Error('payload shape'); status.data = d; status.fails = 0; })
    .catch(() => { status.fails++; })
    .finally(() => { evaluate(); showStatus(); drawScreen(); });
}
// tick the clock on the minute while the reading is live
function minuteTick() {
  evaluate(); showStatus(); drawScreen();
  setTimeout(minuteTick, 60e3 - (Date.now() % 60e3) + 50);
}

// ======================================================================
// The model
// ======================================================================
const stage = $('#model'), cv = $('#gl'), tagsEl = $('#tags'), prompt = $('#prompt'), burst = $('#burst');
const BURST = false;   // the comic popup on explode: switch back on with true
const S = Math.sin(18 * Math.PI / 180), C = Math.cos(18 * Math.PI / 180), OV0 = -48.43, UMID = -2.47, DEP = 62.9;
const TX = -DEP * C - OV0 * S, TZ = 10 + DEP * S - OV0 * C;   // the stand leans the screen back toward you
const LIFT = 62;                                                 // the case rises off the stand as it opens

// offsets along the case's depth axis when fully apart (mm); front (screen) is negative.
// g groups pieces into the numbered parts listed on the page; n is the number on the model.
const PARTS = {
  tray: { m: 'shell', w: -120, g: 'bezel', n: 1, up: 1 },
  disp_glass: { m: 'glass', w: -60, g: 'display' }, disp_back: { m: 'metal', w: -60, g: 'display' },
  disp_standoffs: { m: 'metal', w: -60, g: 'display', n: 2, up: 0 },
  plate: { m: 'plate', w: 0, g: 'plate', n: 3, up: 1 },
  pi_pcb: { m: 'pcb', w: 55, g: 'pi', n: 4, up: 0 }, pi_board: { w: 55, g: 'pi' }, pi_ribbon: { m: 'ribbon', w: 55, g: 'pi' },
  pi_hat: { m: 'hat', w: 100, g: 'ssd', n: 5, up: 1 }, pi_ssd: { m: 'ssd', w: 100, g: 'ssd' }, pi_pwr: { m: 'white', w: 100, g: 'ssd' },
  cover: { m: 'shell', w: 165, g: 'cover', n: 6, up: 0 },
  stand: { m: 'stand', w: 0, g: 'stand', n: 7, up: 0 },
};
// pi_ports in case.json was a stand-in for the connectors; the board module draws them for real
const SKIP = new Set(['pi_ports', 'pi_ribbon']);   // the ribbon is rebuilt as a real flat cable
const PI_TOP = 28.5;

let r = null;
try { r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { r = null; }
let drawScreen = () => {};
if (!r) {
  prompt.querySelector('b').textContent = 'The 3D model needs WebGL.';
  prompt.querySelector('small').textContent = '';
  evaluate(); showStatus(); poll(); setInterval(poll, 60e3);
} else {
  initModel();
}

function initModel() {
  let raf = 0;
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 20, 4000);
  // light intensities are the old (pre-physical) values times PI, which keeps the same look
  const P = Math.PI;
  scene.add(new T.HemisphereLight(0xffffff, 0x1f1f22, 0.55 * P));
  const key = new T.DirectionalLight(0xffffff, 0.75 * P); key.position.set(-240, 380, 220); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 1600 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.8; scene.add(key);
  const rim = new T.DirectionalLight('#c9d6ff', 0.9 * P); rim.position.set(300, 160, -320); scene.add(rim);
  const fill = new T.DirectionalLight('#c9d6ff', 0.35 * P); fill.position.set(-300, 60, -200); scene.add(fill);

  const rootG = new T.Group(); rootG.rotation.x = -Math.PI / 2; scene.add(rootG);
  const ground = new T.Mesh(new T.PlaneGeometry(3000, 3000), new T.ShadowMaterial({ opacity: 0.5 })); ground.receiveShadow = true; rootG.add(ground);
  const rig = new T.Group(); rootG.add(rig);
  const caseG = new T.Group(); caseG.matrixAutoUpdate = false; caseG.matrix.set(0, S, C, TX, 1, 0, 0, 0, 0, C, -S, TZ, 0, 0, 0, 1); rig.add(caseG);
  const standG = new T.Group(); standG.matrixAutoUpdate = false; standG.matrix.set(1, 0, 0, 0, 0, 0, -1, UMID + 35, 0, 1, 0, 0, 0, 0, 0, 1); rig.add(standG);
  const M = (h, rough, metal) => new T.MeshStandardMaterial({ color: h, roughness: rough, metalness: metal || 0 });
  const mats = { shell: M('#19191b', .55), plate: M('#e9e9e5', .55), stand: M('#1d1d20', .6), glass: M('#08090a', .15, .3), metal: M('#b9bcc0', .4, .7),
    pcb: M('#1f5c37', .55), hat: M('#151617', .6), ssd: M('#2e3135', .45, .3), white: M('#f0f0ee', .5), ribbon: M('#e08a1e', .5) };

  // ---------- the screen: the Pi's own health, at the panel's 1280 x 720 ----------
  const sc = document.createElement('canvas'); sc.width = 1280; sc.height = 720;
  const tex = new T.CanvasTexture(sc); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = r.capabilities.getMaxAnisotropy(); tex.minFilter = T.LinearMipmapLinearFilter;
  const scr = new T.Mesh(new T.PlaneGeometry(111.5, 63), new T.MeshBasicMaterial({ map: tex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  scr.rotation.y = Math.PI; scr.position.set(-0.175, 0, 1.6); scr.renderOrder = 2; caseG.add(scr);
  drawScreen = () => {
    const g = sc.getContext('2d'), f = '"JetBrains Mono", ui-monospace, monospace', st = status.state, d = status.data, s = ssdNow();
    const dot = { live: '#3ecf6a', stale: '#8a8e94', sample: '#6b6f75', waiting: '#6b6f75', offline: '#3a3d42' }[st];
    const label = { live: 'live', stale: 'last seen', sample: 'sample', waiting: 'connecting', offline: 'no reading' }[st];
    g.fillStyle = '#0b0c0d'; g.fillRect(0, 0, 1280, 720);
    g.fillStyle = '#7d8187'; g.font = `500 30px ${f}`; g.fillText('lukepi', 64, 84);
    g.textAlign = 'right'; g.fillText(label, 1210, 84); g.textAlign = 'left';
    g.fillStyle = dot; g.beginPath(); g.arc(1232, 74, 9, 0, 7); g.fill();
    g.fillStyle = d ? (st === 'stale' ? '#a9abb0' : '#f2f0ec') : '#3a3d42'; g.font = `600 132px ${f}`; g.fillText(clockText(), 56, 252);
    g.fillStyle = '#7d8187'; g.font = `500 28px ${f}`; g.fillText('serving luketye.dev', 64, 300);
    const tiles = d ? [['Uptime', Math.round(d.uptime_days) + ' d'], ['Load', d.load1.toFixed(2)], ['SoC', d.temp_c.toFixed(1) + '°']] : [['Uptime', '–'], ['Load', '–'], ['SoC', '–']];
    tiles.forEach((t, i) => {
      const x = 64 + i * 392, y = 360;
      g.fillStyle = '#17191b'; g.fillRect(x, y, 360, 190); g.fillStyle = d ? '#2f5fe0' : '#2a2d31'; g.fillRect(x, y, 6, 190);
      g.fillStyle = '#8a8e94'; g.font = `500 28px ${f}`; g.fillText(t[0], x + 34, y + 56);
      g.fillStyle = d ? '#f2f0ec' : '#4a4d52'; g.font = `600 76px ${f}`; g.fillText(t[1], x + 30, y + 152);
    });
    // one quiet line for the drive, only with real numbers behind it (or the marked sample off the real domain)
    const day = s.day ?? (PROD ? null : MEASURED.ssd_gb_day), life = s.life ?? (PROD ? null : MEASURED.ssd_life_pct);
    if (d && (day !== null || life !== null)) {
      g.fillStyle = '#2a2d31'; g.fillRect(64, 600, 1144, 2);
      g.font = `500 30px ${f}`; g.fillStyle = '#8a8e94'; g.fillText('SSD', 64, 660);
      g.fillStyle = '#d9dade';
      if (day !== null) g.fillText(`${day.toFixed(1)} GB/day written`, 160, 660);
      if (life !== null) { g.textAlign = 'right'; g.fillText(`${Math.round(life)}% life used`, 1208, 660); g.textAlign = 'left'; }
    }
    tex.needsUpdate = true; kick();
  };
  evaluate(); showStatus(); drawScreen(); poll(); setInterval(poll, 60e3);
  setTimeout(minuteTick, 60e3 - (Date.now() % 60e3) + 50);
  if (document.fonts) document.fonts.ready.then(drawScreen);

  // ---------- parts ----------
  let yaw = -0.5, pitch = 0.3, vy = 0, vp = 0, drag = null;
  const fitA = { c: new T.Vector3(), R: 110 }, fitE = { c: new T.Vector3(), sx: 400, sz: 160, sy: 200 };
  const movers = {}, pieces = [], tags = {};
  const addPiece = (obj, name) => obj.traverse(o => { if (o.isMesh) { o.userData.g = PARTS[name].g; pieces.push(o); } });
  function placeParts(e) {
    for (const [n, o] of Object.entries(movers)) if (n !== 'stand' && n !== 'pi_ribbon') o.position.z = PARTS[n].w * e;
    if (movers.pi_ribbon) {   // the cable stays plugged in at both ends and stretches as they separate
      const lo = PI_TOP + PARTS.pi_pcb.w * e, hi = PI_TOP + RIBBON_SPAN + PARTS.pi_hat.w * e;
      movers.pi_ribbon.position.z = lo; movers.pi_ribbon.scale.z = (hi - lo) / RIBBON_SPAN;
    }
    scr.position.z = 1.6 + PARTS.disp_glass.w * e;
    caseG.matrix.elements[14] = TZ + LIFT * e; caseG.matrixWorldNeedsUpdate = true;
  }
  function measure() {
    const box = new T.Box3();
    placeParts(0); scene.updateMatrixWorld(true); box.setFromObject(rig); box.getCenter(fitA.c); fitA.R = box.getSize(new T.Vector3()).length() / 2;
    placeParts(1); scene.updateMatrixWorld(true); box.setFromObject(rig); box.getCenter(fitE.c); const s = box.getSize(new T.Vector3()); fitE.sx = s.x; fitE.sz = s.z; fitE.sy = s.y;
    placeParts(ex);
  }
  const caseReady = fetch('case.json').then(x => x.json());
  const boardReady = new T.TextureLoader().loadAsync('board-top.png').catch(() => null);
  Promise.all([caseReady, boardReady]).then(([d, boardTex]) => {
    const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
    for (const [n, p] of Object.entries(d.parts)) {
      const cfg = PARTS[n]; if (!cfg || SKIP.has(n)) continue;
      const v = new Int16Array(b64(p.v)), idx = new Uint16Array(b64(p.i)), pos = new Float32Array(v.length);
      for (let i = 0; i < v.length; i++) pos[i] = v[i] * d.scale;
      let geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setIndex(new T.BufferAttribute(idx, 1));
      geo = geo.toNonIndexed(); geo.computeVertexNormals(); geo.computeBoundingBox();
      const m = new T.Mesh(geo, mats[cfg.m].clone()); m.castShadow = true; m.receiveShadow = !/^disp_/.test(n); m.name = n;
      (n === 'stand' ? standG : caseG).add(m); movers[n] = m; addPiece(m, n);
      if (cfg.n) makeTag(n, cfg);
    }
    { const rib = buildRibbon(); caseG.add(rib); movers.pi_ribbon = rib; addPiece(rib, 'pi_ribbon'); }
    if (boardTex) { boardTex.anisotropy = r.capabilities.getMaxAnisotropy(); const board = buildBoard(boardTex); caseG.add(board); movers.pi_board = board; addPiece(board, 'pi_board'); }
    measure(); stage.classList.add('ready'); size();
  });
  function makeTag(n, cfg) {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'tag ' + (cfg.up ? 'up' : 'down');
    el.dataset.g = cfg.g; el.innerHTML = `<span>${cfg.n}</span>`; el.setAttribute('aria-label', `Part ${cfg.n}, show in the list`);
    el.addEventListener('mouseenter', () => focusPart(cfg.g)); el.addEventListener('mouseleave', () => focusPart(null));
    el.addEventListener('click', () => { const row = document.querySelector(`[data-part="${cfg.g}"]`); if (row) row.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); });
    tagsEl.appendChild(el); tags[n] = el;
  }

  // ---------- input: turning, and shaking ----------
  // How apart the case is (ex, 0..1) comes from one of two places:
  //   scroll: where the model is pinned, ex follows the page position, linearly, both ways
  //   manual: a shake or the Reassemble button animates it; the next scroll hands control back
  const SHAKE_NEED = 11;
  let energy = 0, lastFlip = 0, dirX = 0, dirY = 0, runX = 0, runY = 0, ex = 0, zoomF = 1;
  let mode = 'scroll', anim = null, swOff = 0;          // swOff: the turn to a side view that comes with opening
  const pinned = matchMedia('(min-width: 861px)'), s2 = document.querySelector('[data-step="1"]');
  const clamp01 = x => Math.max(0, Math.min(1, x));
  function scrollTarget() {
    if (!pinned.matches) return null;
    const b = s2.getBoundingClientRect(), vh = innerHeight;
    const opening = clamp01((vh * 0.92 - b.top) / (vh * 0.72));      // case page sliding in from below
    const closing = clamp01((b.bottom - vh * 0.3) / (vh * 0.7));     // its end passing, panel scrolling away
    return Math.min(opening, closing);
  }
  let lastTarget = scrollTarget();
  if (lastTarget !== null) ex = lastTarget;
  if (!pinned.matches) mode = 'manual';
  function animateTo(to) {
    mode = 'manual'; anim = { from: ex, to, t0: performance.now(), dur: to > ex ? 1500 : 900 };
    kick();
  }
  function addShake(n) {
    if (ex > 0.05 || anim) return;
    energy = Math.min(SHAKE_NEED, energy + n); lastFlip = performance.now();
    if (energy >= SHAKE_NEED) blowUp();
    kick();
  }
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; vy = vp = 0; cv.style.cursor = 'grabbing'; kick(); });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY };
    vy = -dx * 0.006; vp = dy * 0.004; yaw += vy; pitch = Math.min(1.15, Math.max(0.02, pitch + vp));
    const sx = Math.sign(dx), sy = Math.sign(dy);   // a shake is a quick change of direction after a real stroke
    if (sx && sx !== dirX) { if (Math.abs(runX) > 22) addShake(1); runX = 0; dirX = sx; }
    if (sy && sy !== dirY) { if (Math.abs(runY) > 22) addShake(0.7); runY = 0; dirY = sy; }
    runX += dx; runY += dy; kick();
  });
  const up = () => { drag = null; cv.style.cursor = 'grab'; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  // on a phone an actual shake counts too (iOS asks first, from a tap on the prompt)
  let lastMotion = 0;
  const onMotion = e => { const a = e.acceleration || {}; const g = Math.hypot(a.x || 0, a.y || 0, a.z || 0), t = performance.now();
    if (g > 13 && t - lastMotion > 140) { lastMotion = t; addShake(1); } };
  if ('DeviceMotionEvent' in window && matchMedia('(pointer: coarse)').matches) {
    if (typeof DeviceMotionEvent.requestPermission === 'function') prompt.addEventListener('click', () => DeviceMotionEvent.requestPermission().then(s => { if (s === 'granted') addEventListener('devicemotion', onMotion); }).catch(() => {}), { once: true });
    else addEventListener('devicemotion', onMotion);
    prompt.querySelector('small').textContent = 'drag it back and forth, or shake your phone';
  }

  function blowUp() {
    energy = 0;
    if (BURST && !reduce && burst) { burst.classList.remove('go'); void burst.offsetWidth; burst.classList.add('go'); }
    animateTo(1);
  }
  const reassemble = () => animateTo(0);
  $('#again').addEventListener('click', reassemble);

  addEventListener('scroll', () => {
    const t = scrollTarget(); if (t === null) return;
    if (mode === 'manual' && lastTarget !== null && Math.abs(t - lastTarget) > 0.002) { mode = 'scroll'; anim = null; }
    lastTarget = t; kick();
  }, { passive: true });
  pinned.addEventListener('change', () => { mode = pinned.matches ? 'scroll' : 'manual'; lastTarget = scrollTarget(); kick(); });

  // ---------- numbered parts <-> the list on the page ----------
  const tint = new T.Color('#2f5fe0'), black = new T.Color(0);
  function focusPart(g) {
    for (const m of pieces) { const on = g && m.userData.g === g; m.material.emissive.copy(on ? tint : black); m.material.emissiveIntensity = on ? 0.55 : 0; }
    for (const el of Object.values(tags)) { el.classList.toggle('on', el.dataset.g === g); el.classList.toggle('dim', !!g && el.dataset.g !== g); }
    document.querySelectorAll('[data-part]').forEach(row => row.classList.toggle('on', row.dataset.part === g));
    kick();
  }
  // part 4's component list lights up the matching blocks on the board
  function focusComp(ids) {
    for (const m of pieces) { const on = ids && ids.includes(m.userData.component); m.material.emissive.copy(on ? tint : black); m.material.emissiveIntensity = on ? 0.8 : 0; }
    for (const el of Object.values(tags)) { el.classList.toggle('on', !!ids && el.dataset.g === 'pi'); el.classList.toggle('dim', !!ids && el.dataset.g !== 'pi'); }
    kick();
  }
  document.querySelectorAll('[data-comp]').forEach(li => {
    const ids = li.dataset.comp.split(' ');
    li.addEventListener('mouseenter', e => { e.stopPropagation(); li.classList.add('on'); focusComp(ids); });
    li.addEventListener('mouseleave', () => { li.classList.remove('on'); focusPart('pi'); });
  });
  document.querySelectorAll('[data-part]').forEach(row => {
    row.addEventListener('mouseenter', () => focusPart(row.dataset.part));
    row.addEventListener('mouseleave', () => focusPart(null));
    row.addEventListener('focusin', () => focusPart(row.dataset.part));
    row.addEventListener('focusout', () => focusPart(null));
  });

  // ---------- frame ----------
  const size = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); kick(); };
  new ResizeObserver(size).observe(stage);
  let visible = true, t0 = performance.now();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(stage);
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  const outBack = t => { const c1 = 1.25, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const inOut = t => t * t * (3 - 2 * t);
  const v3 = new T.Vector3(), tgt = new T.Vector3(), dir = new T.Vector3(), ray = new T.Raycaster();
  function frame(now) {
    raf = 0; now = now || performance.now();
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
    if (!drag) { yaw += vy; pitch = Math.min(1.15, Math.max(0.02, pitch + vp)); vy *= 0.9; vp *= 0.9; }
    if (energy > 0 && now - lastFlip > 350) energy = Math.max(0, energy - dt * 2.2);
    const k = energy / SHAKE_NEED;
    prompt.style.setProperty('--k', k);
    prompt.classList.toggle('hot', k > 0.05); prompt.firstElementChild.textContent = k > 0.75 ? 'Almost…' : k > 0.25 ? 'Keep shaking' : 'Shake to explode';
    let settling = false;
    if (mode === 'manual' && anim) {
      const p = reduce ? 1 : Math.min(1, (now - anim.t0) / anim.dur);
      ex = anim.from + (anim.to - anim.from) * (anim.to > anim.from ? outBack(p) : inOut(p));
      if (p >= 1) { ex = anim.to; anim = null; }
      settling = true;
    } else if (mode === 'scroll') {
      const t = scrollTarget();
      if (t !== null) { const d = t - ex; ex = Math.abs(d) < 0.001 || reduce ? t : ex + d * Math.min(1, dt * 16); settling = Math.abs(t - ex) > 0.001; }
    }
    // the side-view turn rides along with opening; worked out fresh each time it starts from closed
    if (ex < 0.002) { const side = Math.PI / 2 - 0.3; swOff = Math.atan2(Math.sin(side - yaw), Math.cos(side - yaw)); }
    const ee = clamp01(ex), apart = ee > 0.5;
    stage.classList.toggle('boom', ee > 0.05); $('#again').hidden = !apart;
    if (movers.tray) {
      placeParts(ex);
      const view = yaw + swOff * inOut(ee);
      const tanV = Math.tan(cam.fov * Math.PI / 360), tanH = tanV * cam.aspect;
      const dA = Math.max(fitA.R / Math.sin(Math.atan(tanV)), fitA.R / Math.sin(Math.atan(tanH))) * 0.98;
      const dE = Math.max((fitE.sx / 2) / (0.93 * tanH), (fitE.sy / 2 + 26) / (0.8 * tanV)) + fitE.sz * 0.42;
      const dd = (dA + (dE - dA) * inOut(ee)) * zoomF;
      tgt.copy(fitA.c).lerp(fitE.c, inOut(ee));
      cam.position.set(tgt.x - dd * Math.cos(pitch) * Math.cos(view), tgt.y + dd * Math.sin(pitch), tgt.z + dd * Math.cos(pitch) * Math.sin(view));
      cam.lookAt(tgt);
      r.render(scene, cam);
      const w = stage.clientWidth, h = stage.clientHeight, show = ee > 0.7;

      for (const [n, el] of Object.entries(tags)) {
        const m = movers[n], bb = m.geometry.boundingBox; bb.getCenter(v3);
        if (n === 'stand') v3.y = bb.min.y + 2; else v3.y = PARTS[n].up ? bb.max.y + 2 : bb.min.y - 2;
        m.localToWorld(v3);
        let hidden = false;   // hide the number when another part sits between the camera and the point it marks
        if (show) {
          dir.subVectors(v3, cam.position); const far = dir.length(); dir.divideScalar(far);
          ray.set(cam.position, dir); ray.far = far - 1;
          const g = PARTS[n].g;
          hidden = ray.intersectObjects(pieces, false).some(hit => hit.object.userData.g !== g);
        }
        v3.project(cam);
        const vis = show && !hidden;
        el.style.opacity = vis ? '' : 0; el.style.pointerEvents = vis ? 'auto' : 'none';
        el.style.transform = `translate(${((v3.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-v3.y * 0.5 + 0.5) * h).toFixed(1)}px)`;
      }
    }
    const moving = drag || Math.abs(vy) + Math.abs(vp) > 1e-4 || energy > 0 || settling;
    if (visible && !document.hidden && moving) raf = requestAnimationFrame(frame);
  }
  addEventListener('visibilitychange', kick);
  if (!PROD) window.__land = { zoom: f => { zoomF = f; kick(); }, blowUp, shake: n => addShake(n), setYaw: y => { yaw = y; kick(); }, setPitch: p => { pitch = p; kick(); } };
}
