// 시작 밖의 화면들: 이어하기, 로비, 표정 사진, 설정, 끝
(function (BR) {
  'use strict';
  const U = BR.util, el = U.el, E = BR.Engine;
  const App = () => BR.App;
  const MODE_LABEL = { solo: '혼자', coop: '둘이', hotseat: '번갈아' };

  function head(title, id, back) {
    return el('div', { class: 'page-head' },
      el('button', { class: 'btn ghost small', onclick: back || (() => App().show('main')) }, '← 처음으로'),
      el('h1', { id, text: title }));
  }

  // ───────── 표정 사진 칸 ─────────
  function photoSlots(pid, ids, onChange) {
    const prof = BR.Save.profile(pid);
    const wrap = el('div', { class: ids.length > 4 ? 'slots all' : 'slots' });
    const err = el('p', { class: 'muted warn-text', role: 'alert' });
    for (const id of ids) {
      const ex = BR.EXPRESSIONS.find((x) => x.id === id);
      const src = prof.photos[id];
      const ph = el('div', { class: 'ph' }, src ? el('img', { src, alt: `${ex.label} 표정 사진` }) : el('span', { text: ex.required ? '필수' : '기본 사진' }));
      const input = el('input', { type: 'file', accept: 'image/*', 'aria-label': `${ex.label} 사진 등록` });
      input.addEventListener('change', async () => {
        const f = input.files && input.files[0]; if (!f) return;
        try {
          const data = await U.shrinkPhoto(f);
          const p = BR.Save.profile(pid); p.photos[id] = data;
          if (!BR.Save.setProfile(pid, p)) throw new Error('저장 공간이 부족해요. 다른 사진을 지워 주세요.');
          err.textContent = ''; onChange();
        } catch (e) { err.textContent = e.message; }
      });
      const actions = el('div', { class: 'row' },
        el('span', { class: 'btn small file-btn' }, src ? '바꾸기' : '사진 등록', input),
        src ? el('button', { class: 'btn small ghost', 'aria-label': `${ex.label} 사진 지우기`, onclick: () => { const p = BR.Save.profile(pid); delete p.photos[id]; BR.Save.setProfile(pid, p); onChange(); } }, '지우기') : null);
      wrap.append(el('div', { class: 'slot' }, ph, el('span', { class: 'name' }, ex.label, ex.required ? el('span', { class: 'req', text: ' *' }) : null), actions));
    }
    return el('div', { class: 'stack' }, wrap, err);
  }

  function nameField(pid, onChange) {
    const prof = BR.Save.profile(pid);
    const id = 'name-' + pid;
    const input = el('input', { type: 'text', id, maxlength: 10, value: prof.name, autocomplete: 'off' });
    input.addEventListener('input', () => { const p = BR.Save.profile(pid); p.name = input.value.trim() || (pid === 0 ? '도리' : '모모'); BR.Save.setProfile(pid, p); if (onChange) onChange(); });
    return el('div', { class: 'field' }, el('label', { for: id, text: '이름' }), input);
  }

  // ───────── 이어하기 ─────────
  const Continue = {
    root: U.$('#continue'),
    confirmId: null,
    render() {
      const list = BR.Save.list();
      const page = el('div', { class: 'page' }, head('이어하기', 'continue-h'));
      if (!list.length) {
        page.append(el('div', { class: 'notice' }, el('p', { text: '저장 없음' })));
      } else {
        const ul = el('ul', { class: 'save-list' });
        for (const s of list) {
          const btns = el('div', { class: 'row' });
          if (s.ended) btns.append(el('span', { class: 'chip', text: '끝까지 감' }));
          else if (s.mode === 'coop') {
            btns.append(el('button', { class: 'btn primary', onclick: () => this.open(s, 'coop') }, '둘이 이어하기'));
            btns.append(el('button', { class: 'btn', onclick: () => this.open(s, 'alone') }, '혼자 이어하기'));
          } else btns.append(el('button', { class: 'btn primary', onclick: () => this.open(s) }, '이어하기'));
          if (this.confirmId === s.id) btns.append(el('button', { class: 'btn danger', onclick: () => { BR.Save.remove(s.id); this.confirmId = null; this.render(); } }, '정말 지우기'));
          else btns.append(el('button', { class: 'btn ghost', onclick: () => { this.confirmId = s.id; this.render(); } }, '지우기'));
          ul.append(el('li', { class: 'save-item' },
            el('h2', { text: s.floorTitle }),
            el('div', { class: 'save-meta' },
              el('span', { text: MODE_LABEL[s.mode] || s.mode }),
              el('span', { text: `방 ${s.rooms}곳` }),
              el('span', { text: U.fmtTime(s.savedAt) })),
            el('div', { class: 'save-meta' }, ...s.players.filter((p) => !p.npc || p.room).map((p) => el('span', { text: `${p.name} 체력 ${p.hp}/10 · 정신력 ${p.san}/10${p.room ? ' · ' + p.room : ''}` }))),
            btns));
        }
        page.append(ul);
      }
      U.clear(this.root).append(page);
    },
    open(sum, how) {
      const state = BR.Save.load(sum.id);
      if (!state) { App().say('저장을 읽지 못했어요.'); return; }
      if (sum.mode === 'coop' && how === 'coop') { App().show('lobby', { mode: 'coop', resume: state, myPid: sum.myPid || 0 }); return; }
      if (sum.mode === 'coop' && how === 'alone') {
        const me = sum.myPid || 0, q = state.players[E.other(me)];
        q.waiting = true; state.picks = {}; state.pickDeadline = null;
        if (state.encounter) state.encounter.players = state.encounter.players.filter((i) => i === me);
        App().startSession({ mode: 'coop', role: 'local', state, me });
        return;
      }
      App().startSession({ mode: state.mode, role: 'local', state });
    },
  };

  // ───────── 로비 ─────────
  const Lobby = {
    root: U.$('#lobby'),
    opts: { mode: 'solo' },
    tab: 'host',
    link: null, offer: '', answer: '', partner: null, partnerPhotos: {}, partnerSaves: [], status: '', error: '', merge: null,
    render(opts) {
      if (opts) {
        if (this.link && opts !== this.opts) { this.link.close(); this.link = null; }
        this.opts = opts; this.offer = ''; this.answer = ''; this.partner = null; this.partnerPhotos = {}; this.error = ''; this.status = ''; this.merge = null;
        this.tab = opts.resume ? 'host' : (this.tab || 'host');
      }
      const o = this.opts;
      const title = o.resume ? '둘이 이어하기' : o.mode === 'solo' ? '혼자 시작' : '둘이 시작';
      const page = el('div', { class: 'page' }, head(title, 'lobby-h', () => { if (this.link) { this.link.close(); this.link = null; } App().show('main'); }));
      const grid = el('div', { class: 'lobby-grid' });
      const rerender = () => this.render();

      // 나
      grid.append(el('section', { class: 'card', 'aria-labelledby': 'me-h' },
        el('h2', { id: 'me-h', text: o.mode === 'coop' && this.tab === 'hotseat' ? '첫 번째 사람' : '나' }),
        el('div', { class: 'stack' }, nameField(0), photoSlots(0, BR.LOBBY_EXPR, rerender),
          el('div', { class: 'row' }, el('button', { class: 'btn', onclick: () => App().show('expressions', { pid: 0 }) }, '표정 더 설정')))));

      if (o.mode === 'coop') grid.append(this.coopCard());
      page.append(grid);

      // 시작
      const can = this.canStart();
      const startRow = el('div', { class: 'row', style: { marginTop: '20px' } });
      if (!(o.mode === 'coop' && this.tab === 'join')) {
        startRow.append(el('button', { class: 'btn primary', disabled: !can.ok, onclick: () => this.start() }, '시작'));
        if (!can.ok) startRow.append(el('span', { class: 'muted', text: can.why }));
      }
      page.append(startRow);
      U.clear(this.root).append(page);
    },
    hasBase(pid) { return !!BR.Save.profile(pid).photos.base; },
    canStart() {
      const o = this.opts;
      if (!this.hasBase(0)) return { ok: false, why: '기본 사진을 등록해 주세요.' };
      if (o.mode === 'solo') return { ok: true };
      if (this.tab === 'hotseat') return this.hasBase(1) ? { ok: true } : { ok: false, why: '두 번째 사람의 기본 사진을 등록해 주세요.' };
      if (this.tab === 'host') {
        if (!this.link || this.link.status !== 'open' || !this.partner) return { ok: false, why: '상대와 연결되면 시작할 수 있어요.' };
        if (this.merge && !this.merge.decided) return { ok: false, why: '저장 기록을 먼저 골라 주세요.' };
        return { ok: true };
      }
      return { ok: false, why: '' };
    },
    coopCard() {
      const card = el('section', { class: 'card', 'aria-labelledby': 'with-h' }, el('h2', { id: 'with-h', text: '함께하기' }));
      const tabs = el('div', { class: 'tabs', role: 'group', 'aria-label': '연결 방법' });
      const tabDefs = this.opts.resume ? [['host', '방 만들기'], ['join', '들어가기']] : [['host', '방 만들기'], ['join', '들어가기'], ['hotseat', '한 화면에서 번갈아']];
      for (const [k, label] of tabDefs) tabs.append(el('button', { class: 'btn small', 'aria-pressed': String(this.tab === k), onclick: () => { if (this.link) { this.link.close(); this.link = null; } this.tab = k; this.offer = this.answer = ''; this.partner = null; this.error = ''; this.render(); } }, label));
      card.append(tabs);
      if (!BR.Net.supported && this.tab !== 'hotseat') card.append(el('p', { class: 'notice err', text: '이 브라우저는 연결 기능(WebRTC)을 지원하지 않아요. 한 화면에서 번갈아 할 수 있어요.' }));
      if (this.tab === 'hotseat') {
        card.append(el('h3', { text: '두 번째 사람', style: { fontSize: '16px', margin: '8px 0' } }), el('div', { class: 'stack' }, nameField(1), photoSlots(1, BR.LOBBY_EXPR, () => this.render()),
          el('div', { class: 'row' }, el('button', { class: 'btn', onclick: () => App().show('expressions', { pid: 1 }) }, '표정 더 설정'))));
        return card;
      }
      const box = el('div', { class: 'code-box' });
      const copyBtn = (ta) => el('button', { class: 'btn small', onclick: async () => { try { await navigator.clipboard.writeText(ta.value); App().say('복사했어요'); } catch (e) { ta.select(); } } }, '복사');
      if (this.tab === 'host') {
        if (!this.offer) box.append(el('button', { class: 'btn primary', onclick: () => this.makeOffer() }, '코드 만들기'));
        else {
          const ta = el('textarea', { id: 'offer', readonly: true, rows: 3 }); ta.value = this.offer;
          const ans = el('textarea', { id: 'answer-in', rows: 3, placeholder: '상대가 보낸 답장 코드' });
          box.append(el('div', { class: 'field' }, el('label', { for: 'offer', text: '보낼 코드' }), ta), el('div', { class: 'row' }, copyBtn(ta)),
            el('div', { class: 'field' }, el('label', { for: 'answer-in', text: '받은 답장 코드' }), ans),
            el('div', { class: 'row' }, el('button', { class: 'btn primary', disabled: this.link && this.link.status === 'open', onclick: () => this.acceptAnswer(ans.value) }, '연결')));
        }
      } else {
        const inp = el('textarea', { id: 'offer-in', rows: 3, placeholder: '방 만든 사람이 보낸 코드' });
        box.append(el('div', { class: 'field' }, el('label', { for: 'offer-in', text: '받은 방 코드' }), inp),
          el('div', { class: 'row' }, el('button', { class: 'btn primary', disabled: !!this.answer, onclick: () => this.makeAnswer(inp.value) }, '답장 코드 만들기')));
        if (this.answer) {
          const ta = el('textarea', { id: 'answer', readonly: true, rows: 3 }); ta.value = this.answer;
          box.append(el('div', { class: 'field' }, el('label', { for: 'answer', text: '돌려보낼 코드' }), ta), el('div', { class: 'row' }, copyBtn(ta)));
        }
      }
      card.append(box);
      const st = this.link ? this.link.status : 'idle';
      const stText = { idle: '연결 안 됨', making: '코드 만드는 중…', waiting: '답장을 기다리는 중', connecting: '연결하는 중…', open: this.partner ? `연결됨 · ${this.partner.name}` : '연결됨', lost: '연결이 끊겼어요', closed: '연결 안 됨' }[st];
      card.append(el('p', { class: 'status' + (st === 'open' ? ' on' : st === 'lost' ? ' err' : ''), role: 'status', text: stText }));
      if (this.tab === 'join' && st === 'open') card.append(el('p', { class: 'muted', text: '방 만든 사람이 시작하면 바로 들어가요.' }));
      if (this.error) card.append(el('p', { class: 'notice err', role: 'alert', text: this.error }));
      if (this.merge && !this.merge.decided) {
        const m = this.merge;
        card.append(el('div', { class: 'notice', role: 'alert' },
          el('p', { text: `두 사람의 저장이 달라요. 내 기록 ${U.fmtTime(m.mine)} · ${this.partner.name}의 기록 ${U.fmtTime(m.theirs)}` }),
          el('div', { class: 'row', style: { marginTop: '8px' } },
            el('button', { class: 'btn primary', onclick: () => this.decideMerge(true) }, `더 나중 기록(${U.fmtTime(Math.max(m.mine, m.theirs))})에 맞추기`),
            el('button', { class: 'btn', onclick: () => this.decideMerge(false) }, `${m.mine >= m.theirs ? '상대' : '내'} 기록으로 하기`))));
      }
      return card;
    },
    newLink() {
      const link = new BR.Net.Link(App().settings.stun);
      link.on('status', (st) => {
        if (st === 'open') this.sendHello();
        if (App().cur === 'lobby') this.render();
      });
      link.on('message', (m) => this.onMessage(m));
      this.link = link;
      return link;
    },
    async makeOffer() {
      this.error = '';
      try { this.offer = await this.newLink().host(); } catch (e) { this.error = '코드를 만들지 못했어요. ' + (e.message || ''); }
      this.render();
    },
    async acceptAnswer(code) {
      this.error = '';
      try { await this.link.accept(code); } catch (e) { this.error = e.message; }
      this.render();
    },
    async makeAnswer(code) {
      this.error = '';
      try { this.answer = await this.newLink().join(code); } catch (e) { this.error = e.message || '코드를 읽지 못했어요.'; this.link = null; }
      this.render();
    },
    sendHello() {
      const prof = BR.Save.profile(0);
      for (const [expr, data] of Object.entries(prof.photos)) this.link.send({ t: 'photo', expr, data });
      const saves = BR.Save.list().filter((s) => s.mode === 'coop' && !s.ended).map((s) => ({ id: s.id, partnerKey: s.partnerKey, savedAt: s.savedAt }));
      this.link.send({ t: 'hello', name: prof.name, saves });
    },
    onMessage(m) {
      if (m.t === 'photo' && typeof m.data === 'string' && m.data.startsWith('data:image/')) this.partnerPhotos[m.expr] = m.data;
      else if (m.t === 'hello') {
        this.partner = { name: String(m.name || '모모').slice(0, 10), photos: this.partnerPhotos };
        this.partnerSaves = Array.isArray(m.saves) ? m.saves : [];
        const r = this.opts.resume;
        if (r && this.tab === 'host') {
          const theirs = this.partnerSaves.find((x) => x.partnerKey === r.partnerKey);
          if (theirs && theirs.savedAt !== r.savedAt) this.merge = { mine: r.savedAt, theirs: theirs.savedAt, theirsId: theirs.id, decided: false };
        }
        this.render();
      } else if (m.t === 'needSave') {
        const st = BR.Save.load(m.id);
        this.link.send({ t: 'save', s: st });
      } else if (m.t === 'save' && m.s && this.merge) {
        this.merge.state = m.s; this.merge.decided = true; this.render();
      } else if (m.t === 'start') {
        // 들어간 쪽: 게임 시작
        const link = this.link; this.link = null;
        App().startSession({ mode: 'coop', role: 'guest', state: m.s, me: m.pid, link, partnerProfile: { name: m.name, photos: this.partnerPhotos } });
      }
    },
    decideMerge(later) {
      const m = this.merge;
      const useTheirs = later ? m.theirs > m.mine : m.theirs <= m.mine;
      if (useTheirs) { this.link.send({ t: 'needSave', id: m.theirsId }); this.status = '상대 기록을 받는 중…'; }
      else m.decided = true;
      this.render();
    },
    start() {
      const o = this.opts;
      if (o.mode === 'solo') { App().startSession({ mode: 'solo', role: 'local' }); return; }
      if (this.tab === 'hotseat') { App().startSession({ mode: 'hotseat', role: 'local' }); return; }
      // 방 만든 쪽 시작
      let state, me = 0;
      if (o.resume) {
        state = (this.merge && this.merge.state) || o.resume;
        me = o.myPid || 0;
        // 같은 게임이므로 플레이어 번호는 어느 쪽 기록을 써도 같다
        state.players.forEach((p) => { p.waiting = false; });
        state.players[me].name = BR.Save.profile(0).name;
        state.players[E.other(me)].name = this.partner.name;
        state.picks = {}; state.pickDeadline = null;
      } else {
        state = E.newGame({ mode: 'coop', names: [BR.Save.profile(0).name, this.partner.name] });
      }
      const link = this.link; this.link = null;
      link.send({ t: 'start', s: state, pid: E.other(me), name: BR.Save.profile(0).name });
      App().startSession({ mode: 'coop', role: 'host', state, me, link, partnerProfile: this.partner });
    },
  };

  // ───────── 표정 사진 (11종) ─────────
  const Expressions = {
    root: U.$('#expressions'),
    pid: 0,
    render(arg) {
      if (arg) this.pid = arg.pid || 0;
      const back = () => App().show('lobby');
      const page = el('div', { class: 'page' },
        el('div', { class: 'page-head' }, el('button', { class: 'btn ghost small', onclick: back }, '← 로비로'), el('h1', { id: 'expr-h', text: `표정 사진 · ${BR.Save.profile(this.pid).name}` })),
        photoSlots(this.pid, BR.EXPRESSIONS.map((x) => x.id).reverse(), () => this.render()));
      U.clear(this.root).append(page);
    },
  };

  // ───────── 설정 ─────────
  const Settings = {
    root: U.$('#settings'),
    render() {
      const s = Object.assign({}, App().settings);
      const set = (k, v) => { s[k] = v; App().settings = s; BR.Save.setSettings(s); App().applySettings(); };
      const speed = el('select', { id: 'set-speed' }, ...[['slow', '느림'], ['normal', '보통'], ['fast', '빠름'], ['instant', '바로']].map(([v, t]) => el('option', { value: v, selected: s.speed === v }, t)));
      speed.addEventListener('change', () => set('speed', speed.value));
      const glitch = el('input', { type: 'checkbox', id: 'set-glitch', checked: s.glitch });
      glitch.addEventListener('change', () => set('glitch', glitch.checked));
      const sound = el('input', { type: 'checkbox', id: 'set-sound', checked: s.sound });
      sound.addEventListener('change', () => set('sound', sound.checked));
      const wait = el('input', { type: 'number', id: 'set-wait', min: 5, max: 60, value: s.waitSec });
      wait.addEventListener('change', () => set('waitSec', U.clamp(parseInt(wait.value, 10) || 15, 5, 60)));
      const stun = el('input', { type: 'text', id: 'set-stun', value: s.stun, placeholder: '비우면 같은 네트워크에서만 연결' });
      stun.addEventListener('change', () => set('stun', stun.value.trim()));
      const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener', style: { color: 'var(--accent)' } }, text);
      const page = el('div', { class: 'page' }, head('설정', 'settings-h'),
        el('div', { class: 'lobby-grid' },
          el('section', { class: 'card stack', 'aria-label': '게임 설정' },
            el('div', { class: 'field' }, el('label', { for: 'set-speed', text: '글 속도' }), speed),
            el('label', { class: 'switch', for: 'set-glitch' }, glitch, '글 깨짐'),
            el('label', { class: 'switch', for: 'set-sound' }, sound, '소리'),
            el('div', { class: 'field' }, el('label', { for: 'set-wait', text: '둘이 할 때 기다리는 시간(초)' }), wait),
            el('div', { class: 'field' }, el('label', { for: 'set-stun', text: '연결 도우미(STUN) 주소' }), stun)),
          el('section', { class: 'card stack', 'aria-labelledby': 'credit-h' },
            el('h2', { id: 'credit-h', text: '크레딧' }),
            el('p', { class: 'muted' }, '층과 엔티티의 설정은 Backrooms Wiki를 참고했어요(CC BY-SA 3.0). 문장은 옮기지 않았어요.'),
            el('ul', { class: 'muted', style: { margin: 0, paddingLeft: '18px' } },
              el('li', {}, link('https://backrooms-wiki.wikidot.com/level-0', 'Level 0')),
              el('li', {}, link('https://backrooms-wiki.wikidot.com/level-1', 'Level 1')),
              el('li', {}, link('https://backrooms-wiki.wikidot.com/level-2', 'Level 2')),
              el('li', {}, link('https://backrooms-wiki.wikidot.com/entity-3', 'Entity 3 (스마일러)'))),
            el('p', { class: 'muted' }, '층 순서와 엔티티 이름은 Escape the Backrooms(Fancy Games)를 참고했어요. 그림과 소리는 모두 새로 만들었어요.'),
            el('p', { class: 'muted' }, '도트 장면: pixelcore(MIT)로 제작.'))));
      U.clear(this.root).append(page);
    },
  };

  // ───────── 끝 (아직 열리지 않은 층) ─────────
  const End = {
    root: U.$('#end'),
    render(state) {
      state = state || (App().session && App().session.state);
      const f = state && BR.floors[state.floor];
      const marks = state ? Object.values(state.notes).filter((n) => n.mark).length : 0;
      const page = el('div', { class: 'end' },
        el('h1', { id: 'end-h', text: '여기까지' }),
        el('p', { text: f ? `${f.title}은(는) 아직 열리지 않았어요.` : '다음 층은 아직 열리지 않았어요.' }),
        state ? el('p', { class: 'muted', text: `${state.turn}턴 · 방 ${Object.keys(state.world.visited).length}곳 · 쪽지 ${Object.keys(state.notes).length}장(표시 ${marks}장)` }) : null,
        el('div', { class: 'row' }, el('button', { class: 'btn primary', onclick: () => { if (App().session) App().session.end(); App().session = null; App().show('main'); } }, '처음으로')));
      U.clear(this.root).append(page);
    },
  };

  document.addEventListener('DOMContentLoaded', () => {
    Object.assign(BR.App.screens, { continue: Continue, lobby: Lobby, expressions: Expressions, settings: Settings, end: End });
  });
  BR.ui = Object.assign(BR.ui || {}, { photoSlots, head });
})(window.BR);
