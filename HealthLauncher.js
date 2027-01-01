// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: heart.fill;

// 健康小组件启动器（极简防变砖版 · GitHub Raw 主源 + jsDelivr CDN 兜底 + 24h 节流自动更新 + App 态双文件并行同步）
// 仓库：https://github.com/tronelyra/scriptable-health-widget
// 1) 桌面小组件刷新且本地脚本已存在时：24 小时内直接本地秒开（不请求网络）；超过 24 小时静默检查一次主脚本更新（5s 短超时，失败后 1 小时内冷却不再请求），零触碰设置模块
// 2) App 内运行或本地脚本缺失时拉取线上最新脚本（GitHub Raw 主源优先，失败自动回退 jsDelivr CDN，12s 超时），App 态并行同步主脚本与设置模块，校验通过后备份旧版(.bak)再更新；设置模块失败不阻塞主脚本运行
// 3) 新版启动异常时自动回滚至 .bak 并重试一次
// 4) 更新方式：在 GitHub 修改 main 分支的 HealthWidget.js / HealthWidgetSettings.js 并提交，App 内运行本启动器即可立即拉取
//
// 参数说明（长按小组件 -> 编辑小组件 -> Parameter）：
// - 普通用户：留空即可！打开 Scriptable 点击运行本启动器，进入图形化设置页配置主题、目标与数据源
// - 测试分支：填 dev（或 branch=dev）
// - 其他参数（如 small / medium / large）会透传给主脚本

const GITHUB_OWNER = "tronelyra";
const GITHUB_REPO_NAME = "scriptable-health-widget";
const GITHUB_REPO_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO_NAME}`;
const GITHUB_RAW_BASE = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO_NAME}`;
const JSDELIVR_CDN_BASE = `https://cdn.jsdelivr.net/gh/${GITHUB_OWNER}/${GITHUB_REPO_NAME}`;
const DEFAULT_BRANCH = "main";
const PRODUCTION_BRANCH = "main";
const TARGET_SCRIPT_FILENAME = "HealthWidget.js";
const SETTINGS_SCRIPT_FILENAME = "HealthWidgetSettings.js";
const LAUNCHER_STATE_FILENAME = "health-widget-launcher-state.json";
const BACKUP_SUFFIX = ".bak";
const MIN_SCRIPT_LENGTH = 200;
const REQUEST_TIMEOUT_SEC = 12;
const WIDGET_REQUEST_TIMEOUT_SEC = 5;
const WIDGET_UPDATE_TTL_MS = 24 * 60 * 60 * 1000;
const WIDGET_FAILURE_RETRY_MS = 60 * 60 * 1000;

const rawParam = String(args.widgetParameter || "").trim();
const parsed = parseLauncherParam(rawParam);
const branch = parsed.branch;
const forwardedParam = parsed.forwardedParam;
const ENCODED_BRANCH = encodeBranchPath(branch);
const RAW_URL = `${GITHUB_RAW_BASE}/${ENCODED_BRANCH}/${TARGET_SCRIPT_FILENAME}`;
const JSDELIVR_RAW_URL = `${JSDELIVR_CDN_BASE}@${ENCODED_BRANCH}/${TARGET_SCRIPT_FILENAME}`;
const RAW_URLS = [RAW_URL, JSDELIVR_RAW_URL];
const SETTINGS_RAW_URL = `${GITHUB_RAW_BASE}/${ENCODED_BRANCH}/${SETTINGS_SCRIPT_FILENAME}`;
const SETTINGS_JSDELIVR_RAW_URL = `${JSDELIVR_CDN_BASE}@${ENCODED_BRANCH}/${SETTINGS_SCRIPT_FILENAME}`;
const SETTINGS_RAW_URLS = [SETTINGS_RAW_URL, SETTINGS_JSDELIVR_RAW_URL];
const LOCAL_TARGET_FILENAME = resolveBranchLocalFilename(TARGET_SCRIPT_FILENAME, branch);
const LOCAL_SETTINGS_FILENAME = resolveBranchLocalFilename(SETTINGS_SCRIPT_FILENAME, branch);

