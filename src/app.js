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
    prefs: { mode: "one", techId: "box_line", blind: false, preguide: true, view: "list", theme: "" }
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
      if (typeof merged.prefs.preguide !== "boolean") merged.prefs.preguide = true;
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
const TECH_INDEX_MAP = Object.fromEntries(TECHNIQUES.map((t, idx) => [t.id, idx]));
const MID_LEVELS = new Set(["초급", "중급"]);
const EMPTY_USER_STATE = { cells: new Map(), cands: new Map(), links: [], drawAnchor: null };

const state = {
  page: "learn", // "learn" (front pre-practice guide) | "play" | "gallery"
  mode: store.prefs.mode, // "one" | "cat" | "mid" | "adv" | "all"
  techId: TECH_MAP[store.prefs.techId] ? store.prefs.techId : "box_line",
  blind: !!store.prefs.blind,
  preguide: store.prefs.preguide !== false,
  view: store.prefs.view === "grid" ? "grid" : "list",
  search: "",
  sheetOpen: false,

  // Pre-practice Learn / Model Example state
  learnExIdx: 0, // 0 or 1
  learnStage: 3, // 0: raw board, 2: pattern area, 3: full model answer
  learnFilterMask: 0,
  learnBivalue: false,
  learnSelectedCell: null,
  learnActiveElim: null,

  // Gallery state
  galleryCat: "all",
  gallerySearch: "",

  // Practice game state
  hasStartedPlay: false,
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
  workspaceShell: $("workspace-shell"),
  galleryPage: $("gallery-page"),

  statSolved: $("stat-solved"),
  statStreak: $("stat-streak"),
  statAcc: $("stat-acc"),
  themeBtn: $("theme-btn"),
  iconMoon: $("theme-icon-moon"),
  iconSun: $("theme-icon-sun"),
  helpBtn: $("help-btn"),

  // Shared Picker
  picker: $("picker"),
  pickerClose: $("picker-close"),
  pickerLearnNote: $("picker-learn-note"),
  pickerPlayControls: $("picker-play-controls"),
  scrim: $("sheet-scrim"),
  modeSeg: $("mode-seg"),
  viewSeg: $("view-seg"),
  blindToggle: $("blind-toggle"),
  preguideToggle: $("preguide-toggle"),
  search: $("tech-search"),
  pickerList: $("picker-list"),

  // Learn Stage (Pre-Practice Model Example, Answer & Tips)
  learnStage: $("learn-stage"),
  learnPanel: $("learn-panel"),
  learnPickerOpen: $("learn-picker-open"),
  learnSwitchName: $("learn-switch-name"),
  learnSwitchSub: $("learn-switch-sub"),
  learnMobileStart: $("learn-mobile-start"),
  learnStageSeg: $("learn-stage-seg"),
  learnExSeg: $("learn-ex-seg"),
  learnGrid: $("learn-grid"),
  learnSvg: $("learn-svg"),
  learnLegend: $("learn-legend"),
  learnFocusBtn: $("learn-focus-btn"),
  learnBivalueBtn: $("learn-bivalue-btn"),
  learnClearBtn: $("learn-clear-btn"),
  learnNumpad: $("learn-numpad"),

  learnBadges: $("learn-badges"),
  prevTechBtn: $("btn-prev-tech"),
  nextTechBtn: $("btn-next-tech"),
  learnTechIdx: $("learn-tech-idx"),
  learnTitle: $("learn-title"),
  learnEn: $("learn-en"),
  startPlayBtn: $("btn-start-play"),
  learnSummary: $("learn-summary"),
  learnSteps: $("learn-steps"),
  learnAnswerTitle: $("learn-answer-title"),
  learnElims: $("learn-elims"),
  learnAnswerBody: $("learn-answer-body"),
  learnWalkthrough: $("learn-walkthrough"),
  learnToolBadge: $("learn-tool-badge"),
  learnTips: $("learn-tips"),
  learnPitfall: $("learn-pitfall"),
  startPlayBottomBtn: $("btn-start-play-bottom"),
  startCatBtn: $("btn-start-cat"),

  // Practice Stage
  playStage: $("play-stage"),
  playPanel: $("play-panel"),
  playToolbox: $("play-toolbox"),
  pickerOpen: $("picker-open"),
  mobileExampleBtn: $("mobile-example-btn"),
  mobileGuideBtn: $("mobile-guide-btn"),
  switchName: $("switch-name"),
  switchSub: $("switch-sub"),

  grid: $("sudoku-grid"),
  svg: $("chain-svg"),
  boardLegend: $("board-legend"),
  numpad: $("digit-numpad"),

  panelTech: $("panel-tech"),
  panelExampleBtn: $("panel-example-btn"),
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

  // Gallery
  gallerySearch: $("gallery-search"),
  galleryCats: $("gallery-cats"),
  gallerySections: $("gallery-sections"),

  // Dialogs
  helpDialog: $("help-dialog"),
  guideDialog: $("guide-dialog"),
  guideTitle: $("guide-title"),
  guideSub: $("guide-sub"),
  guideSummary: $("guide-summary"),
  guideSteps: $("guide-steps"),
  guideTips: $("guide-tips"),
  guidePitfall: $("guide-pitfall"),
  guideToLearnBtn: $("guide-to-learn-btn")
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
  return state.page === "play" && state.blind && c && !c.revealed && c.quizPick === null;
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

function resetLearnHighlights() {
  state.learnFilterMask = 0;
  state.learnBivalue = false;
  state.learnSelectedCell = null;
  state.learnActiveElim = null;
}

function resetUserMarks() {
  state.userState.cells.clear();
  state.userState.cands.clear();
  state.userState.links = [];
  state.userState.drawAnchor = null;
}

function getLearnExamplePuzzle() {
  const list = PUZZLES_DB[state.techId] || [];
  const raw = list[state.learnExIdx % list.length];
  return transformPuzzle(raw, true);
}

function canResumeSameTechPlay() {
  return (
    state.hasStartedPlay &&
    state.cur &&
    !state.cur.finished &&
    state.mode === "one" &&
    !state.blind &&
    state.cur.techId === state.techId
  );
}

// ------------------------------------------------------------
// Navigation: Learn (Front) <-> Play <-> Full 44 Gallery
// ------------------------------------------------------------
function setPage(page, pushHash = true) {
  state.page = page === "gallery" ? "gallery" : page === "play" ? "play" : "learn";
  state.sheetOpen = false;

  for (const btn of els.topTabs.querySelectorAll(".top-tab")) {
    if (btn.dataset.page === state.page) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  }

  const isGallery = state.page === "gallery";
  const isLearn = state.page === "learn";
  const isPlay = state.page === "play";

  els.workspaceShell.hidden = isGallery;
  els.galleryPage.hidden = !isGallery;
  els.workspaceShell.classList.toggle("mode-learn", isLearn);

  els.learnStage.hidden = !isLearn;
  els.learnPanel.hidden = !isLearn;

  els.playStage.hidden = !isPlay;
  els.playPanel.hidden = !isPlay;
  els.playToolbox.hidden = !isPlay;

  els.pickerLearnNote.hidden = !isLearn;
  els.pickerPlayControls.hidden = !isPlay;

  if (isGallery) {
    if (pushHash) history.replaceState(null, "", "#gallery");
    renderStats();
    renderGalleryPage();
    window.scrollTo(0, 0);
  } else if (isLearn) {
    if (pushHash) history.replaceState(null, "", `#learn:${state.techId}`);
    renderLearnPage();
  } else {
    if (!state.cur) {
      newSession(state.mode === "one" ? state.techId : null);
    }
    state.hasStartedPlay = true;
    if (pushHash) {
      if (state.mode === "one" && !state.blind && state.cur) {
        history.replaceState(null, "", `#play:${state.cur.techId}`);
      } else {
        history.replaceState(null, "", "#play");
      }
    }
    render();
  }
}

function openLearnForTech(techId, scrollTop = true) {
  if (!TECH_MAP[techId]) return;
  state.techId = techId;
  store.prefs.techId = techId;
  saveStore();
  state.learnExIdx = 0;
  state.learnStage = 3;
  resetLearnHighlights();
  setPage("learn");
  if (scrollTop) window.scrollTo(0, 0);
}

function startPracticeFromLearn(mode = "one") {
  if (mode === "one" && canResumeSameTechPlay()) {
    setPage("play");
    window.scrollTo(0, 0);
    return;
  }
  state.blind = false;
  store.prefs.blind = false;
  state.mode = mode;
  store.prefs.mode = mode;
  store.prefs.techId = state.techId;
  saveStore();
  state.hasStartedPlay = true;
  newSession(mode === "one" ? state.techId : null);
  setPage("play");
  window.scrollTo(0, 0);
}

// ------------------------------------------------------------
// Puzzle sessions (Practice Game)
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
    // Offset by +2 so Practice Problems #1 & #2 never duplicate Model Examples #1 & #2 (list[0], list[1])
    const baseIdx = (seq + 2) % list.length;
    puzzle = transformPuzzle(list[baseIdx], seq < 2);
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
      history.replaceState(null, "", `#play:${techId}`);
    } else {
      history.replaceState(null, "", "#play");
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
// Shared Legend Builder
// ------------------------------------------------------------
function populateLegend(ulEl, puzzle, stage) {
  if (stage < 2) {
    ulEl.hidden = true;
    ulEl.innerHTML = "";
    return;
  }

  const items = [];
  if (stage >= 3) {
    const cols = new Set((puzzle.candMarks || []).map(m => m.color));
    if (cols.has("green")) items.push({ dot: "var(--mark-green)", label: "패턴 후보" });
    if (cols.has("blue")) items.push({ dot: "var(--mark-blue)", label: "보조 · 피벗" });
    if (cols.has("amber")) items.push({ dot: "var(--mark-amber)", label: "핀 · 연결" });
    if (cols.has("red")) items.push({ dot: "var(--mark-red)", label: "지울 후보 (정답)" });
    const links = puzzle.links || [];
    if (links.some(l => l.strong)) items.push({ line: "solid", label: "강한 링크" });
    if (links.some(l => !l.strong)) items.push({ line: "dashed", label: "약한 링크" });
  } else {
    const cellCols = new Set((puzzle.cellMarks || []).map(m => m.color));
    if (cellCols.size > 0 || (puzzle.houses && puzzle.houses.length > 0)) {
      items.push({ dot: "var(--mark-green)", label: "패턴 영역 · 핵심 칸" });
    }
  }

  if (items.length === 0) {
    ulEl.hidden = true;
    ulEl.innerHTML = "";
    return;
  }

  ulEl.hidden = false;
  ulEl.innerHTML = "";
  for (const it of items) {
    const li = document.createElement("li");
    const icon = document.createElement("i");
    if (it.line === "solid") icon.className = "line";
    else if (it.line === "dashed") icon.className = "line dashed";
    else icon.style.background = it.dot;
    li.append(icon, document.createTextNode(it.label));
    ulEl.appendChild(li);
  }
}

// ------------------------------------------------------------
// Rendering — Shared Stats & Picker
// ------------------------------------------------------------
function renderStats() {
  const s = store.stats;
  els.statSolved.textContent = String(s.solved);
  els.statStreak.textContent = String(s.streak);
  els.statAcc.textContent = s.finished > 0 ? `${Math.round((s.clean / s.finished) * 100)}%` : "–";
}

function renderSeg(segEl, attr, value) {
  for (const b of segEl.querySelectorAll("button")) {
    b.setAttribute("aria-checked", b.dataset[attr] === String(value) ? "true" : "false");
  }
}

function renderPicker() {
  renderSeg(els.modeSeg, "mode", state.mode);
  renderSeg(els.viewSeg, "view", state.view);
  els.blindToggle.checked = state.blind;
  els.preguideToggle.checked = state.preguide;
  els.picker.classList.toggle("open", state.sheetOpen);
  els.scrim.hidden = !state.sheetOpen;

  const isLearn = state.page === "learn";
  const q = state.search.trim().toLowerCase();
  const pool = new Set(poolForMode());
  const hideActive = nameHidden();
  els.pickerList.innerHTML = "";

  let activeEl = null;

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
        const isActive = (isLearn || (!hideActive && state.mode === "one")) && t.id === state.techId;
        if (isActive) {
          card.classList.add("active");
          activeEl = card;
        }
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
        const isActive = (isLearn || (!hideActive && state.mode === "one")) && t.id === state.techId;
        if (isActive) {
          row.classList.add("active");
          activeEl = row;
        }
        if (!isLearn && state.mode !== "one" && pool.has(t.id)) row.classList.add("in-pool");
        const n = store.stats.perTech[t.id] || 0;
        row.innerHTML = `<span>${t.name}</span><span class="count">${n > 0 ? n : ""}</span>`;
        row.addEventListener("click", () => pickTechnique(t.id));
        els.pickerList.appendChild(row);
      }
    }
  }
  if (!els.pickerList.children.length) {
    els.pickerList.innerHTML = `<p class="cat-head">검색 결과 없음</p>`;
  } else if (activeEl && !state.search) {
    requestAnimationFrame(() => {
      activeEl.scrollIntoView({ block: "nearest" });
    });
  }
}

