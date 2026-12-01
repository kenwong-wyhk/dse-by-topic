/* The hub's topic list, in the order the topics usually come in the paper (by question number).
   A topic with "dir" is live: the hub links to it and reads its progress from localStorage "key"
   (the trainer's own record), and "prefix" names every key the trainer saves, for the backup file.
   A topic without "dir" shows as Coming soon. "way" is the way in, on one short line (45 characters or fewer).
   To add a trainer once it is approved: give its row dir, key, prefix and way, then run node tools/assemble.js. */
window.HUB = {
  sections: [
    { id: "p1a1", name: "Paper 1 Section A(1)" },
    { id: "p1a2", name: "Paper 1 Section A(2)" },
    { id: "p1b", name: "Paper 1 Section B" }
  ],
  topics: [
    { sec: "p1a1", name: "Laws of indices", dir: "indices", key: "idx-trainer-v1", prefix: "idx-",
      way: "Remove brackets, combine, positive indices" },
    { sec: "p1a1", name: "Change of subject", dir: "change-of-subject", key: "cos-trainer-v1", prefix: "cos-",
      way: "Clear fractions, expand, collect, divide" },
    { sec: "p1a1", name: "Algebraic fractions", dir: "algebraic-fractions", key: "af-trainer-v1", prefix: "af-",
      way: "LCM as common denominator, expand, simplify" },
    { sec: "p1a1", name: "Rounding and errors", dir: "rounding", key: "rnd-trainer-v1", prefix: "rnd-",
      way: "Round to place; compare lower & upper limits" },
    { sec: "p1a1", name: "Factorization", dir: "factorisation", key: "fact-trainer-v1", prefix: "fact-",
      way: "Common factor (HCF) first, then count terms" },
    { sec: "p1a1", name: "Word problems", dir: "word-problems", key: "wp-trainer-v1", prefix: "wp-",
      way: "One equation per sentence, in word order" },
    { sec: "p1a1", name: "Ratios", dir: "ratios", key: "rat-trainer-v1", prefix: "rat-",
      way: "Find ratios, join a : b : c, use k-method" },
    { sec: "p1a1", name: "Compound inequalities", dir: "inequalities", key: "ineq-trainer-v1", prefix: "ineq-",
      way: "Solve each, then join on one number line" },
    { sec: "p1a1", name: "Percentages", dir: "percentages", key: "pct-trainer-v2", prefix: "pct-",
      way: "Let $C be the cost, or the one after “than”" },
    { sec: "p1a1", name: "Coordinates and transformations", dir: "coordinates", key: "coord-trainer-v1", prefix: "coord-",
      way: "Transform step by step, then use slopes" },
    { sec: "p1a1", name: "Angles and similar triangles" },
    { sec: "p1a1", name: "Statistics and probability", dir: "statistics", key: "stat-trainer-v1", prefix: "stat-",
      way: "Frequency table first, then the measure asked" },
    { sec: "p1a2", name: "Variation" },
    { sec: "p1a2", name: "Statistics", dir: "statistics-a2", key: "stat2-trainer-v1", prefix: "stat2-",
      way: "Count N, then write conditions as equations" },
    { sec: "p1a2", name: "Lines, circles and locus" },
    { sec: "p1a2", name: "Polynomials", dir: "polynomials", key: "poly-trainer-v1", prefix: "poly-",
      way: "f(a) is the remainder; then factorize and Δ" },
    { sec: "p1a2", name: "Mensuration" },
    { sec: "p1b", name: "Probability" }
  ]
};
