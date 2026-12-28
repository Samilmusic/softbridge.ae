# The crystal Earth of the homepage

The design was approved in Figma ("Soft Bridge homepage hero"). The pictures are renders, not photographs or generated images.

1. Map: `npm pack world-atlas@2`, unpack it, then `python3 bake_land.py <package folder> earth.webp` (numpy, scipy, Pillow).
2. Globe: in an environment with `bpy` (Blender 5.3), run `globe.py` with `px=1000 spp=72 n=2000` three times: `ior=1.448 out=FR.png`, `ior=1.47 out=FG.png`, `ior=1.498 out=FB.png`. One colour channel is taken from each, which gives the light dispersion. Then `globe=0 out=F0.png`. About four minutes each on four cores.
3. Countries: `country.py uae 320 64 1 I_uae.png <countries-50m.json>`, the same for `usa` and `uk`, then once with `0` and `I_0.png`.
4. `finish.py` writes the WebP files for `public/media/desk/`.

`project.py` prints where the markers and routes fall. Its angle must match `lon` and `lat` in `globe.py`; the numbers in `src/components/desk/Globe.tsx` come from it.
