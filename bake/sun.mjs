/**
 * Takes the morning shade off the roofs. The photo was taken with the sun low in the east, so the sides of the roofs which look
 * west lie in the shade, eight times darker than the others and blue: on the photo a red roof is red only on one side.
 *
 * Which sides these are follows from their slope and from where the sun stood. There each pixel in the shade gets the colour of
 * the sunny side of the same roof; how light it is against its neighbours, the drawing of the roof, stays as the photo shows it.
 * When no side in the sun belongs to it, or the two differ more than the sun can do (then it is another roofing), its own colour
 * is made lighter by what the shade takes from a roof in the middle.
 */
/** where the sun stood, [east, north, up], measured on 4,000 pairs of roof sides: 98 degrees from the north, 31 high; the shadows say the same */
const SUN = [0.849, -0.119, 0.515]
/** a side which the sun meets at less than LOW may be in the shade; the shade is at most MOST times darker, in the middle SHADE times in red, green and blue; the light of the sky against that of the sun */
const LOW = 0.34, MOST = 25, SHADE = [8.7, 6, 3.4], SKY = 0.15
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], light = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b
const LINEAR = Float32Array.from({ length: 256 }, (_, v) => (v / 255) ** 2.2), code = (v) => Math.round(255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2))
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const middle = (list) => { const a = Float32Array.from(list).sort(); return a[a.length >> 1] }

