# Upscayl CLI 使用指南

Upscayl 官方只提供 GUI。本仓库附带一个社区 CLI 脚本 [`cli/upscayl-cli.js`](../cli/upscayl-cli.js)，它**直接复用 GUI 打包的同一个推理引擎**（`resources/<os>/bin/upscayl-bin`，即 [upscayl-ncnn](https://github.com/upscayl/upscayl-ncnn)），效果与 GUI 完全一致，且无需安装任何额外依赖。

## 前提条件

- Node.js（项目要求 18，推荐用 [Volta](https://volta.sh) 锁版本）
- 一块支持 Vulkan 的 GPU（与 GUI 相同的硬性要求）
- 引擎二进制已就位：`resources/<os>/bin/upscayl-bin`（缺失时运行 `update_upscayl_ncnn_binaries.sh` 或从 upscayl-ncnn Release 下载）
- 模型目录：`resources/models/`（默认）
- EXIF 回写依赖 `exiftool-vendored`（`npm install` 后自动可用，失败时仅警告、不影响输出）

## 用法

```sh
node cli/upscayl-cli.js -i <输入> [选项]
```

`-i` 可以是单张图片，也可以是一个文件夹（文件夹即批量处理）。

### 参数一览

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `-i <path>` | 输入图片或文件夹（**必填**） | — |
| `-o <path>` | 输出文件/文件夹 | 与输入同目录 |
| `-s <2\|3\|4>` | 放大倍数 | `4` |
| `-n <name>` | 模型名（见 `resources/models/` 下的 `.param/.bin` 文件名） | `upscayl-standard-4x` |
| `-m <path>` | 模型目录（可指向自定义模型文件夹） | `resources/models` |
| `-g <id>` | GPU ID | 自动 |
| `-f <png\|jpg\|webp>` | 输出格式 | `png` |
| `-w <px>` | 自定义目标宽度（覆盖 `-s`） | — |
| `-c <0-100>` | 压缩率（jpg/webp） | — |
| `-t <px>` | 切片大小（显存不足时调小） | — |
| `-x` | TTA 模式（更慢、更精细） | 关 |
| `--double` | 双倍放大（两遍推理，约 倍数²） | 关 |
| `--overwrite` | 输出已存在时重新放大，而不是跳过 | 关 |

### 示例

```sh
# 单张图，默认 4x + upscayl-standard，输出在原图旁
node cli/upscayl-cli.js -i photo.jpg

# 批量：整个文件夹 2x，输出到指定目录，jpg 格式
node cli/upscayl-cli.js -i ./photos -o ./upscaled -s 2 -f jpg

# 双倍放大（约 16x）+ TTA
node cli/upscayl-cli.js -i photo.jpg --double -x

# 使用自定义模型 + 指定 GPU + 小 tile
node cli/upscayl-cli.js -i photo.jpg -n remacri-4x -m ~/my-models -g 1 -t 256

# 按目标宽度放大（如 4000px），webp 输出
node cli/upscayl-cli.js -i photo.jpg -w 4000 -f webp -c 90
```

## 输出规则

- **命名与 GUI 一致**：`<原文件名>_upscayl_<倍数>x_<模型名>.<格式>`；使用 `-w` 时为 `<原文件名>_upscayl_<宽度>px_<模型名>.<格式>`。
- 输出已存在时默认**跳过**（与 GUI 行为一致），加 `--overwrite` 强制重跑。
- 单张图处理后会把原图的 EXIF 元数据回写到输出（与 GUI 的 `copyMetadata` 相同方式）；批量模式不做逐文件 EXIF 回写。
- `--double` 仅支持单张输入；第一遍以 png 中间产物落地，第二遍原地放大后再改名为最终格式。

## 与 GUI 的关系

| | GUI | CLI |
|---|---|---|
| 推理引擎 | `resources/bin/upscayl-bin` | 同一个二进制 |
| 参数拼装 | `electron/utils/get-arguments.ts` | 其镜像（CLI 内联，因该模块依赖 electron 无法直接导入） |
| 输出命名 | `electron/commands/image-upscayl.ts` | 一致 |
| EXIF 回写 | `electron/utils/copy-metadata.ts` | 一致（尽力而为） |
| 系统通知 / 进度条 | 有 | 无（终端日志代替） |

## 故障排查

- **`Engine binary not found`**：运行仓库根目录的 `update_upscayl_ncnn_binaries.sh` 下载对应平台的二进制。
- **进程异常退出**：多为 GPU 不支持 Vulkan 或显存不足——尝试 `-t 128`（更小切片）、换 `-g` 指定显卡，或参考 [Compatibility-List.md](Compatibility-List.md)。
- **模型加载失败**：确认 `-n` 传入的名字与模型目录下 `.param` 文件名一致；自定义模型目录用 `-m` 指定。

## 验证状态

脚本已通过 `node --check` 语法检查；真实引擎端到端运行尚未在本机执行过。首次使用建议先用小图试跑：

```sh
node cli/upscayl-cli.js -i to_upscale.jpeg -o /tmp -s 2 -t 256
```
