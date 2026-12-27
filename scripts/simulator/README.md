# Business Simulator, asset scripts

The homepage opening lives in `src/components/simulator` (view) and `src/lib/simulator.ts` (questions and facts, all read from the existing licensing data and price list). These scripts make its assets. They are not part of the website build.

| Script | Makes |
| --- | --- |
| `npm ci && node build.mjs [room]` | `public/media/simulator/<room>.glb` and `-floor.webp`: the interiors from `scenes.mjs` and `kit.mjs`, with light baked in |
| `python3 textures.py` | `tex-*.webp`, the material pictures |
| `python3 city.py` | `public/data/simulator/city-*.bin`, the skyline of each emirate, cut from the Business Atlas data |
| `node stills.cjs <address>` | `still-*.webp`, pictures of the live studio for the first moments and for browsers without WebGL. Needs the preview below, served, and Playwright |

`npx vite build -c scripts/simulator/preview/vite.config.ts` (from the repository root) writes the opening on its own to `dist-preview/`. Serve it together with `public/`.
