/**
 * 蒼の館からの脱出 - メインゲームロジック
 */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const TILE = 40;
const COLS = 20;
const ROWS = 14;

const PLAYER_SPEED = 3.1;
const MONSTER_SPEED = PLAYER_SPEED * 0.95;
const MESSAGE_AUTO_CLOSE_SEC = 10.0;
const CLOSET_MAX_HIDE_SEC = 15.0;

const HALL_STEP_ORIGIN = { col: 9, row: 7 };
const HALL_STEP_SEQUENCE = ["UP", "RIGHT", "DOWN", "RIGHT", "UP", "LEFT"];

const ITEMS = {
  memo_clock: {
    name: "古びた日記の切れ端",
    desc: "『館の時計はすべて「3時15分」で止まっている。4桁の数字に直して金庫へ……』"
  },
  torn_score: {
    name: "破れた楽譜",
    desc: "五線譜に音名が書かれている：\n『ド → ミ → ソ → ラ → ファ → ド』"
  },
  dining_key: {
    name: "食堂の鍵",
    desc: "真鍮製の重みがある鍵。玄関ホール東側の「食堂への扉」を開けられる。"
  },
  small_key: {
    name: "錆びた小鍵",
    desc: "音楽室の飾り棚から見つけた小さな鍵。食堂の棚に使えそうだ。"
  },
  screwdriver: {
    name: "プラスドライバー",
    desc: "先端がしっかりしたドライバー。ネジで留められたパネルを外せそうだ。"
  },
  blue_candle: {
    name: "青い蝋燭",
    desc: "冷たい炎を灯す不思議な蝋燭。書斎の本棚の隙間を照らせるかもしれない。"
  },
  master_key: {
    name: "玄関の黄金鍵",
    desc: "重厚な装飾が施された鍵。これで玄関ホールの大扉を開けられる！"
  }
};

const ROOMS = {
  hall: {
    name: "玄関ホール",
    floorColor: "#1b2234",
    wallColor: "#0f1420",
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1],
      [1,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1],
      [1,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ],
    objects: [
      { id: "exit_door", x: 9, y: 0, w: 2, h: 1, type: "door_exit", label: "脱出大扉", color: "#d97706" },
      { id: "to_study", x: 0, y: 6, w: 1, h: 2, type: "door", targetRoom: "study", targetX: 18, targetY: 6.5, label: "書斎へ", color: "#3b82f6" },
      { id: "to_dining", x: 19, y: 6, w: 1, h: 2, type: "door_locked_dining", targetRoom: "dining", targetX: 1.5, targetY: 6.5, label: "食堂へ", color: "#2563eb" },
      { id: "to_basement", x: 9, y: 13, w: 2, h: 1, type: "door_locked_basement", targetRoom: "basement", targetX: 9.5, targetY: 1.5, label: "地下階段", color: "#6366f1" },
      { id: "hall_closet", x: 2, y: 1, w: 1, h: 1, type: "closet", label: "クローゼット", color: "#78350f" },
      { id: "hall_statue", x: 6, y: 2, w: 1, h: 1, type: "inspect", label: "蒼い騎士像", color: "#60a5fa",
        text: "不気味な蒼い騎士の石像だ。\n台座に『四つの色が導く真実：空・森・太陽・血』と刻まれている。" },
      { id: "hall_safe", x: 13, y: 2, w: 1, h: 1, type: "puzzle_safe", label: "壁の金庫", color: "#94a3b8" },
      { id: "hall_painting", x: 16, y: 1, w: 2, h: 1, type: "view_painting", label: "不気味な絵画", color: "#7c3aed" },
      { id: "hall_keybox", x: 18, y: 3, w: 1, h: 1, type: "dining_key_box", label: "鍵付き小棚", color: "#0d9488" },
      { id: "hall_crest", x: HALL_STEP_ORIGIN.col, y: HALL_STEP_ORIGIN.row, w: 1, h: 1, type: "inspect_crest", label: "紋章", color: "#1d4ed8", hiddenOnCanvas: true }
    ]
  },
  study: {
    name: "書斎・図書室",
    floorColor: "#231d2b",
    wallColor: "#130f18",
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,1,1,1,0,0,1,1,1,0,0,1,1,1,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,1,1,1,0,0,0,0,0,0,0,1,1,1,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,1,1,1,0,0,0,0,0,0,0,1,1,1,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ],
    objects: [
      { id: "study_to_hall", x: 19, y: 6, w: 1, h: 2, type: "door", targetRoom: "hall", targetX: 1.5, targetY: 6.5, label: "玄関へ", color: "#3b82f6" },
      { id: "study_to_music", x: 9, y: 0, w: 2, h: 1, type: "door", targetRoom: "music", targetX: 9.5, targetY: 12, label: "音楽室へ", color: "#3b82f6" },
      { id: "study_closet", x: 17, y: 1, w: 1, h: 1, type: "closet", label: "クローゼット", color: "#78350f" },
      { id: "study_desk", x: 2, y: 1, w: 2, h: 1, type: "item_memo", label: "執務机", color: "#b45309" },
      { id: "study_bookshelf", x: 5, y: 1, w: 2, h: 1, type: "puzzle_books", label: "仕掛け本棚", color: "#8b5cf6" },
      { id: "study_clock", x: 14, y: 1, w: 1, h: 1, type: "inspect", label: "大時計", color: "#eab308",
        text: "針が完全に錆びついて止まっている大時計だ。\n長針と短針は『3時15分』を指している。" }
    ]
  },
  dining: {
    name: "食堂・厨房",
    floorColor: "#1d2826",
    wallColor: "#0e1514",
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,1],
      [1,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,1],
      [1,0,0,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ],
    objects: [
      { id: "dining_to_hall", x: 0, y: 6, w: 1, h: 2, type: "door", targetRoom: "hall", targetX: 18, targetY: 6.5, label: "玄関へ", color: "#3b82f6" },
      { id: "dining_closet", x: 17, y: 11, w: 1, h: 1, type: "closet", label: "パントリー", color: "#78350f" },
      { id: "dining_cabinet", x: 4, y: 1, w: 2, h: 1, type: "locked_cabinet", label: "鍵付き食器棚", color: "#0ea5e9" },
      { id: "dining_vent", x: 14, y: 1, w: 2, h: 1, type: "vent_panel", label: "ネジ留め通気口", color: "#64748b" },
      { id: "dining_note", x: 8, y: 2, w: 1, h: 1, type: "inspect", label: "血文字のメモ", color: "#ef4444",
        text: "テーブルに震える文字のメモが残されている：\n『奴が追ってきたら迷わずクローゼットへ逃げ込め。視界を切れば奴は見失う……』" }
    ]
  },
  music: {
    name: "音楽室兼寝室",
    floorColor: "#281e28",
    wallColor: "#150e15",
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,1,1,1,0,0,0,0,0,0,1,1,0,0,0,0,1],
      [1,0,0,0,1,1,1,0,0,0,0,0,0,1,1,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ],
    objects: [
      { id: "music_to_study", x: 9, y: 13, w: 2, h: 1, type: "door", targetRoom: "study", targetX: 9.5, targetY: 1.5, label: "書斎へ", color: "#3b82f6" },
      { id: "music_closet", x: 2, y: 1, w: 1, h: 1, type: "closet", label: "衣装タンス", color: "#78350f" },
      { id: "music_piano", x: 5, y: 2, w: 2, h: 1, type: "puzzle_piano", label: "グランドピアノ", color: "#1e293b" },
      { id: "music_shelf", x: 14, y: 2, w: 1, h: 1, type: "item_small_key", label: "飾り棚", color: "#eab308" },
      { id: "music_bed", x: 16, y: 8, w: 2, h: 3, type: "inspect", label: "古いベッド", color: "#991b1b",
        text: "シーツの下に何かが引っかいた跡がある。\n『地下の配電盤は、すべてのランプを青く灯せ』と書かれている。" }
    ]
  },
  basement: {
    name: "地下貯蔵庫",
    floorColor: "#141824",
    wallColor: "#090b12",
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1],
      [1,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1],
      [1,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ],
    objects: [
      { id: "base_to_hall", x: 9, y: 0, w: 2, h: 1, type: "door", targetRoom: "hall", targetX: 9.5, targetY: 12, label: "1階へ戻る", color: "#3b82f6" },
      { id: "base_closet", x: 17, y: 1, w: 1, h: 1, type: "closet", label: "木製ロッカー", color: "#78350f" },
      { id: "base_panel", x: 9, y: 6, w: 2, h: 1, type: "puzzle_panel", label: "暗号配電盤", color: "#2563eb" },
      { id: "base_altar", x: 9, y: 11, w: 2, h: 1, type: "final_box", label: "封印の祭壇", color: "#f59e0b" }
    ]
  }
};

