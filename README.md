<div align="center">

<h1>健康小组件 · Health Widget</h1>

<p>记录并展示每日步数与睡眠时长的 iOS Scriptable 健康小组件 · 纸纹质感 · 13 套主题 · 自绘矢量图标 · 离线可视化设置页</p>

<p>
  <a href="./LICENSE"><kbd>License · CC BY-NC-SA 4.0</kbd></a>
  <kbd>免费开源 · 严禁倒卖</kbd>
  <kbd>Platform · iOS / iPadOS</kbd>
  <kbd>Engine · Scriptable + 健康数据同步</kbd>
  <kbd>Source · GitHub Raw + jsDelivr CDN</kbd>
</p>

<p>
  <a href="#quickstart">快速开始</a> ·
  <a href="#data">数据来源</a> ·
  <a href="#themes">主题与外观</a> ·
  <a href="#self-update">更新与下载</a> ·
  <a href="https://github.com/Kelvin-Link/interesting-weather-widget">UI 风格参考 · Interesting Weather ↗</a>
</p>

</div>

> [!NOTE]
> **关于本项目**：这是一个记录 **每日步数 + 睡眠时长** 的健康小组件（不是天气组件）。界面风格参考了开源项目 [Interesting Weather](https://github.com/Kelvin-Link/interesting-weather-widget)（作者 Kelvin-Link）的纸纹卡片质感、Pantone 风格配色主题、自绘矢量图标与离线 WebView 设置页体验；主题色板沿用该项目的 13 套配色，代码为本项目独立实现。原项目与本项目均采用 **CC BY-NC-SA 4.0** 协议，欢迎个人学习与免费分享使用。

## ✨ 功能亮点

- **今日步数**：读取今日累计步数，环形/进度条展示目标完成度（默认目标 8,000 步，可自定义）
- **每日睡眠**：读取今日 / 昨晚睡眠时长（如 `6h30m`），展示目标完成度（默认目标 8 小时，可自定义）
- **更多详情（大号尺寸）**：步行距离、活动能量、深睡 / 核心睡眠 / 快速眼动睡眠结构、数据来源与更新时间
- **三种尺寸**：小号 / 中号 / 大号全适配，自动适配浅色与深色系统外观
- **13 套主题**：暖阳黄、丹顶鹤、宣纸墨韵、极简雾灰、青岚抹茶、北欧冰雾、暮樱烟粉、落日陶土、微醺酒红、焙茶摩卡、松烟黛绿、深海藏青、深灰夜色
- **纸纹质感**：程序化生成的细微纸张颗粒与纤维纹理（可开关，按主题缓存）
- **离线可视化设置页**：App 内运行即打开，实时预览主题效果，可视化调整目标、外观模式与纸纹开关，一键保存
- **自动更新 + 防变砖**：启动器 24h 节流检查更新、GitHub Raw 主源 + jsDelivr CDN 兜底、`.bak` 自动回滚、分支隔离（`dev` 测试分支）

## 🧱 文件结构

```text
.
├── HealthLauncher.js          # 轻量启动器（Scriptable 里只需要安装这一个）
├── HealthWidget.js            # 健康小组件主脚本（渲染 + 数据解析 + App 态入口）
├── HealthWidgetSettings.js    # 离线 WebView 可视化设置模块（App 态按需加载）
├── LICENSE                    # CC BY-NC-SA 4.0
└── README.md
```

- **`HealthLauncher.js`**：解析小组件 `Parameter`、桌面态 24h 节流与 App 态双文件并行同步（本仓库 GitHub Raw 主源 + jsDelivr CDN 兜底）、远端语法预检、`.bak` 自动回滚及分支级本地隔离。
- **`HealthWidget.js`**：读取 Health Auto Export JSON / 简单 health.json，解析今日步数、睡眠时长与睡眠结构；纸纹背景缓存；矢量图标与全尺寸绘制；App 态加载设置模块。
- **`HealthWidgetSettings.js`**：离线 HTML 设置页，内置实时预览、主题选择、外观模式、目标与纸纹设置、数据来源状态检查；通过自定义 URL Scheme 与 Scriptable 原生侧通信保存。

<a id="quickstart"></a>

## 🚀 怎么使用（3 分钟上手）

1. **安装启动器**：App Store 安装免费应用 [Scriptable](https://apps.apple.com/app/scriptable/id1405459188)，新建脚本并粘贴本仓库 [`HealthLauncher.js`](./HealthLauncher.js) 全部代码（或直接从 [Raw 地址](https://raw.githubusercontent.com/tronelyra/scriptable-health-widget/main/HealthLauncher.js) 下载）。
2. **首次运行**：在 Scriptable 中点击运行该脚本，会自动从本仓库拉取 `HealthWidget.js` 与 `HealthWidgetSettings.js`，并打开可视化设置页。
3. **配置主题与目标**：在设置页中选择外观模式、浅色/深色主题、每日步数与睡眠目标，点击 **「保存并应用」**。
4. **添加到主屏幕**：添加任意尺寸 Scriptable 小组件并编辑——`Script` 选择刚才的启动器脚本，**`When Interacting = Run Script`**（轻点即可打开设置页），**`Parameter` 留空**。

<a id="data"></a>

## 📊 数据来源（二选一，推荐 A）

> Scriptable 本身无法直接读取 Apple 健康（HealthKit），因此需要把健康数据同步到 iCloud Drive 中的文件。

### 方式 A：Health Auto Export（推荐，全自动）

1. App Store 安装 **Health Auto Export**，授权读取步数、睡眠分析、步行距离、活动能量等。
2. 新建自动化：`Export` → `iCloud Drive`，格式选择 `JSON`，可设置定时自动导出（例如每小时 / 每 30 分钟）。
3. 导出文件 `HealthAutoExport-*.json` 放到以下任一位置（脚本按优先级查找）：
   - `iCloud Drive/Scriptable/health/`（推荐）
   - `iCloud Drive/Scriptable/`
   - `iCloud Drive/Scriptable/Health Auto Export/`
   - `iCloud Drive/Health Auto Export/`
4. 脚本会自动读取 `step_count`、`sleep_analysis`（含 `deep` / `core` / `rem`）、`walking_running_distance`、`active_energy` 等指标，并汇总今日步数与昨晚/今日睡眠。

### 方式 B：快捷指令写入简单 JSON

用快捷指令自动化把数据写入 `iCloud Drive/Scriptable/health.json`：

```json
{
  "date": "2026-01-01",
  "steps": 8234,
  "sleepHours": 7.5,
  "distanceKm": 5.6,
  "activeEnergy": 420,
  "sleepBreakdown": { "deep": 1.4, "core": 4.2, "rem": 1.9, "awake": 0.2 }
}
```

- 只有 `steps` / `sleepHours` 必填，其余可选；`date` 不是今天时会被忽略，避免显示过期数据。
- 也可以只写步数或只写睡眠，另一项会显示 `—` 并等待同步。

<a id="themes"></a>

## 🎨 主题与外观

| 主题 | 浅色 / 深色 | 主色 | 说明 |
| :--- | :--- | :--- | :--- |
| 暖阳黄 | 浅色（默认） | `#FCB200` | Interesting Weather 标志性暖黄纸面 |
| 丹顶鹤 | 浅色 | `#FFFFFF` | 白底 + 丹顶红点缀 |
| 宣纸墨韵 | 浅色 | `#F2ECE1` | 温润宣纸质感 |
| 极简雾灰 | 浅色 | `#E3E3E3` | 克制中性灰 |
| 青岚抹茶 | 浅色 | `#C7D3BE` | 低饱和抹茶绿 |
| 北欧冰雾 | 浅色 | `#CBDCE6` | 清冷冰蓝 |
| 暮樱烟粉 | 浅色 | `#E5CDD0` | 柔和烟粉 |
| 落日陶土 | 深色 | `#9C3F29` | 暖调陶土红 |
| 微醺酒红 | 深色 | `#52202B` | 醇厚酒红 |
| 焙茶摩卡 | 深色 | `#3B312B` | 咖啡棕 |
| 松烟黛绿 | 深色（默认） | `#1E3A30` | 墨绿 |
| 深海藏青 | 深色 | `#204680` | 深蓝 |
| 深灰夜色 | 深色（默认） | `#2E3238` | 经典深灰 |

- **外观模式**：跟随系统 / 浅色 / 深色。跟随系统时分别使用所选浅色主题与深色主题。
- **纸纹质感**：可在设置页开关；背景图按「主题 + 尺寸 + 开关」缓存在本地，刷新秒开。
- **点击小组件打开设置**：把小组件交互设为 `Run Script`，轻点即可打开可视化设置页调整主题与目标。

<a id="self-update"></a>

## 🛠️ 更新与下载

### 可用下载地址（Raw）

- 启动器：`https://raw.githubusercontent.com/tronelyra/scriptable-health-widget/main/HealthLauncher.js`
- 主脚本：`https://raw.githubusercontent.com/tronelyra/scriptable-health-widget/main/HealthWidget.js`
- 设置模块：`https://raw.githubusercontent.com/tronelyra/scriptable-health-widget/main/HealthWidgetSettings.js`
- jsDelivr 兜底（同仓库镜像）：`https://cdn.jsdelivr.net/gh/tronelyra/scriptable-health-widget@main/<文件名>`

### 更新流程

1. 在 GitHub 网页 / GitHub Desktop / 任意编辑器里修改本仓库 `main` 分支的 `HealthWidget.js` 或 `HealthWidgetSettings.js` 并提交（也可以直接上传覆盖）。
2. **App 内运行一次启动器**：立即并行拉取主脚本 + 设置模块，校验通过后自动备份旧版为 `.bak` 再写入新版。
3. **桌面小组件**：本地已有脚本时 24 小时内直接秒开；超过 24 小时会在后台静默检查一次更新（5 秒超时，失败后 1 小时冷却），零触碰设置模块。
4. 如果新版脚本运行异常：启动器会自动回滚到上一份 `.bak` 并重试一次，不会变砖。

### 分支测试与 Parameter

长按桌面小组件 → **编辑小组件** → **`Parameter`**：

| Parameter 示例 | 作用说明 |
| :--- | :--- |
| *(留空)* | **推荐默认**。使用 `main` 分支，读取本机设置与数据。 |
| `dev` 或 `branch=dev` | 切换至指定分支（如测试分支 `dev`），主脚本 / 设置模块 / 设置文件自动按分支隔离，不影响 `main`。 |
| `branch=dev;small` | 键值组合写法，冒号后的内容会透传给主脚本。 |

> 设置数据保存在 Scriptable 本地沙箱的 `health-widget-settings.json`（非 main 分支为 `health-widget-settings.<分支>.json`），不会上传到 GitHub；主题 / 目标 / 纸纹等显示设置仅保存在本机。

## 🏗️ 防变砖架构说明

```text
用户小组件 / App
      │
      ▼
HealthLauncher.js  ── 24h 节流 / 参数解析 / 远端校验 / .bak 回滚
      │  eval + 注入分支与模块文件名
      ▼
HealthWidget.js    ── 桌面态：读数据 → 画纸纹 UI → 设置小组件
      │               App 态：加载设置模块
      ▼
HealthWidgetSettings.js ── 离线 WebView 设置页 ⇄ scriptable-health:// 桥接保存
```

- **远端校验**：HTTP 状态、`Content-Type`、长度、HTML 误返回检测、`new Function` 语法预检。
- **回滚保护**：仅当本次确实更新了主脚本且执行抛错时，才用 `.bak` 回滚并重试一次。
- **设置模块失败不阻塞**：主脚本拉取成功即可运行，设置模块失败仅记录日志。

## 🙏 致谢与许可

- UI 风格 / 主题色板灵感来源：[Interesting Weather](https://github.com/Kelvin-Link/interesting-weather-widget)（作者 Kelvin-Link，CC BY-NC-SA 4.0）。
- 本项目采用 **[CC BY-NC-SA 4.0](./LICENSE)**：允许个人学习、使用、复制、修改与相同方式免费分享，需保留原作者署名并注明修改；**严禁任何形式的商业用途、付费打包、二次出售或倒卖**。
- 本项目按“现状”（AS IS）提供，不保证第三方健康数据同步工具或系统接口的持续可用性；请妥善保管个人健康数据与 API 凭据，切勿在公开仓库中上传包含个人健康数据的文件。
