# The glass Earth of the homepage

1. `npm pack world-atlas@2`, unpack it, then `python3 bake_land.py <package folder> ../../public/media/desk/earth.webp` (needs numpy, scipy and Pillow).
2. The stills for devices without fast WebGL are drawn by the same shader: serve the repository with Vite, then `node still.mjs <address of still.html> globe.png 1500 -12 24` and once more at 760 for `globe-s`. Save both as WebP in `public/media/desk/`. Redraw them after every change to `src/components/desk/glass.ts` or to `REST` in `Globe.tsx`.