// ------------------------------------------------------------
// Rendering — Pre-Practice Learn Page (Model Example, Answer & Tips)
// ------------------------------------------------------------
function renderLearnPage() {
  renderStats();
  if (state.page !== "learn") return;

  renderPicker();

  const tech = TECH_MAP[state.techId];
  const cat = CAT_MAP[tech.category];
  const idx = TECH_INDEX_MAP[tech.id];
  const solvedCount = store.stats.perTech[tech.id] || 0;
  const puzzle = getLearnExamplePuzzle();
  const guide = generateDynamicGuide(puzzle);
  const resumeMode = canResumeSameTechPlay();

  // Mobile switcher
  els.learnSwitchName.textContent = tech.name;
  els.learnSwitchSub.textContent = `${cat.title} · ${tech.level}`;
  els.learnMobileStart.textContent = resumeMode ? "연습 이어하기 →" : "연습 시작 →";

  // Example stage & number controls
  renderSeg(els.learnStageSeg, "stage", state.learnStage);
  renderSeg(els.learnExSeg, "ex", state.learnExIdx);

  // Render interactive 9x9 Model Example Board
  renderBoard({
    gridEl: els.learnGrid,
    svgEl: els.learnSvg,
    puzzle,
    revealStage: state.learnStage,
    filterMask: state.learnFilterMask,
    selectedCell: state.learnSelectedCell,
    highlightBivalue: state.learnBivalue,
    userState: EMPTY_USER_STATE,
    found: null,
    wrongKey: null,
    onCellTap: handleLearnCellTap,
    onCandTap: handleLearnCandTap
  });

  populateLegend(els.learnLegend, puzzle, state.learnStage);

  // Explore bar (focus digits + bivalue + mini 1..9 buttons)
  const focusMask = (puzzle.focusDigits || []).reduce((m, d) => m | (1 << (d - 1)), 0);
  els.learnFocusBtn.hidden = focusMask === 0;
  els.learnFocusBtn.classList.toggle("active", focusMask !== 0 && state.learnFilterMask === focusMask);
  els.learnBivalueBtn.classList.toggle("active", state.learnBivalue);
  els.learnClearBtn.hidden = !(state.learnFilterMask !== 0 || state.learnBivalue || state.learnSelectedCell);

  els.learnNumpad.innerHTML = "";
  for (let d = 1; d <= 9; d++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mini-num";
    const on = (state.learnFilterMask & (1 << (d - 1))) !== 0;
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.textContent = String(d);
    b.addEventListener("click", e => {
      const bit = 1 << (d - 1);
      state.learnActiveElim = null;
      state.learnFilterMask = e.shiftKey
        ? state.learnFilterMask ^ bit
        : state.learnFilterMask === bit ? 0 : bit;
      renderLearnPage();
    });
    els.learnNumpad.appendChild(b);
  }

  // Right Panel Header & Badges
  els.learnBadges.innerHTML = "";
  const catBadge = document.createElement("span");
  catBadge.className = "meta-badge";
  catBadge.textContent = cat.title;
  const lvlBadge = document.createElement("span");
  lvlBadge.className = "meta-badge level";
  lvlBadge.textContent = tech.level;
  els.learnBadges.append(catBadge, lvlBadge);

  if (solvedCount > 0) {
    const doneBadge = document.createElement("span");
    doneBadge.className = "meta-badge solved";
    doneBadge.textContent = `${solvedCount}회 해결`;
    els.learnBadges.appendChild(doneBadge);
  }

  els.learnTechIdx.textContent = `${idx + 1} / ${TECHNIQUES.length}`;
  els.learnTitle.textContent = tech.name;
  els.learnEn.textContent = tech.en;

  const ctaLabel = resumeMode
    ? `진행 중인 연습 이어하기 (${tech.name}) →`
    : `${tech.name} 연습게임 시작하기 →`;
  els.startPlayBtn.textContent = resumeMode ? "연습 이어하기 →" : "연습게임 시작 →";
  els.startPlayBottomBtn.textContent = ctaLabel;
  els.startCatBtn.textContent = `${cat.title} 분류 섞어 연습`;

  // Card 1: Principle & Spotting Steps
  els.learnSummary.textContent = tech.summary;
  els.learnSteps.innerHTML = "";
  for (const s of tech.steps) {
    const li = document.createElement("li");
    li.textContent = s;
    els.learnSteps.appendChild(li);
  }

  // Card 2: Model Answer for Current Example
  els.learnAnswerTitle.textContent = `모범답안 · 예시 ${state.learnExIdx + 1}`;
  els.learnElims.innerHTML = "";
  for (const m of guide.elimList) {
    const key = `${m.r},${m.c},${m.d}`;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `elim-badge${state.learnActiveElim === key ? " active" : ""}`;
    chip.textContent = `${m.coord} −${m.d}`;
    chip.title = `${m.coord} 칸의 후보 ${m.d} 위치 강조`;
    chip.addEventListener("click", () => {
      if (state.learnActiveElim === key) {
        state.learnActiveElim = null;
        state.learnSelectedCell = null;
        state.learnFilterMask = 0;
      } else {
        state.learnActiveElim = key;
        state.learnSelectedCell = { r: m.r, c: m.c };
        state.learnFilterMask = 1 << (m.d - 1);
        if (state.learnStage === 0) state.learnStage = 3;
      }
      renderLearnPage();
    });
    els.learnElims.appendChild(chip);
  }

  els.learnAnswerBody.textContent = guide.explanation;
  els.learnWalkthrough.innerHTML = "";
  for (const stepText of guide.walkthrough || []) {
    const li = document.createElement("li");
    li.textContent = stepText;
    els.learnWalkthrough.appendChild(li);
  }

  // Card 3: Pro Tips & Common Pitfall
  els.learnToolBadge.textContent = tech.tool ? `추천 도구 · ${tech.tool}` : "";
  els.learnToolBadge.hidden = !tech.tool;

  els.learnTips.innerHTML = "";
  for (const tip of tech.tips || []) {
    const li = document.createElement("li");
    li.textContent = tip;
    els.learnTips.appendChild(li);
  }
  els.learnPitfall.textContent = tech.pitfall || "";
}

