// Interactive 9x9 Sudoku Board + Standard Sudoku 1~9 Multi-Layer Highlighting + SVG Chain Layer

const SVG_NS = "http://www.w3.org/2000/svg";

function popcnt9(m) {
  let c = 0;
  let v = m;
  while (v) {
    v &= v - 1;
    c++;
  }
  return c;
}

function nodePoint900(r, c, d) {
  const cellW = 100;
  if (!d || d < 1 || d > 9) {
    return { x: (c + 0.5) * cellW, y: (r + 0.5) * cellW };
  }
  const sr = Math.floor((d - 1) / 3);
  const sc = (d - 1) % 3;
  const sub = cellW / 3;
  return {
    x: c * cellW + (sc + 0.5) * sub,
    y: r * cellW + (sr + 0.5) * sub
  };
}

function groupBounds900(nodes) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let sx = 0, sy = 0;
  for (const n of nodes) {
    const p = nodePoint900(n.r, n.c, n.d);
    sx += p.x;
    sy += p.y;
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return {
    cx: sx / nodes.length,
    cy: sy / nodes.length,
    minX, minY, maxX, maxY
  };
}

export function renderBoard({
  gridEl,
  svgEl,
  puzzle,
  revealStage,      // 0: none, 1: hint1, 2: hint2 (houses+cells), 3: full answer
  filterMask,       // 9-bit mask for highlighted digits 1..9 (0 = none)
  selectedCell,     // { r, c } | null for peer cross-hair shading
  highlightBivalue, // boolean: outline 2-candidate cells
  userState,        // { cells: Map, cands: Map, links: Array, drawAnchor: {r,c,d}|null }
  found = null,     // Set<"r,c,d"> of eliminations the player already found
  wrongKey = null,  // "r,c,d" of the last wrong tap (brief shake)
  onCellTap,
  onCandTap
}) {
  const multiCount = popcnt9(filterMask);

  // 1. Precompute house shading map
  const houseAt = new Array(81).fill("");
  if (revealStage >= 2) {
    for (const h of puzzle.houses || []) {
      const cls = `house-${h.color || "muted"}`;
      if (h.type === "row") {
        for (let c = 0; c < 9; c++) houseAt[h.idx * 9 + c] = cls;
      } else if (h.type === "col") {
        for (let r = 0; r < 9; r++) houseAt[r * 9 + h.idx] = cls;
      } else if (h.type === "box") {
        const br0 = Math.floor(h.idx / 3) * 3;
        const bc0 = (h.idx % 3) * 3;
        for (let dr = 0; dr < 3; dr++) {
          for (let dc = 0; dc < 3; dc++) {
            houseAt[(br0 + dr) * 9 + (bc0 + dc)] = cls;
          }
        }
      }
    }
  }

  // 2. Precompute cell highlight map (user marks + hint/answer marks)
  const cellColorAt = new Map();
  for (const [k, col] of userState.cells.entries()) {
    cellColorAt.set(k, col);
  }
  if (revealStage >= 2) {
    for (const cm of puzzle.cellMarks || []) {
      cellColorAt.set(`${cm.r},${cm.c}`, cm.color);
    }
  }

  // 3. Precompute candidate highlight map
  const candColorAt = new Map();
  for (const [k, col] of userState.cands.entries()) {
    candColorAt.set(k, col);
  }
  if (revealStage >= 3) {
    for (const cm of puzzle.candMarks || []) {
      candColorAt.set(`${cm.r},${cm.c},${cm.d}`, cm.color);
    }
  }

  const selBox = selectedCell
    ? Math.floor(selectedCell.r / 3) * 3 + Math.floor(selectedCell.c / 3)
    : -1;

  // 4. Build 9x9 DOM cells
  gridEl.innerHTML = "";
  const frag = document.createDocumentFragment();

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const idx = r * 9 + c;
      const box = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      const g = puzzle.givens.charCodeAt(idx) - 48;
      const sv = puzzle.solved.charCodeAt(idx) - 48;
      const val = g || sv;
      const mask = puzzle.cands[idx];

      const cellEl = document.createElement("div");
      cellEl.className = "sudoku-cell";
      cellEl.dataset.r = String(r);
      cellEl.dataset.c = String(c);

      // Selected cell & row/col/box peer cross-hair shading
      if (selectedCell) {
        if (selectedCell.r === r && selectedCell.c === c) {
          cellEl.classList.add("selected-cell");
        } else if (selectedCell.r === r || selectedCell.c === c || selBox === box) {
          cellEl.classList.add("peer-shade");
        }
      }

      if (houseAt[idx]) cellEl.classList.add(houseAt[idx]);

      // 1~9 Digit Highlighting on cell tile
      if (filterMask !== 0) {
        if (val > 0 && (filterMask & (1 << (val - 1)))) {
          cellEl.classList.add("digit-filled-match");
        } else if (val === 0 && (mask & filterMask) !== 0) {
          cellEl.classList.add("digit-cand-match");
          if (multiCount >= 2 && (mask & ~filterMask) === 0) {
            cellEl.classList.add("digit-subset-match");
          }
        }
      }

      const cCol = cellColorAt.get(`${r},${c}`);
      if (cCol) {
        cellEl.classList.add(`cell-${cCol}`);
      }

      if (highlightBivalue && val === 0 && popcnt9(mask) === 2) {
        cellEl.classList.add("bivalue-cell");
      }

      if (
        userState.drawAnchor &&
        userState.drawAnchor.r === r &&
        userState.drawAnchor.c === c &&
        !userState.drawAnchor.d
      ) {
        cellEl.classList.add("draw-anchor");
      }

      if (val > 0) {
        const span = document.createElement("span");
        span.className = `cell-value ${g > 0 ? "given" : "solved"}`;
        if (filterMask & (1 << (val - 1))) span.classList.add("digit-focus");
        span.textContent = String(val);
        cellEl.appendChild(span);
      } else {
        const cGrid = document.createElement("div");
        cGrid.className = "cand-grid";
        for (let d = 1; d <= 9; d++) {
          const item = document.createElement("div");
          const dBit = 1 << (d - 1);
          const hasCand = (mask & dBit) !== 0;
          if (!hasCand) {
            item.className = "cand-item empty";
          } else {
            item.className = "cand-item";
            item.textContent = String(d);
            item.dataset.r = String(r);
            item.dataset.c = String(c);
            item.dataset.d = String(d);

            const mCol = candColorAt.get(`${r},${c},${d}`);
            const isHighlightedDigit = (filterMask & dBit) !== 0;
            const ck = `${r},${c},${d}`;

            if (found && found.has(ck)) {
              item.classList.add("cand-found");
            } else if (mCol) {
              item.classList.add(`mark-${mCol}`);
              if (isHighlightedDigit) item.classList.add("digit-ring");
            } else if (isHighlightedDigit) {
              item.classList.add("digit-focus");
            } else if (filterMask !== 0) {
              item.classList.add("digit-dim");
            }
            if (wrongKey === ck) item.classList.add("cand-wrong");

            if (
              userState.drawAnchor &&
              userState.drawAnchor.r === r &&
              userState.drawAnchor.c === c &&
              userState.drawAnchor.d === d
            ) {
              item.classList.add("selected-node");
            }

            item.addEventListener("click", ev => {
              ev.stopPropagation();
              onCandTap(r, c, d);
            });
          }
          cGrid.appendChild(item);
        }
        cellEl.appendChild(cGrid);
      }

      cellEl.addEventListener("click", () => onCellTap(r, c, val));
      frag.appendChild(cellEl);
    }
  }
  gridEl.appendChild(frag);

  // 5. Render SVG Chain Links & Grouped Node Capsules
  const pfx = svgEl.id || "board-svg";
  svgEl.setAttribute("viewBox", "0 0 900 900");
  svgEl.innerHTML = `
    <defs>
      <marker id="${pfx}-arrow-strong" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M 0 1.5 L 9 5 L 0 8.5 z" style="fill:var(--link-strong)"></path>
      </marker>
      <marker id="${pfx}-arrow-weak" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M 0 1.5 L 9 5 L 0 8.5 z" style="fill:var(--link-weak)"></path>
      </marker>
      <marker id="${pfx}-arrow-user" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M 0 1.5 L 9 5 L 0 8.5 z" style="fill:var(--link-user)"></path>
      </marker>
    </defs>
  `;

  const drawnGroups = new Set();
  const groupHalfPad = 13;

  const boxExitDist = (gb, nodes, ux, uy, extra) => {
    if (nodes.length < 2) return 15 + extra;
    const hw = (gb.maxX - gb.minX) / 2 + groupHalfPad + extra;
    const hh = (gb.maxY - gb.minY) / 2 + groupHalfPad + extra;
    const tx = Math.abs(ux) > 1e-4 ? hw / Math.abs(ux) : Infinity;
    const ty = Math.abs(uy) > 1e-4 ? hh / Math.abs(uy) : Infinity;
    return Math.min(tx, ty);
  };

  const drawLink = (fromNodes, toNodes, strong, isUser = false) => {
    const g1 = groupBounds900(fromNodes);
    const g2 = groupBounds900(toNodes);

    for (const [nodes, gb] of [[fromNodes, g1], [toNodes, g2]]) {
      if (nodes.length >= 2) {
        const gKey = `${gb.minX},${gb.minY},${gb.maxX},${gb.maxY}`;
        if (!drawnGroups.has(gKey)) {
          drawnGroups.add(gKey);
          const rect = document.createElementNS(SVG_NS, "rect");
          rect.setAttribute("x", String(gb.minX - groupHalfPad));
          rect.setAttribute("y", String(gb.minY - groupHalfPad));
          rect.setAttribute("width", String(gb.maxX - gb.minX + groupHalfPad * 2));
          rect.setAttribute("height", String(gb.maxY - gb.minY + groupHalfPad * 2));
          rect.setAttribute("rx", "6");
          rect.style.fill = "var(--group-fill)";
          rect.style.stroke = "var(--link-weak)";
          rect.setAttribute("stroke-width", "2");
          rect.setAttribute("stroke-dasharray", "5 3");
          svgEl.appendChild(rect);
        }
      }
    }

    const dx = g2.cx - g1.cx;
    const dy = g2.cy - g1.cy;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return;

    const ux = dx / dist;
    const uy = dy / dist;
    const trimStart = boxExitDist(g1, fromNodes, ux, uy, 1);
    const trimEnd = boxExitDist(g2, toNodes, ux, uy, 3);

    if (dist <= trimStart + trimEnd + 4) {
      const mStart = Math.min(trimStart, dist * 0.35);
      const mEnd = Math.min(trimEnd, dist * 0.35);
      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", String(g1.cx + ux * mStart));
      line.setAttribute("y1", String(g1.cy + uy * mStart));
      line.setAttribute("x2", String(g2.cx - ux * mEnd));
      line.setAttribute("y2", String(g2.cy - uy * mEnd));
      line.style.stroke = isUser ? "var(--link-user)" : strong ? "var(--link-strong)" : "var(--link-weak)";
      line.setAttribute("stroke-width", "3.4");
      if (!strong) line.setAttribute("stroke-dasharray", "7 5");
      svgEl.appendChild(line);
      return;
    }

    const sx = g1.cx + ux * trimStart;
    const sy = g1.cy + uy * trimStart;
    const ex = g2.cx - ux * trimEnd;
    const ey = g2.cy - uy * trimEnd;

    const bend = Math.min(34, dist * 0.12);
    const mx = (sx + ex) / 2 - uy * bend;
    const my = (sy + ey) / 2 + ux * bend;

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`);
    path.setAttribute("fill", "none");
    path.style.stroke = isUser ? "var(--link-user)" : strong ? "var(--link-strong)" : "var(--link-weak)";
    path.setAttribute("stroke-width", strong ? "4.2" : "3.6");
    if (!strong) path.setAttribute("stroke-dasharray", "10 7");
    path.setAttribute(
      "marker-end",
      isUser ? `url(#${pfx}-arrow-user)` : strong ? `url(#${pfx}-arrow-strong)` : `url(#${pfx}-arrow-weak)`
    );
    svgEl.appendChild(path);
  };

  for (const ulk of userState.links) {
    drawLink([ulk.from], [ulk.to], ulk.strong, true);
  }

  if (revealStage >= 3) {
    for (const lk of puzzle.links || []) {
      drawLink(lk.from, lk.to, lk.strong, false);
    }
  }
}
