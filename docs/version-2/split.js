// Split tall screenshots into strips of equal height that read left to right.
window.addEventListener('load', () => {
  document.querySelectorAll('figure[data-w]').forEach((fig) => {
    const img = fig.querySelector('img');
    const w = Number(fig.dataset.w);
    const h = (img.naturalHeight * w) / img.naturalWidth;
    const n = fig.dataset.h ? Math.ceil(h / Number(fig.dataset.h)) : 1;
    const sh = Math.ceil(h / n);
    const wrap = document.createElement('div');
    wrap.className = 'strips';
    for (let i = 0; i < n; i += 1) {
      const d = document.createElement('div');
      d.style.cssText = `width:${w}px;height:${Math.min(sh, h - i * sh)}px;overflow:hidden`;
      const c = img.cloneNode();
      c.style.cssText = `width:${w}px;margin-top:${-i * sh}px`;
      d.appendChild(c);
      wrap.appendChild(d);
    }
    img.replaceWith(wrap);
  });
});