const state = {
  screen: "title",
  deviceMode: "pc",
  mobileControlType: "stick",
  currentRoom: "music",
  player: { x: 14.5 * TILE, y: 9.5 * TILE, radius: 13, speed: PLAYER_SPEED, walkFrame: 0 },
  nearbyObj: null,
  hiding: false,
  hidingClosetId: null,
  hidingTimer: 0,
  hidingExitCooldown: 0,
  closetExitRequiresReinput: false,
  inventory: [],
  flags: {
    gotMemo: false, safeSolved: false, gotSmallKey: false,
    cabinetOpened: false, ventOpened: false, pianoSolved: false,
    booksSolved: false, panelSolved: false, basementUnlocked: false,
    hallStepSolved: false, gotDiningKey: false
  },
  hallStepPuzzle: {
    active: false,
    lastCol: -1,
    lastRow: -1,
    steps: []
  },
  panelPuzzle: {
    board: [1, 0, 1, 0, 1, 0, 1, 0, 1],
    moves: 0
  },
  monster: {
    active: false, room: "study", x: 10 * TILE, y: 6.5 * TILE,
    speed: MONSTER_SPEED, chaseTimer: 0, doorCooldown: 0, spawnCooldown: 30
  },
  elapsedSeconds: 0,
  keys: {},
  dpad: { up: false, down: false, left: false, right: false },
  stick: { active: false, pointerId: null, x: 0, y: 0 }
};

const roomNameEl = document.getElementById("room-name");
const timerEl = document.getElementById("timer");
const chaseWarningEl = document.getElementById("chase-warning");
const interactPromptEl = document.getElementById("interact-prompt");
const controlsHintEl = document.getElementById("controls-hint");
const mobileControlsEl = document.getElementById("mobile-controls");
const dpadControlEl = document.getElementById("dpad-control");
const stickControlEl = document.getElementById("stick-control");
const stickBaseEl = document.getElementById("stick-base");
const stickKnobEl = document.getElementById("stick-knob");
const mobileActionBtn = document.getElementById("mobile-action-btn");
const modalCloseBtn = document.getElementById("modal-close");
const invSlotsEl = document.getElementById("inv-slots");
const msgBoxEl = document.getElementById("message-box");
const msgTextEl = document.getElementById("message-text");
const puzzleModalEl = document.getElementById("puzzle-modal");
const puzzleTitleEl = document.getElementById("puzzle-title");
const puzzleDescEl = document.getElementById("puzzle-desc");
const puzzleBodyEl = document.getElementById("puzzle-body");
const puzzleFeedbackEl = document.getElementById("puzzle-feedback");

let onMessageClose = null;
let messageTimer = 0;

modalCloseBtn.style.minWidth = "48px";
modalCloseBtn.style.minHeight = "48px";
modalCloseBtn.style.fontSize = "24px";
modalCloseBtn.style.lineHeight = "1";
modalCloseBtn.style.padding = "8px 12px";

function resetStickState() {
  state.stick.active = false;
  state.stick.pointerId = null;
  state.stick.x = 0;
  state.stick.y = 0;
  if (stickKnobEl) {
    stickKnobEl.style.transform = "translate(0px, 0px)";
  }
}

function resetDpadState() {
  state.dpad.up = false;
  state.dpad.down = false;
  state.dpad.left = false;
  state.dpad.right = false;
  document.querySelectorAll("[data-dpad]").forEach(btn => btn.classList.remove("active"));
}

function resetAllInputs() {
  state.keys = {};
  resetDpadState();
  resetStickState();
}

function bindDpadButtons() {
  const map = {
    "dpad-up": "up",
    "dpad-down": "down",
    "dpad-left": "left",
    "dpad-right": "right"
  };

  Object.entries(map).forEach(([id, dir]) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.dataset.dpad = dir;

    const press = e => {
      e.preventDefault();
      state.dpad[dir] = true;
      btn.classList.add("active");
      if (state.screen === "playing" && state.hiding && !state.closetExitRequiresReinput && puzzleModalEl.classList.contains("hidden")) {
        const v = getMovementVector();
        tryExitCloset(v.x, v.y);
      }
    };

    const release = e => {
      e.preventDefault();
      state.dpad[dir] = false;
      btn.classList.remove("active");
      if (state.hiding && !state.dpad.up && !state.dpad.down && !state.dpad.left && !state.dpad.right) {
        state.closetExitRequiresReinput = false;
      }
    };

    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("pointerleave", e => {
      if (e.buttons === 0) release(e);
    });
  });
}

function bindVirtualStick() {
  if (!stickBaseEl || !stickKnobEl) return;

  const updateStickFromClient = (clientX, clientY) => {
    const rect = stickBaseEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = Math.max(24, rect.width * 0.34);

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    stickKnobEl.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;

    const norm = dist / maxRadius;
    if (norm < 0.18) {
      state.stick.x = 0;
      state.stick.y = 0;
      if (state.hiding) {
        state.closetExitRequiresReinput = false;
      }
      return;
    }

    const strength = Math.min(1, (norm - 0.18) / 0.82);
    const angle = Math.atan2(dy, dx);
    state.stick.x = Math.cos(angle) * strength;
    state.stick.y = Math.sin(angle) * strength;

    if (state.screen === "playing" && state.hiding && !state.closetExitRequiresReinput && puzzleModalEl.classList.contains("hidden")) {
      tryExitCloset(state.stick.x, state.stick.y);
    }
  };

  stickBaseEl.addEventListener("pointerdown", e => {
    e.preventDefault();
    stickBaseEl.setPointerCapture(e.pointerId);
    state.stick.active = true;
    state.stick.pointerId = e.pointerId;
    updateStickFromClient(e.clientX, e.clientY);
  });

  stickBaseEl.addEventListener("pointermove", e => {
    if (!state.stick.active || state.stick.pointerId !== e.pointerId) return;
    e.preventDefault();
    updateStickFromClient(e.clientX, e.clientY);
  });

  const endStick = e => {
    if (state.stick.pointerId !== null && e.pointerId !== state.stick.pointerId) return;
    e.preventDefault();
    resetStickState();
    if (state.hiding) {
      state.closetExitRequiresReinput = false;
    }
  };

  stickBaseEl.addEventListener("pointerup", endStick);
  stickBaseEl.addEventListener("pointercancel", endStick);
}

