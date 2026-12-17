# 一步到位（yibilian）

哈密顿路径解谜小游戏。玩家需在格子上走出一条**不重复、正交相邻**的路径，覆盖本关全部格子。

技术栈：**Vite + TypeScript**，UI 为 **DOM + Canvas（棋盘）**，目标运行环境为 **H5 / 浏览器**。

---

## 目录总览

```
HaMiDun/
├── index.html              # H5 入口 HTML
├── package.json            # 脚本与依赖
├── vite.config.ts          # Vite + Vitest 配置
├── tsconfig.json           # 全量 TS 配置
├── tsconfig.core.json      # 仅编译 core（可选）
├── public/                 # 静态资源（如 logo.jpg）
├── src/                    # 业务源码
│   ├── main.ts             # 应用启动入口
│   ├── config/             # 规则表、关卡、广告位配置
│   ├── core/               # 纯逻辑（无 DOM / 无平台 API）
│   ├── platform/           # H5 平台适配（存档 / 音效 / 广告占位）
│   └── view/               # 页面、棋盘绘制、输入、主题
├── test/                   # Vitest 单测与验收映射
├── docs/                   # 验收与 UI 走查文档
├── scripts/                # 关卡搜索等工具脚本
└── dist/                   # H5 构建产物
```

---

## 分层架构

```
┌─────────────────────────────────────────┐
│  main.ts + view/pages（Boot/Home/Map/…） │  页面导航与交互
├─────────────────────────────────────────┤
│  view/BoardView + input + themeSystem   │  绘制 / 指针 / 主题 Token
├─────────────────────────────────────────┤
│  platform/（H5：存档 / 音效 / 广告占位）   │  浏览器能力封装
├─────────────────────────────────────────┤
│  core/（board · solve · rating）         │  纯规则，禁止依赖上层
├─────────────────────────────────────────┤
│  config/（ruleset · levels · ads）       │  数值与关卡数据
└─────────────────────────────────────────┘
```

**约束：**

| 层 | 可依赖 | 禁止 |
|----|--------|------|
| `core` | 仅自身 + 必要类型 | `view` / `platform` / DOM |
| `config` | `core` 类型、规则常量 | 页面与平台实现细节 |
| `platform` | `config`（如广告位） | 玩法算法、页面 DOM |
| `view` | `core` / `config` / `platform` 公开出口 | 绕过适配器散落浏览器特殊 API |

---

## `src/` 详解

### `src/main.ts`

应用启动：

1. `ensureLevelsReady()` 校验关卡  
2. `setPlatform(createDetectedPlatform())` 注入 H5 适配器  
3. `initSaveStore` + `setSettingsProvider`  
4. 组装 `Navigator`：Boot → Home / Map / Match / ThemePreview  
5. 挂载竖屏提示、页面隐藏时落盘  

### `src/config/` — 配置

| 路径 | 职责 |
|------|------|
| `ruleset.ts` | 规则集 ID、星级、提示消耗、触摸阈值等 |
| `levels/data.ts` | **55 关**扁平数据（`makeLevel` + 官方 `solution`） |
| `levels/index.ts` | `LEVELS` / `getLevel` / `getNextLevel` / `ensureLevelsReady` |
| `levels/validate.ts` | 关卡合法性校验 |
| `ads.ts` | 激励广告占位 ID（H5） |
| `index.ts` | 配置层出口 |

关卡坐标统一为 `[row, col]`；`cells` 由 `solution` 派生，避免格子顺序直接暴露解法。

### `src/core/` — 规则核心

| 文件 | 职责 |
|------|------|
| `types.ts` | `CellPos`、`BoardSnapshot`、`LevelConfig`、`StarRating` 等 |
| `geometry.ts` | 格子键、正交邻接、邻居表 |
| `board.ts` | `createBoard`：走子、撤销、回退路径长度、胜负 / 死路 |
| `solve.ts` | 哈密顿路径求解、`isValidHamiltonPath` |
| `rating.ts` | 按撤销次数 / 是否用提示评星 |
| `index.ts` | 对外唯一出口 |

玩法算法集中在此；换 UI 时优先保持本层不变。

### `src/platform/` — H5 适配

| 文件 | 职责 |
|------|------|
| `types.ts` | `PlatformAdapter` / `UnifiedPlatform` / 广告与存储接口 |
| `adapter.ts` | `createDetectedPlatform`、`createGameAdapter`（固定 H5） |
| `impl-h5.ts` | 浏览器实现（localStorage、震动、分享占位等） |
| `stub.ts` | 测试 / 简单场景占位适配器 |
| `save/SaveStore.ts` | 存档读写（键 `yibilian:save`）；损坏时重置进度、尽量保留设置 |
| `audio.ts` | 音效占位 |
| `adUi.ts` | 激励广告展示桥；view 注册 UI Presenter |
| `settingsBridge.ts` | 音效 / 震动 / 特效开关桥接 |
| `auth.ts` / `cloud.ts` | 登录 / 云存档空实现（预留） |
| `touch.ts` | 触摸相关辅助 |
| `index.ts` | 平台层统一出口（业务只从此 import） |

