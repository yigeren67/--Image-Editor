<p align="center">
  <img src="./docs/preview.svg" alt="像素轻工坊 PixelPress" width="100%">
</p>

<p align="center"><strong>简体中文</strong> · <a href="./README.en.md">English</a></p>

# 像素轻工坊 · PixelPress

**大照片，压小再发。**

照片太大、发微信转圈、传附件超限？把图片拖进浏览器，就能批量压缩、改尺寸，并在 JPG、PNG、WebP 之间转换。无需注册，不用安装，图片只在你的浏览器里处理，**不上传任何服务器**。

[打开新版首页](https://yigeren67.github.io/pixelpress/) · [直接使用工具](https://yigeren67.github.io/pixelpress/PixelPress-studio.html)

> 首页已经升级为产品介绍页，可以先看效果和功能，再点「打开在线版」进入工具；想省一步，也可以直接使用上面的工具链接。

## 它能做什么

- 一次拖入多张图片，批量压缩和转换
- 在 JPG、PNG、WebP 之间互转
- 调整输出质量和最大尺寸；保持宽高比时，小图不会被硬放大
- 对比处理前后的尺寸与文件大小
- 单张下载，或把整批结果打包成 ZIP 下载
- 全程在浏览器本地处理，关掉页面后不保留图片

项目里的一张真实照片从 **3.87 MB 压到 246 KB**，体积减少约 **94%**。实际效果会随图片内容、输出格式和质量设置变化。

## 怎么用

1. 打开[在线工具](https://yigeren67.github.io/pixelpress/PixelPress-studio.html)。
2. 拖入图片，或点击选择文件；可以一次添加多张。
3. 选择输出格式，按需要调整质量和最大尺寸。
4. 开始处理，对比前后大小，然后下载单张图片或 ZIP。

## 离线使用

下载仓库根目录的 [`PixelPress-studio.html`](./PixelPress-studio.html) 这一个文件，用支持 Canvas 的现代浏览器打开即可，不需要联网。

## 先说清几个限制

- 动图转换后只保留一帧，不再播放动画。
- 保持宽高比改尺寸时，小图不会被放大，以免变糊。
- 透明图片转成 JPG 后，透明区域会填充为白色；需要保留透明背景时请选择 PNG 或 WebP。
- PNG 使用无损编码，处理后不一定更小；普通照片通常更适合 JPG 或 WebP。

## 仓库里有什么

- `index.html`：新版产品介绍首页
- `PixelPress-studio.html`：图片压缩与转换工具本体，也可以离线使用
- `docs/preview.svg`：README 预览图

---

如果这个工具帮到了你，欢迎点个 ⭐ Star，也欢迎提 Issue 反馈问题和建议。
