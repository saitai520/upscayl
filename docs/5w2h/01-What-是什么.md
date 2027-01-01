# 5W2H 分析 —— What（这是什么项目）

## 前置概念：图片放大是什么

图片放大（Image Upscaling，学术上称超分辨率 Super-Resolution）就是把低分辨率小图变成更大尺寸、同时保持清晰。

- **传统插值放大**（最近邻、双线性）：只是把原有像素"均匀铺开"，画面变大但变糊、细节丢失——相当于把马赛克拉大。
- **AI 放大**：用神经网络从海量"小图 ↔ 高清原图"数据对中学习规律，**推理出（猜出）原本不存在的细节**（头发丝、文字边缘、皮肤纹理）来填补放大空隙。README 原话："guessing what the details could be"。
- **Upscayl 的实现**：Real-ESRGAN 模型在本地 GPU（Vulkan）上推理，2x/3x/4x 对应模型原生倍数（`common/check-model-scale.ts`）；更高倍数靠 Double Upscayl 连过两遍模型。
- **典型用途**：老照片放大打印、小图标/截图适配高清屏与印刷、压缩画面的细节恢复。

一句话：普通放大是"把像素拉大"，AI 放大是"拉大的同时把缺失细节补回来"。

## 一句话定义

**Upscayl 是一个免费开源（AGPL-3.0）的跨平台 AI 图像放大器（Image Upscaler）**，用于将低分辨率图片放大并增强细节，而传统插值算法放大后会模糊、失真。

> 官方描述（README）：*"Upscayl lets you enlarge and enhance low-resolution images using advanced AI algorithms. Enlarge images without losing quality."*

## 产品形态

| 维度 | 内容 |
|------|------|
| 应用类型 | 桌面 GUI 应用（Electron） |
| 当前版本 | 2.15.0 |
| 官网 | https://upscayl.org |
| 仓库 | https://github.com/upscayl/upscayl |
| 协议 | AGPL-3.0（含 Real-ESRGAN 模型的独立许可文件） |

## 核心功能

1. **AI 图像放大**：基于 Real-ESRGAN 系列模型（NCNN 推理后端，见 [upscayl-ncnn](https://github.com/upscayl/upscayl-ncnn)），支持 2x/3x/4x 放大，通过 Vulkan 调用 GPU 加速。
2. **双倍放大（Double Upscayl）**：串联两次放大，实现最高 16x（`doubleUpscaylAtom`，见 `renderer/atoms/`）。
3. **多模型选择**：内置模型存放在 `models/` 与 `resources/models/`，还支持加载用户自定义模型（`customModelIdsAtom`、`customModelsPathAtom`）。
4. **批量处理**：对整个文件夹的图片批量放大。
5. **图像格式与压缩控制**：输出格式可选 PNG/JPG/WEBP（`VALID_IMAGE_FORMATS`，见 `renderer/lib/`），可调压缩率、自定义分辨率、GPU ID、切片大小（`renderer/components/sidebar/settings-tab/` 下的 `InputCompression`、`InputCustomResolution`、`InputGpuId`、`InputTileSize` 等）。
6. **元数据保留**：使用 `exiftool-vendored` 复制原图 EXIF（`electron/utils/copyMetadata`）。
7. **前后对比视图**：`react-compare-slider` 展示放大前后效果。

## 技术栈

- **前端/渲染层**：Next.js 15 + React 18 + TypeScript + Tailwind CSS + daisyUI，状态管理用 Jotai（`renderer/atoms/`），UI 组件基于 Radix UI + shadcn 风格组件（`renderer/components/ui/`）。
- **桌面壳**：Electron 33（主进程代码在 `electron/`，命令在 `electron/commands/`，通过 `electron-next` 集成）。
- **推理后端**：upscayl-ncnn（Real-ESRGAN 的 NCNN/Vulkan 移植），以二进制形式随应用打包（`resources/bin/`，更新脚本 `update_upscayl_ncnn_binaries.sh`）。
- **辅助服务**：Firebase（云端模型/新闻同步，`renderer/firebase.ts`、`newsAtom`）、PostHog（匿名使用统计）、electron-updater（自动更新）。

## 它不是什么（边界）

- 不是在线服务——核心放大完全在本地 GPU 上离线完成，图片不上传。
- 不是通用图像编辑器——只做放大/增强，不含裁剪、调色等编辑功能。
- 不依赖云端 AI API——与依赖云模型的同类产品（如 Topaz Gigapixel）路线不同。
