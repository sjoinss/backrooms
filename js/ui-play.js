// 플레이 화면: 위(층·목표·소리·소지품), 왼쪽(글 로그 + 선택지), 오른쪽(도트 장면, 카드, 채팅, 수첩 탭)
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
    msg: '',

    build() {
      const r = this.root;
      U.clear(r);
      this.top = el('header', { class: 'topbar' });
      this.log = el('div', { class: 'log', role: 'log', 'aria-live': 'polite', 'aria-label': '글 로그', tabindex: '0' });
      this.act = el('div', { class: 'act' });
      const story = el('section', { class: 'story', 'aria-label': '이야기와 선택지' }, this.log, this.act);
      this.sceneBox = el('div', { class: 'scene' });
      this.cards = el('div', { class: 'cards' });
      this.chatList = el('ul', { class: 'chat-list', 'aria-label': '채팅' });
      this.chatInput = el('input', { type: 'text', maxlength: 200, 'aria-label': '채팅 입력', placeholder: '말하기', autocomplete: 'off' });
      const form = el('form', { class: 'chat-form', onsubmit: (e) => { e.preventDefault(); this.sendChat(); } }, this.chatInput, el('button', { class: 'btn small', type: 'submit' }, '보내기'));
      this.chatBox = el('section', { class: 'chat', 'aria-label': '채팅' },
        el('div', { class: 'sheet-head' }, el('strong', { text: '채팅' }), el('button', { class: 'btn small ghost', onclick: () => this.closeSheet() }, '닫기')),
        this.chatList, form);
      this.chatPreview = el('button', { class: 'btn chat-preview', 'aria-label': '채팅 열기', onclick: () => this.openSheet() });
      const tabs = el('nav', { class: 'nb-tabs', 'aria-label': '수첩' },
        el('button', { class: 'btn', onclick: () => BR.Notebook.open('map') }, '지도'),
        el('button', { class: 'btn', onclick: () => BR.Notebook.open('notes') }, '쪽지'),
        el('button', { class: 'btn', onclick: () => BR.Notebook.open('items') }, '소지품'));
      const side = el('aside', { class: 'side', 'aria-label': '장면과 동료' }, this.sceneBox, this.cards, this.chatPreview, this.chatBox, tabs);
      r.append(this.top, el('div', { class: 'play-body' }, story, side));
      this.scene = new BR.ScenePanel(this.sceneBox);
      this.built = true;
    },

    render() {
      const S = ses(); if (!S) return;
      if (!this.built || !this.root.contains(this.log)) this.build();
      const s = S.state, pid = S.viewPid(), p = s.players[pid];
      document.body.classList.toggle('low-san', p.san <= E.SAN_GLITCH);
      this.renderTop(s, pid);
      this.renderLog(s, pid);
      this.renderAct(s, pid);
      const sc = E.sceneFor(s, pid);
      this.scene.show(sc, p.room ? E.roomOf(s, p.room).name : '');
      BR.Audio.level(s.world.sound, sc.dark);
      this.renderCards(s, pid);
      this.renderChat(s);
      if (BR.Notebook.isOpen()) BR.Notebook.render();
    },

    focus() { return this.firstChoice || this.log; },

    renderTop(s, pid) {
      const f = E.floorOf(s), p = s.players[pid];
      const snd = s.world.sound;
      const bars = el('span', { class: 'bars', 'aria-hidden': 'true' }, ...[1, 2, 3].map((i) => el('i', { class: i <= snd ? 'on' : '' })));
      const items = p.items.length;
      const kids = [
        el('h1', { class: 'floor', text: f ? f.title : '' }),
        el('p', { class: 'goal' }, el('b', { text: '목표' }), E.goalText(s, pid) || '—'),
        el('span', { class: 'meter s' + snd }, el('span', { class: 'label', text: '소리' }), bars, el('span', { text: `${snd} ${BR.SOUND_LABELS[snd]}` })),
      ];
      if (f && f.blackout) {
        const dark = E.isDark(s), soon = !dark && E.isDark(s, s.turn + 1);
        kids.push(el('span', { class: 'chip' + (dark ? ' warn' : soon ? ' warn' : ''), text: dark ? '불: 꺼짐' : soon ? '불: 곧 꺼짐' : '불: 켜짐' }));
      }
      kids.push(el('span', { class: 'chip', text: `소지품 ${items}/${E.MAX_SLOTS}` }));
      if (s.mode === 'coop' && S().role !== 'local') kids.push(el('span', { class: 'status' + (S().connected() ? ' on' : ' err'), text: S().connected() ? '연결됨' : '끊김' }));
      kids.push(el('button', { class: 'btn small ghost', onclick: () => this.leave() }, '나가기'));
      U.clear(this.top).append(...kids);
      function S() { return ses(); }
    },

    renderLog(s, pid) {
      const p = s.players[pid];
      const vis = s.log.filter((e) => e.to === 'all' || e.to === pid);
      const glitch = App().settings.glitch && p.san <= E.SAN_GLITCH;
      const level = p.san <= 1 ? 2 : 1;
      const rebuild = this.logPid !== pid || !vis.length || (vis[0] && this.logN && !vis.some((e) => e.n === this.logN));
      if (rebuild) { U.clear(this.log); this.logPid = pid; this.logN = 0; }
      const fresh = vis.filter((e) => e.n > this.logN);
      for (const e of fresh) {
        const box = el('div', { class: 'e ' + e.kind + (glitch ? ' jitter' : '') + (rebuild ? ' old' : '') });
        if (rebuild) box.style.animation = 'none';
        e.lines.forEach((line, i) => {
          const isNote = /^쪽지: /.test(line);
          const para = el('p', { class: isNote ? 'note-line' : null });
          if (glitch && (e.kind === 'text' || e.kind === 'result' || e.kind === 'danger') && !isNote) para.append(U.glitchLine(line, level, e.n * 13 + i));
          else para.textContent = line;
          if (!rebuild && App().settings.speed !== 'instant') para.style.animation = `in .35s ease ${i * ({ slow: 0.5, normal: 0.25, fast: 0.08 }[App().settings.speed] || 0.25)}s both`;
          box.append(para);
        });
        this.log.append(box);
      }
      if (fresh.length) { this.logN = fresh[fresh.length - 1].n; this.log.scrollTop = this.log.scrollHeight; requestAnimationFrame(() => { this.log.scrollTop = this.log.scrollHeight; }); }
    },

    renderAct(s, pid) {
      const S = ses(), p = s.players[pid];
      const ch = E.choicesFor(s, pid);
      const box = U.clear(this.act);
      this.firstChoice = null;
      this.keyButtons = [];
      if (this.msg) box.append(el('p', { class: 'notice err', role: 'alert', text: this.msg }));
      if (S.mode === 'hotseat') box.append(el('p', { class: 'turn-banner', text: `${p.name} 차례` }));
      if (s.ended) { box.append(el('p', { class: 'muted', text: '…' })); return; }
      // 둘이: 내가 이미 골랐으면 기다림
      const waiting = S.mode === 'coop' && s.picks[pid] != null;
      if (waiting) {
        const q = s.players[E.other(pid)];
        box.append(el('p', { class: 'wait-line', role: 'status' }, `${U.reul(q.name)} 기다리는 중`, this.waitEl = el('span', { text: '' })));
        this.tickWait();
        return;
      }
      if (ch.panel) { box.append(this.panelUI(s, pid, ch.panel)); return; }
      let list;
      const hot = ch.encounter;
      if (ch.encounter) {
        const e = s.encounter;
        box.append(el('p', { class: 'warn-text', role: 'alert', text: `남은 시간 ${e.turnsLeft}턴` }));
        list = ch.actions.map((a) => ({ ...a }));
      } else if (this.menu === 'move' && ch.moves.length) {
        list = ch.moves.map((m) => ({ ...m, sub: m.locked ? '잠김' : '' }));
        list.push({ key: 'back', label: '← 돌아가기', local: true });
      } else {
        this.menu = 'main';
        const acts = ch.actions;
        const room = ch.moves.length ? 3 : 4;
        const pages = Math.max(1, Math.ceil(acts.length / room));
        if (this.page >= pages) this.page = 0;
        list = acts.slice(this.page * room, this.page * room + room);
        if (pages > 1 && list.length === room) { list = list.slice(0, room - 1); list.push({ key: 'more', label: '다른 행동…', local: true }); }
        else if (pages > 1) list.push({ key: 'more', label: '다른 행동…', local: true });
        if (ch.moves.length) list.push({ key: 'move', label: '이동한다', local: true, sub: `문 ${ch.moves.length}` });
        list = list.slice(0, 4);
      }
      // 처음 한 번만 보이는 팁
      if (!BR.Save.seen('tip-keys')) box.append(el('p', { class: 'tip', text: '번호 키로도 고를 수 있어요' }));
      const ol = el('ol', { class: 'choices', 'aria-label': hot ? '대처' : '선택지' });
      list.forEach((c, i) => {
        const b = el('button', { class: 'btn' + (hot && i < 2 ? ' hot' : ''), disabled: c.disabled, onclick: () => this.choose(c) },
          el('span', { class: 'num', 'aria-hidden': 'true', text: String(i + 1) }), el('span', { text: c.label }), c.sub ? el('span', { class: 'sub', text: c.sub }) : null);
        ol.append(el('li', {}, b));
        this.keyButtons.push(b);
        if (i === 0) this.firstChoice = b;
      });
      box.append(ol);
      if (!list.length) box.append(el('p', { class: 'muted', text: '할 수 있는 것이 없다.' }));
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
      const cancel = el('button', { class: 'btn ghost', onclick: () => { this.colorCount = { red: 0, blue: 0, yellow: 0, white: 0 }; ses().dispatch({ type: 'closePanel' }); } }, '취소');
      if (kind === 'colors') {
        const cc = this.colorCount;
        const live = el('p', { class: 'muted', role: 'status', text: `빨강 ${cc.red} · 파랑 ${cc.blue} · 노랑 ${cc.yellow} · 흰색 ${cc.white}` });
        const row = el('div', { class: 'color-btns' });
        for (const [k, name, col] of [['red', '빨강', '#B23A2E'], ['blue', '파랑', '#3A5FA8'], ['yellow', '노랑', '#D4B040'], ['white', '흰색', '#D8D8D0']]) {
          row.append(el('button', { class: 'btn', onclick: () => { cc[k] = (cc[k] + 1) % 10; this.render(); }, 'aria-label': `${name} 버튼 누르기, 지금 ${cc[k]}번` },
            el('span', { class: 'sw', style: { background: col } }), el('span', { text: `${name} ${cc[k]}` })));
        }
        wrap.append(el('p', { text: '버튼을 누른 횟수' }), row, live,
          el('div', { class: 'row' },
            el('button', { class: 'btn primary', onclick: () => { const v = JSON.stringify(cc); this.colorCount = { red: 0, blue: 0, yellow: 0, white: 0 }; this.pick('panel:' + v); } }, '확인'),
            el('button', { class: 'btn', onclick: () => { this.colorCount = { red: 0, blue: 0, yellow: 0, white: 0 }; this.render(); } }, '다시'), cancel));
        this.firstChoice = row.firstChild;
      } else if (kind === 'code') {
        const inp = el('input', { type: 'text', id: 'code-in', maxlength: 3, autocomplete: 'off', lang: 'ko', style: { fontSize: '24px', letterSpacing: '.3em', maxWidth: '200px' } });
        const form = el('form', { class: 'stack', onsubmit: (e) => { e.preventDefault(); this.pick('panel:' + inp.value); } },
          el('div', { class: 'field' }, el('label', { for: 'code-in', text: '단말기 · 글자 세 칸' }), inp),
          el('div', { class: 'row' }, el('button', { class: 'btn primary', type: 'submit' }, '입력'), cancel));
        wrap.append(form);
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
      this.menu = 'main'; this.page = 0; this.msg = '';
      const S = ses();
      BR.Audio.blip(key.startsWith('enc:'));
      S.dispatch({ type: 'pick', key });
      if (S.role === 'guest') { this.render(); }
      setTimeout(() => { if (this.firstChoice && App().cur === 'play' && !BR.Notebook.isOpen()) this.firstChoice.focus({ preventScroll: true }); }, 0);
    },

    photoFor(pid, expr) {
      const ph = ses().photos[pid] || {};
      return ph[expr] || ph.base || null;
    },
    avatar(pid, expr, big) {
      const s = ses().state, p = s.players[pid];
      const src = this.photoFor(pid, expr);
      const ex = BR.EXPRESSIONS.find((x) => x.id === expr);
      return el('span', { class: 'avatar' }, src ? el('img', { src, alt: `${p.name} (${ex ? ex.label : '기본'})` }) : el('span', { 'aria-hidden': 'true', text: p.name.slice(0, 1) }));
    },
    bar(kind, v) {
      return el('div', { class: 'bar ' + kind + (v <= 3 ? ' low' : '') },
        el('span', { text: kind === 'hp' ? '체력' : '정신력' }),
        el('span', { class: 'track', 'aria-hidden': 'true' }, el('span', { class: 'fill', style: { width: v * 10 + '%' } })),
        el('span', { text: `${v}/10` }));
    },
    renderCards(s, viewPid) {
      U.clear(this.cards);
      s.players.forEach((p, i) => {
        const expr = E.exprFor(s, i);
        const chips = E.statusChips(s, i).slice(0, 3);
        const where = p.npc && !p.active ? '무전' : p.waiting ? '기다림' : p.room ? E.roomOf(s, p.room).name : '';
        const card = el('button', { class: 'pcard' + (i === viewPid ? ' me' : ''), onclick: () => BR.Notebook.openPlayers(), 'aria-label': `${p.name} 상태 보기` },
          this.avatar(i, expr),
          el('span', { class: 'stack', style: { gap: '2px', minWidth: 0 } },
            el('span', { class: 'who' }, p.name, el('span', { class: 'where', text: where })),
            this.bar('hp', p.hp), this.bar('san', p.san),
            chips.length ? el('span', { class: 'chips' }, ...chips.map((c) => el('span', { class: 'chip' + (/쓰러짐|마주침|다침|매달림/.test(c) ? ' warn' : c === '안전한 방' ? ' ok' : ''), text: c }))) : null));
        this.cards.append(card);
      });
    },
    renderChat(s) {
      const near = this.chatList.scrollHeight - this.chatList.scrollTop - this.chatList.clientHeight < 40;
      U.clear(this.chatList);
      const last = s.chat.slice(-60);
      const nameOf = (c) => c.from === 'sys' ? '' : s.players[c.from].name;
      for (const c of last) {
        const li = el('li', { class: c.from === 'sys' ? 'sys' : c.npc ? 'npc' : '' });
        if (c.from !== 'sys') li.append(el('span', { class: 'who', text: nameOf(c) + (c.npc && !s.players[1].active ? ' (무전)' : '') }));
        li.append(document.createTextNode(c.text));
        this.chatList.append(li);
      }
      if (!last.length) this.chatList.append(el('li', { class: 'muted', text: '아직 대화가 없어요.' }));
      if (near) this.chatList.scrollTop = this.chatList.scrollHeight;
      const lc = last[last.length - 1];
      U.clear(this.chatPreview).append(el('span', { text: lc ? (lc.from === 'sys' ? lc.text : `${nameOf(lc)}: ${lc.text}`) : '채팅' }));
    },
    sendChat() {
      const t = this.chatInput.value.trim(); if (!t) return;
      this.chatInput.value = '';
      ses().dispatch({ type: 'chat', text: t });
    },
    openSheet() { this.chatBox.classList.add('open'); this.chatInput.focus(); this.chatList.scrollTop = this.chatList.scrollHeight; },
    closeSheet() { this.chatBox.classList.remove('open'); this.chatPreview.focus(); },
    flash(m) { this.msg = m; if (App().cur === 'play') this.render(); App().say(m); },
    leave() {
      const S = ses();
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
