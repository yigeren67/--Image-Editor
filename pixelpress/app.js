(function () {
  'use strict';
  const core = window.PixelCore;
  const $ = id => document.getElementById(id);
  const el = Object.fromEntries(['dropzone','choose','file-input','file-count','clear','empty','file-list','settings-fields','format','quality','quality-value','width','height','ratio','process','download-all','status','preview'].map(id => [id, $(id)]));
  let items = [];
  let busy = false;
  let nextId = 1;
  const MAX_ITEMS = 50;
  const MAX_TOTAL_BYTES = 200 * 1024 * 1024;
  // iOS Safari caps canvas area near 16.7M pixels; stay below it there.
  const MAX_PIXELS = /iPhone|iPad|iPod/.test(navigator.userAgent) ? 16000000 : 64000000;

  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'icon'); svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(ns, 'use'); use.setAttribute('href', `#i-${name}`);
    svg.append(use); return svg;
  }
  function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function status(message, error = false) {
    el.status.textContent = message;
    el.status.classList.toggle('error', error);
  }
  function setBusy(value) {
    busy = value;
    el.choose.disabled = value; el['file-input'].disabled = value;
    el['settings-fields'].disabled = value;
    render();
  }
  function releaseResult(item) {
    if (item.result) URL.revokeObjectURL(item.result.url);
    item.result = null; item.error = '';
  }
  function resetResults() {
    items.forEach(releaseResult);
    render();
  }
  function actionButton(name, label, action) {
    const b = node('button', 'icon-button'); b.type = 'button';
    b.title = label; b.setAttribute('aria-label', label); b.disabled = busy;
    b.append(icon(name)); b.addEventListener('click', action); return b;
  }
  function render() {
    el['file-count'].textContent = `${items.length} 张`;
    el.empty.hidden = items.length > 0;
    el.clear.disabled = busy || !items.length;
    el.process.disabled = busy || !items.length;
    el['download-all'].disabled = busy || !items.some(i => i.result);
    updateQuality();
    const list = el['file-list']; list.replaceChildren();
    for (const item of items) {
      const row = node('div', 'file-row');
      const img = node('img', 'thumb'); img.src = item.result ? item.result.url : item.url; img.alt = '';
      const info = node('div');
      const name = node('div', 'file-name', item.file.name); name.title = item.file.name;
      info.append(name, node('div', 'file-meta', `${item.width} × ${item.height} · ${core.formatBytes(item.file.size)}${item.animated ? ' · 动图，处理后只保留第一帧' : ''}`));
      if (item.result) {
        const r = item.result;
        const change = item.file.size ? Math.round((1 - r.blob.size / item.file.size) * 100) : 0;
        const delta = change > 0 ? `缩小 ${change}%` : change < 0 ? `增大 ${-change}%` : '大小基本不变';
        info.append(node('div', 'file-result', `${r.width} × ${r.height} · ${core.formatBytes(r.blob.size)} · ${delta}`));
      }
      if (item.error) info.append(node('div', 'file-result file-error', item.error));
      const actions = node('div', 'row-actions');
      if (item.result) {
        actions.append(actionButton('image', `预览 ${item.file.name}`, () => showPreview(item)));
        actions.append(actionButton('download', `下载 ${item.file.name}`, () => download(item.result.url, item.result.name)));
      }
      actions.append(actionButton('close', `移除 ${item.file.name}`, () => {
        if (busy) return;
        releaseResult(item); URL.revokeObjectURL(item.url);
        items = items.filter(i => i.id !== item.id); render();
        status(items.length ? '可以继续处理图片' : '请先添加图片');
      }));
      row.append(img, info, actions); list.append(row);
    }
  }
  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('无法读取图片，请检查文件是否完整。'));
      image.src = url;
    });
  }
  async function addFiles(files) {
    if (busy || !files.length) return;
    setBusy(true);
    const errors = []; let added = 0;
    for (const file of files) {
      if (items.length >= MAX_ITEMS) { errors.push(`队列最多 ${MAX_ITEMS} 张，${file.name} 未添加`); continue; }
      if (items.reduce((sum, i) => sum + i.file.size, 0) + file.size > MAX_TOTAL_BYTES) { errors.push(`${file.name} 超过队列总大小上限 200 MB`); continue; }
      const type = core.imageType(file);
      if (!type) { errors.push(`${file.name} 格式不支持`); continue; }
      if (file.size > 50 * 1024 * 1024) { errors.push(`${file.name} 超过 50 MB`); continue; }
      const url = URL.createObjectURL(file);
      try {
        const image = await loadImage(url);
        const head = new Uint8Array(await file.slice(0, 1024 * 1024).arrayBuffer());
        items.push({ id: nextId++, file, type, url, width: image.naturalWidth, height: image.naturalHeight, animated: core.isAnimated(head), result: null, error: '' });
        added++;
      } catch (e) { URL.revokeObjectURL(url); errors.push(`${file.name} 无法读取`); }
    }
    setBusy(false);
    const message = `已添加 ${added} 张图片` + (errors.length ? `，${errors.slice(0, 2).join('；')}${errors.length > 2 ? ` 等 ${errors.length} 项未添加` : ''}` : '');
    status(message, errors.length > 0);
  }
  function settings() {
    return { format: el.format.value, quality: Number(el.quality.value) / 100,
      width: el.width.value, height: el.height.value, ratio: el.ratio.checked };
  }
  async function transform(item, options) {
    const size = core.targetSize(item.width, item.height, options.width, options.height, options.ratio, MAX_PIXELS);
    const type = options.format === 'original' ? item.type : options.format;
    const image = await loadImage(item.url);
    const canvas = document.createElement('canvas'); canvas.width = size.width; canvas.height = size.height;
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('浏览器无法创建图片画布。');
      if (type === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size.width, size.height); }
      ctx.drawImage(image, 0, 0, size.width, size.height);
      const blob = await new Promise((resolve, reject) => canvas.toBlob(
        b => b ? resolve(b) : reject(new Error('图片编码失败，请尝试较小尺寸。')),
        type, type === 'image/png' ? undefined : options.quality));
      if (blob.type !== type) throw new Error('当前浏览器不支持此输出格式。');
      return { blob, url: URL.createObjectURL(blob), width: size.width, height: size.height, name: core.outputName(item.file.name, type) };
    } finally { canvas.width = 0; canvas.height = 0; }
  }
  async function processAll() {
    if (busy || !items.length) return;
    if (!el.width.checkValidity() || !el.height.checkValidity()) {
      status('请输入 1 至 16384 之间的整数尺寸。', true); return;
    }
    const options = settings();
    resetResults(); setBusy(true);
    let success = 0;
    for (let index = 0; index < items.length; index++) {
      const item = items[index]; status(`正在处理 ${index + 1} / ${items.length} 张…`);
      try { item.result = await transform(item, options); success++; }
      catch (e) { item.error = e.message || '处理失败。'; }
      render();
    }
    const names = core.uniqueNames(items.filter(i => i.result).map(i => i.result.name));
    items.filter(i => i.result).forEach((item, index) => { item.result.name = names[index]; });
    setBusy(false);
    status(`处理完成，成功 ${success} 张${success < items.length ? `，失败 ${items.length - success} 张` : ''}。`, success < items.length);
  }
  function download(url, name) {
    const a = document.createElement('a'); a.href = url; a.download = name;
    document.body.append(a); a.click(); a.remove();
  }
  async function downloadZip() {
    const results = items.filter(i => i.result).map(i => i.result);
    if (!results.length || busy) return;
    setBusy(true); status('正在打包 ZIP…');
    try {
      const blob = await core.makeZip(results);
      const url = URL.createObjectURL(blob); download(url, 'pixelpress-images.zip');
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      status(`已生成 ${results.length} 张图片的 ZIP。`);
    } catch (e) { status(e.message || '打包失败，请单独下载。', true); }
    finally { setBusy(false); }
  }
  function showPreview(item) {
    const dialog = $('preview');
    if (!dialog || !item.result) return;
    $('preview-title').textContent = item.file.name;
    $('preview-before').src = item.url; $('preview-after').src = item.result.url;
    $('preview-before-meta').textContent = `${item.width} × ${item.height} · ${core.formatBytes(item.file.size)}`;
    $('preview-after-meta').textContent = `${item.result.width} × ${item.result.height} · ${core.formatBytes(item.result.blob.size)}`;
    dialog.showModal();
  }
  function updateQuality() {
    el['quality-value'].textContent = `${el.quality.value}%`;
    el.quality.disabled = el.format.value === 'image/png' ||
      (el.format.value === 'original' && items.length > 0 && items.every(i => i.type === 'image/png'));
  }

  el.choose.addEventListener('click', () => el['file-input'].click());
  el['file-input'].addEventListener('change', () => {
    const files = Array.from(el['file-input'].files); el['file-input'].value = ''; addFiles(files);
  });
  let dragDepth = 0;
  document.addEventListener('dragover', event => { if (event.dataTransfer && Array.from(event.dataTransfer.types).includes('Files')) event.preventDefault(); });
  document.addEventListener('drop', event => { if (event.dataTransfer && Array.from(event.dataTransfer.types).includes('Files')) event.preventDefault(); });
  el.dropzone.addEventListener('dragenter', event => { event.preventDefault(); dragDepth++; if (!busy) el.dropzone.classList.add('dragging'); });
  el.dropzone.addEventListener('dragleave', event => { event.preventDefault(); if (--dragDepth <= 0) { dragDepth = 0; el.dropzone.classList.remove('dragging'); } });
  el.dropzone.addEventListener('drop', event => {
    event.preventDefault(); dragDepth = 0; el.dropzone.classList.remove('dragging');
    if (!busy && event.dataTransfer) addFiles(Array.from(event.dataTransfer.files));
  });
  el.clear.addEventListener('click', () => {
    if (busy) return;
    for (const item of items) { releaseResult(item); URL.revokeObjectURL(item.url); }
    items = []; render(); status('请先添加图片');
  });
  el['settings-fields'].addEventListener('input', () => {
    updateQuality();
    if (items.some(i => i.result || i.error)) { resetResults(); status('设置已更新，请重新处理。'); }
  });
  el.process.addEventListener('click', processAll);
  el['download-all'].addEventListener('click', downloadZip);
  $('preview-close').addEventListener('click', () => $('preview').close());
  updateQuality(); render();
})();
