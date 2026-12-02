import { CATEGORIES, TECHNIQUES, TECH_MAP, generateDynamicGuide } from "./techniques_meta.js";
import { PUZZLES_DB } from "./puzzles_data.js";
import { transformPuzzle } from "./symmetry.js";
import { renderThumbnailCanvas } from "./thumbnail_renderer.js";
import { renderBoard } from "./board_renderer.js";

// ------------------------------------------------------------
// Persistence
// ------------------------------------------------------------
const STORE_KEY = "sudoku_trainer_v2";
const LEGACY_STATS_KEY = "sudoku_clean_trainer_stats_v1";
const VALID_MODES = new Set(["one", "cat", "mid", "adv", "all"]);

function loadStore() {
  const base = {
    stats: { solved: 0, streak: 0, best: 0, finished: 0, clean: 0, perTech: {} },
    prefs: { mode: "one", techId: "x_wing", blind: false, view: "list", theme: "" }
  };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      const merged = {
        stats: { ...base.stats, ...(s.stats || {}) },
        prefs: { ...base.prefs, ...(s.prefs || {}) }
      };
      if (!VALID_MODES.has(merged.prefs.mode)) merged.prefs.mode = "one";
      return merged;
    }
    const legacy = JSON.parse(localStorage.getItem(LEGACY_STATS_KEY) || "null");
    if (legacy && typeof legacy === "object") {
      base.stats.perTech = { ...legacy };
      base.stats.solved = Object.values(legacy).reduce((a, v) => a + (v || 0), 0);
    }
  } catch {
    // storage unavailable — run with defaults
  }
  return base;
}

const store = loadStore();
function saveStore() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota / privacy mode errors
  }
}

// ------------------------------------------------------------
// State
// ------------------------------------------------------------
const CAT_MAP = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
const MID_LEVELS = new Set(["초급", "중급"]);

const state = {
  page: "play", // "play" | "gallery"
  mode: store.prefs.mode, // "one" | "cat" | "mid" | "adv" | "all"
  techId: TECH_MAP[store.prefs.techId] ? store.prefs.techId : "x_wing",
  blind: !!store.prefs.blind,
  view: store.prefs.view === "grid" ? "grid" : "list",
  search: "",
  sheetOpen: false,

  galleryCat: "all",
  gallerySearch: "",

  seqByTech: {},
  counter: 0,
  cur: null,

  filterMask: 0,
  multi: false,
  bivalue: false,
  selectedCell: null,

  activeTool: null,
  cellColor: "green",
  memoColor: "green",
  drawStrong: true,
  userState: { cells: new Map(), cands: new Map(), links: [], drawAnchor: null },

  wrongKey: null,
  status: { text: "", tone: "" }
};

const $ = id => document.getElementById(id);
const els = {
  topTabs: $("top-tabs"),
  playPage: $("play-page"),
  galleryPage: $("gallery-page"),

  statSolved: $("stat-solved"),
  statStreak: $("stat-streak"),
  statAcc: $("stat-acc"),
  themeBtn: $("theme-btn"),
  iconMoon: $("theme-icon-moon"),
  iconSun: $("theme-icon-sun"),
  helpBtn: $("help-btn"),

  picker: $("picker"),
  pickerClose: $("picker-close"),
  pickerOpen: $("picker-open"),
  mobileGuideBtn: $("mobile-guide-btn"),
  scrim: $("sheet-scrim"),
  modeSeg: $("mode-seg"),
  viewSeg: $("view-seg"),
  blindToggle: $("blind-toggle"),
  search: $("tech-search"),
  pickerList: $("picker-list"),
  switchName: $("switch-name"),
  switchSub: $("switch-sub"),

  grid: $("sudoku-grid"),
  svg: $("chain-svg"),
  boardLegend: $("board-legend"),
  numpad: $("digit-numpad"),

  panelTech: $("panel-tech"),
  panelGuideBtn: $("panel-guide-btn"),
  panelSeq: $("panel-seq"),
  panelTask: $("panel-task"),
  progressBar: $("progress-bar"),
  panelStatus: $("panel-status"),
  quiz: $("quiz"),
  quizOptions: $("quiz-options"),
  explain: $("explain"),
  explainTitle: $("explain-title"),
  explainBody: $("explain-body"),
  explainSteps: $("explain-steps"),
  elimList: $("elim-list"),
  hintBtn: $("btn-hint"),
  answerBtn: $("btn-answer"),
  nextBtn: $("btn-next"),

  tools: document.querySelectorAll(".tool[data-tool]"),
  bivalueBtn: $("toggle-bivalue"),
  multiBtn: $("toggle-multi"),
  palette: $("tool-palette"),

  gallerySearch: $("gallery-search"),
  galleryCats: $("gallery-cats"),
  gallerySections: $("gallery-sections"),

  helpDialog: $("help-dialog"),
  guideDialog: $("guide-dialog"),
  guideTitle: $("guide-title"),
  guideSub: $("guide-sub"),
  guideSummary: $("guide-summary"),
  guideSteps: $("guide-steps")
};

