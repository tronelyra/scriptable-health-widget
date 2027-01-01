// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: heart.fill;

/**
 * 健康小组件 · HealthWidget
 * 记录并展示：今日步数 + 每日/昨晚睡眠时长（大号尺寸附带睡眠结构与运动详情）
 *
 * UI 风格参考 Interesting Weather（纸纹质感 / 13 套主题 / 自绘矢量图标 / 离线 WebView 设置页）
 * 仓库：https://github.com/tronelyra/scriptable-health-widget
 *
 * 数据来源（二选一，推荐 A）：
 * A. Health Auto Export：导出 JSON 到 iCloud Drive/Scriptable/health/
 * B. 快捷指令写入 iCloud Drive/Scriptable/health.json：{ steps, sleepHours, date?, distanceKm?, activeEnergy? }
 *
 * 首次使用：在 Scriptable 中运行本脚本（或启动器）打开可视化设置页；添加到桌面小组件后即可展示。
 */

const GITHUB_REPO_URL = "https://github.com/tronelyra/scriptable-health-widget";
const SETTINGS_BASE_FILENAME = "health-widget-settings.json";
const SETTINGS_MODULE_FILENAME = "HealthWidgetSettings.js";
const BRANCH_CANONICAL = "main";

const BACKGROUND_VERSION = "v1";
const WIDGET_CANVAS = {
  small: { w: 360, h: 360 },
  medium: { w: 700, h: 330 },
  large: { w: 700, h: 700 },
};

// 主题色板沿用 Interesting Weather 的 13 套 Pantone 风格配色
const THEMES = [
  { id: "amber", label: "暖阳黄", isDark: false, bgHex: "#FCB200", accent: "#1C130C", textPrimary: "#1C130C", textSecondary: "#8A5E08" },
  { id: "crane", label: "丹顶鹤", isDark: false, bgHex: "#FFFFFF", accent: "#C92A2A", textPrimary: "#18181A", textSecondary: "#686C73" },
  { id: "washi", label: "宣纸墨韵", isDark: false, bgHex: "#F2ECE1", accent: "#B83B28", textPrimary: "#24211E", textSecondary: "#736B60" },
  { id: "gray", label: "极简雾灰", isDark: false, bgHex: "#E3E3E3", accent: "#3D3D3D", textPrimary: "#3D3D3D", textSecondary: "#7C7C7C" },
  { id: "matcha", label: "青岚抹茶", isDark: false, bgHex: "#C7D3BE", accent: "#1D2C1F", textPrimary: "#1D2C1F", textSecondary: "#4D614F" },
  { id: "glacier", label: "北欧冰雾", isDark: false, bgHex: "#CBDCE6", accent: "#152A3B", textPrimary: "#152A3B", textSecondary: "#496578" },
  { id: "sakura", label: "暮樱烟粉", isDark: false, bgHex: "#E5CDD0", accent: "#3A1E28", textPrimary: "#3A1E28", textSecondary: "#78535E" },
  { id: "terracotta", label: "落日陶土", isDark: true, bgHex: "#9C3F29", accent: "#FDE3A0", textPrimary: "#FFF8EE", textSecondary: "#F0C8B6" },
  { id: "burgundy", label: "微醺酒红", isDark: true, bgHex: "#52202B", accent: "#F5C97B", textPrimary: "#FAF2EE", textSecondary: "#BE929B" },
  { id: "espresso", label: "焙茶摩卡", isDark: true, bgHex: "#3B312B", accent: "#F4A950", textPrimary: "#F7F1E8", textSecondary: "#AB9C90" },
  { id: "pine", label: "松烟黛绿", isDark: true, bgHex: "#1E3A30", accent: "#EBD078", textPrimary: "#F2F5F0", textSecondary: "#8AA89B" },
  { id: "blue", label: "深海藏青", isDark: true, bgHex: "#204680", accent: "#F8E060", textPrimary: "#FCFCFC", textSecondary: "#889DBB" },
  { id: "dark", label: "深灰夜色", isDark: true, bgHex: "#2E3238", accent: "#FFC21A", textPrimary: "#F4F6F8", textSecondary: "#8B9098" },
];

const THEME_MAP = {};
for (let i = 0; i < THEMES.length; i++) THEME_MAP[THEMES[i].id] = THEMES[i];

const DEFAULT_SETTINGS = {
  appearanceMode: "system",   // system | light | dark
  lightThemeId: "amber",      // 浅色模式主题
  darkThemeId: "dark",        // 深色模式主题
  stepsGoal: 8000,            // 每日步数目标
  sleepGoalHours: 8,          // 每日睡眠目标（小时）
  enableTexture: true,        // 纸纹质感
  dataFile: "health.json",    // 简单 JSON 文件名
  haeFolder: "health",        // Health Auto Export 文件所在子目录
  tapShortcut: "",            // 可选：点击小组件运行的快捷指令名称
};

const localFm = FileManager.local();

// ───────────────────────── 基础工具 ─────────────────────────

function col(hex, alpha) {
  return new Color(hex, alpha === undefined ? 1 : alpha);
}

function pad2(n) {
  return n < 10 ? "0" + n : "" + n;
}

function numOrNull(v) {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return isNaN(n) ? null : n;
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function parseDate(value) {
  if (value === undefined || value === null) return null;
  if (value instanceof Date) return value;
  const s = String(value).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?\s*(Z|[+-]\d{2}:?\d{2})?$/);
  if (m) {
    if (!m[4] && !m[7]) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0);
    let tz = m[7] || "";
    if (tz && tz !== "Z") tz = tz.length === 5 ? tz.slice(0, 3) + ":" + tz.slice(3) : tz;
    const iso = m[1] + "-" + m[2] + "-" + m[3] + "T" + (m[4] || "00") + ":" + (m[5] || "00") + ":" + (m[6] || "00") + tz;
    const d = new Date(iso);
    return isNaN(d.getTime()) ? null : d;
  }
  const d2 = new Date(s);
  return isNaN(d2.getTime()) ? null : d2;
}

function dateLabel(d) {
  const wd = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  return (d.getMonth() + 1) + "月" + d.getDate() + "日 " + wd[d.getDay()];
}

function timeLabel(ms) {
  const d = new Date(ms);
  return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}

