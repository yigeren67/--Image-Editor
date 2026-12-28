<p align="center">
  <img src="./docs/preview.svg" alt="PixelPress" width="100%">
</p>

<p align="center"><a href="./README.md">简体中文</a> · <strong>English</strong></p>

# PixelPress

**Big photos, made small enough to send.**

Photo too large to send, stuck uploading, or over an attachment limit? Drop your images into the browser to batch-compress them, resize them, and convert between JPG, PNG, and WebP. No sign-up, nothing to install, and your images are processed entirely in your browser — **never uploaded to any server**.

[Open the homepage](https://yigeren67.github.io/pixelpress/) · [Use the tool directly](https://yigeren67.github.io/pixelpress/PixelPress-studio.html)

> The homepage is a product intro page where you can see the effect and features first, then click through to the tool. In a hurry? Use the direct tool link above.

## What it does

- Drop in many images at once for batch compression and conversion
- Convert between JPG, PNG, and WebP
- Adjust output quality and maximum size; with aspect ratio kept, small images are never upscaled
- Compare dimensions and file size before and after
- Download images one by one, or the whole batch as a ZIP
- Everything runs locally in your browser; nothing is kept after you close the page

One real photo in this project went from **3.87 MB down to 246 KB** — about **94% smaller**. Your mileage will vary with image content, output format, and quality settings.

## How to use

1. Open the [online tool](https://yigeren67.github.io/pixelpress/PixelPress-studio.html).
2. Drag images in, or click to pick files; you can add many at once.
3. Choose an output format, and adjust quality and maximum size as needed.
4. Run it, compare before/after sizes, then download single images or a ZIP.

## Offline use

Download the single [`PixelPress-studio.html`](./PixelPress-studio.html) file from the repo root and open it in any modern browser with Canvas support. No network needed.

## A few honest limits

- Animated images keep only one frame after conversion; the animation is lost.
- When resizing with aspect ratio kept, small images are not upscaled, to avoid blur.
- Transparent images converted to JPG get a white background; pick PNG or WebP to keep transparency.
- PNG uses lossless encoding and may not get smaller; regular photos usually do better as JPG or WebP.

## What's in this repo

- `index.html` — the product intro homepage
- `PixelPress-studio.html` — the compression/conversion tool itself, also usable offline
- `docs/preview.svg` — README preview image

---

If this tool helped you, a ⭐ Star is very welcome — and Issues with bugs or suggestions are welcome too.
