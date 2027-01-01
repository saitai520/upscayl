# 5W2H 分析 —— Where（在哪里：平台、分发、代码位置）

## 一、运行在哪里（用户侧）

**用户的本地桌面，离线运行。** 核心推理进程由 Electron 主进程在本机 spawn（`electron/utils/spawnUpscayl`），图片不出本机。仅新闻/遥测/云功能涉及网络。

### 支持的平台

| 平台 | 最低版本 | 分发格式 | 渠道 |
|------|----------|----------|------|
| Linux | x86_64 主流发行版 | AppImage、deb、rpm、zip、Flatpak、Snap、AUR | Flathub、Snapcraft、AUR、GitHub Releases |
| macOS | 12.0+（universal，含 Apple Silicon） | dmg、zip、pkg、**Mac App Store** | 官网、Homebrew (`brew install --cask upscayl`)、App Store（id6468265473） |
| Windows | 10+ | NSIS 安装包（exe）、zip | 官网、GitHub Releases |

构建配置集中在 `package.json` 的 `build` 段（appId `org.upscayl.Upscayl`），平台专属目录：`resources/mac/`、`resources/win/`、`resources/linux/`、`flatpak/`。

## 二、代码在哪里（仓库结构）

```
upscayl/
├── electron/            # Electron 主进程：窗口、IPC 命令
│   ├── commands/        # 各 IPC 命令实现（放大、批量、模型列表等）
│   ├── utils/           # spawnUpscayl、copyMetadata、savedImagePath 等
│   ├── main-window.ts / preload.ts / index.ts
├── renderer/            # Next.js 渲染层（UI）
│   ├── atoms/           # Jotai 全局状态（模型、日志、设置等 8 个 atom）
│   ├── components/      # UI：sidebar、main-content、ui(shadcn 风格)
│   ├── locales/         # 多语言翻译文件
│   └── pages/ firebase.ts
├── common/              # 前后端共享：ELECTRON_COMMANDS、MODELS、FEATURE_FLAGS
├── models/              # 内置 Real-ESRGAN 模型（.bin/.param）
├── resources/           # 打包资源：bin(ncnn 二进制)、models、icons、平台清单
├── docs/                # 文档站源（mint.json）、Upscayl Cloud API（openapi.yaml）
├── scripts/             # validate-schema 等构建脚本
└── flatpak/ notarize.js # 打包与公证
```

## 三、文档与生态在哪里

- **文档站**：https://docs.upscayl.org（本仓库 `docs/` 即其 Mintlify 源码：`mint.json`、`introduction.mdx`、`troubleshooting/` 等）。
- **相关仓库**：
  - `upscayl/upscayl-ncnn` —— 推理后端（AGPL）
  - `upscayl/custom-models` —— 社区模型仓库
  - GitHub Project board —— Roadmap（`orgs/upscayl/projects/1`）
- **社区**：Telegram（@iamnayam）、X/Twitter（@upscayl）、GitHub Issues。
- **云服务**：Upscayl Cloud（API 文档在 `docs/api/`：`start-a-new-task.mdx`、`get-task-status.mdx` 等，OpenAPI 规范 `docs/openapi.yaml`）——与本地应用互补的在线付费端。

## 四、数据在哪里（用户侧路径）

- 输出图片：用户选择或默认的输出文件夹（`SaveOutputFolderToggle`、`savedImagePath`）。
- 自定义模型：用户指定文件夹（`customModelsPathAtom`）。
- 应用设置：electron-settings 持久化（`electron/utils/localStorage`）。
- 日志：应用内日志面板（`logAtom` → `LogArea` 组件）+ electron-log 文件日志。