function fmtInt(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function fmtSleep(hours) {
  if (hours === null || hours === undefined || isNaN(hours)) return null;
  const totalMin = Math.round(hours * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  let text = "";
  if (h > 0) text += h + "h";
  if (m > 0) text += pad2(m) + "m";
  if (!text) text = "0h";
  return { text: text, h: h, m: m };
}

function fmtDur(hours) {
  if (hours === null || hours === undefined || isNaN(hours)) return "—";
  const mins = Math.round(hours * 60);
  if (mins <= 0) return "0 分钟";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return m + " 分钟";
  if (m === 0) return h + " 小时";
  return h + " 小时 " + m + " 分";
}

// ───────────────────────── 设置读写 ─────────────────────────

function getRuntimeBranchName() {
  try {
    const b = typeof globalThis.__HEALTH_LAUNCH_BRANCH__ === "string" ? globalThis.__HEALTH_LAUNCH_BRANCH__.trim() : "";
    return b || BRANCH_CANONICAL;
  } catch (_) {
    return BRANCH_CANONICAL;
  }
}

// 分支文件名 sanitize：与 HealthLauncher.js 的 resolveBranchLocalFilename 保持双侧同步。
function resolveSettingsFilename() {
  const branch = getRuntimeBranchName();
  const base = SETTINGS_BASE_FILENAME;
  if (!branch || branch === BRANCH_CANONICAL) return base;
  const safeBranch = branch.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/\.{2,}/g, "_").replace(/^[._]+|[._]+$/g, "") || "branch";
  return base.replace(/\.json$/i, `.${safeBranch}.json`);
}

function getSettingsPath() {
  return localFm.joinPath(localFm.documentsDirectory(), resolveSettingsFilename());
}

function sanitizeSettings(input) {
  const src = input && typeof input === "object" ? input : {};
  const out = {
    appearanceMode: ["system", "light", "dark"].indexOf(src.appearanceMode) >= 0 ? src.appearanceMode : DEFAULT_SETTINGS.appearanceMode,
    lightThemeId: THEME_MAP[src.lightThemeId] ? src.lightThemeId : DEFAULT_SETTINGS.lightThemeId,
    darkThemeId: THEME_MAP[src.darkThemeId] ? src.darkThemeId : DEFAULT_SETTINGS.darkThemeId,
    stepsGoal: DEFAULT_SETTINGS.stepsGoal,
    sleepGoalHours: DEFAULT_SETTINGS.sleepGoalHours,
    enableTexture: src.enableTexture === undefined ? DEFAULT_SETTINGS.enableTexture : Boolean(src.enableTexture),
    dataFile: String(src.dataFile || DEFAULT_SETTINGS.dataFile).replace(/[\\/]/g, "").trim() || DEFAULT_SETTINGS.dataFile,
    haeFolder: String(src.haeFolder || DEFAULT_SETTINGS.haeFolder).replace(/\.\./g, "").replace(/^\/+|\/+$/g, "").trim() || DEFAULT_SETTINGS.haeFolder,
    tapShortcut: String(src.tapShortcut || "").trim(),
  };
  const sg = Math.round(Number(src.stepsGoal));
  if (isFinite(sg) && sg >= 100 && sg <= 200000) out.stepsGoal = sg;
  const sh = Number(src.sleepGoalHours);
  if (isFinite(sh) && sh >= 1 && sh <= 16) out.sleepGoalHours = Math.round(sh * 2) / 2;
  return out;
}

function loadSettings() {
  try {
    const path = getSettingsPath();
    if (!localFm.fileExists(path)) return sanitizeSettings(DEFAULT_SETTINGS);
    const raw = localFm.readString(path);
    if (!raw) return sanitizeSettings(DEFAULT_SETTINGS);
    return sanitizeSettings(JSON.parse(raw));
  } catch (_) {
    return sanitizeSettings(DEFAULT_SETTINGS);
  }
}

function saveSettings(next) {
  const clean = sanitizeSettings(next);
  try {
    localFm.writeString(getSettingsPath(), JSON.stringify(clean, null, 2));
  } catch (_) {}
  return clean;
}

function systemIsDark() {
  try {
    if (typeof Device !== "undefined" && typeof Device.isUsingDarkAppearance === "function") {
      return Boolean(Device.isUsingDarkAppearance());
    }
  } catch (_) {}
  return false;
}

function resolveTheme(settings) {
  const mode = settings.appearanceMode;
  const dark = mode === "dark" || (mode === "system" && systemIsDark());
  const id = dark ? settings.darkThemeId : settings.lightThemeId;
  return THEME_MAP[id] || (dark ? THEME_MAP[DEFAULT_SETTINGS.darkThemeId] : THEME_MAP[DEFAULT_SETTINGS.lightThemeId]);
}

// ───────────────────────── 健康数据加载 ─────────────────────────

async function readICloudText(path) {
  try {
    const fm = FileManager.iCloud();
    if (!fm.fileExists(path)) return null;
    if (typeof fm.isFileDownloaded === "function" && !fm.isFileDownloaded(path) && typeof fm.downloadFileFromiCloud === "function") {
      try { await fm.downloadFileFromiCloud(path); } catch (_) {}
    }
    return fm.readString(path);
  } catch (_) {
    return null;
  }
}

function parseJSONSafe(text) {
  if (!text) return null;
  try { return JSON.parse(text); } catch (_) { return null; }
}

function convertHours(v, units) {
  const u = String(units || "").toLowerCase();
  if (u === "min" || u === "mins" || u === "minute" || u === "minutes") return v / 60;
  if (u === "sec" || u === "s" || u === "second" || u === "seconds") return v / 3600;
  if (u === "ms") return v / 3600000;
  return v;
}

function toKm(v, units) {
  const u = String(units || "").toLowerCase();
  if (u === "mi" || u === "mile" || u === "miles") return v * 1.609344;
  if (u === "m" || u === "meter" || u === "meters") return v / 1000;
  if (u === "ft") return v * 0.0003048;
  return v;
}

function toKcal(v, units) {
  const u = String(units || "").toLowerCase();
  if (u === "kj") return v / 4.184;
  return v;
}

function sleepEntryHours(item, units) {
  const keys = ["totalSleep", "asleep", "totalSleepDuration", "sleepDuration", "value"];
  for (let i = 0; i < keys.length; i++) {
    const v = numOrNull(item[keys[i]]);
    if (v !== null) return convertHours(v, units);
  }
  let sum = 0, any = false;
  const stages = ["deep", "core", "rem"];
  for (let i = 0; i < stages.length; i++) {
    const v = numOrNull(item[stages[i]]);
    if (v !== null) { sum += convertHours(v, units); any = true; }
  }
  return any ? sum : null;
}

function sleepSub(item, key, units) {
  const v = numOrNull(item[key]);
  return v === null ? null : convertHours(v, units);
}

function parseHAE(obj, now) {
  const metrics = obj && obj.data && Array.isArray(obj.data.metrics) ? obj.data.metrics : null;
  if (!metrics) return null;
  const out = {
    steps: null, sleepHours: null, sleepBreakdown: null,
    distanceKm: null, activeEnergy: null, updatedAt: null, source: "Health Auto Export",
  };
  let stepFound = false, distFound = false, energyFound = false;
  const sleepToday = [], sleepRecent = [];

  for (let i = 0; i < metrics.length; i++) {
    const m = metrics[i] || {};
    const name = String(m.name || "").toLowerCase();
    const units = String(m.units || "").toLowerCase();
    const arr = Array.isArray(m.data) ? m.data : [];
    if (name === "step_count" || name === "steps") {
      for (let j = 0; j < arr.length; j++) {
        const item = arr[j] || {};
        const d = parseDate(item.date || item.startDate);
        if (!d || !isSameDay(d, now)) continue;
        const q = numOrNull(item.qty !== undefined ? item.qty : item.value);
        if (q !== null) { out.steps = (out.steps || 0) + q; stepFound = true; }
      }
    } else if (name === "walking_running_distance" || name === "walking_distance" || name === "distance") {
      for (let j = 0; j < arr.length; j++) {
        const item = arr[j] || {};
        const d = parseDate(item.date || item.startDate);
        if (!d || !isSameDay(d, now)) continue;
        const q = numOrNull(item.qty !== undefined ? item.qty : item.value);
        if (q !== null) { out.distanceKm = (out.distanceKm || 0) + toKm(q, units); distFound = true; }
      }
    } else if (name === "active_energy" || name === "active_energy_burned") {
      for (let j = 0; j < arr.length; j++) {
        const item = arr[j] || {};
        const d = parseDate(item.date || item.startDate);
        if (!d || !isSameDay(d, now)) continue;
        const q = numOrNull(item.qty !== undefined ? item.qty : item.value);
        if (q !== null) { out.activeEnergy = (out.activeEnergy || 0) + toKcal(q, units); energyFound = true; }
      }
    } else if (name === "sleep_analysis" || name === "sleep") {
      for (let j = 0; j < arr.length; j++) {
        const item = arr[j] || {};
        const end = parseDate(item.sleepEnd) || parseDate(item.date);
        if (!end) continue;
        if (end.getTime() > now.getTime() + 5 * 60000) continue;
        const hours = sleepEntryHours(item, units);
        if (hours === null) continue;
        const entry = { end: end, hours: hours, item: item, units: units };
        if (isSameDay(end, now)) sleepToday.push(entry);
        else if (now.getTime() - end.getTime() <= 30 * 3600 * 1000) sleepRecent.push(entry);
      }
    }
  }

  let chosen = sleepToday;
  if (!chosen.length && sleepRecent.length) {
    sleepRecent.sort(function (a, b) { return b.end.getTime() - a.end.getTime(); });
    chosen = [sleepRecent[0]];
  }
  if (chosen.length) {
    let total = 0;
    const bd = { deep: null, core: null, rem: null, awake: null };
    for (let i = 0; i < chosen.length; i++) {
      total += chosen[i].hours;
      const keys = ["deep", "core", "rem", "awake"];
      for (let k = 0; k < keys.length; k++) {
        const v = sleepSub(chosen[i].item, keys[k], chosen[i].units);
        if (v !== null) bd[keys[k]] = (bd[keys[k]] || 0) + v;
      }
    }
    out.sleepHours = total;
    if (bd.deep !== null || bd.core !== null || bd.rem !== null) out.sleepBreakdown = bd;
  }

  if (!stepFound) out.steps = null;
  if (!distFound) out.distanceKm = null;
  if (!energyFound) out.activeEnergy = null;
  if (out.steps === null && out.sleepHours === null && out.distanceKm === null && out.activeEnergy === null) return null;
  return out;
}

function parseSimple(obj, now) {
  if (!obj || typeof obj !== "object") return null;
  if (obj.date) {
    const d = parseDate(obj.date);
    if (d && !isSameDay(d, now)) return null;
  }
  function pick(keys) {
    for (let i = 0; i < keys.length; i++) {
      const n = numOrNull(obj[keys[i]]);
      if (n !== null) return n;
    }
    return null;
  }
  const steps = pick(["steps", "stepCount", "step_count"]);
  const sleepHours = pick(["sleepHours", "sleep_hours", "sleep", "totalSleep", "total_sleep"]);
  const distanceKm = pick(["distanceKm", "distance_km", "distance"]);
  const activeEnergy = pick(["activeEnergy", "active_energy", "calories", "energy"]);
  let breakdown = null;
  if (obj.sleepBreakdown && typeof obj.sleepBreakdown === "object") {
    breakdown = {
      deep: numOrNull(obj.sleepBreakdown.deep),
      core: numOrNull(obj.sleepBreakdown.core),
      rem: numOrNull(obj.sleepBreakdown.rem),
      awake: numOrNull(obj.sleepBreakdown.awake),
    };
    if (breakdown.deep === null && breakdown.core === null && breakdown.rem === null) breakdown = null;
  }
  if (steps === null && sleepHours === null && distanceKm === null && activeEnergy === null) return null;
  return {
    steps: steps, sleepHours: sleepHours, sleepBreakdown: breakdown,
    distanceKm: distanceKm, activeEnergy: activeEnergy,
    updatedAt: null, source: "快捷指令",
  };
}

function mergeHealthData(target, src) {
  if (!src) return;
  if (src.steps !== null && target.steps === null) target.steps = src.steps;
  if (src.sleepHours !== null && target.sleepHours === null) {
    target.sleepHours = src.sleepHours;
    target.sleepBreakdown = src.sleepBreakdown;
  }
  if (src.distanceKm !== null && target.distanceKm === null) target.distanceKm = src.distanceKm;
  if (src.activeEnergy !== null && target.activeEnergy === null) target.activeEnergy = src.activeEnergy;
  if (src.updatedAt && (!target.updatedAt || src.updatedAt > target.updatedAt)) target.updatedAt = src.updatedAt;
  if (src.source && !target.source) target.source = src.source;
  if (src.steps !== null || src.sleepHours !== null) target.sources[src.source] = true;
}

async function loadHealthData(settings) {
  const cfg = settings || loadSettings();
  const now = new Date();
  let fm = null;
  try {
    fm = FileManager.iCloud();
    if (!fm || typeof fm.documentsDirectory !== "function") fm = FileManager.local();
  } catch (_) {
    fm = FileManager.local();
  }
  const docs = fm.documentsDirectory();
  const result = {
    steps: null, sleepHours: null, sleepBreakdown: null,
    distanceKm: null, activeEnergy: null,
    updatedAt: null, source: "", sources: {}, hasData: false,
    meta: { haeFiles: 0, simpleFound: false },
  };

  const haeDirs = [
    fm.joinPath(docs, cfg.haeFolder),
    docs,
    fm.joinPath(docs, "Health Auto Export"),
    fm.joinPath(fm.joinPath(docs, ".."), "Health Auto Export"),
    fm.joinPath(fm.joinPath(docs, ".."), cfg.haeFolder),
  ];
  const seen = {};
  const files = [];
  const pattern = /^HealthAutoExport.*\.json$/i;
  for (let i = 0; i < haeDirs.length; i++) {
    const dir = haeDirs[i];
    let names = [];
    try {
      if (fm.fileExists(dir) && fm.isDirectory(dir)) names = fm.listContents(dir);
    } catch (_) {}
    for (let j = 0; j < names.length; j++) {
      const name = names[j];
      if (!pattern.test(name)) continue;
      const p = fm.joinPath(dir, name);
      if (seen[p]) continue;
      seen[p] = true;
      let mt = 0;
      try { const d = fm.modificationDate(p); if (d) mt = d.getTime(); } catch (_) {}
      files.push({ path: p, mtime: mt, name: name });
    }
  }
  result.meta.haeFiles = files.length;
  files.sort(function (a, b) {
    if (b.mtime !== a.mtime) return b.mtime - a.mtime;
    return a.name < b.name ? 1 : a.name > b.name ? -1 : 0;
  });
  for (let i = 0; i < Math.min(files.length, 6); i++) {
    const text = await readICloudText(files[i].path);
    if (!text) continue;
    const parsed = parseHAE(parseJSONSafe(text), now);
    if (parsed) {
      if (!parsed.updatedAt) parsed.updatedAt = files[i].mtime || null;
      mergeHealthData(result, parsed);
      if (result.steps !== null && result.sleepHours !== null) break;
    }
  }

  const simpleDirs = [docs, fm.joinPath(docs, cfg.haeFolder), fm.joinPath(docs, "data")];
  for (let i = 0; i < simpleDirs.length; i++) {
    const p = fm.joinPath(simpleDirs[i], cfg.dataFile);
    const text = await readICloudText(p);
    if (!text) continue;
    const parsed = parseSimple(parseJSONSafe(text), now);
    if (parsed) {
      result.meta.simpleFound = true;
      if (!parsed.updatedAt) {
        try { const d = fm.modificationDate(p); if (d) parsed.updatedAt = d.getTime(); } catch (_) {}
      }
      mergeHealthData(result, parsed);
      break;
    }
  }

  const names = Object.keys(result.sources);
  result.source = names.join(" + ");
  result.hasData = result.steps !== null || result.sleepHours !== null;
  if (!result.updatedAt) result.updatedAt = Date.now();
  return result;
}

// ───────────────────────── 绘制基础 ─────────────────────────

function drawText(ctx, text, x, y, w, h, font, color, align) {
  ctx.setFont(font);
  ctx.setTextColor(color);
  if (align === "center") ctx.setTextAlignedCenter();
  else if (align === "right") ctx.setTextAlignedRight();
  else ctx.setTextAlignedLeft();
  ctx.drawTextInRect(String(text), new Rect(x, y, w, h));
}

function drawRoundRect(ctx, x, y, w, h, r, color) {
  const p = new Path();
  const rr = Math.min(r, w / 2, h / 2);
  p.addRoundedRect(new Rect(x, y, w, h), rr, rr);
  ctx.addPath(p);
  ctx.setFillColor(color);
  ctx.fillPath();
}

function drawCircle(ctx, cx, cy, r, color) {
  ctx.setFillColor(color);
  ctx.fillEllipse(new Rect(cx - r, cy - r, r * 2, r * 2));
}

function drawEllipse(ctx, cx, cy, rx, ry, color) {
  ctx.setFillColor(color);
  ctx.fillEllipse(new Rect(cx - rx, cy - ry, rx * 2, ry * 2));
}

// 双足印矢量图标
function drawFootprints(ctx, cx, cy, size, color) {
  function drawFoot(fx, fy, s, flip) {
    drawEllipse(ctx, fx, fy - 0.08 * s, 0.145 * s, 0.195 * s, color);
    drawEllipse(ctx, fx, fy + 0.205 * s, 0.095 * s, 0.105 * s, color);
    const radii = [0.060, 0.050, 0.044, 0.038, 0.032];
    for (let i = 0; i < 5; i++) {
      const dx = flip * (0.105 - i * 0.058) * s;
      const dy = (-0.345 + i * 0.027) * s;
      drawEllipse(ctx, fx + dx, fy + dy, radii[i] * s, radii[i] * 1.25 * s, color);
    }
  }
  const s = size;
  drawFoot(cx - 0.13 * s, cy - 0.01 * s, s * 0.86, 1);
  drawFoot(cx + 0.14 * s, cy + 0.05 * s, s * 0.86, -1);
}

// 弯月矢量图标
function drawMoon(ctx, cx, cy, size, color, maskColor) {
  const r = size * 0.42;
  drawCircle(ctx, cx, cy, r, color);
  drawCircle(ctx, cx + r * 0.42, cy - r * 0.12, r * 0.86, maskColor);
  drawCircle(ctx, cx + r * 0.62, cy - r * 0.46, size * 0.030, color);
  drawCircle(ctx, cx + r * 0.86, cy - r * 0.10, size * 0.020, color);
}

function drawProgressBar(ctx, x, y, w, h, progress, trackColor, fillColor) {
  drawRoundRect(ctx, x, y, w, h, h / 2, trackColor);
  const p = Math.max(0, Math.min(1, progress || 0));
  if (p > 0.001) {
    const fw = Math.max(h, w * p);
    drawRoundRect(ctx, x, y, Math.min(w, fw), h, h / 2, fillColor);
  }
}

function drawMetricIcon(ctx, kind, cx, cy, size, theme, bgColor) {
  if (kind === "steps") drawFootprints(ctx, cx, cy, size, col(theme.accent));
  else drawMoon(ctx, cx, cy, size, col(theme.accent), bgColor);
}

// ───────────────────────── 纸纹背景（带缓存） ─────────────────────────

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function drawPaperTexture(ctx, W, H, theme) {
  const rnd = mulberry32(hashString(theme.id + "-paper-" + W + "x" + H));
  const isDark = Boolean(theme.isDark);
  const dotCount = Math.round((W * H) / 150);
  for (let i = 0; i < dotCount; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 0.35 + rnd() * 0.85;
    const light = rnd() > 0.5;
    const alpha = light ? (isDark ? 0.030 : 0.045) : (isDark ? 0.060 : 0.028);
    ctx.setFillColor(light ? col("#FFFFFF", alpha) : col("#000000", alpha));
    ctx.fillEllipse(new Rect(x - r, y - r, r * 2, r * 2));
  }
  // 细微纸纤维短线
  const fiberCount = Math.round((W * H) / 4200);
  for (let i = 0; i < fiberCount; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const len = 4 + rnd() * 9;
    const thick = 0.6 + rnd() * 0.6;
    ctx.setFillColor(rnd() > 0.45 ? col("#FFFFFF", isDark ? 0.030 : 0.050) : col("#000000", isDark ? 0.050 : 0.022));
    ctx.fillRect(new Rect(x, y, len, thick));
  }
  // 柔和暗角
  const band = Math.round(Math.min(W, H) * 0.10);
  for (let i = 0; i < band; i++) {
    const a = 0.012 * (1 - i / band);
    ctx.setFillColor(col(isDark ? "#000000" : "#3B2A10", a));
    ctx.fillRect(new Rect(0, i, W, 1));
    ctx.fillRect(new Rect(0, H - 1 - i, W, 1));
  }
}

function getBackgroundImage(theme, enableTexture, W, H) {
  const filename = `health-widget-bg-${BACKGROUND_VERSION}-${theme.id}-${enableTexture ? "tex" : "flat"}-${W}x${H}.png`;
  const cachePath = localFm.joinPath(localFm.documentsDirectory(), filename);
  try {
    if (localFm.fileExists(cachePath)) {
      const cached = localFm.readImage(cachePath);
      if (cached) return cached;
    }
  } catch (_) {}

  const ctx = new DrawContext();
  ctx.size = new Size(W, H);
  ctx.opaque = true;
  ctx.respectScreenScale = true;
  ctx.setFillColor(col(theme.bgHex));
  ctx.fillRect(new Rect(0, 0, W, H));
  if (enableTexture) drawPaperTexture(ctx, W, H, theme);
  const img = ctx.getImage();
  try { localFm.writeImage(cachePath, img); } catch (_) {}
  return img;
}

// ───────────────────────── 视图数据与布局 ─────────────────────────

function buildViewData(data, settings) {
  const steps = data.steps;
  const sleep = data.sleepHours;
  const bd = data.sleepBreakdown || {};
  const stepsGoal = settings.stepsGoal;
  const sleepGoal = settings.sleepGoalHours;

  const stepsOpt = {
    kind: "steps",
    title: "步数",
    hasValue: steps !== null,
    value: steps !== null ? fmtInt(steps) : "—",
    progress: steps !== null ? steps / stepsGoal : 0,
    pctText: steps !== null ? Math.round(steps / stepsGoal * 100) + "%" : "—",
    goalText: "目标 " + fmtInt(stepsGoal) + " 步",
    statusText: steps === null ? "等待同步数据" : (steps >= stepsGoal ? "已达成今日目标" : "还差 " + fmtInt(stepsGoal - steps) + " 步"),
  };
  stepsOpt.compactText = stepsOpt.goalText + " · " + stepsOpt.statusText;
  const stepExtras = [];
  if (data.distanceKm !== null && data.distanceKm !== undefined) stepExtras.push("步行距离 " + data.distanceKm.toFixed(2) + " km");
  if (data.activeEnergy !== null && data.activeEnergy !== undefined) stepExtras.push("活动能量 " + fmtInt(data.activeEnergy) + " kcal");
  stepsOpt.detailText = stepExtras.length ? stepExtras.join(" · ") : "步数由健康数据自动同步";

  const sleepFmt = fmtSleep(sleep);
  let sleepStatus = "等待同步数据";
  if (bd.deep !== null && bd.deep !== undefined) sleepStatus = "深睡 " + fmtSleep(bd.deep).text;
  else if (sleep !== null) sleepStatus = sleep >= sleepGoal ? "已达成睡眠目标" : "还差 " + fmtSleep(sleepGoal - sleep).text;

  const sleepOpt = {
    kind: "sleep",
    title: "睡眠",
    hasValue: sleep !== null,
    value: sleepFmt ? sleepFmt.text : "—",
    progress: sleep !== null ? sleep / sleepGoal : 0,
    pctText: sleep !== null ? Math.round(sleep / sleepGoal * 100) + "%" : "—",
    goalText: "目标 " + sleepGoal + " 小时",
    statusText: sleepStatus,
  };
  sleepOpt.compactText = sleepOpt.goalText + " · " + sleepOpt.statusText;
  const stageParts = [];
  if (bd.deep !== null && bd.deep !== undefined) stageParts.push("深睡 " + fmtDur(bd.deep));
  if (bd.core !== null && bd.core !== undefined) stageParts.push("核心睡眠 " + fmtDur(bd.core));
  if (bd.rem !== null && bd.rem !== undefined) stageParts.push("快速眼动 " + fmtDur(bd.rem));
  sleepOpt.detailText = stageParts.length ? stageParts.join(" · ") : "睡眠时长统计自昨晚至今日";

  return { stepsOpt: stepsOpt, sleepOpt: sleepOpt, bd: bd };
}

function drawHeader(ctx, W, theme, small) {
  const accent = col(theme.accent);
  const primary = col(theme.textPrimary);
  const secondary = col(theme.textSecondary);
  if (small) {
    drawCircle(ctx, 32, 34, 4, accent);
    drawText(ctx, "今日健康", 43, 19, 200, 32, Font.boldSystemFont(19), primary, "left");
    drawText(ctx, dateLabel(new Date()), W - 24 - 150, 22, 150, 26, Font.mediumSystemFont(12.5), secondary, "right");
  } else {
    drawCircle(ctx, 39, 38, 4.5, accent);
    drawText(ctx, "今日健康", 51, 19, 260, 38, Font.boldSystemFont(20), primary, "left");
    drawText(ctx, dateLabel(new Date()), W - 24 - 250, 22, 250, 32, Font.mediumSystemFont(15), secondary, "right");
  }
}

function newCanvas(W, H) {
  const ctx = new DrawContext();
  ctx.size = new Size(W, H);
  ctx.opaque = true;
  ctx.respectScreenScale = true;
  return ctx;
}

function paintBackground(ctx, W, H, theme, settings) {
  const bg = getBackgroundImage(theme, settings.enableTexture, W, H);
  ctx.drawImageInRect(bg, new Rect(0, 0, W, H));
}

function renderSmall(theme, settings, data) {
  const W = WIDGET_CANVAS.small.w, H = WIDGET_CANVAS.small.h;
  const ctx = newCanvas(W, H);
  paintBackground(ctx, W, H, theme, settings);
  drawHeader(ctx, W, theme, true);
  const v = buildViewData(data, settings);
  const primary = col(theme.textPrimary);
  const secondary = col(theme.textSecondary);
  const track = col(theme.textPrimary, 0.12);
  const accent = col(theme.accent);
  const mask = col(theme.bgHex);

  // 步数行
  drawMetricIcon(ctx, "steps", 56, 104, 42, theme, mask);
  drawText(ctx, v.stepsOpt.title, 88, 66, 220, 24, Font.semiboldSystemFont(15), secondary, "left");
  drawText(ctx, v.stepsOpt.value, 85, 84, 240, 58, Font.boldSystemFont(42), primary, "left");
  drawProgressBar(ctx, 24, 150, 312, 10, v.stepsOpt.progress, track, accent);
  drawText(ctx, v.stepsOpt.compactText, 24, 167, 248, 24, Font.regularSystemFont(12.5), secondary, "left");
  drawText(ctx, v.stepsOpt.pctText, 276, 166, 60, 24, Font.semiboldSystemFont(13), accent, "right");

  ctx.setFillColor(col(theme.textPrimary, 0.10));
  ctx.fillRect(new Rect(24, 200, 312, 1.5));

  // 睡眠行
  drawMetricIcon(ctx, "sleep", 56, 250, 42, theme, mask);
  drawText(ctx, v.sleepOpt.title, 88, 212, 220, 24, Font.semiboldSystemFont(15), secondary, "left");
  drawText(ctx, v.sleepOpt.value, 85, 230, 240, 56, Font.boldSystemFont(36), primary, "left");
  drawProgressBar(ctx, 24, 298, 312, 10, v.sleepOpt.progress, track, accent);
  drawText(ctx, v.sleepOpt.compactText, 24, 315, 248, 24, Font.regularSystemFont(12.5), secondary, "left");
  drawText(ctx, v.sleepOpt.pctText, 276, 314, 60, 24, Font.semiboldSystemFont(13), accent, "right");
  return ctx.getImage();
}

function drawMediumColumn(ctx, x, colW, kind, opt, valSize, theme) {
  const primary = col(theme.textPrimary);
  const secondary = col(theme.textSecondary);
  const accent = col(theme.accent);
  const track = col(theme.textPrimary, 0.12);
  const mask = col(theme.bgHex);

  drawMetricIcon(ctx, kind, x + 24, 108, 42, theme, mask);
  drawText(ctx, opt.title, x + 60, 91, 230, 28, Font.semiboldSystemFont(17), secondary, "left");
  drawText(ctx, opt.value, x - 2, 118, colW + 8, 82, Font.boldSystemFont(valSize), primary, "left");
  if (kind === "steps" && opt.hasValue) {
    const estW = opt.value.length * valSize * 0.60;
    drawText(ctx, "步", x - 2 + estW + 8, 160, 48, 28, Font.mediumSystemFont(17), secondary, "left");
  }
  drawProgressBar(ctx, x, 220, colW, 12, opt.progress, track, accent);
  drawText(ctx, opt.compactText, x, 241, 224, 26, Font.regularSystemFont(13.5), secondary, "left");
  drawText(ctx, opt.pctText, x + 206, 240, 90, 26, Font.semiboldSystemFont(14), accent, "right");
}

function renderMedium(theme, settings, data) {
  const W = WIDGET_CANVAS.medium.w, H = WIDGET_CANVAS.medium.h;
  const ctx = newCanvas(W, H);
  paintBackground(ctx, W, H, theme, settings);
  drawHeader(ctx, W, theme, false);
  const v = buildViewData(data, settings);

  ctx.setFillColor(col(theme.textPrimary, 0.10));
  ctx.fillRect(new Rect(350, 76, 1.5, 192));

  drawMediumColumn(ctx, 32, 296, "steps", v.stepsOpt, 62, theme);
  drawMediumColumn(ctx, 372, 296, "sleep", v.sleepOpt, 54, theme);
  return ctx.getImage();
}

function drawLargeSection(ctx, W, kind, opt, geo, theme) {
  const primary = col(theme.textPrimary);
  const secondary = col(theme.textSecondary);
  const accent = col(theme.accent);
  const track = col(theme.textPrimary, 0.12);
  const mask = col(theme.bgHex);
  const top = geo.top;

  drawMetricIcon(ctx, kind, 86, top + 62, 60, theme, mask);
  drawText(ctx, opt.title, 140, top - 4, 300, 32, Font.semiboldSystemFont(20), secondary, "left");
  drawText(ctx, opt.value, 136, top + 24, 520, 100, Font.boldSystemFont(geo.valueSize), primary, "left");
  if (kind === "steps" && opt.hasValue) {
    const estW = opt.value.length * geo.valueSize * 0.60;
    drawText(ctx, "步", 136 + estW + 10, top + 62, 60, 32, Font.mediumSystemFont(20), secondary, "left");
  }
  drawText(ctx, opt.pctText, 440, top + 34, 228, 58, Font.boldSystemFont(42), accent, "right");
  drawText(ctx, "完成度", 480, top + 88, 188, 26, Font.regularSystemFont(14), secondary, "right");

  drawProgressBar(ctx, 40, geo.barY, 620, 14, opt.progress, track, accent);
  drawText(ctx, opt.goalText, 40, geo.barY + 22, 300, 28, Font.regularSystemFont(15), secondary, "left");
  drawText(ctx, opt.statusText, 368, geo.barY + 21, 300, 28, Font.semiboldSystemFont(15), accent, "right");
  drawText(ctx, opt.detailText, 40, geo.barY + 50, 620, 26, Font.regularSystemFont(14), secondary, "left");
}

function renderLarge(theme, settings, data) {
  const W = WIDGET_CANVAS.large.w, H = WIDGET_CANVAS.large.h;
  const ctx = newCanvas(W, H);
  paintBackground(ctx, W, H, theme, settings);
  drawHeader(ctx, W, theme, false);
  const v = buildViewData(data, settings);
  const primary = col(theme.textPrimary);
  const secondary = col(theme.textSecondary);
  const accent = col(theme.accent);
  const pillFill = col(theme.textPrimary, theme.isDark ? 0.10 : 0.07);

  drawLargeSection(ctx, W, "steps", v.stepsOpt, { top: 86, valueSize: 78, barY: 218 }, theme);

  ctx.setFillColor(col(theme.textPrimary, 0.10));
  ctx.fillRect(new Rect(40, 310, 620, 1.5));

  drawLargeSection(ctx, W, "sleep", v.sleepOpt, { top: 334, valueSize: 68, barY: 466 }, theme);

  // 底部三枚胶囊信息
  const pills = [
    ["步行距离", data.distanceKm !== null && data.distanceKm !== undefined ? data.distanceKm.toFixed(2) + " km" : "—"],
    ["活动能量", data.activeEnergy !== null && data.activeEnergy !== undefined ? fmtInt(data.activeEnergy) + " kcal" : "—"],
    ["深睡时长", v.bd.deep !== null && v.bd.deep !== undefined ? fmtSleep(v.bd.deep).text : "—"],
  ];
  const pillX = 40, pillY = 566, pillH = 76, gap = 12;
  const pillW = (620 - gap * 2) / 3;
  for (let i = 0; i < pills.length; i++) {
    const px = pillX + i * (pillW + gap);
    drawRoundRect(ctx, px, pillY, pillW, pillH, 20, pillFill);
    drawCircle(ctx, px + 22, pillY + 22, 3.2, accent);
    drawText(ctx, pills[i][0], px + 32, pillY + 9, pillW - 44, 24, Font.regularSystemFont(14), secondary, "left");
    drawText(ctx, pills[i][1], px + 20, pillY + 33, pillW - 36, 34, Font.semiboldSystemFont(21), primary, "left");
  }

  // 页脚
  drawText(ctx, "更新于 " + timeLabel(data.updatedAt) + " · 来源 " + (data.source || "—"), 40, 658, 430, 26, Font.regularSystemFont(13), secondary, "left");
  drawText(ctx, "主题 · " + theme.label, 468, 658, 200, 26, Font.regularSystemFont(13), secondary, "right");
  return ctx.getImage();
}

function renderEmpty(size, theme, settings) {
  const dims = WIDGET_CANVAS[size] || WIDGET_CANVAS.medium;
  const W = dims.w, H = dims.h;
  const ctx = newCanvas(W, H);
  paintBackground(ctx, W, H, theme, settings);
  const small = size === "small";
  drawHeader(ctx, W, theme, small);
  const primary = col(theme.textPrimary);
  const secondary = col(theme.textSecondary);
  const accent = col(theme.accent);
  const mask = col(theme.bgHex);

  if (small) {
    drawFootprints(ctx, 180, 92, 34, accent);
    drawText(ctx, "暂无健康数据", 20, 124, W - 40, 38, Font.boldSystemFont(22), primary, "center");
    drawText(ctx, "请先同步步数与睡眠数据", 20, 172, W - 40, 28, Font.regularSystemFont(14), secondary, "center");
    drawText(ctx, "点按小组件或运行脚本", 20, 200, W - 40, 28, Font.regularSystemFont(14), secondary, "center");
    drawText(ctx, "配置主题、目标与数据源", 20, 228, W - 40, 28, Font.regularSystemFont(14), accent, "center");
  } else {
    const cy = size === "large" ? 300 : H / 2;
    drawText(ctx, "还没有今日健康数据", 40, cy - 96, W - 80, 48, Font.boldSystemFont(size === "large" ? 30 : 26), primary, "center");
    drawText(ctx, "① Health Auto Export 导出 JSON 到 iCloud Drive/Scriptable/health/", 40, cy - 30, W - 80, 32, Font.regularSystemFont(15), secondary, "center");
    drawText(ctx, "② 或用快捷指令写入 iCloud Drive/Scriptable/health.json", 40, cy + 4, W - 80, 32, Font.regularSystemFont(15), secondary, "center");
    drawText(ctx, "在 Scriptable 中运行本脚本，可打开主题、目标与数据源设置页", 40, cy + 56, W - 80, 30, Font.regularSystemFont(15), accent, "center");
  }
  return ctx.getImage();
}

function renderWidgetImage(size, data, settings) {
  const theme = resolveTheme(settings);
  if (!data || !data.hasData) return renderEmpty(size, theme, settings);
  if (size === "small") return renderSmall(theme, settings, data);
  if (size === "large") return renderLarge(theme, settings, data);
  return renderMedium(theme, settings, data);
}

// ───────────────────────── 设置模块加载与入口 ─────────────────────────

function evaluateCommonJs(code) {
  const mod = { exports: {} };
  const fn = new Function("module", "exports", code);
  fn(mod, mod.exports);
  return mod.exports;
}

async function loadSettingsModule() {
  const names = [];
  const injected = typeof globalThis.__HEALTH_SETTINGS_FILENAME__ === "string" ? globalThis.__HEALTH_SETTINGS_FILENAME__.trim() : "";
  if (injected) names.push(injected);
  if (names.indexOf(SETTINGS_MODULE_FILENAME) < 0) names.push(SETTINGS_MODULE_FILENAME);

  // Tier 1: 启动器同步到本地沙箱的模块
  for (let i = 0; i < names.length; i++) {
    try {
      const p = localFm.joinPath(localFm.documentsDirectory(), names[i]);
      if (localFm.fileExists(p)) {
        const mod = evaluateCommonJs(localFm.readString(p));
        if (mod && typeof mod.presentSettings === "function") return mod;
      }
    } catch (_) {}
  }
  // Tier 2: Scriptable 文稿目录中的模块（手工导入场景）
  try {
    const ic = FileManager.iCloud();
    const icDocs = ic.documentsDirectory();
    for (let i = 0; i < names.length; i++) {
      const p = ic.joinPath(icDocs, names[i]);
      if (ic.fileExists(p)) {
        try {
          if (typeof ic.isFileDownloaded === "function" && !ic.isFileDownloaded(p) && typeof ic.downloadFileFromiCloud === "function") {
            await ic.downloadFileFromiCloud(p);
          }
        } catch (_) {}
        const mod = evaluateCommonJs(ic.readString(p));
        if (mod && typeof mod.presentSettings === "function") return mod;
      }
    }
  } catch (_) {}
  // Tier 3: importModule 兜底
  if (typeof importModule === "function") {
    for (let i = 0; i < names.length; i++) {
      try {
        const mod = importModule(names[i].replace(/\.js$/i, ""));
        if (mod && typeof mod.presentSettings === "function") return mod;
      } catch (_) {}
    }
  }
  throw new Error("未找到设置模块 " + SETTINGS_MODULE_FILENAME + "，请先在 Scriptable 中运行 HealthLauncher.js 完成同步");
}

async function presentFallbackNotice(error) {
  try {
    const a = new Alert();
    a.title = "设置模块未就绪";
    a.message = "无法打开图形化设置页：\n" + String((error && error.message) || error) + "\n\n小组件仍会使用默认/已有设置正常显示。";
    a.addAction("知道了");
    await a.presentAlert();
  } catch (_) {}
}

async function runAppMode(settings) {
  const ctx = {
    settings: settings,
    defaults: sanitizeSettings(DEFAULT_SETTINGS),
    themes: THEMES.map(function (t) { return Object.assign({}, t); }),
    systemDark: systemIsDark(),
    snapshot: null,
    saved: false,
    sanitizeSettings: sanitizeSettings,
    saveSettings: function (next) {
      const clean = saveSettings(next);
      ctx.settings = clean;
      ctx.saved = true;
      return clean;
    },
    reloadHealthData: async function () {
      ctx.snapshot = await loadHealthData(ctx.settings);
      return ctx.snapshot;
    },
  };
  try { ctx.snapshot = await loadHealthData(settings); } catch (_) {}

  let mod = null;
  try {
    mod = await loadSettingsModule();
  } catch (e) {
    await presentFallbackNotice(e);
    return;
  }
  try {
    await mod.presentSettings(ctx);
  } catch (e) {
    console.error("[HealthWidget] settings failed:", e);
    await presentFallbackNotice(e);
    return;
  }
  // 设置页关闭后，展示一张原生小组件预览（与天气小组件一致的“所见即所得”体验）
  try {
    const latest = loadSettings();
    const data = await reloadDataWithSettings(latest);
    const preview = buildWidgetObject("medium", data, latest);
    if (typeof preview.presentMedium === "function") await preview.presentMedium();
  } catch (e) {
    console.error("[HealthWidget] preview failed:", e);
  }
}

async function reloadDataWithSettings(settings) {
  return await loadHealthData(settings);
}

function buildWidgetObject(size, data, settings) {
  const widget = new ListWidget();
  widget.backgroundImage = renderWidgetImage(size, data, settings);
  try { widget.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000); } catch (_) {}
  if (settings.tapShortcut) {
    widget.url = "shortcuts://run-shortcut?name=" + encodeURIComponent(settings.tapShortcut);
  }
  return widget;
}