// ------------------------------------------------------------
// Theme
// ------------------------------------------------------------
function effectiveTheme() {
  if (store.prefs.theme === "dark" || store.prefs.theme === "light") {
    return store.prefs.theme;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme() {
  const pref = store.prefs.theme;
  if (pref === "dark" || pref === "light") {
    document.documentElement.setAttribute("data-theme", pref);
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  const isDark = effectiveTheme() === "dark";
  els.iconMoon.toggleAttribute("hidden", isDark);
  els.iconSun.toggleAttribute("hidden", !isDark);
  const themeColor = isDark ? "#131415" : "#f6f6f4";
  document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
    meta.setAttribute("content", themeColor);
  });
}

function toggleTheme() {
  const next = effectiveTheme() === "dark" ? "light" : "dark";
  store.prefs.theme = next;
  saveStore();
  applyTheme();
  if (state.page === "gallery") renderGalleryPage();
  else renderPicker();
}

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------
const rand = n => Math.floor(Math.random() * n);
const shuffle = arr => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const coord = (r, c) => `R${r + 1}C${c + 1}`;

function nameHidden() {
  const c = state.cur;
  return state.blind && c && !c.revealed && c.quizPick === null;
}

function poolForMode() {
  if (state.mode === "all") return TECHNIQUES.map(t => t.id);
  if (state.mode === "mid") return TECHNIQUES.filter(t => MID_LEVELS.has(t.level)).map(t => t.id);
  if (state.mode === "adv") return TECHNIQUES.filter(t => !MID_LEVELS.has(t.level)).map(t => t.id);
  if (state.mode === "cat") {
    const cat = TECH_MAP[state.techId].category;
    return TECHNIQUES.filter(t => t.category === cat).map(t => t.id);
  }
  return [state.techId];
}

function modeSubLabel(tech) {
  if (state.mode === "all") return "전체 44개 섞기";
  if (state.mode === "mid") return "초·중급 섞기";
  if (state.mode === "adv") return "고급·마스터 섞기";
  if (state.mode === "cat") return `${CAT_MAP[tech.category].title} 섞기`;
  return CAT_MAP[tech.category].title;
}

function buildQuiz(techId) {
  const tech = TECH_MAP[techId];
  const poolSet = new Set(poolForMode());
  const candidates = poolSet.size >= 4
    ? TECHNIQUES.filter(t => poolSet.has(t.id) && t.id !== techId)
    : TECHNIQUES.filter(t => t.id !== techId);

  const sameCat = shuffle(candidates.filter(t => t.category === tech.category));
  const diffCat = shuffle(candidates.filter(t => t.category !== tech.category));
  const fallback = shuffle(TECHNIQUES.filter(t => t.id !== techId));

  const merged = [];
  const seen = new Set([techId]);
  const ordered = state.mode === "cat"
    ? [...sameCat, ...fallback]
    : [...sameCat.slice(0, 1), ...diffCat, ...sameCat.slice(1), ...fallback];

  for (const cand of ordered) {
    if (!seen.has(cand.id)) {
      seen.add(cand.id);
      merged.push(cand);
    }
    if (merged.length === 3) break;
  }
  return shuffle([tech, ...merged]).map(t => t.id);
}

function clearHighlights() {
  state.filterMask = 0;
  state.selectedCell = null;
}

function resetUserMarks() {
  state.userState.cells.clear();
  state.userState.cands.clear();
  state.userState.links = [];
  state.userState.drawAnchor = null;
}

// ------------------------------------------------------------
// Navigation: Play <-> Full 44 Gallery
// ------------------------------------------------------------
function setPage(page, pushHash = true) {
  state.page = page === "gallery" ? "gallery" : "play";
  for (const btn of els.topTabs.querySelectorAll(".top-tab")) {
    if (btn.dataset.page === state.page) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  }
  els.playPage.hidden = state.page !== "play";
  els.galleryPage.hidden = state.page !== "gallery";

  if (state.page === "gallery") {
    if (pushHash) history.replaceState(null, "", "#gallery");
    renderStats();
    renderGalleryPage();
    window.scrollTo(0, 0);
  } else {
    if (pushHash) {
      if (state.mode === "one" && !state.blind && state.cur) {
        history.replaceState(null, "", `#${state.cur.techId}`);
      } else if (location.hash === "#gallery") {
        history.replaceState(null, "", location.pathname + location.search);
      }
    }
    render();
  }
}

// ------------------------------------------------------------
// Puzzle sessions
// ------------------------------------------------------------
function newSession(forcedTechId = null) {
  const pool = poolForMode();
  let techId = forcedTechId;
  if (!techId) {
    if (pool.length === 1) {
      techId = pool[0];
    } else {
      const prev = state.cur ? state.cur.techId : null;
      const choices = pool.filter(id => id !== prev);
      techId = choices[rand(choices.length)];
    }
  }

  const list = PUZZLES_DB[techId] || [];
  let puzzle;
  if (state.mode === "one" || forcedTechId) {
    if (state.seqByTech[techId] === undefined) {
      state.seqByTech[techId] = store.stats.perTech[techId] || 0;
    }
    const seq = state.seqByTech[techId]++;
    puzzle = transformPuzzle(list[seq % list.length], seq < list.length);
  } else {
    puzzle = transformPuzzle(list[rand(list.length)], false);
  }

  const guide = generateDynamicGuide(puzzle);
  const elimKeys = new Set(guide.elimList.map(m => `${m.r},${m.c},${m.d}`));

  state.counter++;
  state.cur = {
    techId,
    puzzle,
    guide,
    elimKeys,
    found: new Set(),
    wrong: 0,
    hintLevel: 0,
    revealed: false,
    solved: false,
    finished: false,
    quizOptions: state.blind ? buildQuiz(techId) : null,
    quizPick: null
  };
  clearHighlights();
  resetUserMarks();
  state.wrongKey = null;
  state.status = { text: "", tone: "" };

  if (state.page === "play") {
    if (state.mode === "one" && !state.blind) {
      history.replaceState(null, "", `#${techId}`);
    } else if (location.hash && location.hash !== "#gallery") {
      history.replaceState(null, "", location.pathname + location.search);
    }
    render();
  }
}

function finishPuzzle(asSolved) {
  const c = state.cur;
  if (c.finished) return;
  c.finished = true;
  state.filterMask = 0;
  const s = store.stats;
  s.finished++;
  if (asSolved) {
    c.solved = true;
    s.solved++;
    s.perTech[c.techId] = (s.perTech[c.techId] || 0) + 1;
    const clean = c.wrong === 0 && !(state.blind && c.quizPick !== null && c.quizPick !== c.techId);
    if (clean) {
      s.clean++;
      s.streak++;
      s.best = Math.max(s.best, s.streak);
    } else {
      s.streak = 0;
    }
  } else {
    c.revealed = true;
    if (state.blind && c.quizPick === null) c.quizPick = c.techId;
    s.streak = 0;
  }
  saveStore();
}

function tryEliminate(r, c, d) {
  const cur = state.cur;
  const key = `${r},${c},${d}`;
  state.selectedCell = { r, c };
  if (cur.found.has(key)) return render();

  if (cur.elimKeys.has(key)) {
    cur.found.add(key);
    state.wrongKey = null;
    if (cur.found.size === cur.elimKeys.size) {
      finishPuzzle(true);
      if (state.blind && cur.quizPick === null) {
        state.status = { text: "지울 후보를 모두 찾았습니다. 아래에서 어떤 기법인지도 골라보세요.", tone: "ok" };
      } else {
        state.status = cur.wrong === 0
          ? { text: "해결했습니다.", tone: "ok" }
          : { text: `해결했습니다. 잘못 누른 후보 ${cur.wrong}개.`, tone: "ok" };
      }
    } else {
      state.status = { text: `${coord(r, c)} 후보 ${d} 제거 (${cur.found.size}/${cur.elimKeys.size})`, tone: "ok" };
    }
  } else {
    cur.wrong++;
    store.stats.streak = 0;
    saveStore();
    state.wrongKey = key;
    state.status = { text: `${coord(r, c)}의 ${d}는 이 기법으로 지울 수 없습니다.`, tone: "err" };
    setTimeout(() => {
      if (state.wrongKey === key) state.wrongKey = null;
    }, 450);
  }
  render();
}

// ------------------------------------------------------------
// Rendering — Practice Page
// ------------------------------------------------------------
function renderStats() {
  const s = store.stats;
  els.statSolved.textContent = String(s.solved);
  els.statStreak.textContent = String(s.streak);
  els.statAcc.textContent = s.finished > 0 ? `${Math.round((s.clean / s.finished) * 100)}%` : "–";
}

function renderSeg(segEl, attr, value) {
  for (const b of segEl.querySelectorAll("button")) {
    b.setAttribute("aria-checked", b.dataset[attr] === value ? "true" : "false");
  }
}

function renderPicker() {
  renderSeg(els.modeSeg, "mode", state.mode);
  renderSeg(els.viewSeg, "view", state.view);
  els.blindToggle.checked = state.blind;
  els.picker.classList.toggle("open", state.sheetOpen);
  els.scrim.hidden = !state.sheetOpen;

  const q = state.search.trim().toLowerCase();
  const pool = new Set(poolForMode());
  const hideActive = nameHidden();
  els.pickerList.innerHTML = "";

  for (const cat of CATEGORIES) {
    const techs = TECHNIQUES.filter(t =>
      t.category === cat.id &&
      (!q || t.name.toLowerCase().includes(q) || t.en.toLowerCase().includes(q) || cat.title.toLowerCase().includes(q))
    );
    if (techs.length === 0) continue;

    const head = document.createElement("div");
    head.className = "cat-head";
    head.innerHTML = `<span>${cat.title}</span><span>${techs.length}</span>`;
    els.pickerList.appendChild(head);

    if (state.view === "grid") {
      const grid = document.createElement("div");
      grid.className = "thumb-grid";
      for (const t of techs) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "thumb-card";
        if (!hideActive && state.mode === "one" && t.id === state.techId) card.classList.add("active");
        card.title = t.name;
        const cv = document.createElement("canvas");
        const label = document.createElement("span");
        label.textContent = t.name;
        card.append(cv, label);
        card.addEventListener("click", () => pickTechnique(t.id));
        grid.appendChild(card);
        const sample = PUZZLES_DB[t.id] && PUZZLES_DB[t.id][0];
        if (sample) requestAnimationFrame(() => renderThumbnailCanvas(cv, sample));
      }
      els.pickerList.appendChild(grid);
    } else {
      for (const t of techs) {
        const row = document.createElement("button");
        row.type = "button";
        row.className = "tech-row";
        if (!hideActive && state.mode === "one" && t.id === state.techId) row.classList.add("active");
        if (state.mode !== "one" && pool.has(t.id)) row.classList.add("in-pool");
        const n = store.stats.perTech[t.id] || 0;
        row.innerHTML = `<span>${t.name}</span><span class="count">${n > 0 ? n : ""}</span>`;
        row.addEventListener("click", () => pickTechnique(t.id));
        els.pickerList.appendChild(row);
      }
    }
  }
  if (!els.pickerList.children.length) {
    els.pickerList.innerHTML = `<p class="cat-head">검색 결과 없음</p>`;
  }
}