bindDpadButtons();
bindVirtualStick();

function getMovementVector() {
  let vx = 0;
  let vy = 0;
  if (state.dpad.up || state.keys["w"] || state.keys["arrowup"]) vy -= 1;
  if (state.dpad.down || state.keys["s"] || state.keys["arrowdown"]) vy += 1;
  if (state.dpad.left || state.keys["a"] || state.keys["arrowleft"]) vx -= 1;
  if (state.dpad.right || state.keys["d"] || state.keys["arrowright"]) vx += 1;

  if (state.stick.active && (Math.abs(state.stick.x) > 0.01 || Math.abs(state.stick.y) > 0.01)) {
    vx += state.stick.x;
    vy += state.stick.y;
  }

  const mag = Math.hypot(vx, vy);
  if (mag === 0) return { x: 0, y: 0, active: false };
  const clamped = Math.min(1, mag);
  return { x: (vx / mag) * clamped, y: (vy / mag) * clamped, active: true };
}

function applyDeviceMode(mode, controlType = "stick") {
  state.deviceMode = mode;
  state.mobileControlType = controlType;
  resetAllInputs();
  if (mode === "mobile") {
    mobileControlsEl.classList.remove("hidden");
    if (controlType === "stick") {
      stickControlEl.classList.remove("hidden");
      dpadControlEl.classList.add("hidden");
      controlsHintEl.textContent = "移動: スティック ｜ 調べる: 右の「漁る」";
    } else {
      dpadControlEl.classList.remove("hidden");
      stickControlEl.classList.add("hidden");
      controlsHintEl.textContent = "移動: 十字キー ｜ 調べる: 右の「漁る」";
    }
  } else {
    mobileControlsEl.classList.add("hidden");
    stickControlEl.classList.add("hidden");
    dpadControlEl.classList.add("hidden");
    controlsHintEl.textContent = "移動: WASD / 矢印キー ｜ 調べる: Enter ｜ 閉じる: ESC";
  }
  updateInteractPrompt();
}

function showMessage(text, callback = null, duration = MESSAGE_AUTO_CLOSE_SEC) {
  msgTextEl.textContent = text;
  msgBoxEl.classList.remove("hidden");
  state.nearbyObj = null;
  interactPromptEl.classList.add("hidden");
  onMessageClose = callback;
  messageTimer = duration;
}

function closeMessage() {
  messageTimer = 0;
  if (msgBoxEl.classList.contains("hidden")) return;
  msgBoxEl.classList.add("hidden");
  if (onMessageClose) {
    const cb = onMessageClose;
    onMessageClose = null;
    cb();
  }
  updateInteractPrompt();
}

function closePuzzleModalIfOpen() {
  if (!puzzleModalEl.classList.contains("hidden")) {
    puzzleModalEl.classList.add("hidden");
    puzzleFeedbackEl.textContent = "";
    resetAllInputs();
    updateInteractPrompt();
  }
}

function addItem(itemId) {
  if (!state.inventory.includes(itemId)) {
    state.inventory.push(itemId);
    renderInventory();
  }
}

function hasItem(itemId) {
  return state.inventory.includes(itemId);
}

function renderInventory() {
  invSlotsEl.innerHTML = "";
  state.inventory.forEach(id => {
    const item = ITEMS[id];
    const div = document.createElement("div");
    div.className = "inv-item";
    div.textContent = item.name;
    div.addEventListener("click", () => showMessage(`【${item.name}】\n${item.desc}`));
    invSlotsEl.appendChild(div);
  });
}

function resetHallStepTracking() {
  state.hallStepPuzzle = {
    active: false,
    lastCol: -1,
    lastRow: -1,
    steps: []
  };
}

function resetFullGame() {
  state.currentRoom = "music";
  state.player = { x: 14.5 * TILE, y: 9.5 * TILE, radius: 13, speed: PLAYER_SPEED, walkFrame: 0 };
  state.nearbyObj = null;
  state.hiding = false;
  state.hidingClosetId = null;
  state.hidingTimer = 0;
  state.hidingExitCooldown = 0;
  state.closetExitRequiresReinput = false;
  state.inventory = [];
  state.flags = {
    gotMemo: false, safeSolved: false, gotSmallKey: false,
    cabinetOpened: false, ventOpened: false, pianoSolved: false,
    booksSolved: false, panelSolved: false, basementUnlocked: false,
    hallStepSolved: false, gotDiningKey: false
  };
  resetHallStepTracking();
  state.panelPuzzle = {
    board: [1, 0, 1, 0, 1, 0, 1, 0, 1],
    moves: 0
  };
  state.monster = {
    active: false, room: "study", x: 10 * TILE, y: 6.5 * TILE,
    speed: MONSTER_SPEED, chaseTimer: 0, doorCooldown: 0, spawnCooldown: 30
  };
  state.elapsedSeconds = 0;
  resetAllInputs();
  onMessageClose = null;
  messageTimer = 0;
  msgBoxEl.classList.add("hidden");
  puzzleModalEl.classList.add("hidden");
  chaseWarningEl.classList.add("hidden");
  interactPromptEl.classList.add("hidden");
  renderInventory();
  roomNameEl.textContent = ROOMS.music.name;
}

function isNearObject(obj) {
  const cx = (obj.x + obj.w / 2) * TILE;
  const cy = (obj.y + obj.h / 2) * TILE;
  const dist = Math.hypot(state.player.x - cx, state.player.y - cy);
  const threshold = Math.max(obj.w, obj.h) * TILE * 0.5 + 36;
  return dist <= threshold;
}

function findNearestInteractable() {
  const room = ROOMS[state.currentRoom];
  let best = null;
  let bestDist = Infinity;
  for (const obj of room.objects) {
    if (obj.type === "closet" && state.hidingExitCooldown > 0) continue;
    if (obj.type === "inspect_crest" && state.flags.hallStepSolved) continue;
    const cx = (obj.x + obj.w / 2) * TILE;
    const cy = (obj.y + obj.h / 2) * TILE;
    const dist = Math.hypot(state.player.x - cx, state.player.y - cy);
    const threshold = obj.type === "inspect_crest"
      ? TILE * 0.75
      : Math.max(obj.w, obj.h) * TILE * 0.5 + 36;
    if (dist <= threshold && dist < bestDist) {
      bestDist = dist;
      best = obj;
    }
  }
  return best;
}

