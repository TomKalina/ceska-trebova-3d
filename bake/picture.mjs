/** Cuts the roofs out of the photo. */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { area } from './houses.mjs'
import { ROOT, TILE, round } from './map.mjs'
import { relight } from './sun.mjs'

sharp.concurrency(2); sharp.cache(false)
const K = 8                                                    // pixels a metre

/** the mean colour of the photo on a square of 3 m around a place, linear */
export async function colourAt(x, y) {
  const i = Math.floor(x / TILE), j = Math.floor(y / TILE), side = TILE * K, n = 3 * K, put = (v) => Math.min(side - n, Math.max(0, Math.round(v - n / 2)))
  const { channels } = await sharp(await sharp(path.join(ROOT, `cache/photo/${i}_${j}.webp`)).extract({ left: put((x - i * TILE) * K), top: put(((j + 1) * TILE - y) * K), width: n, height: n }).toBuffer()).stats()
  return channels.slice(0, 3).map((c) => (c.mean / 255) ** 2.2)
}
/** the piece of the photo which covers the roofs of a square; what is not a roof is left grey, so that the file stays small; so are
 * the roofs the photo has not seen yet. `faces` [{id, pts, at}] are the faces of the roofs in the town and on the photo, for the shade on them */
export async function picture([x0, y0, x1, y1], rings, unseen = [], faces = []) {
  const px = [Math.floor(x0 * K), Math.floor(-y1 * K)], w = Math.ceil((x1 - x0) * K), h = Math.ceil((y1 - y0) * K), layers = [], side = TILE * K
  for (let i = Math.floor(x0 / TILE); i <= Math.floor(x1 / TILE); i++) for (let j = Math.floor(y0 / TILE); j <= Math.floor(y1 / TILE); j++) {
    const f = path.join(ROOT, `cache/photo/${i}_${j}.webp`); if (!fs.existsSync(f)) continue
    const at = [i * side - px[0], -(j + 1) * side - px[1]], a = [Math.max(0, -at[0]), Math.max(0, -at[1])], b = [Math.min(side, w - at[0]), Math.min(side, h - at[1])]; if (b[0] <= a[0] || b[1] <= a[1]) continue
    layers.push({ input: await sharp(f).extract({ left: a[0], top: a[1], width: b[0] - a[0], height: b[1] - a[1] }).toBuffer(), left: at[0] + a[0], top: at[1] + a[1] })
  }
  const outline = (list) => list.map((r) => (area(r) < 0 ? r.toReversed() : r)).map((r) => `M${r.map(([x, y]) => `${round(x * K - px[0], 10)} ${round(-y * K - px[1], 10)}`).join('L')}Z`).join(''), d = outline(rings), mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="${d}" stroke="#fff" stroke-width="10" stroke-linejoin="round" fill="#fff"/></svg>`)
  const grey = unseen.length ? [{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="${outline(unseen)}" stroke="#8f8b86" stroke-width="6" fill="#8f8b86"/></svg>`) }] : []
  const { data, info } = await sharp({ create: { width: w, height: h, channels: 4, background: '#777f' } }).composite(layers).raw().toBuffer({ resolveWithObject: true }); relight(data, w, h, px, K, faces)
  const cut = await sharp(data, { raw: info }).composite([{ input: mask, blend: 'dest-in' }, ...grey]).png({ compressionLevel: 1 }).toBuffer(), most = 1536
  return sharp(cut).flatten({ background: '#77716c' }).resize({ width: Math.min(w, most), height: Math.min(h, most), fit: 'fill' }).webp({ quality: 74, effort: 4 }).toBuffer()
}