function renderBoardLegend() {
  const c = state.cur;
  const stage = c.finished ? 3 : c.hintLevel;
  if (stage < 2) {
    els.boardLegend.hidden = true;
    els.boardLegend.innerHTML = "";
    return;
  }

  const p = c.puzzle;
  const items = [];
  if (stage >= 3) {
    const cols = new Set((p.candMarks || []).map(m => m.color));
    if (cols.has("green")) items.push({ dot: "var(--mark-green)", label: "패턴 후보" });
    if (cols.has("blue")) items.push({ dot: "var(--mark-blue)", label: "보조 · 피벗" });
    if (cols.has("amber")) items.push({ dot: "var(--mark-amber)", label: "핀 · 연결" });
    if (cols.has("red")) items.push({ dot: "var(--mark-red)", label: "지울 후보" });
    const links = p.links || [];
    if (links.some(l => l.strong)) items.push({ line: "solid", label: "강한 링크" });
    if (links.some(l => !l.strong)) items.push({ line: "dashed", label: "약한 링크" });
  } else {
    const cellCols = new Set((p.cellMarks || []).map(m => m.color));
    if (cellCols.size > 0 || (p.houses && p.houses.length > 0)) {
      items.push({ dot: "var(--mark-green)", label: "패턴 영역 표시됨" });
    }
  }

  if (items.length === 0) {
    els.boardLegend.hidden = true;
    return;
  }

  els.boardLegend.hidden = false;
  els.boardLegend.innerHTML = "";
  for (const it of items) {
    const li = document.createElement("li");
    const icon = document.createElement("i");
    if (it.line === "solid") icon.className = "line";
    else if (it.line === "dashed") icon.className = "line dashed";
    else icon.style.background = it.dot;
    li.append(icon, document.createTextNode(it.label));
    els.boardLegend.appendChild(li);
  }
}