function handleLearnCellTap(r, c, val) {
  state.learnActiveElim = null;
  const same = state.learnSelectedCell && state.learnSelectedCell.r === r && state.learnSelectedCell.c === c;
  if (val > 0) {
    const bit = 1 << (val - 1);
    if (same && state.learnFilterMask === bit) {
      state.learnSelectedCell = null;
      state.learnFilterMask = 0;
    } else {
      state.learnSelectedCell = { r, c };
      state.learnFilterMask = bit;
    }
  } else {
    state.learnSelectedCell = same ? null : { r, c };
  }
  renderLearnPage();
}

function handleLearnCandTap(r, c, d) {
  state.learnActiveElim = null;
  const bit = 1 << (d - 1);
  const same = state.learnSelectedCell && state.learnSelectedCell.r === r && state.learnSelectedCell.c === c;
  state.learnSelectedCell = { r, c };
  state.learnFilterMask = same && state.learnFilterMask === bit ? 0 : bit;
  renderLearnPage();
}

function stepLearnTech(delta) {
  const curIdx = TECH_INDEX_MAP[state.techId] ?? 0;
  const nextIdx = (curIdx + delta + TECHNIQUES.length) % TECHNIQUES.length;
  openLearnForTech(TECHNIQUES[nextIdx].id, false);
}

