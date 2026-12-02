// Exact Sudoku Symmetry Group Transformer (B9 x B9 x Z2 x S9)
// Preserves unique solution, candidate validity, and all 44 technique structures!

function shuffleArray(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeBandLinePermutation() {
  const bands = shuffleArray([0, 1, 2]);
  const map = new Array(9);
  for (let b = 0; b < 3; b++) {
    const inner = shuffleArray([0, 1, 2]);
    for (let k = 0; k < 3; k++) {
      map[b * 3 + k] = bands[b] * 3 + inner[k];
    }
  }
  return map;
}

export function transformPuzzle(base, identity = false) {
  if (identity) {
    return JSON.parse(JSON.stringify(base));
  }

  const transpose = Math.random() < 0.5;
  const rowMap = makeBandLinePermutation();
  const colMap = makeBandLinePermutation();
  const permDigits = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const digitMap = [0, ...permDigits];

  const mapCell = (r, c) =>
    transpose
      ? { r: rowMap[c], c: colMap[r] }
      : { r: rowMap[r], c: colMap[c] };

  const mapDigit = d => (d >= 1 && d <= 9 ? digitMap[d] : 0);

  const mapMask = mask => {
    let out = 0;
    for (let d = 1; d <= 9; d++) {
      if (mask & (1 << (d - 1))) {
        out |= 1 << (digitMap[d] - 1);
      }
    }
    return out;
  };

  const newGivens = new Array(81).fill("0");
  const newSolved = new Array(81).fill("0");
  const newSol = new Array(81).fill("0");
  const newCands = new Array(81).fill(0);

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const oldIdx = r * 9 + c;
      const { r: nr, c: nc } = mapCell(r, c);
      const newIdx = nr * 9 + nc;

      const gVal = base.givens.charCodeAt(oldIdx) - 48;
      const svVal = base.solved.charCodeAt(oldIdx) - 48;
      const slVal = base.solution.charCodeAt(oldIdx) - 48;

      newGivens[newIdx] = String(mapDigit(gVal));
      newSolved[newIdx] = String(mapDigit(svVal));
      newSol[newIdx] = String(mapDigit(slVal));
      newCands[newIdx] = mapMask(base.cands[oldIdx]);
    }
  }

  const newHouses = (base.houses || []).map(h => {
    if (h.type === "row") {
      return transpose
        ? { type: "col", idx: colMap[h.idx], color: h.color }
        : { type: "row", idx: rowMap[h.idx], color: h.color };
    }
    if (h.type === "col") {
      return transpose
        ? { type: "row", idx: rowMap[h.idx], color: h.color }
        : { type: "col", idx: colMap[h.idx], color: h.color };
    }
    // box
    const br0 = Math.floor(h.idx / 3) * 3;
    const bc0 = (h.idx % 3) * 3;
    const mc = mapCell(br0, bc0);
    return {
      type: "box",
      idx: Math.floor(mc.r / 3) * 3 + Math.floor(mc.c / 3),
      color: h.color
    };
  });

  const newCellMarks = (base.cellMarks || []).map(cm => {
    const mc = mapCell(cm.r, cm.c);
    return { r: mc.r, c: mc.c, color: cm.color };
  });

  const newCandMarks = (base.candMarks || []).map(cm => {
    const mc = mapCell(cm.r, cm.c);
    return { r: mc.r, c: mc.c, d: mapDigit(cm.d), color: cm.color };
  });

  const newLinks = (base.links || []).map(lk => ({
    strong: lk.strong,
    from: lk.from.map(n => {
      const mc = mapCell(n.r, n.c);
      return { r: mc.r, c: mc.c, d: mapDigit(n.d) };
    }),
    to: lk.to.map(n => {
      const mc = mapCell(n.r, n.c);
      return { r: mc.r, c: mc.c, d: mapDigit(n.d) };
    })
  }));

  const newFocusDigits = (base.focusDigits || []).map(mapDigit);

  return {
    techId: base.techId,
    givens: newGivens.join(""),
    solved: newSolved.join(""),
    solution: newSol.join(""),
    cands: newCands,
    focusDigits: newFocusDigits,
    houses: newHouses,
    cellMarks: newCellMarks,
    candMarks: newCandMarks,
    links: newLinks
  };
}
