import * as THREE from 'three'
import { MapControls } from 'three/addons/controls/MapControls.js'
import { open } from './world.js'

const $ = (id) => document.getElementById(id), canvas = $('view'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches
/** the places one can fly to: name, [east, north], how far to stand, from which side (degrees, 0 = from the south) */
const TOUR = [['Staré náměstí', [-5, 5], 190, 20], ['Kostel sv. Jakuba', [-110, 94], 110, -25], ['Rotunda sv. Kateřiny', [179, 304], 90, 30], ['Nádraží', [40, -560], 330, 200], ['Javorka', [-820, -500], 200, 40], ['Gymnázium', [-300, 330], 150, 130], ['Vyskočilova vila', [-388, -136], 75, 160], ['Kaple Panny Marie', [149, -158], 45, 60], ['Krucifix', [487, -551], 45, 20], ['Kaple Na Horách', [-2089, -853], 75, 230], ['Modlitebna v Parníku', [-732, 152], 60, 215], ['Lhotka', [-760, 2450], 420, 20], ['Celé město', [-250, 350], 3000, 15]]
/** names which stay over the town */
const SIGNS = [['Staré náměstí', -5, 5, 24], ['Kostel sv. Jakuba', -110, 94, 46], ['Rotunda sv. Kateřiny', 179, 304, 20], ['Nádraží', 40, -520, 24], ['Park Javorka', -820, -520, 26], ['Gymnázium', -300, 330, 30], ['Krucifix', 487, -551, 14], ['Parník', -560, 1480, 30], ['Lhotka', -735, 2723, 30], ['Kaple Na Horách', -2089, -853, 26]]

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 2, 9000), controls = new MapControls(camera, canvas)
Object.assign(controls, { enableDamping: true, dampingFactor: 0.12, minDistance: 14, maxDistance: 3600, maxPolarAngle: 1.5, zoomToCursor: true, screenSpacePanning: false })
let world, walking = false, flight = null, dirty = true, chosen = null
const resize = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.75 : 2)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); dirty = true }
addEventListener('resize', resize); resize(); controls.addEventListener('change', () => { dirty = true }); controls.addEventListener('start', () => { flight = null })

// ---- where the camera stands ----
function stand([x, y], far, side, lift = 0.62) { const a = (side * Math.PI) / 180, z = world.ground(x, y), to = new THREE.Vector3(x, z + 4, -y); return { to, from: new THREE.Vector3(x - Math.sin(a) * far * Math.cos(lift), z + far * Math.sin(lift), -y + Math.cos(a) * far * Math.cos(lift)) } }
function go(view, time = 1600) {
  setWalking(false)
  if (calm || !time) { camera.position.copy(view.from); controls.target.copy(view.to); controls.update(); dirty = true; return }
  flight = { from: camera.position.clone(), to: controls.target.clone(), end: view, t: 0, time, high: Math.min(500, camera.position.distanceTo(view.from) * 0.22) }
}
function fly(dt) {
  flight.t = Math.min(1, flight.t + dt / flight.time); const k = flight.t < 0.5 ? 4 * flight.t ** 3 : 1 - (-2 * flight.t + 2) ** 3 / 2
  camera.position.lerpVectors(flight.from, flight.end.from, k).y += Math.sin(Math.PI * k) * flight.high; controls.target.lerpVectors(flight.to, flight.end.to, k); camera.lookAt(controls.target); dirty = true
  if (flight.t === 1) flight = null
}

