(() => {
  'use strict';
  const limit = 32 * 1024 * 1024;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);

  function header(title, count) {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)} · FISHOS</title>
<style>
body{background:#faf9f4;color:#173e32;font:16px/1.45 system-ui,sans-serif;max-width:1320px;margin:auto;padding:clamp(14px,4vw,56px);overflow-wrap:anywhere}
header,figcaption{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
header{border-bottom:1px solid #d4d9d1;padding-bottom:16px;color:#48645d}
strong{font-weight:900;letter-spacing:.04em;color:#173e32}
h1{font:normal clamp(32px,5vw,56px)/1.1 Georgia,serif;margin:28px 0}
main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px 16px}
figure{margin:0;break-inside:avoid}
summary{display:block;cursor:zoom-in}
summary::-webkit-details-marker{display:none}
figure:has(details[open]){grid-column:1/-1}
details[open] summary{cursor:zoom-out}
details[open] img{aspect-ratio:auto;max-height:80vh;object-fit:contain;box-shadow:none}
img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:6px;box-shadow:0 2px 5px #15291e14}
figcaption{margin-top:9px;font-weight:600}
span{background:#e1edf1;color:#305569;font:500 13px/1.4 system-ui;padding:3px 9px;border-radius:10px}
@media(max-width:800px){main{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 10px}body{font-size:14px}}
@media(max-width:340px){main{grid-template-columns:1fr}}
</style></head><body><header><strong>FISHOS</strong>${count} photo${count === 1 ? '' : 's'}</header>
<h1>${escape(title)}</h1><main>`;
  }

  // Only rendered pixels cross the export boundary. Never copy original file bytes or EXIF.
  async function jpeg(blob) {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    const canvas = document.createElement('canvas');
    try {
      image.src = url;
      await image.decode();
      const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#faf9f4';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', .85);
      if (!data.startsWith('data:image/jpeg;base64,')) throw new Error('Image encoding failed');
      return data;
    } finally {
      URL.revokeObjectURL(url);
      canvas.width = canvas.height = 0;
    }
  }

  async function build(photos, title, load, current, status) {
    const parts = [new Blob([header(title, photos.length)])];
    const end = '</main></body></html>';
    let size = parts[0].size + end.length;
    for (const [i, photo] of photos.entries()) {
      if (!current()) return;
      status.textContent = `Preparing photo ${i + 1} of ${photos.length}…`;
      let src;
      try {
        const blob = await load(photo);
        if (!current()) return;
        src = await jpeg(blob);
      } catch {
        throw new Error(`Could not prepare photo ${i + 1}. Check that it opens and try again.`);
      }
      if (!current()) return;
      const name = escape(photo.title);
      const tags = photo.tags.map(tag => `<span>${escape(tag)}</span>`).join('');
      const part = new Blob([`<figure><details><summary title="Toggle full photo"><img loading="lazy" alt="${name}" src="${src}"></summary></details><figcaption><b>${name}</b>${tags}</figcaption></figure>`]);
      size += part.size;
      if (size > limit) throw new Error('Portfolio exceeds 32 MB. Filter to fewer photos and try again.');
      parts.push(part);
    }
    return new File([...parts, end], 'FishOS-Portfolio.html', {type:'text/html'});
  }

  window.sharePortfolio = async (photos, title, load, active) => {
    if (!photos.length) throw new Error('Choose at least one photo to share.');
    if (!active()) return '';
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label', 'Share Portfolio');
    dialog.style.cssText = 'background:#faf9f4;color:#173e32;border:1px solid #cad4ce;border-radius:12px;padding:22px;width:min(360px,80vw);box-sizing:border-box;box-shadow:0 14px 60px #14281f55;font:15px/1.45 system-ui';
    dialog.innerHTML = `<strong style="font:26px Georgia,serif">Share Portfolio</strong>
      <p role="status"></p><div style="display:flex;flex-wrap:wrap;gap:8px"></div>`;
    const status = dialog.querySelector('p');
    const actions = dialog.querySelector('div');
    function button(label, handler) {
      const item = document.createElement('button');
      item.type = 'button';
      item.textContent = label;
      item.style.cssText = 'padding:10px 14px;min-height:44px;border:1px solid #315649;border-radius:6px;background:#205440;color:white;font:600 14px system-ui;cursor:pointer';
      item.onclick = handler;
      actions.append(item);
      return item;
    }
    const cancel = button('Cancel', () => dialog.close());
    cancel.style.background = 'transparent';
    cancel.style.color = '#173e32';
    document.body.append(dialog);
    const closed = new Promise(resolve => dialog.onclose = () => resolve(dialog.returnValue));
    const current = () => dialog.open && active();
    const timer = setInterval(() => { if (!current()) dialog.close(); }, 350);
    try {
      dialog.showModal();
      const file = await Promise.race([build([...photos], title, load, current, status), closed]);
      if (!file || !current()) return '';
      status.textContent = `The offline HTML file contains ${photos.length} photo${photos.length === 1 ? '' : 's'}, the portfolio heading, captions and tags. Camera metadata is removed. Anyone with the file can view it.`;
      const download = button('Download', () => {
        if (!current()) return;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = file.name;
        actions.append(link);
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        link.click();
        dialog.close('Portfolio download started.');
      });
      if (navigator.share && navigator.canShare?.({files:[file]})) {
        const share = button('Share', async () => {
          if (!current()) return;
          share.disabled = download.disabled = true;
          try {
            await navigator.share({files:[file], title});
            if (current()) dialog.close('Portfolio shared.');
          } catch (error) {
            if (error.name !== 'AbortError') status.textContent = 'Sharing failed. Download the portfolio to share it as a file.';
            share.disabled = download.disabled = false;
          }
        });
      }
      actions.append(cancel);
      return await closed;
    } finally {
      clearInterval(timer);
      dialog.remove();
    }
  };
})();
