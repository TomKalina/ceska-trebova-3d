/**
 * Puts the hand-made models of assets/ on their places in the town: assets/ -> web/public/town/places/.
 *   node bake/places.mjs
 * Left out: the ground, streets, trees and plain houses, for the town has its own, measured ones.
 */
import fs from 'node:fs'
import path from 'node:path'
import { Logger } from '@gltf-transform/core'
import { EXTMeshoptCompression } from '@gltf-transform/extensions'
import { dequantize, flatten, join, prune, quantize, reorder, weld } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { OUT, ROOT, ground, leanAt } from './map.mjs'
import { bin, face, io, write } from './glb.mjs'
import { picture } from './picture.mjs'

/** how much lower the zero of a place lies than the zero of the town */
const DROP = { namesti: 0.01, hrbitov: -9, hornimesto: 10.52, moravska: 1.5, nadrazi: -10.05, krucifix: -8.91, vila: 0.14, javorka: -23.46, prazskeho: -0.35, nasplave: 6.28, parnik: -4.56, nahorach: -130.12, rodinnydum: -12.05 }
const at = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/worldmap.json'), 'utf8')).zones
/** takes the roofs of a model out of it and lays the photo on them, as on all the other roofs of the town */
function roofs(doc, [x, y], drop) {
  const b = bin(), rings = [], tops = [], box = [Infinity, Infinity, -Infinity, -Infinity], leans = new Map()
  for (const node of doc.getRoot().listScenes()[0].listChildren()) {
    const mesh = node.getMesh(), key = node.getName().replace(/^(House_glass|House_plinth|House_win|House|Roof)_/, '').replace(/_S_.*$/, ''); if (!mesh || !/^(House|Roof)_/.test(node.getName())) continue
    const m = node.getWorldMatrix()
    for (const p of mesh.listPrimitives()) {
      if (!/Roof|Mansard|Slate|Copper/i.test(p.getMaterial()?.getName() ?? '') && !/^Roof_/.test(node.getName())) continue
      const P = p.getAttribute('POSITION'), I = p.getIndices(), at = [], left = [], tris = []
      for (let k = 0; k < I.getCount(); k += 3) tris.push([0, 1, 2].map((c) => { P.getElement(I.getScalar(k + c), at); const [a, h, d] = [0, 1, 2].map((r) => m[r] * at[0] + m[4 + r] * at[1] + m[8 + r] * at[2] + m[12 + r]); return [a + x, -d + y, h - drop] }))
      if (!leans.has(key)) { const all = tris.flat(), mid = [0, 1].map((c) => all.reduce((s, v) => s + v[c], 0) / all.length); leans.set(key, leanAt(...mid)) }
      const lean = leans.get(key)
      tris.forEach((t, n) => {
        const u = [0, 1, 2].map((c) => t[1][c] - t[0][c]), v = [0, 1, 2].map((c) => t[2][c] - t[0][c]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], up = w[2] / (Math.hypot(...w) || 1)
        // what stands steeply or looks down the photo cannot know
        if (up < 0.3) { for (const c of [0, 1, 2]) left.push(I.getScalar(n * 3 + c)); return }
        const q = t.map(([a, c, z]) => { const h = z - ground(a, c), r = [a + lean[0] * h, c + lean[1] * h]; box[0] = Math.min(box[0], r[0]); box[1] = Math.min(box[1], r[1]); box[2] = Math.max(box[2], r[0]); box[3] = Math.max(box[3], r[1]); return r })
        rings.push(q); tops.push({ id: key, pts: t, at: q }); face(b, t, [0, 0, 1], q, t.map(() => [1, 1, 1, 1]))
      })
      if (left.length) p.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(left)).setBuffer(doc.getRoot().listBuffers()[0])); else p.dispose()
    }
    if (!mesh.listPrimitives().length) node.dispose()
  }
  return { b, rings, tops, box: [box[0] - 0.5, box[1] - 0.5, box[2] + 0.5, box[3] + 0.5] }
}

const taken = new Set(), dir = path.join(OUT, 'places'), list = []
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true })
for (const [zone, drop] of Object.entries(DROP)) {
  const doc = (await io.read(path.join(ROOT, 'assets', zone === 'hrbitov' ? 'hrbitov.glb' : `${zone}/${zone}.glb`))).setLogger(new Logger(Logger.Verbosity.WARN)), scene = doc.getRoot().listScenes()[0], names = new Set(), mine = new Set()
  for (const node of scene.listChildren()) {
    const name = node.getName(), key = name.replace(/^(House_glass|House_plinth|House_win|House|Roof|Onion)_/, '').replace(/_S_.*$/, '')
    let keep = !!node.getMesh() && !/^(Terrain|Tree_|Portal_|Path_|Track_)/.test(name)
    if (zone === 'hrbitov') keep &&= !/^(House_|Roof_\d)/.test(name) && !/^(Apron|Cornice\d|Cross_[hv]$|Downpipe|Finial_|Found_|Gutter|Lantern_|Lun[NSW]_|Onion$|Roof_(apse|bell|cone)|Tower_|Ves(_|tibule)|VWin_|Walls$|WDoor|Win(Apse|N|SS[EW])_)/.test(name)
    else {
      // the hotel and the corner house of Hýblova have their real fronts in map/fronts.json
      keep &&= !/^([wrx]\d|plain|Korado|Hyblova97|Sporitelna)/.test(key) && !/^(Statue_Railway|Plinth_plain)|_plain$/.test(name)
      // the church is seen from two places
      if (keep && /^(House|Roof|Onion)_/.test(name)) { const id = key.replace(/Roof$/, ''), whose = `${id}${id === 'Vila' ? zone : ''}`; if (!mine.has(whose) && taken.has(whose)) keep = false; else { taken.add(whose); mine.add(whose) } }
    }
    if (zone === 'namesti' && /^Column_marian$/.test(name)) keep = false
    if (keep) names.add(key.replace(/_?\d+$/, '')); else node.dispose()
  }
  if (!names.size) continue
  const [x, y] = at[zone].origin
  await doc.transform(dequantize())
  const { b, rings, tops, box } = roofs(doc, [x, y], drop), roof = b.p.length > 0
  if (roof) {
    for (let k = 0; k < b.uv.length; k += 2) { b.uv[k] = (b.uv[k] - box[0]) / (box[2] - box[0]); b.uv[k + 1] = (box[3] - b.uv[k + 1]) / (box[3] - box[1]) }
    await write(path.join(dir, `${zone}_roof.glb`), { roof: b }, [x, y]); fs.writeFileSync(path.join(dir, `${zone}_roof.webp`), await picture(box, rings, [], tops))
  }
  await doc.transform(flatten(), join({ keepNamed: false }), weld(), prune(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14 }))
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER })
  const file = path.join(dir, `${zone}.glb`); await io.write(file, doc); list.push({ zone, x, y, z: -drop, roof })
  console.log(zone, [x, y, -drop].join(' '), `${(fs.statSync(file).size / 1e6).toFixed(2)} MB`, [...names].join(' ').slice(0, 300))
}
fs.writeFileSync(path.join(OUT, 'places.json'), JSON.stringify(list))