const fm = FileManager.local();
const scriptPath = fm.joinPath(fm.documentsDirectory(), LOCAL_TARGET_FILENAME);
const backupPath = scriptPath + BACKUP_SUFFIX;
const settingsPath = fm.joinPath(fm.documentsDirectory(), LOCAL_SETTINGS_FILENAME);
const settingsBakPath = settingsPath + BACKUP_SUFFIX;
const statePath = fm.joinPath(fm.documentsDirectory(), LAUNCHER_STATE_FILENAME);
const runsInWidget = typeof config !== "undefined" && Boolean(config.runsInWidget);

let updated = false;
let updateError = null;
let settingsUpdated = false;
let settingsUpdateError = null;
let rolledBack = false;

const hasLocalScript = fm.fileExists(scriptPath);
const launcherState = readLauncherState(fm, statePath);
const nowMs = Date.now();
const shouldSkipRemoteFetch = runsInWidget && hasLocalScript && !shouldFetchRemoteInWidget(launcherState, branch, nowMs);

if (!runsInWidget) {
  const results = await Promise.allSettled([
    fetchScriptWithFallback(RAW_URLS, REQUEST_TIMEOUT_SEC),
    fetchScriptWithFallback(SETTINGS_RAW_URLS, REQUEST_TIMEOUT_SEC),
  ]);
  const coreResult = results[0];
  const settingsResult = results[1];

  if (coreResult.status === "fulfilled") {
    updated = backupAndWriteScript(fm, scriptPath, backupPath, coreResult.value);
    launcherState.activeBranch = branch;
    launcherState.lastSuccessAtByBranch[branch] = Date.now();
    delete launcherState.lastFailureAtByBranch[branch];
  } else {
    updateError = coreResult.reason;
    launcherState.lastFailureAtByBranch[branch] = Date.now();
  }

  if (settingsResult.status === "fulfilled") {
    settingsUpdated = backupAndWriteScript(fm, settingsPath, settingsBakPath, settingsResult.value);
  } else {
    settingsUpdateError = settingsResult.reason;
  }
  writeLauncherState(fm, statePath, launcherState);
} else if (!shouldSkipRemoteFetch) {
  try {
    const timeoutSec = hasLocalScript ? WIDGET_REQUEST_TIMEOUT_SEC : REQUEST_TIMEOUT_SEC;
    const remoteCode = await fetchScriptWithFallback(RAW_URLS, timeoutSec);
    updated = backupAndWriteScript(fm, scriptPath, backupPath, remoteCode);
    launcherState.activeBranch = branch;
    launcherState.lastSuccessAtByBranch[branch] = Date.now();
    delete launcherState.lastFailureAtByBranch[branch];
    writeLauncherState(fm, statePath, launcherState);
  } catch (e) {
    updateError = e;
    launcherState.lastFailureAtByBranch[branch] = Date.now();
    writeLauncherState(fm, statePath, launcherState);
  }
}

if (!fm.fileExists(scriptPath)) {
  throw new Error(`本地脚本不存在且拉取失败：${String(updateError)}`);
}

try {
  await executeScriptFile(scriptPath);
} catch (execErr) {
  if (updated && fm.fileExists(backupPath)) {
    const backupCode = fm.readString(backupPath);
    fm.writeString(scriptPath, backupCode);
    if (!runsInWidget && settingsUpdated && fm.fileExists(settingsBakPath)) {
      const settingsBackupCode = fm.readString(settingsBakPath);
      fm.writeString(settingsPath, settingsBackupCode);
    }
    rolledBack = true;
    delete launcherState.lastSuccessAtByBranch[branch];
    launcherState.lastFailureAtByBranch[branch] = Date.now();
    launcherState.activeBranch = "";
    writeLauncherState(fm, statePath, launcherState);
    if (!runsInWidget) {
      console.log(`新版本脚本运行异常，已自动回滚至上一可用版本：${String(execErr)}`);
    }
    await executeScriptFile(scriptPath);
  } else {
    throw execErr;
  }
}

