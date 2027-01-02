/**
 * The map of the town (map/) and questions about it. The frame of the map: x east, y north, z up, metres from the middle
 * of Staré náměstí. Files for the browser are y up: a point (x, y, z) of the map stands at (x, z, −y) there.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { HANDMADE } from './places.list.mjs'
import { FRONTS } from './fronts.mjs'

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'web/public/town')
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'))
export const town = read('map/town.json'), trees = read('map/trees.json'), looks = read('map/looks.json'), lean = read('map/lean.json')
// ---- an arcade is a building of its own in the map: it belongs to the house which stands over it, and the plan of both is one ----
const joined = new Set([...FRONTS.values()].flatMap(({ house }) => house.join ?? []))
town.houses = town.houses.filter((h) => !joined.has(h.id))
// ---- a gate or a stand is no building in the map: its plan, its height and its name are in map/fronts.json ----
for (const { house, block } of FRONTS.values()) if (house.own) { let h = town.houses.find((q) => q.id === house.id); if (!h) town.houses.push((h = { id: house.id })); Object.assign(h, { pts: [], hm: house.own.h, roof: null, what: block.what }, house.own) }
for (const h of town.houses) { const f = FRONTS.get(h.id); if (f) { h.pts = f.house.ring.map((p) => f.at(...p)); looks[h.id] = { ...looks[h.id], wall: f.house.wall, sure: 1 } } }
// a house which was laid to the wrong one of the aerial pictures: the right one is told with its block
for (const [id, { block }] of FRONTS) if (block.picture != null) lean.houses[id] = block.picture
// ---- the houses which stand, with what is known better than in the map: the surface of the day of the photo, the floors of the register ----
const surface = read('map/surface.json'), register = read('map/register.json')
const green = (c) => { if (!c) return false; const [r, g, b] = [1, 3, 5].map((k) => Number.parseInt(c.slice(k, k + 2), 16)); return g >= Math.max(r, b) + 2 }
// a reservoir buried under the trees of Javorka is a building only for the register
town.houses = town.houses.filter((h) => h.id !== 'w279713459' && !surface[h.id]?.gone)
for (const h of town.houses) {
  if (h.what) continue
  const s = surface[h.id] ?? {}, [floors, done] = register[h.id] ?? []
  if (floors) h.tags['building:levels'] = String(floors); if (done) h.tags.start_date = done
  if (s.roof) { h.roof = s.roof; h.h = s.h; h.hm = s.hm; h.fine = true }
  // the shape of its roof is not known, and where the photo shows leaves it is a tree that was measured
  if (s.why === 'middle' && !looks[h.id]?.leaves && !green(looks[h.id]?.roof)) h.h = h.hm = s.hm
  // finished after the photo: nobody has measured it and the photo shows what was there before
  if (s.new) { const garage = /^garages?$/.test(h.tags.building), n = Number.parseInt(h.tags['building:levels'], 10) || 1; h.h = h.hm = garage ? 2.8 : 0.6 + 3.2 * n; h.roof = null; h.guessed = h.unseen = true; delete looks[h.id] }
}

// ---- measured, but not the house: over a small building the laser saw the crown of a tree or the eaves of a neighbour ----
const sizeOf = (r) => Math.abs(r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)) / 2
for (const h of town.houses) {
  const garage = /^garages?$/.test(h.tags.building), most = garage ? 4.5 : 6
  if (HANDMADE.has(h.id) || h.what || h.fine || h.unseen || !(h.h > most) || sizeOf(h.pts) > 48 || !(looks[h.id]?.leaves || h.h > 2.2 * h.hm || (garage && h.hm <= 4) || (!h.roof && h.h > 7 && h.h > 1.3 * h.hm))) continue
  h.h = h.hm >= 2.2 && h.hm <= most - 0.5 ? h.hm : 2.8; h.hm = h.h; h.roof = null; h.guessed = true
}
// ---- nobody could measure it, for trees stand over it: as high as its storeys in the register, or as a shed ----
for (const h of town.houses) if (!h.h && !HANDMADE.has(h.id)) { const n = Number.parseInt(h.tags['building:levels'], 10) || 0; h.h = h.hm = n > 1 ? 0.6 + 3.2 * n : 2.8; h.roof = null; h.guessed = true }

const extent = read('map/extent.json')
export const TILE = extent.tile, BOX = { x0: extent.x0, y0: extent.y0, x1: extent.x1, y1: extent.y1 }, SQUARES = extent.squares, mine = new Set(SQUARES.map((s) => s.join()))
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), round = (v, k = 100) => Math.round(v * k) / k
export const middle = (r) => [0, 1].map((k) => r.reduce((s, p) => s + p[k], 0) / r.length)
/** is the place in one of the squares of the town? */
export const inTown = (x, y) => mine.has(tileOf(x, y).join())
export const tileOf = (x, y) => [Math.floor(x / TILE), Math.floor(y / TILE)]