function buildFatalWidget(err) {
  const widget = new ListWidget();
  widget.backgroundColor = new Color("#2E3238");
  const title = widget.addText("健康小组件暂时不可用");
  title.textColor = new Color("#FFFFFF");
  title.font = Font.boldSystemFont(15);
  const detail = widget.addText(String((err && err.message) || err || "未知错误").slice(0, 140));
  detail.textColor = new Color("#B8BDC6");
  detail.font = Font.regularSystemFont(11);
  return widget;
}

function normalizeWidgetFamily(family) {
  if (family === "small" || family === "large" || family === "medium") return family;
  return "medium";
}

async function main() {
  const settings = loadSettings();
  if (typeof config !== "undefined" && !config.runsInWidget) {
    await runAppMode(settings);
    try { Script.complete(); } catch (_) {}
    return;
  }
  const family = typeof config !== "undefined" ? config.widgetFamily : "medium";
  const size = normalizeWidgetFamily(family);
  const data = await loadHealthData(settings);
  const widget = buildWidgetObject(size, data, settings);
  Script.setWidget(widget);
  try { Script.complete(); } catch (_) {}
}

function shouldAutoRunScript() {
  if (typeof Script === "undefined") return false;
  const isNodeProcess = typeof process !== "undefined" && Boolean(process.versions && process.versions.node);
  const hasModule = typeof module !== "undefined" && !!module && !!module.exports;
  if (isNodeProcess && hasModule) return false;
  // Scriptable 主脚本环境里也可能存在全局 module（用于 importModule），
  // 因此不能仅凭 module.exports 就跳过自动运行，需要再比较模块文件名与当前脚本名。
  const moduleFilename = typeof module !== "undefined" && module && module.filename ? String(module.filename) : "";
  const scriptName = typeof Script.name === "function" ? String(Script.name() || "") : "";
  if (!moduleFilename || !scriptName) return true;
  const stem = moduleFilename.split("/").pop().replace(/\.js$/i, "");
  return stem === scriptName;
}

