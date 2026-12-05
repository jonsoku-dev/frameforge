# map blocks {#지도-블록}

Block reference of `src/blocks/maps.tsx`. It is a pure frame function component imported by `import {MapOutline, RouteMap, Markers} from '@/blocks'`, and the map data is Natural Earth GeoJSON received by `npm run geo`. No background map images (tiles, satellite photos) are used, only lines and planes of palette colors are drawn. A writing example is `examples/samples/map-story/Spot.tsx` (composition `MapStory`).

## Get map data {#지도-데이터-받기}

Place `geo.json` in the works folder.

```json
{
  "slug": "map-story",
  "items": [
    {"name": "world", "source": "natural-earth", "layer": "countries", "scale": "50m", "simplify": 0.03},
    {"name": "korea", "source": "natural-earth", "layer": "countries", "scale": "50m", "filter": {"iso_a3": ["KOR"]}, "simplify": 0.01}
  ]
}
```

| field | meaning |
| --- | --- |
| `name` | Output file name. Lowercase letters, numbers, `-` |
| `source` | `natural-earth` only |
| `layer` | `countries`, `land`, `coastline`, `lakes` |
| `scale` | `110m` (light, for the entire world) or `50m` (when one country fills the screen) |
| `filter` | Select. `{"<속성>": [값...]}`. Property names are case insensitive. In some countries, such as France and Norway, `iso_a3` is `-99`, so it is filtered to `adm0_a3` |
| `simplify` | Select. Douglas–Peucker tolerance (degrees). In the 50m world, 0.03 is around 1 MB. |

```sh
npm run geo -- examples/samples/<slug>/geo.json          # 받기. 잠금이 맞고 파일이 있으면 건너뜀
npm run geo -- examples/samples/<slug>/geo.json --force  # 다시 받기
python3 scripts/assets/geo.py --self-check               # 로컬 HTTP 서버로 자체 검사
```

The result is written to `public/assets/generated/<slug>/geo/<name>.geojson` (gitignore target), and the URL, sha256 of the received file, license (public domain, Natural Earth), and terrain number are fixed to `geo.lock.json` in the same folder. Attributes `name`, `name_long`, `name_ko`, `iso_a3`, `adm0_a3`, `iso_a2`, `continent`, `subregion`, `featurecla`, `scalerank` and `filter` are left in lower case. If there is no network, it will be `cannot reach ...`, and missing layers or scales will result in a validation error and an exit code of 1. The original is `geojson/ne_<scale>_<layer>.geojson` of <https://github.com/nvkelso/natural-earth-vector> (can be replaced with `NATURAL_EARTH_BASE`).

## common contract {#공통-계약}

Block common contracts (`frame`, `at`, `out`, `duration`, `fps`, `palette`, `fonts`, `size`, `stroke`, `radius`, `x`, `y`, Map props are added to `width`, `height`, `id`).

| prop | meaning |
| --- | --- |
| `src` | GeoJSON path (`/assets/generated/<slug>/geo/<name>.geojson`). Receive it once for the first time and hold the render in the meantime (`delayRender`). If the file does not exist, an error is generated telling you to do `npm run geo` |
| `data` | Select. Provide a FeatureCollection directly. If you give, you will not receive `src`. If you give it an empty collection, it will draw only a route or pin without a base map. |
| `projection` | `equirectangular` (default) or `mercator` (truncated at ±85° latitude) |
| `fit` | `'bounds'` (default, fits entire data into box) or `{center: [경도, 위도], zoom}` (zoom 1 means 360° longitude is box width). Since it can be changed every frame, camera movement moves this value. |
| `highlight` | Select. List of attribute values for terrain to highlight |
| `highlightKey` | Default `iso_a3` |
| `size` | Label plate font size. Default 38 (short side 3.5% lower limit) |
| `stroke` | Border line thickness. Default `size × 0.12` |
| `width`, `height` | Map box. Default `size × 40`, `size × 22` |

Color comes only from the palette. The land is `soft` 30%, the border is `soft`, the highlight, path and pin are `accent`, and the label plate is `paper` on a `ink` background. When placing it on a dark sea, exceed `{...palette, ink: palette.paper, paper: palette.ink}`. The map line is cut by `<svg>`, and the label is HTML next to it, so it is not checked for truncation. Before `at`, after `out` it is `null`, and before `out` it becomes transparent for the previous 8 frames.

