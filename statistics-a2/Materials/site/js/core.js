/* Statistics trainer, HKDSE Paper 1 Section A(2): the 17 question forms (2012–2026 and Mock 1), their twins, the steps
   of the universal start and their wrong moves. Paper 1 only.
   Four families, named by what the question gives:
     rangeiqr  a range or an inter-quartile range is given, with an unknown in the data;
     mean      a mean is given, with unknowns in the data (often a range too);
     median    a median or a mode is given, with an unknown frequency;
     change    data are added or removed, and a measure of the new data is asked or given.
   Every mean, median, quartile and probability is an exact fraction; only a standard deviation is a decimal (the
   calculator's sigma x, to 3 significant figures). The real DSE questions are the forms fed the paper's own numbers;
   twins are the same forms fed new ones.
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
    stem:       { name: "Forgetting the stem", tip: "In a stem-and-leaf diagram, stem 2 and leaf a is the datum 20 + a." },
    leaf:       { name: "Giving a leaf, not the datum", tip: "A datum is the stem and the leaf together: stem 3 and leaf 8 is 38." },
    leaflimit:  { name: "Forgetting the limits of a leaf", tip: "A leaf is a whole number from 0 to 9. The leaves in a row are in order, so an unknown leaf lies between its neighbours." },
    position:   { name: "Counting to the wrong position", tip: "Count the data first. With 20 data, the median is the mean of the 10th and 11th, Q₁ of the 5th and 6th, and Q₃ of the 15th and 16th." },
    wrongend:   { name: "Using the wrong end", tip: "Range = largest − smallest. Check which datum is really the smallest and which is the largest." },
    backwards:  { name: "Subtracting in the wrong order", tip: "Range = largest − smallest, and IQR = Q₃ − Q₁. The larger value comes first." },
    rangeiqr:   { name: "Mixing up the range and the inter-quartile range", tip: "Range = largest − smallest. Inter-quartile range = Q₃ − Q₁." },
    halfiqr:    { name: "Using the median for a quartile", tip: "Inter-quartile range = Q₃ − Q₁. The median is Q₂." },
    rangeend:   { name: "Giving one end, not the range", tip: "Range = largest value − smallest value." },
    inverse:    { name: "Turning the ratio upside down", tip: "“The ratio of the range to the IQR is 7 : 3” means range ÷ IQR = 7 ÷ 3. “The triple of” means 3 times." },
    ratio:      { name: "Taking a ratio as the value", tip: "A ratio 7 : 3 compares two values. Write range ÷ IQR = 7 ÷ 3, not range = 7." },
    triple:     { name: "Reading “the triple of” as adding 3", tip: "The triple of 15 is 3 × 15." },
    difference: { name: "Adding instead of taking the difference", tip: "The difference of the range and the IQR is range − IQR." },
    meansum:    { name: "Using the mean as the sum", tip: "Sum of the data = mean × number of data." },
    wrongn:     { name: "Using the wrong number of data", tip: "Count the data again: the number of data changes when data are added or removed." },
    count:      { name: "Counting a repeated leaf once", tip: "A leaf written three times is three data: 3(20 + a)." },
    sumknown:   { name: "Not subtracting the old sum", tip: "Sum of the new data = new sum − old sum." },
    pairmean:   { name: "Taking each new datum as the mean", tip: "The new data need not equal the mean. Only their sum is fixed." },
    partial:    { name: "Leaving out some of the data", tip: "Use every datum: the new sum is the old sum + all the data added − all the data removed." },
    oldn:       { name: "Dividing by the old number of data", tip: "New mean = new sum ÷ new number of data." },
    sumonce:    { name: "Adding the new value once", tip: "n data of 5 add 5n to the sum and n to the number of data." },
    target:     { name: "Using the old value of the measure", tip: "Write the condition with the new value: “increased by 1” means the old mean + 1." },
    onecase:    { name: "Stopping at one case", tip: "List every case the conditions allow, then work out each one." },
    onecond:    { name: "Using only one of the conditions", tip: "Every pair must satisfy all the conditions given. Check each pair against each one." },
    nocheck:    { name: "Not checking a case against the condition", tip: "After finding a case, check it: the new range and every leaf must be what the question says." },
    swap:       { name: "Mixing up the least and the greatest", tip: "Work out the value in every case, then choose the least or the greatest as asked." },
    notleast:   { name: "Not the least (or greatest) value", tip: "Test the value just below or above your answer: it must fail." },
    boundary:   { name: "Reading “more than”, “exceeds” or “not less than” wrongly", tip: "“Exceeds 70” and “more than 70” leave out 70. “Not less than 38” and “at least 38” keep 38." },
    complement: { name: "Counting the other event", tip: "Count only the favourable outcomes: the data the question asks about." },
    odds:       { name: "Dividing by unfavourable outcomes", tip: "Probability = number of favourable outcomes ÷ number of all possible outcomes." },
    mixmeasure: { name: "Mixing up the mean, median and mode", tip: "Mode: the most frequent datum. Median: the middle datum. Mean: sum of the data ÷ number of data." },
    modefreq:   { name: "Giving the highest frequency as the mode", tip: "The mode is the datum that occurs most often, not how often it occurs." },
    tiemode:    { name: "Allowing a tie for the mode", tip: "The mode's frequency must be greater than every other frequency. Equal frequencies give no single mode." },
    positive:   { name: "Forgetting that k is positive", tip: "A positive integer is at least 1." },
    zero:       { name: "Counting 0 × k as k", tip: "The value 0 adds nothing to the sum: 0 × k = 0." },
    lefttotal:  { name: "Leaving the unknown out of the total", tip: "The number of data includes the unknown frequency." },
    meanfreq:   { name: "Averaging the frequencies", tip: "Mean = sum of (value × frequency) ÷ sum of the frequencies." },
    nofreq:     { name: "Leaving out a frequency", tip: "Each value counts as many times as its frequency: 3 calculators owned by n students add 3n." },
    medianrule: { name: "Using ≤ for the median condition", tip: "The data below the median must be fewer than all the rest, not equal to them." },
    mediansplit:{ name: "Splitting the data at the wrong place", tip: "A median of 7.5 lies halfway between 7 and 8. Count data ≤ 7 equal to count ≥ 8." },
    halfway:    { name: "Using < when the median is halfway", tip: "A median halfway between two values splits the data into two equal halves." },
    column:     { name: "Leaving out a column", tip: "Count every column on each side of the median." },
    medianside: { name: "Putting the new data on the wrong side", tip: "For the median to stay the same, the new data must not push the middle position up." },
    sumrule:    { name: "Turning the median condition into a sum", tip: "The median depends on where the data are, not on their sum." },
    toostrict:  { name: "Making the condition too strict", tip: "Each new datum only needs to be ≤ the median. They do not have to equal it." },
    decide:     { name: "Drawing the wrong conclusion", tip: "Say what your values show: if the condition cannot hold, the answer is no." },
    compare:    { name: "Comparing the wrong things", tip: "Compare the measure the question asks about, before and after. Spread: compare the range and the inter-quartile range." },
    cantfind:   { name: "Saying it cannot be found", tip: "The given measures are enough: use them with the data you know." },
    shift:      { name: "Assuming a measure always moves", tip: "Find the measure again with the new data. It may stay the same." },
    countleft:  { name: "Not counting what is left", tip: "After one datum leaves, count each frequency again. The mode may stay highest." },
    nochange:   { name: "Assuming nothing changes", tip: "Find the measure again with the new data, then compare." },
    changedir:  { name: "Getting the direction of the change wrong", tip: "Change = new value − old value. A smaller new value is a decrease." },
    newvalue:   { name: "Giving the new value, not the change", tip: "The change is the difference between the new and the old value." },
    addrange:   { name: "Adding the two ranges", tip: "The range of the combined data = its largest − its smallest. Find the possible ends." },
    different:  { name: "Forgetting the ages are all different", tip: "Four different ages: no age can be used twice." },
    keeprange:  { name: "Changing the range", tip: "The range stays the same: every new datum lies between the old smallest and largest." },
    nozero:     { name: "Using a value that is not possible", tip: "Each student owns 1 to 4 calculators. A value of 0 is not in the data." },
    sample:     { name: "Reading xσn-1 (sx), not xσn (σx)", tip: "The DSE uses the population standard deviation. Read xσn (or σx) on the calculator." },
    variance:   { name: "Giving the variance, not the standard deviation", tip: "xσn² (or σx²) is the variance. The standard deviation is xσn (or σx)." },
    sdforvar:   { name: "Giving the standard deviation, not the variance", tip: "The variance is xσn² (or σx²). Square the standard deviation to find it." },
    divrows:    { name: "Dividing by the number of rows", tip: "Divide the sum by the number of data (count the leaves), not by the number of stems." },
    wholesum:   { name: "Using the whole sum", tip: "The data that leave have sum = old sum − new sum." },
    addpairs:   { name: "Adding instead of multiplying", tip: "One from each group: number of pairs = size of one group × size of the other." },
    onegroup:   { name: "Putting the two groups together", tip: "One from each group: pair each member of one group with each member of the other." },
    ordered:    { name: "Counting each pair twice", tip: "Two from one group of n: n × (n − 1) counts each pair twice, so divide by 2." },
    samepick:   { name: "Choosing the same person twice", tip: "Two different people: n × (n − 1) ÷ 2 pairs, not n × n." },
    onesided:   { name: "Checking one order only", tip: "A difference can go either way. Check both orders (A older and B older)." },
    people:     { name: "Counting people, not pairs", tip: "Count every favourable pair: one person can be in several pairs." }
  };

  var KINDS = { rangeiqr: "A range or IQR is given", mean: "A mean is given", median: "A median or mode is given", change: "Data added or removed" };
  var KIND_ORDER = ["rangeiqr", "mean", "median", "change"];
  var STEP_KINDS = { mean: "Mean and sum", median: "Median", mode: "Mode", spread: "Range, IQR and SD", unknown: "Find the unknown", cases: "Least, greatest and cases", change: "Data added or removed", claim: "Agree? Explain", prob: "Probability" };
  var STEP_ORDER = ["mean", "median", "mode", "spread", "unknown", "cases", "change", "claim", "prob"];
  var START = {
    rangeiqr: ["Count the data, then find Q₁, Q₃, smallest and largest.", "Write the measure with the unknown in it, then solve.", "A leaf is a single digit from 0 to 9, in order."],
    mean: ["Count the data: sum of the data = mean × number of data.", "Write the sum with the unknowns in it.", "Two conditions: use the one with one unknown first."],
    median: ["Median given: count the data below it and above it.", "Count below < count of all the rest; same for above.", "Halfway between two values: count below = count above."],
    change: ["New sum = old sum + data added − data removed.", "Count the new number of data, then the new measure.", "List the cases, and check each one against the condition."]
  };

  /* ---------- Words ---------- */
  function nth(k) { return k + (k % 10 === 1 && k % 100 !== 11 ? "st" : k % 10 === 2 && k % 100 !== 12 ? "nd" : k % 10 === 3 && k % 100 !== 13 ? "rd" : "th"); }
  function sumF(list) { return list.reduce(function (s, v) { return fadd(s, toF(v)); }, F(0)); }
  function listJoin(a, last) { a = a.slice(); if (a.length < 2) return a.join(""); var z = a.pop(); return a.join(", ") + " " + (last || "and") + " " + z; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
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
  function r1(v) { return Math.round(v * 10) / 10; }
  // a stem-and-leaf diagram. o.stems: the stems; o.rows: the leaves, a number or a letter (an unknown leaf).
  // Each leaf is marked d1, d2, ... by its position in the data (the leaves are in order), each row l0, l1, ...
  function stemLeaf(o) {
    var pos = 0;
    return "<div class=\"qdisp\"><table class=\"sl\"><tr><th>Stem (tens)</th><th>Leaf (units)</th></tr>" + o.rows.map(function (r, i) {
      return "<tr class=\"hp\" data-h=\"l" + i + "\"><td>" + mh(o.stems[i]) + "</td><td>" + r.map(function (l) {
        pos++; return "<span class=\"hp\" data-h=\"d" + pos + "\">" + mh(String(l)) + "</span>"; }).join("<span class=\"lg\"> </span>") + "</td></tr>";
    }).join("") + "</table></div>";
  }
  // a list of data in rows of 10, as on the paper; each datum marked e1, e2, ...
  function listTable(list) {
    var rows = []; for (var i = 0; i < list.length; i += 10) rows.push(list.slice(i, i + 10));
    return "<div class=\"qdisp\"><table class=\"lst\">" + rows.map(function (r, j) {
      return "<tr>" + r.map(function (v, k) { return "<td class=\"hp\" data-h=\"e" + (j * 10 + k + 1) + "\">" + mh(v) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>";
  }
  // a box-and-whisker diagram on a scale: the five numbers v, written as lab (a letter for an unknown); a long unit
  // goes under the right end of the axis
  function boxSvg(o) {
    var long = o.unit.length > 8, W = 470, H = long ? 142 : 124, x0 = 26, x1 = long ? 440 : 392, v = o.v, sp = v[4] - v[0], lo = v[0] - sp * 0.06, hi = v[4] + sp * 0.06;
    function X(t) { return r1(x0 + (t - lo) / (hi - lo) * (x1 - x0)); }
    var AX = 92, g = "<line class=\"ax\" x1=\"" + (x0 - 8) + "\" y1=\"" + AX + "\" x2=\"" + (x1 + 10) + "\" y2=\"" + AX + "\"/>";
    g += "<rect class=\"bx\" x=\"" + X(v[1]) + "\" y=\"26\" width=\"" + r1(X(v[3]) - X(v[1])) + "\" height=\"44\"/>";
    g += "<line class=\"ax\" x1=\"" + X(v[2]) + "\" y1=\"26\" x2=\"" + X(v[2]) + "\" y2=\"70\"/>";
    g += "<line class=\"ax\" x1=\"" + X(v[0]) + "\" y1=\"48\" x2=\"" + X(v[1]) + "\" y2=\"48\"/><line class=\"ax\" x1=\"" + X(v[3]) + "\" y1=\"48\" x2=\"" + X(v[4]) + "\" y2=\"48\"/>";
    [0, 4].forEach(function (i) { g += "<line class=\"ax\" x1=\"" + X(v[i]) + "\" y1=\"38\" x2=\"" + X(v[i]) + "\" y2=\"58\"/>"; });
    var pre = o.pre || "b";
    v.forEach(function (t, i) {
      var y0 = i === 0 || i === 4 ? 58 : 70;
      g += "<line class=\"dot\" x1=\"" + X(t) + "\" y1=\"" + y0 + "\" x2=\"" + X(t) + "\" y2=\"" + AX + "\"/>";
      g += "<g class=\"hp\" data-h=\"" + pre + i + "\"><rect class=\"hbg\" x=\"" + (X(t) - 20) + "\" y=\"" + (AX + 4) + "\" width=\"40\" height=\"22\"/><text class=\"" + (/[a-z]/.test(o.lab[i]) ? "vi" : "") + "\" x=\"" + X(t) + "\" y=\"" + (AX + 20) + "\" text-anchor=\"middle\">" + esc(o.lab[i]) + "</text></g>";
    });
    g += long ? "<text class=\"lab\" x=\"" + (x1 + 10) + "\" y=\"" + (AX + 44) + "\" text-anchor=\"end\">" + esc(o.unit) + "</text>"
      : "<text class=\"lab\" x=\"" + (x1 + 14) + "\" y=\"" + (AX + 5) + "\">" + esc(o.unit) + "</text>";
    return "<div class=\"qdisp\"><svg class=\"chart boxplot\" viewBox=\"0 0 " + W + " " + H + "\" role=\"img\" aria-label=\"" + esc(o.aria) + "\">" + g + "</svg></div>";
  }
  function qpart(i, html) { return "<span class=\"qpart\" data-part=\"" + i + "\">" + html + "</span>"; }
  function hp(h, html) { return "<span class=\"hp\" data-h=\"" + h + "\">" + html + "</span>"; }
  function ql(html) { return "<span class=\"qline\">" + html + "</span>"; }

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
  // a value as it is shown: a whole number or a short decimal; a value with no short decimal to 3 significant figures
  function showNum(v) { var d = fdec(v); return d !== null ? d : Number(fnum(v)).toPrecision(3); }
  function showV(v, acc) {
    if (acc === "sd") return mh(String(v));
    if (acc === "prob") return mh(fp(v));
    return mh(showNum(v));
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
  // a step whose answer is a value: o.right; o.cands [{v, trap}]; o.acc "val" | "prob" | "sd"
  function ask(Q, o) {
    var acc = o.acc || "val", rightH = showV(o.right, acc), seen = [rightH], out = [{ html: rightH, ok: true }], rk = keyV(o.right, acc);
    var good = o.cands.filter(function (c) { return c && okV(c.v, acc) && keyV(c.v, acc) !== rk; });
    good.forEach(function (c) { var h = showV(c.v, acc); if (out.length < 4 && seen.indexOf(h) < 0) { seen.push(h); out.push({ html: h, ok: false, trap: c.trap }); } });
    addStep(Q, { kind: o.kind, part: o.part, hl: o.hl || [], prompt: o.prompt, opts: out, move: o.move, right: rightH, so: { l: o.so, r: rightH } });
    if (o.row) addRow(Q, { t: "num", part: o.part, label: o.row, unit: o.unit, acc: acc, ans: o.right, wrong: good.concat(o.wrong || []) });
    if (o.ans) ansLine(Q, o.part, o.ans, rightH);
    return rightH;
  }
  // a step whose answer is a line (an equation, a list of cases, a conclusion): o.right HTML, o.cands [{html, trap}]
  function choose(Q, o) {
    addStep(Q, { kind: o.kind, part: o.part, hl: o.hl || [], prompt: o.prompt, opts: topts(o.right, o.cands), move: o.move, right: o.right, so: o.so || null });
  }
  function plainEq(html) { return "<span class=\"hlv\">" + html + "</span>"; }
  function verdictRow(Q, part, label, yes, no, ans) { addRow(Q, { t: "verdict", part: part, label: label, yes: yes, no: no, ans: ans }); }

  /* ---------- A list of data ---------- */
  function L(list) { return list.map(function (x) { return +x; }); }
  function distOf(list) {
    var xs = [], fq = [];
    list.slice().sort(function (a, b) { return a - b; }).forEach(function (x) { var i = xs.indexOf(x); if (i < 0) { xs.push(x); fq.push(1); } else fq[i]++; });
    return Dist(xs, fq);
  }
  // where the median and the quartiles are, by position (1 = the smallest)
  function qpos(N) {
    function mid(lo, cnt) { return cnt % 2 ? [lo + (cnt + 1) / 2] : [lo + cnt / 2, lo + cnt / 2 + 1]; }
    var h = Math.floor(N / 2);
    return { med: mid(0, N), q1: mid(0, h), q3: mid(N - h, h) };
  }
  function at(list, ps) { return ps.length === 1 ? F(list[ps[0] - 1]) : fdiv(F(list[ps[0] - 1] + list[ps[1] - 1]), F(2)); }
  function posText(ps) { return ps.length === 1 ? "the " + nth(ps[0]) + " datum" : "the mean of the " + nth(ps[0]) + " and " + nth(ps[1]) + " data"; }
  function dIds(ps, pfx) { return ps.map(function (p) { return (pfx || "d") + p; }); }
  function valText(list, ps) { return ps.length === 1 ? "`" + list[ps[0] - 1] + "`" : "`{" + list[ps[0] - 1] + " + " + list[ps[1] - 1] + "|2} = " + fs(at(list, ps)) + "`"; }
  function sdStr(v) { return Number(v).toPrecision(3); }
  function sdLong(v) { return Number(v).toPrecision(10).replace(/0+$/, "").replace(/\.$/, ""); }
  function rowSums(stems, rows) { return rows.map(function (r, i) { return sumArr(r.map(function (l) { return stems[i] * 10 + l; })); }); }
  function allRows(n) { var o = []; for (var i = 0; i < n; i++) o.push("l" + i); return o; }

  // the mean of a stem-and-leaf diagram (o.stems, o.rows: numbers) or of a list (o.list)
  function lMean(Q, data, o) {
    var D = distOf(data), N = data.length, sum = sumArr(data);
    var parts = o.stems ? rowSums(o.stems, o.rows) : null;
    var leafMean = o.stems ? F(sumArr(o.rows.map(function (r) { return sumArr(r); })), N) : null;
    var work = parts ? "Row sums: `" + parts.join(" + ") + " = " + sum + "`." : "Sum of the data: `" + sum + "`.";
    ask(Q, { kind: "mean", part: o.part, hl: o.hl || (o.stems ? allRows(o.rows.length) : []), prompt: "What is the mean?", right: D.mean,
      cands: [leafMean ? { v: leafMean, trap: "stem" } : null, { v: D.median, trap: "mixmeasure" }, parts ? { v: F(sum, parts.length), trap: "divrows" } : null, D.mode ? { v: D.mode, trap: "mixmeasure" } : null, { v: F(sum, N - 1), trap: "wrongn" }],
      move: "Mean = sum of the data ÷ number of data.<br>" + work + "<br>`{" + sum + "|" + N + "} = " + showNum(D.mean) + "`",
      so: o.so || "Mean", row: o.row || "Mean", ans: o.ans || "The mean" });
    Q.sol.push({ how: "Mean = sum of the data ÷ number of data." + (parts ? "<br>Add the data row by row." : "") });
    Q.sol.push({ eqs: [[o.ans || "The mean", "=", mh("{" + (parts ? parts.join(" + ") : sum) + "|" + N + "}")], ["", "=", mh(showNum(D.mean))]] });
    Q.check.push("On the calculator, SD mode: enter the `" + N + "` data.<br>`x̄` shows `" + showNum(D.mean) + "`.");
    return D.mean;
  }
  function lMedian(Q, data, o) {
    var N = data.length, P = qpos(N), D = distOf(data), ps = P.med, v = at(data, ps), pfx = o.pfx || "d";
    var lo = ps[0] - 1, hi = ps[ps.length - 1] + 1;
    ask(Q, { kind: "median", part: o.part, hl: dIds(ps, pfx), prompt: "What is the median?", right: v,
      cands: [hi <= N ? { v: at(data, ps.length === 1 ? [hi] : [ps[1], hi]), trap: "position" } : null, lo >= 1 ? { v: at(data, ps.length === 1 ? [lo] : [lo, ps[0]]), trap: "position" } : null,
        { v: D.mean, trap: "mixmeasure" }, D.mode ? { v: D.mode, trap: "mixmeasure" } : null, { v: F(data[ps[0] - 2]), trap: "position" }, { v: F(data[Math.min(N - 1, ps[ps.length - 1] + 1)]), trap: "position" }, { v: F(data[Math.max(0, ps[0] - 3)]), trap: "position" }],
      move: "`N = " + N + "`. The median is " + posText(ps) + ".<br>" + valText(data, ps), so: "Median", row: o.row || "Median", ans: "The median" });
    Q.sol.push({ how: "There are `" + N + "` data. The median is " + posText(ps) + "." });
    Q.sol.push({ eqs: [["The median", "=", mh(ps.length === 1 ? String(data[ps[0] - 1]) : "{" + data[ps[0] - 1] + " + " + data[ps[1] - 1] + "|2}")]].concat(ps.length === 1 ? [] : [["", "=", mh(fs(v))]]) });
    return v;
  }
  function lIQR(Q, data, o) {
    var N = data.length, P = qpos(N), q1 = at(data, P.q1), q3 = at(data, P.q3), md = at(data, P.med), pfx = o.pfx || "d", iqr = fsub(q3, q1);
    var sh1 = P.q1.map(function (p) { return p + 1; }), sh3 = P.q3.map(function (p) { return p - 1; });
    ask(Q, { kind: "spread", part: o.part, hl: dIds(P.q1.concat(P.q3), pfx), prompt: "What is the inter-quartile range?", right: iqr,
      cands: [{ v: F(data[N - 1] - data[0]), trap: "rangeiqr" }, { v: fsub(q3, md), trap: "halfiqr" }, { v: fsub(at(data, sh3), at(data, sh1)), trap: "position" }, { v: fsub(md, q1), trap: "halfiqr" }],
      move: "`N = " + N + "`. `Q₁` is " + posText(P.q1) + ": " + valText(data, P.q1) + ".<br>`Q₃` is " + posText(P.q3) + ": " + valText(data, P.q3) + ".<br>`" + fs(q3) + " − " + fs(q1) + " = " + fs(iqr) + "`",
      so: o.so || "Inter-quartile range", row: o.row || "Inter-quartile range", ans: o.ans || "The inter-quartile range" });
    Q.sol.push({ how: "`Q₁` is " + posText(P.q1) + ". `Q₃` is " + posText(P.q3) + "." });
    Q.sol.push({ eqs: [[o.ans || "The inter-quartile range", "=", mh(fs(q3) + " − " + fs(q1))], ["", "=", mh(fs(iqr))]] });
    return iqr;
  }
  function lRange(Q, data, o) {
    var N = data.length, r = F(data[N - 1] - data[0]), pfx = o.pfx || "d";
    ask(Q, { kind: "spread", part: o.part, hl: [pfx + 1, pfx + N], prompt: "What is the range?", right: r,
      cands: [{ v: F(data[N - 1]), trap: "rangeend" }, { v: F(data[N - 1] - data[1]), trap: "wrongend" }, { v: F(data[N - 1] % 10 - data[0] % 10), trap: "leaf" }, { v: F(data[N - 2] - data[0]), trap: "wrongend" }],
      move: "Range = largest − smallest.<br>`" + data[N - 1] + " − " + data[0] + " = " + fs(r) + "`", so: "Range", row: o.row || "Range", ans: "The range" });
    Q.sol.push({ eqs: [["The range", "=", mh(data[N - 1] + " − " + data[0])], ["", "=", mh(fs(r))]] });
    return r;
  }
  function lMode(Q, data, o) {
    var D = distOf(data), mo = D.mode, cnt = data.filter(function (x) { return x === fnum(mo); }).length, pfx = o.pfx || "d";
    var ps = []; data.forEach(function (x, i) { if (x === fnum(mo)) ps.push(i + 1); });
    ask(Q, { kind: "mode", part: o.part, hl: dIds(ps, pfx), prompt: "What is the mode?", right: mo,
      cands: [{ v: F(cnt), trap: "modefreq" }, { v: F(fnum(mo) % 10), trap: "leaf" }, { v: D.median, trap: "mixmeasure" }, { v: F(data[data.length - 1]), trap: "mixmeasure" }, { v: D.mean, trap: "mixmeasure" }],
      move: "The mode is the datum that occurs most often.<br>`" + fs(mo) + "` occurs `" + cnt + "` times.", so: "Mode", row: o.row || "Mode", ans: "The mode" });
    Q.sol.push({ eqs: [["The mode", "=", mh(fs(mo))]] });
    return mo;
  }
  function lSD(Q, data, o) {
    var D = distOf(data);
    ask(Q, { kind: "spread", part: o.part, hl: o.hl || [], prompt: o.prompt || "What is the standard deviation?", acc: "sd", right: sdStr(D.sd),
      cands: (o.cands || []).concat([{ v: sdStr(D.sx), trap: "sample" }, { v: fnum(D.vr).toPrecision(3), trap: "variance" }, { v: sdStr(distOf(data.slice(1)).sd), trap: "partial" }]),
      move: (o.pre ? o.pre + "<br>" : "") + "Calculator, SD mode: enter the `" + data.length + "` data.<br>Read xσn (or σx) `≈ " + sdLong(D.sd) + "`.",
      so: o.so || "Standard deviation", row: o.row || "Standard deviation", ans: o.ans || "The standard deviation" });
    Q.sol.push({ how: "Calculator, SD mode. Enter the data, then read xσn (or σx)." });
    Q.sol.push({ eqs: [[o.ans || "The standard deviation", "≈", mh(sdStr(D.sd))]] });
    return D.sd;
  }
  // the data of a stem-and-leaf diagram, unknown leaves (letters) replaced by their values
  function fillRows(stems, rows, val) { return rows.map(function (r) { return r.map(function (l) { return typeof l === "string" ? val[l] : l; }); }); }
  function dataOf(stems, rows) { var d = []; rows.forEach(function (r, i) { r.forEach(function (l) { d.push(stems[i] * 10 + l); }); }); return d; }
  function sortedOk(d) { for (var i = 1; i < d.length; i++) if (d[i] < d[i - 1]) return false; return true; }
  // the positions of an unknown letter in the diagram
  function posOf(rows, letter) { var p = 0, out = []; rows.forEach(function (r) { r.forEach(function (l) { p++; if (l === letter) out.push(p); }); }); return out; }
  function pairText(ps) { return listJoin(ps.map(function (p) { return "`(" + p[0] + ", " + p[1] + ")`"; })); }

  /* ---------- Shared moves ---------- */
  // a probability from a list of data: o.cut, o.ge (true: "not less than"), o.words (the event, said in maths)
  function pStep(Q, data, o) {
    var N = data.length, inE = function (x) { return o.ge ? x >= o.cut : x > o.cut; }, other = function (x) { return o.ge ? x > o.cut : x >= o.cut; };
    var fav = data.filter(inE).length, alt = data.filter(other).length, p = F(fav, N), ps = [];
    data.forEach(function (x, i) { if (inE(x)) ps.push(i + 1); });
    ask(Q, { kind: "prob", part: o.part, hl: (o.hl || []).concat(dIds(ps)), prompt: "What is the probability?", acc: "prob", right: p,
      cands: [{ v: F(alt, N), trap: "boundary" }, { v: F(N - fav, N), trap: "complement" }, { v: F(fav, N - fav), trap: "odds" }, { v: F(fav, N - 1), trap: "wrongn" }],
      move: "Probability = number of favourable outcomes ÷ number of all possible outcomes.<br>" + o.words + ": `" + fav + "` of the `" + N + "` data.<br>`{" + fav + "|" + N + "} = " + fp(p) + "`",
      so: "Probability", row: "Probability", ans: "The probability" });
    Q.sol.push({ how: o.words + ": `" + fav + "` data." });
    Q.sol.push({ eqs: [["The probability", "=", mh("{" + fav + "|" + N + "}")]].concat(p.d === N ? [] : [["", "=", mh(fp(p))]]) });
    return p;
  }
  // two people chosen: count all the pairs, count the favourable pairs, then divide (owner, 2026-11-30)
  function pairProb(Q, o) {
    ask(Q, { kind: "prob", part: o.part, hl: o.hlT, prompt: "How many pairs are possible?", right: F(o.total), cands: o.totalCands, move: o.totalMove,
      so: "All pairs", row: "Number of all possible pairs" });
    ask(Q, { kind: "prob", part: o.part, hl: o.hlF, prompt: o.favPrompt, right: F(o.fav), cands: o.favCands, move: o.favMove,
      so: "Favourable pairs", row: "Number of favourable pairs" });
    var p = F(o.fav, o.total);
    ask(Q, { kind: "prob", part: o.part, hl: o.hlF, prompt: "What is the probability?", acc: "prob", right: p,
      cands: [{ v: F(o.total - o.fav, o.total), trap: "complement" }, { v: F(o.fav, o.total - o.fav), trap: "odds" }].concat(o.probCands),
      move: "Probability = number of favourable outcomes ÷ number of all possible outcomes.<br>`{" + o.fav + "|" + o.total + "}" + (p.d === o.total ? "" : " = " + fp(p)) + "`",
      so: "Probability", row: "Probability", ans: "The probability" });
    Q.sol.push({ how: o.solHow });
    Q.sol.push({ p: o.solLines });
    Q.sol.push({ eqs: [["The probability", "=", mh("{" + o.fav + "|" + o.total + "}")]].concat(p.d === o.total ? [] : [["", "=", mh(fp(p))]]) });
    return p;
  }
  // the sum of all the data from the mean: o.M, o.N
  function sumStep(Q, o) {
    var S = o.M * o.N;
    ask(Q, { kind: "mean", part: o.part, hl: o.hl, prompt: "What is the sum of all the data?", right: F(S),
      cands: [{ v: F(o.M), trap: "meansum" }, { v: F(o.M * (o.N - 1)), trap: "wrongn" }, { v: F(o.M * (o.N + 1)), trap: "wrongn" }, o.alt ? { v: F(o.alt * o.N), trap: "mixmeasure" } : null],
      move: "Sum of the data = mean × number of data.<br>`" + o.N + " × " + o.M + " = " + S + "`", so: "Sum", row: o.row || null, unit: o.unit });
    Q.sol.push({ how: "Sum of the data = mean × number of data = `" + o.N + " × " + o.M + " = " + S + "`." });
    return S;
  }
  // an unknown leaf from the sum: K the sum of the other data, leaf letter L in stem s, appearing cnt times
  function leafFromSum(Q, o) {
    var L0 = o.L, s = o.s * 10, cnt = o.cnt || 1, term = (cnt > 1 ? cnt : "") + "(" + s + " + " + L0 + ")", v = (o.S - o.K - cnt * s) / cnt;
    var right = mh(o.K + " + " + term + " = " + o.S);
    choose(Q, { kind: "unknown", part: o.part, hl: o.hl, prompt: "Which equation gives `" + L0 + "`?", right: right,
      cands: [{ html: mh(o.K + " + " + (cnt > 1 ? cnt : "") + L0 + " = " + o.S), trap: "stem" }, { html: mh(o.K + " + " + term + " = " + o.M), trap: "meansum" },
        { html: mh("{" + o.K + " + " + term + "|" + (o.N - 1) + "} = " + o.M), trap: "wrongn" }, cnt > 1 ? { html: mh(o.K + " + (" + s + " + " + L0 + ") = " + o.S), trap: "count" } : null],
      move: "The other data add up to `" + o.K + "`.<br>" + plainEq(right) + "<br>`" + L0 + " = " + v + "`", so: { l: "`" + L0 + "`", r: mh(v) } });
    addRow(Q, { t: "num", part: o.part, label: "`" + L0 + "`", acc: "val", ans: F(v), wrong: [{ v: F((o.S - o.K) / cnt), trap: "stem" }] });
    Q.sol.push({ eqs: [[mh(o.K + " + " + term), "=", mh(o.S)], [mh(L0), "=", mh(v)]] });
    Q.facts.push("`" + L0 + " = " + v + "`");
    return v;
  }
  // two more data: the new mean M2 and the new range R + inc fix them (2015 Q12, Mock 1 Q12). x and y are their letters.
  function twoNew(Q, o) {
    var d = o.data, N = d.length, mn = d[0], mx = d[N - 1], R = mx - mn, R2 = R + o.inc, S2 = (N + 2) * o.M2 - N * o.M, x = o.x, y = o.y;
    var cs = [];
    var y1 = mn + R2, x1 = S2 - y1; cs.push({ k: "max", x: x1, y: y1, ok: x1 >= mn && x1 <= y1, text: "`" + y + " = " + y1 + "`, the new largest. Then `" + x + " = " + x1 + "`." });
    var x2 = mx - R2, y2 = S2 - x2; cs.push({ k: "min", x: x2, y: y2, ok: x2 <= y2 && y2 <= mx, text: "`" + x + " = " + x2 + "`, the new smallest. Then `" + y + " = " + y2 + "`." });
    var good = cs.filter(function (c) { return c.ok; })[0], bad = cs.filter(function (c) { return !c.ok; })[0];
    ask(Q, { kind: "change", part: o.part, hl: o.hl, prompt: "Let `" + x + "` and `" + y + "` be the two new data, `" + x + " ≤ " + y + "`. What is `" + x + " + " + y + "`?", right: F(S2),
      cands: [{ v: F((N + 2) * o.M2), trap: "sumknown" }, { v: F(2 * o.M2), trap: "pairmean" }, { v: F((N + 1) * o.M2 - N * o.M), trap: "wrongn" }, o.M2 !== o.M ? { v: F(2 * o.M), trap: "target" } : { v: F(S2 + o.inc), trap: "target" }],
      move: "New sum: `" + (N + 2) + " × " + o.M2 + " = " + (N + 2) * o.M2 + "`. Old sum: `" + N + " × " + o.M + " = " + N * o.M + "`.<br>`" + x + " + " + y + " = " + (N + 2) * o.M2 + " − " + N * o.M + " = " + S2 + "`",
      so: "`" + x + " + " + y + "`", row: "Sum of the two new " + o.noun + "s" });
    var half = S2 / 2;
    choose(Q, { kind: "cases", part: o.part, hl: o.hl.concat(["d1", "d" + N]), prompt: "The new range is `" + R2 + "`. Which case works?", right: mt(good.text),
      cands: [{ html: mt(bad.text), trap: "nocheck" }, half % 1 === 0 ? { html: mt("`" + x + " = " + y + " = " + half + "`."), trap: "pairmean" } : null,
        { html: mt("`" + x + " = " + (mn - 1) + "` and `" + y + " = " + (mx + 1) + "`."), trap: "nocheck" }],
      move: cs.map(function (c) { return (c.k === "max" ? "New largest `" + y + " = " + mn + " + " + R2 + " = " + y1 + "`, so `" + x + " = " + x1 + "`: " : "New smallest `" + x + " = " + mx + " − " + R2 + " = " + x2 + "`, so `" + y + " = " + y2 + "`: ") + (c.ok ? "accepted." : "rejected."); }).join("<br>"),
      so: { l: "`" + x + "`, `" + y + "`", r: mh(good.x + ", " + good.y) } });
    addRow(Q, { t: "num", part: o.part, label: "Smaller new " + o.noun, acc: "val", ans: F(good.x), wrong: [{ v: F(bad.x), trap: "nocheck" }] });
    addRow(Q, { t: "num", part: o.part, label: "Larger new " + o.noun, acc: "val", ans: F(good.y), wrong: [{ v: F(bad.y), trap: "nocheck" }] });
    Q.answers.push(PL(Q, o.part) + mt("`" + good.x + "` " + o.unit + " and `" + good.y + "` " + o.unit));
    Q.sol.push({ how: "Let `" + x + "` " + o.unit + " and `" + y + "` " + o.unit + " be the two new data, where `" + x + " ≤ " + y + "`." });
    Q.sol.push({ eqs: [[mh("{" + x + " + " + y + " + " + o.M + "(" + N + ")|" + (N + 2) + "}"), "=", mh(String(o.M2))], [mh(x + " + " + y), "=", mh(S2)]] });
    Q.sol.push({ how: "The new range is `" + R2 + "`. Try each end." });
    Q.sol.push({ p: cs.map(function (c) {
      return c.k === "max" ? "If `" + y + " = " + y1 + "` (the new largest), then `" + x + " = " + x1 + "`: " + (c.ok ? "this works." : "rejected, the range would not be `" + R2 + "`.")
        : "If `" + x + " = " + x2 + "` (the new smallest), then `" + y + " = " + y2 + "`: " + (c.ok ? "this works." : "rejected, the range would not be `" + R2 + "`."); }) });
    Q.sol.push({ p: ["Thus, the two new data are `" + good.x + "` and `" + good.y + "`."] });
    return good;
  }
  // the possible pairs of two unknown leaves, and the wrong sets students give
  function pairsStep(Q, o) {
    var right = mt(pairText(o.pairs));
    var c = [{ html: mt(pairText([o.pairs[0]]) + " only"), trap: "onecase" }];
    (o.extra || []).forEach(function (e) { if (e.pairs.length) c.push({ html: mt(pairText(e.pairs)), trap: e.trap }); });
    c.push({ html: mt(pairText([o.pairs[o.pairs.length - 1]]) + " only"), trap: "onecase" });
    if (o.pairs.length > 2) c.push({ html: mt(pairText(o.pairs.slice(0, 2))), trap: "onecase" });
    choose(Q, { kind: "cases", part: o.part, hl: o.hl, prompt: o.prompt, right: right, cands: c, move: o.move + "<br>So `(" + o.L[0] + ", " + o.L[1] + ")` is " + pairText(o.pairs).replace(/ and /, " or ") + ".",
      so: { l: "`(" + o.L[0] + ", " + o.L[1] + ")`", r: mt(pairText(o.pairs).replace(/ and /, " or ")) } });
    addRow(Q, { t: "num", part: o.part, label: "Smallest possible `" + o.L[0] + "`", acc: "val", ans: F(o.pairs[0][0]), wrong: [{ v: F(o.pairs[o.pairs.length - 1][0]), trap: "swap" }] });
    addRow(Q, { t: "num", part: o.part, label: "Greatest possible `" + o.L[0] + "`", acc: "val", ans: F(o.pairs[o.pairs.length - 1][0]), wrong: [{ v: F(o.pairs[0][0]), trap: "swap" }] });
    Q.answers.push(PL(Q, o.part) + mt("`(" + o.L[0] + ", " + o.L[1] + ")` = " + pairText(o.pairs).replace(/ and /, " or ")));
    Q.facts.push("`(" + o.L[0] + ", " + o.L[1] + ")` = " + pairText(o.pairs).replace(/ and /, " or "));
  }
  function finish(key, real, nm, Q, stem, extra) {
    var f = FORMS[key];
    var it = { form: key, paper: f.paper, label: real ? f.paper : "Like DSE " + f.paper, real: !!real, family: f.fam, nums: nm,
      stem: stem, steps: Q.steps, solution: Q.sol, rows: Q.rows, answers: Q.answers, check: Q.check, faster: Q.faster, start: START[f.fam] };
    for (var k in extra || {}) it[k] = extra[k];
    return it;
  }
  function bt(v) { return "`" + v + "`"; }

  /* ---------- The 17 question forms ---------- */
  // 2012 Q10: all the data given; four more data with a given mean; can the median stay the same?
  function b2012(nm, real) {
    var Q = Ctx(["(a) ", "(b)(i) ", "(b)(ii) "]), data = dataOf(nm.stems, nm.rows), N = data.length, D = distOf(data), M = D.mean, Md = D.median;
    var m4 = nm.m4, k1 = nm.k1, k2 = nm.k2, md = fs(Md);
    var stem = ql("Tom conducts a survey on the numbers of hours spent on doing homework in a week by secondary students. Questionnaires are sent out and twenty of them are returned. The stem-and-leaf diagram below shows the numbers of hours recorded in the twenty questionnaires:") +
      stemLeaf(nm) + qpart(0, "(a) Find the mean and the median of the numbers of hours recorded in the twenty questionnaires.") +
      qpart(1, "(b) Tom receives four more questionnaires. He finds that " + hp("g1", "the mean of the numbers of hours recorded in these four questionnaires is " + mh(m4)) + ". It is found that " +
        hp("g2", "the numbers of hours recorded in two of these four questionnaires are " + mh(k1) + " and " + mh(k2)) + ".<br>(i) Write down the mean of the numbers of hours recorded in the twenty-four questionnaires.") +
      qpart(2, "(ii) Is it possible that the median of the numbers of hours recorded in the twenty-four questionnaires is the same as the median found in (a)? Explain your answer.");
    Q.sol.push({ part: "(a)" });
    lMean(Q, data, { part: 0, stems: nm.stems, rows: nm.rows }); lMedian(Q, data, { part: 0 });
    Q.facts.push("the mean is `" + fs(M) + "`, the median `" + md + "`");
    Q.sol.push({ part: "(b)(i)" });
    var S0 = fmul(M, F(N)), S4 = 4 * m4, M24 = fdiv(fadd(S0, F(S4)), F(N + 4));
    ask(Q, { kind: "change", part: 1, hl: ["g1"], prompt: "What is the mean of the `" + (N + 4) + "` data?", right: M24,
      cands: [{ v: fdiv(fadd(S0, F(S4)), F(N)), trap: "oldn" }, { v: fdiv(fadd(S0, F(k1 + k2)), F(N + 2)), trap: "partial" }, { v: fdiv(fadd(S0, F(S4)), F(N + 2)), trap: "wrongn" }, { v: fdiv(fadd(S0, F(m4)), F(N + 1)), trap: "sumonce" }],
      move: "Old sum: `" + N + " × " + fs(M) + " = " + fs(S0) + "`. The four add `4 × " + m4 + " = " + S4 + "`.<br>`{" + fs(S0) + " + " + S4 + "|" + (N + 4) + "} = " + fs(M24) + "`",
      so: "New mean", row: "Mean of the `" + (N + 4) + "` data", ans: "The new mean" });
    Q.sol.push({ eqs: [["The new mean", "=", mh("{" + N + "(" + fs(M) + ") + 4(" + m4 + ")|" + (N + 4) + "}")], ["", "=", mh(fs(M24))]] });
    Q.sol.push({ part: "(b)(ii)" });
    var S = S4 - k1 - k2, two = fmul(Md, F(2)), P = qpos(N + 4);
    ask(Q, { kind: "change", part: 2, hl: ["g1", "g2"], prompt: "Let `a` and `b` be the other two numbers of hours.<br>What is `a + b`?", right: F(S),
      cands: [{ v: F(S4), trap: "partial" }, { v: F(2 * m4), trap: "pairmean" }, { v: F(S4 - k1), trap: "partial" }],
      move: "Sum of the four: `4 × " + m4 + " = " + S4 + "`.<br>`a + b = " + S4 + " − " + k1 + " − " + k2 + " = " + S + "`", so: "`a + b`", row: "Sum of the other two questionnaires" });
    var need = mt("`a ≤ " + md + "` and `b ≤ " + md + "`");
    choose(Q, { kind: "claim", part: 2, hl: ["g2"].concat(dIds(qpos(N).med)), prompt: "For the median to stay `" + md + "`, what must be true?", right: need,
      cands: [{ html: mt("`a ≥ " + md + "` and `b ≥ " + md + "`"), trap: "medianside" }, { html: mt("`a + b = " + fs(two) + "`"), trap: "sumrule" }, { html: mt("`a = " + md + "` and `b = " + md + "`"), trap: "toostrict" }],
      move: "`" + k1 + "` and `" + k2 + "` are above `" + md + "`.<br>The new median is the mean of the `" + nth(P.med[0]) + "` and `" + nth(P.med[1]) + "` data.<br>Both stay `" + md + "` only if `a ≤ " + md + "` and `b ≤ " + md + "`.",
      so: { l: "Same median", r: need } });
    choose(Q, { kind: "claim", part: 2, hl: ["g1", "g2"], prompt: "Is it possible?",
      right: mt("Then `a + b ≤ " + fs(two) + "`, but `a + b = " + S + "`. Not possible."),
      cands: [{ html: mt("Then `a + b ≤ " + fs(two) + "`, but `a + b = " + S + "`. Possible."), trap: "decide" }, { html: mt("The mean is still `" + fs(M24) + "`, so the median stays. Possible."), trap: "mixmeasure" },
        { html: mt("`a` and `b` can be any numbers. Possible."), trap: "nocheck" }],
      move: "`a ≤ " + md + "` and `b ≤ " + md + "` give `a + b ≤ " + fs(two) + "`.<br>But `a + b = " + S + "`.<br>So it is not possible." });
    verdictRow(Q, 2, "Is it possible?", "Possible", "Not possible", "no");
    Q.answers.push("(b)(ii) " + mt("`a + b = " + S + " > " + fs(two) + "`: not possible."));
    Q.sol.push({ how: "Let `a` and `b` be the other two numbers of hours." });
    Q.sol.push({ eqs: [[mh("{a + b + " + k1 + " + " + k2 + "|4}"), "=", mh(m4)], [mh("a + b"), "=", mh(S)]] });
    Q.sol.push({ how: "If the two medians are the same, then `a ≤ " + md + "` and `b ≤ " + md + "`." });
    Q.sol.push({ p: ["Then `a + b ≤ " + fs(two) + "`.", "This is impossible, since `a + b = " + S + "`.", "Thus, it is not possible that the two medians are the same."] });
    return finish("2012", real, nm, Q, stem, { data: data });
  }

  // 2013 Q10: (a) a list of data; (b) a stem-and-leaf diagram with two unknown leaves, the range given
  function b2013(nm, real) {
    var Q = Ctx(["(a) ", "(b)(i) ", "(b)(ii) "]), A = nm.A, R = nm.R, rows = nm.rows, st = nm.stems, last = rows.length - 1, G = nm.gap;
    var lo = st[0] * 10, hi = st[last] * 10, aHi = rows[0][1], bLo = rows[last][rows[last].length - 2], dd = R - (hi - lo), NB = 0;
    rows.forEach(function (r) { NB += r.length; });
    function pairsIn(aMax, bMin, bMax) { var o = []; for (var a = 0; a <= aMax; a++) { var b = a + dd; if (b >= bMin && b <= bMax) o.push([a, b]); } return o; }
    var pairs = pairsIn(aHi, bLo, 9);
    var stem = ql("The ages of the members of Committee " + mh("A") + " are shown as follows:") + listTable(A) +
      qpart(0, "(a) Write down the median and the mode of the ages of the members of Committee " + mh("A") + ".") +
      qpart(1, "(b) The stem-and-leaf diagram below shows the distribution of the ages of the members of Committee " + mh("B") + ". " + hp("g1", "It is given that the range of this distribution is " + mh(R)) + ".") +
      stemLeaf(nm) + qpart(1, "(i) Find " + mh("a") + " and " + mh("b") + ".") +
      qpart(2, "(ii) From each committee, a member is randomly selected as the representative of that committee. " + hp("g2", "The two representatives can join a competition when the difference of their ages exceeds " + mh(G)) +
        ". Find the probability that these two representatives can join the competition.");
    Q.sol.push({ part: "(a)" });
    lMedian(Q, A, { part: 0, pfx: "e" }); lMode(Q, A, { part: 0, pfx: "e" });
    Q.sol.push({ part: "(b)(i)" });
    var eqR = mh("(" + hi + " + b) − (" + lo + " + a) = " + R), second = lo + rows[0][1];
    choose(Q, { kind: "unknown", part: 1, hl: ["g1", "d1", "d" + NB], prompt: "Which equation does the range give?", right: eqR,
      cands: [{ html: mh("b − a = " + R), trap: "stem" }, { html: mh("(" + hi + " + b) − " + second + " = " + R), trap: "wrongend" }, { html: mh("(" + lo + " + a) − (" + hi + " + b) = " + R), trap: "backwards" }],
      move: "Range = largest − smallest.<br>Largest: `" + hi + " + b`. Smallest: `" + lo + " + a`.<br>" + plainEq(eqR) + "<br>So `b − a = " + dd + "`.", so: { l: "`b − a`", r: mh(dd) } });
    addRow(Q, { t: "num", part: 1, label: "`b − a`", acc: "val", ans: F(dd), wrong: [{ v: F(R), trap: "stem" }] });
    pairsStep(Q, { part: 1, L: ["a", "b"], pairs: pairs, hl: ["d1", "d2", "d" + (NB - 1), "d" + NB], prompt: "`b − a = " + dd + "`. Which pairs `(a, b)` are possible?",
      extra: [{ pairs: pairsIn(aHi, bLo, 9 + 3).filter(function (p) { return p[1] > 9; }).length ? pairsIn(aHi, bLo, 12) : [], trap: "leaflimit" }, { pairs: pairsIn(9, 0, 9), trap: "leaflimit" }],
      move: "A leaf is a whole number from `0` to `9`, in order.<br>So `0 ≤ a ≤ " + aHi + "` and `" + bLo + " ≤ b ≤ 9`." });
    Q.sol.push({ how: "Range = largest − smallest. A leaf is a whole number, in order: `0 ≤ a ≤ " + aHi + "` and `" + bLo + " ≤ b ≤ 9`." });
    Q.sol.push({ eqs: [[mh("(" + hi + " + b) − (" + lo + " + a)"), "=", mh(R)], [mh("b − a"), "=", mh(dd)]] });
    Q.sol.push({ p: ["Thus, `(a, b)` = " + pairText(pairs).replace(/ and /, " or ") + "."] });
    // (b)(ii): one from each committee; count the pairs more than G apart (the same for every possible (a, b))
    Q.sol.push({ part: "(b)(ii)" });
    var NA = A.length, aMin = pairs[0][0], aMax = pairs[pairs.length - 1][0], bMin = pairs[0][1], bMax = pairs[pairs.length - 1][1];
    function favOf(p, test) { var B = dataOf(st, fillRows(st, rows, { a: p[0], b: p[1] })), c = 0; B.forEach(function (y) { A.forEach(function (x) { if (test(x, y)) c++; }); }); return c; }
    var far = function (x, y) { return Math.abs(x - y) > G; }, favs = pairs.map(function (p) { return favOf(p, far); }), fav = favs[0];
    var B0 = dataOf(st, fillRows(st, rows, { a: pairs[0][0], b: pairs[0][1] })), lines = [], people = 0, pos = 0;
    rows.forEach(function (r, i) { r.forEach(function (l) {
      var y = B0[pos++], name = typeof l === "string" ? "`" + st[i] * 10 + " + " + l + "` (`" + (st[i] * 10 + (l === "a" ? aMin : bMin)) + "` to `" + (st[i] * 10 + (l === "a" ? aMax : bMax)) + "`)" : "`" + y + "`";
      var ys = typeof l === "string" ? pairs.map(function (p) { return st[i] * 10 + (l === "a" ? p[0] : p[1]); }) : [y];
      var hit = A.filter(function (x) { return far(x, ys[0]); });
      if (hit.length) { people++; lines.push(name + " with " + listJoin(hit.map(bt)) + ": `" + hit.length + "`"); }
    }); });
    pairProb(Q, { part: 2, hlT: ["g2"], hlF: ["g2"], total: NA * NB, fav: fav,
      totalCands: [{ v: F(NA + NB), trap: "addpairs" }, { v: F((NA + NB) * (NA + NB - 1) / 2), trap: "onegroup" }, { v: F(2 * NA * NB), trap: "ordered" }],
      totalMove: "One member from each committee: pair each of the `" + NA + "` in `A` with each of the `" + NB + "` in `B`.<br>`" + NA + " × " + NB + " = " + NA * NB + "`",
      favPrompt: "How many pairs have ages more than `" + G + "` apart?",
      favCands: [{ v: F(favOf(pairs[0], function (x, y) { return Math.abs(x - y) >= G; })), trap: "boundary" }, { v: F(favOf(pairs[0], function (x, y) { return y - x > G; })), trap: "onesided" },
        { v: F(favOf(pairs[0], function (x, y) { return x - y > G; })), trap: "onesided" }, { v: F(people), trap: "people" }],
      favMove: "Go through the ages in `B`. For each, count the ages in `A` more than `" + G + "` away.<br>" + lines.join("<br>") + "<br>Every possible `(a, b)` gives `" + fav + "` pairs.",
      probCands: [{ v: F(fav, NA + NB), trap: "addpairs" }, { v: F(people, NA * NB), trap: "people" }],
      solHow: "Count the favourable pairs: one age from `A` and one from `B`, more than `" + G + "` apart.",
      solLines: lines.map(function (l) { return l + "."; }).concat(["Number of favourable pairs `= " + fav + "`, for every possible `(a, b)`. Number of all possible pairs `= " + NA + " × " + NB + " = " + NA * NB + "`."]) });
    return finish("2013", real, nm, Q, stem, { pairs: pairs, favs: favs });
  }

  // 2014 Q11: a box-and-whisker diagram and the mean; four data removed, the new mean and median
  function b2014(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), v = nm.v, M = nm.M, N = 33, rem = nm.rem, sr = sumArr(rem), S = N * M, M2 = F(S - sr, N - 4);
    var stem = ql("There are " + mh(N) + " paintings in an art gallery. The box-and-whisker diagram below shows the distribution of the prices (in thousand dollars) of the paintings in the art gallery. " +
        hp("g1", "It is given that the mean of this distribution is " + mh(M) + " thousand dollars") + ".") +
      boxSvg({ v: v, lab: v.map(String), unit: "Price (thousand dollars)", aria: "Box-and-whisker diagram: smallest " + v[0] + ", lower quartile " + v[1] + ", median " + v[2] + ", upper quartile " + v[3] + ", largest " + v[4] }) +
      qpart(0, "(a) Find the range and the inter-quartile range of the above distribution.") +
      qpart(1, "(b) " + hp("g2", "Four paintings of respective prices (in thousand dollars) " + mh(rem[0]) + ", " + mh(rem[1]) + ", " + mh(rem[2]) + " and " + mh(rem[3]) + " are now donated to a museum") +
        ". Find the mean and the median of the prices of the remaining paintings in the art gallery.");
    var R = v[4] - v[0], I = v[3] - v[1];
    Q.sol.push({ part: "(a)" });
    ask(Q, { kind: "spread", part: 0, hl: ["b0", "b4"], prompt: "What is the range?", right: F(R), cands: [{ v: F(I), trap: "rangeiqr" }, { v: F(v[4]), trap: "rangeend" }, { v: F(v[4] - v[1]), trap: "wrongend" }],
      move: "Range = largest − smallest.<br>`" + v[4] + " − " + v[0] + " = " + R + "`", so: "Range", row: "Range", unit: "thousand dollars", ans: "The range" });
    ask(Q, { kind: "spread", part: 0, hl: ["b1", "b3"], prompt: "What is the inter-quartile range?", right: F(I), cands: [{ v: F(R), trap: "rangeiqr" }, { v: F(v[3] - v[2]), trap: "halfiqr" }, { v: F(v[2] - v[1]), trap: "halfiqr" }],
      move: "IQR = `Q₃ − Q₁`.<br>`" + v[3] + " − " + v[1] + " = " + I + "`", so: "Inter-quartile range", row: "Inter-quartile range", unit: "thousand dollars", ans: "The inter-quartile range" });
    Q.sol.push({ eqs: [["The range", "=", mh(v[4] + " − " + v[0])], ["", "=", mh(R)], ["The inter-quartile range", "=", mh(v[3] + " − " + v[1])], ["", "=", mh(I)]] });
    Q.sol.push({ part: "(b)" });
    sumStep(Q, { part: 1, hl: ["g1"], M: M, N: N, row: "Sum of the " + N + " prices", unit: "thousand dollars", alt: v[2] });
    ask(Q, { kind: "change", part: 1, hl: ["g1", "g2"], prompt: "What is the new mean?", right: M2,
      cands: [{ v: F(S - sr, N), trap: "oldn" }, { v: F(S, N - 4), trap: "partial" }, { v: F(M), trap: "nochange" }, { v: F(S - sr, N - 2), trap: "wrongn" }],
      move: "New sum = old sum − the four removed.<br>`" + S + " − " + sr + " = " + (S - sr) + "`, and `" + (N - 4) + "` paintings are left.<br>`{" + (S - sr) + "|" + (N - 4) + "} = " + showNum(M2) + "`",
      so: "New mean", row: "New mean", unit: "thousand dollars", ans: "The new mean" });
    Q.sol.push({ eqs: [["The new mean", "=", mh("{(" + N + ")(" + M + ") − " + rem.join(" − ") + "|" + N + " − 4}")], ["", "=", mh(showNum(M2))]] });
    var below = rem.filter(function (x) { return x < v[2]; }), above = rem.filter(function (x) { return x > v[2]; });
    choose(Q, { kind: "median", part: 1, hl: ["g2", "b2"], prompt: "What is the new median?",
      right: mt("`" + v[2] + "`: two removed data are below it and two above."),
      cands: [{ html: mt("Less than `" + v[2] + "`: four data are removed."), trap: "shift" }, { html: mt("`" + showNum(M2) + "`, the same as the new mean."), trap: "mixmeasure" }, { html: mt("It cannot be found: the data are not all given."), trap: "cantfind" }],
      move: "The median was the `17`th datum, `" + v[2] + "`.<br>`" + below.join("` and `") + "` are below `" + v[2] + "`. `" + above.join("` and `") + "` are above.<br>Two leave from each side, so the median is still `" + v[2] + "`.",
      so: { l: "New median", r: mh(v[2]) } });
    addRow(Q, { t: "num", part: 1, label: "New median", unit: "thousand dollars", acc: "val", ans: F(v[2]), wrong: [{ v: M2, trap: "mixmeasure" }] });
    Q.answers.push("(b) " + mt("The new median is `" + v[2] + "`."));
    Q.sol.push({ how: "`" + below.join("` and `") + "` are less than `" + v[2] + "`. `" + above.join("` and `") + "` are greater than `" + v[2] + "`." });
    Q.sol.push({ eqs: [["The new median", "=", mh(v[2])]] });
    return finish("2014", real, nm, Q, stem, { M2: M2 });
  }

  // 2015 Q12: all the data given; two more data raise the mean and the range by 1
  function b2015(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), data = dataOf(nm.stems, nm.rows), D = distOf(data), M = fnum(D.mean);
    var stem = ql("The stem-and-leaf diagram below shows the distribution of the weights (in kg) of the students in a football club.") + stemLeaf(nm) +
      qpart(0, "(a) Find the mean, the median and the range of the above distribution.") +
      qpart(1, "(b) Two more students now join the club. It is found that " + hp("g1", "both the mean and the range of the distribution of the weights are increased by " + mh(1) + " kg") + ". Find the weight of each of these two students.");
    Q.sol.push({ part: "(a)" });
    lMean(Q, data, { part: 0, stems: nm.stems, rows: nm.rows }); lMedian(Q, data, { part: 0 }); lRange(Q, data, { part: 0 });
    Q.facts.push("the mean is `" + M + "`, the range `" + (data[data.length - 1] - data[0]) + "`");
    Q.sol.push({ part: "(b)" });
    twoNew(Q, { part: 1, data: data, M: M, M2: M + 1, inc: 1, x: "a", y: "b", unit: "kg", noun: "weight", hl: ["g1"] });
    return finish("2015", real, nm, Q, stem, { data: data });
  }

  // 2016 Q12: a bar chart with two unknown frequencies; the median is halfway between two values;
  // four different new data keep the range: the greatest median and the least mean
  function b2016(nm, real) {
    var Q = Ctx(["(a) ", "(b)(i) ", "(b)(ii) "]), x0 = nm.x0, xs = range(x0, x0 + 4), f = nm.f, med = x0 + 1.5, dd = f[2] + f[4] - f[0];
    function pairsWhere(aOk, bOk) { var o = []; for (var b = 0; b <= 60; b++) { var a = b + dd; if (a > 0 && aOk(a) && bOk(b)) o.push([a, b]); } return o; }
    var pairs = pairsWhere(function (a) { return a > nm.aLo; }, function (b) { return b > nm.bLo && b < nm.bHi; });
    var loose = pairsWhere(function (a) { return a >= nm.aLo; }, function (b) { return b >= nm.bLo && b <= nm.bHi; });
    var am = (pairs[0][0] + pairs[pairs.length - 1][0]) / 2, bm = am - dd, top = Math.max(f[0], f[2], am) * 1.18;
    var fl = [f[0], "a", f[2], "b", f[4]];
    var stem = ql("The bar chart below shows the distribution of the ages of the children in a group, where " + hp("g1", mh("a > " + nm.aLo) + " and " + mh(nm.bLo + " < b < " + nm.bHi)) + ". " +
        hp("g2", "The median of the ages of the children in the group is " + mh(n(med))) + ".") +
      barSvg({ xs: xs, fv: [f[0], am, f[2], bm, f[4]], fl: fl, step: 0, top: top, xlab: "Age", ylab: "Number of children", title: "Distribution of the ages of the children in the group",
        aria: "Bar chart: " + xs.map(function (x, i) { return "age " + x + ", " + fl[i] + " children"; }).join("; ") }) +
      qpart(0, "(a) Find " + mh("a") + " and " + mh("b") + ".") +
      qpart(1, "(b) Four more children now join the group. It is found that " + hp("g3", "the ages of these four children are all different and the range of the ages of the children in the group remains unchanged") + ". Find<br>(i) the greatest possible median of the ages of the children in the group,") +
      qpart(2, "(ii) the least possible mean of the ages of the children in the group.");
    Q.sol.push({ part: "(a)" });
    var eq = mh(f[0] + " + a = " + f[2] + " + b + " + f[4]);
    choose(Q, { kind: "unknown", part: 0, hl: ["g2", "c0", "c1", "c2", "c3", "c4"], prompt: "Which equation does the median `" + n(med) + "` give?", right: eq,
      cands: [{ html: mh(f[0] + " + a + " + f[2] + " = b + " + f[4]), trap: "mediansplit" }, { html: mh(f[0] + " + a < " + f[2] + " + b + " + f[4]), trap: "halfway" }, { html: mh(f[0] + " + a = b + " + f[4]), trap: "column" }],
      move: "`" + n(med) + "` is halfway between `" + xs[1] + "` and `" + xs[2] + "`.<br>Children aged `" + xs[1] + "` or below = children aged `" + xs[2] + "` or above.<br>" + plainEq(eq) + "<br>So `a − b = " + dd + "`.",
      so: { l: "`a − b`", r: mh(dd) } });
    addRow(Q, { t: "num", part: 0, label: "`a − b`", acc: "val", ans: F(dd), wrong: [{ v: F(f[2] + f[4] + f[0]), trap: "mediansplit" }, { v: F(f[4] - f[0]), trap: "column" }] });
    pairsStep(Q, { part: 0, L: ["a", "b"], pairs: pairs, hl: ["g1"], prompt: "`a − b = " + dd + "`. Which pairs `(a, b)` are possible?", extra: [{ pairs: loose, trap: "boundary" }],
      move: "`a = b + " + dd + "`, with `a > " + nm.aLo + "` and `" + nm.bLo + " < b < " + nm.bHi + "`." });
    Q.sol.push({ how: "`" + n(med) + "` is halfway between `" + xs[1] + "` and `" + xs[2] + "`: as many children are aged `" + xs[1] + "` or below as `" + xs[2] + "` or above." });
    Q.sol.push({ eqs: [[mh(f[0] + " + a"), "=", mh(f[2] + " + b + " + f[4])], [mh("a"), "=", mh("b + " + dd)]] });
    Q.sol.push({ p: ["Since `a > " + nm.aLo + "` and `" + nm.bLo + " < b < " + nm.bHi + "`, `(a, b)` = " + pairText(pairs).replace(/ and /, " or ") + "."] });
    // (b): every case
    function distWith(p, add) { var g = [f[0], p[0], f[2], p[1], f[4]]; add.forEach(function (x) { g[x - x0]++; }); return Dist(xs, g); }
    var big = xs.slice(1), small = xs.slice(0, 4), same = [xs[4], xs[4], xs[4], xs[4]];
    var meds = pairs.map(function (p) { return distWith(p, big).median; }), means = pairs.map(function (p) { return distWith(p, small).mean; });
    var gm = meds.reduce(function (a, b) { return fnum(b) > fnum(a) ? b : a; }), lm = means.reduce(function (a, b) { return fnum(b) < fnum(a) ? b : a; });
    function ages(a) { return mt(listJoin(a.map(bt))); }
    Q.sol.push({ part: "(b)(i)" });
    choose(Q, { kind: "cases", part: 1, hl: ["g3"], prompt: "Which four ages give the greatest median?", right: ages(big),
      cands: [{ html: ages(same), trap: "different" }, { html: ages(small), trap: "wrongend" }, { html: ages(range(x0 + 5, x0 + 8)), trap: "keeprange" }],
      move: "The four ages are different, from `" + xs[0] + "` to `" + xs[4] + "`, so the range stays.<br>Larger ages push the median up: take " + listJoin(big.map(bt)) + ".", so: { l: "Add", r: ages(big) } });
    var mvLines = pairs.map(function (p, i) { var Dx = distWith(p, big); return "`(a, b) = (" + p[0] + ", " + p[1] + ")`: `N = " + Dx.N + "`, median `" + showNum(Dx.median) + "`."; });
    ask(Q, { kind: "cases", part: 1, hl: ["g3"], prompt: "What is the greatest possible median?", right: gm,
      cands: meds.map(function (m) { return { v: m, trap: "onecase" }; }).concat([{ v: F(med * 2, 2), trap: "nochange" }, { v: distWith(pairs[0], small).median, trap: "wrongend" }, { v: distWith(pairs[0], same).median, trap: "different" },
        { v: distWith(pairs[0], big).mean, trap: "mixmeasure" }, { v: fadd(gm, F(1, 2)), trap: "position" }, { v: F(xs[4]), trap: "position" }]),
      move: "Add " + listJoin(big.map(bt)) + " in each case.<br>" + mvLines.join("<br>") + "<br>The greatest is `" + showNum(gm) + "`.", so: "Greatest median", row: "Greatest possible median", ans: "The greatest possible median" });
    Q.sol.push({ how: "The median is the greatest when the four ages are " + listJoin(big.map(bt)) + "." });
    Q.sol.push({ p: mvLines.concat(["The greatest possible median is `" + showNum(gm) + "`."]) });
    Q.sol.push({ part: "(b)(ii)" });
    choose(Q, { kind: "cases", part: 2, hl: ["g3"], prompt: "Which four ages give the least mean?", right: ages(small),
      cands: [{ html: ages([xs[0], xs[0], xs[0], xs[0]]), trap: "different" }, { html: ages(big), trap: "wrongend" }, { html: ages(range(x0 - 4, x0 - 1)), trap: "keeprange" }],
      move: "Smaller ages make the mean smaller.<br>They must be different and keep the range: take " + listJoin(small.map(bt)) + ".", so: { l: "Add", r: ages(small) } });
    var mnLines = pairs.map(function (p) { var Dx = distWith(p, small); return "`(a, b) = (" + p[0] + ", " + p[1] + ")`: mean `" + (fdec(Dx.mean) !== null ? "= " + fdec(Dx.mean) : "≈ " + Number(fnum(Dx.mean)).toPrecision(6)) + "`."; });
    ask(Q, { kind: "cases", part: 2, hl: ["g3"], prompt: "What is the least possible mean?", right: lm,
      cands: means.map(function (m) { return { v: m, trap: "onecase" }; }).concat([{ v: distWith(pairs[0], big).mean, trap: "wrongend" }, { v: Dist(xs, [f[0], pairs[0][0], f[2], pairs[0][1], f[4]]).mean, trap: "nochange" },
        { v: distWith(pairs[0], [xs[0], xs[0], xs[0], xs[0]]).mean, trap: "different" }, { v: distWith(pairs[pairs.length - 1], big).mean, trap: "wrongend" }, { v: distWith(pairs[0], small).median, trap: "mixmeasure" }]),
      move: "Add " + listJoin(small.map(bt)) + " and try each case.<br>" + mnLines.join("<br>") + "<br>The least is `" + showNum(lm) + "`.", so: "Least mean", row: "Least possible mean", ans: "The least possible mean" });
    Q.sol.push({ how: "The mean is the least when the four ages are " + listJoin(small.map(bt)) + ". Try each case of (a)." });
    Q.sol.push({ p: mnLines.concat(["The least possible mean is `" + showNum(lm) + "`."]) });
    Q.check.push("For each case, SD mode: enter each age with its frequency.<br>`x̄` gives the mean.");
    return finish("2016", real, nm, Q, stem, { pairs: pairs, gm: gm, lm: lm });
  }

  // 2017 Q11: two unknown leaves; the mean and the range are given
  function b2017(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), st = nm.stems, rows = nm.rows, data = dataOf(st, fillRows(st, rows, nm.val)), N = data.length, M = nm.M;
    var mn = data[0], hiS = st[st.length - 1] * 10, R = data[N - 1] - mn, b = nm.val.b, sb = hiS + b;
    var stem = ql("The stem-and-leaf diagram below shows the distribution of the hourly wages (in dollars) of the workers in a group.") + stemLeaf(nm) +
      ql("It is given that the mean and the range of the above distribution are " + hp("g1", "$" + mh(M)) + " and " + hp("g2", "$" + mh(R)) + " respectively.") +
      qpart(0, "(a) Find the median and the standard deviation of the above distribution.") +
      qpart(1, "(b) If a worker is randomly selected from the group, find the probability that " + hp("e", "the hourly wage of the selected worker exceeds $" + mh(M)) + ".");
    Q.sol.push({ part: "(a)" });
    var aPos = posOf(rows, "a")[0], aS = st[1] * 10;
    var eqR = mh("(" + hiS + " + b) − " + mn + " = " + R);
    choose(Q, { kind: "unknown", part: 0, hl: ["g2", "d1", "d" + N], prompt: "Which equation does the range give?", right: eqR,
      cands: [{ html: mh("b − " + (mn % 10) + " = " + R), trap: "stem" }, { html: mh("(" + hiS + " + b) − (" + aS + " + a) = " + R), trap: "wrongend" }, { html: mh(mn + " − (" + hiS + " + b) = " + R), trap: "backwards" }],
      move: "Two conditions: the range has one unknown, so use it first.<br>Largest: `" + hiS + " + b`. Smallest: `" + mn + "`.<br>" + plainEq(eqR) + "<br>`b = " + b + "`", so: { l: "`b`", r: mh(b) } });
    addRow(Q, { t: "num", part: 0, label: "`b`", acc: "val", ans: F(b), wrong: [{ v: F(R + mn % 10), trap: "stem" }] });
    Q.sol.push({ how: "The range has one unknown: use it first." });
    Q.sol.push({ eqs: [[mh("(" + hiS + " + b) − " + mn), "=", mh(R)], [mh("b"), "=", mh(b)]] });
    Q.facts.push("`b = " + b + "`");
    var S = sumStep(Q, { part: 0, hl: ["g1"], M: M, N: N });
    var K = sumArr(data) - (aS + nm.val.a);
    leafFromSum(Q, { part: 0, L: "a", s: st[1], S: S, K: K, M: M, N: N, hl: ["g1", "d" + aPos] });
    lMedian(Q, data, { part: 0 }); lSD(Q, data, { part: 0 });
    Q.sol.push({ part: "(b)" });
    pStep(Q, data, { part: 1, cut: M, hl: ["e"], words: "Exceeds `" + M + "`: more than `" + M + "`" });
    return finish("2017", real, nm, Q, stem, { data: data });
  }

  // 2018 Q10: a box-and-whisker diagram with two unknown labels; a claim about the range of combined teams
  function b2018a(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), v = nm.v, R = v[4] - v[0], I = v[3] - v[1], y = nm.y, yr = nm.yr, low = y - yr, gr = v[4] - low;
    var stem = ql("The box-and-whisker diagram below shows the distribution of the ages of the clerks in team " + mh("X") + " of a company. " +
        hp("g1", "It is given that the range and the inter-quartile range of this distribution are " + mh(R) + " and " + mh(I) + " respectively") + ".") +
      boxSvg({ v: v, lab: [String(v[0]), String(v[1]), String(v[2]), "a", "b"], unit: "Age", aria: "Box-and-whisker diagram: smallest " + v[0] + ", lower quartile " + v[1] + ", median " + v[2] + ", upper quartile a, largest b" }) +
      qpart(0, "(a) Find " + mh("a") + " and " + mh("b") + ".") +
      qpart(1, "(b) There are five clerks in team " + mh("Y") + " of the company and " + hp("g2", "three of them are of age " + mh(y)) + ". It is given that " + hp("g3", "the range of the ages of the clerks in team " + mh("Y") + " is " + mh(yr)) +
        ". Team " + mh("X") + " and team " + mh("Y") + " are now combined to form a section. The manager of the company claims that " + hp("k", "the range of the ages of the clerks in the section and the range of the ages of the clerks in team " + mh("X") + " must be the same") + ". Do you agree? Explain your answer.");
    function eqo(L0, a, op, b) { return mh(L0 + " = " + a + " " + op + " " + b + " = " + (op === "+" ? a + b : a - b)); }
    Q.sol.push({ part: "(a)" });
    var ra = eqo("a", v[1], "+", I);
    choose(Q, { kind: "unknown", part: 0, hl: ["g1", "b1", "b3"], prompt: "How do you find `a`?", right: ra,
      cands: [{ html: eqo("a", v[2], "+", I), trap: "halfiqr" }, { html: eqo("a", v[0], "+", I), trap: "wrongend" }, { html: eqo("a", v[1], "+", R), trap: "rangeiqr" }],
      move: "`a` is the upper quartile. IQR = `Q₃ − Q₁`.<br>`a − " + v[1] + " = " + I + "`<br>" + plainEq(ra), so: { l: "`a`", r: mh(v[3]) } });
    var rb = eqo("b", v[0], "+", R);
    choose(Q, { kind: "unknown", part: 0, hl: ["g1", "b0", "b4"], prompt: "How do you find `b`?", right: rb,
      cands: [{ html: eqo("b", v[1], "+", R), trap: "wrongend" }, { html: eqo("b", v[3], "+", I), trap: "rangeiqr" }, { html: eqo("b", v[0], "+", I), trap: "rangeiqr" }],
      move: "`b` is the largest age. Range = largest − smallest.<br>`b − " + v[0] + " = " + R + "`<br>" + plainEq(rb), so: { l: "`b`", r: mh(v[4]) } });
    addRow(Q, { t: "num", part: 0, label: "`a`", acc: "val", ans: F(v[3]), wrong: [{ v: F(v[2] + I), trap: "halfiqr" }, { v: F(v[1] + R), trap: "rangeiqr" }] });
    addRow(Q, { t: "num", part: 0, label: "`b`", acc: "val", ans: F(v[4]), wrong: [{ v: F(v[1] + R), trap: "wrongend" }] });
    Q.answers.push("(a) " + mh("a = " + v[3]) + ", " + mh("b = " + v[4]));
    Q.sol.push({ eqs: [[mh("a − " + v[1]), "=", mh(I)], [mh("a"), "=", mh(v[3])], [mh("b − " + v[0]), "=", mh(R)], [mh("b"), "=", mh(v[4])]] });
    Q.facts.push("`a = " + v[3] + "`, `b = " + v[4] + "`");
    Q.sol.push({ part: "(b)" });
    ask(Q, { kind: "cases", part: 1, hl: ["g2", "g3"], prompt: "What is the least possible age in team `Y`?", right: F(low),
      cands: [{ v: F(y), trap: "nochange" }, { v: F(v[0]), trap: "compare" }, { v: F(y + yr), trap: "swap" }, { v: F(yr), trap: "rangeend" }],
      move: "Three clerks in team `Y` are `" + y + "`, and the range is `" + yr + "`.<br>The youngest can be `" + y + " − " + yr + " = " + low + "`.", so: "Youngest in `Y`", row: "Least possible age in team `Y`" });
    ask(Q, { kind: "cases", part: 1, hl: ["b4", "g3"], prompt: "What is the greatest possible range of the section?", right: F(gr),
      cands: [{ v: F(R), trap: "nochange" }, { v: F(R + yr), trap: "addrange" }, { v: F(yr), trap: "compare" }, { v: F(y + yr - low), trap: "compare" }],
      move: "Largest: `" + v[4] + "`. Smallest can be `" + low + "`, below `" + v[0] + "`.<br>`" + v[4] + " − " + low + " = " + gr + "`", so: "Greatest range", row: "Greatest possible range of the section" });
    choose(Q, { kind: "claim", part: 1, hl: ["k"], prompt: "Do you agree?", right: mt("The range can be `" + gr + "`, not `" + R + "`. I disagree."),
      cands: [{ html: mt("The range of team `Y` is `" + yr + " < " + R + "`. I agree."), trap: "compare" }, { html: mt("The ages in team `Y` are near `" + y + "`. I agree."), trap: "nocheck" },
        { html: mt("The range can be `" + gr + "`, not `" + R + "`. I agree."), trap: "decide" }],
      move: "The range of the section can be `" + gr + "`.<br>`" + gr + " ≠ " + R + "`, so the ranges need not be the same: I disagree." });
    verdictRow(Q, 1, "Do you agree?", "I agree", "I disagree", "no");
    Q.answers.push("(b) " + mt("The range can be `" + v[4] + " − " + low + " = " + gr + " ≠ " + R + "`: I disagree."));
    Q.sol.push({ how: "Find the youngest possible clerk in team `Y`." });
    Q.sol.push({ p: ["`" + y + " − " + yr + " = " + low + "`, so the least possible age in team `Y` is `" + low + "`.", "The greatest possible range of the section is `" + v[4] + " − " + low + " = " + gr + " ≠ " + R + "`.", "Thus, I disagree with the claim."] });
    return finish("2018a", real, nm, Q, stem, {});
  }

  // 2018 Q11: a table with an unknown frequency k; the mode, the median or the mean is given
  function b2018b(nm, real) {
    var Q = Ctx(["(a) ", "(b) ", "(c) "]), f = nm.f, xs = [0, 1, 2, 3, 4], Sf = f[0] + f[1] + f[2] + f[3], T = f[0] + 2 * f[1] + 3 * f[2] + 4 * f[3];
    var below = f[0], at2 = f[1], above = f[2] + f[3];
    var lo = Math.max(1, above - below - at2 + 1), hi = below + at2 + above - 2 * below - 1;   // k + below < at + above; above < k + below + at
    hi = at2 + above - below - 1;
    var kMean = T / 2 - Sf;
    var stem = ql("The following table shows the distribution of the numbers of children of some families:") +
      freqTable("Number of children", "Number of families", xs, ["k"].concat(f)) + ql("It is given that " + mh("k") + " is a positive integer.") +
      qpart(0, "(a) If " + hp("g1", "the mode of the distribution is " + mh(2)) + ", write down<br>(i) the least possible value of " + mh("k") + ";<br>(ii) the greatest possible value of " + mh("k") + ".") +
      qpart(1, "(b) If " + hp("g2", "the median of the distribution is " + mh(2)) + ", write down<br>(i) the least possible value of " + mh("k") + ";<br>(ii) the greatest possible value of " + mh("k") + ".") +
      qpart(2, "(c) If " + hp("g3", "the mean of the distribution is " + mh(2)) + ", find the value of " + mh("k") + ".");
    Q.sol.push({ part: "(a)" });
    ask(Q, { kind: "cases", part: 0, hl: ["g1", "c0", "c2"], prompt: "(i) What is the least possible `k`?", right: F(1),
      cands: [{ v: F(0), trap: "positive" }, { v: F(at2 - 1), trap: "swap" }, { v: F(at2), trap: "tiemode" }],
      move: "The mode is `2`: `k` must be less than `" + at2 + "`, the frequency of `2`.<br>`k` is a positive integer, so the least is `1`.", so: "Least `k`", row: "(i) Least possible `k`", ans: "(i) The least `k`" });
    ask(Q, { kind: "cases", part: 0, hl: ["g1", "c0", "c2"], prompt: "(ii) What is the greatest possible `k`?", right: F(at2 - 1),
      cands: [{ v: F(at2), trap: "tiemode" }, { v: F(1), trap: "swap" }, { v: F(at2 - 2), trap: "notleast" }],
      move: "`k < " + at2 + "`: a frequency of `" + at2 + "` would tie with `2`, giving no single mode.<br>So the greatest is `" + (at2 - 1) + "`.", so: "Greatest `k`", row: "(ii) Greatest possible `k`", ans: "(ii) The greatest `k`" });
    Q.sol.push({ p: ["The frequency of `2` must be the greatest: `k < " + at2 + "`.", "(i) The least possible `k` is `1`.", "(ii) The greatest possible `k` is `" + (at2 - 1) + "`."] });
    Q.sol.push({ part: "(b)" });
    var cnt = "Below `2`: `k + " + below + "`. At `2`: `" + at2 + "`. Above `2`: `" + f[2] + " + " + f[3] + " = " + above + "`.";
    var colLo = above - below + 1, colHi = above - below - 1;
    ask(Q, { kind: "cases", part: 1, hl: ["g2", "c0", "c1", "c2", "c3", "c4"], prompt: "(i) What is the least possible `k`?", right: F(lo),
      cands: [{ v: F(lo - 1), trap: "medianrule" }, { v: F(hi), trap: "swap" }, { v: F(colLo), trap: "column" }, { v: F(1), trap: "mixmeasure" }],
      move: cnt + "<br>Above must be fewer than all the rest: `" + above + " < k + " + below + " + " + at2 + "`.<br>So `k > " + (lo - 1) + "`, and the least is `" + lo + "`.", so: "Least `k`", row: "(i) Least possible `k`", ans: "(i) The least `k`" });
    ask(Q, { kind: "cases", part: 1, hl: ["g2", "c0", "c1", "c2", "c3", "c4"], prompt: "(ii) What is the greatest possible `k`?", right: F(hi),
      cands: [{ v: F(hi + 1), trap: "medianrule" }, { v: F(lo), trap: "swap" }, { v: F(colHi), trap: "column" }, { v: F(at2 - 1), trap: "mixmeasure" }],
      move: "Below must be fewer than all the rest: `k + " + below + " < " + at2 + " + " + above + "`.<br>So `k < " + (hi + 1) + "`, and the greatest is `" + hi + "`.", so: "Greatest `k`", row: "(ii) Greatest possible `k`", ans: "(ii) The greatest `k`" });
    Q.sol.push({ how: "The median is `2`. The data below `2` are fewer than all the rest. So are the data above `2`." });
    Q.sol.push({ p: [cnt] });
    Q.sol.push({ eqs: [[mh(above), "<", mh("k + " + below + " + " + at2)], [mh("k"), ">", mh(lo - 1)], [mh("k + " + below), "<", mh(at2 + " + " + above)], [mh("k"), "<", mh(hi + 1)]] });
    Q.sol.push({ p: ["(i) The least possible `k` is `" + lo + "`.", "(ii) The greatest possible `k` is `" + hi + "`."] });
    Q.sol.push({ part: "(c)" });
    var top = "0(k) + 1(" + f[0] + ") + 2(" + f[1] + ") + 3(" + f[2] + ") + 4(" + f[3] + ")";
    var eq = mh("{" + top + "|k + " + Sf + "} = 2");
    choose(Q, { kind: "unknown", part: 2, hl: ["g3", "c0", "c1", "c2", "c3", "c4"], prompt: "Which equation gives `k`?", right: eq,
      cands: [{ html: mh("{" + top + "|" + Sf + "} = 2"), trap: "lefttotal" }, { html: mh("{k + 1(" + f[0] + ") + 2(" + f[1] + ") + 3(" + f[2] + ") + 4(" + f[3] + ")|k + " + Sf + "} = 2"), trap: "zero" },
        { html: mh("{k + " + f.join(" + ") + "|5} = 2"), trap: "meanfreq" }],
      move: "Mean = sum of (value × frequency) ÷ total frequency.<br>" + plainEq(eq) + "<br>`" + T + " = 2k + " + 2 * Sf + "`, so `k = " + kMean + "`.", so: { l: "`k`", r: mh(kMean) } });
    addRow(Q, { t: "num", part: 2, label: "`k`", acc: "val", ans: F(kMean), wrong: [{ v: F(T - 2 * Sf), trap: "zero" }] });
    Q.answers.push("(c) " + mh("k = " + kMean));
    Q.sol.push({ eqs: [[eq.replace(" = 2", ""), "=", mh(2)], [mh(T), "=", mh("2k + " + 2 * Sf)], [mh("k"), "=", mh(kMean)]] });
    return finish("2018b", real, nm, Q, stem, { lo: lo, hi: hi, kMean: kMean });
  }

  // 2019 Q12: unknown leaves a, c, c, b; the IQR gives c; the range (an inequality) and the mean give a and b; the least SD
  function b2019(nm, real) {
    var Q = Ctx(["(a) ", "(b)(i) ", "(b)(ii) "]), st = nm.stems, rows = nm.rows, N = 0, I = nm.I, M = nm.M, Rm = nm.Rm, c = nm.c;
    rows.forEach(function (r) { N += r.length; });
    var P = qpos(N), lo = st[0] * 10, hi = st[st.length - 1] * 10, cS = st[1] * 10;
    var known = fillRows(st, rows, { a: 0, b: 0, c: c }), d0 = dataOf(st, known), q3 = fnum(at(d0, P.q3));
    var K = sumArr(d0) - lo - hi, S = N * M - K - lo - hi;   // a + b
    var gap = Rm - (hi - lo);   // b − a > gap
    function pairsWhere(ok) { var o = []; for (var a = 0; a <= 9; a++) { var b = S - a; if (b >= 0 && b <= 9 && ok(a, b)) o.push([a, b]); } return o; }
    var pairs = pairsWhere(function (a, b) { return b - a > gap; }), all = pairsWhere(function () { return true; });
    var stem = ql("The stem-and-leaf diagram below shows the distribution of the results (in seconds) of some boys in a " + mh(400) + " m race.") + stemLeaf(nm) +
      ql(hp("g1", "It is given that the inter-quartile range of the distribution is " + mh(I) + " seconds") + ".") +
      qpart(0, "(a) Find " + mh("c") + ".") +
      qpart(1, "(b) It is given that " + hp("g2", "the range of the distribution exceeds " + mh(Rm) + " seconds") + " and " + hp("g3", "the mean of the distribution is " + mh(M) + " seconds") + ". Find<br>(i) " + mh("a") + " and " + mh("b") + ",") +
      qpart(2, "(ii) the least possible standard deviation of the distribution.");
    Q.sol.push({ part: "(a)" });
    var q1e = mh(cS + " + c");
    choose(Q, { kind: "spread", part: 0, hl: dIds(P.q1), prompt: "`N = " + N + "`. What is `Q₁`?", right: q1e,
      cands: [{ html: mh("c"), trap: "leaf" }, { html: mh(known[1][2] + cS), trap: "position" }, { html: mh("{" + (cS + known[1][2]) + " + (" + cS + " + c)|2}"), trap: "position" }],
      move: "`Q₁` is " + posText(P.q1) + ".<br>Both are `" + cS + " + c`.", so: { l: "`Q₁`", r: q1e } });
    var eqc = mh(q3 + " − (" + cS + " + c) = " + I);
    choose(Q, { kind: "unknown", part: 0, hl: ["g1"].concat(dIds(P.q1.concat(P.q3))), prompt: "Which equation gives `c`?", right: eqc,
      cands: [{ html: mh(q3 + " − c = " + I), trap: "stem" }, { html: mh("(" + cS + " + c) − " + q3 + " = " + I), trap: "backwards" }, { html: mh((q3 - 1) + " − (" + cS + " + c) = " + I), trap: "position" }],
      move: "`Q₃` is " + posText(P.q3) + ": `" + q3 + "`.<br>" + plainEq(eqc) + "<br>`c = " + c + "`", so: { l: "`c`", r: mh(c) } });
    addRow(Q, { t: "num", part: 0, label: "`c`", acc: "val", ans: F(c), wrong: [{ v: F(q3 - I), trap: "stem" }] });
    Q.answers.push("(a) " + mh("c = " + c));
    Q.sol.push({ eqs: [[mh(q3 + " − (" + cS + " + c)"), "=", mh(I)], [mh("c"), "=", mh(c)]] });
    Q.facts.push("`c = " + c + "`");
    Q.sol.push({ part: "(b)(i)" });
    var ineq = mh("(" + hi + " + b) − (" + lo + " + a) > " + Rm);
    choose(Q, { kind: "unknown", part: 1, hl: ["g2", "d1", "d" + N], prompt: "What does the range give?", right: ineq,
      cands: [{ html: mh("(" + hi + " + b) − (" + lo + " + a) ≥ " + Rm), trap: "boundary" }, { html: mh("b − a > " + Rm), trap: "stem" }, { html: mh("(" + hi + " + b) − (" + lo + " + a) < " + Rm), trap: "backwards" }],
      move: "Exceeds `" + Rm + "`: more than `" + Rm + "`.<br>" + plainEq(ineq) + "<br>So `b − a > " + gap + "`.", so: { l: "Range", r: mh("b − a > " + gap) } });
    ask(Q, { kind: "unknown", part: 1, hl: ["g3", "d1", "d" + N], prompt: "The mean is `" + M + "`. What is `a + b`?", right: F(S),
      cands: [{ v: F(S + lo + hi), trap: "stem" }, { v: F(2 * M - lo - hi), trap: "pairmean" }, { v: F(S + M), trap: "wrongn" }],
      move: "Sum = `" + N + " × " + M + " = " + N * M + "`. The other data add up to `" + K + "`.<br>`(" + lo + " + a) + (" + hi + " + b) = " + N * M + " − " + K + "`<br>`a + b = " + S + "`", so: "`a + b`", row: "`a + b`" });
    pairsStep(Q, { part: 1, L: ["a", "b"], pairs: pairs, hl: ["g2", "g3"], prompt: "`a + b = " + S + "` and `b − a > " + gap + "`. Which pairs `(a, b)`?", extra: [{ pairs: all, trap: "onecond" }],
      move: "Try `a = 0, 1, 2, …` in `a + b = " + S + "`.<br>Keep only the pairs with `b − a > " + gap + "`." });
    Q.sol.push({ eqs: [[mh("(" + hi + " + b) − (" + lo + " + a)"), ">", mh(Rm)], [mh("b − a"), ">", mh(gap)]] });
    Q.sol.push({ eqs: [[mh("{(" + lo + " + a) + " + K + " + (" + hi + " + b)|" + N + "}"), "=", mh(M)], [mh("a + b"), "=", mh(S)]] });
    Q.sol.push({ p: ["Thus, `(a, b)` = " + pairText(pairs).replace(/ and /, " or ") + "."] });
    Q.sol.push({ part: "(b)(ii)" });
    var sds = pairs.map(function (p) { var d = dataOf(st, fillRows(st, rows, { a: p[0], b: p[1], c: c })); return { p: p, D: distOf(d), d: d }; });
    var best = sds.reduce(function (a, b) { return b.D.sd < a.D.sd ? b : a; });
    var lines = sds.map(function (x) { return "`(a, b) = (" + x.p[0] + ", " + x.p[1] + ")`: xσn (or σx) `≈ " + sdLong(x.D.sd) + "`"; });
    ask(Q, { kind: "spread", part: 2, hl: ["g2", "g3"], prompt: "What is the least possible standard deviation?", acc: "sd", right: sdStr(best.D.sd),
      cands: sds.filter(function (x) { return x !== best; }).map(function (x) { return { v: sdStr(x.D.sd), trap: "onecase" }; }).concat([{ v: sdStr(best.D.sx), trap: "sample" }, { v: fnum(best.D.vr).toPrecision(3), trap: "variance" }]),
      move: "Try each pair on the calculator, SD mode.<br>" + lines.join("<br>") + "<br>The least is `" + sdStr(best.D.sd) + "`.", so: "Least SD", row: "Least possible standard deviation", ans: "The least possible standard deviation" });
    Q.sol.push({ how: "Try each case on the calculator, SD mode." });
    Q.sol.push({ p: lines.map(function (l) { return l + "."; }).concat(["The least possible standard deviation is `" + sdStr(best.D.sd) + "` seconds."]) });
    return finish("2019", real, nm, Q, stem, { pairs: pairs, best: best });
  }

  // 2020 Q11: one unknown leaf w; the range is the triple of the IQR; a probability with the mode
  function b2020(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), st = nm.stems, rows = nm.rows, w = nm.w, data = dataOf(st, fillRows(st, rows, { w: w })), N = data.length, P = qpos(N);
    var q1 = fnum(at(data, P.q1)), q3 = fnum(at(data, P.q3)), I = q3 - q1, hi = st[st.length - 1] * 10, mn = data[0];
    var stem = ql("The stem-and-leaf diagram below shows the distribution of the weights (in grams) of the letters in a bag.") + stemLeaf(nm) +
      ql(hp("g1", "It is given that the range of the above distribution is the triple of its inter-quartile range") + ".") +
      qpart(0, "(a) Find " + mh("w") + ".") +
      qpart(1, "(b) If a letter is randomly chosen from the bag, find the probability that " + hp("e", "the weight of the chosen letter is not less than the mode of the distribution") + ".");
    Q.sol.push({ part: "(a)" });
    lIQR(Q, data, { part: 0 });
    var eq = mh("(" + hi + " + w) − " + mn + " = 3 × " + I);
    choose(Q, { kind: "unknown", part: 0, hl: ["g1", "d1", "d" + N], prompt: "Which equation gives `w`?", right: eq,
      cands: [{ html: mh("w − " + (mn % 10) + " = 3 × " + I), trap: "stem" }, { html: mh("(" + hi + " + w) − " + mn + " = " + I + " ÷ 3"), trap: "inverse" }, { html: mh("(" + hi + " + w) − " + mn + " = " + I + " + 3"), trap: "triple" }],
      move: "Range = largest − smallest = `(" + hi + " + w) − " + mn + "`.<br>The triple of the IQR is `3 × " + I + "`.<br>" + plainEq(eq) + "<br>`w = " + w + "`", so: { l: "`w`", r: mh(w) } });
    addRow(Q, { t: "num", part: 0, label: "`w`", acc: "val", ans: F(w), wrong: [{ v: F(3 * I + mn % 10), trap: "stem" }] });
    Q.answers.push("(a) " + mh("w = " + w));
    Q.sol.push({ eqs: [[mh("(" + hi + " + w) − " + mn), "=", mh("3(" + I + ")")], [mh("w"), "=", mh(w)]] });
    Q.facts.push("`w = " + w + "`");
    Q.sol.push({ part: "(b)" });
    var mo = fnum(lMode(Q, data, { part: 1 }));
    pStep(Q, data, { part: 1, cut: mo, ge: true, hl: ["e"], words: "Not less than `" + mo + "`: `" + mo + "` or more" });
    return finish("2020", real, nm, Q, stem, { data: data });
  }

  // 2021 Q11: a frequency table; are the median and the mode equal; n more data of one value
  function b2021(nm, real) {
    var Q = Ctx(["(a) ", "(b) ", "(c)(i) ", "(c)(ii) ", "(c)(iii) "]), x0 = nm.x0, f = nm.f, xs = range(x0, x0 + f.length - 1), D = Dist(xs, f), N = D.N, v = nm.add, iv = v - x0;
    var Sm = fnum(D.sum), M = fnum(D.mean), md = fnum(D.median), mo = fnum(D.mode), T = md + 2, it = T - x0;
    var nMean = ((M + 1) * N - Sm) / (v - M - 1);
    function medWith(k) { var g = f.slice(); g[iv] += k; return fnum(Dist(xs, g).median); }
    var nMed = 0; while (medWith(nMed) !== T && nMed < 500) nMed++;
    var fm = f[mo - x0], nMode = fm - f[iv] - 1;
    var stem = ql("The table below shows the distribution of the numbers of tokens got by a group of children in a game.") +
      freqTable("Number of tokens got", "Number of children", xs, f) +
      qpart(0, "(a) Find the mean of the distribution.") + qpart(1, "(b) Are the median and the mode of the distribution equal? Explain your answer.") +
      qpart(2, "(c) If " + hp("g1", mh("n") + " more children play the game and each of them gets " + mh(v) + " tokens") + ", write down<br>(i) the value of " + mh("n") + " such that " + hp("g2", "the mean of the distribution is increased by " + mh(1)) + ";") +
      qpart(3, "(ii) the least value of " + mh("n") + " such that " + hp("g3", "the median of the distribution is increased by " + mh(2)) + ";") +
      qpart(4, "(iii) the greatest value of " + mh("n") + " such that " + hp("g4", "the mode of the distribution remains unchanged") + ".");
    var cols = xs.map(function (x, i) { return "c" + i; });
    Q.sol.push({ part: "(a)" });
    var top = xs.map(function (x, i) { return x + "(" + f[i] + ")"; });
    ask(Q, { kind: "mean", part: 0, hl: cols, prompt: "What is the mean?", right: D.mean,
      cands: [{ v: F(sumArr(xs), xs.length), trap: "nofreq" }, { v: F(N, xs.length), trap: "meanfreq" }, { v: D.median, trap: "mixmeasure" }, { v: F(Sm, xs.length), trap: "divrows" }],
      move: "Mean = sum of (value × frequency) ÷ total frequency.<br>`" + Sm + " ÷ " + N + " = " + showNum(D.mean) + "`", so: "Mean", row: "Mean", ans: "The mean" });
    Q.sol.push({ eqs: [["The mean", "=", mh("{" + top.join(" + ") + "|" + f.join(" + ") + "}")], ["", "=", mh("{" + Sm + "|" + N + "}")], ["", "=", mh(showNum(D.mean))]] });
    Q.check.push("On the calculator, SD mode: enter each value with its frequency.<br>`x̄` shows `" + showNum(D.mean) + "`.");
    Q.sol.push({ part: "(b)" });
    var P = qpos(N), run = "Cumulative frequencies: `" + D.cum.join(", ") + "`.";
    ask(Q, { kind: "median", part: 1, hl: cols, prompt: "What is the median?", right: D.median,
      cands: [{ v: D.mean, trap: "mixmeasure" }, { v: D.mode, trap: "mixmeasure" }, { v: F(xs[Math.floor(xs.length / 2)]), trap: "position" }, { v: F(f[Math.floor(f.length / 2)]), trap: "position" }],
      move: "`N = " + N + "`. The median is " + posText(P.med) + ".<br>" + run, so: "Median", row: "Median" });
    ask(Q, { kind: "mode", part: 1, hl: ["c" + (mo - x0)], prompt: "What is the mode?", right: D.mode,
      cands: [{ v: F(fm), trap: "modefreq" }, { v: D.median, trap: "mixmeasure" }, { v: F(xs[xs.length - 1]), trap: "mixmeasure" }],
      move: "The highest frequency is `" + fm + "`, for `" + mo + "`.", so: "Mode", row: "Mode" });
    choose(Q, { kind: "claim", part: 1, hl: cols, prompt: "Are the median and the mode equal?", right: mt("The median is `" + md + "` and the mode is `" + mo + "`. Not equal."),
      cands: [{ html: mt("The median is `" + md + "` and the mode is `" + fm + "`. Not equal."), trap: "modefreq" }, { html: mt("Both are `" + showNum(D.mean) + "`. Equal."), trap: "mixmeasure" },
        { html: mt("The median is `" + md + "` and the mode is `" + mo + "`. Equal."), trap: "decide" }],
      move: "Median `" + md + "`, mode `" + mo + "`.<br>`" + md + " ≠ " + mo + "`: not equal." });
    verdictRow(Q, 1, "Are they equal?", "Equal", "Not equal", "no");
    Q.answers.push("(b) " + mt("The median `" + md + "` and the mode `" + mo + "` are not equal."));
    Q.sol.push({ p: [run, "The median is `" + md + "` and the mode is `" + mo + "`.", "Thus, the median and the mode are not equal."] });
    Q.sol.push({ part: "(c)(i)" });
    var eq = mh("{" + Sm + " + " + v + "n|" + N + " + n} = " + (M + 1));
    choose(Q, { kind: "change", part: 2, hl: ["g1", "g2"], prompt: "Which equation gives `n`?", right: eq,
      cands: [{ html: mh("{" + Sm + " + " + v + "n|" + N + "} = " + (M + 1)), trap: "oldn" }, { html: mh("{" + Sm + " + " + v + "|" + N + " + n} = " + (M + 1)), trap: "sumonce" }, { html: mh("{" + Sm + " + " + v + "n|" + N + " + n} = " + M), trap: "target" }],
      move: "`n` children with `" + v + "` add `" + v + "n` to the sum and `n` to the number.<br>" + plainEq(eq) + "<br>`n = " + nMean + "`", so: { l: "`n`", r: mh(nMean) } });
    addRow(Q, { t: "num", part: 2, label: "`n`", acc: "val", ans: F(nMean), wrong: [] });
    Q.answers.push("(c)(i) " + mh("n = " + nMean));
    Q.sol.push({ eqs: [[mh("{" + Sm + " + " + v + "n|" + N + " + n}"), "=", mh(M + 1)], [mh(Sm + " + " + v + "n"), "=", mh((M + 1) + "(" + N + " + n)")], [mh("n"), "=", mh(nMean)]] });
    Q.sol.push({ part: "(c)(ii)" });
    var bT = sumArr(f.slice(0, it)), aT = sumArr(f.slice(it + 1)) - (v > T ? 0 : 0), atT = f[it];
    var cntT = "Below `" + T + "`: `" + bT + "`. At `" + T + "`: `" + atT + "`. Above `" + T + "`: `" + aT + " + n`.";
    ask(Q, { kind: "cases", part: 3, hl: ["g1", "g3"].concat(cols), prompt: "The new median is `" + T + "`. What is the least `n`?", right: F(nMed),
      cands: [{ v: F(nMed - 1), trap: "medianrule" }, { v: F(nMed + 1), trap: "notleast" }, { v: F(2), trap: "target" }, { v: F(nMed + 2), trap: "notleast" }],
      move: cntT + "<br>Below must be fewer than all the rest: `" + bT + " < " + atT + " + " + aT + " + n`.<br>So `n > " + (bT - atT - aT) + "`, and the least is `" + nMed + "`.",
      so: "Least `n`", row: "Least `n`", ans: "The least `n`" });
    Q.sol.push({ p: ["The new median is `" + md + " + 2 = " + T + "`.", cntT, "Below must be fewer than all the rest: `" + bT + " < " + (atT + aT) + " + n`, so `n > " + (bT - atT - aT) + "`.", "The least value of `n` is `" + nMed + "`."] });
    Q.sol.push({ part: "(c)(iii)" });
    ask(Q, { kind: "cases", part: 4, hl: ["g1", "g4", "c" + (mo - x0), "c" + iv], prompt: "What is the greatest `n`?", right: F(nMode),
      cands: [{ v: F(nMode + 1), trap: "tiemode" }, { v: F(fm), trap: "modefreq" }, { v: F(nMode - 1), trap: "notleast" }],
      move: "The mode stays `" + mo + "`: its frequency `" + fm + "` must stay the greatest.<br>The frequency of `" + v + "` becomes `" + f[iv] + " + n`.<br>`" + f[iv] + " + n < " + fm + "`, so `n < " + (fm - f[iv]) + "`, and the greatest is `" + nMode + "`.",
      so: "Greatest `n`", row: "Greatest `n`", ans: "The greatest `n`" });
    Q.sol.push({ p: ["The frequency of `" + v + "` must stay less than `" + fm + "`: `" + f[iv] + " + n < " + fm + "`.", "The greatest value of `n` is `" + nMode + "`."] });
    return finish("2021", real, nm, Q, stem, { D: D, nMean: nMean, nMed: nMed, nMode: nMode });
  }

  // 2022 Q11: unknown leaves a, a, b, b; the IQR and the median are given; a player leaves
  function b2022(nm, real) {
    var Q = Ctx(["(a) ", "(b)(i) ", "(b)(ii) "]), st = nm.stems, rows = nm.rows, val = nm.val, data = dataOf(st, fillRows(st, rows, val)), N = data.length, P = qpos(N);
    var I = nm.I, md = fnum(at(data, P.med)), q3 = fnum(at(data, P.q3)), aS = st[1] * 10, bS = st[2] * 10, D = distOf(data), mo = fnum(D.mode);
    var cntMo = data.filter(function (x) { return x === mo; }).length, second = 0, c = {};
    data.forEach(function (x) { c[x] = (c[x] || 0) + 1; }); Object.keys(c).forEach(function (k) { if (+k !== mo) second = Math.max(second, c[k]); });
    var stem = ql("The stem-and-leaf diagram below shows the distribution of the ages of the players of a football team.") + stemLeaf(nm) +
      ql("The " + hp("g1", "inter-quartile range") + " and the " + hp("g2", "median") + " of the distribution are " + hp("g1", mh(I)) + " and " + hp("g2", mh(md)) + " respectively.") +
      qpart(0, "(a) Find " + mh("a") + " and " + mh("b") + ".") +
      qpart(1, "(b) " + hp("g3", "A player now leaves the football team") + ".<br>(i) Is there any change in the mode of the distribution due to the leaving of the player? Explain your answer.") +
      qpart(2, "(ii) If " + hp("g4", "the range of the distribution is decreased") + ", find the greatest possible standard deviation of the distribution.");
    Q.sol.push({ part: "(a)" });
    var eqa = mh(q3 + " − (" + aS + " + a) = " + I);
    choose(Q, { kind: "unknown", part: 0, hl: ["g1"].concat(dIds(P.q1.concat(P.q3))), prompt: "Which equation gives `a`?", right: eqa,
      cands: [{ html: mh(q3 + " − a = " + I), trap: "stem" }, { html: mh("(" + aS + " + a) − " + q3 + " = " + I), trap: "backwards" }, { html: mh(data[N - 1] + " − (" + aS + " + a) = " + I), trap: "rangeiqr" }],
      move: "`N = " + N + "`. `Q₁` is " + posText(P.q1) + ": both `" + aS + " + a`.<br>`Q₃` is " + posText(P.q3) + ": `" + q3 + "`.<br>" + plainEq(eqa) + "<br>`a = " + val.a + "`", so: { l: "`a`", r: mh(val.a) } });
    var eqb = mh(bS + " + b = " + md), p0 = P.med[0];
    choose(Q, { kind: "unknown", part: 0, hl: ["g2"].concat(dIds(P.med)), prompt: "Which equation gives `b`?", right: eqb,
      cands: [{ html: mh("b = " + md), trap: "stem" }, { html: mh("{" + data[p0 - 2] + " + (" + bS + " + b)|2} = " + md), trap: "position" }, { html: mh("{(" + bS + " + b) + " + data[p0 + 1] + "|2} = " + md), trap: "position" }],
      move: "The median is " + posText(P.med) + ": both `" + bS + " + b`.<br>" + plainEq(eqb) + "<br>`b = " + val.b + "`", so: { l: "`b`", r: mh(val.b) } });
    addRow(Q, { t: "num", part: 0, label: "`a`", acc: "val", ans: F(val.a), wrong: [{ v: F(q3 - I), trap: "stem" }] });
    addRow(Q, { t: "num", part: 0, label: "`b`", acc: "val", ans: F(val.b), wrong: [{ v: F(md), trap: "stem" }] });
    Q.answers.push("(a) " + mh("a = " + val.a) + ", " + mh("b = " + val.b));
    Q.sol.push({ eqs: [[mh(q3 + " − (" + aS + " + a)"), "=", mh(I)], [mh("a"), "=", mh(val.a)], [mh(bS + " + b"), "=", mh(md)], [mh("b"), "=", mh(val.b)]] });
    Q.facts.push("`a = " + val.a + "`, `b = " + val.b + "`");
    Q.sol.push({ part: "(b)(i)" });
    var mops = []; data.forEach(function (x, i) { if (x === mo) mops.push(i + 1); });
    choose(Q, { kind: "claim", part: 1, hl: ["g3"].concat(dIds(mops)), prompt: "Is there any change in the mode?",
      right: mt("Even if a player aged `" + mo + "` leaves, `" + mo + "` still occurs `" + (cntMo - 1) + "` times, more than any other. No change."),
      cands: [{ html: mt("If a player aged `" + mo + "` leaves, the mode changes."), trap: "countleft" }, { html: mt("The mode `" + mo + "` occurs `" + cntMo + "` times. There is a change."), trap: "decide" },
        { html: mt("The mode becomes the next most common age."), trap: "shift" }],
      move: "The mode `" + mo + "` occurs `" + cntMo + "` times. Every other age occurs at most `" + second + "` times.<br>After one player leaves, `" + mo + "` still occurs at least `" + (cntMo - 1) + "` times.<br>So the mode stays `" + mo + "`: no change." });
    verdictRow(Q, 1, "Any change in the mode?", "Change", "No change", "no");
    Q.answers.push("(b)(i) " + mt("The mode stays `" + mo + "`: no change."));
    Q.sol.push({ p: ["The original mode is `" + mo + "`, occurring `" + cntMo + "` times. Every other age occurs at most `" + second + "` times.", "After a player leaves, the mode is still `" + mo + "`.", "Thus, there is no change in the mode."] });
    Q.sol.push({ part: "(b)(ii)" });
    choose(Q, { kind: "cases", part: 2, hl: ["g4", "d1", "d" + N], prompt: "The range decreases. Who can leave?", right: mt("The youngest (`" + data[0] + "`) or the oldest (`" + data[N - 1] + "`)."),
      cands: [{ html: mt("The youngest (`" + data[0] + "`) only."), trap: "onecase" }, { html: mt("Any player."), trap: "nocheck" }, { html: mt("A player aged `" + mo + "`, the mode."), trap: "mixmeasure" }],
      move: "The range decreases only if the smallest or largest leaves.<br>`" + data[0] + "` and `" + data[N - 1] + "` each occur once: either can leave." });
    var lo = distOf(data.slice(1)), hiD = distOf(data.slice(0, N - 1)), best = lo.sd > hiD.sd ? lo : hiD, other = best === lo ? hiD : lo;
    var lines = ["`" + data[0] + "` leaves: xσn (or σx) `≈ " + sdLong(lo.sd) + "`", "`" + data[N - 1] + "` leaves: xσn (or σx) `≈ " + sdLong(hiD.sd) + "`"];
    ask(Q, { kind: "spread", part: 2, hl: ["g4", "d1", "d" + N], prompt: "What is the greatest possible standard deviation?", acc: "sd", right: sdStr(best.sd),
      cands: [{ v: sdStr(other.sd), trap: "onecase" }, { v: sdStr(D.sd), trap: "nochange" }, { v: sdStr(best.sx), trap: "sample" }, { v: fnum(best.vr).toPrecision(3), trap: "variance" }],
      move: "Try both cases on the calculator, SD mode.<br>" + lines.join("<br>") + "<br>The greatest is `" + sdStr(best.sd) + "`.", so: "Greatest SD", row: "Greatest possible standard deviation", ans: "The greatest possible standard deviation" });
    Q.sol.push({ how: "The range decreases only if the<br>smallest or largest leaves. Try both." });
    Q.sol.push({ p: lines.map(function (l) { return l + "."; }).concat(["The greatest possible standard deviation is `" + sdStr(best.sd) + "`."]) });
    return finish("2022", real, nm, Q, stem, { data: data, cntMo: cntMo, second: second });
  }

  // 2023 Q11: a table with an unknown frequency n, the mean given; two students withdraw, the mean unchanged
  function b2023(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), f = nm.f, n0 = nm.n, xs = [1, 2, 3, 4], M = nm.M, fl = [f[0], f[1], "n", f[2]], fq = [f[0], f[1], n0, f[2]], D = Dist(xs, fq), N = D.N;
    var known = f[0] + 2 * f[1] + 4 * f[2], cnt = f[0] + f[1] + f[2];
    var stem = ql("The table below shows the distribution of the numbers of calculators owned by a class of students.") +
      freqTable("Number of calculators owned", "Number of students", xs, fl) + ql(hp("g1", "The mean of the distribution is " + mh(M)) + ".") +
      qpart(0, "(a) Find the median, the inter-quartile range and the variance of the distribution.") +
      qpart(1, "(b) " + hp("g2", "Two students now withdraw from the class. It is found that the mean of the distribution remains unchanged") + ". Is there any change in the range of the distribution due to the withdrawal of the two students? Explain your answer.");
    Q.sol.push({ part: "(a)" });
    var top = "1(" + f[0] + ") + 2(" + f[1] + ") + 3n + 4(" + f[2] + ")", bot = f[0] + " + " + f[1] + " + n + " + f[2];
    var eq = mh("{" + top + "|" + bot + "} = " + M);
    choose(Q, { kind: "unknown", part: 0, hl: ["g1", "c0", "c1", "c2", "c3"], prompt: "Which equation gives `n`?", right: eq,
      cands: [{ html: mh("{" + top + "|" + cnt + "} = " + M), trap: "lefttotal" }, { html: mh("{" + bot + "|4} = " + M), trap: "meanfreq" }, { html: mh("{1(" + f[0] + ") + 2(" + f[1] + ") + 3 + 4(" + f[2] + ")|" + bot + "} = " + M), trap: "nofreq" }],
      move: "Mean = sum of (value × frequency) ÷ total frequency.<br>" + plainEq(eq) + "<br>`n = " + n0 + "`", so: { l: "`n`", r: mh(n0) } });
    addRow(Q, { t: "num", part: 0, label: "`n`", acc: "val", ans: F(n0), wrong: [] });
    Q.sol.push({ eqs: [[mh("{" + top + "|" + bot + "}"), "=", mh(M)], [mh("n"), "=", mh(n0)]] });
    Q.facts.push("`n = " + n0 + "`");
    var P = qpos(N), run = "Cumulative frequencies: `" + D.cum.join(", ") + "`.";
    ask(Q, { kind: "median", part: 0, hl: ["c0", "c1", "c2", "c3"], prompt: "What is the median?", right: D.median,
      cands: [{ v: F(5, 2), trap: "position" }, { v: D.mode, trap: "mixmeasure" }, { v: F(n0), trap: "position" }, { v: F(M + 1), trap: "position" }],
      move: "`N = " + N + "`. The median is " + posText(P.med) + ".<br>" + run, so: "Median", row: "Median", ans: "The median" });
    ask(Q, { kind: "spread", part: 0, hl: ["c0", "c1", "c2", "c3"], prompt: "What is the inter-quartile range?", right: D.iqr,
      cands: [{ v: D.range, trap: "rangeiqr" }, { v: fsub(D.q3, D.median), trap: "halfiqr" }, { v: F(Math.max.apply(null, fq) - Math.min.apply(null, fq)), trap: "position" }],
      move: "`Q₁` is " + posText(P.q1) + ": `" + fs(D.q1) + "`.<br>`Q₃` is " + posText(P.q3) + ": `" + fs(D.q3) + "`.<br>`" + fs(D.q3) + " − " + fs(D.q1) + " = " + fs(D.iqr) + "`", so: "IQR", row: "Inter-quartile range", ans: "The inter-quartile range" });
    ask(Q, { kind: "spread", part: 0, hl: ["c0", "c1", "c2", "c3"], prompt: "What is the variance?", right: D.vr,
      cands: [{ v: toF(sdStr(D.sd)), trap: "sdforvar" }, { v: toF(Number(D.sx * D.sx).toPrecision(3)), trap: "sample" }, { v: toF(sdStr(D.sx)), trap: "sdforvar" }],
      move: "Calculator, SD mode: enter each value with its frequency.<br>xσn (or σx) `≈ " + sdLong(D.sd) + "`.<br>The variance is xσn² (or σx²) `= " + showNum(D.vr) + "`.", so: "Variance", row: "Variance", ans: "The variance" });
    Q.sol.push({ p: [run, "The median is `" + fs(D.median) + "`."] });
    Q.sol.push({ eqs: [["The inter-quartile range", "=", mh(fs(D.q3) + " − " + fs(D.q1))], ["", "=", mh(fs(D.iqr))], ["The variance", "=", "xσn² (or σx²)"], ["", "=", mh(showNum(D.vr))]] });
    Q.sol.push({ part: "(b)" });
    ask(Q, { kind: "change", part: 1, hl: ["g2"], prompt: "What is the total number of calculators of the two students?", right: F(2 * M),
      cands: [{ v: F(M), trap: "meansum" }, { v: F((N - 2) * M), trap: "newvalue" }, { v: F(N * M), trap: "wholesum" }],
      move: "Old sum: `" + N + " × " + M + " = " + N * M + "`. New sum: `" + (N - 2) + " × " + M + " = " + (N - 2) * M + "`.<br>The two own `" + N * M + " − " + (N - 2) * M + " = " + 2 * M + "` calculators.", so: "The two own", row: "Total calculators of the two students" });
    var ok = [[2, 2], [1, 3]].filter(function (p) { return fq[p[0] - 1] >= (p[0] === p[1] ? 2 : 1) && fq[p[1] - 1] >= 1; });
    function pr(p) { return p[0] === p[1] ? "two owning `" + p[0] + "` each" : "one owning `" + p[0] + "` and one owning `" + p[1] + "`"; }
    choose(Q, { kind: "cases", part: 1, hl: ["g2"], prompt: "Which two students can withdraw?", right: mt(cap(listJoin(ok.map(pr), "or")) + "."),
      cands: [{ html: mt(cap(pr(ok[0])) + " only."), trap: "onecase" }, { html: mt(cap(pr(ok[ok.length - 1])) + " only."), trap: "onecase" }, { html: mt("One owning `4` and one owning `0`."), trap: "nozero" }],
      move: "Two values from `1` to `4` that add up to `" + 2 * M + "`.<br>`2 + 2` or `1 + 3`. (`4 + 0` is not possible.)" });
    choose(Q, { kind: "claim", part: 1, hl: ["g2", "c0", "c3"], prompt: "Is there any change in the range?",
      right: mt("Either way, `1` and `4` stay in the data. The range stays `3`. No change."),
      cands: [{ html: mt("Two students leave, so the range changes."), trap: "shift" }, { html: mt("The student owning `4` may leave. The range changes."), trap: "nocheck" },
        { html: mt("Either way, `1` and `4` stay in the data. The range stays `3`. There is a change."), trap: "decide" }],
      move: "In both cases nobody owning `4` leaves, and at least one owning `1` stays.<br>The range is still `4 − 1 = 3`: no change." });
    verdictRow(Q, 1, "Any change in the range?", "Change", "No change", "no");
    Q.answers.push("(b) " + mt("The range stays `3`: no change."));
    Q.sol.push({ p: ["The two students own `" + 2 * M + "` calculators in all.", "Case 1: each owns `2`. The range `= 4 − 1 = 3`.", "Case 2: one owns `1` and the other owns `3`. The range `= 4 − 1 = 3`.", "Thus, there is no change in the range."] });
    return finish("2023", real, nm, Q, stem, { D: D });
  }

  // 2024 Q11: a leaf a three times and a leaf b; the mean gives 3a + b; the least range and the greatest IQR
  function b2024(nm, real) {
    var Q = Ctx(["(a) ", "(b) ", "(c) "]), st = nm.stems, rows = nm.rows, M = nm.M, N = 0;
    rows.forEach(function (r) { N += r.length; });
    var aPos = posOf(rows, "a"), bPos = posOf(rows, "b"), aS = st[0] * 10, bS = st[2] * 10, P = qpos(N);
    var known = dataOf(st, fillRows(st, rows, { a: 0, b: 0 })), K = sumArr(known) - 3 * aS - bS, S = N * M, rhs = (S - K - 3 * aS - bS);
    var ai = rows[0].indexOf("a"), aLo = rows[0][ai - 1], aHi = rows[0][ai + 3], bLo = rows[2][rows[2].indexOf("b") - 1];
    function pairsWhere(aMin, aMax, bMax) { var o = []; for (var a = aMin; a <= aMax; a++) { var b = rhs - 3 * a; if (b >= bLo && b <= bMax) o.push([a, b]); } return o; }
    var pairs = pairsWhere(aLo, aHi, 9);
    var q3 = fnum(at(known, P.q3)), mn = known[0];
    var stem = ql("The stem-and-leaf diagram below shows the distribution of the numbers of hours spent on reading journals in a month by a group of researchers.") + stemLeaf(nm) +
      ql(hp("g1", "The mean of the distribution is " + mh(M)) + ".") +
      qpart(0, "(a) Find " + mh("a") + " and " + mh("b") + ".") + qpart(1, "(b) Write down the least possible range of the distribution.") + qpart(2, "(c) Find the greatest possible inter-quartile range of the distribution.");
    Q.sol.push({ part: "(a)" });
    sumStep(Q, { part: 0, hl: ["g1"], M: M, N: N });
    var right = mh(K + " + 3(" + aS + " + a) + (" + bS + " + b) = " + S);
    choose(Q, { kind: "unknown", part: 0, hl: ["g1"].concat(dIds(aPos.concat(bPos))), prompt: "Which equation do the data give?", right: right,
      cands: [{ html: mh(K + " + 3a + b = " + S), trap: "stem" }, { html: mh(K + " + (" + aS + " + a) + (" + bS + " + b) = " + S), trap: "count" }, { html: mh("{" + K + " + 3(" + aS + " + a) + (" + bS + " + b)|" + (N - 1) + "} = " + M), trap: "wrongn" }],
      move: "The other data add up to `" + K + "`. The leaf `a` is written three times.<br>" + plainEq(right) + "<br>So `3a + b = " + rhs + "`.", so: { l: "`3a + b`", r: mh(rhs) } });
    addRow(Q, { t: "num", part: 0, label: "`3a + b`", acc: "val", ans: F(rhs), wrong: [{ v: F(S - K), trap: "stem" }] });
    var withB = pairsWhere(aLo, aHi, 9 + 6).filter(function (p) { return p[1] > 9; }).length ? pairsWhere(aLo, aHi, 15) : [];
    pairsStep(Q, { part: 0, L: ["a", "b"], pairs: pairs, hl: dIds(aPos.concat(bPos)), prompt: "`3a + b = " + rhs + "`. Which pairs `(a, b)` are possible?", extra: [{ pairs: withB, trap: "leaflimit" }],
      move: "A leaf is a whole number from `0` to `9`, in order.<br>So `" + aLo + " ≤ a ≤ " + aHi + "` and `" + bLo + " ≤ b ≤ 9`." });
    Q.sol.push({ how: "Sum of the data = `" + N + " × " + M + " = " + S + "`." });
    Q.sol.push({ eqs: [[mh(K + " + 3(" + aS + " + a) + (" + bS + " + b)"), "=", mh(S)], [mh("3a + b"), "=", mh(rhs)]] });
    Q.sol.push({ p: ["Since `" + aLo + " ≤ a ≤ " + aHi + "` and `" + bLo + " ≤ b ≤ 9`, `(a, b)` = " + pairText(pairs).replace(/ and /, " or ") + "."] });
    Q.sol.push({ part: "(b)" });
    var bs = pairs.map(function (p) { return p[1]; }), bMin = Math.min.apply(null, bs), bMax = Math.max.apply(null, bs), lr = bS + bMin - mn;
    ask(Q, { kind: "cases", part: 1, hl: ["d1"].concat(dIds(bPos)), prompt: "What is the least possible range?", right: F(lr),
      cands: [{ v: F(bS + bMax - mn), trap: "swap" }].concat(pairs.map(function (p) { return { v: F(bS + p[1] - mn), trap: "onecase" }; })).concat([{ v: F(bS - mn), trap: "stem" }]),
      move: "Range = `(" + bS + " + b) − " + mn + "`. It is least when `b` is least.<br>`b` can be " + listJoin(bs.slice().sort(function (x, y) { return x - y; }).map(bt), "or") + ": take `b = " + bMin + "`.<br>`" + (bS + bMin) + " − " + mn + " = " + lr + "`",
      so: "Least range", row: "Least possible range", ans: "The least possible range" });
    Q.sol.push({ p: ["The range is the least when `b = " + bMin + "`.", "The least possible range is `" + (bS + bMin) + " − " + mn + " = " + lr + "`."] });
    Q.sol.push({ part: "(c)" });
    var as = pairs.map(function (p) { return p[0]; }), aMin = Math.min.apply(null, as), aMax = Math.max.apply(null, as), gi = q3 - aS - aMin;
    ask(Q, { kind: "cases", part: 2, hl: dIds(P.q1.concat(P.q3)), prompt: "What is the greatest possible inter-quartile range?", right: F(gi),
      cands: [{ v: F(q3 - aS - aMax), trap: "swap" }].concat(pairs.map(function (p) { return { v: F(q3 - aS - p[0]), trap: "onecase" }; })).concat([{ v: F(q3 - aS), trap: "stem" }]),
      move: "`N = " + N + "`. `Q₁` is " + posText(P.q1) + ": `" + aS + " + a`. `Q₃ = " + q3 + "`.<br>IQR `= " + q3 + " − (" + aS + " + a)`, greatest when `a` is least: `a = " + aMin + "`.<br>`" + q3 + " − " + (aS + aMin) + " = " + gi + "`",
      so: "Greatest IQR", row: "Greatest possible inter-quartile range", ans: "The greatest possible inter-quartile range" });
    Q.sol.push({ how: "`Q₁ = " + aS + " + a` and `Q₃ = " + q3 + "`. The IQR is the greatest when `a = " + aMin + "`." });
    Q.sol.push({ eqs: [["The greatest possible IQR", "=", mh(q3 + " − " + (aS + aMin))], ["", "=", mh(gi)]] });
    return finish("2024", real, nm, Q, stem, { pairs: pairs, lr: lr, gi: gi, rhs: rhs });
  }

  // 2025 Q12: a leaf w twice; the difference of the range and the IQR is given; a box plot after training
  function b2025(nm, real) {
    var Q = Ctx(["(a) ", "(b)(i) ", "(b)(ii) "]), st = nm.stems, rows = nm.rows, w = nm.w, data = dataOf(st, fillRows(st, rows, { w: w })), N = data.length, P = qpos(N);
    var R = data[N - 1] - data[0], q1 = fnum(at(data, P.q1)), q3 = fnum(at(data, P.q3)), I = q3 - q1, Dg = R - I, wS = st[1] * 10, v2 = nm.after, R2 = v2[4] - v2[0], I2 = v2[3] - v2[1];
    var stem = ql("The stem-and-leaf diagram below shows the distribution of the weights (in kg) of some athletes before training.") + stemLeaf(nm) +
      ql(hp("g1", "The difference of the range and the inter-quartile range of the above distribution is " + mh(Dg) + " kg") + ".") +
      qpart(0, "(a) Write down the range of the above distribution. Hence, find " + mh("w") + ".") +
      qpart(1, "(b) The box-and-whisker diagram below shows the distribution of the weights (in kg) of the athletes after the training.") +
      boxSvg({ v: v2, lab: v2.map(String), unit: "Weight (kg)", pre: "a", aria: "Box-and-whisker diagram: smallest " + v2[0] + ", lower quartile " + v2[1] + ", median " + v2[2] + ", upper quartile " + v2[3] + ", largest " + v2[4] }) +
      qpart(1, "(i) Find the change in the upper quartile of the distribution due to the training.") +
      qpart(2, "(ii) Is the distribution of the weights of the athletes after the training less dispersed than that before the training? Explain your answer.");
    Q.sol.push({ part: "(a)" });
    lRange(Q, data, { part: 0 });
    var q1e = mh(wS + " + w");
    choose(Q, { kind: "spread", part: 0, hl: dIds(P.q1), prompt: "`N = " + N + "`. What is `Q₁`?", right: q1e,
      cands: [{ html: mh("w"), trap: "leaf" }, { html: mh("{" + data[P.q1[0] - 2] + " + (" + wS + " + w)|2}"), trap: "position" }, { html: mh(data[P.q1[1]]), trap: "position" }],
      move: "`Q₁` is " + posText(P.q1) + ".<br>Both are `" + wS + " + w`.", so: { l: "`Q₁`", r: q1e } });
    var eq = mh(R + " − [" + q3 + " − (" + wS + " + w)] = " + Dg);
    choose(Q, { kind: "unknown", part: 0, hl: ["g1"].concat(dIds(P.q1.concat(P.q3))), prompt: "Which equation gives `w`?", right: eq,
      cands: [{ html: mh(R + " − (" + q3 + " − w) = " + Dg), trap: "stem" }, { html: mh("[" + q3 + " − (" + wS + " + w)] − " + R + " = " + Dg), trap: "backwards" }, { html: mh(R + " + [" + q3 + " − (" + wS + " + w)] = " + Dg), trap: "difference" }],
      move: "`Q₃` is " + posText(P.q3) + ": `" + q3 + "`.<br>Range − IQR = `" + Dg + "`.<br>" + plainEq(eq) + "<br>`w = " + w + "`", so: { l: "`w`", r: mh(w) } });
    addRow(Q, { t: "num", part: 0, label: "`w`", acc: "val", ans: F(w), wrong: [{ v: F(Dg - R + q3), trap: "stem" }] });
    Q.answers.push("(a) " + mh("w = " + w));
    Q.sol.push({ how: "There are `" + N + "` athletes. `Q₁ = " + wS + " + w` and `Q₃ = " + q3 + "`." });
    Q.sol.push({ eqs: [[mh(R + " − [" + q3 + " − (" + wS + " + w)]"), "=", mh(Dg)], [mh("w"), "=", mh(w)]] });
    Q.facts.push("`w = " + w + "`, the range is `" + R + "`");
    Q.sol.push({ part: "(b)(i)" });
    var dq = q3 - v2[3];
    choose(Q, { kind: "change", part: 1, hl: dIds(P.q3).concat(["a3"]), prompt: "What is the change in the upper quartile?", right: mt("It decreases by `" + dq + "`."),
      cands: [{ html: mt("It increases by `" + dq + "`."), trap: "changedir" }, { html: mt("It does not change."), trap: "nochange" }, { html: mt("It decreases by `" + v2[3] + "`."), trap: "newvalue" }],
      move: "Before: `Q₃ = " + q3 + "`. After: `Q₃ = " + v2[3] + "`.<br>`" + v2[3] + " − " + q3 + " = −" + dq + "`: a decrease of `" + dq + "`.", so: { l: "`Q₃`", r: mt("decreases by `" + dq + "`") } });
    addRow(Q, { t: "num", part: 1, label: "Decrease in the upper quartile", acc: "val", ans: F(dq), wrong: [{ v: F(v2[3]), trap: "newvalue" }] });
    Q.answers.push("(b)(i) " + mt("The upper quartile decreases by `" + dq + "` kg."));
    Q.sol.push({ p: ["Before the training, the upper quartile is `" + q3 + "` kg. After, it is `" + v2[3] + "` kg.", "The upper quartile decreases by `" + q3 + " − " + v2[3] + " = " + dq + "` kg."] });
    Q.sol.push({ part: "(b)(ii)" });
    ask(Q, { kind: "spread", part: 2, hl: dIds(P.q1.concat(P.q3)), prompt: "What is the inter-quartile range before the training?", right: F(I),
      cands: [{ v: F(Dg), trap: "rangeiqr" }, { v: F(q3 - wS), trap: "stem" }, { v: F(R - I2), trap: "compare" }, { v: F(I2), trap: "compare" }],
      move: "`" + q3 + " − " + q1 + " = " + I + "`", so: "IQR before", row: "IQR before the training" });
    ask(Q, { kind: "spread", part: 2, hl: ["a1", "a3"], prompt: "What is the inter-quartile range after the training?", right: F(I2),
      cands: [{ v: F(R2), trap: "rangeiqr" }, { v: F(v2[3] - v2[2]), trap: "halfiqr" }, { v: F(I), trap: "nochange" }],
      move: "`" + v2[3] + " − " + v2[1] + " = " + I2 + "`", so: "IQR after", row: "IQR after the training" });
    choose(Q, { kind: "claim", part: 2, hl: ["a0", "a1", "a3", "a4"], prompt: "Is the distribution less dispersed after training?",
      right: mt("Range `" + R2 + " < " + R + "` and IQR `" + I2 + " < " + I + "`. Yes."),
      cands: [{ html: mt("The upper quartile went down by `" + dq + "`. Yes."), trap: "compare" }, { html: mt("The data after are not all given. It cannot be determined."), trap: "cantfind" },
        { html: mt("Range `" + R2 + " < " + R + "` and IQR `" + I2 + " < " + I + "`. No."), trap: "decide" }],
      move: "Compare the spread: the range and the IQR.<br>After: range `" + v2[4] + " − " + v2[0] + " = " + R2 + " < " + R + "`, IQR `" + I2 + " < " + I + "`.<br>Both are smaller: less dispersed." });
    verdictRow(Q, 2, "Less dispersed?", "Yes", "No", "yes");
    Q.answers.push("(b)(ii) " + mt("Range `" + R2 + " < " + R + "` and IQR `" + I2 + " < " + I + "`: yes, less dispersed."));
    Q.sol.push({ p: ["Before: the range is `" + R + "` kg and the IQR is `" + q3 + " − " + q1 + " = " + I + "` kg.", "After: the range is `" + v2[4] + " − " + v2[0] + " = " + R2 + "` kg and the IQR is `" + v2[3] + " − " + v2[1] + " = " + I2 + "` kg.",
      "Both are smaller after the training.", "Thus, the distribution after the training is less dispersed."] });
    return finish("2025", real, nm, Q, stem, { data: data });
  }

  // 2026 Q10: one unknown leaf w; the ratio of the range to the IQR is given; the mode
  function b2026(nm, real) {
    var Q = Ctx(["(a) ", "(b)(i) ", "(b)(ii) "]), st = nm.stems, rows = nm.rows, w = nm.w, data = dataOf(st, fillRows(st, rows, { w: w })), N = data.length, P = qpos(N);
    var q1 = fnum(at(data, P.q1)), q3 = fnum(at(data, P.q3)), I = q3 - q1, hi = st[st.length - 1] * 10, mn = data[0], p = nm.p, q = nm.q;
    var stem = ql("The stem-and-leaf diagram below shows the distribution of the numbers of driving hours of a group of taxi drivers in a week.") + stemLeaf(nm) +
      ql(hp("g1", "The ratio of the range to the inter-quartile range of the distribution is " + mh(p + " : " + q)) + ".") +
      qpart(0, "(a) Find " + mh("w") + ".") + qpart(1, "(b)(i) Write down the mode of the distribution.") +
      qpart(2, "(ii) If two taxi drivers are randomly selected from the group, find the probability that " + hp("e", "the mean of their numbers of driving hours in the week exceeds the mode of the distribution") + ".");
    Q.sol.push({ part: "(a)" });
    lIQR(Q, data, { part: 0 });
    var eq = mh("{(" + hi + " + w) − " + mn + "|" + I + "} = {" + p + "|" + q + "}");
    choose(Q, { kind: "unknown", part: 0, hl: ["g1", "d1", "d" + N], prompt: "Which equation gives `w`?", right: eq,
      cands: [{ html: mh("{" + I + "|(" + hi + " + w) − " + mn + "} = {" + p + "|" + q + "}"), trap: "inverse" }, { html: mh("{w − " + (mn % 10) + "|" + I + "} = {" + p + "|" + q + "}"), trap: "stem" }, { html: mh("(" + hi + " + w) − " + mn + " = " + p), trap: "ratio" }],
      move: "Range ÷ IQR = `" + p + " ÷ " + q + "`.<br>" + plainEq(eq) + "<br>`w = " + w + "`", so: { l: "`w`", r: mh(w) } });
    addRow(Q, { t: "num", part: 0, label: "`w`", acc: "val", ans: F(w), wrong: [{ v: F(p + mn - hi), trap: "ratio" }] });
    Q.answers.push("(a) " + mh("w = " + w));
    Q.sol.push({ eqs: [[mh("{(" + hi + " + w) − " + mn + "|" + I + "}"), "=", mh("{" + p + "|" + q + "}")], [mh(hi - mn + " + w"), "=", mh(I * p / q)], [mh("w"), "=", mh(w)]] });
    Q.facts.push("`w = " + w + "`");
    Q.sol.push({ part: "(b)(i)" });
    var mo = fnum(lMode(Q, data, { part: 1 })), T = 2 * mo;
    // (b)(ii): two drivers from the 20; count the pairs whose sum exceeds twice the mode
    Q.sol.push({ part: "(b)(ii)" });
    choose(Q, { kind: "prob", part: 2, hl: ["e"], prompt: "Their mean exceeds `" + mo + "`. What does that say about their sum?", right: mt("Their sum is more than `" + T + "`."),
      cands: [{ html: mt("Their sum is at least `" + T + "`."), trap: "boundary" }, { html: mt("Each one is more than `" + mo + "`."), trap: "pairmean" }, { html: mt("Their sum is more than `" + mo + "`."), trap: "meansum" }],
      move: "Mean of the two = their sum ÷ `2`.<br>Mean more than `" + mo + "`: sum more than `2 × " + mo + " = " + T + "`.", so: { l: "Sum", r: mh("> " + T) } });
    function count(test) { var c = 0; for (var i = 0; i < N; i++) for (var j = i + 1; j < N; j++) if (test(data[i] + data[j], data[i], data[j])) c++; return c; }
    var fav = count(function (t) { return t > T; }), lines = [], used = {};
    for (var i = N - 1; i >= 0; i--) { var with_ = []; for (var j = 0; j < i; j++) if (data[i] + data[j] > T) { with_.push(data[j]); used[j] = 1; } if (with_.length) { used[i] = 1; lines.push("`" + data[i] + "` with " + listJoin(with_.map(bt)) + ": `" + with_.length + "`"); } }
    var people = Object.keys(used).length, total = N * (N - 1) / 2;
    pairProb(Q, { part: 2, hlT: ["e"], hlF: ["e"], total: total, fav: fav,
      totalCands: [{ v: F(N * (N - 1)), trap: "ordered" }, { v: F(N * N), trap: "samepick" }, { v: F(2 * N - 1), trap: "addpairs" }],
      totalMove: "Choose `2` of the `" + N + "` drivers.<br>`" + N + " × " + (N - 1) + "` counts each pair twice.<br>`" + N + " × " + (N - 1) + " ÷ 2 = " + total + "`",
      favPrompt: "How many pairs have a sum of more than `" + T + "`?",
      favCands: [{ v: F(count(function (t) { return t >= T; })), trap: "boundary" }, { v: F(2 * fav), trap: "ordered" }, { v: F(count(function (t, x, y) { return x > mo && y > mo; })), trap: "pairmean" }, { v: F(people), trap: "people" }],
      favMove: "Start from the largest. List each pair with a sum more than `" + T + "` once.<br>" + lines.join("<br>") + "<br>No other pair has a sum more than `" + T + "`: `" + fav + "` pairs.",
      probCands: [{ v: F(fav, N * (N - 1)), trap: "ordered" }, { v: F(fav, N * N), trap: "samepick" }],
      solHow: "The mean of the two exceeds `" + mo + "`: their sum is more than `" + T + "`. Count the favourable pairs.",
      solLines: lines.map(function (l) { return l + "."; }).concat(["Number of favourable pairs `= " + fav + "`. Number of all possible pairs `= " + N + " × " + (N - 1) + " ÷ 2 = " + total + "`."]) });
    return finish("2026", real, nm, Q, stem, { data: data, fav: fav });
  }

  // Mock 1 Q12: unknown leaves a and b; the range and the mean are given; two more data keep the mean and widen the range
  function bMock(nm, real) {
    var Q = Ctx(["(a) ", "(b) ", "(c) "]), st = nm.stems, rows = nm.rows, val = nm.val, data = dataOf(st, fillRows(st, rows, val)), N = data.length, M = nm.M;
    var mn = data[0], hiS = st[st.length - 1] * 10, R = data[N - 1] - mn, aS = st[0] * 10, aPos = posOf(rows, "a")[0];
    var stem = ql("The stem-and-leaf diagram below shows the distribution of the scores (in marks) of " + mh(N) + " students in a quiz.") + stemLeaf(nm) +
      ql("It is given that the range and the mean of the distribution are " + hp("g1", mh(R) + " marks") + " and " + hp("g2", mh(M) + " marks") + " respectively.") +
      qpart(0, "(a) Find " + mh("a") + " and " + mh("b") + ".") + qpart(1, "(b) Find the median and the inter-quartile range of the distribution.") +
      qpart(2, "(c) Two more students now take the quiz. It is found that " + hp("g3", "the mean of the distribution remains unchanged while the range of the distribution is increased by " + mh(nm.inc) + " marks") + ". Find the scores of these two students.");
    Q.sol.push({ part: "(a)" });
    var eqR = mh("(" + hiS + " + b) − " + mn + " = " + R);
    choose(Q, { kind: "unknown", part: 0, hl: ["g1", "d1", "d" + N], prompt: "Which equation does the range give?", right: eqR,
      cands: [{ html: mh("b − " + (mn % 10) + " = " + R), trap: "stem" }, { html: mh("(" + hiS + " + b) − (" + aS + " + a) = " + R), trap: "wrongend" }, { html: mh("(" + hiS + " + b) − " + mn + " = " + M), trap: "mixmeasure" }],
      move: "Two conditions: the range has one unknown, so use it first.<br>Largest: `" + hiS + " + b`. Smallest: `" + mn + "`.<br>" + plainEq(eqR) + "<br>`b = " + val.b + "`", so: { l: "`b`", r: mh(val.b) } });
    addRow(Q, { t: "num", part: 0, label: "`b`", acc: "val", ans: F(val.b), wrong: [{ v: F(R + mn % 10), trap: "stem" }] });
    Q.sol.push({ how: "The range has one unknown: use it first." });
    Q.sol.push({ eqs: [[mh("(" + hiS + " + b) − " + mn), "=", mh(R)], [mh("b"), "=", mh(val.b)]] });
    Q.facts.push("`b = " + val.b + "`");
    var S = sumStep(Q, { part: 0, hl: ["g2"], M: M, N: N });
    leafFromSum(Q, { part: 0, L: "a", s: st[0], S: S, K: sumArr(data) - aS - val.a, M: M, N: N, hl: ["g2", "d" + aPos] });
    Q.answers.push("(a) " + mh("a = " + val.a) + ", " + mh("b = " + val.b));
    Q.sol.push({ part: "(b)" });
    lMedian(Q, data, { part: 1 }); lIQR(Q, data, { part: 1 });
    Q.sol.push({ part: "(c)" });
    twoNew(Q, { part: 2, data: data, M: M, M2: M, inc: nm.inc, x: "x", y: "y", unit: "marks", noun: "score", hl: ["g3"] });
    return finish("Mock", real, nm, Q, stem, { data: data });
  }

  /* ---------- Forms, the paper's numbers and answers ---------- */
  var FORMS = {
    "2026": { paper: "2026 Q10", fam: "rangeiqr", nums: { stems: [2, 3, 4, 5], rows: [[5, 6, 9], [2, 3, 3, 6, 6, 7, 8], [0, 0, 2, 2, 5, 5, 7, 7, 7], ["w"]], w: 3, p: 7, q: 3 }, build: b2026 },
    "2025": { paper: "2025 Q12", fam: "rangeiqr", nums: { stems: [4, 5, 6, 7, 8], rows: [[5, 6, 8], ["w", "w", 6, 7], [3, 4, 5, 6, 9, 9], [0, 2], [7]], w: 2, after: [46, 54, 61, 64, 67] }, build: b2025 },
    "2024": { paper: "2024 Q11", fam: "mean", nums: { stems: [2, 3, 4], rows: [[0, 0, 1, "a", "a", "a", 8, 8, 9, 9], [0, 0, 2, 3, 4, 4, 7, 9], [0, "b"]], M: 30 }, build: b2024 },
    "2023": { paper: "2023 Q11", fam: "mean", nums: { f: [8, 5, 1], n: 6, M: 2 }, build: b2023 },
    "2022": { paper: "2022 Q11", fam: "rangeiqr", nums: { stems: [1, 2, 3, 4], rows: [[7, 8, 9], [0, "a", "a", 8, 8, 9], ["b", "b", 5, 5, 6, 6, 6, 6, 7, 8], [3]], val: { a: 2, b: 1 }, I: 14 }, build: b2022 },
    "2021": { paper: "2021 Q11", fam: "change", nums: { x0: 1, f: [15, 9, 2, 5, 4, 2, 5], add: 5 }, build: b2021 },
    "2020": { paper: "2020 Q11", fam: "rangeiqr", nums: { stems: [1, 2, 3, 4, 5], rows: [[1, 2, 3, 3], [3, 3, 4, 5, 6, 9, 9], [1, 6, 7, 8, 8, 8], [2], [0, "w"]], w: 6 }, build: b2020 },
    "2019": { paper: "2019 Q12", fam: "rangeiqr", nums: { stems: [5, 6, 7, 8], rows: [["a"], [0, 0, 3, "c", "c", 8, 9, 9, 9], [0, 1, 1, 1, 2, 2, 5, 6, 9], ["b"]], c: 4, I: 8, Rm: 34, M: 69 }, build: b2019 },
    "2018b": { paper: "2018 Q11", fam: "median", nums: { f: [2, 9, 6, 7] }, build: b2018b },
    "2018a": { paper: "2018 Q10", fam: "rangeiqr", nums: { v: [19, 27, 38, 48, 62], y: 38, yr: 20 }, build: b2018a },
    "2017": { paper: "2017 Q11", fam: "mean", nums: { stems: [6, 7, 8], rows: [[1, 1, 1, 3, 4, 6, 8, 9, 9], ["a", 7, 7, 8], [1, "b"]], val: { a: 2, b: 3 }, M: 70 }, build: b2017 },
    "2016": { paper: "2016 Q12", fam: "median", nums: { x0: 6, f: [11, null, 11, null, 4], aLo: 11, bLo: 4, bHi: 10 }, build: b2016 },
    "2015": { paper: "2015 Q12", fam: "change", nums: { stems: [4, 5, 6, 7], rows: [[0, 2, 3, 3, 3, 3, 9], [1, 1, 2, 2, 3, 7, 9], [3, 5, 8, 9], [8, 9]] }, build: b2015 },
    "2014": { paper: "2014 Q11", fam: "change", nums: { v: [18, 42, 55, 63, 91], M: 53, rem: [32, 34, 58, 59] }, build: b2014 },
    "2013": { paper: "2013 Q10", fam: "rangeiqr", nums: { A: [17, 18, 21, 21, 22, 22, 23, 23, 23, 31, 31, 34, 35, 36, 47, 47, 58, 68, 69, 69], stems: [2, 3, 4, 5, 6], rows: [["a", 5, 6, 7], [3, 3, 8], [3], [1, 2, 9], [7, "b"]], R: 47, gap: 40 }, build: b2013 },
    "2012": { paper: "2012 Q10", fam: "change", nums: { stems: [1, 2, 3], rows: [[0, 0, 1, 1, 2, 3, 4, 5, 5, 6, 6, 7, 7], [0, 0, 0, 5, 8], [4, 6]], m4: 18, k1: 19, k2: 20 }, build: b2012 },
    "Mock": { paper: "Mock 1 Q12", fam: "mean", nums: { stems: [4, 5, 6, 7, 8], rows: [[2, "a"], [1, 3, 5, 5, 8], [0, 2, 4, 4, 4, 6, 7, 9], [1, 3, 3, 8], ["b"]], val: { a: 8, b: 7 }, M: 63, inc: 3 }, build: bMock }
  };
  var REAL_ORDER = ["2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018b", "2018a", "2017", "2016", "2015", "2014", "2013", "2012", "Mock"];
  // every stage 3 row's answer, from the paper's own solutions (checked by tools/check_core.js)
  var KEYS = {
    "2026": ["12", "3", "47", "190", "7", "7/190"], "2025": ["42", "2", "5", "17", "10", "yes"], "2024": ["16", "3", "5", "21", "11"],
    "2023": ["6", "2", "2", "0.9", "4", "no"], "2022": ["2", "1", "no", "7.16"], "2021": ["3", "2", "1", "no", "42", "11", "10"],
    "2020": ["15", "6", "38", "3/10"], "2019": ["4", "7", "0", "1", "7.34"], "2018b": ["1", "8", "3", "19", "9"],
    "2018a": ["48", "62", "18", "44", "no"], "2017": ["3", "2", "69", "7.33", "2/5"], "2016": ["4", "12", "13", "8", "7.6"],
    "2015": ["55", "52", "39", "132", "52", "80"], "2014": ["73", "21", "1749", "54", "55"], "2013": ["31", "23", "7", "0", "2", "260", "32", "8/65"],
    "2012": ["18", "16", "18", "33", "no"], "Mock": ["7", "8", "64", "15", "126", "39", "87"]
  };

  /* ---------- Twins: the same forms with new numbers ---------- */
  function dp2(fr) { var d = fdec(fr); return d !== null && (d.split(".")[1] || "").length <= 2; }
  function sorted(k, lo, hi) { var a = []; for (var i = 0; i < k; i++) a.push(ri(lo, hi)); return a.sort(function (x, y) { return x - y; }); }
  function modeOk(data, min) { var c = {}, best = 0, ties = 0; data.forEach(function (x) { c[x] = (c[x] || 0) + 1; });
    Object.keys(c).forEach(function (k) { if (c[k] > best) { best = c[k]; ties = 1; } else if (c[k] === best) ties++; }); return ties === 1 && best >= (min || 2); }
  function stems(k, lo, hi) { return range(0, k - 1).map(function (i) { return lo + i; }); }
  var TWINS = {
    "2012": function () {
      var rows = [sorted(13, 0, 9), sorted(5, 0, 9), sorted(2, 0, 9)], nm = { stems: [1, 2, 3], rows: rows }, d = dataOf(nm.stems, rows);
      if (d[9] !== d[10] || d[8] === d[9] || d[10] === d[11]) return null;
      var md = d[9], m4 = ri(md + 1, md + 8), k1 = ri(md + 1, md + 6), k2 = ri(k1 + 1, k1 + 5), S = 4 * m4 - k1 - k2;
      if (S <= 2 * md || S > 2 * (d[19])) return null;
      if (!dp2(F(sumArr(d) + 4 * m4, 24))) return null;
      nm.m4 = m4; nm.k1 = k1; nm.k2 = k2; return nm;
    },
    "2013": function () {
      var A = sorted(20, 15, 69); if (!modeOk(A)) return null;
      var s0 = ri(1, 3), r0 = ["a"].concat(sorted(3, 1, 9)), last = [ri(0, 7), "b"];
      var rows = [r0, sorted(ri(2, 3), 0, 9), sorted(ri(1, 2), 0, 9), sorted(ri(2, 3), 0, 9), last];
      var a = ri(0, r0[1]), b = ri(last[0], 9), R = (s0 + 4) * 10 + b - s0 * 10 - a;
      return { A: A, stems: stems(5, s0), rows: rows, R: R, gap: pick([35, 40, 45]) };
    },
    "2014": function () {
      var v0 = ri(10, 30), v1 = v0 + ri(10, 25), v2 = v1 + ri(6, 15), v3 = v2 + ri(6, 15), v4 = v3 + ri(15, 35), M = ri(v1 + 3, v3 - 2);
      if (M === v2) return null;
      var lo = [ri(v0 + 1, v2 - 1), ri(v0 + 1, v2 - 1)].sort(function (x, y) { return x - y; }), hiA = ri(v2 + 1, v4 - 1), M2 = M + ri(-2, 2);
      var last = 33 * M - 29 * M2 - lo[0] - lo[1] - hiA;
      if (M2 === M || lo[0] === lo[1] || last <= hiA || last >= v4) return null;
      return { v: [v0, v1, v2, v3, v4], M: M, rem: [lo[0], lo[1], hiA, last] };
    },
    "2015": function () {
      var s0 = ri(3, 5), rows = [sorted(7, 0, 9), sorted(7, 0, 9), sorted(4, 0, 9), sorted(2, 0, 9)], nm = { stems: stems(4, s0), rows: rows };
      if (sumArr(dataOf(nm.stems, rows)) % 20) return null;
      return nm;
    },
    "2016": function () {
      var x0 = ri(4, 10), f0 = ri(6, 14), f2 = ri(6, 14), f4 = ri(2, 6), dd = f2 + f4 - f0, m = ri(2, 3), bLo = ri(2, 6), bHi = bLo + ri(4, 7);
      if (dd < 1 || bHi - m <= bLo + 1) return null;
      return { x0: x0, f: [f0, null, f2, null, f4], aLo: bHi - m - 1 + dd, bLo: bLo, bHi: bHi };
    },
    "2017": function () {
      var s0 = ri(3, 7), r0 = sorted(9, 0, 9), r1 = sorted(4, 0, 9), r2 = sorted(2, 0, 9);
      var val = { a: r1[0], b: r2[1] }, rows = [r0, ["a"].concat(r1.slice(1)), [r2[0], "b"]], st = stems(3, s0);
      var d = dataOf(st, fillRows(st, rows, val)), N = d.length;
      if (sumArr(d) % N || r0[0] === r0[1]) return null;
      return { stems: st, rows: rows, val: val, M: sumArr(d) / N };
    },
    "2018a": function () {
      var v0 = ri(15, 25), v1 = v0 + ri(5, 12), v2 = v1 + ri(5, 14), v3 = v2 + ri(5, 14), v4 = v3 + ri(8, 18);
      if (v4 - v2 < v2 - v0 + 2) return null;
      return { v: [v0, v1, v2, v3, v4], y: v2, yr: v2 - v0 + ri(1, 6) };
    },
    "2018b": function () {
      var f = [ri(1, 5), ri(6, 12), ri(3, 11), ri(3, 11)], T = f[0] + 2 * f[1] + 3 * f[2] + 4 * f[3], Sf = sumArr(f);
      var lo = f[2] + f[3] - f[0] - f[1] + 1, hi = f[1] + f[2] + f[3] - f[0] - 1;
      if (f[1] <= Math.max(f[0], f[2], f[3]) + 1 || lo < 2 || hi < lo + 3 || T % 2 || T / 2 - Sf < 1) return null;
      return { f: f };
    },
    "2019": function () {
      var s0 = ri(4, 6), st = stems(4, s0), c = ri(2, 7), r1 = sorted(3, 0, c).concat(["c", "c"], sorted(4, c, 9)), r2 = sorted(9, 0, 9);
      if ((r2[4] + r2[5]) % 2) return null;
      var rows = [["a"], r1, r2, ["b"]], d0 = dataOf(st, fillRows(st, rows, { a: 0, b: 0, c: c })), K = sumArr(d0) - st[0] * 10 - st[3] * 10;
      var q3 = st[2] * 10 + (r2[4] + r2[5]) / 2, I = q3 - st[1] * 10 - c;
      var S = ((20 - (K + st[0] * 10 + st[3] * 10) % 20) % 20);
      if (S < 4 || S > 14 || I < 3) return null;
      var all = []; for (var a = 0; a <= 9; a++) if (S - a >= 0 && S - a <= 9) all.push([a, S - a]);
      var m = ri(2, 3); if (m >= all.length) return null;
      var gap = all[m][1] - all[m][0];
      return { stems: st, rows: rows, c: c, I: I, Rm: gap + (st[3] - st[0]) * 10, M: (K + st[0] * 10 + st[3] * 10 + S) / 20 };
    },
    "2020": function () {
      var s0 = ri(1, 3), st = stems(5, s0), rows = [sorted(4, 0, 9), sorted(7, 0, 9), sorted(6, 0, 9), sorted(1, 0, 9), sorted(1, 0, 6)];
      var q1 = st[1] * 10 + (rows[1][0] + rows[1][1]) / 2, q3 = st[2] * 10 + (rows[2][3] + rows[2][4]) / 2, I = q3 - q1, mn = st[0] * 10 + rows[0][0];
      var w = 3 * I - (st[4] * 10 - mn);
      if (I % 1 || w < rows[4][0] || w > 9) return null;
      rows[4] = [rows[4][0], "w"];
      if (!modeOk(dataOf(st, fillRows(st, rows, { w: w })))) return null;
      return { stems: st, rows: rows, w: w };
    },
    "2021": function () {
      var f = [ri(6, 16), ri(3, 12), ri(1, 6), ri(1, 7), ri(1, 7), ri(1, 5), ri(1, 7)], D = Dist(range(1, 7), f), M = fnum(D.mean), md = fnum(D.median), mo = D.mode;
      if (M % 1 || md % 1 || !mo || fnum(mo) === md || md + 2 > 6) return null;
      return { x0: 1, f: f, add: ri(Math.max(md + 3, M + 2), 7) };
    },
    "2022": function () {
      var st = stems(4, ri(1, 3)), r0 = sorted(3, 0, 9), a = ri(r0.length ? 0 : 0, 7), r1 = [ri(0, a)].concat(["a", "a"], sorted(3, a, 9));
      var b = ri(0, 4), r2 = ["b", "b"].concat(sorted(8, b, 9)), r3 = [ri(0, 9)];
      if ((r2[5] + r2[6]) % 2 || r0[0] === r0[1]) return null;
      var rows = [r0, r1, r2, r3], val = { a: a, b: b }, d = dataOf(st, fillRows(st, rows, val));
      if (!sortedOk(d) || d[18] === d[19] || !modeOk(d, 3)) return null;
      var c = {}; d.forEach(function (x) { c[x] = (c[x] || 0) + 1; }); var cs = Object.keys(c).map(function (k) { return c[k]; }).sort(function (x, y) { return y - x; });
      if (cs[0] - 1 <= cs[1]) return null;
      var q3 = st[2] * 10 + (r2[5] + r2[6]) / 2;
      return { stems: st, rows: rows, val: val, I: q3 - st[1] * 10 - a };
    },
    "2023": function () {
      var f4 = ri(1, 3), f1 = 2 * f4 + ri(1, 8), f2 = ri(2, 9), n0 = f1 - 2 * f4;
      if (!dp2(Dist([1, 2, 3, 4], [f1, f2, n0, f4]).vr)) return null;
      return { f: [f1, f2, f4], n: n0, M: 2 };
    },
    "2024": function () {
      var st = stems(3, ri(1, 4)), p = sorted(3, 0, 5), q = sorted(4, p[2] + 2, 9), r1 = sorted(8, 0, 9), x = ri(0, 4);
      if ((r1[4] + r1[5]) % 2) return null;
      var rows = [p.concat(["a", "a", "a"], q), r1, [x, "b"]], a = ri(p[2], q[0]), b = ri(x, 9);
      var d = dataOf(st, fillRows(st, rows, { a: a, b: b }));
      if (sumArr(d) % 20) return null;
      return { stems: st, rows: rows, M: sumArr(d) / 20 };
    },
    "2025": function () {
      var st = stems(5, ri(3, 5)), w = ri(0, 5), rows = [sorted(3, 0, 9), ["w", "w"].concat(sorted(2, w, 9)), sorted(6, 0, 9), sorted(2, 0, 9), sorted(1, 0, 9)];
      if ((rows[2][4] + rows[2][5]) % 2) return null;
      var d = dataOf(st, fillRows(st, rows, { w: w })), R = d[15] - d[0], q3 = st[2] * 10 + (rows[2][4] + rows[2][5]) / 2, I = q3 - st[1] * 10 - w;
      var a0 = d[0] + ri(0, 3), a3 = q3 - ri(2, 7), a1 = a3 - ri(4, I - 2), a2 = ri(a1 + 1, a3 - 1), a4 = a3 + ri(2, 6);
      if (I < 7 || a1 <= a0 + 1 || a2 <= a1 || a2 >= a3 || a4 - a0 >= R || R - I < 3) return null;
      return { stems: st, rows: rows, w: w, after: [a0, a1, a2, a3, a4] };
    },
    "2026": function () {
      var st = stems(4, ri(1, 4)), rows = [sorted(3, 0, 9), sorted(7, 0, 9), sorted(9, 0, 9), ["w"]];
      var q1 = st[1] * 10 + (rows[1][1] + rows[1][2]) / 2, q3 = st[2] * 10 + (rows[2][4] + rows[2][5]) / 2, I = q3 - q1, mn = st[0] * 10 + rows[0][0];
      var pq = pick([[7, 3], [5, 2], [8, 3], [9, 4], [5, 3], [7, 4], [9, 5], [11, 4]]), top = I * pq[0];
      if (I % 1 || I < 4 || top % pq[1]) return null;
      var w = top / pq[1] - (st[3] * 10 - mn);
      if (w < 0 || w > 9 || !modeOk(dataOf(st, fillRows(st, rows, { w: w })))) return null;
      return { stems: st, rows: rows, w: w, p: pq[0], q: pq[1] };
    },
    "Mock": function () {
      var st = stems(5, ri(3, 5)), x = ri(0, 6), rows = [[x, "a"], sorted(5, 0, 9), sorted(8, 0, 9), sorted(4, 0, 9), ["b"]], b = ri(0, 9);
      var K = sumArr(dataOf(st, fillRows(st, rows, { a: 0, b: b }))), a = (20 - K % 20) % 20;
      if (a < x || a > 9) return null;
      return { stems: st, rows: rows, val: { a: a, b: b }, M: (K + a) / 20, inc: ri(2, 5) };
    }
  };
  // what else a twin must keep from the paper: the same shape of question, and every step with four choices
  function twinOk(key, it) {
    if (!it.steps.every(function (st) { return st.opts.length === 4; })) return false;
    if (it.data && !sortedOk(it.data)) return false;
    if (!it.rows.every(function (r) { return r.t !== "num" || r.acc !== "val" || dp2(r.ans); })) return false;
    if (it.pairs && (it.pairs.length < 2 || it.pairs.length > 4)) return false;
    if (key === "2021") { var nm = it.nums, iv = nm.add - 1, md = fnum(it.D.median), it2 = md + 2 - 1;
      var bT = sumArr(nm.f.slice(0, it2)), aT = sumArr(nm.f.slice(it2 + 1));
      return it.nMean >= 1 && it.nMean % 1 === 0 && it.nMed < 500 && it.nMed === bT - nm.f[it2] - aT + 1 && it.nMode >= 1 && iv !== fnum(it.D.mode) - 1; }
    if (key === "2016") return it.pairs.length >= 2;
    if (key === "2013") return it.favs.every(function (v) { return v === it.favs[0]; }) && it.favs[0] >= 3 && it.favs[0] <= 60;
    if (key === "2026") return it.fav >= 1 && it.fav <= 25;
    if (key === "2018b") return it.lo >= 2;
    return true;
  }
  function twin(key) {
    var f = FORMS[key];
    for (var t = 0; t < 40000; t++) {
      var nm = TWINS[key](); if (!nm) continue;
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
