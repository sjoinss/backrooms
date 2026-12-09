// 플레이 화면 (목업 Play / PlayAfter / PlayDanger / Play.m / Play.m.chat)
// 데스크톱: 위 52px 바 / 왼쪽 장면(혼자일 때는 남는 높이만큼 커짐)·방 이름 띠·카드(혼자: 프로필·지도 반반)·채팅·수첩 탭 / 오른쪽 600px 글+선택지
// 모바일: 위 44px 바 / 장면 390×168 / 방·목표 띠 / 카드 2장 / 채팅 한 줄 / 글 / 선택지 / 수첩 탭
(function (BR) {
  'use strict';
  const U = BR.util, el = U.el, E = BR.Engine;
  const App = () => BR.App;
  const ses = () => BR.App.session;

  const Play = {
    root: U.$('#play'),
    built: false,
    menu: 'main', page: 0,
    logPid: null, logN: 0,
    colorCount: { red: 0, blue: 0, yellow: 0, white: 0 },
    msg: '', chatSeen: 0,

    build() {
      const S = ses();
      U.clear(this.root);
      this.top = el('header', { class: 'topbar' });
      this.log = el('div', { class: 'log', role: 'log', 'aria-live': 'polite', 'aria-label': '이야기 로그', tabindex: '0' });
      this.choicesBox = el('div', { class: 'choices', role: 'group', 'aria-label': '선택지' });
      const story = el('section', { class: 'story', 'aria-label': '이야기와 선택지' }, this.log, this.choicesBox);

      this.sceneBox = el('div', { class: 'scene' });
      this.strip = el('div', { class: 'room-strip' });
      this.cards = el('div', { class: 'cards' });
      const solo = S.state.mode === 'solo';
      let lower;
      if (solo) {
        // 혼자: 채팅 자리에 작은 지도 (소지품은 수첩에서)
        this.mini = el('button', { type: 'button', class: 'minimap', 'aria-label': '지도 크게 보기', onclick: () => BR.Notebook.open('map') });
        this.cards.classList.add('solo');
        lower = [];
      } else {
        this.chatList = el('ul', { class: 'chat-list', role: 'log', 'aria-live': 'polite', 'aria-label': '채팅 기록' });
        this.chatInput = el('input', { class: 'input', type: 'text', maxlength: 200, 'aria-label': '채팅 입력', placeholder: '메시지 입력 (Enter로 보내기)', autocomplete: 'off' });
        const form = el('form', { class: 'chat-form', onsubmit: (e) => { e.preventDefault(); this.sendChat(); } }, this.chatInput, el('button', { class: 'btn primary', type: 'submit' }, '보내기'));
        this.chatBox = el('section', { class: 'chat', 'aria-label': '채팅' },
          el('div', { class: 'chat-head' }, el('span', { text: '채팅' }), el('button', { class: 'x', type: 'button', 'aria-label': '채팅 닫기', onclick: () => this.closeSheet() }, '×')),
          this.chatList, form);
        this.chatPeek = el('button', { class: 'chat-peek', type: 'button', 'aria-label': '채팅 열기', onclick: () => this.openSheet() });
        this.chatDim = el('div', { class: 'chat-dim', onclick: () => this.closeSheet() });
        this.mini = null;
        lower = [this.chatPeek, this.chatBox, this.chatDim];
      }
      const tabs = el('nav', { class: 'nbtabs', 'aria-label': '수첩' },
        el('button', { type: 'button', onclick: () => BR.Notebook.open('map') }, '지도'),
        el('button', { type: 'button', onclick: () => BR.Notebook.open('notes') }, '쪽지'),
        el('button', { type: 'button', onclick: () => BR.Notebook.open('items') }, '소지품'));
      const side = el('aside', { class: 'side' + (solo ? ' solo' : ''), 'aria-label': '장면 패널과 플레이어' }, this.sceneBox, this.strip, this.cards, ...lower, tabs);
      // 데스크톱: 왼쪽 장면·카드, 오른쪽 글·선택지
      this.root.append(this.top, el('div', { class: 'pbody' }, side, story));
      this.scene = new BR.ScenePanel(this.sceneBox, { grow: solo });
      this.logPid = null; this.logN = 0; this.chatSeen = S.state.chat.length;
      this.built = true;
    },

    render() {
      const S = ses(); if (!S) return;
      if (!this.built || !this.root.contains(this.log)) this.build();
      const s = S.state, pid = S.viewPid(), p = s.players[pid];
      this.renderTop(s, pid);
      this.renderLog(s, pid);
      this.renderChoices(s, pid);
      const sc = E.sceneFor(s, pid);
      const room = p.room ? E.roomOf(s, p.room).name : '';
      this.scene.show(sc, room);
      U.clear(this.strip).append(room, el('span', { class: 'g', text: ' · 목표 ' + (E.goalText(s, pid) || '—') }));
      BR.Audio.level(s.world.sound, sc.dark);
      this.renderCards(s, pid);
      if (this.mini) this.renderMini(s, pid); else this.renderChat(s, pid);
      if (BR.Notebook.isOpen()) BR.Notebook.render();
    },

    focus() { return this.firstChoice || this.log; },

    renderTop(s, pid) {
      const f = E.floorOf(s), p = s.players[pid], snd = s.world.sound;
      const meter = el('span', { class: 'meter s' + snd, role: 'img', 'aria-label': `소리 ${snd}단계 ${BR.SOUND_LABELS[snd]}` },
        el('span', { class: 'bars', 'aria-hidden': 'true' }, ...[1, 2, 3].map((i) => el('i', { class: i <= snd ? 'on' : '' }))),
        el('span', { class: 'lbl', 'aria-hidden': 'true', text: BR.SOUND_LABELS[snd] }));
      const r = el('div', { class: 'r' }, meter);
      if (f && f.blackout) {
        const dark = E.isDark(s), soon = !dark && E.isDark(s, s.turn + 1);
        r.append(el('span', { class: 'light-chip' + (dark || soon ? ' off' : ''), text: dark ? '불 꺼짐' : soon ? '불 곧 꺼짐' : '불 켜짐' }));
      }
      if (f && f.tide) {
        const high = E.isHigh(s), soon = !high && E.isHigh(s, s.turn + 1);
        r.append(el('span', { class: 'light-chip' + (high || soon ? ' off' : ''), text: high ? '밀물' : soon ? '물 곧 참' : '썰물' }));
      }
      r.append(el('span', { class: 'inv' }, '소지품 ', el('b', { text: `${p.items.length} / ${E.MAX_SLOTS}` })));
      if (s.mode === 'coop' && ses().role !== 'local') r.append(el('span', { class: 'inv' }, el('span', { class: 'dot ' + (ses().connected() ? 'on' : 'err'), style: { marginRight: '6px' } }), ses().connected() ? '연결됨' : '끊김'));
      r.append(el('button', { class: 'exit', type: 'button', onclick: () => this.leave() }, '나가기'));
      U.clear(this.top).append(
        el('div', { class: 'l' }, el('h1', { class: 'floor', text: f ? f.title : '' }), el('span', { class: 'goal', text: '목표 ' + (E.goalText(s, pid) || '—') })),
        r);
    },

    // 글 로그: 아래에 붙어 쌓이고, 마지막 묶음만 밝게
    renderLog(s, pid) {
      const p = s.players[pid];
      const vis = s.log.filter((e) => e.to === 'all' || e.to === pid);
      const glitch = App().settings.glitch && p.san <= E.SAN_GLITCH;
      const level = p.san <= 1 ? 2 : 1;
      const rebuild = this.logPid !== pid || (this.logN && !vis.some((e) => e.n === this.logN));
      if (rebuild) { U.clear(this.log).append(el('div', { class: 'spacer' })); this.logPid = pid; this.logN = 0; }
      // 지난 줄의 타이머·팁은 지운다
      this.log.querySelectorAll('.timer,.tip').forEach((n) => n.remove());
      const fresh = vis.filter((e) => e.n > this.logN);
      if (fresh.length) this.log.querySelectorAll('.e.new').forEach((n) => n.classList.remove('new'));
      const speed = App().settings.speed;
      const total = fresh.reduce((n, e) => n + e.lines.length, 0) || 1;
      const base = { slow: 0.5, normal: 0.22, fast: 0.07, instant: 0 }[speed] ?? 0.22;
      const step = Math.min(base, (speed === 'slow' ? 2.4 : 1.2) / total); // 한꺼번에 많이 들어와도 금방 다 보이게
      let k = 0;
      for (const e of fresh) {
        const box = el('div', { class: 'e k-' + e.kind + (glitch ? ' jitter' : '') + (rebuild ? '' : ' new') + (!rebuild && speed !== 'instant' ? ' anim' : '') });
        e.lines.forEach((line, i) => {
          const isNote = /^쪽지: /.test(line);
          const para = el('p', { class: isNote ? 'note-line' : null });
          if (glitch && /text|result|danger/.test(e.kind) && !isNote) para.append(U.glitchLine(line, level, e.n * 13 + i));
          else para.textContent = line;
          if (!rebuild && step) para.style.animationDelay = (k++ * step) + 's';
          box.append(para);
        });
        this.log.append(box);
      }
      if (rebuild) { const last = this.log.lastElementChild; if (last && last.classList.contains('e')) last.classList.add('new'); }
      if (fresh.length) this.logN = fresh[fresh.length - 1].n;
      if (s.encounter && s.encounter.players.includes(pid)) this.log.append(el('p', { class: 'timer', role: 'alert', text: `남은 시간: ${s.encounter.turnsLeft}턴 안에 정해야 한다` }));
      if (!BR.Save.seen('tip-keys') && !p.down) this.log.append(el('p', { class: 'tip', text: '번호 키로도 고를 수 있어요' }));
      this.log.scrollTop = this.log.scrollHeight;
      requestAnimationFrame(() => { this.log.scrollTop = this.log.scrollHeight; });
    },

    renderChoices(s, pid) {
      const S = ses(), p = s.players[pid];
      const ch = E.choicesFor(s, pid);
      const box = U.clear(this.choicesBox);
      this.firstChoice = null; this.keyButtons = [];
      if (this.msg) box.append(el('p', { class: 'notice err', role: 'alert', text: this.msg }));
      if (S.mode === 'hotseat') box.append(el('p', { class: 'turnline', text: `${p.name} 차례` }));
      else if (s.mode !== 'solo' && s.picks[pid] == null && s.picks[E.other(pid)] != null) box.append(el('p', { class: 'turnline', text: ((n) => `${n}${U.hasJong(n) ? "은" : "는"} 이미 골랐다.`)(s.players[E.other(pid)].name) }));
      if (s.ended) { box.append(el('p', { class: 'waitline', text: '…' })); return; }
      if (S.mode === 'coop' && s.picks[pid] != null) {
        const q = s.players[E.other(pid)];
        box.append(el('p', { class: 'waitline', role: 'status' }, `${U.reul(q.name)} 기다리는 중`, this.waitEl = el('span', { text: '' })));
        this.tickWait();
        return;
      }
      if (ch.panel) { box.append(this.panelUI(s, pid, ch.panel)); return; }
      let list;
      const hot = ch.encounter;
      // 힌트는 헤맬 때만: 새로 알아낸 것 없이 가 본 방만 여러 번 오가면 버튼이 나온다
      const lost = !hot && ch.moves.length && E.isLost(s, pid) && E.goalTargets(s, pid).length;
      if (!lost) this.hint = false;
      if (hot) list = ch.actions.slice();
      else if (this.menu === 'move' && ch.moves.length) {
        list = ch.moves.map((m) => ({ ...m, sub: this.hint && m.toward ? '목표 쪽' : m.locked ? '잠김' : '', toward: this.hint && m.toward }));
        list.push({ key: 'back', label: '돌아간다', local: true });
      } else if (ch.actions.length + ch.moves.length <= 4) {
        // 다 들어가면 문도 바로 보여 준다
        this.menu = 'main';
        list = [...ch.actions, ...ch.moves.map((m) => ({ ...m, sub: this.hint && m.toward ? '목표 쪽' : m.locked ? '잠김' : '', toward: this.hint && m.toward }))];
      } else {
        this.menu = 'main';
        const acts = ch.actions, room = ch.moves.length ? 3 : 4;
        const pages = Math.max(1, Math.ceil(acts.length / room));
        if (this.page >= pages) this.page = 0;
        list = acts.slice(this.page * room, this.page * room + room);
        if (pages > 1) { if (list.length === room) list.pop(); list.push({ key: 'more', label: '다른 행동', local: true }); }
        if (ch.moves.length) list.push({ key: 'move', label: '이동한다', local: true, sub: this.hint && ch.moves.some((m) => m.toward) ? '목표 쪽 있음' : `문 ${ch.moves.length}`, toward: this.hint && ch.moves.some((m) => m.toward) });
        list = list.slice(0, 4);
      }
      list.forEach((c, i) => {
        const b = el('button', { type: 'button', class: 'choice' + (hot && i < 2 ? ' hot' : '') + (c.toward ? ' toward' : '') + (c.key && c.key.startsWith('go:') ? ' go' : ''), disabled: c.disabled, onclick: () => this.choose(c) },
          el('span', { class: 'n', 'aria-hidden': 'true', text: String(i + 1) }), el('span', { text: c.label }), c.sub ? el('span', { class: 's', text: c.sub }) : null);
        box.append(b); this.keyButtons.push(b);
        if (i === 0) this.firstChoice = b;
      });
      if (!list.length) box.append(el('p', { class: 'waitline', text: '할 수 있는 것이 없다.' }));
      if (lost) {
        box.append(el('button', { type: 'button', class: 'linkbtn hint', 'aria-pressed': String(!!this.hint), onclick: () => { this.hint = !this.hint; this.render(); } },
          this.hint ? '힌트 숨기기' : '어디로 가야 할지 모르겠다 (힌트)'));
      }
    },

    tickWait() {
      if (!this.waitEl) return;
      const S = ses(); const s = S.state;
      const until = S.role === 'guest' ? S.waitUntil : s.pickDeadline;
      this.waitEl.textContent = until ? ` (${Math.max(0, Math.ceil((until - Date.now()) / 1000))}초)` : '';
      if (S.role === 'guest' && until) { clearTimeout(this._wt); this._wt = setTimeout(() => this.tickWait(), 500); }
    },

    panelUI(s, pid, kind) {
      const wrap = el('div', { class: 'panel-ui' });
      const reset = () => { this.colorCount = { red: 0, blue: 0, yellow: 0, white: 0 }; };
      const cancel = el('button', { class: 'btn ghost', type: 'button', onclick: () => { reset(); ses().dispatch({ type: 'closePanel' }); } }, '취소');
      if (kind === 'colors') {
        const cc = this.colorCount;
        const row = el('div', { class: 'color-btns' });
        for (const [k, name, col] of [['red', '빨강', '#B23A2E'], ['blue', '파랑', '#3A5FA8'], ['yellow', '노랑', '#D4B040'], ['white', '흰색', '#D8D8D0']]) {
          row.append(el('button', { class: 'btn', type: 'button', onclick: () => { cc[k] = (cc[k] + 1) % 10; this.render(); this.keyButtons && this.choicesBox.querySelectorAll('.color-btns .btn')[['red', 'blue', 'yellow', 'white'].indexOf(k)].focus(); }, 'aria-label': `${name} 버튼 누르기, 지금 ${cc[k]}번` },
            el('span', { class: 'sw', style: { background: col } }), el('span', { text: `${name} ${cc[k]}` })));
        }
        wrap.append(row, el('div', { class: 'seg' },
          el('button', { class: 'btn primary', type: 'button', onclick: () => { const v = JSON.stringify(cc); reset(); this.pick('panel:' + v); } }, '확인'),
          el('button', { class: 'btn', type: 'button', onclick: () => { reset(); this.render(); } }, '다시'), cancel));
        this.firstChoice = row.firstChild;
      } else if (kind === 'code' || kind.startsWith('code:')) {
        const f = E.floorOf(s), c = kind === 'code' ? { len: 3, label: '단말기 · 글자 세 칸' } : (f.codes || {})[kind.slice(5)] || {};
        const inp = el('input', { class: 'input', type: 'text', id: 'code-in', maxlength: c.len || 3, inputmode: c.numeric ? 'numeric' : null, autocomplete: 'off', lang: 'ko', style: { fontSize: '24px', letterSpacing: '.3em', maxWidth: '220px' } });
        wrap.append(el('form', { class: 'panel-ui', onsubmit: (e) => { e.preventDefault(); this.pick('panel:' + inp.value); } },
          el('div', { class: 'field' }, el('label', { for: 'code-in', text: c.label || '번호' }), inp),
          el('div', { class: 'seg' }, el('button', { class: 'btn primary', type: 'submit' }, '입력'), cancel)));
        this.firstChoice = inp;
      }
      return wrap;
    },

    choose(c) {
      if (c.local) {
        if (c.key === 'move') this.menu = 'move';
        else if (c.key === 'back') this.menu = 'main';
        else if (c.key === 'more') this.page += 1;
        this.render();
        if (this.firstChoice) this.firstChoice.focus();
        return;
      }
      this.pick(c.key);
    },
    pick(key) {
      BR.Save.markSeen('tip-keys');
      this.menu = 'main'; this.page = 0; this.msg = ''; this.hint = false;
      const S = ses();
      BR.Audio.blip(key.startsWith('enc:'));
      S.dispatch({ type: 'pick', key });
      if (S.role === 'guest') this.render();
      setTimeout(() => { if (this.firstChoice && App().cur === 'play' && !BR.Notebook.isOpen()) this.firstChoice.focus({ preventScroll: true }); }, 0);
    },

    // ── 사진·막대 (수첩·상세에서도 쓴다) ──
    photoFor(pid, expr) { const ph = ses().photos[pid] || {}; return ph[expr] || ph.base || null; },
    photo(pid, expr, cls) {
      const p = ses().state.players[pid], src = this.photoFor(pid, expr);
      const ex = BR.EXPRESSIONS.find((x) => x.id === expr);
      return el('span', { class: 'photo' + (cls ? ' ' + cls : '') }, src ? el('img', { src, alt: `${p.name} 표정 사진 (${ex ? ex.label : '기본'})` }) : el('span', { 'aria-hidden': 'true', text: p.name.slice(0, 1) }));
    },
    stat(kind, v) {
      const label = kind === 'hp' ? '체력' : '정신력';
      return el('div', { class: 'stat' },
        el('div', { class: 'row' }, el('span', { text: label }), el('b', { text: `${v}/10` })),
        el('div', { class: 'bar' + (kind === 'san' ? ' san' : ''), role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 10, 'aria-valuenow': v }, el('i', { style: { width: v * 10 + '%' } })));
    },
    stateText(s, i) { const c = E.statusChips(s, i).filter((x) => x !== '안전한 방'); return c.length ? c.join(' · ') : '정상'; },
    renderCards(s, viewPid) {
      U.clear(this.cards);
      if (this.mini) this.cards.append(this.mini);
      s.players.forEach((p, i) => {
        if (p.absent) return;
        const alert = s.encounter && s.encounter.players.includes(i);
        const role = i === viewPid ? '나' : '동료';
        const where = p.waiting ? '기다림' : `${role} · ${BR.floorLabel(s.floor)}`;
        this.cards.insertBefore(el('button', { type: 'button', class: 'pcard' + (i === viewPid ? ' me' : '') + (alert ? ' alert' : ''), onclick: () => BR.Notebook.openPlayers(i), 'aria-label': `${p.name} 상세 보기` },
          this.photo(i, E.exprFor(s, i)),
          el('span', { class: 'info' },
            el('span', { class: 'head' }, el('b', { text: p.name }), el('span', { text: where })),
            this.stat('hp', p.hp), this.stat('san', p.san),
            el('span', { class: 'state', text: '상태: ' + this.stateText(s, i) }))), this.mini || null);
      });
    },
    renderMini(s, pid) {
      U.clear(this.mini).append(el('span', { class: 'mini-head' }, el('span', { text: '지도' }), el('span', { text: '크게 보기' })), BR.Notebook.mapSvg(s, pid, true, this.hint));
    },
    renderQuick(s, pid) {
      const p = s.players[pid];
      const grid = el('div', { class: 'qgrid' });
      for (let i = 0; i < E.MAX_SLOTS; i++) {
        const it = p.items[i];
        if (!it) { grid.append(el('div', { class: 'qslot empty', text: '빈칸' })); continue; }
        const d = BR.ITEMS[it.id];
        grid.append(el('button', { type: 'button', class: 'qslot', onclick: () => { BR.Notebook.itemSel = it.id; BR.Notebook.open('items'); } },
          U.icon(d.icon), el('span', { text: d.name + (it.n > 1 ? ` ×${it.n}` : '') })));
      }
      U.clear(this.quick).append(el('div', { class: 'quick-head' }, el('span', { text: '소지품' }), el('span', { text: `${p.items.length} / ${E.MAX_SLOTS}` })), grid);
    },
    renderChat(s, pid) {
      const near = this.chatList.scrollHeight - this.chatList.scrollTop - this.chatList.clientHeight < 40;
      U.clear(this.chatList).append(el('li', { class: 'spacer', 'aria-hidden': 'true' }));
      const last = s.chat.slice(-60);
      for (const c of last) {
        if (!c || (c.from !== 'sys' && c.from !== 0 && c.from !== 1)) continue;
        if (c.from === 'sys') { this.chatList.append(el('li', { class: 'sys', text: String(c.text) })); continue; }
        this.chatList.append(el('li', {}, el('span', { class: 'nm p' + c.from, text: s.players[c.from].name }), c.text));
      }
      if (near) this.chatList.scrollTop = this.chatList.scrollHeight;
      const lc = [...last].reverse().find((c) => c && (c.from === 0 || c.from === 1)) || null;
      const open = this.chatBox.classList.contains('open');
      if (open) this.chatSeen = s.chat.length;
      const unread = s.chat.slice(this.chatSeen).filter((c) => c.from !== 'sys' && c.from !== pid).length;
      U.clear(this.chatPeek).append(el('span', { class: 'lb', text: '채팅' }),
        el('span', { class: 'msg' }, lc ? (lc.from === 'sys' ? lc.text : [el('b', { class: 'nm', style: { color: lc.from === 0 ? 'var(--accent)' : 'var(--teal)' }, text: s.players[lc.from].name + ' ' }), lc.text]) : ''),
        unread ? el('span', { class: 'badge', 'aria-label': `안 읽은 메시지 ${unread}`, text: String(unread) }) : null);
    },
    sendChat() {
      const t = this.chatInput.value.trim(); if (!t) return;
      this.chatInput.value = '';
      ses().dispatch({ type: 'chat', text: t });
    },
    openSheet() { this.chatBox.classList.add('open'); this.chatDim.classList.add('open'); this.chatSeen = ses().state.chat.length; this.render(); this.chatInput.focus(); },
    closeSheet() { this.chatBox.classList.remove('open'); this.chatDim.classList.remove('open'); this.chatPeek.focus(); },
    flash(m) { this.msg = m; if (App().cur === 'play') this.render(); App().say(m); },
    leave() {
      const S = ses();
      if (BR.Notebook.isOpen()) BR.Notebook.close();
      if (S) { S.persist(); S.end(); }
      App().session = null; this.built = false;
      App().show('main');
    },
  };

  // 번호 키 1~4, ESC
  document.addEventListener('keydown', (e) => {
    if (BR.App.cur !== 'play') return;
    if (e.key === 'Escape') {
      if (Play.chatBox && Play.chatBox.classList.contains('open')) { Play.closeSheet(); return; }
      if (BR.Notebook.isOpen()) { BR.Notebook.close(); return; }
      if (Play.menu !== 'main') { Play.menu = 'main'; Play.render(); }
      return;
    }
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
    if (BR.Notebook.isOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= 4 && Play.keyButtons && Play.keyButtons[n - 1] && !Play.keyButtons[n - 1].disabled) { e.preventDefault(); Play.keyButtons[n - 1].click(); }
  });

  document.addEventListener('DOMContentLoaded', () => { BR.App.screens.play = Play; });
  BR.Play = Play;
})(window.BR);
