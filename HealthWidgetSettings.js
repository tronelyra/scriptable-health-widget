// HealthWidgetSettings.js
// 健康小组件 · 离线 WebView 可视化设置模块（由 HealthWidget.js 在 App 态加载）
// CommonJS 导出：module.exports = { presentSettings }

function safeJsonForScript(v) {
  return JSON.stringify(v)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function buildHtml(initial) {
  const initJson = safeJsonForScript(initial);
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>健康小组件设置</title>
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif;
    background: var(--bg);
    color: var(--text);
    transition: background .25s ease, color .25s ease;
    min-height: 100vh;
    padding: 0 18px 30px;
  }
  .wrap { max-width: 520px; margin: 0 auto; }
  header { padding: 26px 4px 14px; }
  .kicker { font-size: 11px; letter-spacing: .16em; font-weight: 600; color: var(--muted); }
  h1 { font-size: 27px; margin: 6px 0 4px; letter-spacing: -.02em; }
  header p { margin: 0; font-size: 14px; color: var(--muted); }
  .card {
    background: var(--surface);
    border-radius: 22px;
    padding: 16px 16px 14px;
    margin-bottom: 14px;
  }
  .card h2 { font-size: 15px; margin: 0 0 12px; font-weight: 700; letter-spacing: .01em; }
  .hint { font-size: 12.5px; color: var(--muted); line-height: 1.55; margin: 8px 2px 0; }

  .preview {
    border-radius: 26px;
    padding: 18px 18px 14px;
    margin-bottom: 16px;
    background-color: var(--bg);
    background-image:
      radial-gradient(var(--grain-light) 0.6px, transparent 0.75px),
      radial-gradient(var(--grain-dark) 0.6px, transparent 0.75px);
    background-size: 9px 9px, 13px 13px;
    background-position: 0 0, 4px 5px;
    border: 1.5px solid var(--line);
    box-shadow: 0 10px 26px rgba(0,0,0,.10);
    transition: background-color .25s ease, border-color .25s ease;
  }
  .p-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  .p-title { font-size: 17px; font-weight: 700; display: flex; align-items: center; gap: 7px; }
  .p-title::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); display: inline-block; }
  .p-date { font-size: 12.5px; color: var(--muted); font-weight: 500; }
  .p-cols { display: flex; gap: 16px; }
  .p-col { flex: 1; min-width: 0; }
  .p-col + .p-col { border-left: 1.5px solid var(--line); padding-left: 16px; }
  .p-label { font-size: 12.5px; color: var(--muted); font-weight: 600; }
  .p-value { font-size: 31px; font-weight: 800; letter-spacing: -.02em; margin-top: 2px; line-height: 1.15; }
  .p-bar { height: 9px; border-radius: 9px; background: var(--track); margin-top: 9px; overflow: hidden; }
  .p-bar i { display: block; height: 100%; border-radius: 9px; background: var(--accent); transition: width .3s ease; }
  .p-meta { display: flex; justify-content: space-between; gap: 6px; font-size: 11px; color: var(--muted); margin-top: 7px; white-space: nowrap; }
  .p-meta b { color: var(--accent); font-weight: 700; }
  .p-foot { margin-top: 12px; padding-top: 10px; border-top: 1.5px solid var(--line); font-size: 11px; color: var(--muted); display: flex; justify-content: space-between; gap: 8px; }

  .seg { display: flex; gap: 8px; }
  .seg button {
    flex: 1; border: none; border-radius: 14px; padding: 11px 6px;
    font-size: 14px; font-weight: 600; background: var(--track); color: var(--text);
    font-family: inherit;
  }
  .seg button.active { background: var(--accent); color: var(--selText); }

  .theme-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px; }
  .swatch {
    border: 1.5px solid transparent; border-radius: 15px; padding: 9px 6px 8px;
    background: var(--track); color: var(--text); font-family: inherit;
    display: flex; flex-direction: column; align-items: center; gap: 6px;
    font-size: 12px; font-weight: 600; position: relative;
  }
  .swatch .dot {
    width: 28px; height: 28px; border-radius: 50%; border: 1.5px solid var(--line);
    display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800;
  }
  .swatch.active { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent) inset; }
  .swatch.active .dot::after { content: "✓"; }
  .subhead { font-size: 12.5px; color: var(--muted); font-weight: 600; margin: 12px 2px 8px; }
  .subhead:first-of-type { margin-top: 4px; }

  .goal-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 0; }
  .goal-row + .goal-row { border-top: 1.5px solid var(--line); }
  .goal-row label { font-size: 14.5px; font-weight: 600; }
  .goal-input-wrap { display: flex; align-items: center; gap: 6px; background: var(--track); border-radius: 13px; padding: 6px 11px; }
  .goal-input-wrap input {
    width: 84px; border: none; outline: none; background: transparent; color: var(--text);
    font-family: inherit; font-size: 17px; font-weight: 700; text-align: right;
  }
  .goal-input-wrap span { font-size: 12.5px; color: var(--muted); font-weight: 600; }

  .switch-row { display: flex; align-items: center; justify-content: space-between; padding-top: 10px; margin-top: 4px; border-top: 1.5px solid var(--line); }
  .switch-row label { font-size: 14.5px; font-weight: 600; }
  .switch { position: relative; width: 50px; height: 30px; }
  .switch input { opacity: 0; width: 0; height: 0; }
  .slider { position: absolute; inset: 0; background: var(--track); border-radius: 30px; transition: .2s; }
  .slider::before { content: ""; position: absolute; width: 24px; height: 24px; left: 3px; top: 3px; border-radius: 50%; background: #fff; transition: .2s; box-shadow: 0 1px 3px rgba(0,0,0,.25); }
  .switch input:checked + .slider { background: var(--accent); }
  .switch input:checked + .slider::before { transform: translateX(20px); }

  .status-line { display: flex; gap: 8px; align-items: flex-start; font-size: 13px; line-height: 1.55; color: var(--muted); margin-top: 6px; }
  .status-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); margin-top: 5px; flex: none; opacity: .85; }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; background: var(--track); padding: 1px 5px; border-radius: 5px; color: var(--text); }

  .actions { display: flex; gap: 10px; margin-top: 8px; }
  .btn { flex: 1; border: none; border-radius: 16px; padding: 14px 10px; font-size: 15.5px; font-weight: 700; font-family: inherit; }
  .btn-primary { background: var(--accent); color: var(--selText); flex: 1.7; }
  .btn-ghost { background: var(--track); color: var(--text); }
  .btn:active { transform: scale(.985); }
  .btn[disabled] { opacity: .55; }

  .toast {
    position: fixed; left: 50%; bottom: 26px; transform: translate(-50%, 20px);
    background: rgba(20,22,26,.92); color: #fff; padding: 10px 18px; border-radius: 999px;
    font-size: 13.5px; font-weight: 600; opacity: 0; pointer-events: none; transition: all .25s ease;
    max-width: 86vw; text-align: center; z-index: 99;
  }
  .toast.show { opacity: 1; transform: translate(-50%, 0); }
  .footer-note { text-align: center; font-size: 11.5px; color: var(--muted); margin-top: 16px; opacity: .8; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="kicker">HEALTH WIDGET</div>
    <h1>健康小组件设置</h1>
    <p>每日步数 · 睡眠时长 · 纸纹主题</p>
  </header>

  <section class="preview" id="previewCard">
    <div class="p-head">
      <span class="p-title">今日健康</span>
      <span class="p-date" id="pvDate"></span>
    </div>
    <div class="p-cols">
      <div class="p-col">
        <div class="p-label">步数</div>
        <div class="p-value" id="pvSteps">—</div>
        <div class="p-bar"><i id="pvStepsBar" style="width:0%"></i></div>
        <div class="p-meta"><span id="pvStepsMeta">目标 8,000 步</span><b id="pvStepsPct">—</b></div>
      </div>
      <div class="p-col">
        <div class="p-label">睡眠</div>
        <div class="p-value" id="pvSleep">—</div>
        <div class="p-bar"><i id="pvSleepBar" style="width:0%"></i></div>
        <div class="p-meta"><span id="pvSleepMeta">目标 8 小时</span><b id="pvSleepPct">—</b></div>
      </div>
    </div>
    <div class="p-foot"><span id="pvFoot">实时预览</span><span id="pvThemeName"></span></div>
  </section>

  <section class="card">
    <h2>外观模式</h2>
    <div class="seg" id="modeSeg">
      <button type="button" data-mode="system">跟随系统</button>
      <button type="button" data-mode="light">浅色</button>
      <button type="button" data-mode="dark">深色</button>
    </div>
    <div class="hint">跟随系统时，iOS 浅色 / 深色外观会分别使用下方对应的主题。</div>
  </section>

  <section class="card">
    <h2>主题</h2>
    <div class="subhead">浅色模式主题</div>
    <div class="theme-grid" id="lightThemes"></div>
    <div class="subhead">深色模式主题</div>
    <div class="theme-grid" id="darkThemes"></div>
    <div class="hint">点选任意主题即可在上方实时预览；13 套配色沿用 Interesting Weather 的 Pantone 风格色板。</div>
  </section>

  <section class="card">
    <h2>目标与质感</h2>
    <div class="goal-row">
      <label for="inpStepsGoal">每日步数目标</label>
      <div class="goal-input-wrap">
        <input id="inpStepsGoal" type="number" inputmode="numeric" min="100" max="200000" step="100" />
        <span>步</span>
      </div>
    </div>
    <div class="goal-row">
      <label for="inpSleepGoal">每日睡眠目标</label>
      <div class="goal-input-wrap">
        <input id="inpSleepGoal" type="number" inputmode="decimal" min="1" max="16" step="0.5" />
        <span>小时</span>
      </div>
    </div>
    <div class="switch-row">
      <label for="inpTexture">纸纹质感</label>
      <label class="switch">
        <input id="inpTexture" type="checkbox" />
        <span class="slider"></span>
      </label>
    </div>
  </section>

  <section class="card">
    <h2>数据来源</h2>
    <div class="status-line"><span class="status-dot"></span><span id="dataStatusTitle"></span></div>
    <div class="status-line" style="margin-top:10px"><span class="status-dot" style="opacity:.35"></span><span>
      步数与睡眠读取自 iCloud Drive 中 <code>Scriptable/health/</code> 下的 <code>HealthAutoExport-*.json</code>，
      或 <code>Scriptable/health.json</code>。数据由 Health Auto Export 自动化或快捷指令定时更新。
    </span></div>
    <div class="status-line" style="margin-top:10px"><span class="status-dot" style="opacity:.35"></span><span id="dataStatusMeta"></span></div>
  </section>

  <div class="actions">
    <button type="button" class="btn btn-ghost" id="btnReset">恢复默认</button>
    <button type="button" class="btn btn-primary" id="btnSave">保存并应用</button>
  </div>
  <div class="footer-note">保存后小组件会自动使用新设置 · 可下滑关闭本页</div>
</div>
<div class="toast" id="toast"></div>

<script>
var INITIAL = ${initJson};
var THEMES = INITIAL.themes || [];
var DEFAULTS = INITIAL.defaults || {};
var settings = JSON.parse(JSON.stringify(INITIAL.settings || DEFAULTS));
var previewSlot = null;
var bridgeSeq = 0;
var bridgePending = {};
var bridgeQueue = [];
var bridgeDraining = false;
var toastTimer = null;

function $(id) { return document.getElementById(id); }

function fmtInt(n) {
  return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function fmtSleep(hours) {
  if (hours === null || hours === undefined || isNaN(Number(hours))) return "—";
  var totalMin = Math.round(Number(hours) * 60);
  var h = Math.floor(totalMin / 60);
  var m = totalMin % 60;
  var text = "";
  if (h > 0) text += h + "h";
  if (m > 0) text += (m < 10 ? "0" + m : "" + m) + "m";
  return text || "0h";
}

function findTheme(id) {
  for (var i = 0; i < THEMES.length; i++) {
    if (THEMES[i].id === id) return THEMES[i];
  }
  return THEMES[0];
}

function resolvePreviewTheme() {
  var slot;
  if (previewSlot === "light" || previewSlot === "dark") slot = previewSlot;
  else if (settings.appearanceMode === "light") slot = "light";
  else if (settings.appearanceMode === "dark") slot = "dark";
  else slot = INITIAL.systemDark ? "dark" : "light";
  return findTheme(slot === "dark" ? settings.darkThemeId : settings.lightThemeId);
}

function applyTheme() {
  var t = resolvePreviewTheme();
  var root = document.documentElement;
  root.style.setProperty("--bg", t.bgHex);
  root.style.setProperty("--text", t.textPrimary);
  root.style.setProperty("--muted", t.textSecondary);
  root.style.setProperty("--accent", t.accent);
  root.style.setProperty("--selText", t.bgHex);
  root.style.setProperty("--line", t.isDark ? "rgba(255,255,255,.14)" : "rgba(0,0,0,.12)");
  root.style.setProperty("--surface", t.isDark ? "rgba(255,255,255,.075)" : "rgba(0,0,0,.055)");
  root.style.setProperty("--track", t.isDark ? "rgba(255,255,255,.13)" : "rgba(0,0,0,.10)");
  root.style.setProperty("--grain-light", t.isDark ? "rgba(255,255,255,.07)" : "rgba(255,255,255,.35)");
  root.style.setProperty("--grain-dark", t.isDark ? "rgba(0,0,0,.10)" : "rgba(0,0,0,.045)");
  $("pvThemeName").textContent = "主题 · " + t.label;
}

function renderThemeGrid(containerId, slotKey) {
  var box = $(containerId);
  box.innerHTML = "";
  for (var i = 0; i < THEMES.length; i++) {
    (function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "swatch" + (settings[slotKey] === t.id ? " active" : "");
      var dot = document.createElement("span");
      dot.className = "dot";
      dot.style.background = t.bgHex;
      dot.style.color = t.textPrimary;
      var lbl = document.createElement("span");
      lbl.textContent = t.label;
      b.appendChild(dot);
      b.appendChild(lbl);
      b.addEventListener("click", function () {
        settings[slotKey] = t.id;
        previewSlot = slotKey === "lightThemeId" ? "light" : "dark";
        renderThemeGrids();
        applyTheme();
        updatePreview();
      });
      box.appendChild(b);
    })(THEMES[i]);
  }
}

function renderThemeGrids() {
  renderThemeGrid("lightThemes", "lightThemeId");
  renderThemeGrid("darkThemes", "darkThemeId");
}

function updatePreview() {
  var now = new Date();
  var wd = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  $("pvDate").textContent = (now.getMonth() + 1) + "月" + now.getDate() + "日 " + wd[now.getDay()];

  var stepsGoal = Number($("inpStepsGoal").value) || DEFAULTS.stepsGoal || 8000;
  var sleepGoal = Number($("inpSleepGoal").value) || DEFAULTS.sleepGoalHours || 8;
  var snap = INITIAL.snapshot || {};
  var steps = null, sleep = null, isSample = false;
  if (snap.hasData) {
    steps = snap.steps;
    sleep = snap.sleepHours;
  } else {
    isSample = true;
    steps = 6240;
    sleep = 7.5;
  }

  $("pvStepsMeta").textContent = "目标 " + fmtInt(stepsGoal) + " 步";
  if (steps === null || steps === undefined) {
    $("pvSteps").textContent = "—";
    $("pvStepsBar").style.width = "0%";
    $("pvStepsPct").textContent = "—";
  } else {
    var sp = Math.round(steps / stepsGoal * 100);
    $("pvSteps").textContent = fmtInt(steps);
    $("pvStepsBar").style.width = Math.max(0, Math.min(100, sp)) + "%";
    $("pvStepsPct").textContent = sp + "%";
  }

  $("pvSleepMeta").textContent = "目标 " + sleepGoal + " 小时";
  if (sleep === null || sleep === undefined) {
    $("pvSleep").textContent = "—";
    $("pvSleepBar").style.width = "0%";
    $("pvSleepPct").textContent = "—";
  } else {
    var lp = Math.round(sleep / sleepGoal * 100);
    $("pvSleep").textContent = fmtSleep(sleep);
    $("pvSleepBar").style.width = Math.max(0, Math.min(100, lp)) + "%";
    $("pvSleepPct").textContent = lp + "%";
  }

  $("pvFoot").textContent = isSample
    ? "示例预览 · 尚未同步到今日真实数据"
    : ("实时数据 · " + (snap.source || "健康同步"));
}

function syncInputs() {
  var modeButtons = document.querySelectorAll("#modeSeg button");
  for (var i = 0; i < modeButtons.length; i++) {
    var btn = modeButtons[i];
    btn.className = btn.getAttribute("data-mode") === settings.appearanceMode ? "active" : "";
  }
  $("inpStepsGoal").value = settings.stepsGoal;
  $("inpSleepGoal").value = settings.sleepGoalHours;
  $("inpTexture").checked = Boolean(settings.enableTexture);

  var snap = INITIAL.snapshot || {};
  if (snap.hasData) {
    $("dataStatusTitle").textContent = "已读取到今日数据" + (snap.source ? "（" + snap.source + "）" : "");
  } else {
    $("dataStatusTitle").textContent = "尚未读取到今日健康数据，小组件将显示同步引导提示";
  }
  var meta = snap.meta || {};
  var line = "HAE 文件 " + (meta.haeFiles || 0) + " 个 · health.json " + (meta.simpleFound ? "已找到" : "未找到");
  if (snap.hasData && snap.updatedAt) {
    var d = new Date(snap.updatedAt);
    var hh = d.getHours() < 10 ? "0" + d.getHours() : "" + d.getHours();
    var mm = d.getMinutes() < 10 ? "0" + d.getMinutes() : "" + d.getMinutes();
    line += " · 更新于 " + hh + ":" + mm;
  }
  $("dataStatusMeta").textContent = line + "。Health Auto Export 自动化刷新后，等待小组件刷新即可看到最新数据。";

  renderThemeGrids();
  applyTheme();
  updatePreview();
}

function showToast(msg) {
  var el = $("toast");
  el.textContent = msg;
  el.className = "toast show";
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.className = "toast"; }, 2400);
}

