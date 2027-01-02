# Česká Třebová in 3D

The real Česká Třebová, a railway town in the Czech Republic, in 3D: the whole town with Parník and Lhotka, about 7,450 houses, annexes, sheds and shelters, its streets, bridges, trees and hills, and a viewer in which you can fly over it and walk through it.

**Only what is real belongs here.** The houses stand on their real plans with the heights and roofs the survey measured, and the aerial photo of the town lies on the roofs and the ground. Where the data say nothing, the model shows something plain and says that it is a guess. Dungeons, made-up pubs and other things invented for a game do not belong here.

Two games take their town from here: Heroes of Třebová and World of Třebová.

*Česky: [níže na stránce](#česky).*

![The whole town from the south-west, with the station in front and Parník and Lhotka behind](previews/mesto.webp)

## What is inside

| Folder | Content |
|---|---|
| `web/` | The viewer of the whole town; the built town itself is in `web/public/town/` |
| `bake/` | The scripts which build the town for the viewer from `map/`, `assets/` and the aerial photo |
| `check/` | What must hold before anything is published |
| `assets/<zone>/<zone>.glb` | One part of the town with its best-known buildings modelled by hand |
| `assets/<zone>/world.json` | Its ground heights and obstacles as data |
| `assets/hrbitov.glb`, `assets/world.json` | The same for the old cemetery |
| `assets/worldmap.json` | Where each zone lies in the town |
| `map/` | The whole town as data: houses, streets, trees, terrain |
| `map/looks.json`, `map/lean.json` | The colours of roofs and walls, and how the aerial photo leans |
| `map/register.json`, `map/register.py` | From the building register: storeys, when a house was finished and what it is built of; the script also adds the houses, annexes, sheds and roofs on posts which OpenStreetMap does not have |
| `map/surface.json`, `map/crowns.json`, `map/surface.py` | The town on 23 June 2024, measured from aerial pictures: which houses no longer stand, which are newer, the roofs the laser could not see |
| `map/bridges.json`, `map/bridges.py` | The decks of 24 bridges: their edges, their height and where one can pass under them, measured in the same surface; the script also mends the ground under them in `map/ground.i16` |
| `map/dug.json`, `map/dug.py` | 36 places where the earth lay lower in June 2024 than in the older survey of the ground: a car park, yards, the bed of the Třebovka; the script lowers `map/ground.i16` there |
| `map/chimneys.json`, `map/chimneys.py` | Four tall chimneys: place, height, width and colour |
| `map/power.json`, `map/power.py` | The power lines: 224 poles, 74 pylons, the gantries of the substation, the wires between them, and three masts |
| `map/fronts.json`, `bake/fronts.mjs` | Buildings measured on free photographs: the houses around Staré náměstí and Hýblova, the station, the library, the stadiums, the cemetery gate and others, with their windows, arches, dormers, cornices and chimneys. Each block says whose photo it was and from which year; and the script which draws them |
| `map/extent.json`, `map/extent.py` | Which squares of 128 m make up the town, and the script which chose them |
| `map/fetch.py`, `map/tif.py`, `map/raster.py` | The script that made the data in `map/`, which only adds to them, and what the scripts need to read the rasters of ČÚZK |
| `previews/` | The pictures on this page |

### What is measured and what is a guess

The viewer has a button *Co je skutečné*, which tints every guess violet.

| | Measured | A guess |
|---|---|---|
| Houses | plan, height, the shape of 6,282 roofs | the roof shape of the other 1,179, shown as the simplest one; the height of 482 mostly small buildings which a tree or a neighbour covers, and of the 34 houses finished after the survey, which have a plain grey roof |
| Roofs and ground | the picture: aerial photo, 12.5 cm a pixel | the colour of the roof sides which lie in the morning shade on the photo: it comes from the sunny side of the same roof, or from what the shade takes from a roof in the middle |
| Walls | the colour of 332 houses, seen where the photo leans or on photographs | the colour of all the others: one and the same plaster |
| Windows | the number of floors, from the height | their place on the wall; the viewer can hide them |
| Arcades on Staré náměstí, houses 41, 44 and 45 | arches, pillars, windows, dormers and cornices, on photographs from 2013 and 2018 | the vaults, the wall at the back of the arcade where no photograph shows it, the sides to the yard. Chimneys stand within half a metre of their real place. Shop signs are missing |
| Roofs on posts | plan, height | where the posts stand |
| Bridges | the edges and the height of the deck, the picture on it | five small bridges which trees cover; how thick a deck is, its sides, the walls under its ends and the ground below it, which leads straight from one side to the other. Railings and pillars are missing |
| Chimneys | place, width, colour; the height of three, 58, 50 and 25 m | the height of the fourth, from how far it leans on the photo. Aerials and platforms are missing |
| Power lines | place, voltage and, where the map says it, the number of wires; the height of 37 pylons, the gantries and one mast, from the length of their shadow on the photo, of two masts from the map | the height of the other 37 pylons and of all poles; the shape of them all and how the wires hang. The lines end at the last pole in the town |
| Trees | place, height, width, colour | their kind and the shape of the crown |
| Well-known buildings | modelled by hand after photos, on their real plans | small details |

The aerial photo was taken on 23 June 2024, a summer morning, so the cars and the tent on the square are only pictures on the ground. A house finished later stands on its plan from the register. 139 buildings which are still on the map but no longer stood that day were left out.

### The places

These are the parts modelled by hand. The viewer takes from them only the buildings and monuments; the ground, streets, trees and ordinary houses in it are its own, measured ones. The pictures show the places in the viewer.

| Zone | What it shows | Preview |
|---|---|---|
| `namesti` | Staré náměstí, the old square with the town halls, St James's Church and the museum | [<img src="previews/namesti.webp" width="320" alt="namesti">](previews/namesti.webp) |
| `hrbitov` | The old cemetery with the rotunda of St Catherine | [<img src="previews/hrbitov.webp" width="320" alt="hrbitov">](previews/hrbitov.webp) |
| `hornimesto` | Horní město and Tyršovo náměstí with the grammar school | [<img src="previews/hornimesto.webp" width="320" alt="hornimesto">](previews/hornimesto.webp) |
| `moravska` | Moravská street, the old house with a wooden gallery in Kobylí důl and the small chapel | [<img src="previews/moravska.webp" width="320" alt="moravska">](previews/moravska.webp) |
| `nadrazi` | Náměstí Jana Pernera, by the station | [<img src="previews/nadrazi.webp" width="320" alt="nadrazi">](previews/nadrazi.webp) |
| `krucifix` | The stone crucifix of 1762 | [<img src="previews/krucifix.webp" width="320" alt="krucifix">](previews/krucifix.webp) |
| `vila` | Vyskočilova vila | [<img src="previews/vila.webp" width="320" alt="vila">](previews/vila.webp) |
| `javorka` | Javorka park with its water pavilions | [<img src="previews/javorka.webp" width="320" alt="javorka">](previews/javorka.webp) |
| `nahorach` | The pilgrimage chapel Na Horách and the stations of the cross | [<img src="previews/nahorach.webp" width="320" alt="nahorach">](previews/nahorach.webp) |
| `parnik` | Parník, the prayer house by the railway | [<img src="previews/parnik.webp" width="320" alt="parnik">](previews/parnik.webp) |
| `prazskeho` | Pražského street | [<img src="previews/prazskeho.webp" width="320" alt="prazskeho">](previews/prazskeho.webp) |
| `rodinnydum` | A family house in Parník, measured on photos from the street; its back only from above | [<img src="previews/rodinnydum.webp" width="320" alt="rodinnydum">](previews/rodinnydum.webp) |
| `nasplave` | Na Splavě | [<img src="previews/nasplave.webp" width="320" alt="nasplave">](previews/nasplave.webp) |

Up to version 0.2 the models also had street lamps where a lamp would be likely, and Nové náměstí after a study of its rebuilding. Neither stands there, so both are gone. The list `lamps` in `world.json` is empty until somebody maps the real ones.

The prayer house in `parnik` was modelled after the architect's visualisations before it was finished. It has been in use since January 2026 and its outside agrees with the photos published at [kostelnatrati.cz](https://kostelnatrati.cz).

There are no interiors yet. They will come once they can be made from photos of the real rooms. Do you have some of your own and want to share them? Open an issue.

The models are simplified. Do not use them for surveying, building or navigation.

The new footbridge over the station, built in 2026, is missing: the survey and the photo are older, and we do not know how high and wide it is. Of other bridges only those which rise at least 1.1 m over what is under them are here.

The villages Kozlov, Skuhrov and Svinná, which belong to the town but lie apart from it, are not here yet; you see them only on the photo of the country around.

## What was left out

Two statues, Sbratření and Sen, are missing because they are still under copyright; only a plain base stands in their place. Details of private homes and the names of small firms that carry a person's name were left out too. One family house, `rodinnydum`, is modelled after photos taken from the street, without its number plate and other details.

The Blender files and the scripts that build the models are not in this repository, except `bake/rodinnydum.mjs`.

## Units and axes

- Everything is in metres.
- GLB files: y up, x east, z south.
- `world.json` and `map/`: x east, y north, z up.
- The common origin is the centre of Staré náměstí, 49.901705 N, 16.447964 E. Height zero is the ground there.
- Each zone has its own origin. Its place in the town is `zones.<zone>.origin` in `assets/worldmap.json`.
- `map/ground.i16`: heights in centimetres, 16-bit integers, row by row from the south-west. `map/ground.json` gives the size and the step.

## Running the viewer

The built town is in `web/public/town/`, so Node 22 or newer is enough:

```sh
npm install
npm run dev
```

To build the town again after a change of the data you need also Python 3.11 or newer:

```sh
python3 -m venv .venv && .venv/bin/pip install -r bake/requirements.txt
npm run today     # what stands today: storeys, dates and missing houses from the register, heights, roofs and bridges from the surface of 2024
npm run photo     # downloads the aerial photo (about 90 pictures) and measures colours and chimneys in it
npm run land      # the ground without the houses, the country around, trees
npm run bake      # houses and the buildings modelled by hand
npm run check     # must pass before anything is published
```

Every change of `main` goes to the web by itself (`.github/workflows/web.yml`).

`map/lean.json` belongs to one set of aerial photos. When ČÚZK publishes a new one, `npm run photo` measures it again; look at the result before you commit it.

## Using the data in another project

Take a tagged version, so that a later change here does not move your town. Paths, origins, the names of nodes and the ids of houses (`w…` and `r…` are OpenStreetMap ways and relations, `b…` buildings of the register, `z…` buildings of ZABAGED and `z…_1` the part of one which stands on no other plan) stay the same within a version 0.x; a change of them is written in the message of the tag.

## Opening the models

Most GLB files use meshopt compression and WebP textures. three.js and Babylon.js read them once you turn on the meshopt decoder. For tools that cannot, make a plain copy:

```sh
npx @gltf-transform/cli copy assets/namesti/namesti.glb plain.glb
npx @gltf-transform/cli dequantize plain.glb plain.glb
npx @gltf-transform/cli png plain.glb plain.glb --formats "*"
```

`map/fetch.py` adds to `map/` what the squares in `map/extent.json` do not have yet; what is there stays as it is, ids included. In new squares it takes a name from OpenStreetMap only where it is the name of a public place.

## Licence

| What | Licence |
|---|---|
| Models in `assets/` and pictures in `previews/` | [CC BY 4.0](LICENSE), © Tomáš Kalina |
| Data: `map/town.json`, `map/trees.json`, `map/bridges.json`, `assets/world.json`, `assets/<zone>/world.json`, `assets/worldmap.json` | [ODbL 1.0](LICENSE-DATA) |
| The built town in `web/public/town/` | its data in `.json` files [ODbL 1.0](LICENSE-DATA), its models and pictures [CC BY 4.0](LICENSE) |
| `map/fronts.json` | [CC BY 4.0](LICENSE) |
| `map/ground.i16`, `map/ground.json`, `map/looks.json`, `map/lean.json`, `map/register.json`, `map/surface.json`, `map/crowns.json`, `map/dug.json`, `map/chimneys.json` | [CC BY 4.0](LICENSE), from ČÚZK data |
| Scripts: `map/*.py`, `bake/`, `web/`, `check/` | [MIT](LICENSE-CODE) |

If you use the models, please credit them like this:

> Česká Třebová in 3D by Tomáš Kalina, CC BY 4.0. Map data © OpenStreetMap contributors (ODbL). Terrain: ČÚZK (CC BY 4.0).

If you change the map data and share the result, share it under the ODbL too.

## Attribution

- **Map data:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License. Houses, streets, places, footprints and power lines come from there.
- **Terrain and building heights:** [ČÚZK](https://www.cuzk.gov.cz/), data downloaded in 2026, digital models DMR 5G, DMP 1G and DMP OK, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: cut out, resampled, smoothed and moved to a local frame.
- **Buildings missing in OpenStreetMap, storeys and dates:** the register RÚIAN and the map ZABAGED, [ČÚZK](https://www.cuzk.gov.cz/), 2027, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: moved to a local frame, joined with the houses of OpenStreetMap.
- **Aerial photo** in the viewer and in `previews/`: Ortofoto ČR, © [ČÚZK](https://www.cuzk.gov.cz/), 2027, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: turned to the local frame, cut into squares, houses and bridges painted out of the ground, laid on the roofs, the morning shade taken off them, colours balanced.
- **Textures:** [Poly Haven](https://polyhaven.com/), CC0. Two were recoloured.
- **References:** photos on [Wikimedia Commons](https://commons.wikimedia.org/), the [Heritage Catalogue of the National Heritage Institute](https://pamatkovykatalog.cz/), and the architects' photos of the town museum (KIP). The arcades of Staré náměstí were measured on photos by ŠJů (25 May 2013) and Palickap (27 May 2018). None of the photos is included here.

The names of firms and places in the map data come from OpenStreetMap. This project is not connected with them.

## Mistakes

Does a house look wrong? Open an issue with its address and, if you can, your own photo. Wrong map data is best fixed in [OpenStreetMap](https://www.openstreetmap.org/), where everyone gains from it.

## Česky

Skutečná Česká Třebová ve 3D: celé město i s Parníkem a Lhotkou, asi 7 450 domů, přístaveb, kůlen a přístřešků, ulice, mosty, stromy i kopce okolo a prohlížeč, ve kterém se dá nad městem létat a chodit po něm.

**Patří sem jen to, co je skutečné.** Domy stojí na svých půdorysech, výšky a střechy změřil laser a letecké snímky a na střechách i na zemi leží letecká fotka města z 23. června 2024. Kde data chybí, je vidět jen prostý náznak a tlačítko „Co je skutečné“ ho obarví fialově. Podzemí, vymyšlené hospody a další věci vymyšlené pro hru tu nejsou.

Město si odtud berou dvě hry, Heroes of Třebová a World of Třebová.

- **Co s nimi můžete dělat:** používat je, upravovat a šířit, i ve škole nebo v komerčním projektu. Stačí uvést autora a zdroje dat podle části [Licence](#licence). Upravená mapová data šiřte dál pod stejnou licencí ODbL.
- **Co zmizelo:** do verze 0.2 měly modely i lampy postavené odhadem a Nové náměstí podle studie přestavby. Nic z toho v Třebové nestojí, a tak to tu už není.
- **Co tu chybí:** nová lávka nad nádražím z roku 2026, protože její výšku a šířku neznáme, sochy Sbratření a Sen, protože je ještě chrání autorské právo, a podrobnosti soukromých domů. Chybí také interiéry. Přibudou, až je půjde udělat podle fotek skutečných místností.
- **Co je odhad:** barva stěn u většiny domů, místo oken na stěně, boky a opěry mostů a druh stromů. Podrobně to říká tabulka [What is measured and what is a guess](#what-is-measured-and-what-is-a-guess).
- **Podloubí na Starém náměstí:** domy 41, 44 a 45 mají oblouky, okna i vikýře změřené podle fotek z let 2013 a 2018 a dá se jimi projít. Klenby a strany do dvora jsou odhad.
- **Když něco nesedí:** založte issue s adresou domu a nejlépe s vlastní fotkou.