function renderNumpad() {
  const p = state.cur.puzzle;
  const placed = new Array(10).fill(0);
  for (let i = 0; i < 81; i++) {
    const v = (p.givens.charCodeAt(i) - 48) || (p.solved.charCodeAt(i) - 48);
    if (v > 0) placed[v]++;
  }
  els.numpad.innerHTML = "";
  for (let d = 1; d <= 9; d++) {
    const rem = 9 - placed[d];
    const on = (state.filterMask & (1 << (d - 1))) !== 0;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "num";
    if (rem === 0) b.classList.add("done");
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", `숫자 ${d} 강조, 남은 칸 ${rem}`);
    b.innerHTML = `<b>${d}</b><small>${rem > 0 ? rem : ""}</small>`;

    let timer = null;
    let long = false;
    b.addEventListener("pointerdown", () => {
      long = false;
      timer = setTimeout(() => {
        long = true;
        toggleDigit(d, true);
      }, 420);
    });
    const cancel = () => clearTimeout(timer);
    b.addEventListener("pointerup", cancel);
    b.addEventListener("pointerleave", cancel);
    b.addEventListener("pointercancel", cancel);
    b.addEventListener("click", e => {
      if (long) return;
      toggleDigit(d, e.shiftKey);
    });
    els.numpad.appendChild(b);
  }
}

function swatches(colors, current, onPick) {
  const wrap = document.createElement("div");
  wrap.className = "swatches";
  for (const col of colors) {
    const sw = document.createElement("button");
    sw.type = "button";
    sw.className = `swatch${current === col ? " active" : ""}`;
    sw.style.background = `var(--mark-${col})`;
    sw.setAttribute("aria-label", col);
    sw.addEventListener("click", () => onPick(col));
    wrap.appendChild(sw);
  }
  return wrap;
}