function updateInteractPrompt() {
  if (
    state.screen !== "playing" ||
    !msgBoxEl.classList.contains("hidden") ||
    !puzzleModalEl.classList.contains("hidden")
  ) {
    state.nearbyObj = null;
    interactPromptEl.classList.add("hidden");
    return;
  }
  const keyLabel = state.deviceMode === "mobile" ? "「漁る」ボタン" : "Enter";
  const moveLabel = state.mobileControlType === "stick" ? "スティック" : "十字キー";
  if (state.hiding) {
    const remainSec = Math.max(0, Math.ceil(CLOSET_MAX_HIDE_SEC - state.hidingTimer));
    state.nearbyObj = null;
    interactPromptEl.textContent = `${keyLabel} または${moveLabel}操作で退出（残り${remainSec}秒）`;
    interactPromptEl.classList.remove("hidden");
    return;
  }
  state.nearbyObj = findNearestInteractable();
  if (state.nearbyObj) {
    const label = state.nearbyObj.type === "inspect_crest" ? "紋章を見る" : `漁る（${state.nearbyObj.label}）`;
    interactPromptEl.textContent = `${keyLabel}で${label}`;
    interactPromptEl.classList.remove("hidden");
  } else {
    interactPromptEl.classList.add("hidden");
  }
}

function getClosetFrontCandidates(obj) {
  const step = TILE * 0.72;
  const bottomY = (obj.y + obj.h) * TILE + step;
  const topY = obj.y * TILE - step;
  const rightX = (obj.x + obj.w) * TILE + step;
  const leftX = obj.x * TILE - step;
  const centerX = (obj.x + obj.w / 2) * TILE;
  const centerY = (obj.y + obj.h / 2) * TILE;

  return [
    { x: centerX, y: bottomY },
    { x: rightX, y: centerY },
    { x: leftX, y: centerY },
    { x: centerX, y: topY }
  ];
}

function tryExitCloset(dx = 0, dy = 0, reason = "manual") {
  if (!state.hiding) return false;

  const room = ROOMS[state.currentRoom];
  const closetObj = room.objects.find(o => o.id === state.hidingClosetId);
  let candidates = closetObj ? getClosetFrontCandidates(closetObj) : [];

  if (dx !== 0 || dy !== 0) {
    const dirPos = {
      x: state.player.x + dx * TILE * 0.9,
      y: state.player.y + dy * TILE * 0.9
    };
    candidates = [dirPos, ...candidates];
  }

  const valid = candidates.find(pos => !collidesWall(state.currentRoom, pos.x, pos.y, state.player.radius));
  if (!valid) {
    if (reason === "timeout") {
      state.hidingTimer = CLOSET_MAX_HIDE_SEC - 1.0;
      return false;
    }
    if (state.hidingExitCooldown <= 0) {
      state.hidingExitCooldown = 1.0;
      showMessage("そちらは壁で塞がれていて出られない。");
    }
    return false;
  }

  state.player.x = valid.x;
  state.player.y = valid.y;
  state.hiding = false;
  state.hidingClosetId = null;
  state.hidingTimer = 0;
  state.closetExitRequiresReinput = false;
  state.nearbyObj = null;
  state.hidingExitCooldown = 0.25;
  interactPromptEl.classList.add("hidden");
  showMessage(
    reason === "timeout"
      ? "息が限界だ……！15秒経ち、クローゼットから出てしまった。"
      : "クローゼットから外に出た。"
  );
  return true;
}

function triggerInteract() {
  if (state.screen !== "playing") return;
  if (!puzzleModalEl.classList.contains("hidden")) return;

  if (state.hiding) {
    tryExitCloset(0, 0, "manual");
    return;
  }

  const target = findNearestInteractable();
  state.nearbyObj = target;
  if (target) {
    handleObjectInteract(target);
  }
}

function handleObjectInteract(obj) {
  switch (obj.type) {
    case "inspect":
      showMessage(obj.text);
      break;
    case "inspect_crest":
      if (state.flags.hallStepSolved) {
        showMessage("紋章はすでに淡く光り終えている。");
        return;
      }
      state.hallStepPuzzle = {
        active: true,
        lastCol: HALL_STEP_ORIGIN.col,
        lastRow: HALL_STEP_ORIGIN.row,
        steps: []
      };
      showMessage("どこかに書いてある順番通りに動いてみよう");
      break;
    case "door":
      state.currentRoom = obj.targetRoom;
      state.player.x = obj.targetX * TILE;
      state.player.y = obj.targetY * TILE;
      state.nearbyObj = null;
      resetHallStepTracking();
      roomNameEl.textContent = ROOMS[state.currentRoom].name;
      break;
    case "door_locked_dining":
      if (!hasItem("dining_key")) {
        showMessage("食堂の扉には重厚な錠が下りている。「食堂の鍵」が必要だ。");
      } else {
        state.currentRoom = obj.targetRoom;
        state.player.x = obj.targetX * TILE;
        state.player.y = obj.targetY * TILE;
        state.nearbyObj = null;
        resetHallStepTracking();
        roomNameEl.textContent = ROOMS[state.currentRoom].name;
      }
      break;
    case "door_locked_basement":
      if (!state.flags.basementUnlocked) {
        showMessage("地下への鉄格子は固く閉ざされている。\nどこかの仕掛けを解けば開くかもしれない。");
      } else {
        state.currentRoom = obj.targetRoom;
        state.player.x = obj.targetX * TILE;
        state.player.y = obj.targetY * TILE;
        state.nearbyObj = null;
        resetHallStepTracking();
        roomNameEl.textContent = ROOMS[state.currentRoom].name;
      }
      break;
    case "door_exit":
      if (hasItem("master_key")) {
        state.screen = "clear";
        messageTimer = 0;
        msgBoxEl.classList.add("hidden");
        interactPromptEl.classList.add("hidden");
        document.getElementById("clear-time").textContent = `クリアタイム: ${formatTime(state.elapsedSeconds)}`;
        document.getElementById("clear-screen").classList.remove("hidden");
      } else {
        showMessage("重厚な玄関の大扉だ。厳重な鍵がかかっていてびくともしない。");
      }
      break;
    case "closet":
      if (!isNearObject(obj) || state.hidingExitCooldown > 0) return;
      if (
        state.monster.active &&
        state.monster.room === state.currentRoom &&
        Math.hypot(state.player.x - state.monster.x, state.player.y - state.monster.y) < 95
      ) {
        showMessage("すぐ後ろで見られている！今隠れたら見つかってしまう！");
        return;
      }
      state.hiding = true;
      state.hidingClosetId = obj.id;
      state.hidingTimer = 0;
      state.closetExitRequiresReinput = true;
      state.nearbyObj = null;
      showMessage("クローゼットの中に身を潜めた……（最大15秒）");
      break;
    case "view_painting":
      openPaintingModal();
      break;
    case "dining_key_box":
      if (state.flags.gotDiningKey) {
        showMessage("小棚の中はもう空っぽだ。");
      } else if (!state.flags.hallStepSolved) {
        showMessage("小さな金属製の収納棚だ。鍵穴はなく、電子錠が固く閉ざされている。");
      } else {
        state.flags.gotDiningKey = true;
        addItem("dining_key");
        showMessage("解除された小棚から「食堂の鍵」を手に入れた！");
      }
      break;
    case "item_memo":
      if (!state.flags.gotMemo) {
        state.flags.gotMemo = true;
        addItem("memo_clock");
        showMessage("机の引き出しから「古びた日記の切れ端」を見つけた！", () => triggerMonsterChase("hall"));
      } else showMessage("引き出しはもう空っぽだ。");
      break;
    case "item_small_key":
      if (!state.flags.gotSmallKey) {
        state.flags.gotSmallKey = true;
        addItem("small_key");
        showMessage("飾り棚の隙間から「錆びた小鍵」を手に入れた！");
      } else showMessage("飾り棚にはもう何もない。");
      break;
    case "locked_cabinet":
      if (state.flags.cabinetOpened) showMessage("食器棚の中は空っぽだ。");
      else if (hasItem("small_key")) {
        state.flags.cabinetOpened = true;
        addItem("screwdriver");
        showMessage("錆びた小鍵で食器棚を開けた！\n「プラスドライバー」を手に入れた！", () => triggerMonsterChase("hall"));
      } else showMessage("小さな鍵穴がある食器棚だ。鍵がないと開かない。");
      break;
    case "vent_panel":
      if (state.flags.ventOpened) showMessage("通気口の奥は空っぽだ。");
      else if (hasItem("screwdriver")) {
        state.flags.ventOpened = true;
        addItem("blue_candle");
        showMessage("ネジを外し、通気口から「青い蝋燭」を手に入れた！");
      } else showMessage("通気口の蓋が4本のネジで留められている。工具が必要だ。");
      break;
    case "puzzle_safe":
      if (state.flags.safeSolved) showMessage("金庫はすでに開いている。");
      else openSafePuzzle();
      break;
    case "puzzle_piano":
      if (state.flags.pianoSolved) showMessage("ピアノの隠し扉はすでに開いている。");
      else openPianoPuzzle();
      break;
    case "puzzle_books":
      if (state.flags.booksSolved) showMessage("仕掛け本棚はすでに動いている。");
      else if (!hasItem("blue_candle")) showMessage("本棚の奥が真っ暗だ。青い光を灯すものがあれば読めそうだ。");
      else openBooksPuzzle();
      break;
    case "puzzle_panel":
      if (state.flags.panelSolved) showMessage("配電盤のランプはすべて青く輝いている。");
      else openPanelPuzzle();
      break;
    case "final_box":
      if (hasItem("master_key")) showMessage("祭壇の台座は空になっている。");
      else if (!state.flags.panelSolved) showMessage("電磁ロックで封印されている。近くの配電盤を操作しよう。");
      else if (!state.flags.booksSolved) showMessage("書斎の仕掛け本棚の連動がまだ完了していないようだ。");
      else {
        addItem("master_key");
        showMessage("「玄関の黄金鍵」を手に入れた！\n館の奥から凄まじい咆哮が響く！", () => triggerMonsterChase("hall"));
      }
      break;
  }
}

