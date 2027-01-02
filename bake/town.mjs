/**
 * Bakes the houses of the whole town: map/ and the photo in cache/ -> web/public/town/.
 *   node bake/town.mjs [i,j …]       only these squares
 * One file for each square of 128 m with its roofs (the photo laid on them), walls and sketched windows, and houses/far.glb
 * with all houses as one sees them from afar: only walls and roofs in one colour, lit already, a node for each square. The bridges
 * (map/bridges.json) lie in the same files, their decks among the roofs; bridges.json says where one can stand on them.
 */
import fs from 'node:fs'
import path from 'node:path'
import { BOX, OUT, SQUARES, TILE, address, eave, ground, inTown, leanAt, looks, middle, round, tileOf, town, who } from './map.mjs'
import { PLAIN, house } from './houses.mjs'
import { FRONTS, front, solid } from './fronts.mjs'
import { bin, face, write } from './glb.mjs'
import { chimney, chimneys, plan } from './chimneys.mjs'
import { CONCRETE, THICK, bridge, bridges, cuts, hidden, middleOf } from './bridges.mjs'
import { colourAt, picture } from './picture.mjs'
import { BEHIND, HANDMADE, behind } from './places.list.mjs'

const only = process.argv.slice(2), t0 = Date.now(), squares = new Map(), cards = []
const linear = (hex) => [1, 3, 5].map((i) => (Number.parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2)
town.houses.forEach((h, n) => { const m = middle(h.pts); if (!inTown(...m)) return; const k = tileOf(...m).join(); if (!squares.has(k)) squares.set(k, []); squares.get(k).push(n) })
const spans = new Map(); for (const b of bridges) { const k = tileOf(...middleOf(b)).join(); if (!squares.has(k)) squares.set(k, []); if (!spans.has(k)) spans.set(k, []); spans.get(k).push(b) }
const stacks = new Map(); for (const c of chimneys) { const k = tileOf(...c.at).join(); if (!squares.has(k)) squares.set(k, []); if (!stacks.has(k)) stacks.set(k, []); stacks.get(k).push(c) }

// ---- the cards of the houses, the streets and the places one can look for ----
town.houses.forEach((h, n) => {
  const look = looks[h.id] ?? {}, byHand = HANDMADE.has(h.id); if (!inTown(...middle(h.pts))) return
  const card = { id: h.id, pts: h.pts.flat().map((v) => round(v, 10)), base: round(h.base, 10) }
  const a = address.get(n); if (a) { card.no = [...new Set(a.map((q) => q[0]))].join(', '); card.street = [...new Set(a.map((q) => q[1]).filter(Boolean))].join(', ') }
  // the register often says one storey where there are more: what the height rules out is left out
  const levels = +h.tags['building:levels']; if (levels && !(h.h > levels * 3.7 + 6.5)) card.levels = levels; if (h.tags.start_date) card.since = since(h.tags.start_date); if (h.h) card.high = round(h.h, 10)
  card.src = (h.roof ? 1 : 0) | (look.wall ? 2 : 0) | (byHand || BEHIND[h.id] || FRONTS.has(h.id) ? 4 : 0) | (h.guessed ? 8 : 0) | (h.unseen ? 16 : 0) | (h.tags.building === 'roof' ? 32 : 0); const walls = solid(h.id); if (walls) card.solid = walls.map((r) => r.flat().map((v) => round(v))); if (FRONTS.has(h.id)) { card.seen = FRONTS.get(h.id).year; const name = called(FRONTS.get(h.id).house.name ?? FRONTS.get(h.id).block.name); if (name && !h.what) card.name = name } if (h.what) { card.what = h.what; card.how = h.how } cards.push(card)
})
for (const c of chimneys) cards.push({ id: c.id, what: 'Komín', how: c.how, wide: c.pipes ? undefined : c.wide, pts: plan(c).flat().map((v) => round(v, 10)), base: round(c.base, 10), high: c.h, src: 0 })
/** what people call a building which was modelled after photos, from the name of its block: `Litomyšlská, lékárna` is `Lékárna, Litomyšlská`; an ordinary house has only its address */
function called(name) {
  const [first, ...rest] = name.replace(/ čp\. \d+$/, '').split(', '), street = rest.length && (first === 'Javorka' || town.streets.some((s) => s.tags.name === first)), text = street ? `${rest[0][0].toUpperCase()}${rest.join(', ').slice(1)}, ${first}` : [first, ...rest].join(', ')
  return /\d|(^|\s)(dům|domy|křídlo)(\s|$)/i.test(text) ? null : text
}
/** the register sorts older houses into periods and writes the last day of the period, which is not a year of building */
function since(date) { const ends = [1919, 1945, 1960, 1970, 1980, 1990, 2000], y = +date.slice(0, 4), k = date.slice(4) === '-12-31' ? ends.indexOf(y) : -1; return k < 0 ? String(y) : k ? `${ends[k - 1] + 1} až ${y}` : '1919 nebo dříve' }
const streets = new Map(), PUBLIC = /^(school|library|townhall|clinic|hospital|place_of_worship|post_office|bus_station|social_facility|theatre|community_centre|kindergarten)$/, places = new Map()
for (const s of town.streets) if (s.tags.name) { if (!streets.has(s.tags.name)) streets.set(s.tags.name, []); streets.get(s.tags.name).push(s.pts) }
for (const { tags, at, pts, what } of [...town.points, ...town.houses, ...town.areas]) {
  const p = at ?? middle(pts); if (!tags.name || !inTown(...p) || tags.information || !(what || tags.historic || tags.railway === 'station' || tags.tourism === 'artwork' || tags.tourism === 'museum' || tags.leisure === 'park' || PUBLIC.test(tags.amenity ?? ''))) continue
  if (!places.has(tags.name)) places.set(tags.name, p.map((v) => round(v, 10)))
}
// the names of the modelled buildings, unless the map has nearly the same name there: `Poliklinika` beside `Městská poliklinika`
const words = (name) => name.toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length > 5)
for (const c of cards) if (c.name) {
  const at = middle(town.houses.find((h) => h.id === c.id).pts), same = [...places].some(([name, p]) => Math.hypot(p[0] - at[0], p[1] - at[1]) < 60 && words(name).some((w) => words(c.name).includes(w)))
  if (!same && !places.has(c.name)) places.set(c.name, at.map((v) => round(v, 10)))
}
if (!only.length) {
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'houses.json'), JSON.stringify(cards))
  // for each bridge how wide it is, how long it is between the banks, how high over what is under it, and the cuts of its deck: [the left edge x, y, height, the right edge x, y, height, 1 where the piece which begins here is open below]
  fs.writeFileSync(path.join(OUT, 'bridges.json'), JSON.stringify(bridges.map((b) => {
    const c = cuts(b), m = (q) => q.left.map((v, k) => (v + q.right[k]) / 2), flat = (a, e) => Math.hypot(a[0] - e[0], a[1] - e[1]), open = c.filter((q, i) => q.open || c[i - 1]?.open), on = m(open.at(-1)).map((v, k) => v - m(open[0])[k]), l = Math.hypot(on[0], on[1])
    const wide = Math.abs((b.left[0][0] - b.right[0][0]) * on[1] - (b.left[0][1] - b.right[0][1]) * on[0]) / l, high = Math.max(...Array.from({ length: 21 }, (_, i) => { const p = m(open[0]).map((v, k) => v + (on[k] * i) / 20); return p[2] - ground(p[0], p[1]) }))
    return { id: b.id, for: b.for, guess: b.guess ?? 0, hidden: hidden(b) ? 1 : 0, wide: round(wide, 10), long: Math.round(l), high: round(high, 10), thick: THICK[b.for], cuts: c.map((q) => [...q.left, ...q.right].map((v) => round(v)).concat(q.open ? 1 : 0)) }
  })))
  fs.writeFileSync(path.join(OUT, 'names.json'), JSON.stringify({ streets: [...streets].map(([name, lines]) => ({ name, lines: lines.map((l) => l.flat().map((v) => Math.round(v))) })), places: [...places].map(([name, at]) => ({ name, at })) }))
}

