// Photographs the evening Business Atlas for the first paint of the homepage: public/media/atlas-evening*.webp.
// Run against a local server after changing the evening light or the country framing in src/components/atlas/fit.ts:
//   node scripts/atlas/evening_stills.cjs http://127.0.0.1:5173 /tmp/stills    (then convert the PNGs to WebP)
// The country is photographed at a known size, 1400 px wide in a 2000 x 1400 picture, and .hm-still in styles.css scales it to
// the same rectangle the live map uses. The script prints the two numbers that rule needs.
const { chromium } = require("playwright");
(async () => {
  const [, , url, out] = process.argv, W = 2000, H = 1400, C = 1400;
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.goto(url, { waitUntil: "load" });
  await page.addStyleTag({ content: `.hm-words, .hm-tray-slot, .hm-emirates, .hm-side, .sb-markers, header, .hm-still { display: none !important } .hm-live { transition: none !important }
    .hm-ground { display: block !important; position: absolute !important; inset: 0 auto auto 0; width: ${W}px; height: ${H}px; margin: 0 !important } .hm-safe { position: absolute !important; margin: 0 !important; inset: 20px ${(W - C) / 2}px !important }` });
  await page.waitForSelector(".hm-map[data-live]", { timeout: 45000 });
  await page.waitForTimeout(6000);
  const clip = { x: 0, y: 0, width: W, height: H };
  await page.screenshot({ path: `${out}/atlas-evening.png`, clip });
  const { height } = await page.evaluate(async () => {
    const { fitCam } = await import("/src/components/atlas/fit.ts");
    const k = fitCam("UAE", { x: 0, y: 0, w: 1400, h: 1e6 }, 1).k, k2 = fitCam("UAE", { x: 0, y: 0, w: 1e6, h: 1000 }, 1).k;
    return { height: (1000 * k) / k2 };
  });
  console.log(`.hm-still width: min(${((W / C) * 100).toFixed(1)}cqw, ${((W / height) * 100).toFixed(1)}cqh)`);
  await browser.close();
})();
