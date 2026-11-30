/* Statistics and probability trainer (HKDSE Paper 1 Section A(1)): the 16 question forms, their twins, the steps of
   the universal start and their wrong moves.
   Four families, named by what the question gives:
     full   all the data are given (a table, a bar chart, a pie chart, two bags of cards);
     pgiven a probability is given, with one unknown in the data;
     cum    a frequency table with a cumulative frequency table, with unknowns in them;
     mgiven a range, an inter-quartile range or a median is given, with one unknown in the data.
   Every mean, median, quartile and probability is an exact fraction; only the standard deviation is a decimal
   (the calculator's sigma x, to 3 significant figures). The real DSE questions are the forms fed the paper's own
   numbers; twins are the same forms fed new ones.
   In prose, `...` marks maths (mt()); inside maths, {top|bottom} is a fraction.
   Works in the browser (window.StatCore) and in Node (tools/check_core.js). */
(function (root) {
  "use strict";

  /* ---------- Random helpers ---------- */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function range(a, b) { var out = []; for (var i = a; i <= b; i++) out.push(i); return out; }
  function sumArr(a) { return a.reduce(function (s, v) { return s + v; }, 0); }

  /* ---------- Maths to HTML ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  // numbers and signs in the maths font; a single letter is a variable (maths italic); {a|b} is a fraction
  function letters(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (/[A-Za-z]/.test(c)) {
        var w = s.slice(i).match(/^[A-Za-z]+/)[0];
        if (w.length > 1) { out += "<span class=\"t\">" + esc(w) + "</span>"; i += w.length - 1; continue; }   // a word inside maths
        out += "<i>" + c + "</i>";
      } else out += esc(c);
    }
    return out;
  }
  function plainM(s) {
    var out = "", i = 0;
    while (i < s.length) {
      var o = s.indexOf("{", i);
      if (o < 0) { out += letters(s.slice(i)); break; }
      var c = s.indexOf("}", o), bar = s.indexOf("|", o);
      out += letters(s.slice(i, o));
      out += "<span class=\"fr\"><span class=\"fn\">" + letters(s.slice(o + 1, bar)) + "</span><span class=\"fd\">" + letters(s.slice(bar + 1, c)) + "</span></span>";
      i = c + 1;
    }
    return out;
  }
  function mh(s) { return "<span class=\"m\">" + plainM(String(s)) + "</span>"; }
  function mt(s) { return String(s).split("`").map(function (p, i) { return i % 2 ? mh(p) : esc(p); }).join(""); }
  function plain(html) { return String(html).replace(/<span class="fn">/g, "(").replace(/<\/span><span class="fd">/g, ")/(").replace(/<[^>]*>/g, "").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&"); }

  /* ---------- Exact fractions ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function F(n, d) { d = d === undefined ? 1 : d; if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function fadd(a, b) { return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function fsub(a, b) { return F(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fmul(a, b) { return F(a.n * b.n, a.d * b.d); }
  function fdiv(a, b) { return F(a.n * b.d, a.d * b.n); }
  function feq(a, b) { return a.n === b.n && a.d === b.d; }
  function fnum(a) { return a.n / a.d; }
  // a decimal number (as given on the paper) as an exact fraction: 12.1 is 121/10
  function toF(x) {
    if (typeof x === "object") return x;
    var s = String(x), m = s.match(/^(-?)(\d+)(?:\.(\d+))?$/);
    if (!m) throw new Error("not a decimal: " + s);
    var fr = m[3] || "", d = Math.pow(10, fr.length);
    return F((m[1] ? -1 : 1) * (+m[2] * d + (fr ? +fr : 0)), d);
  }
  // the terminating decimal of a fraction (at most 4 places), else null
  function fdec(a) {
    var d = a.d, k = 0;
    while (d % 2 === 0) { d /= 2; k++; }
    var j = 0; while (d % 5 === 0) { d /= 5; j++; }
    if (d !== 1) return null;
    var places = Math.max(k, j); if (places > 4) return null;
    var sc = Math.pow(10, places), v = Math.round(a.n * sc / a.d), neg = v < 0; v = Math.abs(v);
    var w = Math.floor(v / sc), f = String(v % sc); while (f.length < places) f = "0" + f;
    f = f.replace(/0+$/, "");
    return (neg ? "−" : "") + w + (f ? "." + f : "");
  }
  // how a value is written: a whole number or a short decimal, else a fraction
  function fs(a) { var d = fdec(a); return d !== null ? d : (a.n < 0 ? "−" : "") + Math.abs(a.n) + "/" + a.d; }
  // a probability: as the paper writes it, a fraction in its lowest terms (a whole number stays whole)
  function fp(a) { return a.d === 1 ? String(a.n) : "{" + a.n + "|" + a.d + "}"; }
  function fpText(a) { return a.d === 1 ? String(a.n) : a.n + "/" + a.d; }
  // parse what a student types: a decimal or a fraction a/b
  function parseNum(s) {
    s = String(s || "").replace(/[−–]/g, "-").replace(/\s+/g, "");
    var m = s.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
    if (m) { var b = toF(m[2]); return b.n === 0 ? null : fdiv(toF(m[1]), b); }
    if (/^-?\d+(\.\d+)?$/.test(s)) return toF(s);
    if (/^-?\.\d+$/.test(s)) return toF(s.replace(".", "0."));
    if (/^-?\d+\.$/.test(s)) return toF(s.slice(0, -1));
    return null;
  }
  function n(x) { return fs(toF(x)); }   // a paper number, tidied (12.10 to 12.1)

  /* ---------- A distribution: values with frequencies ---------- */
  function Dist(xs, fq) {
    var xsF = xs.map(toF);
    var N = sumArr(fq), sum = F(0);
    xsF.forEach(function (x, i) { sum = fadd(sum, fmul(x, F(fq[i]))); });
    var mean = fdiv(sum, F(N));
    function at(pos) { var c = 0; for (var i = 0; i < fq.length; i++) { c += fq[i]; if (pos <= c) return i; } return fq.length - 1; }
    function med(lo, cnt) {   // the median of the cnt data starting at position lo + 1
      if (cnt % 2) return xsF[at(lo + (cnt + 1) / 2)];
      return fdiv(fadd(xsF[at(lo + cnt / 2)], xsF[at(lo + cnt / 2 + 1)]), F(2));
    }
    var h = Math.floor(N / 2);
    var q1 = med(0, h), q3 = med(N - h, h), median = med(0, N);
    var nz = fq.map(function (f, i) { return f > 0 ? i : -1; }).filter(function (i) { return i >= 0; });
    var rng = fsub(xsF[nz[nz.length - 1]], xsF[nz[0]]);
    var mx = Math.max.apply(null, fq), modes = fq.map(function (f, i) { return f === mx ? i : -1; }).filter(function (i) { return i >= 0; });
    var ss = F(0); xsF.forEach(function (x, i) { var d = fsub(x, mean); ss = fadd(ss, fmul(fmul(d, d), F(fq[i]))); });
    var vr = fdiv(ss, F(N)), sd = Math.sqrt(fnum(vr)), sx = N > 1 ? Math.sqrt(fnum(ss) / (N - 1)) : 0;
    var cum = []; fq.reduce(function (c, f) { cum.push(c + f); return c + f; }, 0);
    return { xs: xs, xsF: xsF, fq: fq, N: N, sum: sum, mean: mean, median: median, q1: q1, q3: q3, iqr: fsub(q3, q1), range: rng,
      modes: modes, mode: modes.length === 1 ? xsF[modes[0]] : null, vr: vr, sd: sd, sx: sx, sdExact: sqrtF(vr), cum: cum, at: at,
      posOf: function (p) { return xsF[at(p)]; } };
  }
  function sqrtF(a) { var p = Math.round(Math.sqrt(a.n)), q = Math.round(Math.sqrt(a.d)); return p * p === a.n && q * q === a.d ? F(p, q) : null; }
  // a standard deviation as the paper writes it: exact if it is short, else 3 significant figures
  function sd3(v, exact) {
    if (exact) { var d = fdec(exact); if (d !== null && d.replace(/^0\.0*/, "").replace(".", "").length <= 3) return d; }
    return Number(v).toPrecision(3);
  }
  function sameSd(a, b) { return Number(a).toPrecision(3) === Number(b).toPrecision(3); }

  /* ---------- Wrong moves (each a name, and a tip shown on My progress only) ---------- */
  var TRAPS = {
    sumvalues:  { name: "Adding the values, not the frequencies", tip: "The total number of data is the sum of the frequencies." },
    columns:    { name: "Counting the columns as the total", tip: "Each column holds many data. Add the frequencies to get the total." },
    sumfx:      { name: "Taking the sum of (value × frequency) as the total", tip: "The sum of (value × frequency) adds up all the data. The number of data is the sum of the frequencies." },
    nofreq:     { name: "Leaving out the frequencies", tip: "Each value counts as many times as its frequency. Mean = sum of (value × frequency) ÷ total frequency." },
    divcols:    { name: "Dividing by the number of columns", tip: "Divide the sum of (value × frequency) by the total frequency, not by the number of values." },
    meanfreq:   { name: "Averaging the frequencies", tip: "The mean is a value of the data, such as a number of books. It is not an average of the frequencies." },
    midvalue:   { name: "Taking the middle of the values listed", tip: "The median is the middle datum. Count along the frequencies to reach it." },
    midfreq:    { name: "Taking a middle frequency", tip: "The median is a value of the data. Count along the frequencies to the middle position." },
    halfonly:   { name: "Using only one middle datum", tip: "With an even total N, the median is the mean of the (N/2)th and (N/2 + 1)th data." },
    mixmeasure: { name: "Mixing up the mean, median and mode", tip: "Mode: the most frequent value. Median: the middle datum. Mean: sum of (value × frequency) ÷ total." },
    modefreq:   { name: "Giving the highest frequency as the mode", tip: "The mode is the value with the highest frequency, not the frequency itself." },
    modelarge:  { name: "Giving the largest value as the mode", tip: "The mode is the value that occurs most often." },
    rangefreq:  { name: "Using the frequencies for the range", tip: "Range = largest value − smallest value, using the values of the data." },
    rangeiqr:   { name: "Mixing up the range and the inter-quartile range", tip: "Range = largest − smallest. Inter-quartile range = Q₃ − Q₁." },
    iqrvalues:  { name: "Taking quartiles of the values listed", tip: "Q₁ and Q₃ are the medians of the lower and upper halves of all the data. Count along the frequencies." },
    halfiqr:    { name: "Using the median for a quartile", tip: "Inter-quartile range = Q₃ − Q₁. The median is Q₂." },
    sample:     { name: "Reading sx, not σx", tip: "The DSE uses σx on the calculator, the population standard deviation." },
    variance:   { name: "Giving the variance", tip: "σx² is the variance. The standard deviation is σx." },
    lefttotal:  { name: "Leaving the unknown out of the total", tip: "The total includes the unknown frequency. Probability = number in the event ÷ the total with the unknown in it." },
    boundary:   { name: "Reading “more than”, “fewer than” or “at least” wrongly", tip: "“More than 6” and “fewer than 26” leave out 6 and 26. “At least 3” and “not less than” keep 3." },
    complement: { name: "Counting the other event", tip: "Count only the data in the event the question asks about." },
    gavetotal:  { name: "Giving the total, not the unknown", tip: "Solve for the unknown itself, then check it in the probability." },
    percent:    { name: "Taking the angle out of 100", tip: "A pie chart has 360°. Probability = angle ÷ 360°." },
    rightangle: { name: "Forgetting the right angle", tip: "A right-angle mark means 90°. The angles of a pie chart add up to 360°." },
    inverse:    { name: "Turning the proportion upside down", tip: "Number of students ÷ angle is the same for every sector. Total = students in a sector × 360° ÷ its angle." },
    cfisf:      { name: "Mixing up frequency and cumulative frequency", tip: "Cumulative frequency = the cumulative frequency before + this class's frequency." },
    cfrow:      { name: "Using the wrong row of the cumulative table", tip: "“Less than 0.65” is the cumulative frequency of 0.65, the upper class boundary of 0.4 − 0.6." },
    classmark:  { name: "Using a class limit, not the class mark", tip: "For the mean of grouped data, use class mark = (lower limit + upper limit) ÷ 2." },
    stem:       { name: "Forgetting the stem", tip: "In a stem-and-leaf diagram, stem 2 and leaf a is the datum 20 + a." },
    leaf:       { name: "Giving a leaf, not the datum", tip: "A datum is stem and leaf together: stem 3 and leaf 3 is 33." },
    wrongend:   { name: "Starting from the wrong end", tip: "The smallest datum = largest − range. Q₃ = Q₁ + inter-quartile range." },
    nochange:   { name: "Assuming nothing changes", tip: "Work the measure out again with the new data, then compare." },
    removeall:  { name: "Removing every datum with that value", tip: "One datum leaves: its frequency goes down by 1." },
    changedir:  { name: "Getting the direction of the change wrong", tip: "Change = new value − old value. A smaller new value is a decrease." },
    newvalue:   { name: "Giving the new value, not the change", tip: "The change is the difference between the new and the old value." },
    decide:     { name: "Drawing the wrong conclusion", tip: "At least 25% of the data are at or above Q₃. If the new longest time is below Q₃, all of them improved." },
    compare:    { name: "Comparing with the wrong value", tip: "Compare the new longest time with the upper quartile Q₃." },
    addoutcomes:{ name: "Adding the numbers of outcomes", tip: "One card from each bag: 4 × 5 = 20 equally likely outcomes. List them in a table." },
    medianrule: { name: "Using ≤ for the median condition", tip: "The median is m when fewer than half the data are below m and fewer than half are above m." },
    greatests:  { name: "Not trying every possible value", tip: "Try each possible value on the calculator. The greatest standard deviation need not come from the greatest s." }
  };

  var KINDS = { full: "All the data given", pgiven: "A probability is given", cum: "A cumulative frequency table", mgiven: "A range, IQR or median is given" };
  var KIND_ORDER = ["full", "pgiven", "cum", "mgiven"];
  var STEP_KINDS = { read: "Read the display", mean: "Mean", median: "Median", mode: "Mode", spread: "Range, IQR and SD", unknown: "Find the unknown", cum: "Cumulative frequency", prob: "Probability", change: "Changes and claims" };
  var STEP_ORDER = ["read", "mean", "median", "mode", "spread", "unknown", "cum", "prob", "change"];
  var START = {
    full: ["Write the data as a frequency table, with the total.", "Then use the rule for each thing asked."],
    pgiven: ["Count the data in the event, and the total with the unknown in it.", "Probability = number in the event ÷ total.", "Solve, then use the complete table."],
    cum: ["Cumulative frequency = the one before + this frequency.", "The last cumulative frequency is the total.", "For the mean, use the class marks."],
    mgiven: ["Write the measure with the unknown in it.", "Range = largest − smallest; IQR = Q₃ − Q₁.", "Median m: fewer than half below m, fewer than half above."]
  };

  /* ---------- More wrong moves ---------- */
  var MORE = {
    rangeend:    { name: "Giving one end, not the range", tip: "Range = largest value − smallest value." },
    ntotal:      { name: "Taking the unknown as the total", tip: "The unknown is one group only. The total is every group added together." },
    addangles:   { name: "Adding the other angles", tip: "A missing angle = 360° − the other angles." },
    wrongsector: { name: "Using the wrong sector", tip: "Use the angle of the group whose number you know." },
    onebag:      { name: "Counting one bag only", tip: "Each card from bag A goes with each card from bag B, so multiply the numbers of cards." },
    distinctsums:{ name: "Counting the sums, not the outcomes", tip: "The same sum can come from different pairs. Count every pair in the table." },
    countvalues: { name: "Counting the values listed, not the data", tip: "Each value has many data. Use the frequencies, or the angles of a pie chart." },
    cfadd:       { name: "Adding where you should subtract", tip: "Frequency = this cumulative frequency − the one before. Cumulative frequency = the one before + this frequency." },
    cfone:       { name: "Using one cumulative frequency for a band", tip: "The number of data between two class boundaries is the larger cumulative frequency − the smaller one." },
    column:      { name: "Leaving out a column", tip: "Count every column. The frequencies add up to the total." },
    medianbal:   { name: "Making the two sides equal", tip: "The two sides need not be equal. Each must be fewer than half of all the data." },
    sector:      { name: "Leaving out a sector", tip: "A missing angle = 360° − every other angle." },
    inverse:     { name: "Turning a fraction upside down", tip: "The part goes on top: probability = number in the event ÷ total, and angle ÷ 360°." }
  };
  for (var mk in MORE) TRAPS[mk] = MORE[mk];

  /* ---------- Words ---------- */
  function nth(k) { return k + (k % 10 === 1 && k % 100 !== 11 ? "st" : k % 10 === 2 && k % 100 !== 12 ? "nd" : k % 10 === 3 && k % 100 !== 13 ? "rd" : "th"); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function fsum(list) { return list.reduce(function (s, v) { return fadd(s, toF(v)); }, F(0)); }
  // a long sum of products split into lines of at most 36 characters (the maths never wraps by itself)
  function chunks(terms, max) {
    max = max || 36;
    var out = [], cur = "";
    terms.forEach(function (t, i) {
      var add = (cur ? " + " : (out.length ? "+ " : "")) + t;
      if (cur && (cur + add).length > max) { out.push(cur); cur = "+ " + t; } else cur += add;
    });
    if (cur) out.push(cur);
    return out;
  }

  /* ---------- Displays ---------- */
  // the title under a chart, part of the figure as on the paper (so it scales with the chart and never breaks)
  function capText(t, x, y) {
    var fs = Math.min(15, Math.floor(440 / (t.length * 0.46) * 10) / 10);   // a long title gets a smaller font, so it fits the figure's width
    return "<text class=\"cap\" x=\"" + x + "\" y=\"" + y + "\" text-anchor=\"middle\" style=\"font-size: " + fs + "px\">" + esc(t) + "</text>";
  }
  function freqTable(hx, hf, xs, fl) {
    return "<div class=\"qdisp\"><table class=\"dt\"><tr><th scope=\"row\">" + esc(hx) + "</th>" +
      xs.map(function (x, i) { return "<td class=\"hp\" data-h=\"c" + i + "\">" + mh(x) + "</td>"; }).join("") + "</tr><tr><th scope=\"row\">" + esc(hf) + "</th>" +
      fl.map(function (f, i) { return "<td class=\"hp\" data-h=\"c" + i + "\">" + mh(f) + "</td>"; }).join("") + "</tr></table></div>";
  }
  // the frequency table and the cumulative frequency table, side by side; row i is marked r + i and q + i
  function groupTables(h1, h2, classes, fl, bounds, cfl) {
    var t1 = "<table class=\"dt v\"><tr><th>" + esc(h1) + "</th><th>Frequency</th></tr>" + classes.map(function (c, i) {
      return "<tr class=\"hp\" data-h=\"r" + i + "\"><td>" + mh(c) + "</td><td>" + mh(fl[i]) + "</td></tr>"; }).join("") + "</table>";
    var t2 = "<table class=\"dt v\"><tr><th>" + esc(h2) + "</th><th>Cumulative frequency</th></tr>" + bounds.map(function (b, i) {
      return "<tr class=\"hp\" data-h=\"q" + i + "\"><td>" + mh(b) + "</td><td>" + mh(cfl[i]) + "</td></tr>"; }).join("") + "</table>";
    return "<div class=\"qdisp twot\">" + t1 + t2 + "</div>";
  }
  function stemLeaf(rows) {
    return "<div class=\"qdisp\"><table class=\"sl\"><tr><th>Stem (tens)</th><th>Leaf (units)</th></tr>" + rows.map(function (r, i) {
      return "<tr class=\"hp\" data-h=\"l" + i + "\"><td>" + mh(r.stem) + "</td><td>" + r.leaves.map(function (l) {
        return /[a-z]/.test(l) ? "<span class=\"hp\" data-h=\"a\">" + mh(l) + "</span>" : mh(l); }).join("<span class=\"lg\"> </span>") + "</td></tr>";
    }).join("") + "</table></div>";
  }
  function r1(v) { return Math.round(v * 10) / 10; }
  // a bar chart: o.fv the true heights; o.fl the labels on the bars (null: read them from the grid of step o.step)
  function barSvg(o) {
    var W = 470, L = 62, R = 458, T = 18, B = 196, H = 276, k = o.xs.length, cw = (R - L) / k, bw = cw * 0.56;
    function Y(v) { return r1(B - v / o.top * (B - T)); }
    var g = "";
    if (o.step) {
      g += "<rect class=\"fr0\" x=\"" + L + "\" y=\"" + T + "\" width=\"" + (R - L) + "\" height=\"" + (B - T) + "\"/>";
      for (var v = 0; v <= o.top; v += o.step) {
        if (v > 0 && v < o.top) g += "<line class=\"gr\" x1=\"" + L + "\" y1=\"" + Y(v) + "\" x2=\"" + R + "\" y2=\"" + Y(v) + "\"/>";
        g += "<line class=\"ax\" x1=\"" + (L - 5) + "\" y1=\"" + Y(v) + "\" x2=\"" + L + "\" y2=\"" + Y(v) + "\"/><text x=\"" + (L - 9) + "\" y=\"" + (Y(v) + 5) + "\" text-anchor=\"end\">" + v + "</text>";
      }
    } else g += "<line class=\"ax\" x1=\"" + L + "\" y1=\"" + T + "\" x2=\"" + L + "\" y2=\"" + B + "\"/><line class=\"ax\" x1=\"" + L + "\" y1=\"" + B + "\" x2=\"" + R + "\" y2=\"" + B + "\"/>";
    o.xs.forEach(function (x, i) {
      var xc = r1(L + (i + .5) * cw), y = Y(o.fv[i]), lab = o.fl ? String(o.fl[i]) : "";
      g += "<g class=\"hp\" data-h=\"c" + i + "\"><rect class=\"hbg\" x=\"" + r1(L + i * cw + 3) + "\" y=\"" + T + "\" width=\"" + r1(cw - 6) + "\" height=\"" + (B - T) + "\"/>" +
        "<rect class=\"bar\" x=\"" + r1(xc - bw / 2) + "\" y=\"" + y + "\" width=\"" + r1(bw) + "\" height=\"" + r1(B - y) + "\"/>" +
        (lab ? "<text class=\"" + (/[a-z]/.test(lab) ? "vi" : "") + "\" x=\"" + xc + "\" y=\"" + r1(y - 6) + "\" text-anchor=\"middle\">" + esc(lab) + "</text>" : "") +
        "<text x=\"" + xc + "\" y=\"" + (B + 19) + "\" text-anchor=\"middle\">" + esc(x) + "</text></g>";
    });
    g += "<text class=\"lab\" x=\"" + ((L + R) / 2) + "\" y=\"" + (B + 44) + "\" text-anchor=\"middle\">" + esc(o.xlab) + "</text>";
    g += "<text class=\"lab\" transform=\"translate(17 " + ((T + B) / 2) + ") rotate(-90)\" text-anchor=\"middle\">" + esc(o.ylab) + "</text>";
    g += capText(o.title, W / 2, H - 6);
    return "<div class=\"qdisp\"><svg class=\"chart bar\" viewBox=\"0 0 " + W + " " + H + "\" role=\"img\" aria-label=\"" + esc(o.aria) + "\">" + g + "</svg></div>";
  }
  // a pie chart: each sector from angle a0 to a1 (degrees, anticlockwise from the right), its label, and its angle
  // written (ang), marked x, a right-angle mark (right), or nothing
  function pieSvg(o) {
    var W = 470, H = 274, cx = 235, cy = 124, r = 104;
    function P(a, rr) { var t = a * Math.PI / 180; return [r1(cx + rr * Math.cos(t)), r1(cy - rr * Math.sin(t))]; }
    var g = "";
    o.secs.forEach(function (s, i) {
      var p0 = P(s.a0, r), p1 = P(s.a1, r), big = s.a1 - s.a0 > 180 ? 1 : 0, mid = (s.a0 + s.a1) / 2, lp = s.a1 - s.a0 < 60 ? P(mid, r * 0.74) : s.ang ? P(mid + (s.a1 - s.a0) * 0.22, r * 0.64) : P(mid, r * 0.6);   // the label moves off the angle written at the centre
      g += "<g class=\"hp\" data-h=\"s" + i + "\"><path class=\"sec\" d=\"M" + cx + " " + cy + " L" + p0[0] + " " + p0[1] + " A" + r + " " + r + " 0 " + big + " 0 " + p1[0] + " " + p1[1] + " Z\"/>";
      g += "<text class=\"" + (s.vi ? "vi " : "") + "pl\" x=\"" + lp[0] + "\" y=\"" + (lp[1] + 5) + "\" text-anchor=\"middle\">" + esc(s.label) + "</text>";
      if (s.right) {
        var q0 = P(s.a0, 13), q1 = P(s.a1, 13), c0 = P(s.a0, 13), cc = [r1(q0[0] + q1[0] - cx), r1(q0[1] + q1[1] - cy)];
        g += "<path class=\"ang\" d=\"M" + c0[0] + " " + c0[1] + " L" + cc[0] + " " + cc[1] + " L" + q1[0] + " " + q1[1] + "\"/>";
      } else if (s.ang) {
        var ra = s.a1 - s.a0 < 60 ? 30 : 22, a0p = P(s.a0, ra), a1p = P(s.a1, ra), tp = P(mid, s.a1 - s.a0 < 60 ? 46 : 44);
        g += "<path class=\"ang\" d=\"M" + a0p[0] + " " + a0p[1] + " A" + ra + " " + ra + " 0 0 0 " + a1p[0] + " " + a1p[1] + "\"/>";
        g += "<text class=\"" + (/^[a-z]$/.test(s.ang) ? "vi " : "") + "an\" x=\"" + tp[0] + "\" y=\"" + (tp[1] + 5) + "\" text-anchor=\"middle\">" + esc(s.ang) + "</text>";
      }
      g += "</g>";
    });
    g += capText(o.title, W / 2, H - 6);
    return "<div class=\"qdisp\"><svg class=\"chart pie\" viewBox=\"0 0 " + W + " " + H + "\" role=\"img\" aria-label=\"" + esc(o.aria) + "\">" + g + "</svg></div>";
  }
  // a box-and-whisker diagram on a scale: the five numbers v, written as lab (a letter for an unknown)
  function boxSvg(o) {
    var W = 470, H = 124, x0 = 26, x1 = 392, v = o.v, sp = v[4] - v[0], lo = v[0] - sp * 0.06, hi = v[4] + sp * 0.06;
    function X(t) { return r1(x0 + (t - lo) / (hi - lo) * (x1 - x0)); }
    var AX = 92, g = "<line class=\"ax\" x1=\"" + (x0 - 8) + "\" y1=\"" + AX + "\" x2=\"" + (x1 + 10) + "\" y2=\"" + AX + "\"/>";
    g += "<rect class=\"bx\" x=\"" + X(v[1]) + "\" y=\"26\" width=\"" + r1(X(v[3]) - X(v[1])) + "\" height=\"44\"/>";
    g += "<line class=\"ax\" x1=\"" + X(v[2]) + "\" y1=\"26\" x2=\"" + X(v[2]) + "\" y2=\"70\"/>";
    g += "<line class=\"ax\" x1=\"" + X(v[0]) + "\" y1=\"48\" x2=\"" + X(v[1]) + "\" y2=\"48\"/><line class=\"ax\" x1=\"" + X(v[3]) + "\" y1=\"48\" x2=\"" + X(v[4]) + "\" y2=\"48\"/>";
    [0, 4].forEach(function (i) { g += "<line class=\"ax\" x1=\"" + X(v[i]) + "\" y1=\"38\" x2=\"" + X(v[i]) + "\" y2=\"58\"/>"; });
    v.forEach(function (t, i) {
      var y0 = i === 0 || i === 4 ? 58 : 70;
      g += "<line class=\"dot\" x1=\"" + X(t) + "\" y1=\"" + y0 + "\" x2=\"" + X(t) + "\" y2=\"" + AX + "\"/>";
      g += "<g class=\"hp\" data-h=\"b" + i + "\"><rect class=\"hbg\" x=\"" + (X(t) - 20) + "\" y=\"" + (AX + 4) + "\" width=\"40\" height=\"22\"/><text class=\"" + (/[a-z]/.test(o.lab[i]) ? "vi" : "") + "\" x=\"" + X(t) + "\" y=\"" + (AX + 20) + "\" text-anchor=\"middle\">" + esc(o.lab[i]) + "</text></g>";
    });
    g += "<text class=\"lab\" x=\"" + (x1 + 14) + "\" y=\"" + (AX + 5) + "\">" + esc(o.unit) + "</text>";
    return "<div class=\"qdisp\"><svg class=\"chart boxplot\" viewBox=\"0 0 " + W + " " + H + "\" role=\"img\" aria-label=\"" + esc(o.aria) + "\">" + g + "</svg></div>";
  }
  function qpart(i, html) { return "<span class=\"qpart\" data-part=\"" + i + "\">" + html + "</span>"; }
  function hp(h, html) { return "<span class=\"hp\" data-h=\"" + h + "\">" + html + "</span>"; }

  /* ---------- Building a question: steps (stages 1 and 2), the worked solution, rows (stage 3) ---------- */
  // Q.L: the part labels ("(a) ", ...); Q.facts: what earlier parts found, shown with a stage 1 question taken from later on
  function Ctx(L) { return { steps: [], sol: [], rows: [], answers: [], check: [], faster: [], facts: [], L: L || [""] }; }
  function PL(Q, part) { return Q.L[part] || ""; }
  function addStep(Q, o) { o.pre = Q.facts.slice(); o.prompt = PL(Q, o.part) + o.prompt; Q.steps.push(o); }
  function addRow(Q, r) {
    r.label = PL(Q, r.part) + r.label;
    // a wrong move that happens to give the right value is not wrong
    if (r.wrong) r.wrong = r.wrong.filter(function (w) { return w.v !== null && w.v !== undefined && (r.acc === "sd" ? !sameSd(+w.v, +r.ans) : !feq(toF(w.v), r.ans)); });
    Q.rows.push(r);
  }
  function ansLine(Q, part, label, html) { Q.answers.push(PL(Q, part) + label + " " + mh("=") + " " + html); }
  function showV(v, acc) {
    if (acc === "sd") return mh(String(v));
    if (acc === "prob") return mh(fp(v));
    return mh(fs(v) + (acc === "deg" ? "°" : ""));
  }
  function keyV(v, acc) { return acc === "sd" ? String(v) : fs(v); }
  function okV(v, acc) {
    if (v === null || v === undefined) return false;
    if (acc === "sd") return isFinite(+v) && +v >= 0;
    if (typeof v !== "object" || !isFinite(v.n) || v.n < 0) return false;
    if (acc === "prob") return v.n <= v.d;
    return true;
  }
  // text choices: the right one first, then up to three different wrong ones
  function topts(right, cands) {
    var out = [{ html: right, ok: true }], seen = [plain(right)];
    cands.forEach(function (c) { if (out.length < 4 && c && c.html && seen.indexOf(plain(c.html)) < 0) { seen.push(plain(c.html)); out.push({ html: c.html, ok: false, trap: c.trap }); } });
    return out;
  }
  // a step whose answer is a value: o.right; o.cands [{v, trap}]; o.acc "val" | "prob" | "deg" | "sd"
  function ask(Q, o) {
    var acc = o.acc || "val", rightH = showV(o.right, acc), seen = [keyV(o.right, acc)], out = [{ html: rightH, ok: true }];
    var good = o.cands.filter(function (c) { return c && okV(c.v, acc); });
    good.forEach(function (c) { var k = keyV(c.v, acc); if (out.length < 4 && seen.indexOf(k) < 0) { seen.push(k); out.push({ html: showV(c.v, acc), ok: false, trap: c.trap }); } });
    addStep(Q, { kind: o.kind, part: o.part, hl: o.hl || [], prompt: o.prompt, opts: out, move: o.move, right: rightH, so: { l: o.so, r: rightH } });
    if (o.row) addRow(Q, { t: "num", part: o.part, label: o.row, acc: acc, ans: o.right, wrong: good });
    if (o.ans) ansLine(Q, o.part, o.ans, rightH);
    return rightH;
  }
  function allCols(D) { return D.fq.map(function (f, i) { return "c" + i; }); }
  function runLine(D) { return "Running totals: `" + D.cum.join(", ") + "`."; }
  // where the median of the data at positions lo + 1 to lo + cnt is, in words
  function medWords(D, lo, cnt) {
    if (cnt % 2) { var p = lo + (cnt + 1) / 2, v = D.posOf(p); return { val: v, pos: "the " + nth(p) + " datum", text: "The " + nth(p) + " datum is `" + fs(v) + "`." }; }
    var a = lo + cnt / 2, b = a + 1, va = D.posOf(a), vb = D.posOf(b);
    return { val: fdiv(fadd(va, vb), F(2)), pos: "the mean of the " + nth(a) + " and " + nth(b) + " data",
      text: feq(va, vb) ? "The " + nth(a) + " and " + nth(b) + " data are both `" + fs(va) + "`." : "The " + nth(a) + " datum is `" + fs(va) + "`, the " + nth(b) + " is `" + fs(vb) + "`." };
  }
  function listMedian(list) { var a = list.slice(), k = a.length; return k % 2 ? a[(k - 1) / 2] : fdiv(fadd(a[k / 2 - 1], a[k / 2]), F(2)); }

  function pTotal(Q, D, o) {
    var terms = D.fq.join(" + ");
    ask(Q, { kind: "read", part: o.part, hl: allCols(D), prompt: "How many " + o.who + " are there?", right: F(D.N),
      cands: [{ v: fsum(D.xsF), trap: "sumvalues" }, { v: F(D.fq.length), trap: "columns" }, { v: D.sum, trap: "sumfx" }, { v: F(Math.max.apply(null, D.fq)), trap: "column" }],
      move: "Add the frequencies.<br>`" + terms + " = " + D.N + "`", so: "Total", row: "Total number of " + o.who });
    Q.sol.push({ how: "The frequency table is given. Add the frequencies." });
    Q.sol.push({ eqs: [["Total", "=", mh(terms)], ["", "=", mh(D.N)]] });
  }
  // the sum of the data, as the papers write it: value(frequency) + ...
  function sumLines(xsS, fq) { return chunks(xsS.map(function (x, i) { return x + "(" + fq[i] + ")"; })); }
  function sumEqs(label, lines, total) {
    var rows = [[label, "=", mh(lines[0])]];
    lines.slice(1).forEach(function (l) { rows.push(["", "", mh(l)]); });
    rows.push(["", "=", mh(total)]);
    return rows;
  }
  function pMean(Q, D, o) {
    var xsS = o.xsShow || D.xs.map(n), lines = sumLines(xsS, D.fq), den = D.N, unit = o.angles ? "360°" : String(den);
    var cands = (o.extra || []).concat([{ v: fdiv(fsum(D.xsF), F(D.xs.length)), trap: "nofreq" }, { v: fdiv(D.sum, F(D.xs.length)), trap: "divcols" },
      { v: F(D.N, D.xs.length), trap: "meanfreq" }, { v: D.median, trap: "mixmeasure" }, D.mode ? { v: D.mode, trap: "mixmeasure" } : null]);
    ask(Q, { kind: "mean", part: o.part, hl: o.hl || allCols(D), prompt: "What is the mean?", right: D.mean, cands: cands,
      move: (o.pre ? o.pre + "<br>" : "") + "Mean = sum of (value × " + (o.angles ? "angle" : "frequency") + ") ÷ " + (o.angles ? "360°" : "total") + ".<br>" +
        lines.map(function (l, i) { return "`" + l + (i === lines.length - 1 ? " = " + fs(D.sum) : "") + "`"; }).join("<br>") + "<br>`{" + fs(D.sum) + "|" + den + "} = " + fs(D.mean) + "`",
      so: "Mean", row: "Mean", ans: o.unitAns ? "The mean" : "The mean" });
    if (o.pre) Q.sol.push({ how: o.pre });
    Q.sol.push({ how: "Mean = sum of (value × " + (o.angles ? "angle" : "frequency") + ") ÷ " + (o.angles ? "360°" : "total") + "." });
    Q.sol.push({ eqs: sumEqs("Sum", lines, fs(D.sum)) });
    Q.sol.push({ eqs: [["The mean", "=", mh("{" + fs(D.sum) + "|" + (o.angles ? "360" : den) + "}")], ["", "=", mh(fs(D.mean) + (o.unit ? " " : ""))]] });
    if (!o.angles) Q.check.push("On the calculator, SD mode: enter each value with its frequency.<br>`x̄` shows `" + fs(D.mean) + "`.");
  }
  function pMedian(Q, D, o) {
    var w = medWords(D, 0, D.N), cands = [], k = D.xs.length;
    cands.push({ v: listMedian(D.xsF), trap: "midvalue" });
    cands.push({ v: listMedian(D.fq.slice().sort(function (a, b) { return a - b; }).map(function (f) { return F(f); })), trap: "midfreq" });
    if (D.N % 2 === 0) { cands.push({ v: D.posOf(D.N / 2), trap: "halfonly" }); cands.push({ v: D.posOf(D.N / 2 + 1), trap: "halfonly" }); }
    else { cands.push({ v: D.posOf((D.N - 1) / 2), trap: "halfonly" }); cands.push({ v: D.posOf((D.N + 3) / 2), trap: "halfonly" }); }
    if (D.mode) cands.push({ v: D.mode, trap: "mixmeasure" });
    cands.push({ v: D.mean, trap: "mixmeasure" });
    var where = "`N = " + D.N + "`. The median is " + w.pos + ".";
    ask(Q, { kind: "median", part: o.part, hl: allCols(D), prompt: "What is the median?", right: D.median, cands: cands,
      move: where + "<br>" + runLine(D) + "<br>" + w.text, so: "Median", row: "Median", ans: "The median" });
    Q.sol.push({ how: where }); Q.sol.push({ p: [runLine(D), w.text] });
    Q.sol.push({ eqs: [["The median", "=", mh(fs(D.median))]] });
  }
  function pMode(Q, D, o) {
    var mx = Math.max.apply(null, D.fq), i = D.modes[0];
    ask(Q, { kind: "mode", part: o.part, hl: ["c" + i], prompt: "What is the mode?", right: D.mode,
      cands: [{ v: F(mx), trap: "modefreq" }, { v: D.xsF[D.xsF.length - 1], trap: "modelarge" }, { v: D.median, trap: "mixmeasure" }, { v: D.mean, trap: "mixmeasure" }],
      move: "The mode is the value with the highest " + (o.angles ? "angle" : "frequency") + ".<br>The highest is `" + mx + (o.angles ? "°" : "") + "`, for `" + fs(D.mode) + "`.",
      so: "Mode", row: "Mode", ans: "The mode" });
    Q.sol.push({ how: "The highest " + (o.angles ? "angle" : "frequency") + " is `" + mx + (o.angles ? "°" : "") + "`." });
    Q.sol.push({ eqs: [["The mode", "=", mh(fs(D.mode))]] });
  }
  function pRange(Q, D, o) {
    var lo = D.xsF[0], hi = D.xsF[D.xsF.length - 1];
    ask(Q, { kind: "spread", part: o.part, hl: ["c0", "c" + (D.xs.length - 1)], prompt: "What is the range?", right: D.range,
      cands: [{ v: F(Math.max.apply(null, D.fq) - Math.min.apply(null, D.fq)), trap: "rangefreq" }, { v: D.iqr, trap: "rangeiqr" }, { v: hi, trap: "rangeend" }],
      move: "Range = largest value − smallest value.<br>`" + fs(hi) + " − " + fs(lo) + " = " + fs(D.range) + "`", so: "Range", row: "Range", ans: "The range" });
    Q.sol.push({ eqs: [["The range", "=", mh(fs(hi) + " − " + fs(lo))], ["", "=", mh(fs(D.range))]] });
  }
  function pIQR(Q, D, o) {
    var h = Math.floor(D.N / 2), w1 = medWords(D, 0, h), w3 = medWords(D, D.N - h, h);
    var lv = D.xsF.length, half = Math.floor(lv / 2), xs = D.xsF;
    var vq1 = listMedian(xs.slice(0, half)), vq3 = listMedian(xs.slice(lv - half));
    var line1 = "Lower half: the first `" + h + "` data. `Q₁` is " + w1.pos + ".", line3 = "Upper half: the last `" + h + "` data. `Q₃` is " + w3.pos + ".";
    ask(Q, { kind: "spread", part: o.part, hl: allCols(D), prompt: "What is the inter-quartile range?", right: D.iqr,
      cands: [{ v: D.range, trap: "rangeiqr" }, { v: fsub(vq3, vq1), trap: "iqrvalues" }, { v: fsub(D.q3, D.median), trap: "halfiqr" }, { v: fsub(D.median, D.q1), trap: "halfiqr" }],
      move: runLine(D) + "<br>" + line1 + "<br>" + line3 + "<br>`Q₁ = " + fs(D.q1) + "`, `Q₃ = " + fs(D.q3) + "`, so the IQR is `" + fs(D.q3) + " − " + fs(D.q1) + " = " + fs(D.iqr) + "`.",
      so: "Inter-quartile range", row: "Inter-quartile range", ans: "The inter-quartile range" });
    Q.sol.push({ how: "Inter-quartile range = Q₃ − Q₁." });
    Q.sol.push({ p: [runLine(D), line1, line3] });
    Q.sol.push({ eqs: [["The inter-quartile range", "=", mh(fs(D.q3) + " − " + fs(D.q1))], ["", "=", mh(fs(D.iqr))]] });
  }
  function sdOf(D) { return sd3(D.sd, D.sdExact); }
  function sdIsExact(D) { var d = D.sdExact ? fdec(D.sdExact) : null; return d !== null && d === sdOf(D); }
  function varStr(D) { var d = fdec(D.vr); return d !== null && d.replace(/^0\.0*/, "").replace(".", "").length <= 4 ? d : fnum(D.vr).toPrecision(3); }
  function pSD(Q, D, o) {
    var flat = Dist(D.xs, D.xs.map(function () { return 1; }));
    ask(Q, { kind: "spread", part: o.part, hl: allCols(D), prompt: "What is the standard deviation?", acc: "sd", right: sdOf(D),
      cands: [{ v: D.sx.toPrecision(3), trap: "sample" }, { v: varStr(D), trap: "variance" }, { v: sdOf(flat), trap: "nofreq" }],
      move: "Use the calculator in SD mode.<br>Enter each value with its frequency, then read `σx`.<br>`σx = " + D.sd.toPrecision(9).replace(/0+$/, "").replace(/\.$/, "") + "`, so the standard deviation is `" + sdOf(D) + "`.",
      so: "Standard deviation", row: "Standard deviation", ans: "The standard deviation" });
    Q.sol.push({ how: "Calculator, SD mode. Enter each value and its frequency. Read σx." });
    Q.sol.push({ eqs: [["The standard deviation", sdIsExact(D) ? "=" : "≈", mh(sdOf(D))]] });
  }
  // a probability is given, with the unknown frequency (or count) in it.
  // o.cols: [{v: the true value, k: the unknown, inE: in the event}]; o.b: the column on the edge of the event;
  // o.p the probability; o.letter; o.hlE, o.hlP
  function pUnkProb(Q, o) {
    var L = o.letter, p = o.p, cols = o.cols;
    function expr(sel) { var t = cols.filter(sel).map(function (c) { return c.k ? L : String(c.v); }); return t.length ? t.join(" + ") : "0"; }
    function eq(top, bot) { return mh("{" + top + "|" + bot + "} = " + fp(p)); }
    var inE = function (c) { return c.inE; }, notE = function (c) { return !c.inE; }, all = function () { return true; };
    var bnd = function (c, i) { return cols.indexOf(c) === o.b ? !c.inE : c.inE; };
    var right = eq(expr(inE), expr(all));
    var cands = [{ html: eq(expr(inE), expr(function (c) { return !c.k; })), trap: "lefttotal" }, { html: eq(expr(bnd), expr(all)), trap: "boundary" }, { html: eq(expr(notE), expr(all)), trap: "complement" }];
    // solve: (a + ia k) / (b + k) = P/Q
    var kc = cols.filter(function (c) { return c.k; })[0], ia = kc.inE ? 1 : 0;
    var a = sumArr(cols.filter(function (c) { return c.inE && !c.k; }).map(function (c) { return c.v; })), b = sumArr(cols.filter(function (c) { return !c.k; }).map(function (c) { return c.v; }));
    var P = p.n, Qd = p.d, kv = kc.v;
    function solveFor(a1, ia1, b1) { var den = Qd * ia1 - P, num = P * b1 - Qd * a1; if (!den) return null; var r = F(num, den); return r.d === 1 && r.n > 0 ? r : null; }
    var top = ia ? (a ? a + " + " + L : L) : String(a), bot = b + " + " + L;
    function co(c, t) { return c === 1 ? t : c + t; }
    var lines = [[mh("{" + expr(inE) + "|" + expr(all) + "}"), "=", mh(fp(p))]];
    if (expr(inE) !== top || expr(all) !== bot) lines.push([mh("{" + top + "|" + bot + "}"), "=", mh(fp(p))]);
    lines.push([mh(co(Qd, ia && a ? "(" + top + ")" : top)), "=", mh(co(P, "(" + bot + ")"))]);
    if (ia) {
      if (a) lines.push([mh(Qd * a + " + " + co(Qd, L)), "=", mh(P * b + " + " + co(P, L))]);
      else lines.push([mh(co(Qd, L)), "=", mh(P * b + " + " + co(P, L))]);
      lines.push([mh(co(Qd - P, L)), "=", mh(String(P * b - Qd * a))]);
    } else {
      lines.push([mh(String(Qd * a)), "=", mh(P * b + " + " + co(P, L))]);
      lines.push([mh(co(P, L)), "=", mh(String(Qd * a - P * b))]);
    }
    lines.push([mh(L), "=", mh(String(kv))]);
    var hlAll = o.hlE.concat(o.hlP), solveText = "Solve: `" + L + " = " + kv + "`.";
    addStep(Q, { kind: "unknown", part: o.part, hl: hlAll, prompt: "Which equation gives `" + L + "`?", opts: topts(right, cands),
      move: "Probability = number in the event ÷ total.<br>The total has `" + L + "` in it.<br>" + plainEq(right) + "<br>" + solveText, right: right, so: { l: "`" + L + "`", r: mh(String(kv)) } });
    // stage 3: the values the wrong equations give
    var wrong = [{ v: F(b + kv), trap: "gavetotal" }];
    var bc = cols[o.b], s2 = bc.k ? solveFor(a, 1 - ia, b) : solveFor(a + (bc.inE ? -bc.v : bc.v), ia, b);
    if (s2) wrong.push({ v: s2, trap: "boundary" });
    var s3 = solveFor(b - a, 1 - ia, b); if (s3) wrong.push({ v: s3, trap: "complement" });
    if (ia) { var lt = F(P * b - Qd * a, Qd); if (lt.d === 1 && lt.n > 0) wrong.push({ v: lt, trap: "lefttotal" }); }
    addRow(Q, { t: "num", part: o.part, label: "`" + L + "`", acc: "val", ans: F(kv), wrong: wrong });
    Q.answers.push(PL(Q, o.part) + mh(L + " = " + kv));
    Q.sol.push({ how: "Probability = number in the event ÷ total.<br>The total has `" + L + "` in it." });
    Q.sol.push({ eqs: lines });
    // faster (optional): the group without the unknown fixes the total
    var gk = ia ? cols.filter(notE) : cols.filter(inE), gsum = sumArr(gk.map(function (c) { return c.v; })), gp = ia ? fsub(F(1), p) : p;
    Q.faster.push("The " + (ia ? "data not in the event" : "data in the event") + " have no `" + L + "`: `" + gk.map(function (c) { return c.v; }).join(" + ") + " = " + gsum + "`." +
      (ia ? " They are `1 − " + fp(p) + " = " + fp(gp) + "` of the total." : " They are `" + fp(p) + "` of the total.") +
      " So the total is `" + gsum + " ÷ " + fp(gp) + " = " + (b + kv) + "`, and `" + L + " = " + (b + kv) + " − " + b + " = " + kv + "`.");
    Q.check.push("Type `(" + (ia ? (a ? a + " + X" : "X") : String(a)) + ") ÷ (" + b + " + X)`, press CALC and enter `X = " + kv + "`.<br>It shows `" + fp(p) + "`, the probability given.");
    Q.facts.push("`" + L + " = " + kv + "`");
  }
  function plainEq(html) { return "<span class=\"hlv\">" + html + "</span>"; }

  /* ---------- The 16 question forms ---------- */
  function finish(key, real, nm, Q, stem, extra) {
    var f = FORMS[key];
    var it = { form: key, paper: f.paper, label: real ? f.paper : "Twin of " + f.paper, real: !!real, family: f.fam, nums: nm,
      stem: stem, steps: Q.steps, solution: Q.sol, rows: Q.rows, answers: Q.answers, check: Q.check, faster: Q.faster, start: START[f.fam] };
    for (var k in extra || {}) it[k] = extra[k];
    return it;
  }
  function ql(html) { return "<span class=\"qline\">" + html + "</span>"; }
  function changeStep(Q, part, hl, what, oldV, newV, acc, moveHead) {
    var dec = acc === "sd" ? oldV - newV : fsub(oldV, newV);
    var ds = acc === "sd" ? Math.abs(dec).toPrecision(3) : fs(dec), ns = acc === "sd" ? newV.toPrecision(3) : fs(newV), os = acc === "sd" ? sd3(oldV) : fs(oldV);
    var right = "It decreases by `" + ds + "`.";
    var opts = topts(mt(right), [{ html: mt("It increases by `" + ds + "`."), trap: "changedir" }, { html: mt("It does not change."), trap: "nochange" },
      { html: mt("It decreases by `" + ns + "`."), trap: "newvalue" }]);
    addStep(Q, { kind: "change", part: part, hl: hl, prompt: "What is the change in the " + what + "?", opts: opts,
      move: moveHead + "<br>Change: `" + ns + " − " + os + "`, a decrease of `" + ds + "`.", right: mt(right), so: { l: "Change", r: mt("a decrease of `" + ds + "`") } });
    Q.answers.push(PL(Q, part) + mt("The " + what + " decreases by `" + ds + "`."));
    return { dec: dec, ds: ds };
  }

  // 2014 Q4: a frequency table; the median, the mode and the standard deviation
  function b2014(nm, real) {
    var xs = range(nm.x0, nm.x0 + nm.f.length - 1), D = Dist(xs, nm.f), Q = Ctx([""]);
    var stem = ql("The table below shows the distribution of the numbers of calculators owned by some students.") +
      freqTable("Number of calculators", "Number of students", xs, nm.f) + qpart(0, "Find the median, the mode and the standard deviation of the above distribution.");
    pTotal(Q, D, { part: 0, who: "students" }); pMedian(Q, D, { part: 0 }); pMode(Q, D, { part: 0 }); pSD(Q, D, { part: 0 });
    return finish("2014", real, nm, Q, stem, { D: D });
  }
  // 2020 Q9: a frequency table; (b) one more datum joins, the change in the median
  function b2020(nm, real) {
    var xs = range(nm.x0, nm.x0 + nm.f.length - 1), D = Dist(xs, nm.f), Q = Ctx(["(a) ", "(b) "]);
    var f2 = nm.f.slice(); f2[nm.add - nm.x0]++;
    var D2 = Dist(xs, f2);
    var stem = ql("The table below shows the distribution of the numbers of subjects taken by a class of students.") +
      freqTable("Number of subjects taken", "Number of students", xs, nm.f) +
      qpart(0, "(a) Write down the mean, the median and the standard deviation of the above distribution.") +
      qpart(1, "(b) A new student now joins the class. " + hp("v", "The number of subjects taken by the new student is " + mh(nm.add) + ".") + " Find the change in the median of the distribution due to the joining of this student.");
    pTotal(Q, D, { part: 0, who: "students" }); pMean(Q, D, { part: 0 }); pMedian(Q, D, { part: 0 }); pSD(Q, D, { part: 0 });
    var w = medWords(D2, 0, D2.N);
    var head = "The frequency of `" + nm.add + "` goes up by `1`.<br>`N = " + D2.N + "`, so the new median is " + w.pos + ".<br>Running totals: `" + D2.cum.join(", ") + "`.<br>" + w.text;
    var ch = changeStep(Q, 1, ["v"], "median", D.median, D2.median, "val", head);
    addRow(Q, { t: "num", part: 1, label: "New median", acc: "val", ans: D2.median, wrong: [{ v: D.median, trap: "nochange" }] });
    addRow(Q, { t: "num", part: 1, label: "Decrease in the median", acc: "val", ans: ch.dec, wrong: [{ v: D2.median, trap: "newvalue" }] });
    Q.sol.push({ part: "(b)" });
    Q.sol.push({ how: "The frequency of `" + nm.add + "` goes up by `1`: `N = " + D2.N + "`." });
    Q.sol.push({ p: ["The new median is " + w.pos + ".", "Running totals: `" + D2.cum.join(", ") + "`."] });
    Q.sol.push({ eqs: [["The new median", "=", mh(fs(D2.median))], ["The change", "=", mh(fs(D2.median) + " − " + fs(D.median))], ["", "=", mh("−" + ch.ds)]] });
    Q.sol.push({ p: ["The median decreases by `" + ch.ds + "`."] });
    return finish("2020", real, nm, Q, stem, { D: D, D2: D2 });
  }
  // 2013 Q9: a bar chart read on its grid; (b) one datum with the largest value leaves, the change in the standard deviation
  function b2013(nm, real) {
    var xs = range(1, nm.f.length), D = Dist(xs, nm.f), Q = Ctx(["(a) ", "(b) "]), mx = Math.max.apply(null, nm.f);
    var top = (Math.floor(mx / nm.step) + 1) * nm.step, last = xs.length - 1;
    var f2 = nm.f.slice(); f2[last]--; var D2 = Dist(xs, f2), f3 = nm.f.slice(); f3[last] = 0; var D3 = Dist(xs, f3);
    var stem = ql("The bar chart below shows the distribution of the numbers of family members of the employees of company " + mh("D") + ".") +
      barSvg({ xs: xs, fv: nm.f, fl: null, step: nm.step, top: top, xlab: "Number of family members", ylab: "Number of employees",
        title: "Distribution of the numbers of family members of the employees of company D", aria: "Bar chart: " + xs.map(function (x, i) { return x + " family members, " + nm.f[i] + " employees"; }).join("; ") }) +
      qpart(0, "(a) Find the mean, the inter-quartile range and the standard deviation of the above distribution.") +
      qpart(1, "(b) An employee leaves company " + mh("D") + ". " + hp("v", "The number of family members of this employee is " + mh(xs[last]) + ".") +
        " Find the change in the standard deviation of the numbers of family members of the employees of company " + mh("D") + " due to the leaving of this employee.");
    Q.sol.push({ how: "Read each bar on the grid. The frequencies are `" + nm.f.join(", ") + "`." });
    pTotal(Q, D, { part: 0, who: "employees" }); Q.steps[0].move = "Read each bar on the grid, then add.<br>`" + nm.f.join(" + ") + " = " + D.N + "`";
    pMean(Q, D, { part: 0 }); pIQR(Q, D, { part: 0 }); pSD(Q, D, { part: 0 });
    var nsd = D2.sd.toPrecision(3);
    ask(Q, { kind: "change", part: 1, hl: ["v", "c" + last], prompt: "What is the new standard deviation?", acc: "sd", right: nsd,
      cands: [{ v: sdOf(D), trap: "nochange" }, { v: D3.sd.toPrecision(3), trap: "removeall" }, { v: D2.sx.toPrecision(3), trap: "sample" }],
      move: "One employee with `" + xs[last] + "` leaves: that frequency goes from `" + nm.f[last] + "` to `" + f2[last] + "`.<br>Calculator, SD mode, with the new frequencies: `σx ≈ " + D2.sd.toPrecision(10) + "`.",
      so: "New standard deviation", row: "New standard deviation" });
    var ch = changeStep(Q, 1, ["v"], "standard deviation", D.sd, D2.sd, "sd", "New `σx ≈ " + D2.sd.toPrecision(10) + "`, old `σx = " + D.sd.toPrecision(10).replace(/\.?0+$/, "") + "`.");
    addRow(Q, { t: "num", part: 1, label: "Decrease in the standard deviation", acc: "sd", ans: ch.ds, wrong: [{ v: nsd, trap: "newvalue" }] });
    Q.sol.push({ part: "(b)" });
    Q.sol.push({ how: "The frequency of `" + xs[last] + "` goes down by `1`. Calculator, SD mode, again." });
    Q.sol.push({ eqs: [["The new standard deviation", "≈", mh(D2.sd.toPrecision(10))], ["The change", "≈", mh(D2.sd.toPrecision(10) + " − " + sdOf(D))], ["", "≈", mh("−" + ch.ds)]] });
    Q.sol.push({ p: ["The standard deviation decreases by about `" + ch.ds + "`."] });
    return finish("2013", real, nm, Q, stem, { D: D, D2: D2 });
  }
  // 2019 Q8: a pie chart, one angle missing; mode, mean, a probability
  function b2019(nm, real) {
    var xs = nm.xs, A = nm.ang, Q = Ctx(["(a) ", "(b) ", "(c) "]);
    var D = Dist(xs, A.concat([90]));
    var secs = [{ a0: 0, a1: 90, label: String(xs[3]), right: true }, { a0: 90, a1: 90 + A[0], label: String(xs[0]), ang: A[0] + "°" },
      { a0: 90 + A[0], a1: 90 + A[0] + A[1], label: String(xs[1]), ang: A[1] + "°" }, { a0: 90 + A[0] + A[1], a1: 360, label: String(xs[2]) }];
    var stem = ql("The pie chart below shows the distribution of the numbers of rings owned by the girls in a group.") +
      pieSvg({ secs: secs, title: "Distribution of the numbers of rings owned by the girls in the group", aria: "Pie chart: " + xs[3] + " rings, right angle; " + xs[0] + " rings, " + A[0] + "°; " + xs[1] + " rings, " + A[1] + "°; " + xs[2] + " rings, angle not shown" }) +
      qpart(0, "(a) Write down the mode of the distribution.") + qpart(1, "(b) Find the mean of the distribution.") +
      qpart(2, "(c) If a girl is randomly selected from the group, find the probability that the selected girl owns " + hp("e", "more than " + mh(xs[1]) + " rings") + ".");
    // the universal start: the frequency table, with the angles as the frequencies
    var others = 90 + A[0] + A[1];
    ask(Q, { kind: "read", part: null, hl: ["s0", "s1", "s2", "s3"], prompt: "What is the angle for " + xs[2] + " rings?", acc: "deg", right: F(A[2]),
      cands: [{ v: F(360 - A[0] - A[1]), trap: "rightangle" }, { v: F(others), trap: "addangles" }, { v: F(90), trap: "wrongsector" }],
      move: "The right-angle mark is `90°`.<br>`360° − 90° − " + A[0] + "° − " + A[1] + "° = " + A[2] + "°`", so: "Angle for " + xs[2], row: "Angle for " + xs[2] + " rings" });
    Q.rows[Q.rows.length - 1].unit = "°";
    Q.sol.push({ how: "The frequency table: use the angles. The right-angle mark is 90°." });
    Q.sol.push({ eqs: [["The angle for " + mh(xs[2]), "=", mh("360° − 90° − " + A[0] + "° − " + A[1] + "°")], ["", "=", mh(A[2] + "°")]] });
    Q.sol.push({ part: "(a)" }); pMode(Q, D, { part: 0, angles: true });
    Q.sol.push({ part: "(b)" }); pMean(Q, D, { part: 1, angles: true });
    Q.sol.push({ part: "(c)" });
    var ev = A[2] + 90, bd = A[1] + A[2] + 90, pr = F(ev, 360);
    ask(Q, { kind: "prob", part: 2, hl: ["e", "s2", "s0"], prompt: "What is the probability?", acc: "prob", right: pr,
      cands: [{ v: F(bd, 360), trap: "boundary" }, { v: F(A[0] + A[1], 360), trap: "complement" }, { v: F(2, 4), trap: "countvalues" }],
      move: "Probability = angle ÷ 360°.<br>More than `" + xs[1] + "`: the sectors for `" + xs[2] + "` and `" + xs[3] + "`.<br>`{" + A[2] + " + 90|360} = " + fp(pr) + "`",
      so: "Probability", row: "Probability", ans: "The probability" });
    Q.sol.push({ how: "Probability = angle ÷ 360°. More than `" + xs[1] + "`: `" + xs[2] + "` and `" + xs[3] + "`." });
    Q.sol.push({ eqs: [["The probability", "=", mh("{" + A[2] + " + 90|360}")], ["", "=", mh(fp(pr))]] });
    return finish("2019", real, nm, Q, stem, { D: D });
  }
  // 2015 Q3: one card from each of two bags; the probability of a sum less than t
  function b2015(nm, real) {
    var A = nm.A, B = nm.B, t = nm.t, Q = Ctx([""]), tot = A.length * B.length;
    var cnt = 0, le = 0, ge = 0, sums = {};
    A.forEach(function (a) { B.forEach(function (b) { if (a + b < t) { cnt++; sums[a + b] = 1; } if (a + b <= t) le++; if (a + b >= t) ge++; }); });
    var stem = ql(hp("a", "Bag " + mh("A") + " contains " + A.length + " cards numbered " + mh(A.slice(0, -1).join(", ")) + " and " + mh(A[A.length - 1])) + " respectively while " +
      hp("b", "bag " + mh("B") + " contains " + B.length + " cards numbered " + mh(B.slice(0, -1).join(", ")) + " and " + mh(B[B.length - 1])) + " respectively.") +
      qpart(0, "If one card is randomly drawn from each bag, find the probability that " + hp("e", "the sum of the two numbers drawn is less than " + mh(t)) + ".");
    var words = { 4: "four", 5: "five", 6: "six", 3: "three" };
    stem = stem.replace(A.length + " cards", words[A.length] + " cards").replace(B.length + " cards", words[B.length] + " cards");
    ask(Q, { kind: "read", part: 0, hl: ["a", "b"], prompt: "How many equally likely outcomes are there?", right: F(tot),
      cands: [{ v: F(A.length + B.length), trap: "addoutcomes" }, { v: F(A.length), trap: "onebag" }, { v: F(B.length), trap: "onebag" }],
      move: "Make a table: each card of bag `A` with each card of bag `B`.<br>`" + A.length + " × " + B.length + " = " + tot + "` outcomes", so: "Outcomes", row: "Number of outcomes" });
    ask(Q, { kind: "prob", part: 0, hl: ["e"], prompt: "How many outcomes have a sum less than " + t + "?", right: F(cnt),
      cands: [{ v: F(le), trap: "boundary" }, { v: F(ge), trap: "complement" }, { v: F(Object.keys(sums).length), trap: "distinctsums" }],
      move: "Count the sums less than `" + t + "` in the table.<br>There are `" + cnt + "`.", so: "Sum less than " + t, row: "Outcomes with a sum less than " + t });
    var pr = F(cnt, tot);
    ask(Q, { kind: "prob", part: 0, hl: ["e"], prompt: "What is the probability?", acc: "prob", right: pr,
      cands: [{ v: F(cnt, A.length + B.length), trap: "addoutcomes" }, { v: F(le, tot), trap: "boundary" }, { v: F(ge, tot), trap: "complement" }],
      move: "Probability = favourable outcomes ÷ all outcomes.<br>`{" + cnt + "|" + tot + "} = " + fp(pr) + "`", so: "Probability", row: "Probability", ans: "The probability" });
    var tb = "<table class=\"dt v ot\"><tr><th>+</th>" + B.map(function (b) { return "<th>" + mh(b) + "</th>"; }).join("") + "</tr>" + A.map(function (a) {
      return "<tr><th>" + mh(a) + "</th>" + B.map(function (b) { return "<td" + (a + b < t ? " class=\"in\"" : "") + ">" + mh(a + b) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table>";
    Q.sol.push({ how: "Two draws: make a table of all the outcomes (sums)." });
    Q.sol.push({ html: tb });
    Q.sol.push({ p: ["`" + cnt + "` of the `" + tot + "` sums are less than `" + t + "` (boxed)."] });
    Q.sol.push({ eqs: [["The probability", "=", mh("{" + cnt + "|" + tot + "}")], ["", "=", mh(fp(pr))]] });
    Q.check.push("Count the other way: `" + (tot - cnt) + "` sums are `" + t + "` or more, and `" + cnt + " + " + (tot - cnt) + " = " + tot + "`.");
    return finish("2015", real, nm, Q, stem, {});
  }

  // a probability is given in a table or a labelled bar chart (2021 Q9, 2024 Q9, Mock 1 Q9)
  var PGCFG = {
    "2024": { what: "keys owned by a group of housewives", hx: "Number of keys", hf: "Number of housewives", who: "housewives", ev: "gt",
      sentence: function (c, p) { return "If a housewife is randomly selected from the group, then the probability that " + hp("p", "she owns more than " + mh(c) + " keys is " + mh(fp(p))) + "."; },
      ask: "(b) Write down the mean, the mode and the median of the distribution.", parts: ["mean", "mode", "median"] },
    "Mock": { what: "books read by a group of students in a month", hx: "Number of books", hf: "Number of students", who: "students", ev: "ge",
      sentence: function (c, p) { return "If a student is randomly selected from the group, then the probability that the selected student " + hp("p", "reads at least " + mh(c) + " books in the month is " + mh(fp(p))) + "."; },
      ask: "(b) Write down the median, the mode and the standard deviation of the distribution.", parts: ["median", "mode", "sd"] },
    "2021": { what: "books read by a group of students in a year", hx: "Number of books read", hf: "Number of students", who: "students", ev: "lt", bar: true,
      sentence: function (c, p) { return "If a student is randomly selected from the group, then the probability that the selected student " + hp("p", "reads fewer than " + mh(c) + " books in the year is " + mh(fp(p))) + "."; },
      ask: "(b) Write down the range, the inter-quartile range and the standard deviation of the distribution.", parts: ["range", "iqr", "sd"] }
  };
  function inEv(ev, x, c) { return ev === "gt" ? x > c : ev === "lt" ? x < c : x >= c; }
  function bPG(key, nm, real) {
    var cf = PGCFG[key], xs = range(nm.x0, nm.x0 + nm.f.length - 1), D = Dist(xs, nm.f), Q = Ctx(["(a) ", "(b) "]);
    var fl = nm.f.map(function (f, i) { return i === nm.ku ? "k" : String(f); });
    var disp = cf.bar ? barSvg({ xs: xs, fv: nm.f, fl: fl, step: 0, top: Math.max.apply(null, nm.f) * 1.15, xlab: "Number of books read", ylab: "Number of students",
      title: "Distribution of the numbers of books read by the group of students in the year", aria: "Bar chart: " + xs.map(function (x, i) { return x + " books, " + fl[i] + " students"; }).join("; ") })
      : freqTable(cf.hx, cf.hf, xs, fl);
    var p = F(sumArr(nm.f.filter(function (f, i) { return inEv(cf.ev, xs[i], nm.cut); })), D.N);
    var stem = ql("The " + (cf.bar ? "bar chart" : "table") + " below shows the distribution of the numbers of " + cf.what + ".") + disp + ql(cf.sentence(nm.cut, p)) +
      qpart(0, "(a) Find " + mh("k") + ".") + qpart(1, cf.ask);
    var cols = nm.f.map(function (f, i) { return { v: f, k: i === nm.ku, inE: inEv(cf.ev, xs[i], nm.cut) }; });
    var hlE = cols.map(function (c, i) { return c.inE ? "c" + i : null; }).filter(Boolean);
    Q.sol.push({ part: "(a)" });
    pUnkProb(Q, { part: 0, cols: cols, b: xs.indexOf(nm.cut), p: p, letter: "k", hlE: hlE, hlP: ["p"] });
    Q.sol.push({ part: "(b)" });
    Q.sol.push({ how: "Now the table is complete: `k = " + nm.f[nm.ku] + "`, `N = " + D.N + "`." });
    cf.parts.forEach(function (w) {
      if (w === "mean") pMean(Q, D, { part: 1 }); else if (w === "mode") pMode(Q, D, { part: 1 }); else if (w === "median") pMedian(Q, D, { part: 1 });
      else if (w === "range") pRange(Q, D, { part: 1 }); else if (w === "iqr") pIQR(Q, D, { part: 1 }); else pSD(Q, D, { part: 1 });
    });
    return finish(key, real, nm, Q, stem, { D: D, p: p });
  }
  // 2018 Q4: balls of three colours, one number unknown; the probability of one colour is given
  function b2018(nm, real) {
    var Q = Ctx([""]), T = nm.n + nm.b + nm.r, p = F(nm.r, T), P = p.n, Qd = p.d;
    var stem = ql("A box contains " + hp("c", mh("n") + " white balls, " + mh(nm.b) + " black balls and " + mh(nm.r) + " red balls") + ". If a ball is randomly drawn from the box, then " +
      hp("p", "the probability of drawing a red ball is " + mh(fp(p))) + ".") + qpart(0, "Find the value of " + mh("n") + ".");
    function eq(t, b) { return mh("{" + t + "|" + b + "} = " + fp(p)); }
    var right = eq(nm.r, "n + " + nm.b + " + " + nm.r);
    var opts = topts(right, [{ html: eq(nm.r, "n + " + nm.b), trap: "lefttotal" }, { html: eq(nm.r, "n"), trap: "ntotal" }, { html: eq("n + " + nm.b, "n + " + nm.b + " + " + nm.r), trap: "complement" }]);
    var s = nm.b + nm.r;
    addStep(Q, { kind: "unknown", part: 0, hl: ["c", "p"], prompt: "Which equation gives `n`?", opts: opts,
      move: "Probability = number in the event ÷ total.<br>The total has `n` in it.<br>" + plainEq(right) + "<br>Solve: `n = " + nm.n + "`.", right: right, so: { l: "`n`", r: mh(String(nm.n)) } });
    function co(c, t) { return c === 1 ? t : c + t; }
    Q.sol.push({ how: "Probability = number in the event ÷ total.<br>The total has `n` in it." });
    Q.sol.push({ eqs: [[mh("{" + nm.r + "|n + " + nm.b + " + " + nm.r + "}"), "=", mh(fp(p))], [mh(co(Qd, "(" + nm.r + ")")), "=", mh(co(P, "(n + " + s + ")"))],
      [mh(String(Qd * nm.r)), "=", mh(co(P, "n") + " + " + P * s)], [mh(co(P, "n")), "=", mh(String(Qd * nm.r - P * s))], [mh("n"), "=", mh(String(nm.n))]] });
    var w = [{ v: F(T), trap: "gavetotal" }], lt = F(Qd * nm.r - P * nm.b, P); if (lt.d === 1 && lt.n > 0) w.push({ v: lt, trap: "lefttotal" });
    var nt = F(Qd * nm.r, P); if (nt.d === 1) w.push({ v: nt, trap: "ntotal" });
    addRow(Q, { t: "num", part: 0, label: "`n`", acc: "val", ans: F(nm.n), wrong: w });
    Q.answers.push(mh("n = " + nm.n));
    Q.faster.push("The red balls have no `n`: they are `" + fp(p) + "` of the total. So the total is `" + nm.r + " ÷ " + fp(p) + " = " + T + "`, and `n = " + T + " − " + s + " = " + nm.n + "`.");
    Q.check.push("Type `" + nm.r + " ÷ (X + " + nm.b + " + " + nm.r + ")`, press CALC and enter `X = " + nm.n + "`.<br>It shows `" + fp(p) + "`, the probability given.");
    return finish("2018", real, nm, Q, stem, { p: p });
  }
  // 2017 Q7: a pie chart of seasons; the probability of spring gives x; the number born in winter gives the total
  function b2017(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), x = nm.x, s = nm.s, w = 360 - 90 - x - s, p = F(x, 360), n0 = nm.c * 360 / w;
    var secs = [{ a0: 90, a1: 180, label: "Autumn", right: true }, { a0: 180, a1: 180 + w, label: "Winter" }, { a0: 180 + w, a1: 180 + w + x, label: "Spring", ang: "x" },
      { a0: 180 + w + x, a1: 450, label: "Summer", ang: s + "°" }];
    var stem = ql("The pie chart below shows the distribution of the seasons of birth of the students in a school.") +
      pieSvg({ secs: secs, title: "Distribution of the seasons of birth of the students in the school", aria: "Pie chart: autumn, right angle; winter, angle not shown; spring, angle x; summer, " + s + "°" }) +
      ql("If a student is randomly selected from the school, then " + hp("p", "the probability that the selected student was born in spring is " + mh(fp(p))) + ".") +
      qpart(0, "(a) Find " + mh("x") + ".") + qpart(1, "(b) In the school, " + hp("c", "there are " + mh(nm.c) + " students born in winter") + ". Find the number of students in the school.");
    function eq(t, b) { return mh("{" + t + "|" + b + "} = " + fp(p)); }
    var right = eq("x", "360°");
    var opts = topts(right, [{ html: eq("x", "100"), trap: "percent" }, { html: eq("360°", "x"), trap: "inverse" }, { html: eq((270 - s) + "° − x", "360°"), trap: "complement" }]);
    addStep(Q, { kind: "unknown", part: 0, hl: ["s2", "p"], prompt: "Which equation gives `x`?", opts: opts,
      move: "Probability = angle ÷ 360°.<br>" + plainEq(right) + "<br>`x = " + x + "°`", right: right, so: { l: "`x`", r: mh(x + "°") } });
    addRow(Q, { t: "num", part: 0, label: "`x`", unit: "°", acc: "val", ans: F(x), wrong: [{ v: F(100 * p.n, p.d), trap: "percent" }] });
    Q.answers.push("(a) " + mh("x = " + x + "°"));
    Q.sol.push({ part: "(a)" }); Q.sol.push({ how: "Probability = angle ÷ 360°." });
    Q.sol.push({ eqs: [[mh("{x|360°}"), "=", mh(fp(p))], [mh("x"), "=", mh(x + "°")]] });
    Q.facts.push("`x = " + x + "°`");
    ask(Q, { kind: "read", part: 1, hl: ["s0", "s2", "s3"], prompt: "What is the angle for winter?", acc: "deg", right: F(w),
      cands: [{ v: F(360 - x - s), trap: "rightangle" }, { v: F(270 - s), trap: "sector" }, { v: F(90 + x + s), trap: "addangles" }],
      move: "The right-angle mark is `90°`.<br>`360° − 90° − " + s + "° − " + x + "° = " + w + "°`", so: "Winter's angle", row: "Angle for winter" });
    Q.rows[Q.rows.length - 1].unit = "°";
    ask(Q, { kind: "unknown", part: 1, hl: ["c", "s1"], prompt: "How many students are in the school?", right: F(n0),
      cands: [{ v: F(nm.c * w, 360), trap: "inverse" }, { v: F(nm.c * 360, 90), trap: "wrongsector" }, { v: F(nm.c * 360, x), trap: "wrongsector" }],
      move: "Let `n` be the number of students in the school.<br>Students ÷ angle is the same for every sector.<br>`{n|360} = {" + nm.c + "|" + w + "}`, so `n = " + n0 + "`.",
      so: "Students", row: "Number of students", ans: "The number of students" });
    Q.sol.push({ part: "(b)" }); Q.sol.push({ how: "Winter's angle: the right-angle mark is 90°." });
    Q.sol.push({ eqs: [["Winter's angle", "=", mh("360° − 90° − " + s + "° − " + x + "°")], ["", "=", mh(w + "°")]] });
    Q.sol.push({ how: "Let `n` be the number of students in the school.<br>Students ÷ angle is the same for every sector." });
    Q.sol.push({ eqs: [[mh("{n|360}"), "=", mh("{" + nm.c + "|" + w + "}")], [mh("n"), "=", mh(String(n0))]] });
    Q.check.push("Type `" + nm.c + " × 360 ÷ " + w + "`: it shows `" + n0 + "`.<br>Then `" + n0 + " × " + fp(p) + " = " + (n0 * p.n / p.d) + "` students were born in spring, a whole number.");
    return finish("2017", real, nm, Q, stem, { p: p });
  }

  // grouped data with a cumulative frequency table: 2016 Q9, 2022 Q9, 2026 Q9
  function cfRows(f) { var c = 0; return f.map(function (v) { c += v; return c; }); }
  function cumStep(Q, o) {
    ask(Q, { kind: "cum", part: o.part, hl: o.hl, prompt: "What is `" + o.L + "`?", right: F(o.v), cands: o.cands, move: o.move, so: "`" + o.L + "`", row: "`" + o.L + "`" });
    Q.sol.push({ eqs: [[mh(o.L), "=", mh(o.work)], ["", "=", mh(String(o.v))]] });
    Q.answers.push(PL(Q, o.part) + mh(o.L + " = " + o.v));
    Q.facts.push("`" + o.L + " = " + o.v + "`");
  }
  function b2016(nm, real) {
    var f = nm.f, C = cfRows(f), Q = Ctx(["(a) ", "(b) "]), lo = [0.1, 0.4, 0.7, 1.0, 1.3, 1.6];
    var classes = lo.map(function (l) { return n(l) + " − " + n(r1(l + 0.2)); }), bounds = lo.map(function (l) { return n(r1(l + 0.25 * 1 + 0.05 * 0) === 0 ? 0 : (Math.round((l + 0.25) * 100) / 100)); });
    bounds = ["0.35", "0.65", "0.95", "1.25", "1.55", "1.85"];
    var fl = ["a", f[1], "b", "c", f[4], f[5]], cfl = [C[0], "x", C[2], "y", C[4], "z"];
    var stem = ql("The frequency distribution table and the cumulative frequency distribution table below show the distribution of the heights of the plants in a garden.") +
      groupTables("Height (m)", "Height less than (m)", classes, fl, bounds, cfl) +
      qpart(0, "(a) Find " + mh("x") + ", " + mh("y") + " and " + mh("z") + ".") +
      qpart(1, "(b) If a plant is randomly selected from the garden, find the probability that " + hp("e", "the height of the selected plant is less than " + mh("1.25 m") + " but not less than " + mh("0.65 m")) + ".");
    stem = stem.replace(mh("1.25 m"), mh("1.25") + " m").replace(mh("0.65 m"), mh("0.65") + " m");
    Q.sol.push({ part: "(a)" }); Q.sol.push({ how: "Cumulative frequency = the one before + this frequency." });
    cumStep(Q, { part: 0, L: "x", v: C[1], hl: ["q0", "r1", "q1"], work: C[0] + " + " + f[1],
      cands: [{ v: F(f[1]), trap: "cfisf" }, { v: F(C[2] - f[1]), trap: "cfrow" }, { v: F(C[0]), trap: "cfrow" }, { v: F(C[0] * f[1]), trap: "cfadd" }],
      move: "Cumulative frequency = the one before + this frequency.<br>`x = " + C[0] + " + " + f[1] + " = " + C[1] + "`" });
    cumStep(Q, { part: 0, L: "y", v: C[3], hl: ["q3", "r4", "q4"], work: C[4] + " − " + f[4],
      cands: [{ v: F(C[4] + f[4]), trap: "cfadd" }, { v: F(f[4]), trap: "cfisf" }, { v: F(C[2] + f[4]), trap: "cfrow" }],
      move: "`" + C[4] + "` is `y` + this class's frequency `" + f[4] + "`.<br>`y = " + C[4] + " − " + f[4] + " = " + C[3] + "`" });
    cumStep(Q, { part: 0, L: "z", v: C[5], hl: ["q4", "r5", "q5"], work: C[4] + " + " + f[5],
      cands: [{ v: F(f[5]), trap: "cfisf" }, { v: F(C[4] - f[5]), trap: "cfadd" }, { v: F(C[4]), trap: "cfrow" }],
      move: "`z = " + C[4] + " + " + f[5] + " = " + C[5] + "`, the total." });
    Q.sol.push({ part: "(b)" });
    var pr = F(C[3] - C[1], C[5]);
    ask(Q, { kind: "prob", part: 1, hl: ["e", "q1", "q3"], prompt: "What is the probability?", acc: "prob", right: pr,
      cands: [{ v: F(C[3] - C[0], C[5]), trap: "cfrow" }, { v: F(C[3], C[5]), trap: "cfone" }, { v: F(C[4] - C[1], C[5]), trap: "cfrow" }, { v: F(C[2] - C[1], C[5]), trap: "cfrow" }],
      move: "Less than `1.25`: `y = " + C[3] + "`. Less than `0.65`: `x = " + C[1] + "`.<br>From `0.65` up to `1.25`: `" + C[3] + " − " + C[1] + " = " + (C[3] - C[1]) + "` plants.<br>`{" + (C[3] - C[1]) + "|" + C[5] + "} = " + fp(pr) + "`",
      so: "Probability", row: "Probability", ans: "The probability" });
    Q.sol.push({ how: "Less than `1.25` m but not less than `0.65` m. That is `y − x` plants." });
    Q.sol.push({ eqs: [["The probability", "=", mh("{" + C[3] + " − " + C[1] + "|" + C[5] + "}")], ["", "=", mh(fp(pr))]] });
    Q.check.push("Add the middle frequencies instead: `b + c = " + f[2] + " + " + f[3] + " = " + (f[2] + f[3]) + "`, the same as `y − x`.");
    return finish("2016", real, nm, Q, stem, {});
  }
  function b2022(nm, real) {
    var f = nm.f, C = cfRows(f), N = C[3], Q = Ctx(["(a) ", "(b) ", "(c) "]), lo = [10, 15, 20, 25];
    var classes = lo.map(function (l) { return l + " − " + (l + 4); }), bounds = lo.map(function (l) { return n(l + 4.5); });
    var marks = lo.map(function (l) { return l + 2; }), D = Dist(marks, f);
    var stem = ql("The frequency distribution table and the cumulative frequency distribution table below show the distribution of the times taken to complete a " + mh("3") + " km race by a group of students.") +
      groupTables("Time taken (minutes)", "Time taken less than (minutes)", classes, ["a", f[1], "b", f[3]], bounds, [C[0], "x", "y", N]) +
      qpart(0, "(a) Write down the value of " + mh("x") + ".") + qpart(1, "(b) Find the mean of the distribution.") +
      qpart(2, "(c) Find the probability that " + hp("e", "the time taken to complete the " + mh("3") + " km race by a randomly selected student from the group is less than " + mh("19.5") + " minutes") + ".");
    Q.sol.push({ part: "(a)" });
    cumStep(Q, { part: 0, L: "x", v: C[1], hl: ["q0", "r1", "q1"], work: C[0] + " + " + f[1],
      cands: [{ v: F(f[1]), trap: "cfisf" }, { v: F(C[0]), trap: "cfrow" }, { v: F(N - C[0]), trap: "cfrow" }],
      move: "Cumulative frequency = the one before + this frequency.<br>`x = " + C[0] + " + " + f[1] + " = " + C[1] + "`" });
    Q.sol.push({ part: "(b)" });
    Q.sol.push({ how: "`a = " + C[0] + "`, the first cumulative frequency. `y = " + N + " − " + f[3] + " = " + C[2] + "`." });
    cumStep(Q, { part: 1, L: "b", v: f[2], hl: ["q1", "q2", "q3", "r3"], work: C[2] + " − " + C[1],
      cands: [{ v: F(C[2]), trap: "cfisf" }, { v: F(N - f[1] - f[3]), trap: "column" }, { v: F(C[2] - C[0]), trap: "cfrow" }],
      move: "`y = " + N + " − " + f[3] + " = " + C[2] + "`.<br>`b = y − x = " + C[2] + " − " + C[1] + " = " + f[2] + "`" });
    var lowD = Dist(lo, f), upD = Dist(lo.map(function (l) { return l + 4; }), f);
    pMean(Q, D, { part: 1, hl: ["r0", "r1", "r2", "r3"], xsShow: marks.map(String), pre: "`a = " + C[0] + "`, `b = " + f[2] + "`. Class marks: `" + marks.join(", ") + "`.",
      extra: [{ v: lowD.mean, trap: "classmark" }, { v: upD.mean, trap: "classmark" }] });
    Q.sol.push({ part: "(c)" });
    var pr = F(C[1], N);
    ask(Q, { kind: "prob", part: 2, hl: ["e", "q1"], prompt: "What is the probability?", acc: "prob", right: pr,
      cands: [{ v: F(f[1], N), trap: "cfisf" }, { v: F(N - C[1], N), trap: "complement" }, { v: F(C[2], N), trap: "cfrow" }],
      move: "Less than `19.5` minutes: the cumulative frequency `x = " + C[1] + "`.<br>`{" + C[1] + "|" + N + "} = " + fp(pr) + "`", so: "Probability", row: "Probability", ans: "The probability" });
    Q.sol.push({ eqs: [["The probability", "=", mh("{" + C[1] + "|" + N + "}")], ["", "=", mh(fp(pr))]] });
    return finish("2022", real, nm, Q, stem, { D: D });
  }
  function b2026(nm, real) {
    var f = nm.f, C = cfRows(f), N = C[4], Q = Ctx(["(a) ", "(b) "]), lo = [91, 101, 111, 121, 131];
    var classes = lo.map(function (l) { return l + " − " + (l + 9); }), bounds = lo.map(function (l) { return n(l + 9.5); });
    var marks = lo.map(function (l) { return n(l + 4.5); }), D = Dist(marks, f);
    var stem = ql("The frequency distribution table and the cumulative frequency distribution table below show the distribution of " + hp("n", "the weights of " + mh(N) + " apples") + ".") +
      groupTables("Weight (grams)", "Weight less than (grams)", classes, [f[0], "a", f[2], f[3], "h"], bounds, [C[0], C[1], C[2], "b", "k"]) +
      qpart(0, "(a) Find " + mh("a") + " and " + mh("b") + ".") + qpart(1, "(b) Find the mean of the distribution.");
    Q.sol.push({ part: "(a)" });
    cumStep(Q, { part: 0, L: "a", v: f[1], hl: ["q0", "q1", "r1"], work: C[1] + " − " + C[0],
      cands: [{ v: F(C[1]), trap: "cfisf" }, { v: F(C[1] + C[0]), trap: "cfadd" }, { v: F(C[0]), trap: "cfrow" }],
      move: "Frequency = this cumulative frequency − the one before.<br>`a = " + C[1] + " − " + C[0] + " = " + f[1] + "`" });
    cumStep(Q, { part: 0, L: "b", v: C[3], hl: ["q2", "r3", "q3"], work: C[2] + " + " + f[3],
      cands: [{ v: F(f[3]), trap: "cfisf" }, { v: F(C[2] - f[3]), trap: "cfadd" }, { v: F(C[2] + f[2]), trap: "cfrow" }],
      move: "Cumulative frequency = the one before + this frequency.<br>`b = " + C[2] + " + " + f[3] + " = " + C[3] + "`" });
    Q.sol.push({ part: "(b)" });
    cumStep(Q, { part: 1, L: "h", v: f[4], hl: ["n", "q3", "r4"], work: N + " − " + C[3],
      cands: [{ v: F(C[3]), trap: "cfisf" }, { v: F(N + C[3]), trap: "cfadd" }, { v: F(N), trap: "cfisf" }],
      move: "There are `" + N + "` apples, so `k = " + N + "`.<br>`h = " + N + " − " + C[3] + " = " + f[4] + "`" });
    var lowD = Dist(lo, f), upD = Dist(lo.map(function (l) { return l + 9; }), f);
    pMean(Q, D, { part: 1, hl: ["r0", "r1", "r2", "r3", "r4"], xsShow: marks, pre: "Class marks: `" + marks.join(", ") + "`.",
      extra: [{ v: lowD.mean, trap: "classmark" }, { v: upD.mean, trap: "classmark" }] });
    return finish("2026", real, nm, Q, stem, { D: D });
  }
  // 2012 Q7: a box-and-whisker diagram with two unknown ends; a claim after training
  function b2012(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), v = [nm.mn, nm.q1, nm.md, nm.q3, nm.mx].map(toF), I = fsub(v[3], v[1]), R = fsub(v[4], v[0]), nl = fsub(v[4], toF(nm.d));
    var S = function (x) { return fs(x); };
    var stem = ql("The box-and-whisker diagram below shows the distribution of the times taken by a large group of students of an athletic club to finish a " + mh("100") + " m race:") +
      boxSvg({ v: v.map(fnum), lab: ["a", S(v[1]), S(v[2]), "b", S(v[4])], unit: "Time (s)", aria: "Box-and-whisker diagram: smallest a, lower quartile " + S(v[1]) + ", median " + S(v[2]) + ", upper quartile b, largest " + S(v[4]) }) +
      ql(hp("g", "The inter-quartile range and the range of the distribution are " + mh(S(I)) + " s and " + mh(S(R)) + " s respectively") + ".") +
      qpart(0, "(a) Find " + mh("a") + " and " + mh("b") + ".") +
      qpart(1, "(b) The students join a training program. It is found that " + hp("d", "the longest time taken by the students to finish a " + mh("100") + " m race after the training is " + mh(nm.d) + " s less than that before the training") +
        ". The trainer claims that " + hp("k", "at least " + mh("25%") + " of the students show improvement") + " in the time taken to finish a " + mh("100") + " m race after the training. Do you agree? Explain your answer.");
    function eqo(L, a, op, b) { var r = op === "+" ? fadd(toF(a), toF(b)) : fsub(toF(a), toF(b)); return mh(L + " = " + S(toF(a)) + " " + (op === "+" ? "+" : "−") + " " + S(toF(b)) + " = " + S(r)); }
    var ra = eqo("a", v[4], "-", R);
    addStep(Q, { kind: "unknown", part: 0, hl: ["g", "b0", "b4"], prompt: "How do you find `a`?",
      opts: topts(ra, [{ html: eqo("a", v[4], "-", I), trap: "rangeiqr" }, { html: eqo("a", v[1], "-", R), trap: "wrongend" }, { html: eqo("a", v[1], "-", I), trap: "rangeiqr" }]),
      move: "`a` is the smallest time. Range = largest − smallest.<br>" + plainEq(ra), right: ra, so: { l: "`a`", r: mh(S(v[0])) } });
    var rb = eqo("b", v[1], "+", I);
    addStep(Q, { kind: "unknown", part: 0, hl: ["g", "b1", "b3"], prompt: "How do you find `b`?",
      opts: topts(rb, [{ html: eqo("b", v[2], "+", I), trap: "halfiqr" }, { html: eqo("b", v[4], "-", I), trap: "wrongend" }, { html: eqo("b", v[1], "+", R), trap: "rangeiqr" }]),
      move: "`b` is the upper quartile. IQR `= Q₃ − Q₁`.<br>" + plainEq(rb), right: rb, so: { l: "`b`", r: mh(S(v[3])) } });
    addRow(Q, { t: "num", part: 0, label: "`a`", acc: "val", ans: v[0], wrong: [{ v: fsub(v[4], I), trap: "rangeiqr" }, { v: fsub(v[1], R), trap: "wrongend" }] });
    addRow(Q, { t: "num", part: 0, label: "`b`", acc: "val", ans: v[3], wrong: [{ v: fadd(v[2], I), trap: "halfiqr" }, { v: fsub(v[4], I), trap: "wrongend" }] });
    Q.answers.push("(a) " + mh("a = " + S(v[0])) + ", " + mh("b = " + S(v[3])));
    Q.sol.push({ part: "(a)" }); Q.sol.push({ how: "Range = largest − smallest; IQR = Q₃ − Q₁." });
    Q.sol.push({ eqs: [[mh("a"), "=", mh(S(v[4]) + " − " + S(R))], ["", "=", mh(S(v[0]))], [mh("b"), "=", mh(S(v[1]) + " + " + S(I))], ["", "=", mh(S(v[3]))]] });
    Q.facts.push("`a = " + S(v[0]) + "`, `b = " + S(v[3]) + "`");
    ask(Q, { kind: "change", part: 1, hl: ["d", "b4"], prompt: "What is the longest time after the training?", right: nl,
      cands: [{ v: fadd(v[4], toF(nm.d)), trap: "changedir" }, { v: fsub(v[3], toF(nm.d)), trap: "compare" }, { v: toF(nm.d), trap: "newvalue" }],
      move: "`" + S(v[4]) + " − " + nm.d + " = " + S(nl) + "` s", so: "New longest time", row: "New longest time" });
    Q.rows[Q.rows.length - 1].unit = "s";
    function dc(a, op, b, tail) { return mt("`" + S(a) + " " + op + " " + S(b) + "`" + tail); }
    var rd = dc(nl, "<", v[3], ", the upper quartile, so I agree.");
    addStep(Q, { kind: "change", part: 1, hl: ["k", "b3"], prompt: "Do you agree?",
      opts: topts(rd, [{ html: dc(nl, "<", v[3], ", the upper quartile, so I disagree."), trap: "decide" }, { html: dc(nl, ">", v[2], ", the median, so I disagree."), trap: "compare" },
        { html: dc(nl, "<", v[4], ", the old longest time, so I agree."), trap: "compare" }]),
      move: "At least `25%` of the times were at or above `Q₃ = " + S(v[3]) + "` s.<br>Now every time is at most `" + S(nl) + "` s, below `Q₃`.<br>So all of them improved: I agree.", right: rd, so: null });
    addRow(Q, { t: "verdict", part: 1, label: "So", ans: "yes", yes: "I agree", no: "I disagree" });
    Q.answers.push("(b) " + mt("`" + S(nl) + " < " + S(v[3]) + "`, so the claim is agreed."));
    Q.sol.push({ part: "(b)" }); Q.sol.push({ eqs: [["The new longest time", "=", mh(S(v[4]) + " − " + nm.d)], ["", "=", mh(S(nl)) + " s"]] });
    Q.sol.push({ how: "Compare it with the upper quartile: at least 25% of the times were at or above Q₃." });
    Q.sol.push({ p: ["`" + S(nl) + " < " + S(v[3]) + "`, the upper quartile before the training.", "So at least `25%` of the students improved.", "Thus, I agree with the claim."] });
    return finish("2012", real, nm, Q, stem, { I: I, R: R });
  }
  // 2023 Q9: a stem-and-leaf diagram with one unknown leaf; the range is given
  function b2023(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), rows = nm.rows, a = rows[0][0], data = [];
    rows.forEach(function (r, i) { r.forEach(function (l) { data.push((i + 2) * 10 + l); }); });
    var big = data[data.length - 1], R = big - (20 + a), Nn = data.length, sum = sumArr(data);
    var D = Dist(data.filter(function (x, i) { return data.indexOf(x) === i; }), data.filter(function (x, i) { return data.indexOf(x) === i; }).map(function (x) { return data.filter(function (y) { return y === x; }).length; }));
    var stem = ql("The stem-and-leaf diagram below shows the distribution of the numbers of working hours of a group of workers in a week.") +
      stemLeaf(rows.map(function (r, i) { return { stem: String(i + 2), leaves: r.map(function (l, j) { return i === 0 && j === 0 ? "a" : String(l); }) }; })) +
      ql(hp("g", "The range of the distribution is " + mh(R)) + ".") +
      qpart(0, "(a) Find the mean and the mode of the distribution.") +
      qpart(1, "(b) If a worker is randomly selected from the group, find the probability that " + hp("e", "the number of working hours of the selected worker in the week exceeds the mode of the distribution") + ".");
    var right = mh(big + " − (20 + a) = " + R);
    addStep(Q, { kind: "unknown", part: 0, hl: ["g", "a", "l2"], prompt: "Which equation gives `a`?",
      opts: topts(right, [{ html: mh(big + " − a = " + R), trap: "stem" }, { html: mh(big + " − (2 + a) = " + R), trap: "stem" }, { html: mh((big % 10) + " − a = " + R), trap: "leaf" }]),
      move: "Range = largest − smallest.<br>Largest: `" + big + "`. Smallest: `20 + a`.<br>" + plainEq(right) + "<br>`a = " + a + "`", right: right, so: { l: "`a`", r: mh(String(a)) } });
    addRow(Q, { t: "num", part: 0, label: "`a`", acc: "val", ans: F(a), wrong: [{ v: F(big - R), trap: "stem" }, { v: F(big - 2 - R), trap: "stem" }] });
    Q.sol.push({ part: "(a)" }); Q.sol.push({ how: "Range = largest − smallest. The smallest datum is `20 + a`." });
    Q.sol.push({ eqs: [[mh(big + " − (20 + a)"), "=", mh(R)], [mh("a"), "=", mh(a)]] });
    Q.facts.push("`a = " + a + "`");
    var leafMean = F(sumArr(rows.map(function (r) { return sumArr(r); })), Nn), mean = F(sum, Nn);
    var rs = rows.map(function (r, i) { return (i + 2) * 10 * r.length + sumArr(r); });
    ask(Q, { kind: "mean", part: 0, hl: ["l0", "l1", "l2"], prompt: "What is the mean?", right: mean,
      cands: [{ v: D.median, trap: "mixmeasure" }, { v: D.mode, trap: "mixmeasure" }, { v: leafMean, trap: "leaf" }, { v: F(sum, Nn - 1), trap: "column" }],
      move: "Mean = sum of the data ÷ number of data.<br>Row sums: `" + rs.join(" + ") + " = " + sum + "`.<br>`{" + sum + "|" + Nn + "} = " + fs(mean) + "`",
      so: "Mean", row: "Mean", ans: "The mean" });
    Q.sol.push({ how: "Add the data row by row. Each row: stem × number of leaves + the leaves." });
    Q.sol.push({ eqs: [["The mean", "=", mh("{" + rs.join(" + ") + "|" + Nn + "}")], ["", "=", mh(fs(mean))]] });
    Q.check.push("On the calculator, SD mode: enter the `" + Nn + "` data.<br>`x̄` shows `" + fs(mean) + "`.");
    var mo = D.mode, cntMo = data.filter(function (x) { return fnum(mo) === x; }).length;
    ask(Q, { kind: "mode", part: 0, hl: ["l" + (Math.floor(fnum(mo) / 10) - 2)], prompt: "What is the mode?", right: mo,
      cands: [{ v: F(fnum(mo) % 10), trap: "leaf" }, { v: F(big), trap: "modelarge" }, { v: D.median, trap: "mixmeasure" }, { v: mean, trap: "mixmeasure" }, { v: F(cntMo), trap: "modefreq" }],
      move: "The mode is the datum that occurs most often.<br>`" + fs(mo) + "` occurs `" + cntMo + "` times.", so: "Mode", row: "Mode", ans: "The mode" });
    Q.sol.push({ eqs: [["The mode", "=", mh(fs(mo))]] });
    var m = fnum(mo), gt = data.filter(function (x) { return x > m; }).length, ge = data.filter(function (x) { return x >= m; }).length, le = data.filter(function (x) { return x <= m; }).length, lt = Nn - ge;
    var pr = F(gt, Nn);
    Q.sol.push({ part: "(b)" });
    ask(Q, { kind: "prob", part: 1, hl: ["e"], prompt: "What is the probability?", acc: "prob", right: pr,
      cands: [{ v: F(ge, Nn), trap: "boundary" }, { v: F(le, Nn), trap: "complement" }, { v: F(lt, Nn), trap: "complement" }],
      move: "Exceeds `" + fs(mo) + "`: more than `" + fs(mo) + "`, not `" + fs(mo) + "` itself.<br>`" + gt + "` of the `" + Nn + "` data.<br>`{" + gt + "|" + Nn + "} = " + fp(pr) + "`", so: "Probability", row: "Probability", ans: "The probability" });
    Q.sol.push({ how: "Count the data more than `" + fs(mo) + "`." });
    Q.sol.push({ eqs: [["The probability", "=", mh("{" + gt + "|" + Nn + "}")], ["", "=", mh(fp(pr))]] });
    return finish("2023", real, nm, Q, stem, { D: D, data: data });
  }
  // 2025 Q9: the median is given; the least and greatest possible unknown frequency, then the greatest standard deviation
  function b2025(nm, real) {
    var Q = Ctx(["(a) ", "(b) ", "(c) "]), xs = range(nm.x0, nm.x0 + 4), f = nm.f, m = xs[2];
    var Lb = f[0] + f[1], E = f[2], G0 = f[4], sLo = Lb - E - G0 + 1, sHi = Lb + E - G0 - 1;
    var fl = [f[0], f[1], f[2], "s", f[4]];
    var stem = ql("The table below shows the distribution of the numbers of pens owned by some students.") + freqTable("Number of pens", "Number of students", xs, fl) +
      ql(hp("g", "The median of the distribution is " + mh(m)) + ".") +
      qpart(0, "(a) Find the least possible value of " + mh("s") + ".") + qpart(1, "(b) Write down the greatest possible value of " + mh("s") + ".") +
      qpart(2, "(c) Find the greatest possible standard deviation of the distribution.");
    var below = "Below `" + m + "`: `" + f[0] + " + " + f[1] + " = " + Lb + "`. At `" + m + "`: `" + E + "`. Above `" + m + "`: `s + " + G0 + "`.";
    ask(Q, { kind: "unknown", part: 0, hl: ["g", "c0", "c1", "c2", "c3", "c4"], prompt: "What is the least possible value of `s`?", right: F(sLo),
      cands: [{ v: F(sLo - 1), trap: "medianrule" }, { v: F(Lb - G0), trap: "medianbal" }, { v: F(Lb - E + 1), trap: "column" }],
      move: below + "<br>Below `" + m + "` must be fewer than the rest: `" + Lb + " < " + E + " + s + " + G0 + "`.<br>So `s > " + (sLo - 1) + "`, and the least is `" + sLo + "`.",
      so: "Least `s`", row: "Least possible `s`", ans: "The least possible `s`" });
    Q.sol.push({ part: "(a)" }); Q.sol.push({ how: "Median `" + m + "`. Fewer than half the data below `" + m + "`. Fewer than half above `" + m + "`." });
    Q.sol.push({ p: [below] });
    Q.sol.push({ eqs: [[mh(String(Lb)), "<", mh(E + " + s + " + G0)], [mh("s"), ">", mh(sLo - 1)]] });
    Q.sol.push({ p: ["The least possible value of `s` is `" + sLo + "`."] });
    ask(Q, { kind: "unknown", part: 1, hl: ["g", "c0", "c1", "c2", "c3", "c4"], prompt: "What is the greatest possible value of `s`?", right: F(sHi),
      cands: [{ v: F(sHi + 1), trap: "medianrule" }, { v: F(Lb - G0), trap: "medianbal" }, { v: F(Lb + E - 1), trap: "column" }],
      move: "Above `" + m + "` must be fewer than the rest: `s + " + G0 + " < " + Lb + " + " + E + "`.<br>So `s < " + (sHi + 1) + "`, and the greatest is `" + sHi + "`.",
      so: "Greatest `s`", row: "Greatest possible `s`", ans: "The greatest possible `s`" });
    Q.sol.push({ part: "(b)" }); Q.sol.push({ eqs: [[mh("s + " + G0), "<", mh(Lb + " + " + E)], [mh("s"), "<", mh(sHi + 1)]] });
    Q.sol.push({ p: ["The greatest possible value of `s` is `" + sHi + "`."] });
    var sds = range(sLo, sHi).map(function (s) { var g = f.slice(); g[3] = s; var Dx = Dist(xs, g); return { s: s, D: Dx, v: Dx.sd }; });
    var best = sds.reduce(function (a, b) { return b.v > a.v ? b : a; });
    var others = sds.filter(function (x) { return x !== best; });
    ask(Q, { kind: "spread", part: 2, hl: ["g"], prompt: "What is the greatest possible standard deviation?", acc: "sd", right: best.v.toPrecision(3),
      cands: others.map(function (x) { return { v: x.v.toPrecision(3), trap: "greatests" }; }).reverse().concat([{ v: best.D.sx.toPrecision(3), trap: "sample" }]),
      move: "`s` can be " + sds.map(function (x) { return "`" + x.s + "`"; }).join(", ").replace(/, ([^,]*)$/, " or $1") + ". Try each on the calculator, SD mode.<br>" +
        sds.map(function (x) { return "`s = " + x.s + "`: `σx ≈ " + x.v.toPrecision(3) + "`"; }).join("<br>") + "<br>The greatest is `" + best.v.toPrecision(3) + "`.",
      so: "Greatest SD", row: "Greatest possible standard deviation", ans: "The greatest possible standard deviation" });
    Q.sol.push({ part: "(c)" }); Q.sol.push({ how: "Try every possible `s` on the calculator, SD mode." });
    Q.sol.push({ p: sds.map(function (x) { return "When `s = " + x.s + "`: `σx ≈ " + x.v.toPrecision(6).replace(/0+$/, "") + "`."; }) });
    Q.sol.push({ p: ["The greatest possible standard deviation is `" + best.v.toPrecision(3) + "`."] });
    return finish("2025", real, nm, Q, stem, { sds: sds });
  }

  /* ---------- Forms, the paper's numbers and answers ---------- */
  var FORMS = {
    "2026": { paper: "2026 Q9", fam: "cum", nums: { f: [2, 4, 6, 7, 1] }, build: b2026 },
    "2025": { paper: "2025 Q9", fam: "mgiven", nums: { x0: 5, f: [9, 13, 2, 11, 11] }, build: b2025 },
    "2024": { paper: "2024 Q9", fam: "pgiven", nums: { x0: 3, f: [10, 9, 4, 3, 4, 6], ku: 5, cut: 6 }, build: function (nm, r) { return bPG("2024", nm, r); } },
    "2023": { paper: "2023 Q9", fam: "mgiven", nums: { rows: [[2, 5, 5, 6, 6, 8, 8], [3, 3, 3, 4, 5, 5, 9, 9], [0, 1, 4, 4, 5, 6, 7, 7, 9]] }, build: b2023 },
    "2022": { paper: "2022 Q9", fam: "cum", nums: { f: [3, 9, 5, 3] }, build: b2022 },
    "2021": { paper: "2021 Q9", fam: "pgiven", nums: { x0: 23, f: [12, 28, 16, 9, 11, 4], ku: 1, cut: 26 }, build: function (nm, r) { return bPG("2021", nm, r); } },
    "2020": { paper: "2020 Q9", fam: "full", nums: { x0: 4, f: [8, 12, 16, 4], add: 5 }, build: b2020 },
    "2019": { paper: "2019 Q8", fam: "full", nums: { xs: [2, 3, 5, 7], ang: [144, 54, 72] }, build: b2019 },
    "2018": { paper: "2018 Q4", fam: "pgiven", nums: { n: 7, b: 5, r: 8 }, build: b2018 },
    "2017": { paper: "2017 Q7", fam: "pgiven", nums: { x: 40, s: 158, c: 180 }, build: b2017 },
    "2016": { paper: "2016 Q9", fam: "cum", nums: { f: [2, 4, 7, 9, 15, 3] }, build: b2016 },
    "2015": { paper: "2015 Q3", fam: "full", nums: { A: [1, 3, 5, 7], B: [2, 4, 6, 8, 10], t: 9 }, build: b2015 },
    "2014": { paper: "2014 Q4", fam: "full", nums: { x0: 0, f: [7, 14, 15, 4] }, build: b2014 },
    "2013": { paper: "2013 Q9", fam: "full", nums: { f: [4, 16, 20, 16, 8, 4, 4], step: 4 }, build: b2013 },
    "2012": { paper: "2012 Q7", fam: "mgiven", nums: { mn: "11.3", q1: "12.1", md: "13.2", q3: "15.3", mx: "18.1", d: "2.9" }, build: b2012 },
    "Mock": { paper: "Mock 1 Q9", fam: "pgiven", nums: { x0: 0, f: [5, 11, 9, 6, 4], ku: 1, cut: 3 }, build: function (nm, r) { return bPG("Mock", nm, r); } }
  };
  // every stage 3 row's answer, from the paper's own solutions (checked by tools/check_core.js)
  var KEYS = {
    "2026": ["4", "19", "1", "116"], "2025": ["10", "12", "1.51"], "2024": ["6", "5", "3", "4"], "2023": ["2", "36", "33", "7/12"],
    "2022": ["12", "5", "19", "3/5"], "2021": ["28", "5", "2", "1.43"], "2020": ["40", "5.4", "5.5", "0.917", "5", "0.5"],
    "2019": ["72", "2", "4", "9/20"], "2018": ["7"], "2017": ["40", "72", "900"], "2016": ["6", "22", "40", "2/5"],
    "2015": ["20", "6", "3/10"], "2014": ["40", "1", "2", "0.889"], "2013": ["72", "3.5", "2", "1.5", "1.45", "0.0485"],
    "2012": ["11.3", "15.3", "15.2", "yes"], "Mock": ["11", "2", "1", "1.21"]
  };
  var REAL_ORDER = ["2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017", "2016", "2015", "2014", "2013", "2012", "Mock"];

  /* ---------- Twins: the same forms with new numbers ---------- */
  function dp2(fr) { var d = fdec(fr); return d !== null && (d.split(".")[1] || "").length <= 2; }
  function sorted(k, lo, hi) { var a = []; for (var i = 0; i < k; i++) a.push(ri(lo, hi)); return a.sort(function (x, y) { return x - y; }); }
  var TWINS = {
    "2014": function () { return { x0: pick([0, 1]), f: [ri(3, 18), ri(3, 18), ri(3, 18), ri(2, 12)] }; },
    "2020": function () {
      var x0 = ri(2, 5), f = [ri(3, 16), ri(4, 18), ri(4, 18), ri(2, 10)], N = sumArr(f);
      if (N % 2) return null;
      var D = Dist(range(x0, x0 + 3), f); if (feq(D.posOf(N / 2), D.posOf(N / 2 + 1)) || !dp2(D.mean)) return null;
      var lows = range(x0, x0 + 3).filter(function (x) { return x <= fnum(D.posOf(N / 2)); });
      return { x0: x0, f: f, add: pick(lows) };
    },
    "2013": function () { return { f: [ri(1, 3), ri(2, 5), ri(3, 6), ri(2, 5), ri(1, 4), ri(1, 3), ri(1, 3)].map(function (v) { return v * 4; }), step: 4 }; },
    "2019": function () {
      var xs = []; while (xs.length < 4) { var v = ri(1, 9); if (xs.indexOf(v) < 0) xs.push(v); } xs.sort(function (a, b) { return a - b; });
      var A0 = 9 * ri(12, 18), A1 = 9 * ri(4, 8), A2 = 270 - A0 - A1;
      if (A2 < 36 || A2 >= A0 || A2 === 90 || A1 === A2 || A1 === 90) return null;
      return { xs: xs, ang: [A0, A1, A2] };
    },
    "2015": function () {
      var a0 = ri(1, 3), b0 = ri(1, 4), A = range(0, 3).map(function (i) { return a0 + 2 * i; }), B = range(0, 4).map(function (i) { return b0 + 2 * i; });
      var t = ri(a0 + b0 + 3, a0 + b0 + 12);
      return { A: A, B: B, t: t };
    },
    "2017": function () {
      var x = pick([45, 60, 72]), w = 9 * ri(4, 14), s = 270 - x - w;
      if (s < 100 || s > 200 || w === 90 || w === x) return null;
      var n0 = 20 * ri(15, 75); if ((n0 * w) % 360 || (n0 * x) % 360) return null;
      return { x: x, s: s, c: n0 * w / 360 };
    },
    "2018": function () { return { n: ri(3, 20), b: ri(2, 12), r: ri(3, 15) }; },
    "2024": function () { var f = [ri(4, 12), ri(3, 11), ri(2, 8), ri(2, 7), ri(2, 7), ri(2, 9)]; return { x0: ri(1, 4), f: f, ku: 5, cut: 0 }; },
    "Mock": function () { var f = [ri(2, 8), ri(5, 15), ri(4, 12), ri(2, 9), ri(2, 7)]; return { x0: pick([0, 1]), f: f, ku: 1, cut: 0 }; },
    "2021": function () { var f = [ri(5, 16), ri(8, 30), ri(6, 18), ri(3, 12), ri(3, 12), ri(2, 7)]; return { x0: ri(12, 30), f: f, ku: 1, cut: 0 }; },
    "2016": function () { return { f: [ri(1, 6), ri(2, 8), ri(3, 12), ri(3, 12), ri(8, 18), ri(1, 6)] }; },
    "2022": function () { return { f: [ri(2, 8), ri(5, 12), ri(3, 10), ri(1, 6)] }; },
    "2026": function () { return { f: [ri(1, 4), ri(2, 7), ri(3, 9), ri(3, 9), ri(1, 4)] }; },
    "2012": function () {
      var q1 = ri(100, 140), md = q1 + ri(6, 20), q3 = md + ri(12, 30), mn = q1 - ri(6, 15), mx = q3 + ri(15, 40), nl = q3 - ri(1, Math.max(1, q3 - md - 4));
      function s(v) { return (v / 10).toFixed(1); }
      if (q3 - md < 6 || [mn, q1, md, q3, mx, mx - nl].some(function (v) { return v % 10 === 0; })) return null;
      return { mn: s(mn), q1: s(q1), md: s(md), q3: s(q3), mx: s(mx), d: s(mx - nl) };
    },
    "2023": function () {
      var r0 = sorted(7, 0, 9), r1v = sorted(8, 0, 9), r2v = sorted(9, 0, 9);
      if (r0[0] > 4 || r2v[8] < 5) return null;
      var all = r0.map(function (l) { return 20 + l; }).concat(r1v.map(function (l) { return 30 + l; }), r2v.map(function (l) { return 40 + l; }));
      var cnt = {}; all.forEach(function (x) { cnt[x] = (cnt[x] || 0) + 1; });
      var threes = Object.keys(cnt).filter(function (k) { return cnt[k] === 3; }), more = Object.keys(cnt).filter(function (k) { return cnt[k] > 3; });
      if (threes.length !== 1 || more.length || cnt[all[0]] > 1 || sumArr(all) % 3) return null;
      return { rows: [r0, r1v, r2v] };
    },
    "2025": function () { var f0 = ri(3, 12), f1 = ri(3, 15), G0 = ri(3, 15), E = 2; if (f0 + f1 - E - G0 + 1 < 2) return null; return { x0: ri(3, 8), f: [f0, f1, E, 0, G0] }; }
  };
  // what else a twin must keep from the paper: clean answers and the same shape of question
  function twinOk(key, it) {
    var nm = it.nums;
    if (!it.steps.every(function (st) { return st.opts.length === 4; })) return false;
    var D = it.D;
    if (key === "2014") return D.N >= 24 && D.N <= 60 && !!D.mode && !feq(D.mode, D.median);
    if (key === "2020") return D.N >= 24 && D.N <= 60 && !!D.mode;
    if (key === "2013") return D.N <= 100 && dp2(D.mean) && D.iqr.n > 0 && it.D2.sd < D.sd && !!D.mode;
    if (key === "2019") return dp2(D.mean) && D.mode !== null;
    if (key === "2015") { var c = it.rows[1].ans.n; return c >= 3 && c <= 12; }
    if (key === "2017") return true;
    if (key === "2018") return it.p.d <= 12 && it.p.n < it.p.d && it.p.d < nm.n + nm.b + nm.r;
    if (key === "2024" || key === "Mock" || key === "2021") {
      if (it.p.d > 20 || it.p.d < 3) return false;
      if (key === "2024" && (!dp2(D.mean) || !D.mode)) return false;
      if (key === "Mock" && !D.mode) return false;
      return D.iqr.n > 0;
    }
    if (key === "2022" || key === "2026") return dp2(D.mean);
    if (key === "2023") return dp2(F(sumArr(it.data), it.data.length));
    if (key === "2025") return true;
    return true;
  }
  function twin(key) {
    var f = FORMS[key];
    for (var t = 0; t < 20000; t++) {
      var nm = TWINS[key](); if (!nm) continue;
      if (key === "2024") nm.cut = nm.x0 + 3; if (key === "Mock") nm.cut = nm.x0 + 3; if (key === "2021") nm.cut = nm.x0 + 3;
      if (JSON.stringify(nm) === JSON.stringify(f.nums)) continue;
      var it; try { it = f.build(nm, false); } catch (e) { continue; }
      if (twinOk(key, it)) return it;
    }
    throw new Error("no twin for " + key);
  }
  var realCache = {};
  function real(key) { if (!realCache[key]) realCache[key] = FORMS[key].build(FORMS[key].nums, true); return realCache[key]; }

  /* ---------- Stage 3: checking a row ---------- */
  function rowText(r) { return r.t === "verdict" ? r.ans : r.acc === "sd" ? String(r.ans) : r.acc === "prob" ? fpText(r.ans) : fs(r.ans).replace("−", "-"); }
  function checkRow(it, k, fsx) {
    var r = it.rows[k];
    if (r.t === "verdict") { if (!fsx.v) return { st: "empty" }; return fsx.v === r.ans ? { st: "right" } : { st: "wrong", trap: "decide" }; }
    var s = String(fsx.n || "").trim(); if (!s) return { st: "empty" };
    var v = parseNum(s); if (!v) return { st: "wrong", trap: null };
    var same = r.acc === "sd" ? function (a, b) { return sameSd(fnum(a), +b); } : function (a, b) { return feq(a, b); };
    if (same(v, r.ans)) return { st: "right" };
    var hit = (r.wrong || []).filter(function (w) { return w.v !== null && same(v, w.v); })[0];
    return { st: "wrong", trap: hit ? hit.trap : null };
  }
  function rowAnswer(it, k) { var r = it.rows[k]; return r.t === "verdict" ? { v: r.ans } : { n: rowText(r) }; }

  /* ---------- Stage 1, One step ---------- */
  var kindForms = {};
  function formsOf(kind) {
    if (!kindForms[kind]) kindForms[kind] = REAL_ORDER.filter(function (k) { return real(k).steps.some(function (st) { return st.kind === kind; }); });
    return kindForms[kind];
  }
  function oneStep(kind, keys) {
    var pool = kind ? formsOf(kind) : REAL_ORDER;
    if (keys && keys.length) pool = pool.filter(function (k) { return keys.indexOf(k) >= 0; });
    if (!pool.length) pool = kind ? formsOf(kind) : REAL_ORDER;
    for (var t = 0; t < 60; t++) {
      var k = pick(pool), it = Math.random() < 0.3 ? real(k) : twin(k);
      var cands = it.steps.filter(function (st) { return !kind || st.kind === kind; });
      if (!cands.length) continue;
      var st = pick(cands);
      return { kind: st.kind, src: it, step: st, opts: st.opts, prompt: st.prompt };
    }
    throw new Error("no step of kind " + kind);
  }

  var api = {
    F: F, fs: fs, fp: fp, fdec: fdec, toF: toF, feq: feq, fnum: fnum, parseNum: parseNum, Dist: Dist, sd3: sd3, sameSd: sameSd,
    shuffle: shuffle, pick: pick, esc: esc, mh: mh, mt: mt, plain: plain,
    FORMS: FORMS, KEYS: KEYS, REAL_ORDER: REAL_ORDER, TRAPS: TRAPS, KINDS: KINDS, KIND_ORDER: KIND_ORDER, STEP_KINDS: STEP_KINDS, STEP_ORDER: STEP_ORDER, START: START,
    real: real, twin: twin, oneStep: oneStep, formKeys: REAL_ORDER.slice(), checkRow: checkRow, rowAnswer: rowAnswer, rowText: rowText
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.StatCore = api;
})(this);
