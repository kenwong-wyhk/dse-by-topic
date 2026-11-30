// Puts the site together: the hub plus every live trainer in hub/topics.js.
// The trainers are built and fine-tuned in their own folders next to this one (../percentages, ../factorisation, ...);
// this script copies them in, so their own folders never change.
//
//   node tools/assemble.js <folder|.>         the GitHub Pages site (in-place or copy; .git is kept)
//   node tools/assemble.js <folder> --artifact  the private claude.ai artifact: page.html + the files it needs
//
// What it adds to each trainer page on the way (not in the trainer's own folder):
//   - an "All topics" link at the top of the blue band (a Home Screen app has no Back button);
//   - Pages only: the app file, icons and offline copy (manifest.webmanifest, icons/, sw.js).
// It stops with an error when a trainer no longer saves under the key that topics.js gives it, because
// the hub reads progress from that key.
var fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
var ROOT = path.join(__dirname, "..");
var TOPICS = process.env.TOPICS_DIR || path.join(ROOT, "..");
var out = process.argv[2], ART = process.argv.indexOf("--artifact") > 0;
if (!out) { console.error("usage: node tools/assemble.js <folder|.> [--artifact]"); process.exit(2); }
out = path.resolve(out);
if (ART && out === ROOT) { console.error("refusing to write --artifact into repo root"); process.exit(2); }
if ((process.env.TOPICS_DIR && out === path.resolve(process.env.TOPICS_DIR)) || ROOT.indexOf(out + path.sep) === 0) { console.error("refusing to write into " + out); process.exit(2); }

var box = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "hub", "topics.js"), "utf8"), box);
var HUB = box.window.HUB, live = HUB.topics.filter(function (t) { return t.dir; });
var IN_PLACE = !ART && out === ROOT;

function srcOf(t) {
  if (process.env.TOPICS_DIR) return path.join(path.resolve(process.env.TOPICS_DIR), t.dir);
  var ext = path.join(ROOT, "..", t.dir);
  if (fs.existsSync(path.join(ext, "Materials", "site", "index.html"))) return ext;
  return path.join(ROOT, t.dir);
}

function rm(p) { fs.rmSync(p, { recursive: true, force: true }); }
function copy(src, dst, skip) {
  var st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    fs.readdirSync(src).forEach(function (n) { if (!skip || skip.indexOf(n) < 0) copy(path.join(src, n), path.join(dst, n), skip); });
  } else { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
}
function write(p, text) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); }

// clear the folder, keeping .git (never wipe ROOT in in-place mode)
if (!IN_PLACE) {
  fs.mkdirSync(out, { recursive: true });
  fs.readdirSync(out).forEach(function (n) { if (n !== ".git") rm(path.join(out, n)); });
}

function appHead(p) {
  return '<link rel="manifest" href="' + p + 'manifest.webmanifest">\n' +
    '<meta name="theme-color" content="#004898">\n' +
    '<link rel="icon" type="image/png" href="' + p + 'icons/icon-192.png">\n' +
    '<link rel="apple-touch-icon" href="' + p + 'icons/apple-touch-icon.png">\n' +
    '<meta name="apple-mobile-web-app-capable" content="yes">\n' +
    '<meta name="mobile-web-app-capable" content="yes">\n' +
    '<meta name="apple-mobile-web-app-title" content="DSE by topic">\n' +
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">';
}
var BACK_STYLE = "<style>/* added by the hub (tools/assemble.js) */\n" +
  ".hub-back { display: inline-flex; align-items: center; min-height: 44px; margin: -.75rem 0 -.1rem; color: inherit; font-family: var(--display); font-size: .95rem; letter-spacing: .05em; text-decoration: none; }\n" +
  ".hub-back::before { content: \"\"; width: .45em; height: .45em; margin-right: .5em; border-left: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(45deg); }\n" +
  "@media (hover: hover) { .hub-back:hover { text-decoration: underline; } }\n</style>";
var SW_REG = '<script>if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) ' +
  'navigator.serviceWorker.register("../../../sw.js", { scope: "../../../" }).catch(function () { });</script>';

function cleanTrainerPage(html) {
  html = html.replace("\n" + appHead("../../../"), "");
  html = html.replace("\n" + BACK_STYLE, "");
  html = html.replace('\n    <a class="hub-back" href="../../../index.html">All topics</a>', "");
  html = html.replace(SW_REG + "\n", "");
  return html;
}

function cleanHubPage(hub) {
  if (hub.indexOf("<!-- app -->") >= 0) return hub;
  if (hub.indexOf(appHead("")) >= 0) return hub.replace(appHead(""), "<!-- app -->");
  var artTag = "<script>window.HUB_ARTIFACT = true;</script>";
  if (hub.indexOf(artTag) >= 0) return hub.replace(artTag, "<!-- app -->");
  throw new Error("index.html: no <!-- app --> marker or appHead block found");
}

