#!/usr/bin/env node
/**
 * Upscayl CLI — reuses the packaged upscayl-bin engine (same as the GUI).
 *
 * Usage:
 *   node cli/upscayl-cli.js -i photo.jpg [options]
 *   node cli/upscayl-cli.js -i ./photos -o ./upscaled [options]
 *
 * Options:
 *   -i <path>     Input image file or folder (required)
 *   -o <path>     Output file/folder (default: same folder as input)
 *   -s <2|3|4>    Scale (default 4)
 *   -n <name>     Model name (default upscayl-standard-4x; see resources/models)
 *   -m <path>     Models folder (default resources/models)
 *   -g <id>       GPU ID
 *   -f <fmt>      Output format: png|jpg|webp (default png)
 *   -w <px>       Custom output width (overrides -s)
 *   -c <0-100>    Compression (jpg/webp)
 *   -t <px>       Tile size
 *   -x            TTA mode (slower, better)
 *   --double      Double Upscayl (two passes, ~scale^2)
 *   --overwrite   Re-upscale even if output already exists
 *
 * Output naming matches the GUI: <name>_upscayl_<scale>x_<model>.<ext>
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const REPO_ROOT = path.join(__dirname, "..");

// Same mapping as electron/utils/get-device-specs.ts (self-contained: that file imports electron)
function platformDir() {
  switch (process.platform) {
    case "darwin": return "mac";
    case "win32": return "win";
    default: return "linux";
  }
}

const execPath = path.join(REPO_ROOT, "resources", platformDir(), "bin", `upscayl-bin${process.platform === "win32" ? ".exe" : ""}`);
const defaultModelsPath = path.join(REPO_ROOT, "resources", "models");

function parseArgs(argv) {
  const o = { scale: "4", model: "upscayl-standard-4x", format: "png", modelsPath: defaultModelsPath };
  const needValue = new Set(["-i", "-o", "-s", "-n", "-m", "-g", "-f", "-w", "-c", "-t"]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--double") o.double = true;
    else if (a === "--overwrite") o.overwrite = true;
    else if (a === "-x") o.tta = true;
    else if (needValue.has(a)) o[a.slice(1)] = argv[++i];
    else { console.error(`Unknown argument: ${a}`); process.exit(1); }
  }
  if (!o.i) { console.error("Missing required -i <input>"); process.exit(1); }
  return o;
}

// common/check-model-scale.ts twin (that package is TypeScript, cannot be imported)
function modelScale(model) {
  const n = model.toLowerCase();
  return n.includes("x2") || n.includes("2x") ? "2" : n.includes("x3") || n.includes("3x") ? "3" : "4";
}

// Mirrors the GUI naming in electron/commands/image-upscayl.ts
function outputPaths(input, out, scale, model, format, customWidth) {
  const dir = out ? out : path.dirname(input);
  const base = path.basename(input, path.extname(input));
  const tag = customWidth ? `${customWidth}px` : `${scale}x`;
  return { outputDir: dir, outFile: path.join(dir, `${base}_upscayl_${tag}_${model}.${format}`) };
}

function buildArgs({ input, output, scale, model, modelsPath, gpuId, format, customWidth, compression, tileSize, tta }) {
  // Mirror of electron/utils/get-arguments.ts (cannot be imported: it pulls in electron)
  const includeScale = modelScale(model) !== scale && !customWidth;
  return [
    "-i", input, "-o", output,
    ...(includeScale ? ["-s", scale] : []),
    "-m", modelsPath, "-n", model,
    ...(gpuId ? ["-g", gpuId] : []),
    "-f", format,
    ...(customWidth ? ["-w", customWidth] : []),
    ...(compression !== undefined ? ["-c", compression] : []),
    ...(tileSize ? ["-t", String(tileSize)] : []),
    ...(tta ? ["-x"] : []),
  ];
}

function run(args) {
  return new Promise((resolve, reject) => {
    const p = spawn(execPath, args, { stdio: ["ignore", "inherit", "inherit"] });
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`upscayl-bin exited with code ${code}`))));
    p.on("error", reject);
  });
}

async function copyMetadata(originalFile, outputFile) {
  // Same approach as electron/utils/copy-metadata.ts; best effort
  try {
    const { exiftool } = require("exiftool-vendored");
    await exiftool.write(outputFile, {}, { writeArgs: ["-overwrite_original_in_place", "-tagsFromFile", originalFile] });
  } catch (e) {
    console.warn(`⚠️  Could not copy metadata: ${e.message}`);
  }
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(execPath)) {
    console.error(`Engine binary not found: ${execPath}\nRun update_upscayl_ncnn_binaries.sh or download upscayl-ncnn binaries.`);
    process.exit(1);
  }
  const input = path.resolve(o.i);
  if (!fs.existsSync(input)) { console.error(`Input not found: ${input}`); process.exit(1); }
  const isBatch = fs.statSync(input).isDirectory();
  if (o.double && isBatch) { console.error("--double only supports a single input image"); process.exit(1); }

  const { outputDir, outFile } = outputPaths(input, o.o && path.resolve(o.o), o.scale, o.model, o.format, o.w);
  fs.mkdirSync(isBatch ? outputDir : path.dirname(outputDir), { recursive: true });

  if (fs.existsSync(outFile) && !o.overwrite) {
    console.log(`✅ Already upscayled, skipping: ${outFile}`);
    return;
  }

  const common = { scale: o.s, model: o.n, modelsPath: o.m, gpuId: o.g, format: o.f, customWidth: o.w, compression: o.c, tileSize: o.t, tta: o.x };

  if (isBatch) {
    console.log(`⬆️  Batch upscaling ${input} -> ${outputDir}`);
    await run(buildArgs({ input, output: outputDir, ...common }));
    console.log(`✅ Done: ${outputDir}`);
    return;
  }

  if (o.double) {
    // Two-pass, mirrors electron/commands/double-upscayl.ts: first pass without compression/custom width
    const midFile = outFile.replace(/\.[^/.]+$/, ".png");
    console.log(`⬆️  Pass 1/2 -> ${midFile}`);
    await run(buildArgs({ input, output: midFile, ...common, compression: undefined, customWidth: undefined }));
    console.log("⬆️  Pass 2/2");
    await run(buildArgs({ input: midFile, output: midFile, ...common, scale: o.s, customWidth: o.w }));
    if (midFile !== outFile) fs.renameSync(midFile, outFile);
    await copyMetadata(input, outFile);
    console.log(`✅ Done: ${outFile}`);
    return;
  }

  console.log(`⬆️  Upscaling ${input} -> ${outFile}`);
  await run(buildArgs({ input, output: outFile, ...common }));
  await copyMetadata(input, outFile);
  console.log(`✅ Done: ${outFile}`);
}

main().catch((e) => { console.error(`❌ ${e.message}`); process.exit(1); });
