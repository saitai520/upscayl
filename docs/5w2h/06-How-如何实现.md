# 5W2H 分析 —— How（如何实现、如何工作）

## 总体架构

```
┌─────────────────────────────────────────────┐
│  renderer/ (Next.js + React, 窗口内 UI)      │
│   atoms(Jotai 状态) ←→ components(界面)      │
│        │  IPC（ELECTRON_COMMANDS，preload 白名单）│
├────────┼─────────────────────────────────────┤
│  electron/ (主进程)                          │
│   commands/ ── spawnUpscayl() ──────────┐    │
└─────────┼───────────────────────────────┼────┘
          │                               ▼
   sharp/exiftool(图像预处理、EXIF)   upscayl-ncnn 二进制
                                    (Real-ESRGAN 模型 × Vulkan GPU)
                                          │
                                          ▼
                                   输出图片 + 系统通知
```

## 一次放大的完整流程

1. **用户选图/选文件夹** → UI 设置模型、放大倍数（2x/3x/4x）、输出格式（`SelectImageFormat`、`SelectImageScale`）。
2. **渲染层发 IPC 命令** → `common/ELECTRON_COMMANDS` 定义命令名，`preload.ts` 白名单暴露给窗口。
3. **主进程处理**（`electron/commands/`）：
   - 读取设置（GPU ID、tile size、是否 Double Upscayl）；
   - `spawnUpscayl` 启动 `resources/bin/` 下的 ncnn 二进制，传入模型路径（`resources/models/`）、输入输出路径与参数。
4. **ncnn 推理**：Real-ESRGAN 模型在 Vulkan GPU 上分 tile 执行超分辨率；大图切片以防显存溢出（`InputTileSize`）。
5. **后处理**：`sharp` 写出目标格式并压缩（`InputCompression`），`copyMetadata` 用 exiftool 回写 EXIF。
6. **反馈**：进度/错误写回渲染层 `logAtom`（`LogArea` 显示），完成后 `showNotification` 弹系统通知。
7. **可选 Double Upscayl**：重复第 3–5 步一次，实现 8x–16x（`doubleUpscaylAtom`）。

## 关键设计决策

| 决策 | 实现方式 | 好处 |
|------|----------|------|
| 推理与 UI 解耦 | ncnn 独立二进制，主进程 spawn | 崩溃不拖垮 UI；换模型/后端只需换二进制 |
| 共享常量层 | `common/`（命令名、模型表、feature flags、路径工具） | 主进程与渲染层类型/常量单一来源 |
| 状态原子化 | Jotai atoms（`renderer/atoms/`） | 设置、日志、模型选择跨组件共享且可持久化 |
| 单代码多渠道 | `feature-flags.ts` 的 `APP_STORE_BUILD` 用 sed 在构建时切换（`enable-store`/`disable-store` 脚本） | GitHub 版与 App Store 版同源 |
| 自动更新 | `electron-updater` + GitHub Releases | 用户无缝升级；macOS 额外走 `notarize.js` 公证 |

## 如何开发（贡献者视角）

```sh
git clone https://github.com/upscayl/upscayl && cd upscayl
npm install          # 依赖（Node 18，推荐用 Volta 锁版本，见 volta 字段）
npm run start        # tsc 编译主进程 + electron . 启动，日志进终端
npm run dist         # 完整打包（tsc → validate-schema → next build → electron-builder）
npm run dist:appimage / dist:dmg / dist:msi / dist:flatpak ...  # 单平台目标
npm run publish-app  # 维护者发布（需 GH_TOKEN）
```

- 类型检查：`npm run tsc`；打包前跑 `scripts/validate-schema.js`（ajv 校验）。
- macOS 三种构建变体：`mac-dev.json`（开发）、`mas.json`（App Store）、默认 dmg——通过 `-c` 参数切换。

## 如何扩展模型

官方提供两条路（README + `docs/Model-Conversion-Guide.md`）：
1. 直接下载社区模型放进自定义模型文件夹（`CustomModelsFolderSelect`）；
2. 把自己的 PyTorch 模型转换为 NCNN 格式（.param/.bin），Upscayl 启动时扫描并加载（`initCustomModels`、`customModelIdsAtom`）。
