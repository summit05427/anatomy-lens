# AnatomyLens · 解剖透镜

用摄像头实时「透视」你自己：镜头里看到的不只是脸和手，还有皮下的颅骨、脑、肌肉、眼球和手骨。

整个应用就是一个文件 `index.html`，无需安装、无需后端、无需构建。打开页面、允许摄像头，解剖模型会跟随你的头部姿态实时贴合，抬起手就能看到指骨随手指屈伸。

> 本项目是面向科普展示与交互设计的可视化作品，不是医疗器械，也不提供任何诊断参考。

## 功能

- **头部实时追踪**：基于人脸关键点解算头部位姿，颅骨、脑、肌肉、眼球随转头、点头、倾斜同步运动，张嘴时下颌骨随之开合。
- **手部骨骼追踪**：抬起手即可看到掌骨与指骨跟随关节联动，并用暗色遮罩压住真实的手，让骨骼更清晰。
- **分层控制**：颅骨 / 脑 / 肌肉 / 眼球 / 头部轮廓 / 手骨 可独立开关，另有 Skull、Brain、Muscles、Everything 四个快捷预设。
- **两种观感**：`X-ray`（边缘发光、内部通透）与 `Solid`（实体打光），亮度可调。
- **虚实混合**：`Real me showing through` 控制真实画面的透出比例。
- **六种揭示方式**：整体显示、左半 / 右半 / 上部 / 下部切片，以及跟随指尖的圆形「透视镜」，切片位置可实时滑动。
- **解剖标注**：26 个结构标签自动避让排布、带引线，并按遮挡关系隐藏背面标签。
- **贴脸微调**：整体缩放、宽 / 高 / 深比例、三轴位移共 7 个滑杆，可手动校正模型与面部的贴合度。
- **调试视图**：可显示面部与手部关键点、姿态角、帧率等实时数据。

## 运行

无需安装依赖，`index.html` 即最终产物。任选一种方式：

```bash
# 方式一：任意静态服务器（推荐）
python -m http.server 8000
# 然后访问 http://localhost:8000/index.html

# 方式二：用浏览器直接打开 index.html
```

运行要求：

- 现代浏览器（Chrome / Edge 为主），需支持 WebGL、ES Module 与 `getUserMedia`。
- 摄像头权限。浏览器要求**安全上下文**：`https://` 或 `http://localhost`；直接以 `file://` 打开时摄像头是否可用取决于浏览器策略。
- 首次加载需要访问公网 CDN（three.js、MediaPipe 运行时与模型），断网环境下无法启动。

### 无摄像头的演示模式

```text
index.html#demo            内置演示场景（假人与数据集自带的手部）
index.html#demo?still      冻结为单帧，便于截图
index.html#demo?dump       1.5 秒后把各图层合成为一张 PNG 插入页面并可保存
index.html#demo?three=URL  指定 three.js 的加载地址（仅演示模式生效）
```

## 技术栈

| 项目 | 说明 |
| --- | --- |
| three.js `0.160.0` | WebGL 渲染，自定义 `ShaderMaterial` 实现 X-ray 边缘发光与实体着色 |
| `@mediapipe/tasks-vision` `0.10.14` | FaceLandmarker（人脸关键点 + 位姿矩阵 + 表情系数）、HandLandmarker（21 点手部关键点） |
| 原生 ES Module + Canvas 2D | 无框架，画面由视频、遮罩、WebGL、HUD 四层画布叠加而成 |
| localStorage | 保存用户偏好（键名 `anatomylens_settings`） |

模型数据以内嵌方式分发：`index.html` 中的 `#meshmeta` 存放标签锚点与网格量化参数，`#meshdata` 存放经 16 位量化的二进制网格（base64 编码，约 2.0 MB，23 个网格 / 约 11.3 万顶点）。这样整个作品保持单文件、可离线拷贝传播。

## 目录结构

```text
.
├── index.html    # 应用本体：样式、界面、模型的量化数据与全部逻辑
└── README.md     # 本文档
```

## 隐私

摄像头画面只在本机处理：人脸与手部推理均在浏览器内的 WASM 中完成，渲染在本地 WebGL 中进行，画面不会上传到任何服务器。页面除了加载静态依赖（three.js、MediaPipe）之外不发起其他网络请求。

## 素材与许可

解剖模型来自 **BodyParts3D**，© The Database Center for Life Science，依据 **CC Attribution-Share Alike 2.1 Japan** 许可使用；模型经过简化与重新对齐处理。

使用或再分发本项目中的模型数据时，请遵守上述许可条款并保留此署名。
