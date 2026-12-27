// Photographs the evening Business Atlas for the first paint of the homepage: public/media/atlas-evening*.webp.
// Run against a local server after changing the evening light or the homepage framing:
//   node scripts/atlas/evening_stills.cjs http://127.0.0.1:5173 /tmp/stills    (then convert the PNGs to WebP)
// The page clock is stopped, so the picture is exactly the first frame of the opening camera move, without glass.
const { chromium } = require("playwright");
(async () => {
  const [, , url, out] = process.argv;
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  await Promise.all([["atlas-evening", 1680, 1050, 1.5], ["atlas-evening-tall", 390, 932, 2]].map(async ([name, width, height, deviceScaleFactor]) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
    await page.addInitScript(() => { performance.now = () => 1000; });
    await page.goto(url, { waitUntil: "load" });
    await page.addStyleTag({ content: ".hm-stage, .sb-markers, header { visibility: hidden !important } .hm-map::after { content: none !important } .hm-live { transition: none !important }" });
    await page.waitForSelector(".hm-map[data-live]", { timeout: 45000 });
    await page.waitForTimeout(9000);
    await page.screenshot({ path: `${out}/${name}.png`, clip: { x: 0, y: 0, width, height } });
  }));
  await browser.close();
})();
