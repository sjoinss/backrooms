// 시작 · 로비 · 표정 사진 · 이어하기 · 설정 · 끝 (목업 Main / Lobby / Expressions / Continue)
(function (BR) {
  'use strict';
  const U = BR.util, el = U.el, E = BR.Engine;
  const App = () => BR.App;
  const MODE = { solo: '혼자', coop: '둘이', hotseat: '번갈아' };

  const back = (text, fn) => el('button', { class: 'back', type: 'button', onclick: fn }, text);
  const photoOf = (src, name, cls) => el('span', { class: 'photo' + (cls ? ' ' + cls : '') }, src ? el('img', { src, alt: name + ' 사진' }) : el('span', { 'aria-hidden': 'true', text: (name || '?').slice(0, 1) }));
  function when(t) {
    const d = new Date(t), now = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const day = Math.round((new Date(now.toDateString()) - new Date(d.toDateString())) / 864e5);
    const hm = `${p(d.getHours())}:${p(d.getMinutes())}`;
    return day === 0 ? `오늘 ${hm}` : day === 1 ? `어제 ${hm}` : `${d.getMonth() + 1}월 ${d.getDate()}일`;
  }
  async function upload(pid, expr, file) {
    const data = await U.shrinkPhoto(file);
    const p = BR.Save.profile(pid); p.photos[expr] = data;
    if (!BR.Save.setProfile(pid, p)) throw new Error('저장 공간이 부족해요. 다른 사진을 지워 주세요.');
  }
  function fileButton(label, onFile, extra) {
    const input = el('input', { type: 'file', accept: 'image/*', 'aria-label': label });
    input.addEventListener('change', () => { const f = input.files && input.files[0]; if (f) onFile(f); input.value = ''; });
    return el('span', Object.assign({ class: 'btn file-btn' }, extra || {}), label, input);
  }

  // ───────── 시작 ─────────
  const Main = {
    root: U.$('#main'),
    render() {
      const last = BR.Save.list().find((x) => !x.ended);
      const go = (k) => () => (k === 'solo' || k === 'coop' ? App().show('lobby', { mode: k }) : App().show(k));
      U.clear(this.root).append(
        el('h1', { class: 'title', text: '백룸 탐사' }),
        el('nav', { 'aria-label': '메인 메뉴', class: 'menu' },
          el('button', { class: 'btn', type: 'button', onclick: go('solo') }, el('span', { text: '혼자 시작' })),
          el('button', { class: 'btn', type: 'button', onclick: go('coop') }, el('span', { text: '둘이 시작' })),
          el('button', { class: 'btn', type: 'button', onclick: go('continue') }, el('span', { text: '이어하기' }), last ? el('small', { text: `${last.players.map((p) => p.name).join('·')} · ${BR.floorLabel(last.floor)}` }) : null),
          el('button', { class: 'btn', type: 'button', onclick: go('settings') }, el('span', { text: '설정' }))));
    },
    focus() { return this.root.querySelector('.menu .btn'); },
  };

  // ───────── 로비 ─────────
  const Lobby = {
    root: U.$('#lobby'),
    opts: { mode: 'solo' }, tab: 'host', hotseat: false, sel: [ 'base', 'base' ],
    link: null, offer: '', answer: '', code: '', partner: null, partnerPhotos: {}, error: '', merge: null, photoErr: '', manual: false, pending: null,
    render(opts) {
      if (opts) {
        if (this.link) { this.link.close(); this.link = null; }
        Object.assign(this, { opts, tab: 'host', hotseat: false, manual: false, code: '', joinCode: '', offer: '', answer: '', partner: null, partnerPhotos: {}, pending: null, accepted: false, guestOk: false, hostName: '', resumeKey: null, error: '', merge: null, photoErr: '' });
      }
      const o = this.opts, coop = o.mode === 'coop';
      const title = o.resume ? '둘이 이어하기' : coop ? '둘이 시작' : '혼자 시작';
      const row = el('div', { class: 'lobby-row' }, this.profile(0, coop && this.hotseat ? '첫 번째 사람' : '내 프로필'));
      if (coop) row.append(this.hotseat ? this.profile(1, '두 번째 사람', true) : this.connect());
      const can = this.canStart();
      const st = this.statusText(can);
      const acts = el('div', { class: 'acts' });
      if (coop && !o.resume) acts.append(el('button', { class: 'btn', type: 'button', 'aria-pressed': String(this.hotseat), onclick: () => { if (this.link) { this.link.close(); this.link = null; } this.hotseat = !this.hotseat; this.offer = this.answer = this.code = ''; this.partner = null; this.pending = null; this.guestOk = false; this.error = ''; this.render(); } }, this.hotseat ? '연결해서 하기' : '한 화면에서 번갈아'));
      if (!(coop && !this.hotseat && this.tab === 'join')) acts.append(el('button', { class: 'btn primary', type: 'button', disabled: !can.ok, 'aria-describedby': 'lobby-st', onclick: () => this.start() }, '시작'));
      const page = el('div', { class: 'sub' },
        back('← 처음으로', () => { if (this.link) { this.link.close(); this.link = null; } App().show('main'); }),
        el('div', { class: 'sub-main' }, el('h1', { id: 'lobby-h', text: title }), row,
          el('div', { class: 'statusbar', role: 'status' }, el('span', { class: 'st', id: 'lobby-st' }, el('i', { class: 'dot ' + st.dot }), st.text), acts)));
      U.clear(this.root).append(page);
    },
    statusText(can) {
      const o = this.opts;
      if (o.mode === 'coop' && !this.hotseat) {
        const st = this.link ? this.link.status : 'idle';
        if (this.partner && st === 'open') return { dot: 'on', text: `연결됨 · ${this.partner.name}` };
        if (this.pending) return { dot: 'on', text: `${U.ga(this.pending.name)} 들어오려고 해요` };
        if (st === 'lost') return { dot: 'err', text: '연결이 끊겼어요' };
        if (st === 'error') return { dot: 'err', text: '연결하지 못했어요' };
        if (this.tab === 'join' && st === 'open') return { dot: 'on', text: this.accepted ? '수락됨 · 방장이 시작하기를 기다리는 중' : '방장이 수락하기를 기다리는 중' };
        if (!can.ok && can.why && !this.link) return { dot: '', text: can.why };
        return { dot: '', text: { making: '방을 만드는 중…', waiting: this.tab === 'host' ? '상대를 기다리는 중' : '연결 대기 중', connecting: '연결하는 중…' }[st] || '연결 대기 중' };
      }
      return can.ok ? { dot: 'on', text: '준비됨' } : { dot: '', text: can.why };
    },
    profile(pid, heading, second) {
      const prof = BR.Save.profile(pid);
      const id = 'name-' + pid;
      const name = el('input', { class: 'input', type: 'text', id, maxlength: 10, value: prof.name, autocomplete: 'off' });
      name.addEventListener('change', () => { const p = BR.Save.profile(pid); p.name = name.value.trim() || (pid === 0 ? '도리' : '모모'); BR.Save.setProfile(pid, p); });
      const thumbs = el('ul', { class: 'thumbs', 'aria-label': '표정 사진' });
      for (const ex of BR.LOBBY_EXPR) {
        const e = BR.EXPRESSIONS.find((x) => x.id === ex);
        thumbs.append(el('li', {},
          el('button', { class: 'thumb', type: 'button', 'aria-pressed': String(this.sel[pid] === ex), 'aria-label': `${e.label} 사진 고르기`, onclick: () => { this.sel[pid] = ex; this.render(); } }, photoOf(prof.photos[ex] || (ex !== 'base' ? null : null), prof.name)),
          el('span', { class: 'cap', text: e.label + (e.required ? ' *' : '') })));
      }
      const selE = BR.EXPRESSIONS.find((x) => x.id === this.sel[pid]);
      const btns = el('div', { class: 'seg' },
        fileButton(`사진 등록${this.sel[pid] !== 'base' ? ' · ' + selE.label : ''}`, async (f) => { try { await upload(pid, this.sel[pid], f); this.photoErr = ''; } catch (e) { this.photoErr = e.message; } this.render(); }),
        el('button', { class: 'btn', type: 'button', onclick: () => App().show('expressions', { pid }) }, '표정 더 설정'));
      return el('section', { class: 'card strong profile', 'aria-labelledby': 'pf' + pid },
        el('h2', { id: 'pf' + pid, text: heading }),
        el('div', { class: 'field' }, el('label', { for: id, text: '이름' }), name),
        thumbs, btns,
        this.photoErr ? el('p', { class: 'warn-text', role: 'alert', text: this.photoErr }) : null);
    },
    connect() {
      const card = el('section', { class: 'card connect', 'aria-labelledby': 'cn' }, el('h2', { id: 'cn', text: '연결' }));
      if (!BR.Net.supported) { card.append(el('p', { class: 'notice err', text: '이 브라우저는 연결 기능(WebRTC)을 지원하지 않아요. 한 화면에서 번갈아 할 수 있어요.' })); return card; }
      const reset = () => { if (this.link) { this.link.close(); this.link = null; } this.offer = this.answer = this.code = ''; this.partner = null; this.pending = null; this.accepted = false; this.guestOk = false; this.error = ''; };
      const pickTab = (k) => async () => {
        if (this.tab === k && (k === 'join' || this.code || this.offer)) return;
        reset(); this.tab = k;
        if (k === 'host') await (this.manual ? this.makeOffer() : this.makeRoom()); else this.render();
      };
      card.append(el('div', { class: 'seg', role: 'group', 'aria-label': '연결 방법' },
        el('button', { class: 'btn' + (this.tab === 'host' && (this.code || this.offer) ? ' primary' : ''), type: 'button', 'aria-pressed': String(this.tab === 'host'), onclick: pickTab('host') }, '방 만들기'),
        el('button', { class: 'btn' + (this.tab === 'join' ? ' primary' : ''), type: 'button', 'aria-pressed': String(this.tab === 'join'), onclick: pickTab('join') }, '방 들어가기')));
      const copyBtn = (text) => el('button', { class: 'btn', type: 'button', disabled: !text, onclick: async () => { try { await navigator.clipboard.writeText(text); App().say('복사했어요'); } catch (e) { App().say('복사하지 못했어요. 직접 골라 복사해 주세요.'); } } }, '복사');
      if (!this.manual) {
        if (this.tab === 'host') {
          card.append(el('div', { class: 'field' }, el('span', { class: 'label', id: 'room-l', text: '방 번호' }),
            el('div', { class: 'room-code' + (this.code ? '' : ' empty'), 'aria-labelledby': 'room-l', tabindex: this.code ? '0' : null, text: this.code || '방 만들기를 누르면 생겨요' }),
            el('div', { class: 'seg' }, copyBtn(this.code))));
          if (this.pending) card.append(el('div', { class: 'notice', role: 'alert' },
            el('p', { text: `${U.ga(this.pending.name)} 들어오려고 해요.` }),
            el('div', { class: 'seg', style: { marginTop: '10px' } },
              el('button', { class: 'btn primary', type: 'button', onclick: () => this.acceptGuest() }, '수락'),
              el('button', { class: 'btn', type: 'button', onclick: () => this.rejectGuest() }, '거절'))));
        } else {
          const inp = el('input', { class: 'input room-in', id: 'room-in', type: 'text', maxlength: 11, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABCDE-FGH23', value: this.joinCode || '' });
          inp.addEventListener('input', () => { this.joinCode = inp.value; });
          const busy = this.link && ['connecting', 'open'].includes(this.link.status);
          card.append(el('form', { class: 'field', onsubmit: (e) => { e.preventDefault(); this.joinRoom(inp.value); } },
            el('label', { for: 'room-in', text: '방 번호' }), inp,
            el('div', { class: 'seg' }, el('button', { class: 'btn primary', type: 'submit', disabled: busy }, '들어가기'))));
        }
      } else {
        // 직접 코드 교환 (서버 없이)
        const mine = this.tab === 'host' ? this.offer : this.answer;
        const myBox = el('div', { class: 'field' }, el('span', { class: 'label', id: 'my-code-l', text: '내 코드' }),
          el('div', { class: 'code' + (mine ? '' : ' empty'), tabindex: mine ? '0' : null, 'aria-labelledby': 'my-code-l', text: mine || (this.tab === 'host' ? '방 만들기를 누르면 생겨요' : '상대의 코드를 넣으면 생겨요') }),
          el('div', { class: 'seg' }, copyBtn(mine)));
        const theirs = el('textarea', { class: 'input', id: 'their-code', rows: 2, placeholder: '붙여 넣기' });
        const go = el('button', { class: 'btn primary', type: 'button', disabled: (this.tab === 'host' && !this.offer) || (this.tab === 'join' && !!this.answer) || (this.link && this.link.status === 'open'),
          onclick: () => (this.tab === 'host' ? this.acceptAnswer(theirs.value) : this.makeAnswer(theirs.value)) }, this.tab === 'host' ? '연결' : '내 코드 만들기');
        const theirBox = el('div', { class: 'field' }, el('label', { for: 'their-code', text: '상대의 코드' }), theirs, el('div', { class: 'seg' }, go));
        if (this.tab === 'host') card.append(myBox, theirBox); else card.append(theirBox, myBox);
        if (this.pending) card.append(el('div', { class: 'notice', role: 'alert' }, el('p', { text: `${U.ga(this.pending.name)} 들어오려고 해요.` }),
          el('div', { class: 'seg', style: { marginTop: '10px' } }, el('button', { class: 'btn primary', type: 'button', onclick: () => this.acceptGuest() }, '수락'), el('button', { class: 'btn', type: 'button', onclick: () => this.rejectGuest() }, '거절'))));
      }
      if (this.error) card.append(el('p', { class: 'notice err', role: 'alert', text: this.error }));
      card.append(el('button', { class: 'linkbtn', type: 'button', onclick: () => { reset(); this.manual = !this.manual; this.render(); } }, this.manual ? '방 번호로 하기' : '번호로 안 되면: 직접 코드 교환'));
      if (this.merge && !this.merge.decided) {
        const m = this.merge;
        card.append(el('div', { class: 'notice', role: 'alert' },
          el('p', { text: `두 사람의 저장이 달라요. 내 기록 ${when(m.mine)} · ${this.partner ? this.partner.name : '상대'}의 기록 ${when(m.theirs)}` }),
          el('div', { class: 'seg', style: { marginTop: '10px' } },
            el('button', { class: 'btn primary', type: 'button', onclick: () => this.decideMerge(true) }, `더 나중 기록(${when(Math.max(m.mine, m.theirs))})에 맞추기`),
            el('button', { class: 'btn', type: 'button', onclick: () => this.decideMerge(false) }, `${m.mine >= m.theirs ? '상대' : '내'} 기록으로 하기`))));
      }
      return card;
    },
    hasBase(pid) { return !!BR.Save.profile(pid).photos.base; },
    canStart() {
      const o = this.opts;
      if (!this.hasBase(0)) return { ok: false, why: '기본 사진을 등록해 주세요' };
      if (o.mode === 'solo') return { ok: true };
      if (this.hotseat) return this.hasBase(1) ? { ok: true } : { ok: false, why: '두 번째 사람의 기본 사진을 등록해 주세요' };
      if (this.tab === 'host') {
        if (!this.link || this.link.status !== 'open' || !this.partner || !this.guestOk) return { ok: false, why: '' };
        if (this.merge && !this.merge.decided) return { ok: false, why: '저장 기록을 먼저 골라 주세요' };
        return { ok: true };
      }
      return { ok: false, why: '' };
    },
    newLink(kind) {
      const link = kind === 'room' ? new BR.Net.RoomLink(App().settings.stun) : new BR.Net.Link(App().settings.stun);
      link.on('status', (st) => {
        // 들어간 쪽: 연결되면 "들어가도 될까요"만 보낸다. 이름 말고는 아무것도 보내지 않는다
        if (st === 'open' && this.tab === 'join') link.send({ t: 'knock', name: BR.Save.profile(0).name });
        if (st === 'error' && link.error) this.error = link.error;
        if (App().cur === 'lobby') this.render();
      });
      link.on('message', (m) => this.onMessage(m));
      this.link = link; return link;
    },
    async makeRoom() {
      this.error = ''; this.render();
      try { this.code = await this.newLink('room').host(); } catch (e) { this.error = e.message; }
      this.render();
    },
    async joinRoom(code) {
      this.error = '';
      if (this.link) { this.link.close(); this.link = null; }
      try { await this.newLink('room').join(code); } catch (e) { this.error = e.message; if (this.link) this.link.close(); this.link = null; }
      this.render();
    },
    async makeOffer() {
      this.error = ''; this.render();
      try { this.offer = await this.newLink('manual').host(); } catch (e) { this.error = '코드를 만들지 못했어요. ' + (e.message || ''); }
      this.render();
    },
    async acceptAnswer(code) {
      this.error = '';
      try { await this.link.accept(code); } catch (e) { this.error = e.message; }
      this.render();
    },
    async makeAnswer(code) {
      this.error = '';
      try { this.answer = await this.newLink('manual').join(code); } catch (e) { this.error = e.message || '코드를 읽지 못했어요.'; if (this.link) this.link.close(); this.link = null; }
      this.render();
    },
    sendPhotos() {
      const prof = BR.Save.profile(0);
      for (const [expr, data] of Object.entries(prof.photos)) if (BR.Net.valid.photo(expr, data)) this.link.send({ t: 'photo', expr, data });
    },
    // 방장: 수락하면 그때부터 이름·사진을 주고받는다. 방 번호는 서버에서 내린다
    acceptGuest() {
      if (!this.pending || !this.link) return;
      this.guestOk = true; this.pending = null;
      this.link.send({ t: 'accepted', name: BR.Save.profile(0).name });
      this.sendPhotos();
      if (this.opts.resume) this.link.send({ t: 'resume', partnerKey: this.opts.resume.partnerKey });
      this.link.leaveServer();
      this.render();
    },
    rejectGuest() {
      if (!this.link) return;
      this.link.send({ t: 'rejected' });
      this.pending = null;
      setTimeout(() => { if (this.link) this.link.drop(); this.render(); }, 200);
      this.render();
    },
    onMessage(m) {
      const V = BR.Net.valid;
      if (this.tab === 'host') {
        if (m.t === 'knock' && !this.guestOk && !this.pending) { this.pending = { name: V.name(m.name) }; App().say(`${U.ga(this.pending.name)} 들어오려고 해요`); this.render(); return; }
        if (!this.guestOk) return;                         // 수락 전에는 아무것도 받지 않는다
        if (m.t === 'photo' && V.photo(m.expr, m.data)) this.partnerPhotos[m.expr] = m.data;
        else if (m.t === 'hello') { this.partner = { name: V.name(m.name), photos: this.partnerPhotos }; this.render(); }
        else if (m.t === 'resumeInfo' && this.opts.resume) {
          const r = this.opts.resume;
          if (Number.isFinite(m.savedAt) && m.savedAt !== r.savedAt) this.merge = { mine: r.savedAt, theirs: m.savedAt, decided: false };
          this.render();
        } else if (m.t === 'save' && this.merge && this.merge.asked) {
          const r = this.opts.resume;
          // 같은 게임(같은 id·partnerKey)의 기록만 받는다
          if (V.state(m.s) && m.s.id === r.id && m.s.partnerKey === r.partnerKey) { this.merge.state = m.s; this.merge.decided = true; }
          else { this.merge.decided = true; this.error = '상대 기록을 받지 못해 내 기록으로 해요.'; }
          this.render();
        }
        return;
      }
      // 들어간 쪽
      if (m.t === 'accepted' && !this.accepted) {
        this.accepted = true; this.hostName = V.name(m.name);
        this.sendPhotos();
        this.link.send({ t: 'hello', name: BR.Save.profile(0).name });
        this.link.leaveServer();
        this.render();
      } else if (m.t === 'rejected') { this.error = '방장이 거절했어요.'; if (this.link) this.link.close(); this.link = null; this.render(); }
      else if (!this.accepted) return;
      else if (m.t === 'photo' && V.photo(m.expr, m.data)) this.partnerPhotos[m.expr] = m.data;
      else if (m.t === 'resume' && typeof m.partnerKey === 'string') {
        // 방장이 이 게임의 비밀 키를 알 때만, 그 게임의 저장 시각만 알려 준다 (다른 게임 기록은 보이지 않는다)
        this.resumeKey = m.partnerKey;
        const mine = BR.Save.findByPartner(m.partnerKey)[0];
        this.link.send({ t: 'resumeInfo', savedAt: mine ? mine.savedAt : null });
      } else if (m.t === 'needSave' && this.resumeKey) {
        const mine = BR.Save.findByPartner(this.resumeKey)[0];
        this.link.send({ t: 'save', s: mine ? BR.Save.load(mine.id) : null });
      } else if (m.t === 'start' && V.state(m.s) && (m.pid === 0 || m.pid === 1)) {
        const link = this.link; this.link = null;
        App().startSession({ mode: 'coop', role: 'guest', state: m.s, me: m.pid, link, partnerProfile: { name: this.hostName || V.name(m.name), photos: this.partnerPhotos } });
      }
    },
    decideMerge(later) {
      const m = this.merge;
      const useTheirs = later ? m.theirs > m.mine : m.theirs <= m.mine;
      if (useTheirs) { m.asked = true; this.link.send({ t: 'needSave' }); } else m.decided = true;
      this.render();
    },
    start() {
      const o = this.opts;
      if (o.mode === 'solo') { App().startSession({ mode: 'solo', role: 'local' }); return; }
      if (this.hotseat) { App().startSession({ mode: 'hotseat', role: 'local' }); return; }
      let state, me = 0;
      if (o.resume) {
        state = (this.merge && this.merge.state) || o.resume;
        me = o.myPid || 0; // 같은 게임이므로 플레이어 번호는 어느 쪽 기록을 써도 같다
        state.players.forEach((p) => { p.waiting = false; });
        state.players[me].name = BR.Save.profile(0).name;
        state.players[E.other(me)].name = this.partner.name;
        state.picks = {}; state.pickDeadline = null;
      } else state = E.newGame({ mode: 'coop', names: [BR.Save.profile(0).name, this.partner.name] });
      const link = this.link; this.link = null;
      link.send({ t: 'start', s: state, pid: E.other(me), name: BR.Save.profile(0).name });
      App().startSession({ mode: 'coop', role: 'host', state, me, link, partnerProfile: this.partner });
    },
    focus() { return this.root.querySelector('h1'); },
  };

  // ───────── 표정 사진 11종 ─────────
  const Expressions = {
    root: U.$('#expressions'), pid: 0, err: '',
    render(arg) {
      if (arg) { this.pid = arg.pid || 0; this.err = ''; }
      const prof = BR.Save.profile(this.pid);
      const order = ['base', 'scared', 'hurt', 'relief', 'tense', 'surprise', 'tired', 'blank', 'joy', 'shock', 'heat'];
      const filled = order.filter((k) => prof.photos[k]).length;
      const grid = el('ul', { class: 'expr-grid', 'aria-label': '표정 슬롯' });
      for (const k of order) {
        const ex = BR.EXPRESSIONS.find((x) => x.id === k), src = prof.photos[k];
        const onFile = async (f) => { try { await upload(this.pid, k, f); this.err = ''; } catch (e) { this.err = e.message; } this.render(); };
        const slot = src
          ? el('span', { class: 'slot' }, photoOf(src, `${prof.name} ${ex.label}`))
          : (() => { const b = fileButton('', onFile, { class: 'add file-btn' }); b.firstChild.textContent = '+'; b.querySelector('input').setAttribute('aria-label', `${ex.label} 사진 등록`); return b; })();
        grid.append(el('li', { class: 'expr' + (ex.required ? ' req' : '') },
          slot,
          el('div', { class: 'txt' }, el('b', { text: ex.label }), el('span', { class: 'cond', text: ex.desc }),
            src ? el('div', { class: 'seg', style: { gap: '12px' } },
              (() => { const b = fileButton('바꾸기', onFile, { class: 'rm file-btn' }); return b; })(),
              el('button', { class: 'rm', type: 'button', 'aria-label': `${ex.label} 사진 지우기`, onclick: () => { const p = BR.Save.profile(this.pid); delete p.photos[k]; BR.Save.setProfile(this.pid, p); this.render(); } }, '지우기')) : null)));
      }
      U.clear(this.root).append(el('div', { class: 'sub' },
        back('← 로비로', () => App().show('lobby')),
        el('div', { class: 'sub-main' },
          el('div', { class: 'sub-head' }, el('h1', { id: 'expr-h', text: '표정 사진' + (this.pid ? ` · ${prof.name}` : '') }), el('span', { class: 'muted', text: `${filled} / 11` })),
          this.err ? el('p', { class: 'notice err', role: 'alert', text: this.err }) : null,
          grid)));
    },
  };

  // ───────── 이어하기 ─────────
  const Continue = {
    root: U.$('#continue'), sel: null, confirm: false,
    render() {
      const list = BR.Save.list();
      const main = el('div', { class: 'sub-main' }, el('h1', { id: 'continue-h', text: '이어하기' }));
      if (!list.length) main.append(el('div', { class: 'card' }, el('p', { text: '저장 없음' })));
      else {
        if (!list.find((x) => x.id === this.sel)) this.sel = list[0].id;
        const ul = el('ul', { class: 'save-list', role: 'listbox', 'aria-label': '저장된 기록' });
        for (const s of list) {
          ul.append(el('li', {}, el('button', { type: 'button', role: 'option', class: 'save-opt', 'aria-selected': String(s.id === this.sel), onclick: () => { this.sel = s.id; this.confirm = false; this.render(); } },
            el('span', { class: 'top' }, el('b', { text: `${MODE[s.mode]} · ${s.players.map((p) => p.name).join(' + ')}` }), el('span', { class: 'chip', text: s.ended ? '끝' : MODE[s.mode] })),
            el('span', { class: 'l2', text: `${s.floorTitle} · 방 ${s.rooms}곳` }),
            el('span', { class: 'l3', text: `${when(s.savedAt)} 저장` }))));
        }
        main.append(el('div', { class: 'cont' }, ul, this.detail(list.find((x) => x.id === this.sel))));
      }
      U.clear(this.root).append(el('div', { class: 'sub' }, back('← 처음으로', () => App().show('main')), main));
    },
    detail(s) {
      const me = s.myPid || 0;
      const prof = BR.Save.profile(0);
      const names = s.players.map((p) => p.name);
      const who = el('div', { class: 'who' },
        ...s.players.map((p, i) => photoOf(i === me ? prof.photos.base : null, p.name)),
        el('div', { class: 'tx' }, el('b', { text: names.join(' + ') }),
          el('span', { class: 'muted', text: `${s.floorTitle} · 소지품 ${(s.players[me] || s.players[0]).items || 0} / 6` }),
          s.mode === 'coop' && !s.ended ? el('span', { class: 'warn-text', style: { fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' } }, el('i', { class: 'dot err' }), `${names[1 - me] || '동료'}는 아직 연결되지 않았어요`) : null));
      const rows = [];
      if (s.ended) rows.push(el('div', { class: 'opt-row' }, el('div', { class: 'tx' }, el('b', { text: '끝까지 갔어요' }), el('span', { text: `${s.floorTitle}에서 멈춤` }))));
      else if (s.mode === 'coop') {
        const other = names[1 - me] || '동료';
        rows.push(el('div', { class: 'opt-row main' }, el('div', { class: 'tx' }, el('b', { text: '둘이 이어하기' }), el('span', { text: `${other}와 다시 연결해요` })), el('button', { class: 'btn primary', type: 'button', onclick: () => this.open(s, 'coop') }, '코드 교환')));
        rows.push(el('div', { class: 'opt-row' }, el('div', { class: 'tx' }, el('b', { text: '혼자 이어하기' }), el('span', { text: `${other}는 그 자리에서 기다려요` })), el('button', { class: 'btn', type: 'button', onclick: () => this.open(s, 'alone') }, '혼자 이어하기')));
      } else rows.push(el('div', { class: 'opt-row main' }, el('div', { class: 'tx' }, el('b', { text: '이어하기' }), el('span', { text: `${when(s.savedAt)} 저장한 곳부터` })), el('button', { class: 'btn primary', type: 'button', onclick: () => this.open(s) }, '이어하기')));
      const del = this.confirm
        ? el('div', { class: 'seg' }, el('button', { class: 'btn danger', type: 'button', onclick: () => { BR.Save.remove(s.id); this.confirm = false; this.render(); } }, '정말 지우기'), el('button', { class: 'btn ghost', type: 'button', onclick: () => { this.confirm = false; this.render(); } }, '취소'))
        : el('div', { class: 'seg' }, el('button', { class: 'btn ghost', type: 'button', onclick: () => { this.confirm = true; this.render(); } }, '기록 지우기'));
      return el('section', { class: 'card strong save-detail', 'aria-label': '선택한 기록' }, who, el('div', { class: 'stack', style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, ...rows), del);
    },
    open(sum, how) {
      const state = BR.Save.load(sum.id);
      if (!state) { App().say('저장을 읽지 못했어요.'); return; }
      if (sum.mode === 'coop' && how === 'coop') { App().show('lobby', { mode: 'coop', resume: state, myPid: sum.myPid || 0 }); return; }
      if (sum.mode === 'coop' && how === 'alone') {
        const me = sum.myPid || 0;
        state.players[E.other(me)].waiting = true; state.picks = {}; state.pickDeadline = null;
        if (state.encounter) state.encounter.players = state.encounter.players.filter((i) => i === me);
        App().startSession({ mode: 'coop', role: 'local', state, me });
        return;
      }
      App().startSession({ mode: state.mode, role: 'local', state });
    },
  };

  // ───────── 설정 ─────────
  const Settings = {
    root: U.$('#settings'),
    render() {
      const s = Object.assign({}, App().settings);
      const set = (k, v) => { s[k] = v; App().settings = s; BR.Save.setSettings(s); App().applySettings(); };
      const speed = el('select', { class: 'input', id: 'set-speed' }, ...[['slow', '느림'], ['normal', '보통'], ['fast', '빠름'], ['instant', '바로']].map(([v, t]) => el('option', { value: v, selected: s.speed === v }, t)));
      speed.addEventListener('change', () => set('speed', speed.value));
      const glitch = el('input', { type: 'checkbox', id: 'set-glitch', checked: s.glitch }); glitch.addEventListener('change', () => set('glitch', glitch.checked));
      const sound = el('input', { type: 'checkbox', id: 'set-sound', checked: s.sound }); sound.addEventListener('change', () => set('sound', sound.checked));
      const wait = el('input', { class: 'input', type: 'number', id: 'set-wait', min: 5, max: 60, value: s.waitSec }); wait.addEventListener('change', () => set('waitSec', U.clamp(parseInt(wait.value, 10) || 15, 5, 60)));
      const stun = el('input', { class: 'input', type: 'text', id: 'set-stun', value: s.stun, placeholder: '비우면 같은 네트워크에서만' }); stun.addEventListener('change', () => set('stun', stun.value.trim()));
      const a = (href, t) => el('a', { href, target: '_blank', rel: 'noopener', style: { color: 'var(--accent)' } }, t);
      U.clear(this.root).append(el('div', { class: 'sub' }, back('← 처음으로', () => App().show('main')),
        el('div', { class: 'sub-main' }, el('h1', { id: 'settings-h', text: '설정' }),
          el('div', { class: 'set-grid' },
            el('section', { class: 'card strong profile', 'aria-label': '게임 설정' },
              el('div', { class: 'field' }, el('label', { for: 'set-speed', text: '글 속도' }), speed),
              el('label', { class: 'switch', for: 'set-glitch' }, glitch, '글 깨짐'),
              el('label', { class: 'switch', for: 'set-sound' }, sound, '소리'),
              el('div', { class: 'field' }, el('label', { for: 'set-wait', text: '둘이 할 때 기다리는 시간(초)' }), wait),
              el('div', { class: 'field' }, el('label', { for: 'set-stun', text: '연결 도우미(STUN)' }), stun)),
            el('section', { class: 'card profile', 'aria-labelledby': 'credit-h' },
              el('h2', { id: 'credit-h', text: '크레딧' }),
              el('p', { class: 'muted' }, '층과 엔티티 설정은 Backrooms Wiki를 참고했어요(CC BY-SA 3.0). 문장은 옮기지 않았어요.'),
              el('ul', { class: 'muted', style: { paddingLeft: '18px', listStyle: 'disc' } },
                el('li', {}, a('https://backrooms-wiki.wikidot.com/level-0', 'Level 0')), el('li', {}, a('https://backrooms-wiki.wikidot.com/level-1', 'Level 1')),
                el('li', {}, a('https://backrooms-wiki.wikidot.com/level-2', 'Level 2')), el('li', {}, a('https://backrooms-wiki.wikidot.com/entity-3', 'Entity 3'))),
              el('p', { class: 'muted' }, '층 순서와 엔티티 이름은 Escape the Backrooms(Fancy Games)를 참고했어요. 그림과 소리는 모두 새로 만들었어요.'),
              el('p', { class: 'muted' }, '장면 도트: pixelcore(MIT)로 제작'),
              el('p', { class: 'muted' }, '둘이 연결: PeerJS(MIT). 방 번호를 이어 줄 때만 PeerJS 신호 서버를 쓰고, 사진·채팅은 두 사람 사이에서 암호화되어 오가요.'))))));
    },
  };

  // ───────── 끝 ─────────
  const End = {
    root: U.$('#end'),
    render(state) {
      state = state || (App().session && App().session.state);
      const f = state && BR.floors[state.floor];
      const marks = state ? Object.values(state.notes).filter((n) => n.mark).length : 0;
      const en = state && state.ended && state.ended.type === 'ending' ? state.ended : null;
      if (en) {
        const T = {
          together: ['함께 나감', ['아케이드 끝 문을 둘이 같이 밀었다.', '바깥은 저녁이다. 형광등 소리 대신 매미가 운다. 모모가 "지금 몇 시야?" 하고 휴대폰을 꺼냈는데, 화면이 켜졌다.', '도리 주머니에 볼펜이 한 자루 있다. 이번엔 쪽지를 안 써도 된다.']],
          free: ['나감', ['아케이드 끝 문을 열었다.', '등 뒤에서 누가 "잘 가" 했다. 도리 목소리였다. 돌아보지 않았다.']],
          alone: ['혼자 나감', ['문이 닫혔다. 뒤를 돌아봤는데 아무도 없다.', '문 앞에 종이 한 장이 떨어져 있다. 볼펜 글씨에 세모로 접힌 귀퉁이. "다음엔 글씨 잘 봐."']],
          stay: ['남음', ['눈을 떠 보니 노란 벽지에 젖은 카펫이다. 형광등이 웅웅거린다.', '벽에 종이가 붙어 있다. 볼펜, 세모로 접힌 귀퉁이. 그런데 문장이 조금 바뀌었다.', '주머니 속 볼펜이 아까보다 닳아 있다.']],
        }[en.kind] || ['끝', []];
        U.clear(this.root).append(el('div', { class: 'end' },
          el('h1', { id: 'end-h', text: T[0] }), ...T[1].map((l) => el('p', { text: l })),
          el('p', { class: 'muted', text: `${state.turn}턴 · 쪽지 판단 ${en.right}/${en.total} 맞음` }),
          el('div', { class: 'seg' }, el('button', { class: 'btn primary', type: 'button', onclick: () => { if (App().session) App().session.end(); App().session = null; App().show('main'); } }, '처음으로'))));
        return;
      }
      U.clear(this.root).append(el('div', { class: 'end' },
        el('h1', { id: 'end-h', text: '여기까지' }),
        el('p', { text: f ? `${f.title}은 아직 열리지 않았어요.` : '다음 층은 아직 열리지 않았어요.' }),
        state ? el('p', { class: 'muted', text: `${state.turn}턴 · 방 ${Object.keys(state.world.visited).length}곳 · 쪽지 ${Object.keys(state.notes).length}장(표시 ${marks}장)` }) : null,
        el('div', { class: 'seg' }, el('button', { class: 'btn primary', type: 'button', onclick: () => { if (App().session) App().session.end(); App().session = null; App().show('main'); } }, '처음으로'))));
    },
  };

  document.addEventListener('DOMContentLoaded', () => {
    Object.assign(BR.App.screens, { main: Main, continue: Continue, lobby: Lobby, expressions: Expressions, settings: Settings, end: End });
  });
})(window.BR);