function renderTools() {
  els.tools.forEach(b => b.classList.toggle("active", b.dataset.tool === state.activeTool));
  els.bivalueBtn.classList.toggle("active", state.bivalue);
  els.multiBtn.classList.toggle("active", state.multi);

  const t = state.activeTool;
  const anyHighlight = state.filterMask !== 0 || state.bivalue || state.selectedCell !== null;
  if (!t && !anyHighlight) {
    els.palette.hidden = true;
    els.palette.innerHTML = "";
    return;
  }

  els.palette.hidden = false;
  els.palette.innerHTML = "";
  const colors = ["green", "blue", "amber", "purple"];

  if (t === "cell") {
    const label = document.createElement("span");
    label.textContent = "칸을 눌러 배경 색칠";
    els.palette.append(label, swatches(colors, state.cellColor, c => { state.cellColor = c; renderTools(); }));
  } else if (t === "memo") {
    const label = document.createElement("span");
    label.textContent = "후보 숫자를 눌러 색 표시";
    els.palette.append(label, swatches(colors, state.memoColor, c => { state.memoColor = c; renderTools(); }));
  } else if (t === "draw") {
    const label = document.createElement("span");
    label.textContent = state.userState.drawAnchor ? "연결할 끝 후보를 누르세요" : "링크 시작 후보를 누르세요";
    const g = document.createElement("div");
    g.className = "swatches";
    const kind = document.createElement("button");
    kind.type = "button";
    kind.className = "chip-btn";
    kind.textContent = state.drawStrong ? "실선 (강함)" : "점선 (약함)";
    kind.addEventListener("click", () => { state.drawStrong = !state.drawStrong; renderTools(); });
    const undo = document.createElement("button");
    undo.type = "button";
    undo.className = "chip-btn";
    undo.textContent = "되돌리기";
    undo.addEventListener("click", () => { state.userState.drawAnchor = null; state.userState.links.pop(); render(); });
    g.append(kind, undo);
    els.palette.append(label, g);
  } else if (t === "erase") {
    const label = document.createElement("span");
    label.textContent = "표시한 칸·후보를 눌러 지우기";
    const all = document.createElement("button");
    all.type = "button";
    all.className = "chip-btn";
    all.textContent = "보조 표시 모두 삭제";
    all.addEventListener("click", () => { resetUserMarks(); render(); });
    els.palette.append(label, all);
  } else if (anyHighlight) {
    const activeDigits = [];
    for (let d = 1; d <= 9; d++) {
      if (state.filterMask & (1 << (d - 1))) activeDigits.push(d);
    }
    const label = document.createElement("span");
    label.textContent = activeDigits.length > 0
      ? `숫자 ${activeDigits.join(", ")} 강조 중${state.bivalue ? " · 2후보 칸" : ""}`
      : state.bivalue
        ? "후보가 2개인 칸 강조 중"
        : `${coord(state.selectedCell.r, state.selectedCell.c)} 선택됨`;
    const clr = document.createElement("button");
    clr.type = "button";
    clr.className = "chip-btn";
    clr.textContent = "강조 해제";
    clr.addEventListener("click", () => {
      clearHighlights();
      state.bivalue = false;
      render();
    });
    els.palette.append(label, clr);
  }
}

function renderPanel() {
  const c = state.cur;
  const tech = TECH_MAP[c.techId];
  const hidden = nameHidden();
  const total = c.elimKeys.size;

  els.panelTech.textContent = hidden ? "블라인드 문제" : tech.name;
  els.panelTech.classList.toggle("blind", hidden);
  els.panelGuideBtn.hidden = hidden;
  els.mobileGuideBtn.hidden = hidden;

  els.panelSeq.textContent = `${!hidden && CAT_MAP[tech.category] ? CAT_MAP[tech.category].title + " · " : ""}문제 ${state.counter}`;

  els.switchName.textContent = hidden ? "블라인드 문제" : tech.name;
  els.switchSub.textContent = hidden ? modeSubLabel(tech).replace(CAT_MAP[tech.category].title, "분류") : modeSubLabel(tech);

  els.panelTask.innerHTML = c.finished
    ? `지울 수 있는 후보 <b>${total}개</b>${c.solved ? "를 모두 찾았습니다." : "를 표시했습니다."}`
    : `지울 수 있는 후보 <b>${total}개</b>를 찾아 누르세요.`;
  const pct = c.revealed ? 100 : (c.found.size / total) * 100;
  els.progressBar.style.width = `${pct}%`;
  els.progressBar.classList.toggle("solved", c.solved);

  let status = state.status;
  if (!status.text && c.found.size > 0 && !c.finished) {
    status = { text: `${c.found.size} / ${total} 찾음`, tone: "" };
  }
  els.panelStatus.textContent = status.text;
  els.panelStatus.className = `panel-status${status.tone ? " " + status.tone : ""}`;

  // Blind quiz (remains visible even if eliminations are found first!)
  if (state.blind && c.quizOptions) {
    els.quiz.hidden = false;
    els.quizOptions.innerHTML = "";
    for (const id of c.quizOptions) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "quiz-opt";
      b.textContent = TECH_MAP[id].name;
      if (c.quizPick !== null) {
        b.disabled = true;
        if (id === c.techId) b.classList.add("correct");
        else if (id === c.quizPick) b.classList.add("wrong");
      }
      b.addEventListener("click", () => pickQuiz(id));
      els.quizOptions.appendChild(b);
    }
  } else {
    els.quiz.hidden = true;
  }

  // Hint / explanation block
  els.elimList.innerHTML = "";
  els.explainSteps.innerHTML = "";
  els.explainSteps.hidden = true;

  if (c.finished) {
    els.explain.hidden = false;
    els.explainTitle.textContent = hidden ? "풀이 (위에서 기법 이름을 맞혀보세요)" : `풀이 · ${tech.name}`;
    els.explainBody.textContent = c.guide.explanation;
    if (c.guide.walkthrough && c.guide.walkthrough.length > 0) {
      els.explainSteps.hidden = false;
      for (const stepText of c.guide.walkthrough) {
        const li = document.createElement("li");
        li.textContent = stepText;
        els.explainSteps.appendChild(li);
      }
    }
    for (const m of c.guide.elimList) {
      const li = document.createElement("li");
      li.textContent = `${m.coord} −${m.d}`;
      if (c.found.has(`${m.r},${m.c},${m.d}`)) li.classList.add("hit");
      els.elimList.appendChild(li);
    }
  } else if (c.hintLevel > 0) {
    els.explain.hidden = false;
    els.explainTitle.textContent = `힌트 ${c.hintLevel}/2`;
    els.explainBody.textContent = c.hintLevel === 1 ? c.guide.hint1 : `${c.guide.hint1} ${c.guide.hint2}`;
  } else {
    els.explain.hidden = true;
  }

  // Action buttons
  if (c.finished) {
    els.hintBtn.textContent = "힌트 완료";
    els.hintBtn.disabled = true;
    els.answerBtn.disabled = true;
  } else {
    els.hintBtn.textContent = c.hintLevel === 0 ? "힌트 1/2" : c.hintLevel === 1 ? "힌트 2/2" : "힌트 완료";
    els.hintBtn.disabled = c.hintLevel >= 2;
    els.answerBtn.disabled = false;
  }
  els.nextBtn.textContent = "다음 문제";
}