if (!runsInWidget && updateError) {
  console.log(`更新失败，已使用本地缓存脚本运行：${String(updateError)}`);
} else if (!runsInWidget && rolledBack) {
  console.log("已回滚并运行上一可用版本脚本");
} else if (!runsInWidget && updated) {
  console.log("已更新并运行最新脚本");
}
if (!runsInWidget && settingsUpdateError) {
  console.log(`设置模块更新失败，主脚本将继续使用本地缓存或自愈加载：${String(settingsUpdateError)}`);
}

function encodeBranchPath(branchName) {
  return String(branchName || DEFAULT_BRANCH)
    .split("/")
    .filter(Boolean)
    .map(seg => encodeURIComponent(seg))
    .join("/");
}

function appendCacheBuster(url) {
  const sep = String(url || "").includes("?") ? "&" : "?";
  return `${url}${sep}_t=${Date.now()}`;
}

async function fetchAndValidateScript(url, timeoutSec) {
  const req = new Request(appendCacheBuster(url));
  req.headers = { "Cache-Control": "no-cache" };
  req.timeoutInterval = timeoutSec;
  const remoteCode = await req.loadString();
  validateRemoteScript(remoteCode, req.response);
  return remoteCode;
}

async function fetchScriptWithFallback(urls, timeoutSec) {
  const list = Array.isArray(urls)
    ? urls.filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx)
    : [];
  if (list.length === 0) throw new Error("未配置可用的远端脚本地址");
  const errors = [];
  for (const url of list) {
    try {
      return await fetchAndValidateScript(url, timeoutSec);
    } catch (err) {
      const reason = String((err && err.message) || err);
      errors.push(`[${url}] ${reason}`);
    }
  }
  throw new Error(`所有远端源均拉取失败：${errors.join("；")}`);
}

function validateRemoteScript(code, response) {
  if (response && typeof response.statusCode === "number" && response.statusCode !== 200) {
    throw new Error(`远端拉取失败（HTTP ${response.statusCode}）`);
  }
  if (response && response.headers && typeof response.headers === "object") {
    for (const [k, v] of Object.entries(response.headers)) {
      if (String(k).toLowerCase() === "content-type" && /text\/html/i.test(String(v || ""))) {
        throw new Error("远端返回了 HTML 页面而非脚本");
      }
    }
  }
  const trimmed = String(code || "").trim();
  if (!trimmed || trimmed.length < MIN_SCRIPT_LENGTH) {
    throw new Error("远端脚本内容异常或过短");
  }
  if (trimmed.startsWith("<")) {
    throw new Error("远端返回内容疑似 HTML/XML，拒绝覆盖");
  }
  try {
    new Function(code);
  } catch (syntaxErr) {
    throw new Error(`远端脚本语法预检失败：${String(syntaxErr && syntaxErr.message ? syntaxErr.message : syntaxErr)}`);
  }
}

function backupAndWriteScript(fileManager, targetPath, bakPath, remoteCode) {
  const hasLocal = fileManager.fileExists(targetPath);
  const localCode = hasLocal ? fileManager.readString(targetPath) : "";
  if (hasLocal && localCode === remoteCode) return false;
  if (hasLocal && localCode) fileManager.writeString(bakPath, localCode);
  fileManager.writeString(targetPath, remoteCode);
  return true;
}

async function executeScriptFile(targetPath) {
  const code = fm.readString(targetPath);
  args.widgetParameter = forwardedParam;
  globalThis.__HEALTH_LAUNCH_BRANCH__ = branch;
  globalThis.__HEALTH_LAUNCH_REPO__ = GITHUB_REPO_URL;
  globalThis.__HEALTH_LAUNCH_FALLBACK_RAW_BASE__ = GITHUB_RAW_BASE;
  globalThis.__HEALTH_SETTINGS_FILENAME__ = LOCAL_SETTINGS_FILENAME;
  globalThis.__HEALTH_MAIN_PROMISE__ = null;
  const wrapped = `(async () => {\n${code}\n})();`;
  await eval(wrapped);
  if (globalThis.__HEALTH_MAIN_PROMISE__ && typeof globalThis.__HEALTH_MAIN_PROMISE__.then === "function") {
    await globalThis.__HEALTH_MAIN_PROMISE__;
  }
}

