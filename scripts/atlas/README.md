# Atlas map data

Scripts that produced `src/assets/atlas/*` and `public/data/atlas/*`. Run from the repository root with working folders `ovt/` and `dem/` (not committed).

1. Save the S3 listings of the Overture release (`theme=buildings/type=building`, `theme=transportation/type=segment`, `theme=base/type=land|water`) as `ovt/list.xml`, `ovt/list_seg.xml`, `ovt/list_land.xml`, `ovt/list_water.xml`.
2. `get_elevation.py`, `scan.py`, `fetch_buildings.py`, `fetch_roads.py`, `fetch_base.py land`, `fetch_base.py water`
3. `bake_relief.py`, `pack_buildings_roads.py`, `coast_2d.py`

4. Natural-colour textures (these replace the ones `bake_relief.py` draws): `satellite_list.py` finds clear Sentinel-2 scenes, `satellite_composite.py full|dubai|abudhabi` takes the median of several dates, `satellite_textures.py` writes `src/assets/atlas/relief-*.webp` and `inset-*.webp`. The list also needs the 39Q/39R "Z" column.

5. `bake_dusk_2d.py` writes the evening pictures for the flat homepage map (`dusk-*.webp`), and `evening_stills.cjs` the homepage stills. Run both after changing the evening light in `src/components/atlas/dusk.ts`.

Sources: modified Copernicus Sentinel data 2026, Overture Maps release 2026-12-16.0 (OpenStreetMap contributors, ODbL), Mapzen/AWS Terrain Tiles, Natural Earth.
