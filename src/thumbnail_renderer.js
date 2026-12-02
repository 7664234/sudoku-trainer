// High-DPI <canvas> miniature Sudoku board renderer for the 44 technique cards
// Faithfully reproduces the Sudoku Clean thumbnail look (shaded houses, colored cells,
// candidate badges, and strong/weak chain links).

const CELL_FILL = {
  green: "rgba(46, 139, 87, 0.22)",
  blue: "rgba(47, 91, 211, 0.20)",
  amber: "rgba(201, 138, 18, 0.24)",
  purple: "rgba(123, 79, 196, 0.20)",
  red: "rgba(211, 58, 44, 0.20)"
};

const CAND_FILL = {
  green: "#2e8b57",
  blue: "#2f5bd3",
  amber: "#c98a12",
  purple: "#7b4fc4",
  red: "#d33a2c"
};

function candSubPos(cellSize, r, c, d) {
  const x0 = c * cellSize;
  const y0 = r * cellSize;
  const sr = Math.floor((d - 1) / 3);
  const sc = (d - 1) % 3;
  const sub = cellSize / 3;
  return {
    cx: x0 + (sc + 0.5) * sub,
    cy: y0 + (sr + 0.5) * sub,
    sub
  };
}

function groupCenter(cellSize, nodes) {
  let sx = 0, sy = 0;
  for (const n of nodes) {
    const p = candSubPos(cellSize, n.r, n.c, n.d);
    sx += p.cx;
    sy += p.cy;
  }
  return { cx: sx / nodes.length, cy: sy / nodes.length };
}

function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name, fb) => cs.getPropertyValue(name).trim() || fb;
  return {
    bg: v("--thumb-bg", "#ffffff"),
    house: v("--thumb-house", "rgba(0,0,0,0.05)"),
    houseHot: v("--thumb-house-hot", "rgba(47,91,211,0.08)"),
    given: v("--thumb-given", "#1b1c1d"),
    solved: v("--thumb-solved", "#2f5bd3"),
    cand: v("--thumb-cand", "rgba(27,28,29,0.45)"),
    line: v("--thumb-line", "rgba(27,28,29,0.14)"),
    box: v("--thumb-box", "#1b1c1d"),
    strong: v("--link-strong", "#2e8b57"),
    weak: v("--link-weak", "#c98a12")
  };
}

export function renderThumbnailCanvas(canvas, puzzle) {
  const pal = readPalette();
  const size = 216; // Divisible by 9 * 3 = 27 (8px per sub-candidate!)
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = size * dpr;
  canvas.height = size * dpr;

  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  const cell = size / 9; // 24px

  // 1. Base muted slate-grey background (matching screenshots 230400..230419)
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, size, size);

  // 2. Shaded houses (rows, cols, boxes)
  for (const h of puzzle.houses || []) {
    ctx.fillStyle = h.color === "muted" ? pal.house : pal.houseHot;

    if (h.type === "row") {
      ctx.fillRect(0, h.idx * cell, size, cell);
    } else if (h.type === "col") {
      ctx.fillRect(h.idx * cell, 0, cell, size);
    } else if (h.type === "box") {
      const br = Math.floor(h.idx / 3) * 3;
      const bc = (h.idx % 3) * 3;
      ctx.fillRect(bc * cell, br * cell, cell * 3, cell * 3);
    }
  }

  // 3. Highlighted cells
  for (const cm of puzzle.cellMarks || []) {
    ctx.fillStyle = CELL_FILL[cm.color] || CELL_FILL.green;
    ctx.fillRect(cm.c * cell, cm.r * cell, cell, cell);
  }

  // Build quick lookup for highlighted candidates
  const candMap = new Map();
  for (const cm of puzzle.candMarks || []) {
    candMap.set(`${cm.r},${cm.c},${cm.d}`, cm.color);
  }

  // 4. Digits & Pencil Marks
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const idx = r * 9 + c;
      const g = puzzle.givens.charCodeAt(idx) - 48;
      const sv = puzzle.solved.charCodeAt(idx) - 48;
      const val = g || sv;

      if (val > 0) {
        ctx.fillStyle = g > 0 ? pal.given : pal.solved;
        ctx.font = "600 13px sans-serif";
        ctx.fillText(String(val), (c + 0.5) * cell, (r + 0.53) * cell);
      } else {
        const mask = puzzle.cands[idx];
        for (let d = 1; d <= 9; d++) {
          if (!(mask & (1 << (d - 1)))) continue;
          const { cx, cy, sub } = candSubPos(cell, r, c, d);
          const col = candMap.get(`${r},${c},${d}`);
          if (col) {
            ctx.fillStyle = CAND_FILL[col] || CAND_FILL.green;
            const pad = 0.6;
            ctx.fillRect(cx - sub / 2 + pad, cy - sub / 2 + pad, sub - pad * 2, sub - pad * 2);
            ctx.fillStyle = "#ffffff";
            ctx.font = "700 6.2px sans-serif";
            ctx.fillText(String(d), cx, cy + 0.3);
          } else {
            ctx.fillStyle = pal.cand;
            ctx.font = "500 5.5px sans-serif";
            ctx.fillText(String(d), cx, cy + 0.3);
          }
        }
      }
    }
  }

  // 5. Grid lines (thin cells + bold 3x3 boxes)
  for (let i = 0; i <= 9; i++) {
    const isBox = i % 3 === 0;
    ctx.strokeStyle = isBox ? pal.box : pal.line;
    ctx.lineWidth = isBox ? 1.2 : 0.6;
    const pos = i * cell;

    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }

  // 6. Chain Links (Strong = solid green, Weak = dashed amber)
  for (const lk of puzzle.links || []) {
    const p1 = groupCenter(cell, lk.from);
    const p2 = groupCenter(cell, lk.to);

    ctx.save();
    ctx.strokeStyle = lk.strong ? pal.strong : pal.weak;
    ctx.lineWidth = lk.strong ? 1.6 : 1.3;
    if (!lk.strong) ctx.setLineDash([3, 2.2]);

    const dx = p2.cx - p1.cx;
    const dy = p2.cy - p1.cy;
    const len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(8, len * 0.12);
    const mx = (p1.cx + p2.cx) / 2 - (dy / len) * bend;
    const my = (p1.cy + p2.cy) / 2 + (dx / len) * bend;

    ctx.beginPath();
    ctx.moveTo(p1.cx, p1.cy);
    ctx.quadraticCurveTo(mx, my, p2.cx, p2.cy);
    ctx.stroke();
    ctx.restore();
  }
}
