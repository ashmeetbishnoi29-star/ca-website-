(() => {
  const total = 272;
  const canvas = document.querySelector('#sequence');
  const ctx = canvas.getContext('2d', { alpha: false });
  const progress = document.querySelector('#progress');
  const cache = new Map();
  let current = 0, raf = 0, dpr = 1;
  const path = n => `frames/frame_${String(n + 1).padStart(6, '0')}.jpg`;
  function load(n) {
    if (n < 0 || n >= total || cache.has(n)) return;
    const img = new Image(); img.decoding = 'async'; cache.set(n, img);
    img.onload = () => { if (n === current) draw(); };
    img.src = path(n);
  }
  function keepWindow(n) {
    for (let i = Math.max(0, n - 5); i <= Math.min(total - 1, n + 13); i++) load(i);
    for (const [i, img] of cache) if (Math.abs(i - n) > 22) { img.src = ''; cache.delete(i); }
  }
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
    draw();
  }
  function draw() {
    const img = cache.get(current);
    if (!img || !img.complete || !img.naturalWidth) return;
    const cw = canvas.width, ch = canvas.height;
    const ratio = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * ratio, h = img.naturalHeight * ratio;
    ctx.clearRect(0, 0, cw, ch); ctx.drawImage(img, (cw-w)/2, (ch-h)/2, w, h);
  }
  function update() {
    raf = 0;
    const hero = document.querySelector('.hero');
    const range = hero.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / range));
    const next = Math.min(total - 1, Math.round(p * (total - 1)));
    progress.style.width = `${p * 100}%`;
    if (next !== current) { current = next; keepWindow(current); }
    draw();
  }
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  window.addEventListener('resize', size, { passive: true });
  size(); keepWindow(0); update();
})();
