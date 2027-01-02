/** Houses of the map in whose place a hand-made model from assets/ stands. */
export const HANDMADE = new Set((
  // the church, the town halls, the museum and the new bank on the square, the school, the deanery
  'w62195676 w62196293 w62195476 w967654000 r966890 w62196212 w62196271 w62195834 w62196363 ' +
  // Vyskočilova vila; the chapel and the gallery house in Moravská; the clinic; Javorka
  'w62196462 w763081731 w62195968 w62195914 w279714058 w279712821 w62191283 z8300125566795776 ' +
  // the rotunda with its gate and bell tower
  'w62196325 w485787161 w485787160 ' +
  // the prayer house in Parník; the chapel Na Horách and the cottage by it
  'w62189495 w62189608 w1201124891 ' +
  // a family house in Parník
  'w62189657'
).split(' '))

/** Only the front of these is modelled, the plain house goes on behind it: the line of the front, its depth, the eaves and the ridge. The last one has a low flat part behind its arcade (map/fronts.json). */
export const BEHIND = { w62196130: { front: [[-36.4, 33.1], [-27.1, 43.9]], deep: 13, eave: 10.3, ridge: 17.8 }, w62195368: { front: [[18.19, -49.61], [1.15, -34.99]], deep: 15.4, eave: 9.05, ridge: 9.05 } }
/** the part of a ring which lies more than `deep` behind the line */
export function behind(ring, { front: [a, b], deep }) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], off = (p) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1] - deep, out = []
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], u = off(p), v = off(q); if (u >= 0) out.push(p); if (u * v < 0) { const k = u / (u - v); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]) } })
  return out
}