function render() {
  if (!state.cur) return;
  const c = state.cur;
  renderStats();
  if (state.page !== "play") return;

  renderPicker();
  renderBoardLegend();
  renderNumpad();
  renderTools();
  renderPanel();

  renderBoard({
    gridEl: els.grid,
    svgEl: els.svg,
    puzzle: c.puzzle,
    revealStage: c.finished ? 3 : c.hintLevel,
    filterMask: state.filterMask,
    selectedCell: state.selectedCell,
    highlightBivalue: state.bivalue,
    userState: state.userState,
    found: c.found,
    wrongKey: state.wrongKey,
    onCellTap: handleCellTap,
    onCandTap: handleCandTap
  });
}

// ------------------------------------------------------------
// Rendering — Full 44-Technique Gallery Page
// ------------------------------------------------------------
function renderGalleryPage() {
  // Category chips
  els.galleryCats.innerHTML = "";
  const makeChip = (id, label) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `cat-chip${state.galleryCat === id ? " active" : ""}`;
    b.textContent = label;
    b.addEventListener("click", () => {
      state.galleryCat = id;
      renderGalleryPage();
    });
    return b;
  };
  els.galleryCats.appendChild(makeChip("all", `전체 ${TECHNIQUES.length}`));
  for (const cat of CATEGORIES) {
    const cnt = TECHNIQUES.filter(t => t.category === cat.id).length;
    els.galleryCats.appendChild(makeChip(cat.id, `${cat.title} ${cnt}`));
  }

  // Sections & visual preview cards
  els.gallerySections.innerHTML = "";
  const q = state.gallerySearch.trim().toLowerCase();

  for (const cat of CATEGORIES) {
    if (state.galleryCat !== "all" && state.galleryCat !== cat.id) continue;
    const techs = TECHNIQUES.filter(t =>
      t.category === cat.id &&
      (!q || t.name.toLowerCase().includes(q) || t.en.toLowerCase().includes(q) || cat.title.toLowerCase().includes(q))
    );
    if (!techs.length) continue;

    const sec = document.createElement("section");
    const head = document.createElement("div");
    head.className = "gal-section-head";
    head.innerHTML = `<h2 class="gal-section-title">${cat.title}</h2><span class="gal-section-sub">${cat.en}</span>`;
    sec.appendChild(head);

    const grid = document.createElement("div");
    grid.className = "gal-grid";

    for (const tech of techs) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "gal-card";

      const thumb = document.createElement("div");
      thumb.className = "gal-card-thumb";
      const cv = document.createElement("canvas");
      thumb.appendChild(cv);

      const body = document.createElement("div");
      body.className = "gal-card-body";
      const name = document.createElement("span");
      name.className = "gal-card-name";
      name.textContent = tech.name;

      const solvedCount = store.stats.perTech[tech.id] || 0;
      const meta = document.createElement("span");
      meta.className = `gal-card-meta${solvedCount > 0 ? " done" : ""}`;
      meta.textContent = solvedCount > 0 ? `${solvedCount}회` : tech.level;

      body.append(name, meta);
      card.append(thumb, body);

      card.addEventListener("click", () => {
        state.blind = false;
        store.prefs.blind = false;
        state.mode = "one";
        state.techId = tech.id;
        store.prefs.mode = "one";
        store.prefs.techId = tech.id;
        saveStore();
        newSession(tech.id);
        setPage("play");
      });

      grid.appendChild(card);
      const sample = PUZZLES_DB[tech.id] && PUZZLES_DB[tech.id][0];
      if (sample) requestAnimationFrame(() => renderThumbnailCanvas(cv, sample));
    }

    sec.appendChild(grid);
    els.gallerySections.appendChild(sec);
  }

  if (!els.gallerySections.children.length) {
    els.gallerySections.innerHTML = `<p class="cat-head">조건에 맞는 기법이 없습니다.</p>`;
  }
}