function parseLauncherParam(text) {
  if (!text) return { branch: DEFAULT_BRANCH, forwardedParam: "" };
  if (text.includes("||")) {
    const i = text.indexOf("||");
    return {
      branch: sanitizeBranchName(text.slice(0, i).trim() || DEFAULT_BRANCH),
      forwardedParam: text.slice(i + 2).trim(),
    };
  }
  if (/^(?:branch|b)\s*=/i.test(text)) {
    const segments = text.split(/[;&]/).map(s => s.trim()).filter(Boolean);
    let b = DEFAULT_BRANCH;
    const rest = [];
    for (const seg of segments) {
      const eq = seg.indexOf("=");
      if (eq <= 0) { rest.push(seg); continue; }
      const key = seg.slice(0, eq).trim().toLowerCase();
      const val = seg.slice(eq + 1).trim();
      if (key === "branch" || key === "b") b = sanitizeBranchName(val || DEFAULT_BRANCH);
      else rest.push(seg);
    }
    return { branch: b, forwardedParam: rest.join(";") };
  }
  if (/^[A-Za-z0-9._/-]+$/.test(text) && !text.includes(",")) {
    return { branch: sanitizeBranchName(text), forwardedParam: "" };
  }
  return { branch: DEFAULT_BRANCH, forwardedParam: text };
}

function sanitizeBranchName(branchName) {
  const b = String(branchName || "").trim();
  if (!b) return DEFAULT_BRANCH;
  return /^[A-Za-z0-9._/-]+$/.test(b) ? b : DEFAULT_BRANCH;
}

// 分支文件名 sanitize：与 HealthWidget.js 的 resolveSettingsFilename 保持双侧同步。
function resolveBranchLocalFilename(baseFilename, branchName, canonicalBranch = PRODUCTION_BRANCH) {
  const b = String(branchName || "").trim();
  if (!b || b === canonicalBranch) return baseFilename;
  const safeBranch = b.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/\.{2,}/g, "_").replace(/^[._]+|[._]+$/g, "") || "branch";
  return baseFilename.replace(/\.js$/i, `.${safeBranch}.js`);
}

function readLauncherState(fileManager, targetStatePath) {
  const empty = { activeBranch: "", lastSuccessAtByBranch: {}, lastFailureAtByBranch: {} };
  try {
    if (!fileManager.fileExists(targetStatePath)) return empty;
    const raw = fileManager.readString(targetStatePath);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return empty;
    return {
      activeBranch: typeof parsed.activeBranch === "string" ? parsed.activeBranch : "",
      lastSuccessAtByBranch: parsed.lastSuccessAtByBranch && typeof parsed.lastSuccessAtByBranch === "object" ? { ...parsed.lastSuccessAtByBranch } : {},
      lastFailureAtByBranch: parsed.lastFailureAtByBranch && typeof parsed.lastFailureAtByBranch === "object" ? { ...parsed.lastFailureAtByBranch } : {},
    };
  } catch (_) {
    return empty;
  }
}

function writeLauncherState(fileManager, targetStatePath, state) {
  try {
    fileManager.writeString(targetStatePath, JSON.stringify(state));
  } catch (_) {}
}

function shouldFetchRemoteInWidget(state, branchName, currentMs) {
  if (!state || typeof state !== "object") return true;
  const lastFailureAt = Number(state.lastFailureAtByBranch && state.lastFailureAtByBranch[branchName]) || 0;
  if (lastFailureAt > 0 && currentMs >= lastFailureAt && (currentMs - lastFailureAt) < WIDGET_FAILURE_RETRY_MS) return false;
  if (state.activeBranch !== branchName) return true;
  const lastSuccessAt = Number(state.lastSuccessAtByBranch && state.lastSuccessAtByBranch[branchName]) || 0;
  if (lastSuccessAt > 0 && currentMs >= lastSuccessAt && (currentMs - lastSuccessAt) < WIDGET_UPDATE_TTL_MS) return false;
  return true;
}