// ------------------------------------------------------------
// Rendering — Practice Game Page
// ------------------------------------------------------------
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
  els.panelExampleBtn.hidden = hidden;
  els.panelGuideBtn.hidden = hidden;
  els.mobileExampleBtn.hidden = hidden;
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

  // Blind quiz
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
  renderStats();
  if (state.page === "learn") return renderLearnPage();
  if (state.page !== "play" || !state.cur) return;

  const c = state.cur;
  renderPicker();
  populateLegend(els.boardLegend, c.puzzle, c.finished ? 3 : c.hintLevel);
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
      const card = document.createElement("article");
      card.className = "gal-card";
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `${tech.name} 모범예시 및 팁 보기`);
      card.style.cursor = "pointer";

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

      const actions = document.createElement("div");
      actions.className = "gal-card-actions";
      const learnSpan = document.createElement("span");
      learnSpan.className = "gal-hint-link";
      learnSpan.textContent = "예시 · 팁 보기";
      const quickPlay = document.createElement("button");
      quickPlay.type = "button";
      quickPlay.className = "gal-play-btn";
      quickPlay.textContent = "바로 연습 →";
      quickPlay.addEventListener("click", ev => {
        ev.stopPropagation();
        state.blind = false;
        store.prefs.blind = false;
        state.mode = "one";
        state.techId = tech.id;
        store.prefs.mode = "one";
        store.prefs.techId = tech.id;
        saveStore();
        state.hasStartedPlay = true;
        newSession(tech.id);
        setPage("play");
        window.scrollTo(0, 0);
      });
      actions.append(learnSpan, quickPlay);

      card.append(thumb, body, actions);

      const goLearn = () => openLearnForTech(tech.id, true);
      card.addEventListener("click", goLearn);
      card.addEventListener("keydown", ev => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          goLearn();
        }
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
// Practice Game Interactions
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
  const changed = state.techId !== id;
  state.techId = id;
  store.prefs.techId = id;
  state.sheetOpen = false;

  if (state.page === "learn") {
    saveStore();
    openLearnForTech(id, false);
    return;
  }

  state.mode = "one";
  if (state.blind) {
    state.blind = false;
    store.prefs.blind = false;
  }
  store.prefs.mode = "one";
  saveStore();

  // If pre-practice guide toggle is enabled and switching to a new technique, show its Model Example & Tips first
  if (state.preguide && changed) {
    openLearnForTech(id, true);
    return;
  }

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