if (typeof module !== "undefined" && module && module.exports) {
  module.exports = {
    THEMES: THEMES,
    THEME_MAP: THEME_MAP,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    WIDGET_CANVAS: WIDGET_CANVAS,
    sanitizeSettings: sanitizeSettings,
    parseDate: parseDate,
    parseHAE: parseHAE,
    parseSimple: parseSimple,
    loadHealthData: loadHealthData,
    buildViewData: buildViewData,
    renderWidgetImage: renderWidgetImage,
    renderEmpty: renderEmpty,
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    loadSettingsModule: loadSettingsModule,
    reloadDataWithSettings: reloadDataWithSettings,
    main: main,
  };
}

if (shouldAutoRunScript()) {
  globalThis.__HEALTH_MAIN_PROMISE__ = main().catch(async function (err) {
    console.error("[HealthWidget] Unhandled error:", err);
    try {
      if (typeof config !== "undefined" && config.runsInWidget) {
        Script.setWidget(buildFatalWidget(err));
      } else {
        const a = new Alert();
        a.title = "健康小组件运行失败";
        a.message = String((err && (err.stack || err.message)) || err || "未知错误");
        a.addAction("知道了");
        await a.presentAlert();
      }
    } catch (_) {}
    try { Script.complete(); } catch (_) {}
  });
}