function updateHallStepPuzzle() {
  if (state.currentRoom !== "hall" || state.flags.hallStepSolved || state.hiding) return;

  const col = Math.floor(state.player.x / TILE);
  const row = Math.floor(state.player.y / TILE);
  const tracker = state.hallStepPuzzle;

  if (!tracker.active) return;
  if (col === tracker.lastCol && row === tracker.lastRow) return;

  const dc = col - tracker.lastCol;
  const dr = row - tracker.lastRow;
  tracker.lastCol = col;
  tracker.lastRow = row;

  if (Math.abs(dc) + Math.abs(dr) !== 1) {
    resetHallStepTracking();
    showMessage("順番が違うようだ");
    return;
  }

  let dir = null;
  if (dc === 0 && dr === -1) dir = "UP";
  else if (dc === 0 && dr === 1) dir = "DOWN";
  else if (dc === -1 && dr === 0) dir = "LEFT";
  else if (dc === 1 && dr === 0) dir = "RIGHT";

  const expected = HALL_STEP_SEQUENCE[tracker.steps.length];
  if (dir === expected) {
    tracker.steps.push(dir);
    if (tracker.steps.length === HALL_STEP_SEQUENCE.length) {
      state.flags.hallStepSolved = true;
      resetHallStepTracking();
      showMessage("カチリ……！玄関ホール東側の「鍵付き小棚」のロックが外れた！");
    }
  } else {
    resetHallStepTracking();
    showMessage("順番が違うようだ");
  }
}

function triggerMonsterChase(forceRoom = null) {
  closePuzzleModalIfOpen();

  if (state.monster.active) {
    state.monster.chaseTimer = Math.max(state.monster.chaseTimer, 24);
    return;
  }

  const neighbors = ROOMS[state.currentRoom].objects
    .filter(o => {
      if (!o.targetRoom) return false;
      if (o.type === "door_locked_basement" && !state.flags.basementUnlocked) return false;
      if (o.type === "door_locked_dining" && !hasItem("dining_key")) return false;
      return true;
    })
    .map(o => o.targetRoom);

  const spawnRoom = forceRoom && forceRoom !== state.currentRoom
    ? forceRoom
    : neighbors[Math.floor(Math.random() * neighbors.length)] || "study";

  state.monster.active = true;
  state.monster.room = spawnRoom;
  state.monster.x = 10 * TILE;
  state.monster.y = 6.5 * TILE;
  state.monster.speed = MONSTER_SPEED;
  state.monster.chaseTimer = 24;
  state.monster.doorCooldown = 0.4;
  updateChaseWarning();
}

function stopMonsterChase() {
  state.monster.active = false;
  state.monster.spawnCooldown = 30 + Math.random() * 25;
  chaseWarningEl.classList.add("hidden");
}

function updateChaseWarning() {
  if (!state.monster.active) {
    chaseWarningEl.classList.add("hidden");
    return;
  }
  const mRoomName = ROOMS[state.monster.room].name;
  chaseWarningEl.textContent =
    state.monster.room === state.currentRoom
      ? "⚠️ 蒼い影が同じ部屋にいる！クローゼットに隠れろ！"
      : `⚠️ 蒼い影が接近中！（現在地: ${mRoomName}）`;
  chaseWarningEl.classList.remove("hidden");
}

function isDoorUnlocked(door) {
  if (!door) return false;
  if (door.type === "door_locked_basement") return state.flags.basementUnlocked;
  if (door.type === "door_locked_dining") return hasItem("dining_key");
  return true;
}

function findDoorToRoom(fromRoom, targetRoom) {
  const room = ROOMS[fromRoom];
  const direct = room.objects.find(o => o.targetRoom === targetRoom && isDoorUnlocked(o));
  if (direct) return direct;

  const nextRoom = findNextRoomStep(fromRoom, targetRoom);
  return room.objects.find(o => o.targetRoom === nextRoom && isDoorUnlocked(o)) || null;
}

function getNextWaypointInRoom(roomKey, startX, startY, goalX, goalY) {
  const grid = ROOMS[roomKey].grid;
  const startCol = Math.max(1, Math.min(COLS - 2, Math.floor(startX / TILE)));
  const startRow = Math.max(1, Math.min(ROWS - 2, Math.floor(startY / TILE)));
  const goalCol = Math.max(1, Math.min(COLS - 2, Math.floor(goalX / TILE)));
  const goalRow = Math.max(1, Math.min(ROWS - 2, Math.floor(goalY / TILE)));

  if (startCol === goalCol && startRow === goalRow) {
    return { x: goalX, y: goalY };
  }

  const queue = [[startRow, startCol]];
  const parent = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  parent[startRow][startCol] = [-1, -1];

  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  let found = false;

  while (queue.length > 0) {
    const [r, c] = queue.shift();
    if (r === goalRow && c === goalCol) {
      found = true;
      break;
    }
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 1 && nr < ROWS - 1 && nc >= 1 && nc < COLS - 1) {
        if (grid[nr][nc] === 0 && !parent[nr][nc]) {
          parent[nr][nc] = [r, c];
          queue.push([nr, nc]);
        }
      }
    }
  }

  if (!found) return { x: goalX, y: goalY };

  let currR = goalRow;
  let currC = goalCol;
  while (true) {
    const p = parent[currR][currC];
    if (!p || (p[0] === startRow && p[1] === startCol)) break;
    currR = p[0];
    currC = p[1];
  }

  return { x: (currC + 0.5) * TILE, y: (currR + 0.5) * TILE };
}

