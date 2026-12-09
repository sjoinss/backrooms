// 수첩(지도·쪽지·소지품), 플레이어 상세, 건네기 창
(function (BR) {
  'use strict';
  const U = BR.util, el = U.el, E = BR.Engine;
  const ses = () => BR.App.session;
  const SVG = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs, ...kids) => {
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) n.setAttribute(k, String(v));
    for (const k of kids) if (k) n.append(k instanceof Node ? k : document.createTextNode(String(k)));
    return n;
  };
  const MARKS = [['trust', '믿음'], ['doubt', '의심'], ['hold', '보류']];

  const NB = {
    overlay: null, tab: 'map', kind: null, noteSel: null, itemSel: null, opener: null,
    isOpen() { return !!(this.overlay && !this.overlay.hidden); },
    ensure() {
      if (this.overlay) return;
      this.overlay = el('section', { class: 'overlay', hidden: true, 'aria-labelledby': 'nb-h' });
      document.getElementById('app').append(this.overlay);
    },
    open(tab) { this.opener = document.activeElement; this.kind = 'nb'; this.tab = tab; this.ensure(); this.overlay.hidden = false; this.render(); const h = this.overlay.querySelector('[aria-selected=true]'); if (h) h.focus(); },
    openPlayers() { this.opener = document.activeElement; this.kind = 'players'; this.ensure(); this.overlay.hidden = false; this.render(); this.overlay.querySelector('.close-btn').focus(); },
    close() { if (!this.overlay) return; this.overlay.hidden = true; if (this.opener && document.contains(this.opener)) this.opener.focus(); },

    render() {
      const S = ses(); if (!S || !this.overlay) return;
      const s = S.state, pid = S.viewPid();
      const o = U.clear(this.overlay);
      const close = el('button', { class: 'btn small close-btn', onclick: () => this.close() }, '닫기');
      if (this.kind === 'players') {
        o.append(el('div', { class: 'overlay-head' }, el('h2', { id: 'nb-h', text: '플레이어 상태' }), close), el('div', { class: 'overlay-body' }, this.players(s)));
        return;
      }
      const tabs = el('div', { class: 'tabs', role: 'tablist', 'aria-label': '수첩', style: { margin: 0 } });
      for (const [k, label] of [['map', '지도'], ['notes', '쪽지'], ['items', '소지품']]) {
        const b = el('button', { class: 'btn small', role: 'tab', id: 'tab-' + k, 'aria-selected': String(this.tab === k), 'aria-controls': 'nb-panel', tabindex: this.tab === k ? '0' : '-1', onclick: () => { this.tab = k; this.render(); document.getElementById('tab-' + k).focus(); } }, label);
        b.addEventListener('keydown', (e) => {
          const order = ['map', 'notes', 'items'];
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const i = (order.indexOf(this.tab) + (e.key === 'ArrowRight' ? 1 : 2)) % 3; this.tab = order[i]; this.render(); document.getElementById('tab-' + this.tab).focus(); }
        });
        tabs.append(b);
      }
      const panel = el('div', { class: 'overlay-body', id: 'nb-panel', role: 'tabpanel', 'aria-labelledby': 'tab-' + this.tab });
      panel.append(this.tab === 'map' ? this.map(s, pid) : this.tab === 'notes' ? this.notes(s) : this.items(s, pid));
      o.append(el('div', { class: 'overlay-head' }, el('h2', { id: 'nb-h', text: '수첩' }), tabs, close), panel);
    },

    // ───── 지도 ─────
    map(s, pid) {
      const f = E.floorOf(s);
      const [cols, rows] = f.mapSize;
      const CW = 150, CH = 96, RW = 116, RH = 60, PAD = 20;
      const W = cols * CW + PAD * 2, H = rows * CH + PAD * 2;
      const cx = (r) => PAD + (r.pos[0] - 1) * CW + CW / 2, cy = (r) => PAD + (r.pos[1] - 1) * CH + CH / 2;
      const known = (id) => s.world.visited[id];
      const near = (id) => !known(id) && E.doorsOf(s, id).some((d) => known(d.to));
      const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${f.title} 지도` });
      const drawn = new Set();
      // 복도와 문
      for (const [id, r] of Object.entries(f.rooms)) {
        if (!known(id) && !near(id)) continue;
        for (const d of E.doorsOf(s, id)) {
          const k = E.doorKey(id, d.to); if (drawn.has(k)) continue;
          const t = f.rooms[d.to]; if (!known(d.to) && !known(id)) continue;
          drawn.add(k);
          const x1 = cx(r), y1 = cy(r), x2 = cx(t), y2 = cy(t);
          g.append(svg('line', { x1, y1, x2, y2, stroke: '#575230', 'stroke-width': 6, 'stroke-linecap': 'round' }));
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
          const st = E.doorState(s, id, d.to), seen = s.world.seen[k];
          g.append(this.doorMark(mx, my, st === 'locked' ? 'locked' : seen ? 'open' : 'unknown'));
        }
      }
      const me = s.players[pid], you = s.players[E.other(pid)];
      for (const [id, r] of Object.entries(f.rooms)) {
        const k = known(id), n = near(id);
        if (!k && !n) continue;
        const x = cx(r) - RW / 2, y = cy(r) - RH / 2;
        g.append(svg('rect', { x, y, width: RW, height: RH, rx: 8, fill: k ? '#211E14' : '#0C0B07', stroke: r.safe && k ? '#7FC77F' : '#575230', 'stroke-width': r.safe && k ? 3 : 1.5, 'stroke-dasharray': k ? null : '4 4' }));
        if (r.safe && k) g.append(svg('rect', { x: x + 4, y: y + 4, width: RW - 8, height: RH - 8, rx: 5, fill: 'none', stroke: '#7FC77F', 'stroke-width': 1 }));
        g.append(svg('text', { x: cx(r), y: cy(r) + (k ? -6 : 5), 'text-anchor': 'middle', fill: k ? '#EFE9D2' : '#B7B094', 'font-size': 14 }, k ? r.name : '?'));
        if (s.world.pins[id]) g.append(svg('text', { x: cx(r), y: cy(r) + 26, 'text-anchor': 'middle', fill: '#8CC3C9', 'font-size': 12 }, '✎ ' + s.world.pins[id].slice(0, 9)));
        // 사람 표시
        const here = [];
        if (me.room === id) here.push(['나', '#D9B84A']);
        if (you.room === id && (you.active || you.waiting)) here.push([you.name.slice(0, 2), '#7FB0D8']);
        here.forEach(([label, col], i) => {
          const px = cx(r) - (here.length - 1) * 16 + i * 32, py = cy(r) + 14;
          g.append(svg('circle', { cx: px, cy: py, r: 12, fill: col }), svg('text', { x: px, y: py + 4, 'text-anchor': 'middle', fill: '#1A1606', 'font-size': 11, 'font-weight': 700 }, label));
        });
      }
      // 메모 핀 입력 (지금 있는 방)
      const room = me.room && f.rooms[me.room];
      const pinIn = el('input', { type: 'text', id: 'pin-in', maxlength: 40, value: (me.room && s.world.pins[me.room]) || '', placeholder: '짧은 메모' });
      const pinForm = room ? el('form', { class: 'stack', onsubmit: (e) => { e.preventDefault(); ses().dispatch({ type: 'pin', room: me.room, text: pinIn.value }); } },
        el('div', { class: 'field' }, el('label', { for: 'pin-in', text: `메모 핀 · ${room.name}` }), pinIn),
        el('div', { class: 'row' }, el('button', { class: 'btn small', type: 'submit' }, '남기기'))) : null;
      const sw = (child) => { const x = svg('svg', { width: 28, height: 20, viewBox: '0 0 28 20', 'aria-hidden': 'true' }); x.append(child); return x; };
      const legend = el('ul', { class: 'legend', 'aria-label': '범례' },
        el('li', {}, sw(svg('rect', { x: 2, y: 2, width: 24, height: 16, rx: 3, fill: '#211E14', stroke: '#575230' })), '가 본 방'),
        el('li', {}, sw(svg('rect', { x: 2, y: 2, width: 24, height: 16, rx: 3, fill: 'none', stroke: '#575230', 'stroke-dasharray': '3 3' })), '아직 안 가 본 방'),
        el('li', {}, sw(svg('rect', { x: 2, y: 2, width: 24, height: 16, rx: 3, fill: '#211E14', stroke: '#7FC77F', 'stroke-width': 3 })), '안전한 방 (두 줄 테두리)'),
        el('li', {}, sw(this.doorMark(14, 10, 'open')), '문 · 열림'),
        el('li', {}, sw(this.doorMark(14, 10, 'locked')), '문 · 잠김'),
        el('li', {}, sw(this.doorMark(14, 10, 'unknown')), '문 · 안 열어 봄'),
        el('li', {}, sw(svg('circle', { cx: 14, cy: 10, r: 8, fill: '#D9B84A' })), '나'),
        el('li', {}, sw(svg('circle', { cx: 14, cy: 10, r: 8, fill: '#7FB0D8' })), '동료'),
        el('li', {}, el('span', { style: { width: '28px', textAlign: 'center', color: 'var(--teal)' }, text: '✎' }), '메모 핀'));
      return el('div', { class: 'nb-grid' }, el('div', { class: 'map-wrap' }, g), el('div', { class: 'stack' }, legend, pinForm));
    },
    doorMark(x, y, kind) {
      if (kind === 'locked') return svg('rect', { x: x - 7, y: y - 7, width: 14, height: 14, fill: '#D9694F', stroke: '#0C0B07', 'stroke-width': 2 });
      if (kind === 'open') return svg('circle', { cx: x, cy: y, r: 7, fill: '#7FC77F', stroke: '#0C0B07', 'stroke-width': 2 });
      return svg('circle', { cx: x, cy: y, r: 6, fill: '#0C0B07', stroke: '#B7B094', 'stroke-width': 2 });
    },

    // ───── 쪽지 ─────
    notes(s) {
      const ids = Object.keys(s.notes).sort((a, b) => s.notes[a].order - s.notes[b].order);
      if (!ids.length) return el('div', { class: 'notice' }, el('p', { text: '아직 찾은 쪽지가 없어요.' }));
      if (!this.noteSel || !s.notes[this.noteSel]) this.noteSel = ids[ids.length - 1];
      const list = el('ul', { class: 'note-list', 'aria-label': '쪽지 목록' });
      for (const id of ids) {
        const n = s.notes[id], f = BR.floors[n.floor], def = f.notes[id];
        const mk = MARKS.find((m) => m[0] === n.mark);
        list.append(el('li', {}, el('button', { class: 'btn', 'aria-current': String(id === this.noteSel), onclick: () => { this.noteSel = id; this.render(); } },
          el('span', { text: `층 ${n.floor} · ${f.rooms[n.room] ? f.rooms[n.room].name : ''}` }), el('span', { class: 'muted', text: mk ? mk[1] : '표시 없음' }))));
        void def;
      }
      const n = s.notes[this.noteSel], f = BR.floors[n.floor], def = f.notes[this.noteSel];
      const paper = el('div', { class: 'note-paper' }, ...def.text.map((t) => (typeof t === 'string' ? t : el('u', { text: t.u }))));
      const marks = el('div', { class: 'row mark-row', role: 'group', 'aria-label': '이 쪽지를' },
        ...MARKS.map(([k, label]) => el('button', { class: 'btn', 'aria-pressed': String(n.mark === k), onclick: () => ses().dispatch({ type: 'mark', note: this.noteSel, mark: n.mark === k ? null : k }) }, label)));
      const reader = el('article', { class: 'stack', 'aria-label': '쪽지 읽기' },
        el('p', { class: 'muted', text: `발견: 층 ${n.floor} · ${f.rooms[n.room] ? f.rooms[n.room].name : ''} · ${ses().state.players[n.by] ? ses().state.players[n.by].name : ''}` }), paper, marks);
      return el('div', { class: 'notes-grid' }, list, reader);
    },

    // ───── 소지품 ─────
    items(s, pid) {
      const p = s.players[pid];
      const grid = el('div', { class: 'items-grid', role: 'group', 'aria-label': `소지품 ${p.items.length}/${E.MAX_SLOTS}` });
      if (this.itemSel && !p.items.find((x) => x.id === this.itemSel)) this.itemSel = null;
      for (let i = 0; i < E.MAX_SLOTS; i++) {
        const it = p.items[i];
        if (!it) { grid.append(el('div', { class: 'islot empty', text: '빈 칸' })); continue; }
        const def = BR.ITEMS[it.id];
        grid.append(el('button', { class: 'islot', 'aria-pressed': String(this.itemSel === it.id), onclick: () => { this.itemSel = it.id; this.render(); const b = this.overlay.querySelector('.item-detail button'); if (b) b.focus(); } },
          el('strong', { text: def.name }), el('span', { class: 'n', text: it.n > 1 ? `×${it.n}` : '' })));
      }
      let detail;
      if (!this.itemSel) detail = el('div', { class: 'notice' }, el('p', { class: 'muted', text: p.items.length ? '물건을 고르면 설명이 보여요.' : '가방이 비어 있어요.' }));
      else {
        const def = BR.ITEMS[this.itemSel], n = E.count(p, this.itemSel);
        const qi = E.other(pid), q = s.players[qi];
        const canGive = E.present(s, qi) && !q.npc && q.room === p.room && !p.down;
        const row = el('div', { class: 'row' });
        if (def.combine) row.append(el('button', { class: 'btn primary', disabled: n < def.combine.n, onclick: () => ses().dispatch({ type: 'use', item: this.itemSel }) }, `조합 (${n}/${def.combine.n})`));
        if (def.use) row.append(el('button', { class: 'btn primary', disabled: p.down, onclick: () => ses().dispatch({ type: 'use', item: this.itemSel }) }, '쓰기'));
        if (!(s.mode === 'solo')) row.append(el('button', { class: 'btn', disabled: !canGive, onclick: () => Give.open(this.itemSel) }, '건네기'));
        if (s.mode !== 'solo' && !canGive) row.append(el('span', { class: 'muted', text: q.npc || !E.present(s, qi) ? `${q.name} 없음` : `${q.name} · 다른 방` }));
        detail = el('div', { class: 'stack item-detail' }, el('h3', { text: def.name + (n > 1 ? ` ×${n}` : '') }), el('p', { text: def.desc }), row);
      }
      return el('div', { class: 'items-layout' }, grid, detail);
    },

    // ───── 플레이어 상세 (기본 사진만) ─────
    players(s) {
      const P = BR.Play;
      return el('div', { class: 'players-grid' }, ...s.players.map((p, i) => {
        const chips = E.statusChips(s, i);
        return el('section', { class: 'card pdetail stack', 'aria-label': p.name },
          el('div', { class: 'row' }, P.avatar(i, 'base'), el('div', { class: 'stack', style: { gap: '4px' } }, el('h3', { text: p.name }), el('span', { class: 'muted', text: p.npc && !p.active ? '무전' : p.room ? E.roomOf(s, p.room).name : '' }))),
          P.bar('hp', p.hp), P.bar('san', p.san),
          el('div', { class: 'chips' }, ...(chips.length ? chips : ['이상 없음']).map((c) => el('span', { class: 'chip', text: c }))),
          el('div', {}, el('p', { class: 'label', text: '소지품' }), p.items.length ? el('ul', { style: { margin: '4px 0 0', paddingLeft: '18px' } }, ...p.items.map((it) => el('li', { text: BR.ITEMS[it.id].name + (it.n > 1 ? ` ×${it.n}` : '') }))) : el('p', { class: 'muted', text: '없음' })));
      }));
    },
  };

  // ───── 건네기 (유일한 모달) ─────
  const Give = {
    dlg: null,
    open(item) {
      const S = ses(), s = S.state, pid = S.viewPid(), p = s.players[pid], qi = E.other(pid), q = s.players[qi];
      const max = E.count(p, item);
      const dlg = this.dlg = document.getElementById('give-dialog');
      const num = el('input', { type: 'number', id: 'give-n', min: 1, max, value: 1 });
      const err = el('p', { class: 'warn-text', role: 'alert' });
      const form = el('form', { method: 'dialog', class: 'stack', onsubmit: (e) => {
        e.preventDefault();
        const n = parseInt(num.value, 10);
        if (!(n >= 1 && n <= max)) { err.textContent = `1부터 ${max}까지 넣어 주세요.`; return; }
        S.dispatch({ type: 'give', item, n, to: qi });
        dlg.close();
      } },
        el('h2', { id: 'give-h', text: `${BR.ITEMS[item].name} 건네기` }),
        el('fieldset', {}, el('legend', { text: '받는 사람' }),
          el('label', { class: 'radio' }, el('input', { type: 'radio', name: 'to', checked: true }), q.name, q.room !== p.room ? el('span', { class: 'muted', text: ' · 다른 방' }) : null)),
        el('div', { class: 'field' }, el('label', { for: 'give-n', text: `개수 (최대 ${max})` }), num), err,
        el('div', { class: 'row' }, el('button', { class: 'btn', type: 'button', onclick: () => dlg.close() }, '취소'), el('button', { class: 'btn primary', type: 'submit' }, '건네기')));
      U.clear(dlg).append(form);
      dlg.addEventListener('close', () => { const b = document.querySelector('.item-detail button'); if (b) b.focus(); }, { once: true });
      dlg.showModal();
      num.focus(); num.select();
    },
  };

  BR.Notebook = NB;
  BR.Give = Give;
})(window.BR);
