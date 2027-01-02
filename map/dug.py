"""Where the earth lies lower than the laser of the survey saw it: dug away since, or the bed of the Třebovka, which the ground model fills.

The surface measured from the aerial pictures of 23 June 2024 (ČÚZK, CC BY 4.0) cannot lie below the ground. Where it does, by more than
90 cm over more than 150 m², it is the newer and the truer one, and map/ground.i16 takes its height. Beside rails the two differ by
mistake, under roofs the surface is no ground, and a hole deeper than 4.5 m is a fault of the pictures: those places stay as they were.
The ground is only ever lowered, always from the same two measurements, so the script may run again. It writes map/dug.json, the places
it mended, and lowers the foot of the houses which stand there.

    python map/dug.py          mends the ground (the rasters come from cache/map/, as for the other scripts); with "dry" it only tells
"""
import json, math, os, sys
import numpy as np
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../bake"))
from scipy import ndimage
from frame import TILE
from raster import HERE, SIDE, raster

STEP, LEAST, DEEP, EDGE, AREA, LOWEST = 1.0, 0.9, 4.5, 0.25, 150, 6
town, G = json.load(open(os.path.join(HERE, "town.json"))), json.load(open(os.path.join(HERE, "ground.json"))); SQUARES = {tuple(s) for s in json.load(open(os.path.join(HERE, "extent.json")))["squares"]}

def inside(r, x, y):
    odd = np.zeros(x.shape, bool)
    for a, b in zip(r, np.roll(r, -1, 0)):
        if a[1] != b[1]: odd ^= ((a[1] > y) != (b[1] > y)) & (x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0])
    return odd

