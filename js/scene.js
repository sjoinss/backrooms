// 오른쪽 장면 패널: pixelcore로 미리 만든 PNG를 정수 배율로 그린다.
// 데스크톱 136×56, 모바일 130×56(가운데를 잘라 씀). 같은 이름 → 같은 이미지(캐시).
(function (BR) {
  'use strict';
  const W = 136, H = 56, MW = 130;
  const cache = new Map();
  function img(name) {
    if (!cache.has(name)) {
      const im = new Image();
      im.src = 'assets/scenes/' + name + '.png';
      cache.set(name, im);
    }
    return cache.get(name);
  }

  class ScenePanel {
    constructor(box, opts) {
      this.box = box;
      this.grow = !!(opts && opts.grow);
      this.cropW = W;
      this.canvas = document.createElement('canvas');
      this.canvas.setAttribute('role', 'img');
      this.ctx = this.canvas.getContext('2d');
      box.append(this.canvas);
      this.cur = null;
      this.ro = new ResizeObserver(() => this.layout());
      this.ro.observe(box);
    }
    layout() {
      // 목업: 데스크톱 136×56 ×5 = 680×280 (상자 높이에 맞춤), 모바일 130×56 ×3 = 390×168 (폭에 맞춤)
      const mobile = window.matchMedia('(max-width: 767px)').matches;
      const stacked = window.matchMedia('(max-width: 1023px)').matches;
      const w = mobile ? MW : W;
      this.canvas.style.width = '0px';
      const bw = this.box.clientWidth || document.documentElement.clientWidth;
      const bh = stacked ? Infinity : this.box.clientHeight;
      let k = Math.max(1, Math.min(6, Math.floor(bw / w), Math.floor(bh / H)));
      let cw = w;
      if (this.grow && !stacked && bh / H > bw / W) {
        // 혼자(데스크톱): 상자 높이가 남으면 장면을 키워 채우고, 양옆은 최대 1/4까지 잘라 낸다
        k = Math.min(bh / H, bw / (W * 0.75), 10);
        cw = Math.min(W, Math.round(bw / k));
      }
      if (this.canvas.width !== cw) { this.canvas.width = cw; this.canvas.height = H; }
      this.canvas.style.width = Math.round(cw * k) + 'px';
      this.canvas.style.height = Math.round(H * k) + 'px';
      this.cropW = cw;
      this.mobile = mobile;
      this.draw();
    }
    show(sc, roomName) {
      this.cur = sc;
      this.box.classList.toggle('flicker', !!sc.flicker);
      this.box.classList.toggle('danger', !!sc.danger);
      this.box.classList.toggle('shake', !!sc.halluc);
      this.canvas.setAttribute('aria-label', roomName ? roomName + ' 장면' : '장면');
      if (!this.canvas.width) this.layout(); else this.draw();
    }
    draw() {
      const sc = this.cur, c = this.ctx;
      c.imageSmoothingEnabled = false;
      c.fillStyle = '#000'; c.fillRect(0, 0, this.canvas.width, H);
      if (!sc || !sc.name) return;
      const im = img(sc.name);
      const paint = () => {
        if (this.cur !== sc) return;
        c.fillStyle = '#000'; c.fillRect(0, 0, this.canvas.width, H);
        const ox = -Math.floor((W - this.canvas.width) / 2);
        c.drawImage(im, ox, 0);
        if (sc.torch) { // 손전등: 가운데 둥근 빛
          const g = c.createRadialGradient(68 + ox, 30, 4, 68 + ox, 30, 34);
          g.addColorStop(0, 'rgba(255,246,194,.35)'); g.addColorStop(1, 'rgba(255,246,194,0)');
          c.fillStyle = g; c.fillRect(0, 0, W, H);
        }
      };
      if (im.complete && im.naturalWidth) paint(); else im.onload = paint;
    }
    preload(names) { names.forEach(img); }
  }
  BR.ScenePanel = ScenePanel;
})(window.BR);