function moveMonsterAlongPath(roomKey, goalX, goalY, speed, dt) {
  const wp = getNextWaypointInRoom(roomKey, state.monster.x, state.monster.y, goalX, goalY);
  const dx = wp.x - state.monster.x;
  const dy = wp.y - state.monster.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return;

  const step = speed * 60 * dt;
  const vx = (dx / len) * step;
  const vy = (dy / len) * step;

  if (!collidesWall(roomKey, state.monster.x + vx, state.monster.y, 11)) state.monster.x += vx;
  if (!collidesWall(roomKey, state.monster.x, state.monster.y + vy, 11)) state.monster.y += vy;
}

function updateMonster(dt) {
  if (!state.monster.active) {
    state.monster.spawnCooldown -= dt;
    if (state.monster.spawnCooldown <= 0) triggerMonsterChase();
    return;
  }

  updateChaseWarning();

  state.monster.chaseTimer -= state.hiding ? dt * 2.2 : dt;
  if (state.monster.chaseTimer <= 0) {
    stopMonsterChase();
    showMessage("……足音が遠ざかっていった。");
    return;
  }

  if (state.monster.doorCooldown > 0) {
    state.monster.doorCooldown -= dt;
    return;
  }

  if (state.monster.room === state.currentRoom) {
    if (state.hiding) {
      const wx = 10 * TILE + Math.sin(performance.now() * 0.002) * 120;
      const wy = 7 * TILE + Math.cos(performance.now() * 0.0017) * 80;
      moveMonsterAlongPath(state.monster.room, wx, wy, MONSTER_SPEED * 0.7, dt);
      return;
    }

    moveMonsterAlongPath(state.monster.room, state.player.x, state.player.y, MONSTER_SPEED, dt);

    if (Math.hypot(state.player.x - state.monster.x, state.player.y - state.monster.y) < 28) {
      state.screen = "gameover";
      messageTimer = 0;
      msgBoxEl.classList.add("hidden");
      closePuzzleModalIfOpen();
      interactPromptEl.classList.add("hidden");
      document.getElementById("gameover-screen").classList.remove("hidden");
    }
  } else {
    const door = findDoorToRoom(state.monster.room, state.currentRoom);
    if (door) {
      const doorCenterX = (door.x + door.w / 2) * TILE;
      const doorCenterY = (door.y + door.h / 2) * TILE;
      const approachX = Math.max(1.5 * TILE, Math.min((COLS - 1.5) * TILE, doorCenterX));
      const approachY = Math.max(1.5 * TILE, Math.min((ROWS - 1.5) * TILE, doorCenterY));

      if (Math.hypot(state.monster.x - approachX, state.monster.y - approachY) < 28) {
        state.monster.room = door.targetRoom;
        state.monster.x = door.targetX * TILE;
        state.monster.y = door.targetY * TILE;
        state.monster.doorCooldown = 0.25;
        updateChaseWarning();
      } else {
        moveMonsterAlongPath(state.monster.room, approachX, approachY, MONSTER_SPEED, dt);
      }
    }
  }
}

function findNextRoomStep(fromRoom, toRoom) {
  if (fromRoom === toRoom) return toRoom;
  const queue = [[fromRoom]];
  const visited = new Set([fromRoom]);
  while (queue.length) {
    const path = queue.shift();
    const curr = path[path.length - 1];
    for (const o of ROOMS[curr].objects) {
      if (!o.targetRoom || !isDoorUnlocked(o)) continue;
      if (o.targetRoom === toRoom) return path[1] || o.targetRoom;
      if (!visited.has(o.targetRoom)) {
        visited.add(o.targetRoom);
        queue.push([...path, o.targetRoom]);
      }
    }
  }
  return toRoom;
}

function collidesWall(roomKey, px, py, radius) {
  const grid = ROOMS[roomKey].grid;
  for (const [cx, cy] of [
    [px - radius, py - radius], [px + radius, py - radius],
    [px - radius, py + radius], [px + radius, py + radius]
  ]) {
    const col = Math.floor(cx / TILE);
    const row = Math.floor(cy / TILE);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS || grid[row][col] === 1) return true;
  }
  return false;
}

function updatePlayer(dt) {
  if (!puzzleModalEl.classList.contains("hidden")) return;
  const move = getMovementVector();

  if (move.active) {
    if (state.hiding) {
      if (state.closetExitRequiresReinput) return;
      tryExitCloset(move.x, move.y, "manual");
      return;
    }

    const step = state.player.speed * 60 * dt;
    const stepX = move.x * step;
    const stepY = move.y * step;
    if (!collidesWall(state.currentRoom, state.player.x + stepX, state.player.y, state.player.radius)) state.player.x += stepX;
    if (!collidesWall(state.currentRoom, state.player.x, state.player.y + stepY, state.player.radius)) state.player.y += stepY;
    state.player.walkFrame += 12 * dt;
    updateHallStepPuzzle();
  } else {
    state.closetExitRequiresReinput = false;
    state.player.walkFrame = 0;
  }
}

/* 謎解きモーダル */
modalCloseBtn.addEventListener("click", () => {
  closePuzzleModalIfOpen();
});

function openPaintingModal() {
  puzzleTitleEl.textContent = "古びた額縁の絵画";
  puzzleDescEl.textContent = "暗闇の中に蒼い紋章と、6つの矢印が浮かび上がっている。";
  puzzleFeedbackEl.textContent = "";
  const arrows = ["↑", "→", "↓", "→", "↑", "←"];
  puzzleBodyEl.innerHTML = `
    <div style="background:#0f172a;border:2px solid #7c3aed;border-radius:10px;padding:14px;text-align:center;">
      <div style="font-size:24px;font-weight:bold;letter-spacing:8px;color:#c4b5fd;margin-bottom:10px;">
        ${arrows.join(" ")}
      </div>
      <div style="font-size:13px;color:#cbd5e1;line-height:1.6;">
        『玄関ホール中央の<strong>紋章</strong>を調べてから、<br>
        示された矢印の順番通りに1歩ずつ歩め』
      </div>
    </div>
  `;
  puzzleModalEl.classList.remove("hidden");
}

