# 5W2H 分析 —— How much / How many（成本与数量）

## 一、用户侧成本

### 金钱成本：0（GitHub 版）

| 渠道 | 价格 |
|------|------|
| GitHub Releases / 官网下载 | **免费**，无功能限制 |
| Mac App Store 版 | 付费下载（项目的主要直接收入来源，同代码 `APP_STORE_BUILD` 分叉） |
| Upscayl Cloud | 云端增值服务，另计（API 见 `docs/openapi.yaml`） |

### 硬件成本

- 必需：一块 **Vulkan 兼容 GPU**（README 明示；部分核显不可用）。
- 经验参考：显存越大可设 tile 越大、速度越快；无独显的机器可能完全跑不动。

### 时间成本

- 安装：下载即用，无环境配置（对比自己配 Real-ESRGAN 的 Python/CUDA 环境，这是最大价值点）。
- 单张放大：几秒到几十秒（视分辨率、倍数、GPU），批量与 16x（Double Upscayl）按倍数叠加耗时。

## 二、开发侧成本

### 代码量级

| 部分 | 内容 | 规模感 |
|------|------|--------|
| `renderer/` | Next.js UI：组件、atoms、locales（多语言）、firebase | 项目主体，几十个组件 |
| `electron/` | 主进程 commands + utils | 中等，逻辑集中在 IPC 命令 |
| `common/` | 共享常量与工具 | 很小（一个文件一个职责） |
| `models/` + `resources/models/` | NCNN 模型（.bin/.param） | 二进制资产，x2/x3/x4 |
| `docs/` | Mintlify 文档站 + Cloud API | 文档即代码 |

### 依赖数量

- **运行时依赖 22 个**（`package.json` dependencies）：UI 类（Radix×5、daisyUI、lucide、react-select 等）、状态（jotai）、桌面集成（electron-updater/settings/log/next）、图像（sharp 经 electron-builder unpack、exiftool-vendored）、云（firebase、posthog-js）。
- **开发依赖 17 个**：electron 33、electron-builder 25、next 15、tailwind 3、typescript 等。
- 依赖面偏大（Firebase + PostHog 等云依赖与"本地优先"定位有一定张力），但核心放大链路不依赖它们。

### 构建与发布成本

- 一次完整发布 = `tsc` → `validate-schema` → `next build` → electron-builder，需为 Linux/macOS/Windows 分别产出 **10+ 种包格式**（AppImage/deb/rpm/zip/Flatpak/dmg/pkg/NSIS/MAS…）。
- macOS 额外成本：Apple 开发者证书、签名、公证（`notarize.js`）、App Store 审核流程。
- 无自动化测试框架（仓库中没有测试目录/脚本）——质量主要靠 `tsc` 严格类型 + ajv schema 校验 + 用户反馈，这是最主要的隐性维护成本来源。

### 运营成本

- 网站/文档站（upscayl.org、docs.upscayl.org，Mintlify）；
- Firebase/PostHog 免费额度内运行；
- 收入模型：App Store 付费 + 赞助（Warp、Requestly）+ 捐赠（`DonateButton`），用于对冲签名证书、开发者账号、设备测试等固定开销。

## 三、性价比小结

| 对比对象 | 价格 | 隐私 | 平台 |
|----------|------|------|------|
| **Upscayl** | 免费/低价 MAS | 本地处理 | Linux/macOS/Win |
| Topaz Gigapixel | ~$79+ | 本地 | macOS/Win（Linux 弱） |
| 在线放大服务 | 订阅制 | 需上传照片 | 浏览器 |

Upscayl 的核心商业逻辑：**用"免费 + 本地 + 覆盖 Linux"换取社区规模，再把规模转化为赞助、捐赠与 App Store 收入**。
