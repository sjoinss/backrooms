// 수첩 (목업 Notebook / Notes / Items / ItemsGive) · 플레이어 상태 (Players)
// 데스크톱: "← 돌아가기" + 폴더 탭 + 테두리 패널. 모바일: "‹ 수첩" 머리 + 밑줄 탭.
(function (BR) {
  'use strict';
  const U = BR.util, el = U.el, E = BR.Engine;
  const ses = () => BR.App.session;
  const SVG = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs, ...kids) => {
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) n.setAttribute(k, String(v));
    for (const k of kids) if (k != null) n.append(k instanceof Node ? k : document.createTextNode(String(k)));
    return n;
  };
  const MARKS = [['trust', '믿음'], ['doubt', '의심'], ['hold', '보류']];
  const TABS = [['map', '지도'], ['notes', '쪽지'], ['items', '소지품']];
  const noteText = (def) => def.text.map((t) => (typeof t === 'string' ? t : t.u)).join('');

  const NB = {
    view: null, tab: 'map', noteSel: null, itemSel: null, playerSel: 0, opener: null,
    isOpen() { return !!(this.view && !this.view.hidden); },
    ensure() {
      if (this.view) return;
      this.view = el('section', { class: 'nb', hidden: true, role: 'dialog', 'aria-modal': 'true' });
      // PC에서는 가운데 작은 창으로 뜬다. 바깥 어두운 부분을 누르면 닫힌다.
      this.dim = el('div', { class: 'nb-dim', hidden: true, onclick: () => this.close() });
      document.getElementById('app').append(this.dim, this.view);
    },
    open(tab) {
      this.opener = document.activeElement; this.kind = 'nb'; this.tab = tab || this.tab; this.ensure();
      this.show(); this.render();
      const t = this.view.querySelector('[role=tab][aria-selected=true]'); if (t) t.focus();
    },
    openPlayers(pid) {
      this.opener = document.activeElement; this.kind = 'players'; this.ensure();
      if (pid != null) this.playerSel = pid;
      this.show(); this.render();
      const b = this.view.querySelector('.back'); if (b) b.focus();
    },
    show() { this.view.hidden = false; this.dim.hidden = false; const play = document.getElementById('play'); if (play) play.inert = true; },
    close() { if (!this.view) return; this.view.hidden = true; this.dim.hidden = true; const play = document.getElementById('play'); if (play) play.inert = false; if (this.opener && document.contains(this.opener)) this.opener.focus(); },

    head(title, backText) {
      return [
        el('button', { class: 'back', type: 'button', onclick: () => this.close() }, backText),
        el('div', { class: 'mhead' }, el('button', { type: 'button', 'aria-label': '돌아가기', onclick: () => this.close() }, '‹'), el('h2', { id: 'nb-h', text: title })),
      ];
    },

    render() {
      const S = ses(); if (!S || !this.view) return;
      const s = S.state, pid = S.viewPid();
      const v = U.clear(this.view);
      v.className = 'nb' + (this.kind === 'players' ? ' players' : '');
      if (this.kind === 'players') { v.setAttribute('aria-label', '플레이어 상태'); v.append(...this.head('플레이어 상태', '닫기 (Esc) ✕'), this.players(s, pid)); return; }
      v.setAttribute('aria-label', '수첩');
      const tabs = el('div', { class: 'nb-tabs', role: 'tablist', 'aria-label': '수첩 탭' });
      for (const [k, label] of TABS) {
        const b = el('button', { type: 'button', role: 'tab', id: 'tab-' + k, 'aria-selected': String(this.tab === k), 'aria-controls': 'nb-panel', tabindex: this.tab === k ? '0' : '-1', onclick: () => this.switchTab(k) }, label);
        b.addEventListener('keydown', (e) => {
          if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
          const i = TABS.findIndex((t) => t[0] === this.tab);
          this.switchTab(TABS[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3][0]);
        });
        tabs.append(b);
      }
      const panel = el('div', { class: 'nb-panel', id: 'nb-panel', role: 'tabpanel', 'aria-labelledby': 'tab-' + this.tab });
      panel.append(...[].concat(this.tab === 'map' ? this.map(s, pid) : this.tab === 'notes' ? this.notes(s) : this.items(s, pid)));
      v.append(...this.head('수첩', '닫기 (Esc) ✕'), tabs, panel);
    },
    switchTab(k) { this.tab = k; this.render(); document.getElementById('tab-' + k).focus(); },

    // ───── 지도 ─────
    map(s, pid) {
      const f = E.floorOf(s);
      const g = this.mapSvg(s, pid);
      const me = s.players[pid], you = s.players[E.other(pid)];
      return this.mapLegend(s, pid, f, me, you, g);
    },
    // 지도 그림만 (수첩과 플레이 화면의 작은 지도가 같이 쓴다)
    mapSvg(s, pid, mini, hint) {
      if (hint == null) hint = !!(BR.Play && BR.Play.hint);
      const f = E.floorOf(s);
      const [cols, rows] = f.mapSize;
      const CW = 180, CH = 130, RW = 124, RH = 74, PAD = 24;
      const W = cols * CW + PAD * 2, H = rows * CH + PAD * 2;
      const cx = (r) => PAD + (r.pos[0] - 1) * CW + CW / 2, cy = (r) => PAD + (r.pos[1] - 1) * CH + CH / 2;
      const known = (id) => !!s.world.visited[id];
      const near = (id) => !known(id) && E.doorsOf(s, id).some((d) => known(d.to));
      const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${f.title} 지도`, preserveAspectRatio: 'xMidYMid meet' });
      const corridors = svg('g'), doorsG = svg('g'), rooms = svg('g'), marks = svg('g');
      const drawn = new Set();
      const edge = (r, tx, ty) => { // 방 테두리에서 상대 쪽으로 나가는 점
        const x = cx(r), y = cy(r), dx = tx - x, dy = ty - y;
        if (Math.abs(dx) * RH > Math.abs(dy) * RW) return { x: x + Math.sign(dx) * RW / 2, y, v: true };
        return { x, y: y + Math.sign(dy) * RH / 2, v: false };
      };
      for (const [id, r] of Object.entries(f.rooms)) {
        for (const d of E.doorsOf(s, id)) {
          const k = E.doorKey(id, d.to); if (drawn.has(k)) continue;
          const t = f.rooms[d.to];
          if (!known(id) && !known(d.to)) continue;
          drawn.add(k);
          const a = { x: cx(r), y: cy(r) }, b = { x: cx(t), y: cy(t) };
          // ㄱ자 복도: 가로 먼저, 그다음 세로
          const pts = a.x === b.x || a.y === b.y ? [a, b] : [a, { x: b.x, y: a.y }, b];
          const dpath = pts.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' ');
          corridors.append(svg('path', { d: dpath, fill: 'none', stroke: '#575230', 'stroke-width': 18, 'stroke-linejoin': 'round' }));
          corridors.append(svg('path', { d: dpath, fill: 'none', stroke: '#14120B', 'stroke-width': 14, 'stroke-linejoin': 'round' }));
          const st = E.doorState(s, id, d.to), seen = !!s.world.seen[k];
          const kind = st === 'locked' ? 'locked' : seen ? 'open' : 'unknown';
          for (const [from, to] of [[r, pts[1]], [t, pts[pts.length - 2]]]) {
            if (!known(Object.keys(f.rooms).find((x) => f.rooms[x] === from))) continue;
            const e = edge(from, to.x, to.y);
            doorsG.append(this.doorMark(e.x, e.y, e.v, kind));
          }
        }
      }
      const me = s.players[pid], youId = E.other(pid), you = s.players[youId];
      for (const [id, r] of Object.entries(f.rooms)) {
        const k = known(id), n = near(id);
        if (!k && !n) continue;
        const x = cx(r) - RW / 2, y = cy(r) - RH / 2;
        const here = me.room === id;
        rooms.append(svg('rect', { x, y, width: RW, height: RH, rx: 4,
          fill: !k ? '#100F0A' : r.safe ? '#26220F' : '#201D13',
          stroke: !k ? '#6A6446' : here ? '#D9B84A' : r.safe ? '#B89E45' : '#7A7348',
          'stroke-width': 2, 'stroke-dasharray': k ? null : '5 4' }));
        rooms.append(svg('text', { x: cx(r), y: cy(r) + (k ? 24 : 5), 'text-anchor': 'middle', fill: k ? '#EFE9D2' : '#8F886E', 'font-size': 14, 'font-weight': 700 }, k ? r.name : '?'));
        if (s.world.pins[id]) {
          marks.append(svg('text', { x: x + RW - 14, y: y + 18, 'text-anchor': 'middle', fill: '#8CC3C9', 'font-size': 14 }, svg('title', {}, s.world.pins[id]), '✎'));
        }
        const who = [];
        if (me.room === id) who.push([me.name.slice(0, 1), '#D9B84A']);
        if (!you.absent && you.room === id && (you.active || you.waiting)) who.push([you.name.slice(0, 1), '#8CC3C9']);
        who.forEach(([label, col], i) => {
          const px = cx(r) - (who.length - 1) * 14 + i * 28, py = cy(r) - 8;
          marks.append(svg('circle', { cx: px, cy: py, r: 11, fill: col }), svg('text', { x: px, y: py + 4, 'text-anchor': 'middle', fill: '#1A1606', 'font-size': 12, 'font-weight': 700 }, label));
        });
      }
      // 목표가 있는 방 (가 봤거나 옆에 있는 방만)
      for (const id of hint ? E.goalTargets(s, pid) : []) {
        const r = f.rooms[id]; if (!r || !(known(id) || near(id))) continue;
        const x = cx(r) - RW / 2 - 5, y = cy(r) - RH / 2 - 5;
        marks.append(svg('rect', { x, y, width: RW + 10, height: RH + 10, rx: 8, fill: 'none', stroke: '#D9B84A', 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
        marks.append(svg('text', { x: cx(r), y: y - 4, 'text-anchor': 'middle', fill: '#D9B84A', 'font-size': 13, 'font-weight': 700 }, '목표'));
      }
      g.append(corridors, rooms, doorsG, marks);
      // 보이는 방들에 맞춰 확대 (처음엔 2×2칸 이상)
      const shown = Object.values(f.rooms).filter((r) => known(Object.keys(f.rooms).find((k) => f.rooms[k] === r)) || near(Object.keys(f.rooms).find((k) => f.rooms[k] === r)));
      if (shown.length) {
        const xs = shown.map((r) => r.pos[0]), ys = shown.map((r) => r.pos[1]);
        let c0 = Math.min(...xs), c1 = Math.max(...xs), r0 = Math.min(...ys), r1 = Math.max(...ys);
        while (c1 - c0 < 2) { if (c1 < cols) c1++; else if (c0 > 1) c0--; else break; }
        while (r1 - r0 < 1) { if (r1 < rows) r1++; else if (r0 > 1) r0--; else break; }
        g.setAttribute('viewBox', `${(c0 - 1) * CW + PAD / 2} ${(r0 - 1) * CH + PAD / 2} ${(c1 - c0 + 1) * CW + PAD} ${(r1 - r0 + 1) * CH + PAD}`);
      }
      // 플레이 화면의 작은 지도: 지금 있는 방 주변 3×2칸만
      if (mini && me.room) {
        // 지금 방과 목표 쪽 다음 방이 함께 보이는 2×2칸
        const r = f.rooms[me.room], st = hint ? E.stepToward(s, pid) : null, nx = st ? f.rooms[st] : null;
        const cw = Math.min(2, cols), rh = Math.min(2, rows);
        const pick = (a, b, n) => Math.max(1, Math.min(n - 1, b != null ? Math.min(a, b) : (a === n ? a - 1 : a)));
        const c0 = pick(r.pos[0], nx && nx.pos[0] !== r.pos[0] ? nx.pos[0] : null, cols);
        const r0 = pick(r.pos[1], nx && nx.pos[1] !== r.pos[1] ? nx.pos[1] : null, rows);
        g.setAttribute('viewBox', `${(c0 - 1) * CW + PAD / 2} ${(r0 - 1) * CH + PAD / 2} ${cw * CW + PAD} ${rh * CH + PAD}`);
      }
      return g;
    },
    mapLegend(s, pid, f, me, you, g) {
      // 범례 + 메모 핀
      const room = me.room && f.rooms[me.room];
      const pinIn = el('input', { class: 'input', type: 'text', id: 'pin-in', maxlength: 40, value: (me.room && s.world.pins[me.room]) || '', placeholder: '짧은 메모' });
      const legend = el('ul', { class: 'legend', 'aria-label': '범례' },
        el('li', {}, el('span', { class: 'lg-me', text: me.name.slice(0, 1) }), el('span', { text: '나' })),
        !you.absent ? el('li', {}, el('span', { class: 'lg-you', text: you.name.slice(0, 1) }), el('span', { text: you.name })) : null,
        el('li', {}, el('span', { class: 'lg-room' }), el('span', { text: '지나온 방' })),
        el('li', {}, el('span', { class: 'lg-unk' }), el('span', { text: '안 가 본 곳' })),
        el('li', {}, el('span', { class: 'lg-safe' }), el('span', { text: '안전한 방' })),
        el('li', {}, el('span', { class: 'lg-lock' }), el('span', { text: '잠긴 문' })),
        BR.Play && BR.Play.hint ? el('li', {}, el('span', { class: 'lg-goal', text: '목표' }), el('span', { text: '목표가 있는 곳 (힌트)' })) : null,
        el('li', {}, el('span', { class: 'lg-pin', text: '✎' }), el('span', { text: '메모 핀' })),
        room ? el('li', { class: 'pin-form' }, el('form', { class: 'field', style: { width: '100%' }, onsubmit: (e) => { e.preventDefault(); ses().dispatch({ type: 'pin', room: me.room, text: pinIn.value }); } },
          el('label', { for: 'pin-in', text: `메모 · ${room.name}` }), pinIn, el('button', { class: 'btn', type: 'submit' }, '남기기'))) : null);
      return [el('div', { class: 'map-main' }, el('div', { class: 'map-title', text: f.title }), el('div', { class: 'map-svg' }, g)), legend];
    },
    doorMark(x, y, vertical, kind) {
      const w = vertical ? 4 : 16, h = vertical ? 16 : 4;
      const col = kind === 'locked' ? '#D9694F' : kind === 'open' ? '#E9E0BE' : null;
      return svg('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 1, fill: col || '#100F0A', stroke: col ? 'none' : '#8F886E', 'stroke-width': 1, 'stroke-dasharray': col ? null : '2 2' });
    },

    // ───── 쪽지 ─────
    notes(s) {
      const ids = Object.keys(s.notes).sort((a, b) => s.notes[a].order - s.notes[b].order);
      if (!ids.length) return el('div', { class: 'notes' }, el('p', { class: 'muted', text: '아직 찾은 쪽지가 없다.' }));
      if (!this.noteSel || !s.notes[this.noteSel]) this.noteSel = ids[ids.length - 1];
      const list = el('ul', { class: 'note-list', 'aria-label': '쪽지 목록' });
      for (const id of ids) {
        const n = s.notes[id], f = BR.floors[n.floor];
        const mk = MARKS.find((m) => m[0] === n.mark);
        list.append(el('li', {}, el('button', { type: 'button', class: 'note-item', 'aria-current': String(id === this.noteSel), onclick: () => { this.noteSel = id; this.render(); this.view.querySelector('.note-item[aria-current=true]').focus(); } },
          el('span', { class: 't', text: noteText(f.notes[id]) }),
          el('span', { class: 'p' }, el('span', { text: f.rooms[n.room] ? f.rooms[n.room].name : '' }), el('span', { text: mk ? mk[1] : '' })))));
      }
      const n = s.notes[this.noteSel], f = BR.floors[n.floor], def = f.notes[this.noteSel];
      const judge = el('div', { class: 'judge', role: 'radiogroup', 'aria-label': '판단' },
        ...MARKS.map(([k, label]) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(n.mark === k), onclick: () => ses().dispatch({ type: 'mark', note: this.noteSel, mark: n.mark === k ? null : k }) }, label)));
      return el('div', { class: 'notes' }, list, el('article', { class: 'note-read', 'aria-label': '쪽지 읽기' },
        el('div', { class: 'paper' },
          el('div', { class: 'tx' }, ...def.text.map((t) => (typeof t === 'string' ? t : el('u', { text: t.u })))),
          def.paper ? el('div', { class: 'pp', text: def.paper }) : null,
          el('div', { class: 'pl', text: `${BR.floorLabel(n.floor)} · ${f.rooms[n.room] ? f.rooms[n.room].name : ''}` })),
        judge));
    },

    // ───── 소지품 ─────
    items(s, pid) {
      const p = s.players[pid];
      if (this.itemSel && !p.items.find((x) => x.id === this.itemSel)) this.itemSel = null;
      if (!this.itemSel && p.items[0]) this.itemSel = p.items[0].id;
      const grid = el('ul', { class: 'igrid', 'aria-label': `소지품 ${p.items.length}/${E.MAX_SLOTS}` });
      for (let i = 0; i < E.MAX_SLOTS; i++) {
        const it = p.items[i];
        if (!it) { grid.append(el('li', { class: 'islot empty', text: '빈칸' })); continue; }
        const d = BR.ITEMS[it.id];
        grid.append(el('li', { style: { display: 'contents' } }, el('button', { type: 'button', class: 'islot', 'aria-pressed': String(this.itemSel === it.id), onclick: () => { this.itemSel = it.id; this.render(); } },
          U.icon(d.icon), el('span', { text: d.name + (it.n > 1 ? ` ×${it.n}` : '') }))));
      }
      let detail;
      if (!this.itemSel) detail = el('section', { class: 'idetail', 'aria-label': '선택한 물건' }, el('p', { class: 'muted', text: '가방이 비어 있다.' }));
      else {
        const d = BR.ITEMS[this.itemSel], n = E.count(p, this.itemSel);
        const qi = E.other(pid), q = s.players[qi];
        const canGive = s.mode !== 'solo' && E.present(s, qi) && q.room === p.room && !p.down;
        const acts = el('div', { class: 'acts' });
        if (d.combine) acts.append(el('button', { class: 'btn primary', type: 'button', disabled: n < d.combine.n, onclick: () => ses().dispatch({ type: 'use', item: this.itemSel }) }, `조합 (${n}/${d.combine.n})`));
        else if (d.use) acts.append(el('button', { class: 'btn', type: 'button', disabled: p.down, onclick: () => ses().dispatch({ type: 'use', item: this.itemSel }) }, '쓰기'));
        if (s.mode !== 'solo') acts.append(el('button', { class: 'btn primary', type: 'button', disabled: !canGive, 'aria-describedby': canGive ? null : 'give-why', onclick: () => Give.open(this.itemSel) }, '건네기'));
        detail = el('section', { class: 'idetail', 'aria-label': '선택한 물건' },
          U.icon(d.icon),
          el('div', {}, el('h3', { text: d.name }), el('div', { class: 'eff', text: `${d.eff}${n > 1 ? ` · ${n}개` : ''}` })),
          el('p', { class: 'desc', text: d.desc }),
          s.mode !== 'solo' && !canGive ? el('p', { id: 'give-why', class: 'muted', text: `${q.name} · 다른 방` }) : null,
          acts);
      }
      return el('div', { class: 'items' }, grid, detail);
    },

    // ───── 플레이어 상태 (기본 사진만) ─────
    players(s, viewPid) {
      const P = BR.Play;
      const ids = s.players.map((p, i) => i).filter((i) => !s.players[i].absent);
      if (!ids.includes(this.playerSel)) this.playerSel = ids[0];
      const seg = ids.length > 1 ? el('div', { class: 'pl-seg', role: 'group', 'aria-label': '플레이어 고르기' },
        ...ids.map((i) => el('button', { type: 'button', 'aria-pressed': String(this.playerSel === i), onclick: () => { this.playerSel = i; this.render(); } }, s.players[i].name + (i === viewPid ? ' (나)' : '')))) : null;
      const row = el('div', { class: 'pl-row' });
      for (const i of ids) {
        const p = s.players[i], f = E.floorOf(s);
        const chips = E.statusChips(s, i);
        const alert = s.encounter && s.encounter.players.includes(i);
        const grid = el('ul', { class: 'qgrid', 'aria-label': `${p.name} 소지품` });
        for (let k = 0; k < E.MAX_SLOTS; k++) {
          const it = p.items[k];
          if (!it) { grid.append(el('li', { class: 'qslot empty', text: '빈칸' })); continue; }
          const d = BR.ITEMS[it.id];
          grid.append(el('li', { class: 'qslot' }, U.icon(d.icon), el('span', { text: d.name + (it.n > 1 ? ` ×${it.n}` : '') })));
        }
        row.append(el('section', { class: 'pl-card' + (alert ? ' alert' : '') + (this.playerSel !== i ? ' hide-m' : ''), 'aria-label': `${p.name} 상태` },
          el('div', { class: 'pl-top' }, P.photo(i, 'base'),
            el('div', { class: 'pl-info' },
              el('div', {}, el('div', { class: 'nm', text: p.name }), el('div', { class: 'wh', text: `${i === viewPid ? '나' : '동료'} · ${f ? f.title.replace(' · ', ' ') : ''}${p.waiting ? ' · 기다림' : ''}` })),
              P.stat('hp', p.hp), P.stat('san', p.san),
              el('div', { class: 'chips' }, ...(chips.length ? chips : ['정상']).map((c) => el('span', { class: 'chip' + (/쓰러짐|마주침|다침|매달림/.test(c) ? ' warn' : c === '안전한 방' ? ' ok' : ''), text: c }))))),
          el('div', {}, el('div', { class: 'pl-items-head' }, el('span', { text: '소지품' }), el('span', { text: `${p.items.length} / ${E.MAX_SLOTS}` })), grid)));
      }
      return el('div', { class: 'pl-wrap' }, el('h1', { text: '플레이어 상태' }), seg, row);
    },
  };

  // ───── 건네기 (유일한 모달) ─────
  const Give = {
    open(item) {
      const S = ses(), s = S.state, pid = S.viewPid(), p = s.players[pid], qi = E.other(pid), q = s.players[qi];
      const max = E.count(p, item), d = BR.ITEMS[item];
      let n = 1;
      const dlg = document.getElementById('give-dialog');
      dlg.className = 'give';
      const out = el('output', { 'aria-live': 'polite', text: '1' });
      const set = (v) => { n = U.clamp(v, 1, max); out.textContent = String(n); minus.disabled = n <= 1; plus.disabled = n >= max; };
      const minus = el('button', { type: 'button', 'aria-label': '하나 줄이기', onclick: () => set(n - 1) }, '−');
      const plus = el('button', { type: 'button', 'aria-label': '하나 늘리기', onclick: () => set(n + 1) }, '+');
      const same = q.room === p.room;
      const form = el('form', { method: 'dialog', onsubmit: (e) => { e.preventDefault(); S.dispatch({ type: 'give', item, n, to: qi }); dlg.close(); } },
        el('h2', { id: 'give-h' }, U.icon(d.icon), `${d.name} 건네기`),
        el('div', { class: 'to', role: 'group', 'aria-label': '받는 사람' }, BR.Play.photo(qi, 'base'),
          el('div', { class: 'info' }, el('div', { class: 'h' }, el('b', { text: q.name }), el('span', { class: 'chip ' + (same ? 'ok' : 'warn'), text: same ? '같은 방' : '다른 방' })), BR.Play.stat('san', q.san))),
        el('div', { class: 'cnt' }, el('span', { class: 'label', id: 'give-n', text: '개수' }), el('div', { class: 'stepper', role: 'group', 'aria-labelledby': 'give-n' }, minus, out, plus)),
        el('div', { class: 'acts' }, el('button', { class: 'btn', type: 'button', onclick: () => dlg.close() }, '취소'), el('button', { class: 'btn primary', type: 'submit', disabled: !same }, '건네기')));
      U.clear(dlg).append(form);
      set(1);
      dlg.addEventListener('close', () => { const b = document.querySelector('.idetail .btn.primary'); if (b) b.focus(); }, { once: true });
      dlg.showModal();
      form.querySelector('.btn.primary').focus();
    },
  };

  BR.Notebook = NB;
  BR.Give = Give;
})(window.BR);
