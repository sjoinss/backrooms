// localStorage 저장: 저장 목록(요약) + 저장별 전체 상태 + 프로필(이름·표정 사진) + 설정
(function (BR) {
  'use strict';
  const K = { index: 'br.saves', save: (id) => 'br.save.' + id, profile: (i) => 'br.profile.' + i, settings: 'br.settings', seen: 'br.seen' };

  function read(key, fallback) {
    try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }

  const Save = {
    available() { try { localStorage.setItem('br.t', '1'); localStorage.removeItem('br.t'); return true; } catch (e) { return false; } },
    list() { return read(K.index, []).sort((a, b) => b.savedAt - a.savedAt); },
    load(id) { return read(K.save(id), null); },
    // myPid: 이 기기에서 조작한 플레이어 번호 (둘이 이어하기에서 역할을 지키려고)
    put(state, myPid) {
      const sum = BR.Engine.summary(state);
      sum.myPid = myPid == null ? 0 : myPid;
      const list = read(K.index, []).filter((x) => x.id !== state.id);
      list.push(sum);
      return write(K.save(state.id), state) && write(K.index, list);
    },
    remove(id) {
      try { localStorage.removeItem(K.save(id)); } catch (e) { /* 무시 */ }
      write(K.index, read(K.index, []).filter((x) => x.id !== id));
    },
    findByPartner(key) { return key ? this.list().filter((x) => x.partnerKey === key) : []; },
    profile(i) { return read(K.profile(i), { name: i === 0 ? '도리' : '모모', photos: {} }); },
    setProfile(i, p) { return write(K.profile(i), p); },
    settings() {
      return Object.assign({ speed: 'normal', glitch: true, sound: false, waitSec: 15 }, read(K.settings, {}), { stun: 'stun:stun.l.google.com:19302' }); // 연결 주소는 설정에서 뺐다. 늘 기본값
    },
    setSettings(s) { return write(K.settings, s); },
    seen(key) { return !!read(K.seen, {})[key]; },
    markSeen(key) { const s = read(K.seen, {}); s[key] = 1; write(K.seen, s); },
  };
  BR.Save = Save;
})(window.BR);