// ---- walking ----
const me = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, on: null }, keys = new Set(), stick = { x: 0, y: 0 }
/** where the feet are at a place when one comes from the height `z`, `on` a bridge or not: on the ground, on a bridge, or nowhere, for a bank or a railing is in the way */
function floor(x, y, z, on) {
  const g = world.ground(x, y), d = world.bridges.at(x, y)
  if (!d) return on && z - g > 1.2 ? null : { z: g, on: null }
  if (z > d.z - 1.2) return { z: Math.max(d.z, g), on: d.bridge }
  return d.open && d.under - g > 1.9 ? { z: g, on: null } : null
}
function setWalking(on, at, below) {
  if (on === walking) return
  walking = on; controls.enabled = !on; flight = null; document.body.classList.toggle('walking', on); $('walk').ariaPressed = on; $('fly').ariaPressed = !on; $('stick').hidden = !(on && touch); $('street').hidden = true
  camera.near = on ? 0.15 : 2; camera.fov = on ? 65 : 50; camera.updateProjectionMatrix(); dirty = true
  if (on) {
    const d = controls.target.clone().sub(camera.position); me.yaw = Math.atan2(d.x, -d.z); me.pitch = 0; [me.x, me.y] = free(...(at ?? [controls.target.x, -controls.target.z])); ({ z: me.z, on: me.on } = (below && floor(me.x, me.y, -Infinity)) || floor(me.x, me.y, Infinity))
    show(null); hint(touch ? 'Chodíte kolečkem vlevo, rozhlížíte se tažením.' : 'Chodíte klávesami W A S D nebo šipkami, rozhlížíte se tažením myši. Shift přidá.')
  } else { const z = me.z, f = new THREE.Vector3(Math.sin(me.yaw), 0, -Math.cos(me.yaw)); controls.target.set(me.x, z + 2, -me.y); camera.position.copy(controls.target).addScaledVector(f, -60); camera.position.y += 45; controls.update() }
}
/** the nearest place where no house stands */
function free(x, y) { for (let r = 0; r < 60; r += 1) for (let a = 0; a < 16; a++) { const p = [x + r * Math.cos((a * Math.PI) / 8), y + r * Math.sin((a * Math.PI) / 8)]; if (!world.houses.at(...p, 0.6, true)) return p } return [x, y] }
let passed = 0
function walk(dt) {
  const k = (...c) => (c.some((q) => keys.has(q)) ? 1 : 0); let f = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - stick.y, s = k('KeyD') - k('KeyA') + stick.x; me.yaw += (k('ArrowRight') - k('ArrowLeft')) * dt * 0.0018
  const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l }
  if (l > 0.02) {
    const v = (k('ShiftLeft', 'ShiftRight') ? 14 : 4.2) * Math.min(dt, 60) / 1000, dx = (Math.sin(me.yaw) * f + Math.cos(me.yaw) * s) * v, dy = (Math.cos(me.yaw) * f - Math.sin(me.yaw) * s) * v
    // along a wall one slides
    for (const [x, y] of [[me.x + dx, me.y + dy], [me.x + dx, me.y], [me.x, me.y + dy]]) { const q = !world.houses.at(x, y, 0.45, true) && floor(x, y, me.z, me.on); if (q) { Object.assign(me, { x, y }, q); break } }
    dirty = true
  }
  camera.position.set(me.x, me.z + 1.7, -me.y); camera.rotation.set(me.pitch, -me.yaw, 0, 'YXZ'); if (k('ArrowRight', 'ArrowLeft')) dirty = true
  if ((passed += dt) > 400) { passed = 0; const n = street(me.x, me.y, 14); $('street').hidden = !n; if (n && $('street').textContent !== n) $('street').textContent = n }
}
function street(x, y, far) { let best = null; for (const s of world.names.streets) for (const l of s.lines) for (let i = 0; i + 3 < l.length; i += 2) { const dx = l[i + 2] - l[i], dy = l[i + 3] - l[i + 1], t = Math.min(1, Math.max(0, ((x - l[i]) * dx + (y - l[i + 1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(l[i] + dx * t - x, l[i + 1] + dy * t - y); if (d < far) { far = d; best = s.name } } return best }
addEventListener('keydown', (e) => { if (!walking || e.target.matches('input') || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') return setWalking(false); keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault() }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear())
{
  const s = $('stick'), knob = s.firstElementChild, move = (e) => { const b = s.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 2 - 1, y = (e.clientY - b.top) / b.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; knob.style.transform = `translate(${stick.x * 40}px, ${stick.y * 40}px)` }, stop = () => { stick.x = stick.y = 0; knob.style.transform = '' }
  s.addEventListener('pointerdown', (e) => { s.setPointerCapture(e.pointerId); move(e) }); s.addEventListener('pointermove', (e) => { if (s.hasPointerCapture(e.pointerId)) move(e) }); s.addEventListener('pointerup', stop); s.addEventListener('pointercancel', stop)
}

// ---- touching the picture: a drag looks around, a tap asks what stands there ----
let press = null
canvas.addEventListener('pointerdown', (e) => { press = press ? { many: true } : { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 } })
canvas.addEventListener('pointermove', (e) => { if (!press || press.many || press.id !== e.pointerId) return; const dx = e.clientX - press.x, dy = e.clientY - press.y; press.far += Math.hypot(dx, dy); press.x = e.clientX; press.y = e.clientY; if (walking) { const k = 0.0042; me.yaw -= dx * k; me.pitch = Math.max(-1.2, Math.min(1.3, me.pitch + dy * k)); dirty = true } })
canvas.addEventListener('pointerup', (e) => { const p = press; press = null; if (p && !p.many && p.far < 8 && world) ask(e.clientX, e.clientY) }); canvas.addEventListener('pointercancel', () => { press = null })
const ray = new THREE.Raycaster()
function ask(px, py) {
  ray.setFromCamera(new THREE.Vector2((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2), camera); const o = ray.ray.origin, d = ray.ray.direction, pole = world.power.hit(o, d)
  // along the ray until it meets the ground or is under the roof of a house
  for (let t = 1, step; t < 4500; t += step) {
    const x = o.x + d.x * t, y = -(o.z + d.z * t), h = o.y + d.y * t; step = Math.max(0.3, Math.min(6, t * 0.004)); const g = world.ground(x, y)
    if (pole && t > pole.t) return showPole(pole.pole)
    if (h > g + 62) { step = Math.max(step, (h - g - 60) * 0.5); continue }
    const over = world.bridges.at(x, y); if (over && h < over.z + 0.2 && h > over.under - step) return showBridge(over.bridge)
    const at = world.houses.at(x, y, 0.3); if (at && h < at.base + (at.high ?? 4) + 0.3) return show(at)
    if (h < g) return show(null)
  }
  show(null)
}
const glow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffb03b', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide })); scene.add(glow); glow.visible = false
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
/** the card of what one tapped: its name, a street near it, and [what, how much] */
function card(title, road, rows) {
  $('card').innerHTML = `<button class="close" aria-label="Zavřít">×</button><h2>${esc(title)}</h2>${road ? `<p>u ulice ${esc(road)}</p>` : ''}<dl>${rows.map(([a, c]) => `<dt>${a}</dt><dd>${c}</dd>`).join('')}</dl>`; $('card').hidden = false; $('card').querySelector('.close').onclick = () => show(null)
}
const metres = (v) => `${String(v).replace('.', ',')} m`
function showBridge(b) {
  show(null); chosen = b; glow.visible = true; const s = new THREE.Shape(); for (let i = 0; i < b.pts.length; i += 2) s[i ? 'lineTo' : 'moveTo'](b.pts[i], b.pts[i + 1]); glow.geometry.dispose(); glow.geometry = new THREE.ExtrudeGeometry(s, { depth: b.top - b.low + b.thick + 0.5, bevelEnabled: false }).rotateX(-Math.PI / 2); glow.position.y = b.low - b.thick - 0.1
  const road = street(...b.at, 30), rows = [['Nad zemí', b.guess ? `<span class="guess">asi ${metres(b.high)}, most zakrývají stromy</span>` : `nejvýš ${metres(b.high)}, změřené z letadla`], ['Délka', `asi ${b.long} m mezi břehy`], ['Šířka', b.guess ? '<span class="guess">odhadnutá</span>' : metres(b.wide)], ['Povrch', b.hidden ? '<span class="guess">na fotce není vidět</span>' : 'skutečná fotka'], ['Boky a opěry', '<span class="guess">jen náčrt, zábradlí a pilíře chybějí</span>']]
  card({ foot: 'Lávka', road: 'Most', rail: 'Železniční most' }[b.for], road, rows)
}
function showPole(p) {
  const w = p.wide + 0.5, [x, y] = p.at; show({ pts: [x - w, y - w, x + w, y - w, x + w, y + w, x - w, y + w], base: p.base, high: p.h, at: p.at, pole: p })
}
function show(h) {
  chosen = h; glow.visible = !!h; dirty = true; $('card').hidden = !h; if (!h) return
  const s = new THREE.Shape(); for (let i = 0; i < h.pts.length; i += 2) s[i ? 'lineTo' : 'moveTo'](h.pts[i], h.pts[i + 1]); glow.geometry.dispose(); glow.geometry = new THREE.ExtrudeGeometry(s, { depth: (h.high ?? 3) + 1.2, bevelEnabled: false }).rotateX(-Math.PI / 2); glow.position.y = h.base - 0.4
  if (h.pole) {
    const p = h.pole, mast = p.kind === 'mast', lines = world.power.spans.filter((s) => world.power.poles[s[0]] === p || world.power.poles[s[1]] === p), n = Math.max(0, ...lines.map((s) => s[2])), unsaid = lines.some((s) => s[3])
    const rows = [['Výška', { map: `${metres(p.h)} podle mapy ČÚZK`, shadow: `asi ${Math.round(p.h)} m, podle délky stínu na fotce`, guess: `<span class="guess">asi ${Math.round(p.h)} m, odhad podle ${p.kind === 'pole' ? 'jiných sloupů' : 'jiných stožárů'}</span>` }[p.how]]]
    if (p.volt) rows.push(['Napětí', `${p.volt / 1000} kV`]); if (n) rows.push(['Vodiče', unsaid ? '<span class="guess">počet neznáme, nakreslené tři</span>' : `${n}, <span class="guess">průvěs odhadnutý</span>`]); rows.push(['Tvar', '<span class="guess">jen náčrt</span>']); if (mast) rows.push(['Chybějí', 'antény'])
    return card(mast ? 'Vysílač' : { pole: 'Sloup elektrického vedení', tower: 'Stožár elektrického vedení', portal: 'Portál rozvodny' }[p.kind], street(...p.at, 60), rows)
  }
  if (h.what) { const rows = [['Výška', { map: `${metres(h.high)} podle mapy ČÚZK`, surface: `${metres(h.high)}, změřená z letadla`, photo: `<span class="guess">asi ${Math.round(h.high)} m, podle náklonu na fotce</span>`, seen: `${metres(h.high)}, spočítaná z fotky` }[h.how]], ...(h.wide ? [['Průměr', h.wide[0] === h.wide[1] ? metres(h.wide[0]) : `dole ${metres(h.wide[0])}, nahoře ${metres(h.wide[1])}`]] : []), ...(h.seen ? [['Tvar', `vymodelovaný ručně podle fotek z roku ${h.seen}`]] : [['Barva', 'skutečná, z fotky'], ['Chybějí', 'antény a plošiny']])]; return card(h.what, street(...h.at, 60), rows) }
  const made = h.src & 4, rows = []; if (h.high) rows.push(['Výška', h.src & 16 ? '<span class="guess">neznáme, dům je novější než měření</span>' : h.src & 8 ? '<span class="guess">neznáme, stavbu zakrývá strom nebo soused</span>' : `${String(h.high).replace('.', ',')} m, změřená laserem nebo z letadla`]); if (h.levels) rows.push(['Podlaží', h.levels]); if (h.since) rows.push(['Postaveno', h.since])
  rows.push(['Střecha', made && !h.seen ? 'vymodelovaná ručně' : h.src & 16 ? '<span class="guess">neznáme, na fotce z června 2024 ještě není</span>' : h.src & 1 ? 'změřený tvar, skutečná fotka' : 'skutečná fotka, <span class="guess">tvar odhadnutý</span>']); if (h.src & 32) rows.push(['Stěny', 'žádné, jen střecha na sloupcích']); else rows.push(['Stěny', made ? `vymodelované ručně podle fotek${h.seen ? ` z roku ${h.seen}` : ''}` : h.src & 2 ? 'skutečná barva z fotky' : '<span class="guess">barvu zatím neznáme</span>'])
  if (h.solid) rows.push(['Podloubí', 'dá se jím projít, <span class="guess">klenba odhadnutá</span>'])
  const no = h.no && `${h.street ?? ''} ${h.no}`.trim(); if (h.name && no) rows.unshift(['Adresa', esc(no)])
  card(h.name ?? (no || 'Budova bez čísla'), !h.no && (h.street || street(...h.at, 40)), rows)
}

// ---- looking for a street, a number, a place ----
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
function search(q) {
  const w = plain(q.trim()); if (w.length < 2 && !/^\d/.test(w)) return []
  const out = [], rank = (n) => (plain(n).startsWith(w) ? 0 : plain(n).split(/\s/).some((p) => p.startsWith(w)) ? 1 : plain(n).includes(w) ? 2 : 9)
  for (const [name, at, far, side] of TOUR) if (rank(name) < 9) out.push({ r: rank(name) - 0.5, name, kind: 'místo', go: () => go(stand(at, far, side)) })
  for (const p of world.names.places) if (rank(p.name) < 9 && !out.some((o) => plain(o.name) === plain(p.name))) out.push({ r: rank(p.name) + 0.2, name: p.name, kind: 'místo', go: () => go(stand(p.at, 80, 20)) })
  for (const s of world.names.streets) if (rank(s.name) < 9) out.push({ r: rank(s.name), name: s.name, kind: 'ulice', go: () => { const l = s.lines.reduce((a, b) => (b.length > a.length ? b : a)), k = Math.floor(l.length / 4) * 2; go(stand([l[k], l[k + 1]], 170, 20)) } })
  if (/\d/.test(w)) for (const h of world.houses.all) if (h.no) { const n = plain(`${h.street ?? ''} ${h.no}`); if (h.no.split(', ').includes(w) || (/\D/.test(w) && n.includes(w))) out.push({ r: h.no.split(', ').includes(w) ? 0 : 1, name: `${h.street ?? ''} ${h.no}`.trim(), kind: 'dům', go: () => { go(stand(h.at, 70, 20)); show(h) } }) }
  return out.sort((a, b) => a.r - b.r).slice(0, 12)
}
$('find').addEventListener('input', () => { const q = $('find').value, l = world ? search(q) : [], u = $('found'); u.hidden = q.trim().length < 2 && !l.length; u.replaceChildren(...(l.length ? l.map((o) => { const li = document.createElement('li'), b = document.createElement('button'), k = document.createElement('small'); b.textContent = o.name; k.textContent = o.kind; b.append(k); b.onclick = () => { u.hidden = true; $('find').blur(); o.go() }; li.append(b); return li }) : [Object.assign(document.createElement('p'), { textContent: 'Nic takového v modelu není. Zkuste ulici nebo číslo domu.' })])) })
$('find').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('found').querySelector('button')?.click(); if (e.key === 'Escape') { $('found').hidden = true; $('find').blur() } }); document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.find')) $('found').hidden = true })

// ---- buttons ----
let said; function hint(t) { $('hint').textContent = t; $('hint').hidden = false; clearTimeout(said); said = setTimeout(() => { $('hint').hidden = true }, 5200) }
$('fly').onclick = () => setWalking(false); $('walk').onclick = () => setWalking(true)
$('honest').onclick = () => { const on = $('honest').ariaPressed !== 'true'; $('honest').ariaPressed = on; world.honest(on); dirty = true; if (on) hint('Fialová je odhad. Všechno ostatní je změřené nebo vyfocené. Nakreslená okna jsou schovaná.') }
$('about').onclick = () => $('info').showModal()
for (const [name, at, far, side] of TOUR) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { show(null); go(stand(at, far, side)) }; $('tour').append(b) }

// ---- names over the town ----
const signs = SIGNS.map(([name, x, y, h]) => { const el = document.createElement('b'); el.textContent = name; $('labels').append(el); return { el, x, y, h, p: new THREE.Vector3(), w: 0 } }), v = new THREE.Vector3()
function label() { for (const s of signs) { const far = camera.position.distanceTo(s.p); v.copy(s.p).project(camera); const seen = !walking && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && far < 2600 && far > 60; s.el.hidden = !seen; if (seen) { s.w ||= s.el.offsetWidth; s.el.style.transform = `translate(${Math.round(((v.x + 1) / 2) * innerWidth - s.w / 2)}px, ${Math.round(((1 - v.y) / 2) * innerHeight - 38)}px)` } } }

// ---- the address remembers the view ----
let noted = 0; const note = () => { const p = camera.position, t = walking ? null : controls.target, f = (n) => Math.round(n); history.replaceState(null, '', walking ? `#chuze=${f(me.x)},${f(me.y)},${f((me.yaw * 180) / Math.PI)}${!me.on && world.bridges.at(me.x, me.y) ? ',1' : ''}` : `#pohled=${[p.x, -p.z, p.y, t.x, -t.z].map(f).join(',')}`) }
function arrive() {
  const [, kind, list] = /^#(pohled|chuze)=([-\d.,]+)$/.exec(location.hash) ?? [], n = list?.split(',').map(Number) ?? []
  if (kind === 'pohled' && n.length === 5 && n.every(Number.isFinite)) return go({ from: new THREE.Vector3(n[0], n[2], -n[1]), to: new THREE.Vector3(n[3], world.ground(n[3], n[4]) + 4, -n[4]) }, 0)
  if (kind === 'chuze' && (n.length === 3 || n.length === 4) && n.every(Number.isFinite)) { go(stand([n[0], n[1]], 100, 0), 0); setWalking(true, [n[0], n[1]], n[3] === 1); me.yaw = (n[2] * Math.PI) / 180; return }
  go(stand([-150, -60], 1250, 15, 0.75), 0); go(stand(TOUR[0][1], innerWidth < innerHeight ? 260 : 210, 20), 2600)
}

let last = performance.now(), checked = 0
function frame(now) {
  requestAnimationFrame(frame); const dt = now - last; last = now
  if (flight) fly(dt); else if (walking) walk(dt); else { controls.update(); const g = world.ground(camera.position.x, -camera.position.z) + 2.5; if (camera.position.y < g) { camera.position.y = g; dirty = true } }
  if ((checked += dt) > 180) { checked = 0; world.update(camera) }
  if (world.dirty) { world.dirty = false; dirty = true }
  if (dirty) { dirty = false; renderer.render(scene, camera); label(); noted = now } else if (noted && now - noted > 700) { noted = 0; note() }
}
open(scene, (k) => { $('wait').querySelector('progress').value = k }).then((w) => {
  world = w; for (const s of signs) s.p.set(s.x, w.ground(s.x, s.y) + s.h, -s.y)
  $('wait').remove(); arrive(); requestAnimationFrame((t) => { last = t; frame(t) }); window.town = { world, camera, controls, renderer, go, stand, setWalking, floor, ask, me, get still() { return !flight && !world.loading && world.ready } }
}).catch((e) => { console.error(e); $('wait').innerHTML = '<b>Město se nepodařilo načíst.</b><span>Zkontrolujte připojení a načtěte stránku znovu. Model potřebuje prohlížeč z posledních dvou let.</span>' })
