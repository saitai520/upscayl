# 5W2H 分析 —— Who（谁做的、给谁用）

## 项目方

| 角色 | 人/组织 | 信息 |
|------|---------|------|
| 作者/维护者 | **Nayam Amarshe** | GitHub: [@NayamAmarshe](https://github.com/NayamAmarshe)，`package.json` 的 author |
| 联合维护者 | **TGS963** | GitHub: [@TGS963](https://github.com/TGS963)，`package.json` contributors 之一 |
| 组织 | Upscayl Team（GitHub org: `upscayl`） | 发布渠道：GitHub Releases、官网、Flathub、Snapcraft、AUR、Homebrew、Mac App Store |
| 赞助商 | Warp、Requestly | README 首页展示 |
| 社区贡献者 | 众多 | 例如 #1332 波兰语翻译、#1356 README 更新等 PR；UI 支持多语言（`renderer/locales/`） |

## 目标用户（按优先级）

### 1. Linux 桌面用户（最初的锚点用户）
项目的出发点人群。通过 Flathub / Snap / AUR / AppImage / deb / rpm 全渠道覆盖，README 中 Linux 安装部分也写得最详细。

### 2. 内容创作者与摄影爱好者
需要把旧照片、截图、素材放大用于印刷或展示，关心细节质量和 EXIF 保留（`copyMetadata`）。macOS dmg / App Store 版本主要服务这部分人。

### 3. 希望掌控隐私与成本的普通用户
不想把照片上传到在线放大网站、不想订阅付费工具的人。核心承诺是"本地处理、完全免费"。

### 4. 进阶/极客用户
- 加载自定义模型（`CustomModelsFolderSelect`、官方 [custom-models 仓库](https://github.com/upscayl/custom-models)）
- 自己转换模型（`docs/Model-Conversion-Guide.md`）
- 调 GPU ID、tile size、压缩率等参数

### 5. 开发者/贡献者
README 提供完整的开发指引：`npm install && npm run start`，构建用 `npm run dist`（脚本在 `package.json`，覆盖 AppImage/dmg/NSIS 等十余种目标）。

## 用户需要具备的条件（硬性门槛）

- **一块支持 Vulkan 的 GPU**（README 明确警告：*"You'll need a Vulkan compatible GPU"*，很多核显不行，但"试了也无害"）。
- 操作系统：Windows 10+ / macOS 12+ / 主流 Linux 发行版。

## 利益相关方速览

- **上游依赖**：Real-ESRGAN（模型）、Tencent ncnn（推理框架）、Electron/Next.js 社区。
- **收入方**：Mac App Store 付费下载（`dist:mas` 构建链 + `feature-flags.ts` 的 `APP_STORE_BUILD`）、赞助、捐赠。
- **下游**：Upscayl Cloud API（`docs/api/`、`docs/openapi.yaml`）和 UpscaylCloudModal 所指向的云端增值服务。