function trainerPage(html, t) {
  html = cleanTrainerPage(html);
  var css = '<link rel="stylesheet" href="css/fonts.css">';
  if (html.indexOf(css) < 0) throw new Error(t.dir + ": no fonts.css link in the page head");
  html = html.replace(css, css + "\n" + (ART ? "" : appHead("../../../") + "\n") + BACK_STYLE);
  var band = /(<header class="hero">\s*<div class="wrap">)/;
  if (!band.test(html)) throw new Error(t.dir + ": no blue band (header.hero > .wrap) for the All topics link");
  html = html.replace(band, '$1\n    <a class="hub-back" href="../../../index.html">All topics</a>');
  if (!ART) html = html.replace(/<\/body>/i, SW_REG + "\n</body>");
  return html;
}

var cached = [];   // files the offline copy keeps (Pages only)
live.forEach(function (t) {
  var src = srcOf(t), site = path.join(src, "Materials", "site");
  var app = fs.readFileSync(path.join(site, "js", "app.js"), "utf8");
  if (app.indexOf('KEY = "' + t.key + '"') < 0) throw new Error(t.dir + ": app.js does not save under " + t.key + " (update hub/topics.js)");
  var rawHtml = fs.readFileSync(path.join(site, "index.html"), "utf8");
  var dst = path.join(out, t.dir), page = path.join(dst, "Materials", "site", "index.html");
  if (ART) {
    copy(path.join(site, "index.html"), page);
    copy(path.join(site, "css"), path.join(dst, "Materials", "site", "css"));
    copy(path.join(site, "js"), path.join(dst, "Materials", "site", "js"));
  } else {
    if (path.resolve(src) !== path.resolve(dst)) {
      rm(dst);
      copy(src, dst, [".nojekyll", ".gitignore", ".git", "node_modules"]);
    }
    cached.push(t.dir + "/index.html", t.dir + "/Materials/site/css/fonts.css");
    fs.readdirSync(path.join(dst, "Materials", "site", "js")).sort().forEach(function (f) { if (/\.js$/.test(f)) cached.push(t.dir + "/Materials/site/js/" + f); });
    cached.push(t.dir + "/Materials/site/index.html");
  }
  fs.writeFileSync(page, trainerPage(rawHtml, t));
  console.log("trainer: " + t.dir);
});

// the hub itself
var hub = cleanHubPage(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"));
if (!IN_PLACE) {
  copy(path.join(ROOT, "hub"), path.join(out, "hub"));
  copy(path.join(ROOT, "shared"), path.join(out, "shared"));
}
if (ART) {
  hub = hub.replace("<!-- app -->", "<script>window.HUB_ARTIFACT = true;</script>");
  var page = hub.replace(/<!doctype html>\s*/i, "").replace(/<html[^>]*>\s*/i, "").replace(/<\/html>\s*/i, "")
    .replace(/<head>\s*/i, "").replace(/<\/head>\s*/i, "").replace(/<body>\s*/i, "").replace(/<\/body>\s*/i, "")
    .replace(/<meta charset="utf-8">\s*/i, "").replace(/<meta name="viewport"[^>]*>\s*/i, "");
  write(path.join(out, "page.html"), page);
  write(path.join(out, "index.html"), hub);   // a full copy, for testing the folder in a browser
} else {
  write(path.join(out, "index.html"), hub.replace("<!-- app -->", appHead("")));
  if (!IN_PLACE) {
    ["manifest.webmanifest", "README.md", ".nojekyll", ".gitignore"].forEach(function (f) { copy(path.join(ROOT, f), path.join(out, f)); });
    if (fs.existsSync(path.join(ROOT, "AGENTS.md"))) copy(path.join(ROOT, "AGENTS.md"), path.join(out, "AGENTS.md"));
    copy(path.join(ROOT, "icons"), path.join(out, "icons"));
    copy(path.join(ROOT, "tools"), path.join(out, "tools"), ["node_modules"]);
  }
  cached.unshift("index.html", "hub/topics.js", "hub/hub.js", "shared/fonts.css", "manifest.webmanifest",
    "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png");
  var h = crypto.createHash("sha1");
  cached.forEach(function (f) { h.update(f); h.update(fs.readFileSync(path.join(out, f))); });
  var version = h.digest("hex").slice(0, 10);
  var sw = fs.readFileSync(path.join(ROOT, "tools", "sw.template.js"), "utf8")
    .replace("__VERSION__", version).replace("__FILES__", JSON.stringify(cached, null, 1));
  write(path.join(out, "sw.js"), sw);
  var kb = Math.round(cached.reduce(function (s, f) { return s + fs.statSync(path.join(out, f)).size; }, 0) / 1024);
  console.log("offline copy: " + cached.length + " files, " + kb + " KB, version " + version);
}
console.log((ART ? "artifact" : "site") + ": " + out + " (" + live.length + " live topics)");