function collectSettings() {
  var sgRaw = Number($("inpStepsGoal").value);
  var shRaw = Number($("inpSleepGoal").value);
  if (!isFinite(sgRaw) || sgRaw < 100 || sgRaw > 200000) {
    return { ok: false, msg: "步数目标需在 100 - 200000 之间" };
  }
  if (!isFinite(shRaw) || shRaw < 1 || shRaw > 16) {
    return { ok: false, msg: "睡眠目标需在 1 - 16 小时之间" };
  }
  var next = JSON.parse(JSON.stringify(settings));
  next.stepsGoal = Math.round(sgRaw);
  next.sleepGoalHours = Math.round(shRaw * 2) / 2;
  next.enableTexture = $("inpTexture").checked;
  return { ok: true, settings: next };
}

window.__HEALTH_BRIDGE_RESOLVE__ = function (reqId, result) {
  var p = bridgePending[reqId];
  if (p) {
    clearTimeout(p.timer);
    delete bridgePending[reqId];
    p.resolve(result || { ok: true });
  }
};

function drainBridgeQueue() {
  if (bridgeDraining || bridgeQueue.length === 0) return;
  bridgeDraining = true;
  var item = bridgeQueue.shift();
  try { window.location.href = item; } catch (e) {}
  setTimeout(function () { bridgeDraining = false; drainBridgeQueue(); }, 60);
}

