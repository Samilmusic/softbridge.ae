// Draws the still of the glass Earth with the same shader the live one uses. See README.md.
// Usage: node still.mjs <url of still.html> <out.png> <width> <lon> <lat> [gulf,usa,uk]
import { createRequire } from "node:module"; import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright"), [url, out, w, lon, lat, lit = "1,0,0"] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage();
p.on("console", (m) => console.log(m.text())); await p.goto(url); await p.waitForFunction(() => document.title === "ready", null, { timeout: 20000 });
const png = await p.evaluate(([w, lon, lat, lit]) => window.still(w, lon, lat, lit), [+w, +lon, +lat, lit.split(",").map(Number)]);
fs.writeFileSync(out, Buffer.from(png.split(",")[1], "base64")); await b.close();
