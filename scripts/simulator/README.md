# Business Simulator, asset scripts

The homepage opening lives in `src/components/simulator` (view) and `src/lib/simulator.ts` (questions, stages and facts, all read from the existing licensing data and price list). These scripts make the district it plays in. They are not part of the website build.

The district is modelled in code (`district/scene.py`, `props.py`, materials in `kit.py`) and lit once by Blender's path tracer. The light is stored in pictures and corner colours, so a phone only has to show it.

| Script in `district/` | Makes |
| --- | --- |
| `PY=<python> ./all.sh` | All light for day and evening in `$OUT` (default `/tmp/bl/out`), about 45 minutes on four cores. `PY` is a Python 3.13 with `pip install bpy==5.3.1 numpy pillow pyoidn` |
| `<python> export.py` | Geometry, pictures and object positions in `$OUT/web` |
| `npm ci` here, then `node district/pack.mjs $OUT/web` | `public/media/district/district.glb`, `props.glb` (quantised, meshopt) and the pictures |
| `<python> stills.py <folder> <samples> day` and `night` | `still-*.webp`, path-traced pictures for the first moments and for browsers without WebGL, from the camera positions in `stage.ts` |
| `<python> look.py` | One picture from any position, for checking a model |

`npx vite build -c scripts/simulator/preview/vite.config.ts` (from the repository root) writes the opening on its own to `dist-preview/`. Serve it together with `public/`.