TOPS = {}                                                       # how high the surface lies on the houses beside a mended place
def block(at, z):
    """one block of 1,024 m: mends the heights `z` of the ground in it, and says where"""
    top, land = raster("dmp", 0.5, "dmp05", at), raster("dmr5g", 1.0, "dmr5g", at); room = 40; x0, y0 = at[0] * SIDE - room, at[1] * SIDE - room; n = int((SIDE + 2 * room) / STEP)
    x, y = np.meshgrid(x0 + np.arange(n) * STEP, y0 + np.arange(n) * STEP); Z, L = top(x, y), land(x, y); d = Z - L; off = float(np.median(d[np.abs(d + 0.25) < 0.45]))
    # what stands or lies on the ground is no ground: cars and shrubs go, as the lower quarter of how the two differ around it
    e = ndimage.median_filter(ndimage.percentile_filter(d, 25, 5) - off, 5); plan, rail = np.zeros(x.shape, int), np.zeros(x.shape, bool)
    cut = lambda p, more: (slice(*(int(np.clip((v - y0) / STEP + k, 0, n)) for v, k in ((p[:, 1].min() - more, 0), (p[:, 1].max() + more, 2)))), slice(*(int(np.clip((v - x0) / STEP + k, 0, n)) for v, k in ((p[:, 0].min() - more, 0), (p[:, 0].max() + more, 2)))))
    for k, h in enumerate(town["houses"]):
        p = np.array(h["pts"], float); c = cut(p, 1)
        if h["tags"].get("building") != "roof" and x[c].size: plan[c][inside(p, x[c], y[c])] = k + 1
    for s in town["rails"]:
        p = np.array(s["pts"], float)
        for a, b in zip(p[:-1], p[1:]):
            c = cut(np.array([a, b]), 5)
            if x[c].size: v = b - a; t = np.clip(((x[c] - a[0]) * v[0] + (y[c] - a[1]) * v[1]) / max(v @ v, 1e-9), 0, 1); rail[c] |= np.hypot(x[c] - a[0] - t * v[0], y[c] - a[1] - t * v[1]) < 4
    town_ = np.array([[(i, j) in SQUARES for i in range(int(x0 // TILE), int((x0 + n) // TILE) + 1)] for j in range(int(y0 // TILE), int((y0 + n) // TILE) + 1)])[(y // TILE).astype(int) - int(y0 // TILE), (x // TILE).astype(int) - int(x0 // TILE)]
    free = (plan == 0) & ~rail & town_ & (e > -LOWEST); lab, m = ndimage.label(free & (e < -EDGE)); places, dug = [], np.zeros(x.shape, bool)
    for k, c in enumerate(ndimage.find_objects(lab), 1):
        q = lab[c] == k; core = q & (e[c] < -LEAST); a = core.sum() * STEP * STEP
        if a < AREA or -np.median(e[c][core]) > DEEP: continue
        # one piece of it has to be wide: a narrow strip along a wall is only the blur of the surface
        if ndimage.distance_transform_edt(core).max() * STEP < 2: continue
        cx, cy = float(x[c][core].mean()), float(y[c][core].mean()); dug[c] |= q
        if at == (int(cx // SIDE), int(cy // SIDE)): places.append({"at": [round(cx), round(cy)], "area": round(float(a)), "deep": round(float(-np.median(e[c][core])), 1), "most": round(float(-np.percentile(e[c][core], 2)), 1)})
    if not dug.any(): return places
    new = np.where(dug, np.minimum(L, L + e), L)
    # the plans of the houses beside it: under a house the ground is as low as in front of it, else a bank would lean on the wall
    far, (jj, ii) = ndimage.distance_transform_edt(~dug, return_indices=True); near = (plan > 0) & (far * STEP < 7); new = np.where(near, np.minimum(new, new[jj, ii]), new)
    for k in np.unique(plan[near]): m = plan == k; TOPS[town["houses"][k - 1]["id"]] = float(np.percentile(Z[m], 75)) - off   # the surface is blurred at the edges
    for j in range(math.ceil((y0 + room - G["y0"]) / G["step"]), math.ceil((y0 + room + SIDE - G["y0"]) / G["step"])):
        for i in range(math.ceil((x0 + room - G["x0"]) / G["step"]), math.ceil((x0 + room + SIDE - G["x0"]) / G["step"])):
            if not (0 <= i < G["nx"] and 0 <= j < G["ny"]): continue
            a, b = int(round((G["y0"] + j * G["step"] - y0) / STEP)), int(round((G["x0"] + i * G["step"] - x0) / STEP))
            if dug[a, b] or near[a, b]: z[j, i] = min(z[j, i], round(new[a, b] / G["unit"]))
    return places

def hollows(z):
    """under a stand the survey took its steps for ground (`hollow` in map/fronts.json): there the earth goes half a metre down"""
    n = 0
    for b in json.load(open(os.path.join(HERE, "fronts.json")))["blocks"]:
        a = np.array(b["from"], float); u = np.array(b["to"], float) - a; u /= np.hypot(*u); v = np.array([-u[1], u[0]])
        for u0, v0, u1, v1 in b.get("hollow", []):
            c = np.array([a + u * p + v * q for p, q in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]); i, j = (np.arange(math.ceil((c[:, k].min() - G[o]) / G["step"]), math.floor((c[:, k].max() - G[o]) / G["step"]) + 1) for k, o in ((0, "x0"), (1, "y0"))); i, j = np.meshgrid(i, j)
            x, y = (G["x0"] + i * G["step"]).astype(float), (G["y0"] + j * G["step"]).astype(float); m = inside(c, x, y); i, j, x, y = i[m], j[m], x[m], y[m]; at = (int(a[0] // SIDE), int(a[1] // SIDE))
            z[j, i] = np.minimum(z[j, i], np.round((raster("dmr5g", 1.0, "dmr5g", at)(x, y) - 0.5) / G["unit"])); n += len(i)
    return n

if __name__ == "__main__":
    f, t = os.path.join(HERE, "ground.i16"), os.path.join(HERE, "town.json"); z = np.fromfile(f, "<i2").reshape(G["ny"], G["nx"]); was = z.copy(); out = []
    for at in sorted({(i * TILE // SIDE, j * TILE // SIDE) for i, j in SQUARES}): out += block(at, z)
    out.sort(key=lambda p: -p["area"]); n = 0
    # the foot of the houses goes down with the ground; their roofs stay where they were measured
    for h in town["houses"]:
        p = np.array(h["pts"], float); q = np.concatenate([p, (p + np.roll(p, -1, 0)) / 2]); i, j = np.clip(np.round((q[:, 0] - G["x0"]) / G["step"]).astype(int), 0, G["nx"] - 1), np.clip(np.round((q[:, 1] - G["y0"]) / G["step"]).astype(int), 0, G["ny"] - 1)
        down = h["base"] - float(z[j, i].min()) * G["unit"]
        if (was[j, i] - z[j, i]).max() * G["unit"] < 0.3 or down < 0.1: continue
        n += 1; h["base"] = round(h["base"] - down, 2); print("  house", h["id"], "stands", round(down, 2), "m deeper, height", h["h"])
        if h["h"] is not None: h["h"], h["hm"] = round(h["h"] + down, 2), round((h["hm"] if h["hm"] is not None else h["h"]) + down, 2)
        # where the laser saw only the bank which was there before, the house is as high as the newer surface
        if h["h"] is not None and h["h"] < 1.5 and TOPS.get(h["id"], -99) - h["base"] > 1.5: h["h"] = h["hm"] = round(TOPS[h["id"]] - h["base"], 2); h["roof"] = None; print("    now", h["h"], "m high")
    print(len(out), "places,", sum(p["area"] for p in out), "m² of ground lowered,", int((was != z).sum()), "points,", n, "houses stand deeper"); [print("  ", p) for p in out]
    print(hollows(z), "points under stands")
    if "dry" not in sys.argv: z.tofile(f); json.dump(out, open(os.path.join(HERE, "dug.json"), "w"), indent=0); json.dump(town, open(t, "w"), ensure_ascii=False, separators=(",", ":"))
