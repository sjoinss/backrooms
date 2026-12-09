// 공용 도우미. 전역 BR 하나만 쓴다 (file:// 에서도 열리도록 모듈 대신 일반 스크립트).
window.BR = window.BR || {};
(function (BR) {
  'use strict';

  // DOM 만들기: 사용자 글은 반드시 textContent로 들어간다 (innerHTML 금지)
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
      else if (v === true) n.setAttribute(k, '');
      else n.setAttribute(k, String(v));
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      n.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return n;
  }
  const $ = (sel, root) => (root || document).querySelector(sel);
  const clear = (n) => { while (n.firstChild) n.removeChild(n.firstChild); return n; };

  // 한글 조사: 받침 여부로 고른다
  function hasJong(word) {
    const c = String(word).trim().slice(-1).charCodeAt(0);
    if (c < 0xac00 || c > 0xd7a3) return false;
    return (c - 0xac00) % 28 !== 0;
  }
  const josa = (w, a, b) => w + (hasJong(w) ? a : b); // josa('도리','이','가')
  const ga = (w) => josa(w, '이', '가');
  const reul = (w) => josa(w, '을', '를');
  const eun = (w) => josa(w, '은', '는');

  // 시드 난수 (같은 시드 → 같은 결과)
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }

  // 7-4 글 깨짐: 한글만. 받침 이동, 흐림, 가림줄(▮), 줄 흔들림. DOM 조각을 돌려준다.
  const SB = 0xac00;
  function decompose(ch) {
    const c = ch.charCodeAt(0) - SB;
    if (c < 0 || c > 11171) return null;
    return { cho: Math.floor(c / 588), jung: Math.floor((c % 588) / 28), jong: c % 28 };
  }
  const compose = (d) => String.fromCharCode(SB + d.cho * 588 + d.jung * 28 + d.jong);
  function glitchLine(text, level, seed) {
    const r = rng(seed);
    const chars = Array.from(text);
    // 받침 이동: 낮은 확률로 이웃 글자와 받침을 맞바꾼다
    for (let i = 0; i < chars.length - 1; i++) {
      if (r() < 0.06 * level) {
        const a = decompose(chars[i]), b = decompose(chars[i + 1]);
        if (a && b && (a.jong || b.jong)) { const t = a.jong; a.jong = b.jong; b.jong = t; chars[i] = compose(a); chars[i + 1] = compose(b); }
      }
    }
    const frag = document.createDocumentFragment();
    for (const ch of chars) {
      const x = r();
      if (ch !== ' ' && x < 0.03 * level) frag.append(el('span', { class: 'gl-bar', 'aria-hidden': 'true', text: '▮' }));
      if (ch !== ' ' && x > 1 - 0.08 * level) frag.append(el('span', { class: 'gl-blur', text: ch }));
      else frag.append(document.createTextNode(ch));
    }
    return frag;
  }

  function fmtTime(t) {
    const d = new Date(t);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  // 사진 줄이기: 가로세로 256px 이하, WebP(안 되면 JPEG)
  function shrinkPhoto(file, max = 256) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type)) return reject(new Error('이미지 파일이 아니에요'));
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        let data = c.toDataURL('image/webp', 0.8);
        if (!data.startsWith('data:image/webp')) data = c.toDataURL('image/jpeg', 0.8);
        resolve(data);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('사진을 읽지 못했어요')); };
      img.src = url;
    });
  }

  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // 선 아이콘 (24×24, 장식이면 aria-hidden)
  const ICONS = {
    bottle: ['M10 3h4v3l2 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3z', 'M8 13h8'],
    bar: ['M3 9h18v6H3z', 'M8 9v6', 'M13 9v6'],
    battery: ['M3 8h15v8H3z', 'M18 10.5h2.5v3H18', 'M6.5 10.5v3', 'M9.5 10.5v3'],
    flashlight: ['M8 3h8v5l-2 3v9a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-9L8 8z', 'M8 6h8', 'M12 14v2'],
    ladder: ['M8 3v18', 'M16 3v18', 'M8 7h8', 'M8 12h8', 'M8 17h8'],
    part: ['M6 19L18 5', 'M4 17l4 4', 'M16 3l4 4'],
    key: ['M11.5 12a3.5 3.5 0 1 1-7 0a3.5 3.5 0 0 1 7 0z', 'M11.5 12H21', 'M17 12v3', 'M20 12v2'],
    note: ['M6 3h9l4 4v14H6z', 'M15 3v4h4', 'M9 12h7', 'M9 16h5'],
    spray: ['M9 8h6v13H9z', 'M10 8V5h4v3', 'M16 4l3-1', 'M16 6h3', 'M16 8l3 1'],
    jelly: ['M5 15a7 7 0 0 1 14 0v4H5z', 'M9 12h.01', 'M15 12h.01'],
  };
  function icon(name, label) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', 'icon');
    if (label) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label); } else svg.setAttribute('aria-hidden', 'true');
    for (const d of ICONS[name] || ICONS.note) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); svg.append(p); }
    return svg;
  }

  BR.util = { icon, el, $, clear, hasJong, josa, ga, reul, eun, rng, glitchLine, fmtTime, shrinkPhoto, uid, clamp };
})(window.BR);
