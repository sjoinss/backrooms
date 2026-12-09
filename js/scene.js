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
    constructor(box) {
      this.box = box;
      this.canvas = document.createElement('canvas');
      this.canvas.setAttribute('role', 'img');
      this.ctx = this.canvas.getContext('2d');
      this.label = BR.util.el('span', { class: 'scene-label' });
      box.append(this.canvas, this.label);
      this.cur = null;
      this.ro = new ResizeObserver(() => this.layout());
      this.ro.observe(document.documentElement);
    }
    layout() {
      const mobile = window.matchMedia('(max-width: 767px)').matches;
      const w = mobile ? MW : W;
      // 캔버스가 부모를 밀어 넓히지 않도록 잠깐 0으로 두고 잰다
      this.canvas.style.width = '0px';
      const doc = document.documentElement.clientWidth - 24, pw = this.box.parentElement.clientWidth || doc;
      const avail = mobile ? document.documentElement.clientWidth : Math.max(w, Math.min(pw - 32, doc) - 2);
      const k = Math.max(1, Math.min(5, Math.floor(avail / w)));
      if (this.canvas.width !== w) { this.canvas.width = w; this.canvas.height = H; }
      this.canvas.style.width = w * k + 'px';
      this.canvas.style.height = H * k + 'px';
      this.mobile = mobile;
      this.draw();
    }
    show(sc, roomName) {
      this.cur = sc;
      this.box.classList.toggle('flicker', !!sc.flicker);
      this.box.classList.toggle('danger', !!sc.danger);
      this.box.classList.toggle('shake', !!sc.halluc);
      this.label.textContent = roomName || '';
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
        c.drawImage(im, this.mobile ? -(W - MW) / 2 : 0, 0);
        if (sc.torch) { // 손전등: 가운데 둥근 빛
          const g = c.createRadialGradient(68, 30, 4, 68, 30, 34);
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