Pure functions are also exported. `project([lon, lat], projection)`, `bounds(data)`, `fitBounds(box, W, H, projection, pad)`, `fitCenter(center, zoom, W, H, projection)`, `toPixel(p, view)`, `geoPath(geometry, view)`, `greatCircle(route)`. Rings that bounce beyond 180° in longitude (Fiji at 110 m) start as new subpaths and block lines across the screen.

## MapOutline {#mapoutline}

A border line is drawn along its length (`duration × 0.7`) and the land is filled together, and the `highlight` terrain is filled with `accent` after the line settles (starting with `at + duration × 0.6`). `MotionProbe` family `shape`, axis `progress`.

| prop | meaning |
| --- | --- |
| `duration` | default 60 |
| `draw` | Select. 0..1. If given, the drawing and filling will be fixed to this value. |

```tsx
<MapOutline frame={frame} at={0} duration={80} palette={night} fonts={fonts} src="/assets/generated/map-story/geo/world.geojson"
  projection="mercator" fit={{center: [12, 14], zoom: 1}} width={1920} height={1080} x={0} y={0} stroke={2.5} />
```

If you want to give emphasis after zooming, overlap the second item (same scale and simplification), excluding only the country to be emphasized, later with the same `fit`. The geometry is the same so the line is redrawn as is.

## RouteMap {#routemap}

The basemap is drawn for `lead` (base 20) frames, then the point moves along the great circle path for `duration` (base 90) and the line is drawn after it. When a point passes through a waypoint, a circle and a label pop out. `MotionProbe` family `shape`, axis `x`.

| prop | meaning |
| --- | --- |
| `route` | `[경도, 위도][]`. Each section is divided into points on the great circle by approximately 2°. |
| `stops` | Select. `{at: [경도, 위도], label}[]` |
| `lead` | default 20 |
| `duration` | default 90 |

```tsx
<RouteMap frame={frame} at={240} out={364} lead={10} duration={95} palette={night} fonts={fonts} size={48} data={{type: 'FeatureCollection', features: []}}
  projection="mercator" fit={fit} width={1920} height={1080} x={0} y={0}
  route={[[126.98, 37.57], [129.08, 35.18], [126.53, 33.5]]} stops={[{at: [126.98, 37.57], label: '서울 · 09:00'}, {at: [129.08, 35.18], label: '부산 · 13:00'}]} />
```

## Markers {#markers}

After the background is drawn, the pin pops out at an 8-frame disparity, and at the point with `value`, a `accent` bubble grows in proportion to the area of the value, and the value increases on the label plate. `MotionProbe` family `card`, axis `scale`.

| prop | meaning |
| --- | --- |
| `points` | `{at: [경도, 위도], label, value?}[]` |
| `unit` | Select. Unit behind the value (`건`) |
| `lead` | default 20 |

```tsx
<Markers frame={frame} at={360} lead={6} palette={night} fonts={fonts} size={48} unit="건" data={{type: 'FeatureCollection', features: []}}
  projection="mercator" fit={fit} width={1920} height={1080} x={0} y={0}
  points={[{at: [126.98, 37.57], label: '서울', value: 1240}, {at: [129.08, 35.18], label: '부산', value: 860}]} />
```

The label plate is placed to the right of the dot. Two points close to the same latitude have overlapping plates, so space the points at least the plate width or subtract one.

## overwrite {#겹쳐-쓰기}

`examples/samples/map-story` passes `fit` returned by one camera function to all map blocks. One world layer remains from beginning to end, and on top of it, the highlight layer, path, and pins are always interlocked by overlapping the same `fit` and empty `data`. Zoom interpolates on a logarithmic scale and shifts the center first to keep the target from bouncing off the screen. Only one projection method is used in one work.

## inspection {#검사}

Block unit tests are `npx tsx --test tests/blocks-maps.test.tsx`(projection, alignment, path string, great circle, appearance/settlement/determinism of block, catalog, `geo.py --self-check`). Artwork inspection is the same as for other blocks (Contact Sheet, `npx tsc --noEmit`, `npm run lint:video`, Full Render, `node bin/frameforge.mjs check`).