function openExampleFromPlay() {
  if (nameHidden() || !state.cur) return;
  openLearnForTech(state.cur.techId, true);
}

function openGuide() {
  if (nameHidden() || !state.cur) return;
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
  els.guideTips.innerHTML = "";
  for (const tip of tech.tips || []) {
    const li = document.createElement("li");
    li.textContent = tip;
    els.guideTips.appendChild(li);
  }
  els.guidePitfall.textContent = tech.pitfall || "";
  els.guideDialog.showModal();
}

// ------------------------------------------------------------
// Event bindings
// ------------------------------------------------------------
els.topTabs.addEventListener("click", e => {
  const b = e.target.closest("button[data-page]");
  if (!b || b.dataset.page === state.page) return;
  if (b.dataset.page === "learn" && state.cur && !nameHidden()) {
    state.techId = state.cur.techId;
  }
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

// Learn Stage events
els.learnStageSeg.addEventListener("click", e => {
  const b = e.target.closest("button[data-stage]");
  if (!b) return;
  state.learnStage = Number(b.dataset.stage);
  renderLearnPage();
});

els.learnExSeg.addEventListener("click", e => {
  const b = e.target.closest("button[data-ex]");
  if (!b) return;
  state.learnExIdx = Number(b.dataset.ex);
  resetLearnHighlights();
  renderLearnPage();
});

els.learnFocusBtn.addEventListener("click", () => {
  const puzzle = getLearnExamplePuzzle();
  const focusMask = (puzzle.focusDigits || []).reduce((m, d) => m | (1 << (d - 1)), 0);
  if (!focusMask) return;
  state.learnActiveElim = null;
  state.learnFilterMask = state.learnFilterMask === focusMask ? 0 : focusMask;
  renderLearnPage();
});

els.learnBivalueBtn.addEventListener("click", () => {
  state.learnBivalue = !state.learnBivalue;
  renderLearnPage();
});

els.learnClearBtn.addEventListener("click", () => {
  resetLearnHighlights();
  renderLearnPage();
});

els.prevTechBtn.addEventListener("click", () => stepLearnTech(-1));
els.nextTechBtn.addEventListener("click", () => stepLearnTech(1));

els.startPlayBtn.addEventListener("click", () => startPracticeFromLearn("one"));
els.startPlayBottomBtn.addEventListener("click", () => startPracticeFromLearn("one"));
els.learnMobileStart.addEventListener("click", () => startPracticeFromLearn("one"));
els.startCatBtn.addEventListener("click", () => startPracticeFromLearn("cat"));

// Shared Picker events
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

els.preguideToggle.addEventListener("change", () => {
  state.preguide = els.preguideToggle.checked;
  store.prefs.preguide = state.preguide;
  saveStore();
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
els.learnPickerOpen.addEventListener("click", openSheet);
els.pickerClose.addEventListener("click", closeSheet);
els.scrim.addEventListener("click", closeSheet);

// Practice Stage events
els.panelExampleBtn.addEventListener("click", openExampleFromPlay);
els.mobileExampleBtn.addEventListener("click", openExampleFromPlay);
els.panelGuideBtn.addEventListener("click", openGuide);
els.mobileGuideBtn.addEventListener("click", openGuide);
els.guideToLearnBtn.addEventListener("click", () => {
  els.guideDialog.close();
  openExampleFromPlay();
});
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

// Keyboard Shortcuts (Learn + Play)
window.addEventListener("keydown", e => {
  if (els.helpDialog.open || els.guideDialog.open) return;
  if (e.target instanceof HTMLInputElement) {
    if (e.key === "Escape") e.target.blur();
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;

  if (e.key === "?") {
    els.helpDialog.showModal();
    return;
  }

  if (state.page === "learn") {
    let d = 0;
    if (e.code && e.code.startsWith("Digit")) d = Number(e.code.slice(5));
    else if (e.code && e.code.startsWith("Numpad")) d = Number(e.code.slice(6));
    if (d >= 1 && d <= 9) {
      e.preventDefault();
      const bit = 1 << (d - 1);
      state.learnActiveElim = null;
      state.learnFilterMask = e.shiftKey
        ? state.learnFilterMask ^ bit
        : state.learnFilterMask === bit ? 0 : bit;
      return renderLearnPage();
    }
    if (e.key === "Escape" || e.key === "0") {
      if (state.sheetOpen) return closeSheet();
      resetLearnHighlights();
      return renderLearnPage();
    }
    if (e.key.toLowerCase() === "b") {
      state.learnBivalue = !state.learnBivalue;
      return renderLearnPage();
    }
    if (e.key === "[") {
      e.preventDefault();
      return stepLearnTech(-1);
    }
    if (e.key === "]") {
      e.preventDefault();
      return stepLearnTech(1);
    }
    if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      return startPracticeFromLearn("one");
    }
    return;
  }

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
  }
});

// ------------------------------------------------------------
// Init — Launches into Pre-Practice Model Example & Tips first
// ------------------------------------------------------------
function syncRoute() {
  const raw = location.hash.replace(/^#/, "");
  if (!raw || raw === "learn") {
    setPage("learn", false);
    return true;
  }
  if (raw.startsWith("learn:")) {
    const tid = raw.slice(6);
    if (TECH_MAP[tid]) state.techId = tid;
    setPage("learn", false);
    return true;
  }
  if (raw === "gallery") {
    setPage("gallery", false);
    return true;
  }
  if (raw === "play") {
    if (!state.cur) newSession(state.mode === "one" ? state.techId : null);
    setPage("play", false);
    return true;
  }
  if (raw.startsWith("play:")) {
    const tid = raw.slice(5);
    if (TECH_MAP[tid]) {
      state.techId = tid;
      state.mode = "one";
      state.blind = false;
      newSession(tid);
      setPage("play", false);
      return true;
    }
  }
  const [tid, flag] = raw.split(":");
  if (TECH_MAP[tid]) {
    state.techId = tid;
    state.mode = "one";
    state.blind = false;
    newSession(tid);
    setPage("play", false);
    if (flag === "answer") revealAnswer();
    return true;
  }
  return false;
}

window.addEventListener("hashchange", () => {
  syncRoute();
});

applyTheme();
if (!syncRoute()) {
  setPage("learn", false);
}

if (
  "serviceWorker" in navigator &&
  (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
