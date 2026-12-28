# The Earth of the homepage

The picture starts as a render of satellite imagery, so the geography is real, and an image model gives it the look of a photograph.

1. `npm pack three-globe`, unpack it, then `python earth.py package base.png` (numpy, scipy, Pillow). The package carries NASA's Blue Marble, a relief map and a cloud map.
2. Give `base.png` to an image editing model (Higgsfield, Seedream 5.5, 4K, 16:9; 2.5 credits) and ask for a real photograph from orbit that keeps the globe's size and position and every coastline. Lay the result over `base.png` to check that nothing moved.
3. `python finish.py earth-4k.png <repository>` cuts out the Earth and writes `src/assets/desk/`, with the three city crops. They are imported by the components, so the build puts a content hash in each address: files in `public/media/` are cached for a week and a changed picture under an old name would not reach returning visitors.

`python earth.py` without arguments prints the markers and routes of `src/components/desk/Globe.tsx`. If the angle changes, run every step again.

## The live 3D Earth

`src/components/desk/live.ts` draws the same Earth in 3D over the still picture, with the camera, light and air of `earth.py`, and turns it when dragged. The still picture stays on devices without WebGL2 or a graphics chip, with data saving on, with little memory, or that can't draw it smoothly. A changed angle in `earth.py` must be changed in `live.ts` too.

`python textures.py package <repository>` writes its pictures: `map.webp` (large screens), `map-m.webp`, `clouds.webp` and `water.webp`, from the `three-globe` package above. The function `photo` in the shader carries the tones of the finished photograph over to the whole Earth: a least squares fit, in second order, from `base.png` to `earth-4k.png`.
