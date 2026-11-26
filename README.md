# AnatomyLens · 解剖透镜

用摄像头实时「透视」你自己：镜头里看到的不只是脸和手，还有皮下的颅骨、脑、肌肉、眼球和手骨。

打开页面、允许摄像头，解剖模型会跟随你的头部姿态实时贴合，抬起手就能看到指骨随手指屈伸。源码按职责拆分为多个 TypeScript 模块，构建后仍产出**单个 `index.html`**，拷贝即可分发。

> 本项目是面向科普展示与交互设计的可视化作品，不是医疗器械，也不提供任何诊断参考。

- 在线演示：<https://summit05427.github.io/anatomy-lens/>
- 项目说明书：[docs/项目说明书.md](docs/项目说明书.md)（原理、模块、扩展与部署）

## 功能

- **中英双语**：界面文案、解剖标签与诊断数据均可切换中/英，选择记入 `localStorage`，首次访问按浏览器语言自动判断。
- **左侧可折叠控制台**：所有控件收纳在左侧面板内，面板高度等于窗口高度，页面本身不滚动，内容超出时只在面板内部滚动；可折叠成 54px 竖条把画面让给摄像头。
- **头部实时追踪**：基于人脸关键点解算头部位姿，颅骨、脑、肌肉、眼球随转头、点头、倾斜同步运动，张嘴时下颌骨随之开合。
- **手部骨骼追踪**：抬起手即可看到掌骨与指骨跟随关节联动，并用暗色遮罩压住真实的手，让骨骼更清晰。
- **分层控制**：颅骨 / 脑 / 肌肉 / 眼球 / 头部轮廓 / 手骨 可独立开关（配语义化 SVG 图标），另有 Skull、Brain、Muscles、Everything 四个快捷预设。
- **两种观感**：`X-ray`（边缘发光、内部通透）与 `Solid`（实体打光），亮度可调。
- **虚实混合**：`Real me showing through` 控制真实画面的透出比例。
- **六种揭示方式**：整体显示、左半 / 右半 / 上部 / 下部切片，以及跟随指尖的圆形「透视镜」，切片位置可实时滑动。
- **解剖标注**：26 个结构标签自动避让排布、带引线，并按遮挡关系隐藏背面标签。
- **贴脸微调**：整体缩放、宽 / 高 / 深比例、三轴位移共 7 个滑杆，可手动校正模型与面部的贴合度。
- **调试视图**：可显示面部与手部关键点、姿态角、帧率等实时数据。

## 开发与构建

```bash
npm install          # 安装 esbuild / typescript / @types/three
npm run dev          # 监听 src/ 改动，自动重新生成根目录 index.html
npm run build        # 一次性构建，产出根目录 index.html
npm run typecheck    # 可选：tsc --noEmit 静态类型检查
```

构建完成后，用任意静态服务器托管仓库根目录即可预览：

```bash
python -m http.server 8000
# 打开 http://localhost:8000/index.html
```

运行要求：

- 现代浏览器（Chrome / Edge 为主），需支持 WebGL、ES Module 与 `getUserMedia`。
- 摄像头权限。浏览器要求**安全上下文**：`https://` 或 `http://localhost`。
- 首次加载需要访问公网 CDN（three.js、MediaPipe 运行时与模型），断网环境下无法启动。

### 无摄像头的演示模式

```text
index.html#demo            内置演示场景（假人与数据集自带的手部）
index.html#demo?still      冻结为单帧，便于截图
index.html#demo?dump       1.5 秒后把各图层合成为一张 PNG 插入页面并可保存
index.html#demo?three=URL  指定 three.js 的加载地址（仅演示模式生效）
```

`#demo` 是当前唯一的自动化验证手段：改动后打开它，确认模型、着色与标签仍正常。

### 发布到 GitHub Pages

推送到 `main` 后由 [.github/workflows/pages.yml](.github/workflows/pages.yml) 自动执行 `npm ci && npm run build`，把根目录 `index.html` 复制到 `dist/` 并发布：

```text
https://summit05427.github.io/anatomy-lens/
```

Pages 提供 HTTPS，满足摄像头安全上下文要求；单文件产物不需要额外的 base 路径配置。

## 目录结构

