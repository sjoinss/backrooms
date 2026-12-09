// 2인 연결: WebRTC P2P. 서버 없이 코드(SDP)를 손으로 주고받는다.
// 방 만드는 쪽(host)이 게임 상태의 주인이고, 들어온 쪽(guest)은 행동만 보낸다.
(function (BR) {
  'use strict';

  const encode = (obj) => btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
  function decode(code) {
    const clean = String(code || '').replace(/\s+/g, '');
    try { return JSON.parse(decodeURIComponent(escape(atob(clean)))); } catch (e) { return null; }
  }

  function waitIce(pc, ms) {
    return new Promise((resolve) => {
      if (pc.iceGatheringState === 'complete') return resolve();
      const t = setTimeout(resolve, ms);
      pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); resolve(); } });
    });
  }

  class Link {
    constructor(stun) {
      this.handlers = {};
      this.status = 'idle';
      const iceServers = stun ? [{ urls: stun }] : [];
      this.pc = new RTCPeerConnection({ iceServers });
      this.pc.addEventListener('connectionstatechange', () => {
        const st = this.pc.connectionState;
        if (st === 'failed' || st === 'disconnected' || st === 'closed') this._set(st === 'closed' ? 'closed' : 'lost');
      });
    }
    on(ev, fn) { this.handlers[ev] = fn; return this; }
    _emit(ev, x) { if (this.handlers[ev]) this.handlers[ev](x); }
    _set(st) { this.status = st; this._emit('status', st); }
    _wire(dc) {
      this.dc = dc;
      dc.addEventListener('open', () => this._set('open'));
      dc.addEventListener('close', () => this._set('lost'));
      dc.addEventListener('message', (e) => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } this._emit('message', m); });
    }
    // 방 만들기: 보낼 코드를 돌려준다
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
      if (!m || m.k !== 'br-answer') throw new Error('답장 코드가 아니에요. 상대가 보낸 코드를 그대로 붙여 넣어 주세요.');
      this._set('connecting');
      await this.pc.setRemoteDescription(m.sdp);
    }
    // 들어가기: 받은 코드를 넣고, 돌려보낼 코드를 돌려준다
    async join(code) {
      const m = decode(code);
      if (!m || m.k !== 'br-offer') throw new Error('방 코드가 아니에요. 방 만든 사람이 보낸 코드를 그대로 붙여 넣어 주세요.');
      this._set('making');
      this.pc.addEventListener('datachannel', (e) => this._wire(e.channel));
      await this.pc.setRemoteDescription(m.sdp);
      await this.pc.setLocalDescription(await this.pc.createAnswer());
      await waitIce(this.pc, 4000);
      this._set('connecting');
      return encode({ k: 'br-answer', sdp: this.pc.localDescription });
    }
    send(obj) {
      if (!this.dc || this.dc.readyState !== 'open') return false;
      try { this.dc.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
    }
    close() { try { this.dc && this.dc.close(); this.pc.close(); } catch (e) { /* 무시 */ } this._set('closed'); }
  }

  BR.Net = { Link, encode, decode, supported: typeof RTCPeerConnection !== 'undefined' };
})(window.BR);
