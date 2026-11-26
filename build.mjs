// 构建脚本：把 src/ 下的 TypeScript 打成单个 bundle，再内联进模板，输出根目录的 index.html。
// 用法：node build.mjs（一次性） / node build.mjs --watch（监听改动）
import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const watch = process.argv.includes("--watch");
const MARKER = "<!-- APP -->";

const options = {
  entryPoints: [path.join(root, "src/main.ts")],
  bundle: true,
  format: "esm",
  target: "es2020",
  write: false,
  legalComments: "none",
  logLevel: "info"
};

function inline(js) {
  const tpl = fs.readFileSync(path.join(root, "src/index.html"), "utf8");
  if (!tpl.includes(MARKER)) throw new Error("src/index.html 缺少 " + MARKER + " 占位");
  const out = tpl.replace(MARKER, () => '<script type="module">\n' + js + "\n</script>");
  fs.writeFileSync(path.join(root, "index.html"), out);
  console.log("built index.html", (Buffer.byteLength(out) / 1024 / 1024).toFixed(2), "MB");
}

if (watch) {
  const ctx = await esbuild.context({
    ...options,
    plugins: [{ name: "inline-html", setup(b) { b.onEnd(res => { if (!res.errors.length) inline(res.outputFiles[0].text); }); } }]
  });
  await ctx.watch();
  console.log("watching src/ ...");
} else {
  const res = await esbuild.build(options);
  inline(res.outputFiles[0].text);
}