const SHARE = process.env.SHARE?.split('/').map(Number), index = []; let triangles = 0, bytes = 0, built = 0
if (!only.length && !SHARE) fs.rmSync(path.join(OUT, 'houses'), { recursive: true, force: true })
if (!only.length && !(SHARE?.[0] > 0)) await fromAfar()
let turn = 0
for (const [key, list] of squares) {
  const skip = (only.length && !only.includes(key)) || (SHARE && turn++ % SHARE[1] !== SHARE[0])
  if (skip) continue
  const parts = { roof: bin(), wall: bin(), window: bin() }, rings = [], unseen = [], tops = [], box = [Infinity, Infinity, -Infinity, -Infinity], [i, j] = key.split(',').map(Number)
  for (const n of list) {
    const half = BEHIND[town.houses[n].id], whole = town.houses[n], h = half ? { ...whole, pts: behind(whole.pts, half), roof: [0, whole.roof?.[1] ?? 0, whole.roof?.[2] ?? null, half.eave, half.ridge] } : whole, look = looks[h.id] ?? {}, m = middle(h.pts), byHand = HANDMADE.has(h.id)
    if (byHand) continue
    const lean = leanAt(...m, h.id), wall = look.wall ? linear(look.wall) : PLAIN, known = look.wall ? 1 : 0.5, sure = h.roof ? 1 : 0.5
    const on = ([x, y, z]) => { const up = z - ground(x, y), q = [x + lean[0] * up, y + lean[1] * up]; box[0] = Math.min(box[0], q[0]); box[1] = Math.min(box[1], q[1]); box[2] = Math.max(box[2], q[0]); box[3] = Math.max(box[3], q[1]); return q }
    const put = (kind, pts, dir, colour, seen = known) => {
      if (kind === 'roof') { const q = pts.map(on); rings.push(q); if (h.unseen) unseen.push(q); else tops.push({ id: h.id, pts, at: q }); face(parts.roof, pts, dir, q, pts.map(() => [1, 1, 1, sure])) }
      else if (kind === 'window') face(parts.window, pts, dir, [[0, 1], [1, 1], [1, 0], [0, 0]])
      else face(parts.wall, pts, dir, null, colour.map((c) => [...c, seen]))
    }
    if (FRONTS.has(h.id)) { front(h.id, put, { ground }); built++; if (!half) continue }
    if (house(h, n, { ground, who, eave }, wall, look.roof ? linear(look.roof) : [0.3, 0.28, 0.27], put) && !FRONTS.has(h.id)) built++
  }
  for (const c of stacks.get(key) ?? []) chimney(c, linear(c.colour), 18, (pts, dir, colour) => face(parts.wall, pts, dir, null, pts.map(() => [...colour, c.how === 'photo' ? 0.5 : 1])))
  // the photo shows a deck where it is: it does not lean like the houses
  for (const b of spans.get(key) ?? []) bridge(b, ground, (kind, pts, dir, colour) => {
    if (kind === 'wall') return face(parts.wall, pts, dir, null, colour.map((c) => [...c, 0.5]))
    const q = pts.map(([x, y]) => [x, y]); rings.push(q); if (hidden(b)) unseen.push(q); for (const [x, y] of q) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y) }
    face(parts.roof, pts, dir, q, pts.map(() => [1, 1, 1, b.guess ? 0.5 : 1]))
  })
  if (!parts.roof.p.length && !parts.wall.p.length) continue
  const b = [box[0] - 0.5, box[1] - 0.5, box[2] + 0.5, box[3] + 0.5], uv = parts.roof.uv
  for (let k = 0; k < uv.length; k += 2) { uv[k] = (uv[k] - b[0]) / (b[2] - b[0]); uv[k + 1] = (b[3] - uv[k + 1]) / (b[3] - b[1]) }
  const made = await write(path.join(OUT, `houses/${i}_${j}.glb`), parts, [(i + 0.5) * TILE, (j + 0.5) * TILE])
  fs.writeFileSync(path.join(OUT, `houses/${i}_${j}.webp`), await picture(b, rings, unseen, tops))
  triangles += made.count; bytes += made.bytes + fs.statSync(path.join(OUT, `houses/${i}_${j}.webp`)).size; index.push([i, j])
}
// the squares which have a file: one with nothing but hand-made houses has none. Of several shares the last one to finish sees them all
if (!only.length) fs.writeFileSync(path.join(OUT, 'squares.json'), JSON.stringify({ tile: TILE, box: BOX, land: SQUARES, houses: [...squares.keys()].filter((k) => fs.existsSync(path.join(OUT, `houses/${k.replace(',', '_')}.glb`))).map((k) => k.split(',').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]) }))
/** the houses from afar; what the viewer does to the photo and the light of its lamps are in the colours already */
async function fromAfar() {
  const SUN = [0.78, -0.14, 0.6], parts = {}, mix = (a, b, k) => a + (b - a) * k, step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
  const develop = (c) => { const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, dusk = 1 - step(0.02, 0.2, l); return c.map((v, k) => mix(l, v, 1.22 - 0.55 * dusk) * mix([1.02, 1.13, 1.13][k], [1.85, 1.72, 1.4][k], dusk)) }
  for (const [key, list] of squares) {
    const b = { p: [], n: [], uv: [], c: [] }
    for (const n of list) {
      const h = town.houses[n], look = looks[h.id] ?? {}; if (HANDMADE.has(h.id)) continue
      const roof = develop(look.roof ? linear(look.roof) : [0.3, 0.28, 0.27]), wall = look.wall ? linear(look.wall) : PLAIN, known = look.wall ? 1 : 0.5, sure = h.roof ? 1 : 0.5, half = BEHIND[h.id]
      const put = (kind, pts, dir) => {
        const u = [0, 1, 2].map((k) => pts[1][k] - pts[0][k]), v = [0, 1, 2].map((k) => pts[2][k] - pts[0][k]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w) || 1, side = w[0] * dir[0] + w[1] * dir[1] + w[2] * dir[2] < 0 ? -1 : 1, sun = Math.max(0, (side * (w[0] * SUN[0] + w[1] * SUN[1] + w[2] * SUN[2])) / l)
        const c = kind === 'roof' ? roof.map((q) => q * (0.78 + 0.34 * sun)) : wall.map((q, k) => q * (0.39 + 0.637 * sun * [1, 0.88, 0.72][k])); face(b, pts, dir, null, pts.map(() => [...c, kind === 'roof' ? sure : known]))
      }
      if (FRONTS.has(h.id)) { front(h.id, (kind, pts, dir) => put(kind, pts, dir), { ground, plain: true }); if (!half) continue }
      house(half ? { ...h, pts: behind(h.pts, half), roof: [0, h.roof?.[1] ?? 0, h.roof?.[2] ?? null, half.eave, half.ridge] } : h, n, { ground, who, eave }, wall, roof, put, true)
    }
    for (const s of stacks.get(key) ?? []) chimney(s, linear(s.colour), 8, (pts, dir, colour) => face(b, pts, dir, null, pts.map(() => [...colour.map((v) => v * (0.39 + 0.637 * Math.max(0, dir[0] * SUN[0] + dir[1] * SUN[1] + dir[2] * SUN[2]))), s.how === 'photo' ? 0.5 : 1])))
    for (const s of spans.get(key) ?? []) { const deck = develop(hidden(s) ? linear('#8f8b86') : await colourAt(...middleOf(s))); bridge(s, ground, (kind, pts, dir) => face(b, pts, dir, null, pts.map(() => (kind === 'roof' ? [...deck, s.guess ? 0.5 : 1] : [...CONCRETE.map((v) => v * 0.6), 0.5])))) }
    b.n = []; if (b.p.length) parts[key.replace(',', '_')] = b
  }
  const made = await write(path.join(OUT, 'houses/far.glb'), parts, [0, 0]); console.log(`from afar: ${made.count} triangles, ${(made.bytes / 1e6).toFixed(1)} MB`)
}
console.log(`${built} houses in ${index.length} squares, ${triangles} triangles, ${(bytes / 1e6).toFixed(1)} MB, ${Math.round((Date.now() - t0) / 1000)} s`)
