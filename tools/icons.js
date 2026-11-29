// Draws the Home Screen and Dock icons: a plain blue square with "DSE" in white Oswald (no school crest in the public repo).
// Run: node tools/icons.js   (needs Playwright with Chromium). Writes icons/icon-192.png, icon-512.png, apple-touch-icon.png.
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..");
const css = fs.readFileSync(path.join(ROOT, "shared", "fonts.css"), "utf8");
(async () => {
  const b = await chromium.launch();
  for (const [name, size] of [["icon-512.png", 512], ["icon-192.png", 192], ["apple-touch-icon.png", 180]]) {
    const p = await b.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await p.setContent(`<style>${css} html,body{margin:0} div{width:${size}px;height:${size}px;background:#004898;color:#fff;display:flex;align-items:center;justify-content:center;font:400 ${Math.round(size * 0.34)}px Oswald;letter-spacing:.02em}</style><div>DSE</div>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(ROOT, "icons", name) });
    await p.close();
    console.log("icons/" + name);
  }
  await b.close();
})();
