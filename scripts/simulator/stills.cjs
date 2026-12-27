// node stills.cjs <address of the preview build>  →  public/media/simulator/still-*.webp
// Pictures of the live studio, used for the first moments and where WebGL is missing.
const path = require("node:path"), sharp = require("sharp"), { chromium } = require("playwright");
const OUT = path.join(__dirname, "../../public/media/simulator"), url = process.argv[2] ?? "http://localhost:5188/";
const HIDE = ".sim-ui > *, .sim-labels, header { visibility: hidden !important } .sim-ground::after { display: none !important }";
const TAGS = { logistics: ["v2", "uae"], restaurant: ["v2"], salon: ["v2", "v3"], office: ["v2", "v3"], shop: ["v2"] };
async function open(w, h, dpr) {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  await p.goto(url); await p.waitForFunction(() => window.__stage, null, { timeout: 30000 }); await p.addStyleTag({ content: HIDE });
  await p.evaluate(() => { document.querySelectorAll("[data-glass]").forEach((e) => e.removeAttribute("data-glass")); document.querySelector(".sim").append(document.createElement("i")); window.__stage.step(0.05, false); }); await p.waitForSelector("[data-live]", { timeout: 30000 }); await p.waitForLoadState("networkidle");
  const save = async (name, width, quality) => { await p.evaluate(() => { window.__stage.step(9, false); window.__stage.step(0.05, true); }); await p.waitForTimeout(1200); await p.evaluate(() => window.__stage.step(0.05, true)); await sharp(await p.screenshot({ timeout: 60000 })).resize(width).webp({ quality }).toFile(path.join(OUT, `still-${name}.webp`)); };
  return { b, p, save };
}
(async () => {
  const jobs = [
    async () => { const s = await open(1600, 1000, 1); await s.save("empty", 1600, 62); await s.b.close(); },
    async () => { const s = await open(390, 844, 2); await s.save("empty-tall", 780, 62); await s.b.close(); },
    async () => { const s = await open(1200, 900, 1); for (const [room, tags] of Object.entries(TAGS)) for (const layer of [1, 3]) { await s.p.evaluate(([room, tags, layer]) => { window.__stage.set({ room, layer, tags, map: false, emirate: null, pins: [], view: layer === 3 ? "plan" : "build" }); window.__stage.safe({ x: 90, y: 100, w: 1020, h: 720 }); window.__stage.step(2, false); }, [room, tags, layer]); await s.p.waitForLoadState("networkidle"); await s.p.waitForTimeout(900); await s.save(room + (layer === 3 ? "" : "-build"), 1200, 66); } await s.b.close(); },
  ];
  await Promise.all(jobs.map((j) => j()));
})();