/** the sides of the roofs: faces of one house which lie in one plane belong together */
function sides(faces) {
  const all = [], houses = new Map()
  for (const { id, pts, at } of faces) {
    let n = [0, 0, 0]; for (let i = 1; i + 1 < pts.length; i++) { const u = [0, 1, 2].map((k) => pts[i][k] - pts[0][k]), v = [0, 1, 2].map((k) => pts[i + 1][k] - pts[0][k]); n = [n[0] + u[1] * v[2] - u[2] * v[1], n[1] + u[2] * v[0] - u[0] * v[2], n[2] + u[0] * v[1] - u[1] * v[0]] }
    const l = Math.hypot(...n); if (l < 1e-4) continue; n = n.map((v) => v / (n[2] < 0 ? -l : l)); if (n[2] < 0.25) continue
    if (!houses.has(id)) houses.set(id, [])
    const mine = houses.get(id), d = dot(n, pts[0]); let s = mine.find((q) => dot(q.n, n) > 0.994 && Math.abs(q.d - d) < 0.25)
    if (!s) { s = { n, d, area: 0, pts: [], at: [], id, sun: dot(n, SUN), no: all.length + 1, with: mine }; mine.push(s); all.push(s) }
    s.area += l / 2; s.pts.push(...pts); s.at.push(at)
  }
  return all
}
/** calls `row(y, from, to)` for each row of pixels of a polygon */
function fill(poly, w, h, row) {
  const ys = poly.map((p) => p[1]), lo = Math.max(0, Math.ceil(Math.min(...ys) - 0.5)), hi = Math.min(h - 1, Math.floor(Math.max(...ys) - 0.5))
  for (let y = lo; y <= hi; y++) {
    const c = y + 0.5, x = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if (a[1] <= c !== b[1] <= c) x.push(a[0] + ((b[0] - a[0]) * (c - a[1])) / (b[1] - a[1])) }
    x.sort((a, b) => a - b); for (let i = 0; i + 1 < x.length; i += 2) { const a = Math.max(0, Math.ceil(x[i] - 0.5)), b = Math.min(w - 1, Math.floor(x[i + 1] - 0.5)); if (a <= b) row(y, a, b) }
  }
}
/** `data`: the pixels of a picture, red, green and blue first; `px` [x, y] where it begins and `k` pixels a metre; `faces` [{id, pts: its corners in the town, at: its corners on the photo}] */
export function relight(data, w, h, px, k, faces) {
  const B = data.length / (w * h), all = sides(faces), low = all.filter((s) => s.area > 3); let done = 0; if (!low.length) return done
  const map = new Uint16Array(w * h), cells = all.map(() => [])
  for (const s of all) for (const at of s.at) fill(at.map(([x, y]) => [x * k - px[0], -y * k - px[1]]), w, h, (y, a, b) => { for (let x = a; x <= b; x++) map[y * w + x] = s.no })
  for (let i = 0; i < map.length; i++) if (map[i]) cells[map[i] - 1].push(i)
  const at = (i) => [LINEAR[data[i * B]], LINEAR[data[i * B + 1]], LINEAR[data[i * B + 2]]]
  /** the colour of the lighter or the darker part of a side */
  const colour = (list, keep) => { const step = Math.max(1, Math.floor(list.length / 1500)), c = []; for (let i = 0; i < list.length; i += step) { const v = at(list[i]); if (keep(light(...v))) c.push(v) } return c.length > 25 ? { c: [0, 1, 2].map((q) => middle(c.map((v) => v[q]))), share: c.length / Math.ceil(list.length / step) } : null }
  for (const s of all) if (s.sun >= LOW && cells[s.no - 1].length > 200) { const l = middle(cells[s.no - 1].filter((_, i) => i % 7 === 0).map((i) => light(...at(i)))); s.lit = colour(cells[s.no - 1], (v) => v > l * 0.7)?.c }
  for (const s of low) {
    const mine = cells[s.no - 1]; if (mine.length < 60) continue
    // the side in the sun which belongs to it: of the same house, about as steep, near, big
    let best = null, most = 0
    if (s.sun < LOW) for (const q of s.with) { if (!q.lit || Math.abs(Math.acos(Math.min(1, q.n[2])) - Math.acos(Math.min(1, s.n[2]))) > 0.3) continue; let far = Infinity; for (const a of s.pts) for (const b of q.pts) far = Math.min(far, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); const v = Math.min(q.area, s.area * 3) * Math.exp(-far / 3); if (v > most) { most = v; best = q } }
    let dark = null
    if (best) {
      const lit = best.lit, l = light(...lit); dark = colour(mine, (v) => v < l * 0.6); if (!dark || dark.share < 0.2) continue
      const c = dark.c, d = light(...c), ratio = l / d, blue = (c[2] * lit[0]) / (Math.max(c[0], 1e-4) * lit[2]), red = (c[0] * lit[1]) / (c[1] * lit[0])
      // the shade is blue; what the sun still touches has the same colour, only darker, as much as it is turned away. Redder than the side in the sun, or far less red: another roofing
      const same = (blue > 1.12 || (blue > 0.8 && ratio > 5 && l < 0.4) || (blue > 0.7 && s.sun > 0.05 && ratio < (1.8 * (SKY + best.sun)) / (SKY + s.sun))) && red < (lit[0] > lit[1] * 1.35 ? 1.8 : s.sun < 0.05 ? 1.05 : 1.3) && !(lit[0] > lit[1] * 1.35 && red < 0.4)
      // darker than the shade makes it: a darker roofing or a tree over it
      if (same) { s.dark = d; s.ref = lit.map((v) => v * Math.min(1, MOST / ratio) ** 0.4) }
    }
    if (!s.ref && !(s.sun >= 0.05 && s.sun < LOW)) {
      // no side in the sun to take the colour from, or a roof in the shade of a house or a tree: what the shade takes from a roof in this town, by the middle of 1,500 pairs; the colours of such dark places are not sure, so only half of them
      dark = colour(mine, () => true); const d = dark && light(...dark.c); if (!dark || d > (s.sun < 0.05 ? 0.07 : 0.04) || dark.c[2] < Math.max(dark.c[0], dark.c[1]) * (s.sun < 0.05 ? 1.25 : 1.5)) continue
      const own = dark.c.map((v, q) => v * SHADE[q]), l = light(...own), dim = Math.min(1, 0.45 / l); s.dark = d; s.ref = own.map((v) => ((v + l) / 2) * dim)
    }
    if (s.ref) done += s.area
  }
  const seen = new Uint8Array(w * h)
  for (const s of low) {
    if (!s.ref) continue
    const ref = s.ref, l = light(...ref), d = s.dark, r = Math.round(0.8 * k), list = []
    const take = (q) => { if (seen[q]) return; const o = map[q] && all[map[q] - 1]; if (o && o !== s && (o.id !== s.id || (o.sun < LOW))) return; seen[q] = 1; list.push(q) }
    for (const q of cells[s.no - 1]) take(q)
    // the edges are known to half a metre only: also the pixels just beside it
    for (const at of s.at) for (let i = 0; i < at.length; i++) { const a = at[i], b = at[(i + 1) % at.length], n = Math.ceil((Math.hypot(b[0] - a[0], b[1] - a[1]) * k) / 2) || 1; for (let j = 0; j <= n; j++) { const x = Math.round((a[0] + ((b[0] - a[0]) * j) / n) * k - px[0]), y = Math.round(-(a[1] + ((b[1] - a[1]) * j) / n) * k - px[1]); for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v <= r * r && x + u >= 0 && y + v >= 0 && x + u < w && y + v < h) take((y + v) * w + x + u) } }
    // and what is as dark as the shade and hangs together with it, up to 2.5 m far into the sides in the sun
    for (let from = 0, turn = 0; turn < 2.5 * k; turn++) { const to = list.length; for (let i = from; i < to; i++) { const q = list[i], x = q % w; if (light(...at(q)) > d * 2) continue; for (const o of [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (o >= 0 && o < map.length && !seen[o] && map[o] && all[map[o] - 1].id === s.id && light(...at(o)) < d * 2) { seen[o] = 1; list.push(o) } } from = to }
    for (const i of list) {
      const c = at(i), v = light(...c), t = 1 - smooth(l * 0.55, l * 0.95, v); if (t <= 0) continue
      // in the full shade the drawing of the roof, at the edge of the shade only its colour
      const full = 1 - smooth(Math.min(d * 1.8, l * 0.4), l * 0.6, v), draw = 1 + (Math.min(1.2, Math.max(0.3, (v / d) ** 0.7)) - 1) * full; for (let q = 0; q < 3; q++) data[i * B + q] = code(c[q] + (ref[q] * draw - c[q]) * t)
    }
  }
  return done
}
