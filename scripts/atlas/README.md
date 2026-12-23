# Atlas map data

Scripts that produced `src/assets/atlas/*` and `public/data/atlas/*`. Run from the repository root with working folders `ovt/` and `dem/` (not committed).

1. Save the S3 listings of the Overture release (`theme=buildings/type=building`, `theme=transportation/type=segment`, `theme=base/type=land|water`) as `ovt/list.xml`, `ovt/list_seg.xml`, `ovt/list_land.xml`, `ovt/list_water.xml`.
2. `get_elevation.py`, `scan.py`, `fetch_buildings.py`, `fetch_roads.py`, `fetch_base.py land`, `fetch_base.py water`
3. `bake_relief.py`, `pack_buildings_roads.py`, `coast_2d.py`

Sources: Overture Maps release 2026-12-16.0 (OpenStreetMap contributors, ODbL), Mapzen/AWS Terrain Tiles, Natural Earth.