// ------------------------------------------------------------
// Interactions
// ------------------------------------------------------------
function toggleDigit(d, multi = false) {
  const bit = 1 << (d - 1);
  if (multi || state.multi) state.filterMask ^= bit;
  else state.filterMask = state.filterMask === bit ? 0 : bit;
  render();
}

function addLinkNode(node) {
  const u = state.userState;
  if (!u.drawAnchor) {
    u.drawAnchor = node;
  } else {
    const a = u.drawAnchor;
    if (a.r !== node.r || a.c !== node.c || a.d !== node.d) {
      u.links.push({ from: a, to: node, strong: state.drawStrong });
    }
    u.drawAnchor = null;
  }
  render();
}

function handleCellTap(r, c, val) {
  const u = state.userState;
  if (state.activeTool === "cell") {
    const k = `${r},${c}`;
    if (u.cells.get(k) === state.cellColor) u.cells.delete(k);
    else u.cells.set(k, state.cellColor);
    return render();
  }
  if (state.activeTool === "draw") return addLinkNode({ r, c, d: 0 });
  if (state.activeTool === "erase") {
    u.cells.delete(`${r},${c}`);
    for (let d = 1; d <= 9; d++) u.cands.delete(`${r},${c},${d}`);
    u.links = u.links.filter(l => !((l.from.r === r && l.from.c === c) || (l.to.r === r && l.to.c === c)));
    return render();
  }

  const same = state.selectedCell && state.selectedCell.r === r && state.selectedCell.c === c;
  if (val > 0) {
    const bit = 1 << (val - 1);
    if (same && state.filterMask === bit) {
      clearHighlights();
    } else {
      state.selectedCell = { r, c };
      state.filterMask = state.multi ? state.filterMask ^ bit : bit;
    }
  } else {
    state.selectedCell = same ? null : { r, c };
  }
  render();
}

function handleCandTap(r, c, d) {
  const u = state.userState;
  if (state.activeTool === "memo") {
    const k = `${r},${c},${d}`;
    if (u.cands.get(k) === state.memoColor) u.cands.delete(k);
    else u.cands.set(k, state.memoColor);
    return render();
  }
  if (state.activeTool === "draw") return addLinkNode({ r, c, d });
  if (state.activeTool === "erase") {
    u.cands.delete(`${r},${c},${d}`);
    u.links = u.links.filter(l =>
      !((l.from.r === r && l.from.c === c && l.from.d === d) || (l.to.r === r && l.to.c === c && l.to.d === d))
    );
    return render();
  }
  if (state.activeTool === "cell") return handleCellTap(r, c, 0);

  if (state.cur.finished) {
    state.selectedCell = { r, c };
    return toggleDigit(d);
  }
  tryEliminate(r, c, d);
}

function pickQuiz(id) {
  const c = state.cur;
  if (c.quizPick !== null) return;
  c.quizPick = id;
  if (id === c.techId) {
    state.status = { text: `맞습니다. ${TECH_MAP[id].name}입니다.`, tone: "ok" };
  } else {
    store.stats.streak = 0;
    saveStore();
    state.status = { text: `정답 기법은 ${TECH_MAP[c.techId].name}입니다.`, tone: "err" };
  }
  render();
}

function pickTechnique(id) {
  state.techId = id;
  state.mode = "one";
  if (state.blind) {
    state.blind = false;
    store.prefs.blind = false;
  }
  store.prefs.techId = id;
  store.prefs.mode = "one";
  saveStore();
  state.sheetOpen = false;
  newSession(id);
}

function useHint() {
  const c = state.cur;
  if (c.finished || c.hintLevel >= 2) return;
  c.hintLevel++;
  if (c.hintLevel === 1 && c.puzzle.focusDigits && c.puzzle.focusDigits.length) {
    state.filterMask = c.puzzle.focusDigits.reduce((m, d) => m | (1 << (d - 1)), 0);
  }
  state.status = { text: "", tone: "" };
  render();
}

function revealAnswer() {
  const c = state.cur;
  if (c.finished) return;
  finishPuzzle(false);
  state.status = { text: "정답을 표시했습니다.", tone: "" };
  render();
}

function openGuide() {
  if (nameHidden()) return;
  const tech = TECH_MAP[state.cur.techId];
  els.guideTitle.textContent = tech.name;
  els.guideSub.textContent = `${tech.en} · ${tech.level}`;
  els.guideSummary.textContent = tech.summary;
  els.guideSteps.innerHTML = "";
  for (const s of tech.steps) {
    const li = document.createElement("li");
    li.textContent = s;
    els.guideSteps.appendChild(li);
  }
  els.guideDialog.showModal();
}

// ------------------------------------------------------------
// Event bindings
// ------------------------------------------------------------
els.topTabs.addEventListener("click", e => {
  const b = e.target.closest("button[data-page]");
  if (!b || b.dataset.page === state.page) return;
  setPage(b.dataset.page);
});

