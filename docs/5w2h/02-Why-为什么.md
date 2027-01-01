# 5W2H 分析 —— Why（为什么做这个项目）

## 存在的动因

### 1. 填补"Linux 上没有好用的 AI 放大工具"的空白

`package.json` 的 keywords 直接说明了出身：`"Linux image upscale", "Topaz Gigapixel", "Linux", "KDE", "Gnome"`。
当时的现状是：

- **商业软件贵且封闭**：Topaz Gigapixel 等工具价格高（约 $79+）、闭源、且对 Linux 支持差。
- **开源方案没有 GUI**：Real-ESRGAN 本身只有命令行，普通用户不会配置 Python 环境、CUDA、模型文件。
- Upscayl 的答案：把 **Real-ESRGAN（学术成果）+ NCNN/Vulkan（推理框架）+ Electron（跨平台 GUI）** 三者打包成一个"下载即用"的桌面应用。

### 2. FOSS（自由开源软件）理念

README Roadmap 中写着直白的目标：*"Make the whole world use FOSS (WIP 🚧)"*。
项目选择 **AGPL-3.0** 协议，并刻意让推理后端（upscayl-ncnn）同样开源，避免"GUI 开源但核心闭源"的伪开源。通过 macOS App Store 付费版和赞助（Warp、Requestly 等）+ 捐赠按钮（`DonateButton` 组件）维持可持续性，而不是靠闭源收费。

### 3. 隐私优先

所有放大都在本地 GPU 完成（README FAQ：*"uses Real-ESRGAN and Vulkan architecture"*），图片不出用户机器。这与依赖云端 API 的工具形成差异化卖点。遥测也只使用匿名的 PostHog 统计。

## 为什么用这套技术选型（而非其他）

| 决策 | 备选方案 | 选择理由 |
|------|----------|----------|
| Electron + Next.js | Qt / GTK / Tauri | 开发者熟悉 Web 技术栈；一套代码覆盖 Linux/macOS/Windows 三平台；跨平台 UI 组件生态（Radix/daisyUI）成熟 |
| NCNN + Vulkan | PyTorch + CUDA | 无需用户安装 Python/CUDA；Vulkan 让 AMD/Intel/NVIDIA 显卡通用；产物是单个静态二进制，便于 `resources/bin/` 打包 |
| Real-ESRGAN | 其他 SR 模型 | 当时效果与速度平衡最好、社区模型生态丰富，且许可证与 FOSS 目标兼容 |
| Jotai 状态管理 | Redux/Zustand | 桌面应用的设置/日志/模型选择等状态天然适合原子化拆分（见 `renderer/atoms/` 的 8 个 atom） |

## 解决的核心矛盾

> **"AI 超分辨率技术很强" 与 "普通人用不上" 之间的落差。**

Upscayl 做的事情就是把这中间的每一层（环境配置、模型下载、GPU 兼容、命令行调用）全部吃掉，剩下一个拖图 → 点按钮 → 出图的界面。