const info = read('map/ground.json'), file = fs.readFileSync(path.join(ROOT, 'map/ground.i16')), lidar = new Int16Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))
/** the measured height of the ground */
export function ground(x, y) {
  const gx = clamp((x - info.x0) / info.step, 0, info.nx - 1.001), gy = clamp((y - info.y0) / info.step, 0, info.ny - 1.001), i = Math.floor(gx), j = Math.floor(gy), u = gx - i, v = gy - j, k = j * info.nx + i
  return ((lidar[k] * (1 - u) + lidar[k + 1] * u) * (1 - v) + (lidar[k + info.nx] * (1 - u) + lidar[k + info.nx + 1] * u) * v) * info.unit
}

// ---- which house stands where ----
const S = 0.5, N = TILE / S, owners = new Map()                   // for each square of the town the index of the house on every half metre
const sheet = (i, j) => { const k = i * 4096 + j; let a = owners.get(k); if (!a && mine.has(`${i},${j}`)) owners.set(k, (a = new Int16Array(N * N).fill(-1))); return a }
town.houses.forEach((h, n) => {
  if (h.tags.building === 'roof' || h.what) return
  const r = h.pts, ys = r.map((p) => p[1])
  for (let j = Math.ceil(Math.min(...ys) / S - 0.5); (j + 0.5) * S <= Math.max(...ys); j++) {
    const y = (j + 0.5) * S, xs = []
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) }
    xs.sort((a, b) => a - b)
    for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.ceil(xs[k] / S - 0.5); (i + 0.5) * S <= xs[k + 1]; i++) { const a = sheet(Math.floor(i / N), Math.floor(j / N)); if (a) a[(j - Math.floor(j / N) * N) * N + i - Math.floor(i / N) * N] = n }
  }
})
/** index of the house at a place, or −1 */
export const who = (x, y) => { const i = Math.floor(x / S), j = Math.floor(y / S), a = owners.get(Math.floor(i / N) * 4096 + Math.floor(j / N)); return a ? a[(j - Math.floor(j / N) * N) * N + i - Math.floor(i / N) * N] : -1 }
/** height of the eaves of a house, over the square */
export const eave = (n) => { const h = town.houses[n]; return h.roof ? (h.roof[0] > 0.5 ? (h.roof[3] + h.roof[4]) / 2 : h.roof[3]) : h.base + (h.h ?? 3) * 0.66 }

// ---- how the photo leans ----
const placed = new Map(), L = 256
for (const h of town.houses) if (h.id in lean.houses) { const m = middle(h.pts), k = `${Math.floor(m[0] / L)},${Math.floor(m[1] / L)}`; if (!placed.has(k)) placed.set(k, []); placed.get(k).push([lean.houses[h.id], m]) }
function nearest(x, y) {
  const i = Math.floor(x / L), j = Math.floor(y / L); let best = Infinity, pic
  for (let r = 0; r < 64; r++) {
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r) for (const [p, [u, v]] of placed.get(`${i + a},${j + b}`) ?? []) { const d = (u - x) ** 2 + (v - y) ** 2; if (d < best) { best = d; pic = p } }
    if (best <= (r * L) ** 2) return pic
  }
  return pic ?? 0
}
/** how far aside the photo draws a point one metre above the ground of this place: [east, north] */
export function leanAt(x, y, id) {
  const [a, b] = lean.places[lean.houses[id] ?? nearest(x, y)]
  return [(x - a) / lean.height, (y - b) / lean.height]
}

// ---- addresses: the number of a house and its street ----
export const address = new Map()
for (const p of town.points) { const n = p.tags['addr:housenumber'] && who(...p.at); if (n >= 0 && n !== '') { const s = [p.tags['addr:housenumber'], p.tags['addr:street'] ?? '']; if (!address.has(n)) address.set(n, []); address.get(n).push(s) } }