function openSafePuzzle() {
  puzzleTitleEl.textContent = "壁の4桁ダイヤル金庫";
  puzzleDescEl.textContent = "4つの数字を合わせて解除ボタンを押してください。";
  puzzleFeedbackEl.textContent = "";
  const digits = [0, 0, 0, 0];
  puzzleBodyEl.innerHTML = `
    <div class="dial-row">${digits.map((_, i) => `
      <div class="dial-box">
        <button class="dial-btn" data-idx="${i}" data-dir="1">▲</button>
        <div class="dial-val" id="dial-${i}">0</div>
        <button class="dial-btn" data-idx="${i}" data-dir="-1">▼</button>
      </div>`).join("")}</div>
    <button class="submit-btn" id="safe-submit">解除する</button>`;
  puzzleBodyEl.querySelectorAll(".dial-btn").forEach(btn => btn.addEventListener("click", () => {
    const i = Number(btn.dataset.idx), d = Number(btn.dataset.dir);
    digits[i] = (digits[i] + d + 10) % 10;
    document.getElementById(`dial-${i}`).textContent = digits[i];
  }));
  document.getElementById("safe-submit").addEventListener("click", () => {
    if (digits.join("") === "0315") {
      state.flags.safeSolved = true;
      puzzleModalEl.classList.add("hidden");
      addItem("torn_score");
      showMessage("金庫が開き、「破れた楽譜」を手に入れた！", () => triggerMonsterChase("study"));
    } else puzzleFeedbackEl.textContent = "番号が違うようだ……。";
  });
  puzzleModalEl.classList.remove("hidden");
}

function openPianoPuzzle() {
  puzzleTitleEl.textContent = "古いグランドピアノ";
  puzzleDescEl.textContent = "鍵盤をタップして正しい旋律を奏でてください。";
  puzzleFeedbackEl.textContent = "";
  const notes = [
    { key: "C", label: "ド" }, { key: "D", label: "レ" }, { key: "E", label: "ミ" },
    { key: "F", label: "ファ" }, { key: "G", label: "ソ" }, { key: "A", label: "ラ" }, { key: "B", label: "シ" }
  ];
  const answer = ["C", "E", "G", "A", "F", "C"];
  let seq = [];
  puzzleBodyEl.innerHTML = `<div class="piano-keys">${notes.map(n => `<div class="piano-key" data-note="${n.key}">${n.label}</div>`).join("")}</div><div id="piano-seq">入力: なし</div>`;
  puzzleBodyEl.querySelectorAll(".piano-key").forEach(k => k.addEventListener("click", () => {
    seq.push(k.dataset.note);
    const map = Object.fromEntries(notes.map(n => [n.key, n.label]));
    document.getElementById("piano-seq").textContent = "入力: " + seq.map(x => map[x]).join(" → ");
    if (seq[seq.length - 1] !== answer[seq.length - 1]) {
      puzzleFeedbackEl.textContent = "不協和音だ……やり直し。";
      seq = [];
      return;
    }
    if (seq.length === answer.length) {
      state.flags.pianoSolved = true;
      state.flags.basementUnlocked = true;
      puzzleModalEl.classList.add("hidden");
      showMessage("地下への鉄格子が開く音がした！");
    }
  }));
  puzzleModalEl.classList.remove("hidden");
}

function openBooksPuzzle() {
  puzzleTitleEl.textContent = "青い蝋燭に照らされた本棚";
  puzzleDescEl.textContent = "4冊の魔導書を正しい順番に押してください。";
  puzzleFeedbackEl.textContent = "";
  const books = [
    { id: "red", name: "真紅の書", mark: "■ 赤", bg: "#ef4444", fg: "#ffffff" },
    { id: "blue", name: "蒼穹の書", mark: "◆ 青", bg: "#3b82f6", fg: "#ffffff" },
    { id: "yellow", name: "黄金の書", mark: "● 黄", bg: "#facc15", fg: "#111827" },
    { id: "green", name: "翠緑の書", mark: "▲ 緑", bg: "#22c55e", fg: "#052e16" }
  ];
  const answer = ["blue", "green", "yellow", "red"];
  let picked = [];
  puzzleBodyEl.innerHTML = `
    <div class="book-order-grid">
      ${books.map(b => `
        <button type="button" class="book-btn" data-id="${b.id}" style="background:${b.bg};color:${b.fg};border:2px solid rgba(255,255,255,0.35);">
          <div>${b.name}</div>
          <small>${b.mark}</small>
        </button>
      `).join("")}
    </div>
    <div id="books-seq" style="margin-top:8px;">選択順: なし</div>
  `;
  const seqEl = document.getElementById("books-seq");
  const nameMap = Object.fromEntries(books.map(b => [b.id, b.name]));
  puzzleBodyEl.querySelectorAll(".book-btn").forEach(btn => btn.addEventListener("click", () => {
    const id = btn.dataset.id;
    if (picked.includes(id)) return;
    picked.push(id);
    btn.style.opacity = "0.45";
    btn.style.outline = "3px solid #ffffff";
    seqEl.textContent = "選択順: " + picked.map((x, idx) => `${idx + 1}.${nameMap[x]}`).join(" → ");
    if (picked.length === 4) {
      if (picked.join(",") === answer.join(",")) {
        state.flags.booksSolved = true;
        puzzleModalEl.classList.add("hidden");
        showMessage("仕掛け本棚が作動した！");
      } else {
        puzzleFeedbackEl.textContent = "順番が違うようだ。";
        picked = [];
        seqEl.textContent = "選択順: なし";
        puzzleBodyEl.querySelectorAll(".book-btn").forEach(b => {
          b.style.opacity = "1";
          b.style.outline = "none";
        });
      }
    }
  }));
  puzzleModalEl.classList.remove("hidden");
}

