// 2인 연결 (WebRTC P2P). 게임 데이터·사진·채팅은 두 브라우저 사이에서 DTLS로 암호화되어 오간다.
//
// 1) 방 번호 (기본): PeerJS 공개 신호 서버(0.peerjs.com)가 "처음 연결을 이어 주는 정보"만 전달한다.
//    서버가 아는 것은 방 번호(무작위 ID)와 접속 주소(IP)뿐이고, 게임 내용·사진은 지나가지 않는다.
//    연결된 뒤에는 신호 서버에서 바로 빠진다(peer.disconnect) → 같은 번호로 다른 사람이 더 들어올 수 없다.
// 2) 직접 코드 교환 (대체): 서버 없이 긴 코드를 두 번 주고받는다.
//
// 어느 쪽이든 방 만든 쪽이 "수락"하기 전에는 이름·사진·저장 정보를 아무것도 보내지 않는다.
(function (BR) {
  'use strict';

  // ── 받은 데이터 검사 ──
  const MAX_MSG = 1024 * 1024;          // 메시지 하나 최대 1MB
  const MAX_PHOTO = 400 * 1024;         // 사진 하나 최대 400KB (보낼 땐 256px로 줄여 보통 20~40KB)
  const PHOTO_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/;   // SVG 등은 받지 않는다
  const EXPR_IDS = () => (BR.EXPRESSIONS || []).map((e) => e.id);
  const valid = {
    photo(expr, data) { return EXPR_IDS().includes(expr) && typeof data === 'string' && data.length <= MAX_PHOTO && PHOTO_RE.test(data); },
    name(n) { return String(n == null ? '' : n).replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮]/g, '').trim().slice(0, 10) || '모모'; },
    // 들어온 쪽이 받는 게임 상태: 모양만 확인한다 (화면은 모두 textContent로 그려 글로만 보인다)
    state(s) {
      return !!s && typeof s === 'object' && Array.isArray(s.players) && s.players.length === 2 && Array.isArray(s.log) && Array.isArray(s.chat)
        && Number.isInteger(s.floor) && s.floor >= 0 && s.floor < 20 && s.world && typeof s.world === 'object'
        && s.players.every((p) => p && typeof p.name === 'string' && Number.isFinite(p.hp) && Number.isFinite(p.san) && Array.isArray(p.items));
    },
  };
  // 사람이 읽고 옮겨 적기 쉬운 글자만 (I, O, 0, 1 제외). 10자 = 약 50비트, 추측으로 맞히기 어렵다
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function roomCode() {
    const b = new Uint8Array(10); crypto.getRandomValues(b);
    return Array.from(b, (x) => ALPHA[x % 32]).join('');
  }
  const fmtCode = (c) => c.slice(0, 5) + '-' + c.slice(5);
  const cleanCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

  function iceServers(stun) {
    const list = [];
    if (typeof stun === 'string' && /^stuns?:[A-Za-z0-9.-]+(:\d{1,5})?$/.test(stun.trim())) list.push({ urls: stun.trim() }); // 설정에 넣은 주소는 STUN 형식일 때만
    // PeerJS 기본 중계(TURN): 직접 연결이 막힌 망용. 중계를 거쳐도 내용은 암호화되어 있어 중계 서버가 볼 수 없다
    list.push({ urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' });
    return list;
  }

  const encode = (obj) => btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
  function decode(code) {
    const clean = String(code || '').replace(/\s+/g, '');
    if (clean.length > 20000) return null;
    try { return JSON.parse(decodeURIComponent(escape(atob(clean)))); } catch (e) { return null; }
  }

  // 공통: 메시지 크기·형식 검사 후 전달, 초당 메시지 수 제한
  class Base {
    constructor() { this.handlers = {}; this.status = 'idle'; this._win = 0; this._cnt = 0; }
    on(ev, fn) { this.handlers[ev] = fn; return this; }
    _emit(ev, x) { if (this.handlers[ev]) this.handlers[ev](x); }
    _set(st) { this.status = st; this._emit('status', st); }
    _recv(raw) {
      const now = Date.now();
      if (now - this._win > 1000) { this._win = now; this._cnt = 0; }
      if (++this._cnt > 40) return;                       // 너무 많이 보내면 버린다
      let m = raw;
      if (typeof raw === 'string') { if (raw.length > MAX_MSG) return; try { m = JSON.parse(raw); } catch (e) { return; } }
      if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
      this._emit('message', m);
    }
  }

  // ── 1) 방 번호 (PeerJS) ──
  class RoomLink extends Base {
    constructor(stun) { super(); this.stun = stun; this.peer = null; this.conn = null; this.code = ''; }
    _peer(id) {
      // PeerJS 기본 신호 서버(0.peerjs.com, https/wss). debug 0: 콘솔에 아무것도 남기지 않는다
      return new window.Peer(id, { debug: 0, config: { iceServers: iceServers(this.stun) } });
    }
    _err(e) {
      const t = e && e.type;
      const msg = { 'peer-unavailable': '그 번호의 방이 없어요. 번호를 다시 확인해 주세요.', 'unavailable-id': '번호가 겹쳤어요. 다시 만들어 주세요.',
        network: '신호 서버에 닿지 않아요. 인터넷 연결을 확인하거나 "직접 코드 교환"을 써 주세요.', 'server-error': '신호 서버가 응답하지 않아요. 잠시 뒤에 다시 하거나 "직접 코드 교환"을 써 주세요.',
        'socket-error': '신호 서버와 연결이 끊겼어요.', 'browser-incompatible': '이 브라우저는 연결 기능을 지원하지 않아요.', webrtc: '연결을 만들지 못했어요.' }[t] || '연결 중 문제가 생겼어요.';
      this.error = msg; this._set(this.conn && this.conn.open ? this.status : 'error');
    }
    _wire(conn) {
      this.conn = conn;
      conn.on('open', () => this._set('open'));
      conn.on('data', (d) => this._recv(d));
      conn.on('close', () => this._set('lost'));
      conn.on('error', (e) => { this.lastErr = String((e && (e.type + ' ' + e.message)) || e); });
    }
    host() {
      return new Promise((resolve, reject) => {
        if (!window.Peer) { reject(new Error('연결 모듈을 불러오지 못했어요.')); return; }
        this.code = roomCode();
        this._set('making');
        this.peer = this._peer('br-' + this.code);
        this.peer.on('open', () => { this._set('waiting'); resolve(fmtCode(this.code)); });
        this.peer.on('error', (e) => { this._err(e); if (this.status === 'error') reject(new Error(this.error)); });
        this.peer.on('connection', (conn) => {
          // 한 명만 받는다. 이미 누가 있으면 새로 온 연결은 바로 닫는다
          if (this.conn && this.conn.open) { try { conn.close(); } catch (e) { /* 무시 */ } return; }
          this._wire(conn);
        });
      });
    }
    join(code) {
      return new Promise((resolve, reject) => {
        if (!window.Peer) { reject(new Error('연결 모듈을 불러오지 못했어요.')); return; }
        const c = cleanCode(code);
        if (c.length !== 10) { reject(new Error('방 번호는 10자리예요.')); return; }
        this._set('connecting');
        this.peer = this._peer();      // 들어가는 쪽 ID는 서버가 무작위로 준다
        this.peer.on('error', (e) => { this._err(e); reject(new Error(this.error)); });
        this.peer.on('open', () => {
          this._wire(this.peer.connect('br-' + c, { reliable: true, serialization: 'binary' })); // 바이너리: 큰 메시지(사진·상태)를 나눠 보낸다
          resolve();
        });
      });
    }
    // 연결이 정해지면 신호 서버에서 빠진다 (이미 이어진 연결은 그대로)
    leaveServer() { try { if (this.peer && !this.peer.disconnected) this.peer.disconnect(); } catch (e) { /* 무시 */ } }
    send(obj) {
      if (!this.conn || !this.conn.open) return false;
      try { this.conn.send(obj); return true; } catch (e) { return false; }
    }
    drop() { try { this.conn && this.conn.close(); } catch (e) { /* 무시 */ } this.conn = null; this._set('waiting'); }
    close() { try { this.conn && this.conn.close(); this.peer && this.peer.destroy(); } catch (e) { /* 무시 */ } this._set('closed'); }
  }

  // ── 2) 직접 코드 교환 (서버 없음) ──
  function waitIce(pc, ms) {
    return new Promise((resolve) => {
      if (pc.iceGatheringState === 'complete') return resolve();
      const t = setTimeout(resolve, ms);
      pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); resolve(); } });
    });
  }
  class Link extends Base {
    constructor(stun) {
      super();
      this.pc = new RTCPeerConnection({ iceServers: iceServers(stun) });
      this.pc.addEventListener('connectionstatechange', () => {
        const st = this.pc.connectionState;
        if (st === 'failed' || st === 'disconnected' || st === 'closed') this._set(st === 'closed' ? 'closed' : 'lost');
      });
    }
    _wire(dc) {
      this.dc = dc;
      dc.addEventListener('open', () => this._set('open'));
      dc.addEventListener('close', () => this._set('lost'));
      dc.addEventListener('message', (e) => this._recv(e.data));
    }
    async host() {
      this._set('making');
      this._wire(this.pc.createDataChannel('br', { ordered: true }));
      await this.pc.setLocalDescription(await this.pc.createOffer());
      await waitIce(this.pc, 4000);
      this._set('waiting');
      return encode({ k: 'br-offer', sdp: this.pc.localDescription });
    }
    async accept(code) {
      const m = decode(code);
      if (!m || m.k !== 'br-answer' || !m.sdp || m.sdp.type !== 'answer') throw new Error('답장 코드가 아니에요. 상대가 보낸 코드를 그대로 붙여 넣어 주세요.');
      this._set('connecting');
      await this.pc.setRemoteDescription({ type: 'answer', sdp: String(m.sdp.sdp) });
    }
    async join(code) {
      const m = decode(code);
      if (!m || m.k !== 'br-offer' || !m.sdp || m.sdp.type !== 'offer') throw new Error('방 코드가 아니에요. 방 만든 사람이 보낸 코드를 그대로 붙여 넣어 주세요.');
      this._set('making');
      this.pc.addEventListener('datachannel', (e) => this._wire(e.channel));
      await this.pc.setRemoteDescription({ type: 'offer', sdp: String(m.sdp.sdp) });
      await this.pc.setLocalDescription(await this.pc.createAnswer());
      await waitIce(this.pc, 4000);
      this._set('connecting');
      return encode({ k: 'br-answer', sdp: this.pc.localDescription });
    }
    leaveServer() { /* 서버 없음 */ }
    send(obj) {
      if (!this.dc || this.dc.readyState !== 'open') return false;
      try { const t = JSON.stringify(obj); if (t.length > MAX_MSG) return false; this.dc.send(t); return true; } catch (e) { return false; }
    }
    drop() { this.close(); }
    close() { try { this.dc && this.dc.close(); this.pc.close(); } catch (e) { /* 무시 */ } this._set('closed'); }
  }

  BR.Net = { RoomLink, Link, valid, cleanCode, fmtCode, encode, decode, supported: typeof RTCPeerConnection !== 'undefined' };
})(window.BR);
