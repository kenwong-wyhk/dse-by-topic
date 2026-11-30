// Embeds house and KaTeX fonts into site/css/fonts.css; with a folder arg, writes an artifact copy.
var fs = require("fs"), path = require("path");
var site = path.join(__dirname, "..", "site");
var fonts = path.join(site, "vendor", "fonts");
var RANGE = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";

function face(family, weights, file) {
  var b64 = fs.readFileSync(path.join(fonts, file)).toString("base64");
  return "@font-face {\n  font-family: '" + family + "';\n  font-style: normal;\n  font-weight: " + weights + ";\n  font-display: swap;\n" +
    "  src: url(data:font/woff2;base64," + b64 + ") format('woff2');\n  unicode-range: " + RANGE + ";\n}\n";
}
function times(weight, locals, file) {
  var b64 = fs.readFileSync(path.join(fonts, file)).toString("base64");
  return "@font-face {\n  font-family: 'DSE Times';\n  font-style: normal;\n  font-weight: " + weight + ";\n  font-display: swap;\n" +
    "  src: " + locals.map(function (n) { return "local('" + n + "')"; }).join(", ") + ",\n       url(data:font/woff2;base64," + b64 + ") format('woff2');\n  unicode-range: " + RANGE + ";\n}\n";
}
function katex(family, style, file) {
  var b64 = fs.readFileSync(path.join(site, "vendor", "katex", "fonts", file)).toString("base64");
  return "@font-face {\n  font-family: '" + family + "';\n  font-style: " + style + ";\n  font-weight: 400;\n  font-display: swap;\n" +
    "  src: url(data:font/woff2;base64," + b64 + ") format('woff2');\n}\n";
}
var css = face("Oswald", "200 700", "Oswald-latin.woff2") +
  times(400, ["Times New Roman", "TimesNewRomanPSMT"], "Tinos-Regular-latin.woff2") +
  times(700, ["Times New Roman Bold", "TimesNewRomanPS-BoldMT"], "Tinos-Bold-latin.woff2") +
  katex("KaTeX_Main", "normal", "KaTeX_Main-Regular.woff2") + katex("KaTeX_Math", "italic", "KaTeX_Math-Italic.woff2");
fs.mkdirSync(path.join(site, "css"), { recursive: true });
  fs.writeFileSync(path.join(site, "css", "fonts.css"), css);
console.log("site/css/fonts.css: " + Math.round(css.length / 1024) + " KB");

var out = process.argv[2];
if (out) {
  var html = fs.readFileSync(path.join(site, "index.html"), "utf8");
  var page = html
    .replace(/<!doctype html>\s*/i, "")
    .replace(/<html[^>]*>\s*/i, "").replace(/<\/html>\s*/i, "")
    .replace(/<head>\s*/i, "").replace(/<\/head>\s*/i, "")
    .replace(/<body>\s*/i, "").replace(/<\/body>\s*/i, "")
    .replace(/<meta charset="utf-8">\s*/i, "")
    .replace(/<meta name="viewport"[^>]*>\s*/i, "");
  fs.mkdirSync(path.join(out, "css"), { recursive: true });
  fs.mkdirSync(path.join(out, "js"), { recursive: true });
  fs.writeFileSync(path.join(out, "page.html"), page);
  fs.copyFileSync(path.join(site, "css", "fonts.css"), path.join(out, "css", "fonts.css"));
  ["core.js", "app.js", "demo.js"].forEach(function (f) { fs.copyFileSync(path.join(site, "js", f), path.join(out, "js", f)); });
  console.log("artifact copy: " + out);
}