function openPanelPuzzle() {
  puzzleTitleEl.textContent = "地下の暗号配電盤";
  puzzleDescEl.textContent = "押したマスと上下左右のランプが反転します。\nすべてのランプを青く点灯させてください。";
  puzzleFeedbackEl.textContent = "";

  const initialBoard = [1, 0, 1, 0, 1, 0, 1, 0, 1];
  const puzzleState = state.panelPuzzle;

  const toggle = idx => {
    const r = Math.floor(idx / 3);
    const c = idx % 3;
    for (const [tr, tc] of [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      if (tr >= 0 && tr < 3 && tc >= 0 && tc < 3) {
        const ti = tr * 3 + tc;
        puzzleState.board[ti] = puzzleState.board[ti] ? 0 : 1;
      }
    }
  };

  const renderBoard = () => {
    const litCount = puzzleState.board.filter(Boolean).length;
    puzzleBodyEl.innerHTML = `
      <div class="panel-meta">点灯: ${litCount} / 9 ｜ 操作回数: ${puzzleState.moves}</div>
      <div class="switch-grid">
        ${puzzleState.board.map((v, i) => `<div class="switch-cell ${v ? "on" : ""}" data-idx="${i}"></div>`).join("")}
      </div>
      <div class="panel-actions">
        <button type="button" class="reset-btn" id="panel-reset-btn">盤面をリセット</button>
      </div>
    `;

    puzzleBodyEl.querySelectorAll(".switch-cell").forEach(cell => {
      cell.addEventListener("click", () => {
        const idx = Number(cell.dataset.idx);
        toggle(idx);
        puzzleState.moves += 1;
        puzzleFeedbackEl.textContent = "";
        renderBoard();

        if (puzzleState.board.every(v => v === 1)) {
          state.flags.panelSolved = true;
          puzzleModalEl.classList.add("hidden");
          showMessage("祭壇の封印が解除された！");
        }
      });
    });

    document.getElementById("panel-reset-btn").addEventListener("click", () => {
      puzzleState.board = [...initialBoard];
      puzzleState.moves = 0;
      puzzleFeedbackEl.textContent = "初期状態に戻しました。";
      renderBoard();
    });
  };

  renderBoard();
  puzzleModalEl.classList.remove("hidden");
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const room = ROOMS[state.currentRoom];
  const messageOpen = !msgBoxEl.classList.contains("hidden");

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      ctx.fillStyle = room.grid[r][c] === 1 ? room.wallColor : room.floorColor;
      ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
      ctx.strokeStyle = room.grid[r][c] === 1 ? "#1e293b" : "rgba(255,255,255,0.04)";
      ctx.strokeRect(c * TILE, r * TILE, TILE, TILE);
    }
  }

  if (state.currentRoom === "hall") {
    const ox = HALL_STEP_ORIGIN.col * TILE;
    const oy = HALL_STEP_ORIGIN.row * TILE;
    ctx.fillStyle = state.flags.hallStepSolved
      ? "rgba(16, 185, 129, 0.28)"
      : state.hallStepPuzzle.active
        ? "rgba(139, 92, 246, 0.35)"
        : "rgba(59, 130, 246, 0.24)";
    ctx.fillRect(ox + 3, oy + 3, TILE - 6, TILE - 6);
    ctx.strokeStyle = state.flags.hallStepSolved ? "#34d399" : "#93c5fd";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ox + 3, oy + 3, TILE - 6, TILE - 6);
    ctx.fillStyle = "#dbeafe";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("紋章", ox + TILE / 2, oy + TILE / 2 + 3);
  }

  for (const obj of room.objects) {
    if (obj.hiddenOnCanvas) continue;
    const ox = obj.x * TILE, oy = obj.y * TILE, ow = obj.w * TILE, oh = obj.h * TILE;
    const isHighlighted = !messageOpen && state.nearbyObj && state.nearbyObj.id === obj.id;
    ctx.fillStyle = obj.color;
    ctx.fillRect(ox + 2, oy + 2, ow - 4, oh - 4);
    ctx.strokeStyle = isHighlighted ? "#fde047" : "#e2e8f0";
    ctx.lineWidth = isHighlighted ? 2.5 : 1.5;
    ctx.strokeRect(ox + 2, oy + 2, ow - 4, oh - 4);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(obj.label, ox + ow / 2, oy + oh / 2 + 4);
  }

  if (!state.hiding) drawPlayer(state.player.x, state.player.y, state.player.walkFrame);

  const grad = ctx.createRadialGradient(state.player.x, state.player.y, 95, state.player.x, state.player.y, 380);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(0.75, "rgba(4,8,18,0.5)");
  grad.addColorStop(1, "rgba(2,4,10,0.85)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, ROWS * TILE);

  if (state.monster.active && state.monster.room === state.currentRoom) {
    drawMonster(state.monster.x, state.monster.y);
  }
}

function drawPlayer(x, y, frame) {
  const bob = Math.sin(frame) * 2;
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(x - 9, y - 4 + bob, 18, 16);
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(x, y - 10 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
}

function drawMonster(x, y) {
  const wobble = Math.sin(performance.now() * 0.015) * 3;
  const aura = ctx.createRadialGradient(x, y, 4, x, y, 46);
  aura.addColorStop(0, "rgba(99, 102, 241, 0.85)");
  aura.addColorStop(1, "rgba(79, 70, 229, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(x, y, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#4f46e5";
  ctx.beginPath();
  ctx.arc(x, y - 6 + wobble, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 17, y - 4 + wobble, 34, 25);
  ctx.strokeStyle = "#a5b4fc";
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 17, y - 4 + wobble, 34, 25);

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(x - 7, y - 9 + wobble, 5.5, 0, Math.PI * 2);
  ctx.arc(x + 7, y - 9 + wobble, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#090d16";
  ctx.beginPath();
  ctx.arc(x - 7, y - 9 + wobble, 2.3, 0, Math.PI * 2);
  ctx.arc(x + 7, y - 9 + wobble, 2.3, 0, Math.PI * 2);
  ctx.fill();
}

function formatTime(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}

let lastTime = performance.now();
function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  if (state.screen === "playing") {
    state.elapsedSeconds += dt;
    timerEl.textContent = formatTime(state.elapsedSeconds);

    if (state.hidingExitCooldown > 0) {
      state.hidingExitCooldown = Math.max(0, state.hidingExitCooldown - dt);
    }

    if (state.hiding) {
      state.hidingTimer += dt;
      if (state.hidingTimer >= CLOSET_MAX_HIDE_SEC) {
        tryExitCloset(0, 0, "timeout");
      }
    }

    if (messageTimer > 0 && !msgBoxEl.classList.contains("hidden")) {
      messageTimer -= dt;
      if (messageTimer <= 0) {
        closeMessage();
      }
    }

    updatePlayer(dt);
    updateMonster(dt);
    updateInteractPrompt();
    render();
  }
  requestAnimationFrame(gameLoop);
}

window.addEventListener("blur", () => {
  resetAllInputs();
});

window.addEventListener("contextmenu", e => {
  if (!e.target.closest("input, textarea")) {
    e.preventDefault();
  }
});

document.addEventListener("selectstart", e => {
  if (!e.target.closest("input, textarea")) {
    e.preventDefault();
  }
});

window.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  if (k === "escape") {
    if (!puzzleModalEl.classList.contains("hidden")) {
      e.preventDefault();
      closePuzzleModalIfOpen();
    }
    return;
  }
  state.keys[k] = true;
  if (k === "enter") {
    e.preventDefault();
    triggerInteract();
  }
});
window.addEventListener("keyup", e => { state.keys[e.key.toLowerCase()] = false; });

mobileActionBtn.addEventListener("pointerdown", e => {
  e.preventDefault();
  triggerInteract();
});

// スマホのダブルタップ拡大・ピンチジェスチャ抑止
let lastTouchEndTime = 0;
document.addEventListener("touchend", e => {
  if (state.deviceMode !== "mobile") return;
  const now = performance.now();
  if (now - lastTouchEndTime <= 300) {
    e.preventDefault();
  }
  lastTouchEndTime = now;
}, { passive: false });

document.addEventListener("dblclick", e => {
  if (state.deviceMode === "mobile") {
    e.preventDefault();
  }
}, { passive: false });

["gesturestart", "gesturechange", "gestureend"].forEach(evt => {
  document.addEventListener(evt, e => e.preventDefault(), { passive: false });
});

function startWithMode(mode, controlType = "stick") {
  applyDeviceMode(mode, controlType);
  resetFullGame();
  document.getElementById("title-screen").classList.add("hidden");
  state.screen = "playing";
  showMessage("気がつくと、見知らぬ部屋のベッドの上で倒れていた……。\nいつの間にか閉じ込められている。まずは周囲を調べて手がかりを探そう。");
}

document.getElementById("start-pc-btn").addEventListener("click", () => startWithMode("pc", "dpad"));
document.getElementById("start-mobile-stick-btn").addEventListener("click", () => startWithMode("mobile", "stick"));
document.getElementById("start-mobile-dpad-btn").addEventListener("click", () => startWithMode("mobile", "dpad"));

document.getElementById("retry-btn").addEventListener("click", () => {
  resetFullGame();
  document.getElementById("gameover-screen").classList.add("hidden");
  state.screen = "playing";
  showMessage("またベッドの上で意識が戻った……。\n館の奥に気配を感じる。");
});

document.getElementById("restart-btn").addEventListener("click", () => {
  resetFullGame();
  document.getElementById("clear-screen").classList.add("hidden");
  state.screen = "playing";
});

requestAnimationFrame(gameLoop);