function sendToNative(action, payload) {
  var reqId = "req_" + (++bridgeSeq);
  var url = "scriptable-health://" + encodeURIComponent(action) +
    "?reqId=" + encodeURIComponent(reqId) +
    "&payload=" + encodeURIComponent(JSON.stringify(payload || {}));
  return new Promise(function (resolve) {
    var timer = setTimeout(function () {
      if (bridgePending[reqId]) {
        delete bridgePending[reqId];
        resolve({ ok: false, message: "操作超时，请重试" });
      }
    }, 12000);
    bridgePending[reqId] = { resolve: resolve, timer: timer };
    bridgeQueue.push(url);
    drainBridgeQueue();
  });
}

(function bindEvents() {
  var modeButtons = document.querySelectorAll("#modeSeg button");
  for (var i = 0; i < modeButtons.length; i++) {
    (function (btn) {
      btn.addEventListener("click", function () {
        settings.appearanceMode = btn.getAttribute("data-mode");
        previewSlot = null;
        syncInputs();
      });
    })(modeButtons[i]);
  }
  $("inpStepsGoal").addEventListener("input", updatePreview);
  $("inpSleepGoal").addEventListener("input", updatePreview);
  $("inpTexture").addEventListener("change", function () {
    settings.enableTexture = $("inpTexture").checked;
  });
  $("btnReset").addEventListener("click", function () {
    settings = JSON.parse(JSON.stringify(DEFAULTS));
    previewSlot = null;
    syncInputs();
    showToast("已恢复默认，点击「保存并应用」生效");
  });
  $("btnSave").addEventListener("click", function () {
    var collected = collectSettings();
    if (!collected.ok) { showToast(collected.msg); return; }
    var btn = $("btnSave");
    btn.disabled = true;
    btn.textContent = "保存中…";
    sendToNative("save", { settings: collected.settings }).then(function (r) {
      btn.disabled = false;
      btn.textContent = "保存并应用";
      if (r && r.ok) {
        settings = JSON.parse(JSON.stringify(r.settings || collected.settings));
        previewSlot = null;
        syncInputs();
        showToast(r.message || "已保存");
      } else {
        showToast((r && r.message) || "保存失败，请重试");
      }
    });
  });
  syncInputs();
})();
</script>
</body>
</html>`;
}

function parseBridgeQuery(url) {
  const raw = String(url || "");
  const rest = raw.slice("scriptable-health://".length);
  const qIdx = rest.indexOf("?");
  const actionRaw = qIdx >= 0 ? rest.slice(0, qIdx) : rest;
  const query = qIdx >= 0 ? rest.slice(qIdx + 1) : "";
  const params = {};
  if (query) {
    const pairs = query.split("&");
    for (let i = 0; i < pairs.length; i++) {
      const pair = pairs[i];
      if (!pair) continue;
      const eq = pair.indexOf("=");
      const k = eq >= 0 ? decodeURIComponent(pair.slice(0, eq)) : decodeURIComponent(pair);
      const v = eq >= 0 ? decodeURIComponent(pair.slice(eq + 1)) : "";
      params[k] = v;
    }
  }
  let payload = {};
  if (params.payload) {
    try {
      const parsed = JSON.parse(params.payload);
      if (parsed && typeof parsed === "object") payload = parsed;
    } catch (_) {}
  }
  return { action: decodeURIComponent(actionRaw.replace(/^\/+|\/+$/g, "")), reqId: params.reqId || "", payload: payload };
}

async function presentSettings(ctx) {
  const wv = new WebView();

  function resolveBridge(reqId, result) {
    if (!reqId) return;
    try {
      const js = "window.__HEALTH_BRIDGE_RESOLVE__ && window.__HEALTH_BRIDGE_RESOLVE__(" +
        JSON.stringify(reqId) + "," + JSON.stringify(result || { ok: true }) + ")";
      const ret = wv.evaluateJavaScript(js, false);
      if (ret && typeof ret.catch === "function") ret.catch(function () {});
    } catch (_) {}
  }

  async function handleAction(action, payload) {
    if (action === "save") {
      const clean = ctx.saveSettings(payload && payload.settings ? payload.settings : {});
      return { ok: true, settings: clean, message: "已保存，小组件将使用新设置" };
    }
    if (action === "reset") {
      return { ok: true, settings: ctx.defaults };
    }
    return { ok: false, message: "未知操作：" + action };
  }

  wv.shouldAllowRequest = function (request) {
    const url = String((request && request.url) || "");
    if (url.indexOf("scriptable-health://") !== 0) return true;
    const parsed = parseBridgeQuery(url);
    Promise.resolve()
      .then(function () { return handleAction(parsed.action, parsed.payload); })
      .then(
        function (result) { resolveBridge(parsed.reqId, result); },
        function (err) { resolveBridge(parsed.reqId, { ok: false, message: String((err && err.message) || err) }); }
      );
    return false;
  };

  const snap = ctx.snapshot || {};
  const initial = {
    themes: ctx.themes,
    defaults: ctx.defaults,
    settings: ctx.settings,
    systemDark: Boolean(ctx.systemDark),
    snapshot: {
      hasData: Boolean(snap.hasData),
      steps: snap.steps === undefined ? null : snap.steps,
      sleepHours: snap.sleepHours === undefined ? null : snap.sleepHours,
      source: snap.source || "",
      updatedAt: snap.updatedAt || Date.now(),
      meta: snap.meta || { haeFiles: 0, simpleFound: false },
    },
  };

  const html = buildHtml(initial);
  await wv.loadHTML(html);
  await wv.present(false);
}

module.exports = {
  presentSettings: presentSettings,
  buildHtml: buildHtml,
  parseBridgeQuery: parseBridgeQuery,
};

