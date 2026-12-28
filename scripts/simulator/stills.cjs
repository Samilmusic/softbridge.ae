// node stills.cjs <address of the preview build>  →  public/media/district/still-*.webp
// Pictures of the live district at twice the resolution, for the first moments and for browsers without WebGL.
// They come from the same scene and light, so the change to the live district is not noticed. Needs Playwright and sharp.
const path = require("node:path"), sharp = require("sharp"), { chromium } = require("playwright");
const OUT = path.join(__dirname, "../../public/media/district"), url = process.argv[2] ?? "http://localhost:5191/", only = process.argv[3];
const HIDE = ".sim-ui, .sim-ui *, .sim-labels, header, header * { visibility: hidden !important } .sim-ground::after { display: none !important }";
/** Where the subject stands in the picture, as shares: left, top, width, height. */
const WIDE = [0.05, 0.2, 0.62, 0.6], TALL = [0.03, 0.13, 0.94, 0.36], FAMILIES = ["restaurant", "shop", "salon", "office", "logistics"];
async function shoot(w, h, tag, frame, list) {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await p.goto(url); await p.waitForFunction(() => window.__stage, null, { timeout: 30000 }); await p.evaluate(() => window.__stage.step(0.05, false)); await p.waitForSelector("[data-live]", { timeout: 60000 }); await p.addStyleTag({ content: HIDE });
  await p.evaluate(() => { document.querySelectorAll("[data-glass]").forEach((e) => e.removeAttribute("data-glass")); document.querySelector(".sim").append(document.createElement("i")); }); await p.waitForLoadState("networkidle"); await p.waitForTimeout(900);
  for (const [name, business, at] of list) {
    await p.evaluate(([business, at, f]) => { const s = window.__stage; s.set({ business, at, map: false, arrival: false, where: "dubai", emirate: null, pins: [], team: 0, brand: null, plan: at === "launch" }); const r = document.querySelector(".sim-room").getBoundingClientRect(); s.safe(at ? { x: innerWidth * f[0], y: innerHeight * f[1], w: innerWidth * f[2], h: innerHeight * f[3] } : { x: r.x, y: r.y, w: r.width, h: r.height }); for (let i = 0; i < 40; i++) s.step(0.2, false); s.step(0.05, true); s.step(0.05, true); }, [business, at, frame]);
    await p.waitForTimeout(200); await sharp(await p.screenshot({ timeout: 60000 })).webp({ quality: 74 }).toFile(path.join(OUT, `still-${name}${tag}.webp`));
  }
  await b.close();
}
const all = (tag) => FAMILIES.flatMap((f) => [[f, f, "activity"], [`${f}-evening`, f, "launch"]]);
const jobs = { wide: () => shoot(1200, 750, "", WIDE, all()), tall: () => shoot(450, 900, "-tall", TALL, all()), open: () => shoot(1280, 720, "", WIDE, [["open", null, null]]).then(() => shoot(450, 900, "-tall", TALL, [["open", null, null]])) };
(only ? jobs[only]() : Promise.all(Object.values(jobs).map((j) => j()))).catch((e) => { console.error(e); process.exit(1); });
