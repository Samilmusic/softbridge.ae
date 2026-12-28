// The very first moment: a tiny blurred copy of the opening pictures, small enough to sit in the style sheet.
// node scripts/simulator/first.cjs   (after stills.cjs)
const fs = require("fs"), path = require("path"), sharp = require("sharp"), root = path.join(__dirname, "../..");
const tiny = async (name, width, height) => `url("data:image/webp;base64,${(await sharp(path.join(root, `public/media/district/still-${name}.webp`)).resize(width, height, { fit: "fill" }).blur(0.6).webp({ quality: 60 }).toBuffer()).toString("base64")}")`;
(async () => {
  const wide = await tiny("open", 40, 25), tall = await tiny("open-tall", 20, 40);
  fs.writeFileSync(path.join(root, "src/components/simulator/first.css"), `/* Written by scripts/simulator/first.cjs. */
.sim-ground { background: ${wide} center / cover; }
@media (max-width: 1023px) and (orientation: portrait) { .sim-ground { background-image: ${tall}; } }
`);
})();