els.themeBtn.addEventListener("click", toggleTheme);
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (!store.prefs.theme) {
    applyTheme();
    if (state.page === "gallery") renderGalleryPage();
    else renderPicker();
  }
});

els.modeSeg.addEventListener("click", e => {
  const b = e.target.closest("button[data-mode]");
  if (!b || b.dataset.mode === state.mode) return;
  state.mode = b.dataset.mode;
  if (state.mode === "one" && state.blind) {
    state.blind = false;
    store.prefs.blind = false;
  }
  store.prefs.mode = state.mode;
  saveStore();
  newSession();
});

els.viewSeg.addEventListener("click", e => {
  const b = e.target.closest("button[data-view]");
  if (!b) return;
  state.view = b.dataset.view;
  store.prefs.view = state.view;
  saveStore();
  renderPicker();
});

els.blindToggle.addEventListener("change", () => {
  state.blind = els.blindToggle.checked;
  if (state.blind && state.mode === "one") {
    state.mode = "mid";
    store.prefs.mode = "mid";
  }
  store.prefs.blind = state.blind;
  saveStore();
  newSession();
});

els.search.addEventListener("input", () => {
  state.search = els.search.value;
  renderPicker();
});

els.gallerySearch.addEventListener("input", () => {
  state.gallerySearch = els.gallerySearch.value;
  renderGalleryPage();
});

const openSheet = () => { state.sheetOpen = true; renderPicker(); };
const closeSheet = () => { state.sheetOpen = false; renderPicker(); };
els.pickerOpen.addEventListener("click", openSheet);
els.pickerClose.addEventListener("click", closeSheet);
els.scrim.addEventListener("click", closeSheet);

els.panelGuideBtn.addEventListener("click", openGuide);
els.mobileGuideBtn.addEventListener("click", openGuide);
els.hintBtn.addEventListener("click", useHint);
els.answerBtn.addEventListener("click", revealAnswer);
els.nextBtn.addEventListener("click", () => newSession());
els.helpBtn.addEventListener("click", () => els.helpDialog.showModal());

els.tools.forEach(b => b.addEventListener("click", () => {
  const t = b.dataset.tool;
  state.activeTool = state.activeTool === t ? null : t;
  state.userState.drawAnchor = null;
  render();
}));
els.bivalueBtn.addEventListener("click", () => { state.bivalue = !state.bivalue; render(); });
els.multiBtn.addEventListener("click", () => {
  state.multi = !state.multi;
  if (!state.multi) {
    state.filterMask = state.filterMask & -state.filterMask;
  }
  render();
});

window.addEventListener("keydown", e => {
  if (els.helpDialog.open || els.guideDialog.open) return;
  if (e.target instanceof HTMLInputElement) {
    if (e.key === "Escape") e.target.blur();
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (state.page !== "play") return;

  let d = 0;
  if (e.code && e.code.startsWith("Digit")) d = Number(e.code.slice(5));
  else if (e.code && e.code.startsWith("Numpad")) d = Number(e.code.slice(6));
  if (d >= 1 && d <= 9) {
    e.preventDefault();
    return toggleDigit(d, e.shiftKey);
  }
  const k = e.key.toLowerCase();
  if (k === "escape" || k === "0") {
    if (state.sheetOpen) return closeSheet();
    clearHighlights();
    state.bivalue = false;
    state.activeTool = null;
    state.userState.drawAnchor = null;
    render();
  } else if (k === "b") {
    state.bivalue = !state.bivalue;
    render();
  } else if (k === "m") {
    state.multi = !state.multi;
    if (!state.multi) state.filterMask = state.filterMask & -state.filterMask;
    render();
  } else if (k === "h") {
    useHint();
  } else if (k === "a") {
    revealAnswer();
  } else if (k === "n" || e.key === " ") {
    e.preventDefault();
    newSession();
  } else if (e.key === "?") {
    els.helpDialog.showModal();
  }
});

// ------------------------------------------------------------
// Init — launches directly into a live board unless #gallery
// ------------------------------------------------------------
function syncRoute() {
  const raw = location.hash.replace(/^#/, "");
  if (raw === "gallery") {
    if (!state.cur) newSession(state.mode === "one" ? state.techId : null);
    setPage("gallery", false);
    return true;
  }
  const [tid, flag] = raw.split(":");
  if (TECH_MAP[tid]) {
    state.techId = tid;
    state.mode = "one";
    state.blind = false;
    setPage("play", false);
    newSession(tid);
    if (flag === "answer") revealAnswer();
    return true;
  }
  return false;
}

window.addEventListener("hashchange", () => {
  const raw = location.hash.replace(/^#/, "");
  if (raw === "gallery" && state.page !== "gallery") {
    setPage("gallery", false);
    return;
  }
  const tid = raw.split(":")[0];
  if (TECH_MAP[tid] && (state.page !== "play" || !state.cur || state.cur.techId !== tid)) {
    syncRoute();
  }
});

applyTheme();
if (!syncRoute()) {
  newSession(state.mode === "one" ? state.techId : null);
}

if (
  "serviceWorker" in navigator &&
  (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

