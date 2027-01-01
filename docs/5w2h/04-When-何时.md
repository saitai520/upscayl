# 5W2H 分析 —— When（时间线与生命周期）

## 项目时间线（关键节点）

| 时间 | 事件 |
|------|------|
| 2022 年 | 项目启动；Linux 优先（keywords、AUR/Flathub 渠道最先建立） |
| 2022 年末 | macOS、Windows 版本跟进；Telegram/Twitter 社区渠道建立（README 中的 @iamnayam、@upscayl） |
| 2023 年 | 上架 Mac App Store（App ID `id6468265473`）；引入 macOS 签名/公证流程（`notarize.js`） |
| 2024–2025 | 持续迭代：模型更新、自定义模型支持、i18n（`renderer/locales/` 多语言 PR） |
| 2025 年末–2026 | **v2.15.0**（当前版本，README 顶部 "v2.15 is out!"）；电子-updater 修复、语言切换器修复等近期提交 |

## 生命周期位置

项目处于 **成熟维护期**：
- 不是原型期——功能面已完整（批量、双倍放大、自定义模型、多格式输出）。
- 不是衰退期——README 仍以 "v2.15 is out! 🥳 Download Now" 开头，Issue/PR 活跃（近期提交：`a00d55f`、`d6e9a36`、`729ce04` 等）。
- 迭代节奏：以 bug 修复、模型更新、翻译贡献为主，大版本重写较少。

## 运行时的"何时"（时间敏感行为）

1. **安装/启动时**：
   - 主进程创建窗口（`electron/createMainWindow`）；
   - 加载自定义模型（`renderer/components/hooks/initCustomModels`）；
   - 首次使用显示引导对话框（`renderer/components/main-content/OnboardingDialog`）。
2. **每次放大时**：Electron 主进程 spawn upscayl-ncnn 二进制（`electron/utils/spawnUpscayl`），按 tile 切片处理大图，进度日志写入 `logAtom`。
3. **保存时**：确定输出路径（`electron/utils/savedImagePath`）、复制 EXIF（`copyMetadata`）、系统通知（`showNotification`）。
4. **定期/联网时**：拉取新闻与公告（`newsAtom`、`showNewsModalAtom`、`news.md`）；`electron-updater` 检查 GitHub Releases 的新版本。
5. **发布时**：维护者运行 `npm run publish-app` 系列脚本（见 `package.json`），macOS 走签名 + 公证，GitHub Releases 自动发布并触发 `electron-updater` 升级提示。

## 版本节奏的特点

- 采用语义化版本但节奏松散（小版本滚动修复，重要模型/UI 更新跳中版本）。
- App Store 版与 GitHub 版通过编译期 feature flag（`common/feature-flags.ts` 的 `APP_STORE_BUILD`）分叉，同一份代码、两条发布时间线。
