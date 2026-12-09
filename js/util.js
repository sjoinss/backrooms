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

  BR.util = { el, $, clear, hasJong, josa, ga, reul, eun, rng, glitchLine, fmtTime, shrinkPhoto, uid, clamp };
})(window.BR);