### `src/view/` — 界面与交互

#### 页面（`pages/`）

| 模块 | 说明 |
|------|------|
| `Navigator.ts` | 页面栈 / 切换 |
| `BootPage.ts` | 启动加载 |
| `HomePage.ts` | 首页：进度、继续游戏、设置四宫格 |
| `MapPage.ts` | 选关列表（长按可看官方解预览等） |
| `MatchPage.ts` | 对局：HUD、棋盘、重置、结算、引导 |
| `ThemePreviewPage.ts` | 主题预览（调试用） |
| `types.ts` | `Page` / `PageId` |

#### 棋盘与输入

| 模块 | 说明 |
|------|------|
| `BoardView.ts` | Canvas 绘制格子、路径、端点呼吸、提示高亮等 |
| `boardLayout.ts` | 布局纯函数：包围盒缩放、命中坐标（与绘制共用） |
| `input/PointerInput.ts` | pointer 事件统一处理 |
| `input/BoardPlayInput.ts` | 拖拽连线编排；松手校验；沿原路拖回撤销 |
| `input/pathExtend.ts` | 正交步进扩展路径 |
| `input/pathValidate.ts` | 与官方解前缀比对 |

#### 主题与 UI

| 模块 | 说明 |
|------|------|
| `themeSystem/` | **主用** Token：`tokens.ts`、氛围 `atmosphere.ts` |
| `theme.ts` | 再导出 `themeSystem`（兼容旧 import） |
| `theme/` | 历史主题副本，以 `themeSystem` 为准 |
| `ui/chrome.ts` | 页面壳、按钮、安全区 padding、按压缩放 |
| `ui/ResultModal.ts` | 通关结算 |
| `ui/AdPlaceholderModal.ts` | 激励广告占位流程 |
| `ui/GuideBanner.ts` | 新手引导条 |
| `ui/Toast.ts` / `ConfirmModal.ts` | 轻提示 / 确认框 |
| `ui/SolutionPathModal.ts` | 官方路径预览 |
| `ui/PortraitHint.ts` | 矮横屏竖屏提示 |
| `ui/brand.ts` / `icons.ts` | Logo、图标按钮 |
| `hint/` | 提示库存与下一提示格 |
| `progress/ProgressStore.ts` | 解锁、星级、引导状态（基于 SaveStore） |
| `copy/clearPraise.ts` | 通关文案 |
| `fx.ts` / `a11y/contrast.ts` | 动效开关、对比度工具 |

---

## `test/` 测试结构

与 `src` 镜像分层：

| 目录 | 覆盖内容 |
|------|----------|
| `test/core/` | 棋盘走子、求解、冒烟；`fixtures/appendixA.ts` |
| `test/config/` | 关卡数量、连续性、可解性（`validate:levels`） |
| `test/platform/` | H5 适配器、存档序列化 |
| `test/view/` | 布局、路径扩展、提示、广告占位、指针边界、对局流 |
| `test/acceptance/` | 验收用例与实现映射 |

---

## `docs/` · `scripts/`

| 路径 | 说明 |
|------|------|
| `docs/acceptance-checklist.md` | 验收清单 |
| `docs/ui-walkthrough-u6.md` | UI 走查记录 |
| `scripts/*.mts` | 关卡搜索 / 难度挑选等离线工具 |

---

## 常用命令

```bash
npm install

# 本地开发
npm run dev
# 局域网：npm run dev:host

# 测试
npm test
npm run validate:levels

# 构建 → dist/
npm run build

# 预览构建产物
npm run preview
```

---

## 关键数据流（对局）

```
MatchPage
  → createBoard(level)          # core
  → BoardView.render(snapshot)  # Canvas
  → BoardPlayInput + PointerInput
       ↓ move / undo / revert
  → rateLevel(stats)            # 通关评星
  → ProgressStore + SaveStore   # 解锁与落盘
  → ResultModal                 # 结算 UI
```

平台能力（音效、震动、激励广告占位）一律经 `getPlatform()`。

---

## 技术要点速查

- **关卡**：55 关，id `"1"`…`"55"`，难度约每 5 关一档  
- **存档键**：`yibilian:save`  
- **包名**：`yibilian@0.1.0`  
- **竖屏优先**：`index.html` meta + `PortraitHint`  
- **主题**：颜色 / 间距 / 动效集中在 `view/themeSystem/tokens.ts`  

---

## 相关文档

- [验收清单](docs/acceptance-checklist.md)  
- 仓库内任务稿：`一步到位 - 游戏 UI 全面优化开发任务.md`  