```text
index.html            # 构建产物（生成文件，请勿手改）
build.mjs             # 构建脚本：打包 src/ 并内联进模板
package.json
tsconfig.json
.github/
  workflows/pages.yml # 推送到 main 自动构建并发布到 GitHub Pages
docs/
  项目说明书.md        # 原理、模块职责、扩展与部署说明
src/
  index.html          # 页面模板（DOM + CSS + 主题变量），含 <!-- APP --> 占位
  main.ts             # 入口与装配：唯一知道初始化顺序的地方
  config.ts           # 外部依赖地址、相机 FOV、默认值、图层与常量
  types.ts            # 关键数据契约：META、Settings、运行时容器
  runtime.ts          # 跨模块共享的可变容器（view / head / hands / clip）
  dom.ts              # DOM 访问与错误提示
  state.ts            # 用户设置、localStorage、控件绑定
  i18n.ts             # 中英双语文案、标签翻译与 language 切换
  assets.ts           # 模型解码（量化 -> BufferGeometry）
  assets/meshdata.ts  # 生成文件：内嵌的模型元信息与 base64 数据
  materials.ts        # 着色器、材质与 X 光/实体切换
  scene.ts            # 渲染器、双相机、尺寸变化
  head.ts             # 头部装配、位姿贴合、图层与剖切
  hands.ts            # 手部装配、骨骼驱动、手部遮罩
  labels.ts           # 标签投影、剔除与排版
  loop.ts             # 每帧管线与追踪器加载
  demo.ts             # 演示模式
```

### 扩展时改哪里

| 想做的事 | 只需要改 |
| --- | --- |
| 增删一个解剖图层 | `src/config.ts` 的 `LAYERS` + `src/index.html` 的复选框 |
| 改界面文案 / 加一种语言 | `src/i18n.ts` 的字典（DOM 用 `data-i18n`，画布用 `tLabel`） |
| 调主题色 / 面板宽度 / 折叠态 | `src/index.html` 顶部的 CSS 变量（`--ink`、`--accent`、`--rail` 等） |
| 改 X 光观感 / 加渲染模式 | `src/materials.ts` |
| 改贴合算法 / 支持多人 | `src/head.ts` |
| 加手势或指尖交互 | `src/hands.ts` |
| 改标签样式 / 加标注 | `src/labels.ts` |
| 加左侧面板控件 | `src/index.html` + `src/state.ts` |
| 换追踪模型 / 升级版本 | `src/config.ts` + `src/loop.ts` |
| 换一套解剖模型 | 重新生成 `src/assets/meshdata.ts`（见下） |

模型数据格式为 16 位量化网格，`#meshmeta` 中记录了每个网格的 `min/size/offV/offI/nv/ni`。替换模型时需要同步生成新的 `meshdata.ts`，并保证 `offV` 为偶数、单个网格顶点数小于 65536。

## 技术栈

| 项目 | 说明 |
| --- | --- |
| TypeScript 5 | 源码语言，仅对关键契约标注类型 |
| esbuild | 打包 + 内联为单文件 HTML |
| three.js `0.160.0` | WebGL 渲染，自定义 `ShaderMaterial` 实现 X-ray 边缘发光与实体着色 |
| `@mediapipe/tasks-vision` `0.10.14` | FaceLandmarker（人脸关键点 + 位姿矩阵 + 表情系数）、HandLandmarker（21 点手部关键点） |
| Canvas 2D | 手部遮罩、标签、镜片环与调试信息 |
| localStorage | 保存用户偏好（`anatomylens_settings`）、语言（`anatomylens_lang`）、面板折叠状态（`anatomylens_rail_collapsed`） |

## 隐私

摄像头画面只在本机处理：人脸与手部推理均在浏览器内的 WASM 中完成，渲染在本地 WebGL 中进行，画面不会上传到任何服务器。页面除了加载静态依赖（three.js、MediaPipe）之外不发起其他网络请求。

## 素材与许可

解剖模型来自 **BodyParts3D**，© The Database Center for Life Science，依据 **CC Attribution-Share Alike 2.1 Japan** 许可使用；模型经过简化与重新对齐处理。

使用或再分发本项目中的模型数据时，请遵守上述许可条款并保留此署名。
