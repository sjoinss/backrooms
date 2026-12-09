// 화면 전환과 게임 세션(혼자 / 핫시트 / 둘이: host·guest)
(function (BR) {
  'use strict';
  const U = BR.util, E = BR.Engine;

  const App = {
    screens: {},
    cur: null,
    settings: BR.Save.settings(),
    session: null,

    show(name, arg) {
      document.querySelectorAll('[data-screen]').forEach((s) => { s.hidden = s.dataset.screen !== name; });
      this.cur = name;
      document.body.classList.toggle('in-play', name === 'play');
      const scr = this.screens[name];
      if (scr && scr.render) scr.render(arg);
      const h = document.querySelector(`[data-screen="${name}"] h1, [data-screen="${name}"] h2`);
      const focusTarget = (scr && scr.focus && scr.focus()) || h;
      if (focusTarget) { if (!focusTarget.hasAttribute('tabindex') && !/^(BUTTON|INPUT|A)$/.test(focusTarget.tagName)) focusTarget.setAttribute('tabindex', '-1'); focusTarget.focus({ preventScroll: false }); }
      window.scrollTo(0, 0);
    },

    say(text) { const l = U.$('#live'); l.textContent = ''; setTimeout(() => { l.textContent = text; }, 30); },

    applySettings() {
      const s = this.settings;
      document.body.classList.remove('speed-slow', 'speed-normal', 'speed-fast', 'speed-instant');
      document.body.classList.add('speed-' + s.speed);
      BR.Audio.enable(s.sound);
    },

    // ── 게임 세션 ──
    // opts: { mode, role, state?, me?, link?, partnerProfile? }
    startSession(opts) {
      if (this.session) this.session.end(true);
      if (BR.Play) BR.Play.built = false;
      this.session = new Session(opts);
      this.show('play');
    },
  };

  class Session {
    constructor({ mode, role, state, me, link, partnerProfile }) {
      this.mode = mode;            // solo | hotseat | coop
      this.role = role || 'local'; // local | host | guest
      this.me = me || 0;
      this.link = link || null;
      this.state = state || E.newGame({ mode, names: [BR.Save.profile(0).name, mode === 'hotseat' ? BR.Save.profile(1).name : (partnerProfile && partnerProfile.name) || '모모'] });
      if (this.role === 'guest') this.state = state;
      // 표정 사진: 내 프로필 + 상대 프로필(받은 것 / 핫시트 두 번째 / 없음)
      this.photos = [{}, {}];
      const mine = BR.Save.profile(0).photos || {};
      if (mode === 'hotseat') { this.photos[0] = mine; this.photos[1] = BR.Save.profile(1).photos || {}; }
      else { this.photos[this.me] = mine; this.photos[E.other(this.me)] = (partnerProfile && partnerProfile.photos) || {}; }
      this.saveError = false;
      this.persist();
      if (this.link) this.wire();
      if (this.role === 'host') this.timer = setInterval(() => this.checkTimeout(), 500);
    }
    // 지금 화면이 보여 줄 플레이어 (핫시트: 아직 고르지 않은 사람)
    viewPid() {
      if (this.mode !== 'hotseat') return this.me;
      const s = this.state;
      const need = s.players.map((p, i) => i).filter((i) => E.present(s, i) && !s.players[i].down);
      const left = need.filter((i) => s.picks[i] == null);
      return left.length ? left[0] : (need[0] != null ? need[0] : 0);
    }
    dispatch(action, pid) {
      if (pid == null) pid = this.viewPid();
      if (action.type === 'pick') action.waitMs = App.settings.waitSec * 1000;
      if (this.role === 'guest') {
        if (!this.link.send({ t: 'act', a: action })) App.screens.play.flash('연결이 끊겨 보내지 못했어요.');
        return;
      }
      const r = E.act(this.state, pid, action);
      if (r.changed) this.changed();
    }
    changed() {
      this.persist();
      if (this.role === 'host') this.link.send({ t: 'state', s: this.state, waitLeft: this.state.pickDeadline ? this.state.pickDeadline - Date.now() : null });
      if (App.cur === 'play') App.screens.play.render();
      if (this.state.ended) setTimeout(() => App.show('end', this.state), 900);
    }
    persist() {
      const ok = BR.Save.put(this.state, this.me);
      if (!ok && !this.saveError) { this.saveError = true; App.screens.play && App.screens.play.flash && App.screens.play.flash('저장 공간이 부족해 자동 저장하지 못했어요.'); }
      if (ok) this.saveError = false;
    }
    checkTimeout() {
      const s = this.state;
      if (s.pickDeadline && Date.now() > s.pickDeadline) { E.act(s, this.me, { type: 'timeout' }); this.changed(); }
      else if (s.pickDeadline && App.cur === 'play') App.screens.play.tickWait();
    }
    wire() {
      this.link.on('message', (m) => {
        if (this.role === 'host' && m.t === 'act') {
          // 들어온 쪽이 보낼 수 있는 행동만 받는다 ('시간 초과' 같은 방장 전용 행동은 막는다). 세부 검사는 엔진이 한다
          const guest = E.other(this.me);
          const src = m.a && typeof m.a === 'object' ? m.a : {};
          if (!['pick', 'use', 'give', 'mark', 'pin', 'chat', 'closePanel'].includes(src.type)) return;
          const a = { type: src.type, key: src.key, item: src.item, n: src.n, to: src.to, note: src.note, mark: src.mark, room: src.room, text: src.text };
          if (a.type === 'pick') a.waitMs = App.settings.waitSec * 1000;
          const r = E.act(this.state, guest, a);
          if (r.changed) this.changed();
        } else if (this.role === 'guest' && m.t === 'state') {
          if (!BR.Net.valid.state(m.s)) return;
          this.state = m.s;
          this.waitUntil = Number.isFinite(m.waitLeft) ? Date.now() + Math.min(60000, Math.max(0, m.waitLeft)) : null;
          this.persist();
          if (App.cur === 'play') App.screens.play.render();
          if (this.state.ended) setTimeout(() => App.show('end', this.state), 900);
        }
      });
      this.link.on('status', (st) => { if (App.cur === 'play') App.screens.play.render(); if (st === 'lost') App.screens.play.flash('상대와 연결이 끊겼어요. 진행은 저장되어 있어요.'); });
    }
    connected() { return !this.link || this.link.status === 'open'; }
    end(silent) {
      if (this.timer) clearInterval(this.timer);
      if (this.link && !silent) this.link.close();
    }
  }

  BR.App = App;
  BR.Session = Session;

  document.addEventListener('DOMContentLoaded', () => {
    App.applySettings();
    if (!BR.Save.available()) App.say('브라우저 저장소를 쓸 수 없어 진행이 저장되지 않아요.');
    App.show('main');
  });
})(window.BR);
