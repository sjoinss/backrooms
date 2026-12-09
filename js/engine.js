// 플레이 엔진: 상태는 순수 JSON (저장·네트워크 전송 그대로). 화면은 view()만 읽는다.
(function (BR) {
  'use strict';
  const U = BR.util;
  const MAX_SLOTS = 6;
  const SAN_LOW = 4, SAN_GLITCH = 2;

  // ───────── 상태 만들기 ─────────
  function newPlayer(name, npc) {
    return { name, room: null, hp: 10, san: 10, items: [], flags: {}, vars: {}, visits: {}, down: false,
      flash: null, flashUntil: -1, npc: !!npc, active: !npc, waiting: false };
  }

  function newGame({ mode, names, partnerKey }) {
    const s = {
      v: 1, id: U.uid(), mode, partnerKey: partnerKey || (mode === 'coop' ? U.uid() : null),
      createdAt: Date.now(), savedAt: Date.now(),
      floor: 0, turn: 0, quietTurns: 0, silentTurns: 0,
      world: { flags: {}, doors: {}, seen: {}, sound: 0, visited: {}, encUsed: {}, pins: {}, lastSafe: null, leftDown: false, noise: 0 },
      players: [newPlayer(names[0] || '도리'), newPlayer(names[1] || '모모')],
      notes: {}, noteOrder: 0,
      log: [], chat: [], logSeq: 0,
      encounter: null, picks: {}, panel: {}, ended: null, pickDeadline: null,
    };
    if (mode === 'solo') { s.players[1].active = false; s.players[1].absent = true; }
    startFloor(s, 0, true);
    return s;
  }

  const floorOf = (s) => BR.floors[s.floor];
  const roomOf = (s, id) => floorOf(s).rooms[id];
  const other = (pid) => (pid === 0 ? 1 : 0);
  const present = (s, pid) => { const p = s.players[pid]; return p.active && !p.waiting; };
  const partnerHere = (s, pid) => { const q = s.players[other(pid)]; return present(s, other(pid)) && q.room === s.players[pid].room; };

  // ───────── 기록 ─────────
  function log(s, to, lines, kind) {
    if (!lines || !lines.length) return;
    s.log.push({ n: ++s.logSeq, to, kind: kind || 'text', lines: lines.slice(), turn: s.turn });
    if (s.log.length > 240) s.log.splice(0, s.log.length - 240);
  }
  function chat(s, from, text, npc) {
    s.chat.push({ n: ++s.logSeq, from, text: String(text).slice(0, 200), npc: !!npc, t: Date.now() });
    if (s.chat.length > 120) s.chat.splice(0, s.chat.length - 120);
  }
  function fill(s, pid, text) {
    const me = s.players[pid].name, you = s.players[other(pid)].name;
    return text.replace(/\{me\}\{ga\}/g, U.ga(me)).replace(/\{you\}\{reul\}/g, U.reul(you))
      .replace(/\{me\}/g, me).replace(/\{you\}/g, you);
  }

  // ───────── 소지품 ─────────
  const count = (p, id) => { const it = p.items.find((x) => x.id === id); return it ? it.n : 0; };
  function give(s, pid, id, n) {
    const p = s.players[pid]; n = n || 1;
    const it = p.items.find((x) => x.id === id);
    if (it) { it.n += n; return true; }
    if (p.items.length >= MAX_SLOTS) {
      log(s, pid, [`가방이 꽉 찼다. ${BR.ITEMS[id].name}${U.reul(BR.ITEMS[id].name).slice(-1)} 바닥에 두었다.`], 'result');
      const k = p.room; s.world.flags['floor_item:' + k + ':' + id] = (s.world.flags['floor_item:' + k + ':' + id] || 0) + n;
      return false;
    }
    p.items.push({ id, n });
    return true;
  }
  function take(s, pid, id, n) {
    const p = s.players[pid]; n = n || 1;
    const it = p.items.find((x) => x.id === id);
    if (!it) return false;
    it.n -= n;
    if (it.n <= 0) p.items.splice(p.items.indexOf(it), 1);
    return true;
  }

  // ───────── 조건 ─────────
  function cmp(a, op, b) { return op === '<' ? a < b : op === '<=' ? a <= b : op === '>' ? a > b : op === '>=' ? a >= b : a === b; }
  function test(s, pid, c) {
    if (!c) return true;
    const p = s.players[pid], w = s.world;
    for (const [k, v] of Object.entries(c)) {
      switch (k) {
        case 'flag': if (!(Array.isArray(v) ? v : [v]).every((f) => w.flags[f])) return false; break;
        case 'noFlag': if (w.flags[v]) return false; break;
        case 'pflag': if (!p.flags[v]) return false; break;
        case 'noPflag': if (p.flags[v]) return false; break;
        case 'has': { const [id, n] = Array.isArray(v) ? v : [v, 1]; if (count(p, id) < n) return false; break; }
        case 'noHas': if (count(p, v) > 0) return false; break;
        case 'note': if (!(Array.isArray(v) ? v : [v]).every((id) => s.notes[id])) return false; break;
        case 'noNote': if (s.notes[v]) return false; break;
        case 'soundGte': if (w.sound < v) return false; break;
        case 'tideHigh': if (isHigh(s) !== !!v) return false; break;
        case 'tideLow': if (isHigh(s) === !!v) return false; break;
        case 'sanLt': if (p.san >= v) return false; break;
        case 'dark': if (isDark(s) !== v) return false; break;
        case 'solo': if ((s.mode === 'solo') !== v) return false; break;
        case 'coop': if ((s.mode !== 'solo') !== v) return false; break;
        case 'partnerHere': if (partnerHere(s, pid) !== v) return false; break;
        case 'partnerAway': if ((s.mode !== 'solo' && present(s, other(pid)) && !partnerHere(s, pid)) !== v) return false; break;
        case 'partnerPflag': if (!s.players[other(pid)].flags[v]) return false; break;
        case 'pvar': { const [name, op, n] = v; if (!cmp(p.vars[name] || 0, op, n)) return false; break; }
        case 'visitsGte': if ((p.visits[p.room] || 0) < v) return false; break;
        case 'any': if (!v.some((cc) => test(s, pid, cc))) return false; break;
        case 'not': if (test(s, pid, v)) return false; break;
        default: break;
      }
    }
    return true;
  }

  // ───────── 정전 주기 (층 2) ─────────
  function isDark(s, turn) {
    const b = floorOf(s).blackout; if (!b) return false;
    const t = (turn == null ? s.turn : turn) - (s.floorTurn0 || 0); // 층에 들어온 턴부터 센다
    return t >= 0 && t % (b.on + b.off) >= b.on;
  }

  // 물때 (층 tide: { low, high }): 썰물 low턴 → 밀물 high턴. 깊은 방(deep)은 밀물 때 물이 가슴까지 찬다.
  function isHigh(s, turn) {
    const w = floorOf(s).tide; if (!w || (w.stop && s.world.flags[w.stop])) return false;
    const t = (turn == null ? s.turn : turn) - (s.floorTurn0 || 0);
    return t >= 0 && t % (w.low + w.high) >= w.low;
  }

  // ───────── 효과 ─────────
  function setFlash(s, pid, expr) { const p = s.players[pid]; p.flash = expr; p.flashUntil = s.turn + 1; }
  function addSound(s, pid, n) {
    const p = s.players[pid];
    if (n > 0 && p.flags.quietRun) { delete p.flags.quietRun; return; }
    if (n > 0 && p.flags.crouch) n -= 1; // 몸을 낮추고 움직이면 소리가 줄어든다
    if (n <= 0) return;
    s.world.sound = U.clamp(s.world.sound + n, 0, 3);
    if (n > 0) { s.world.noise = pid; s._noisy = true; }
  }
  function stat(s, pid, key, n) {
    const p = s.players[pid];
    if (p.npc) return;
    p[key] = U.clamp(p[key] + n, 0, 10);
    if (n < 0 && key === 'hp' && p.hp > 0) setFlash(s, pid, 'surprise');
  }

  // effects를 차례로 적용한다. false를 돌려주면 이후 효과는 멈춘다 (층 이동 실패 등)
  function apply(s, pid, effects, out) {
    for (const e of effects || []) {
      if (e.solo === true && s.mode !== 'solo') continue;
      if (e.coop === true && s.mode === 'solo') continue;
      if (e.give) give(s, pid, e.give, e.n);
      if (e.take) take(s, pid, e.take, e.n);
      if (e.flag) s.world.flags[e.flag] = true;
      if (e.unflag) delete s.world.flags[e.unflag];
      if (e.pflag) s.players[pid].flags[e.pflag] = true;
      if (e.unpflag) delete s.players[pid].flags[e.unpflag];
      if (e.partnerUnpflag) delete s.players[other(pid)].flags[e.partnerUnpflag];
      if (e.hp) stat(s, pid, 'hp', e.hp);
      if (e.san) stat(s, pid, 'san', e.san);
      if (e.sound) addSound(s, pid, e.sound);
      if (e.expr) setFlash(s, pid, e.expr);
      if (e.note) findNote(s, pid, e.note, out);
      if (e.open) openDoor(s, s.players[pid].room, e.open);
      if (e.link) openDoor(s, e.link[0], e.link[1]);
      if (e.text) out.push(...e.text);
      if (e.sys) chat(s, 'sys', fill(s, pid, e.sys));
      // 상대에게만 들리는 글 (다른 방이면 어느 방에서 났는지 {room}으로 알려 준다)
      if (e.partnerText && s.mode !== 'solo' && present(s, other(pid))) log(s, other(pid), e.partnerText.map((t) => fill(s, pid, t).replace(/{room}/g, roomOf(s, s.players[pid].room).name)), 'event');
      if (e.npc) chat(s, 1, e.npc, true);
      if (e.pvar) { const [name, add] = e.pvar; const p = s.players[pid]; const before = p.vars[name] || 0; p.vars[name] = before + add; onPvar(s, pid, name, p.vars[name], out); }
      if (e.panel) s.panel[pid] = e.panel;
      if (e.torch) s.players[pid].flags.torch = s.turn + 1;
      if (e.loseRandom) loseRandom(s, pid, out);
      if (e.join) joinMomo(s, pid);
      if (e.ending) { endGame(s, pid, e.ending); return false; }
      if (e.warp) { log(s, pid, out.splice(0)); enterRoom(s, pid, e.warp, { announce: true }); } // 다른 방으로 옮겨진다
      if (e.encounter) startEncounter(s, e.encounter, s.players[pid].room);
      if (e.floor != null) { if (!changeFloor(s, pid, e.floor, out)) return false; }
    }
    return true;
  }

  function onPvar(s, pid, name, value, out) {
    const r = roomOf(s, s.players[pid].room);
    const h = r && r.onPvar && r.onPvar[name] && r.onPvar[name][value];
    if (h) apply(s, pid, h, out);
  }

  function findNote(s, pid, id, out) {
    if (s.notes[id]) return;
    s.notes[id] = { floor: s.floor, room: s.players[pid].room, mark: null, order: ++s.noteOrder, by: pid };
    const note = floorOf(s).notes[id];
    out.push('쪽지: "' + note.text.map((t) => (typeof t === 'string' ? t : t.u)).join('') + '"');
    chat(s, 'sys', `${U.ga(s.players[pid].name)} 쪽지를 찾았다. (수첩 › 쪽지)`);
  }

  function loseRandom(s, pid, out) {
    const p = s.players[pid];
    // 진행에 꼭 필요한 열쇠·부품은 빼고 고른다 (막힘 방지)
    const pool = p.items.filter((it) => !/^key|ladder/.test(it.id));
    out.push('불이 툭 나갔다가 다시 들어왔다.');
    if (!pool.length) { out.push('가방을 뒤져 봤다. 다행히 없어진 건 없다.'); return; }
    const pick = pool[Math.floor(U.rng(s.turn * 31 + s.floor + 7)() * pool.length)];
    take(s, pid, pick.id, 1);
    out.push(`가방이 가볍다. ${BR.ITEMS[pick.id].name} 하나가 없어졌다.`);
    setFlash(s, pid, 'surprise');
  }

  function joinMomo(s, pid) {
    const m = s.players[1];
    if (m.active) return;
    m.active = true; m.room = s.players[0].room;
    log(s, 'all', ['기계 소리 사이로 발소리. 모모가 문으로 들어온다.', '둘 다 말없이 웃는다.'], 'event');
    chat(s, 1, '도리! 여기야. 이제 같이 가.', true);
  }

  // ───────── 문 ─────────
  const doorKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  function doorsOf(s, roomId) {
    // 방이 직접 적은 문 + 다른 방이 이 방을 가리키는 문(거울)
    const f = floorOf(s), list = [];
    const own = (f.rooms[roomId].doors || []);
    for (const d of own) list.push({ ...d, own: true });
    for (const [rid, r] of Object.entries(f.rooms)) {
      if (rid === roomId) continue;
      for (const d of r.doors || []) if (d.to === roomId && !own.some((o) => o.to === rid)) list.push({ to: rid, state: d.state, own: false });
    }
    return list;
  }
  function doorState(s, a, b) {
    const k = doorKey(a, b);
    if (s.world.doors[k]) return s.world.doors[k];
    const d = doorsOf(s, a).find((x) => x.to === b);
    return d && d.state === 'locked' ? 'locked' : 'open';
  }
  function openDoor(s, a, b) { s.world.doors[doorKey(a, b)] = 'open'; }

  // ───────── 헤매는지 ─────────
  // 새 방·새 단서·새 물건 없이 이미 가 본 방만 오가면 wander가 쌓인다. 쌓이면 힌트 버튼이 나온다.
  const WANDER = 5;
  function progressSig(s, pid) {
    const p = s.players[pid];
    return s.floor + ":" + Object.keys(s.world.flags).length + ":" + p.items.reduce((a, it) => a + (it.n || 1), 0) + ":" + Object.keys(s.notes).length;
  }
  function trackWander(s, pid, roomId) {
    const p = s.players[pid], sig = progressSig(s, pid);
    if (p.wanderSig !== sig || !s.world.visited[roomId]) { p.wander = 0; p.wanderSig = sig; return; }
    p.wander = (p.wander || 0) + 1;
  }
  const isLost = (s, pid) => (s.players[pid].wander || 0) >= WANDER;

  // ───────── 방 들어가기 ─────────
  function enterRoom(s, pid, roomId, opts) {
    const p = s.players[pid], r = roomOf(s, roomId), out = [];
    const from = p.room;
    trackWander(s, pid, roomId);
    p.room = roomId;
    p.visits[roomId] = (p.visits[roomId] || 0) + 1;
    s.world.visited[roomId] = true;
    if (from) s.world.seen[doorKey(from, roomId)] = true;
    if (r.safe) s.world.lastSafe = roomId;
    const head = r.name;
    if (p.visits[roomId] === 1 && r.textFirst && opts && opts.arrive) out.push(...r.textFirst);
    out.push(...(r.text || []));
    for (const ti of r.textIf || []) if (test(s, pid, ti.if)) out.push(...ti.text);
    apply(s, pid, r.enter, out);
    const onceKey = 'once:' + roomId;
    if (!s.world.flags[onceKey] && r.enterOnce) { s.world.flags[onceKey] = true; apply(s, pid, r.enterOnce, out); }
    log(s, pid, [head], 'room');
    log(s, pid, out);
    // 솔로 동행 중인 모모는 따라온다
    if (s.mode === 'solo' && pid === 0 && s.players[1].active) s.players[1].room = roomId;
    if (s.mode !== 'solo' && opts && opts.announce && present(s, other(pid))) chat(s, 'sys', `${U.ga(p.name)} ${r.name}에 도착했다.`);
    // 정해진 이벤트
    const ev = r.enterEvent;
    const evKey = ev && (ev.perRoom ? s.floor + ':' + ev.encounter + '@' + roomId : s.floor + ':' + ev.encounter);
    if (ev && !s.encounter && !s.world.encUsed[evKey] && test(s, pid, ev.if)) { if (startEncounter(s, ev.encounter, roomId) && ev.perRoom) s.world.encUsed[evKey] = true; }
  }

  // ───────── 층 ─────────
  function startFloor(s, n, first) {
    s.floor = n;
    const f = floorOf(s);
    s.encounter = null; s.world.sound = 0; s.quietTurns = 0; s.picks = {}; s.panel = {}; s.floorTurn0 = s.turn + 1;
    for (const q of s.players) { q.wander = 0; q.wanderSig = null; }
    if (!f || !Object.keys(f.rooms).length) { s.ended = { type: 'wip', floor: n }; return; }
    log(s, 'all', [f.title], 'floor');
    if (f.brief) log(s, 'all', f.brief, 'goal');
    const starts = s.mode === 'solo' ? [f.start.solo, f.start.solo] : f.start.coop;
    // 같은 방에서 시작하는 사람은 먼저 자리를 잡아 둔다 (첫 방 이벤트가 둘 다 잡도록)
    s.players.forEach((p, i) => { if (!(s.mode === 'solo' && i === 1)) p.room = starts[i]; });
    s.players.forEach((p, i) => {
      p.vars = {}; p.flags = {}; p.visits = {};
      if (s.mode === 'solo' && i === 1) { p.room = null; return; } // 혼자: 두 번째 자리는 비어 있다
      p.room = null;
      if (p.waiting) { p.room = starts[i]; return; }
      enterRoom(s, i, starts[i], { arrive: true });
    });
    s.world.lastSafe = s.world.lastSafe && roomOf(s, s.world.lastSafe) ? s.world.lastSafe : starts[0];
    announceGoal(s, true);
    if (!first) s.savedAt = Date.now();
  }

  function changeFloor(s, pid, n, out) {
    if (s.mode !== 'solo') {
      const q = s.players[other(pid)];
      if (!q.waiting && q.room !== s.players[pid].room) {
        out.push(`${U.ga(q.name)} 아직 오지 않았다. 함께 가야 한다.`);
        return false;
      }
      if (q.down) s.world.leftDown = true;
      if (q.waiting) chat(s, 'sys', `${U.eun(q.name)} 기다리던 자리에서 뒤따라온다.`);
    }
    log(s, pid, out.splice(0));
    startFloor(s, n);
    return true;
  }

  // ───────── 엔딩 (3-3): 쪽지 판단이 대체로 맞았는지 + 둘 다 살아 있는지 ─────────
  function noteScore(s) {
    let right = 0, total = 0;
    for (const [id, n] of Object.entries(s.notes)) {
      const f = BR.floors[n.floor]; const def = f && f.notes[id]; if (!def || !n.mark || n.mark === 'hold') continue;
      total++; if ((n.mark === 'trust') === !!def.truth) right++;
    }
    return { right, total };
  }
  function endGame(s, pid, kind) {
    const sc = noteScore(s);
    const good = sc.total === 0 ? false : sc.right / sc.total >= 0.6;
    let k = kind;
    if (kind === 'leave') {
      const both = s.mode !== 'solo' && s.players.every((p) => !p.down && !p.waiting) && !s.world.leftDown;
      k = s.mode === 'solo' ? (good ? 'free' : 'alone') : (both && good ? 'together' : 'alone');
    }
    s.ended = { type: 'ending', kind: k, right: sc.right, total: sc.total };
    log(s, 'all', ['…'], 'event');
  }

  // ───────── 마주침 (3턴 판단) ─────────
  function startEncounter(s, key, roomId) {
    const enc = floorOf(s).encounters[key];
    if (!enc || s.encounter) return false;
    const victims = s.players.map((p, i) => i).filter((i) => present(s, i) && !s.players[i].npc && s.players[i].room === roomId && !s.players[i].down);
    if (!victims.length) return false;
    if (enc.once) s.world.encUsed[s.floor + ':' + key] = true;
    s.encounter = { key, room: roomId, turnsLeft: 3, players: victims, asked: false, startTurn: s.turn, prog: {} };
    s.world.sound = 3;
    const solo = s.mode === 'solo';
    for (const i of victims) { log(s, i, (solo && enc.textSolo) || enc.text, 'danger'); }
    chat(s, 'sys', `${U.josa(BR.ENTITIES[enc.entity].name, '과', '와')} 마주쳤다.`);
    return true;
  }

  function endEncounter(s, ok) {
    const e = s.encounter; if (!e) return;
    const enc = floorOf(s).encounters[e.key];
    for (const i of e.players) log(s, i, ok ? enc.success : enc.timeout, ok ? 'result' : 'danger');
    s.encounter = null;
    if (enc.after) apply(s, e.players[0] || 0, enc.after, []);
    s.world.sound = 1; s.quietTurns = 0;
  }

  function resolveEncounter(s, picks) {
    const e = s.encounter; if (!e) return;
    if (e.startTurn === s.turn && !e.players.some((pid) => picks[pid] && picks[pid].startsWith('enc:'))) return; // 이번 턴에 막 나타났다
    const enc = floorOf(s).encounters[e.key];
    const solo = s.mode === 'solo';
    let success = false;
    for (const pid of e.players) {
      const pick = picks[pid];
      if (!pick || !pick.startsWith('enc:')) continue;
      const opt = enc.options.find((o) => o.id === pick.slice(4));
      if (!opt) continue;
      const out = [];
      log(s, pid, [opt.label], 'choice');
      apply(s, pid, opt.effects, out);
      out.push(...((solo && opt.textSolo) || opt.text || []));
      if (opt.correct) success = true;
      if (opt.progress) { // 여러 번 해야 통하는 대처 (손전등 세 번)
        e.prog = e.prog || {}; e.prog[opt.id] = (e.prog[opt.id] || 0) + 1;
        if (e.prog[opt.id] >= opt.progress) success = true;
      }
      if (opt.addTurn) e.turnsLeft += opt.addTurn;
      else if (opt.wrong) { apply(s, pid, [{ hp: opt.wrong.hp }, { san: opt.wrong.san }, { sound: opt.wrong.sound }].filter((x) => Object.values(x)[0]), out); }
      if (opt.neutral && opt.id === 'ask') e.asked = true;
      log(s, pid, out, opt.wrong ? 'danger' : 'result');
    }
    if (success) { endEncounter(s, true); return; }
    e.turnsLeft -= 1;
    if (e.turnsLeft <= 0) {
      for (const pid of e.players) stat(s, pid, 'hp', -5);
      endEncounter(s, false);
    }
  }

  // 한 번만 보이는 선택지의 기록. perVisit이면 방에 들어올 때마다 다시 보인다
  function doneKey(s, pid, c) {
    const p = s.players[pid];
    return 'done:' + p.room + ':' + c.id + (c.perVisit ? ':' + pid + ':' + (p.visits[p.room] || 0) : '');
  }

  // ───────── 목표와 방향 ─────────
  function currentGoal(s, pid) {
    const f = floorOf(s); if (!f || !f.goals) return null;
    for (let i = 0; i < f.goals.length; i++) if (!test(s, pid, f.goals[i].done)) return { g: f.goals[i], i };
    return null;
  }
  function goalTargets(s, pid) {
    const cg = currentGoal(s, pid); if (!cg || !cg.g.at) return [];
    return cg.g.at.filter((t) => typeof t === 'string' || test(s, pid, t.if)).map((t) => (typeof t === 'string' ? t : t.room));
  }
  // 목표 방까지 가는 첫 걸음 (지나갈 수 있는 문만)
  function stepToward(s, pid) {
    const p = s.players[pid], targets = new Set(goalTargets(s, pid));
    if (!p.room || !targets.size || targets.has(p.room)) return null;
    const prev = { [p.room]: null }, q = [p.room];
    while (q.length) {
      const cur = q.shift();
      for (const d of doorsOf(s, cur)) {
        if (d.to in prev) continue;
        const locked = doorState(s, cur, d.to) === 'locked';
        if (locked && !(d.needs && test(s, pid, d.needs))) continue;
        if (!locked && d.own && d.needs && d.state !== 'locked' && !test(s, pid, d.needs)) continue;
        prev[d.to] = cur;
        if (targets.has(d.to)) { let r = d.to; while (prev[r] !== p.room) r = prev[r]; return r; }
        q.push(d.to);
      }
    }
    return null;
  }
  // 목표가 바뀌면 알린다
  function announceGoal(s, force) {
    const cg = currentGoal(s, 0);
    const key = s.floor + ':' + (cg ? cg.i : 'x');
    if (!force && s.world.goalKey === key) return;
    s.world.goalKey = key;
    if (cg) log(s, 'all', ['목표 · ' + goalText(s, 0)], 'goal');
  }

  // ───────── 선택지 목록 (화면용) ─────────
  const FAKE = ['벽 속의 문을 연다', '천장의 불빛을 붙잡는다', '모모의 웃음소리를 따라간다', '바닥 아래로 내려간다'];
  function choicesFor(s, pid) {
    const p = s.players[pid], f = floorOf(s);
    const res = { actions: [], moves: [], encounter: false, down: p.down, panel: s.panel[pid] || null };
    if (s.ended || !p.room) return res;
    if (p.down) { res.actions.push({ key: 'wait', label: '쓰러져 있다 (기다린다)' }); return res; }
    if (s.encounter && s.encounter.players.includes(pid)) {
      res.encounter = true;
      const enc = f.encounters[s.encounter.key];
      for (const o of enc.options) {
        if (o.coop && s.mode === 'solo') continue;
        if (o.solo && s.mode !== 'solo') continue;
        if (!o.needs || count(p, o.needs) > 0) res.actions.push({ key: 'enc:' + o.id, label: o.label, sub: o.progress ? `${(s.encounter.prog && s.encounter.prog[o.id]) || 0}/${o.progress}` : '' });
      }
      res.actions = res.actions.slice(0, 4);
      return res;
    }
    const r = roomOf(s, p.room);
    // 동료 일으키기
    const q = s.players[other(pid)];
    if (partnerHere(s, pid) && q.down) res.actions.push({ key: 'revive', label: `${U.reul(q.name)} 일으킨다 (아몬드워터 1)`, disabled: count(p, 'almond') < 1 });
    for (const c of r.choices || []) {
      if (!test(s, pid, c.if)) continue;
      if (!c.repeat && s.world.flags[doneKey(s, pid, c)]) continue; // 한 번 고른 선택지는 숨긴다 (repeat만 남김)
      res.actions.push({ key: 'c:' + c.id, label: fill(s, pid, c.label) });
    }
    for (const c of f.anywhere || []) if (test(s, pid, c.if)) res.actions.push({ key: 'a:' + c.id, label: c.label });
    const step = stepToward(s, pid);
    for (const d of doorsOf(s, p.room)) {
      const st = doorState(s, p.room, d.to);
      const to = roomOf(s, d.to), seen = !!s.world.visited[d.to];
      // 처음 가는 문은 문 너머의 단서(냄새·소리·빛)로, 가 본 곳은 방 이름으로
      const label = seen ? `${to.name}${U.hasJong(to.name) && !/[ㄹ]$/.test(to.name) ? '으로' : '로'} 간다` : (to.sense || '문을 열고 들어간다');
      res.moves.push({ key: 'go:' + d.to, label, room: d.to, locked: st === 'locked', seen, toward: d.to === step });
    }
    // 정신력 ≤ 2: 가짜 선택지
    if (p.san <= SAN_GLITCH) {
      const fk = FAKE[(s.turn + pid) % FAKE.length];
      const at = (s.turn * 7 + pid) % (res.actions.length + 1);
      res.actions.splice(at, 0, { key: 'fake:' + fk, label: fk, fake: true });
    }
    return res;
  }

  // ───────── 한 사람의 선택 처리 ─────────
  // 카메라: 방마다 두 턴에 한 번 이쪽을 본다. 보는 동안 움직이거나 무언가 하면 발각된다
  function camWatching(s, roomId) {
    const r = roomOf(s, roomId); if (!r || !r.camera) return false;
    return (s.turn + (r.camera.phase || 0)) % 2 === 0;
  }
  function camCheck(s, pid, pick) {
    const p = s.players[pid];
    if (!p.room || !camWatching(s, p.room) || pick === 'wait' || /^(c:camwait|panel:)/.test(pick) || s.world.flags.alarm) return; // 키패드 앞에 서서 누르는 건 움직임으로 치지 않는다
    s.world.flags.alarm = true;
    log(s, pid, ['삐이이. 카메라 불이 빨갛게 깜박인다.', '멀리서 철컥, 문 잠기는 소리가 났다.'], 'danger');
    chat(s, 'sys', '카메라에 들켰다. 출구가 잠겼다.');
    setFlash(s, pid, 'surprise');
  }

  function resolvePick(s, pid, pick) {
    const p = s.players[pid];
    camCheck(s, pid, pick);
    if (!pick || pick === 'wait' || p.down) { if (pick === 'wait' && !p.down) log(s, pid, ['기다린다.'], 'choice'); return; }
    if (pick.startsWith('enc:')) return; // 마주침은 따로
    const out = [];
    if (pick === 'revive') {
      const q = s.players[other(pid)];
      if (q.down && partnerHere(s, pid) && take(s, pid, 'almond', 1)) {
        q.down = false; q.hp = 3; q.san = Math.max(q.san, 3);
        log(s, pid, [`${U.reul(q.name)} 일으킨다.`], 'choice');
        log(s, 'all', [`아몬드워터를 입에 조금씩 흘려 넣었다. ${U.ga(q.name)} 콜록거리면서 눈을 떴다.`], 'result');
        chat(s, 'sys', `${U.ga(p.name)} ${U.reul(q.name)} 일으켰다.`);
      }
      return;
    }
    if (pick.startsWith('fake:')) {
      log(s, pid, [pick.slice(5)], 'choice');
      log(s, pid, ['손을 뻗었는데 벽지만 만져졌다. 거기엔 아무것도 없었다.'], 'result');
      return;
    }
    if (pick.startsWith('panel:')) { resolvePanel(s, pid, pick.slice(6)); return; }
    if (pick.startsWith('go:')) {
      const to = pick.slice(3);
      const d = doorsOf(s, p.room).find((x) => x.to === to);
      if (!d) return;
      log(s, pid, [roomOf(s, to) && s.world.visited[to] ? `${roomOf(s, to).name}(으)로 간다.`.replace('(으)로', U.hasJong(roomOf(s, to).name) ? '으로' : '로') : '문을 연다.'], 'choice');
      if (doorState(s, p.room, to) === 'locked') {
        if (d.needs && test(s, pid, d.needs)) {
          if (d.take) take(s, pid, d.take, 1);
          openDoor(s, p.room, to);
          log(s, pid, [d.openText || '문이 열린다.'], 'result');
        } else { log(s, pid, [d.lockedText || '잠겨 있다.'], 'result'); return; }
      } else if (d.own && d.needs && d.state !== 'locked' && !test(s, pid, d.needs)) { /* 매번 검사하는 문(구멍 방 등) */ log(s, pid, [d.lockedText || '지나갈 수 없다.'], 'result'); return; }
      if (isDark(s) && floorOf(s).blackout) addSound(s, pid, 1); // 정전 중 이동
      enterRoom(s, pid, to, { announce: true });
      return;
    }
    if (pick.startsWith('c:') || pick.startsWith('a:')) {
      const id = pick.slice(2);
      const r = roomOf(s, p.room);
      const c = (pick[0] === 'a' ? floorOf(s).anywhere || [] : r.choices || []).find((x) => x.id === id);
      if (!c || !test(s, pid, c.if)) return;
      if (!c.repeat) s.world.flags[doneKey(s, pid, c)] = true;
      log(s, pid, [c.label], 'choice');
      // 층 이동이 있는 선택지는 먼저 같이 갈 수 있는지 본다
      const fl = (c.effects || []).find((e) => e.floor != null);
      if (fl && s.mode !== 'solo') {
        const q = s.players[other(pid)];
        if (!q.waiting && q.room !== p.room) { log(s, pid, [`${U.ga(q.name)} 아직 오지 않았다. 함께 가야 한다.`], 'result'); if (!c.repeat) delete s.world.flags[doneKey(s, pid, c)]; return; }
      }
      out.push(...(c.text || []).map((t) => fill(s, pid, t)));
      apply(s, pid, c.effects, out);
      log(s, pid, out, 'result');
    }
  }

  function resolvePanel(s, pid, value) {
    const f = floorOf(s), kind = s.panel[pid], out = [];
    delete s.panel[pid];
    if (kind === 'colors') {
      let v; try { v = JSON.parse(value); } catch (e) { v = {}; }
      const code = f.elevatorCode;
      log(s, pid, [`버튼: 빨강 ${v.red || 0} · 파랑 ${v.blue || 0} · 노랑 ${v.yellow || 0} · 흰색 ${v.white || 0}`], 'choice');
      if (['red', 'blue', 'yellow', 'white'].every((k) => (v[k] || 0) === code[k])) {
        apply(s, pid, [{ flag: 'elev_open' }, { expr: 'joy' }], out);
        log(s, pid, ['띵. 엘리베이터 문이 열렸다.'], 'result');
        chat(s, 'sys', '엘리베이터 문이 열렸다.');
      } else { addSound(s, pid, 1); log(s, pid, ['부우웅, 버저가 길게 울렸다. 문은 그대로다.'], 'danger'); }
    } else if (typeof kind === 'string' && kind.startsWith('code:')) {
      // 층에 여러 개 있는 비밀번호: floor.codes[이름] = { code, flag, text, sys }
      const c = (f.codes || {})[kind.slice(5)];
      const v = String(value || '').replace(/\s/g, '');
      log(s, pid, [`입력: ${v || '(빈칸)'}`], 'choice');
      if (c && v === c.code) { apply(s, pid, [{ flag: c.flag }, { expr: 'joy' }], out); log(s, pid, c.text || ['맞았다.'], 'result'); if (c.sys) chat(s, 'sys', c.sys); }
      else { addSound(s, pid, 1); log(s, pid, (c && c.fail) || ['삑. 틀렸다.'], 'danger'); }
    } else if (kind === 'code') {
      const v = String(value || '').replace(/\s/g, '');
      log(s, pid, [`입력: ${v || '(빈칸)'}`], 'choice');
      if (v === f.terminalCode) {
        apply(s, pid, [{ flag: f.terminalFlag || 'term_ok' }, { expr: 'joy' }], out); // 층마다 다른 깃발 (층 2의 term_ok와 섞이지 않게)
        log(s, pid, f.terminalText || ['화면에 글자가 떴다. "게이트 1".'], 'result');
        chat(s, 'sys', f.terminalSys || '단말기 암호가 풀렸다.');
      } else { addSound(s, pid, 1); log(s, pid, ['삑. 화면이 빨갛게 깜박였다. 틀렸다.'], 'danger'); }
    }
  }

  // ───────── 턴 진행 ─────────
  function requiredPids(s) {
    return s.players.map((p, i) => i).filter((i) => present(s, i) && !s.players[i].npc && !s.players[i].down);
  }

  // 한 턴 끝: 시간, 소리, 정전, 정신력, 마주침, 쓰러짐
  function tick(s) {
    s.turn += 1;
    const f = floorOf(s);
    if (!f || s.ended) return;
    // 소리는 3턴 조용하면 1 내려간다
    if (s._noisy) s.quietTurns = 0; else if (!s.encounter && ++s.quietTurns >= 3) { s.world.sound = Math.max(0, s.world.sound - 1); s.quietTurns = 0; }
    s._noisy = false;
    const dark = isDark(s);
    if (f.blackout) {
      if (dark) log(s, 'all', ['형광등이 한꺼번에 꺼졌다. 깜깜하다.'], 'danger');
      else if (isDark(s, s.turn + 1)) log(s, 'all', ['형광등이 파르르 떨기 시작했다. 곧 나간다.'], 'event');
      else if (isDark(s, s.turn - 1)) log(s, 'all', ['불이 다시 들어왔다.'], 'event');
    }
    s.players.forEach((p, i) => {
      if (!present(s, i) || p.npc || p.down) return;
      const r = roomOf(s, p.room);
      const torch = p.flags.torch && p.flags.torch >= s.turn;
      if (dark && !r.safe && !torch) stat(s, i, 'san', -1);
      if (r.safe && s.turn % 3 === 0) stat(s, i, 'san', 1);
      if (s.mode !== 'solo' && partnerHere(s, i) && s.turn % 4 === 0) stat(s, i, 'san', 1);
    });
    s.players.forEach((p, i) => {
      if (!present(s, i) || p.npc || !p.room || !roomOf(s, p.room).camera) return;
      log(s, i, [camWatching(s, p.room) ? '천장 카메라 빨간 불이 이쪽을 보고 있다. 움직이면 안 된다.' : '카메라가 위잉 소리를 내며 반대쪽으로 돌아갔다.'], camWatching(s, p.room) ? 'danger' : 'event');
    });
    // 온도계 신호 (층 6): 소리가 커지면 그것이 가까이 온다
    if (f.heatSignal && s.world.sound >= 2 && !s.encounter) log(s, 'all', ['온도계 바늘이 빨간 칸으로 넘어갔다. 저쪽 공기가 아지랑이처럼 흔들린다.'], 'danger');
    if (f.tide) {
      const high = isHigh(s);
      if (high && !isHigh(s, s.turn - 1)) log(s, 'all', ['배수구에서 꾸르륵 소리가 나더니 물이 차오르기 시작했다.'], 'danger');
      else if (!high && isHigh(s, s.turn + 1)) log(s, 'all', ['발밑 물이 미지근해진다. 곧 물이 찬다.'], 'event');
      else if (!high && isHigh(s, s.turn - 1)) log(s, 'all', ['물이 빠져나간다. 타일 바닥이 다시 드러났다.'], 'event');
      if (high) s.players.forEach((p, i) => {
        if (!present(s, i) || p.npc || p.down || !p.room || !roomOf(s, p.room).deep) return;
        stat(s, i, 'hp', -1); log(s, i, ['물이 가슴까지 찼다. 발이 바닥에 겨우 닿는다. 숨이 차다.'], 'danger');
      });
    }
    // 층 분위기 한 줄: 조용한 턴에 가끔, 같은 줄은 한 층에서 한 번만
    if (f.ambient && f.ambient.length && !s.encounter && !dark && s.turn % 2 === 0 && U.rng(s.turn * 17 + s.floor * 101)() < 0.4) {
      const seen = s.world.ambSeen || (s.world.ambSeen = {});
      const left = f.ambient.map((t, i) => i).filter((i) => !seen[s.floor + ':' + i]);
      if (left.length) { const i = left[Math.floor(U.rng(s.turn * 53 + s.floor)() * left.length)]; seen[s.floor + ':' + i] = true; log(s, 'all', [f.ambient[i]], 'ambient'); }
    }
    // 긴 침묵 (둘이 할 때 채팅 없이 12턴)
    if (s.mode !== 'solo') { if (++s.silentTurns >= 12) { s.silentTurns = 0; s.players.forEach((p, i) => { if (present(s, i) && !p.down) stat(s, i, 'san', -1); }); log(s, 'all', ['한참 동안 둘 다 아무 말도 안 했다. 그게 더 무섭다.'], 'event'); } }
    // 마주침 시작
    if (!s.encounter) {
      const enc = f.encounters.main;
      const t = enc && enc.trigger;
      if (t && !(enc.once && s.world.encUsed[s.floor + ':main'])) {
        const hot = s.world.sound >= t.soundGte || (t.darkSoundGte && dark && s.world.sound >= t.darkSoundGte);
        if (hot) {
          // 소리를 낸 사람이 있는 방, 안전한 방이면 다른 사람
          const order = [s.world.noise, other(s.world.noise)];
          for (const i of order) {
            const p = s.players[i];
            if (!present(s, i) || p.npc || p.down || !p.room) continue;
            if (roomOf(s, p.room).safe) continue;
            if (startEncounter(s, 'main', p.room)) break;
          }
        }
      }
    }
    // 쓰러짐
    s.players.forEach((p, i) => {
      if (!present(s, i) || p.npc || p.down) return;
      if (p.hp <= 0 || p.san <= 0) {
        p.down = true; p.hp = 0;
        log(s, 'all', [`${U.ga(p.name)} 쓰러졌다.`], 'danger');
        chat(s, 'sys', `${U.ga(p.name)} 쓰러졌다.`);
        if (s.encounter) s.encounter.players = s.encounter.players.filter((x) => x !== i);
      }
    });
    if (s.encounter && !s.encounter.players.length) s.encounter = null;
    const alive = s.players.filter((p, i) => present(s, i) && !p.npc && !p.down);
    if (!alive.length) respawn(s);
    s.savedAt = Date.now();
  }

  // 모두 쓰러지면 그 층의 마지막 안전한 방에서 다시 (진행 보존, 정신력 5)
  function respawn(s) {
    const f = floorOf(s);
    const room = s.world.lastSafe && f.rooms[s.world.lastSafe] ? s.world.lastSafe : (s.mode === 'solo' ? f.start.solo : f.start.coop[0]);
    s.encounter = null; s.world.sound = 0; s.picks = {}; s.panel = {};
    log(s, 'all', ['…', '눈을 떴다. 아까 지나온 방이다. 어떻게 여기까지 왔는지 기억이 안 난다.'], 'event');
    s.players.forEach((p, i) => {
      if (!p.active || p.npc) { if (p.active) p.room = room; return; }
      p.down = false; p.hp = Math.max(p.hp, 5); p.san = 5;
      if (p.waiting) return;
      p.room = null; enterRoom(s, i, room);
    });
  }

  // ───────── 바깥에서 부르는 단일 입구 ─────────
  // 반환: { changed: bool, resolved: bool }
  // 들어온 행동을 검사한다: 화면에 보이는 선택지·가진 물건·있는 쪽지/방만 받는다 (상대가 보낸 것도 이 길로만 들어온다)
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  function allowed(s, pid, a) {
    if (!a || typeof a !== 'object' || typeof a.type !== 'string') return false;
    if (pid !== 0 && pid !== 1) return false;
    switch (a.type) {
      case 'pick': {
        if (typeof a.key !== 'string' || a.key.length > 120) return false;
        if (a.key === 'wait') return true;
        if (a.key.startsWith('panel:')) return !!s.panel[pid];
        const ch = choicesFor(s, pid);
        return [...ch.actions, ...ch.moves].some((c) => c.key === a.key && !c.disabled);
      }
      case 'use': return own(BR.ITEMS, a.item);
      case 'give': return own(BR.ITEMS, a.item) && (a.to === 0 || a.to === 1) && Number.isInteger(a.n) && a.n >= 1 && a.n <= 99;
      case 'mark': return own(s.notes, a.note) && (a.mark === null || ['trust', 'doubt', 'hold'].includes(a.mark));
      case 'pin': return !!floorOf(s) && own(floorOf(s).rooms, a.room) && typeof a.text === 'string';
      case 'chat': return typeof a.text === 'string';
      case 'closePanel': case 'timeout': return true;
      default: return false;
    }
  }

  function act(s, pid, a) {
    if (!allowed(s, pid, a)) return { changed: false };
    const p = s.players[pid];
    if (s.ended && a.type !== 'chat' && a.type !== 'mark' && a.type !== 'pin') return { changed: false };
    switch (a.type) {
      case 'pick': {
        if (!present(s, pid) || p.npc) return { changed: false };
        s.picks[pid] = a.key;
        const need = requiredPids(s);
        if (s.mode === 'solo' || need.every((i) => s.picks[i] != null)) { runTurn(s); return { changed: true, resolved: true }; }
        if (s.pickDeadline == null) s.pickDeadline = Date.now() + (a.waitMs || 15000);
        return { changed: true, resolved: false };
      }
      case 'timeout': {
        for (const i of requiredPids(s)) if (s.picks[i] == null) s.picks[i] = 'wait';
        runTurn(s); return { changed: true, resolved: true };
      }
      case 'closePanel': delete s.panel[pid]; return { changed: true };
      case 'use': return { changed: useItem(s, pid, a.item) };
      case 'give': return { changed: giveItem(s, pid, a.item, a.n, a.to) };
      case 'mark': if (s.notes[a.note]) { s.notes[a.note].mark = a.mark; return { changed: true }; } return { changed: false };
      case 'pin': { const t = String(a.text || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40); if (t) s.world.pins[a.room] = t; else delete s.world.pins[a.room]; return { changed: true }; }
      case 'chat': { const t = String(a.text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200); if (!t) return { changed: false }; chat(s, pid, t); s.silentTurns = 0; return { changed: true }; }
      default: return { changed: false };
    }
  }

  function runTurn(s) {
    const picks = s.picks; s.picks = {}; s.pickDeadline = null;
    const mark = s.logSeq;
    for (const pid of [0, 1]) if (picks[pid] != null) resolvePick(s, pid, picks[pid]);
    if (s.encounter) resolveEncounter(s, picks);
    tellPartner(s, mark);
    runRules(s, picks);
    tick(s);
    if (!s.ended) announceGoal(s);
  }
  // 둘이 할 때: 이번 턴에 상대가 무엇을 골랐는지 내 로그에도 한 줄 남긴다
  function tellPartner(s, mark) {
    if (s.mode === 'solo') return;
    const picked = s.log.filter((e) => e.n > mark && e.kind === 'choice' && (e.to === 0 || e.to === 1));
    for (const e of picked) {
      const q = other(e.to);
      if (!s.players[q] || !present(s, q) || s.players[q].npc) continue;
      const where = partnerHere(s, q) ? '' : ' (다른 방)';
      log(s, q, e.lines.map((l) => `${s.players[e.to].name}${where}: ${l}`), 'partner');
    }
  }
  // 층 규칙: 조건이 처음 맞으면 한 번 실행 (예: 레버 세 개가 모두 올라가면 게이트가 열린다)
  function runRules(s, picks) {
    const f = floorOf(s); if (!f || !f.rules) return;
    const pid = [0, 1].find((i) => picks[i] != null) || 0;
    f.rules.forEach((r, i) => {
      const k = 'rule:' + s.floor + ':' + i;
      if (s.world.flags[k] || !test(s, pid, r.if)) return;
      s.world.flags[k] = true;
      const out = [];
      apply(s, pid, r.effects, out);
      log(s, 'all', out, 'event');
      if (r.sys) chat(s, 'sys', r.sys);
    });
  }

  function useItem(s, pid, id) {
    const p = s.players[pid], def = BR.ITEMS[id];
    if (!def || count(p, id) < 1 || p.down) return false;
    const out = [];
    if (def.combine) {
      if (count(p, id) < def.combine.n) return false;
      take(s, pid, id, def.combine.n); give(s, pid, def.combine.into, 1);
      log(s, pid, [def.useText], 'result'); setFlash(s, pid, 'joy');
      return true;
    }
    if (!def.use) return false;
    if (def.needs && count(p, def.needs) < 1) { log(s, pid, [`${BR.ITEMS[def.needs].name}${U.ga(BR.ITEMS[def.needs].name).slice(-1)} 없다.`], 'result'); return true; }
    if (!def.keep) take(s, pid, id, 1);
    apply(s, pid, def.use, out);
    if (id === 'flashlight' && floorOf(s).blackout && isDark(s)) addSound(s, pid, 1);
    log(s, pid, [def.useText, ...out], 'result');
    return true;
  }

  function giveItem(s, pid, id, n, to) {
    const p = s.players[pid], q = s.players[to];
    n = Math.max(1, Math.min(n || 1, count(p, id)));
    if (!q || to === pid || !present(s, to) || p.room !== q.room || count(p, id) < 1) return false;
    if (!q.items.find((x) => x.id === id) && q.items.length >= MAX_SLOTS) { log(s, pid, [`${q.name}의 가방이 꽉 찼다.`], 'result'); return true; }
    take(s, pid, id, n); give(s, to, id, n);
    const nm = BR.ITEMS[id].name + (n > 1 ? ` ${n}개` : '');
    chat(s, 'sys', `${U.ga(p.name)} ${U.reul(nm)} ${q.name}에게 건넸다`);
    return true;
  }

  const NPC_LINES = ['…들려. 계속 말해 줘.', '하나, 둘, 셋… 괜찮아. 세고 있어.', '쪽지 끝까지 읽었어? 도리는 늘 끝까지 읽잖아.', '여기도 똑같아. 불빛이 윙윙거려.', '천천히 가. 서두르면 소리가 나.'];
  function npcReply(s, text) {
    const m = s.players[1];
    if (!m.active && !s.world.flags.radio_on) return;
    if (s.encounter && floorOf(s).encounters[s.encounter.key].entity === 'skinstealer') return; // 흉내 중엔 대답이 없다
    const i = (text.length + s.turn) % NPC_LINES.length;
    chat(s, 1, NPC_LINES[i], true);
  }

  // ───────── 화면이 읽는 값 ─────────
  function goalText(s, pid) {
    const f = floorOf(s); if (!f || !f.goals) return '';
    const cg = currentGoal(s, pid);
    for (const g of cg ? [cg.g] : []) {
      return g.text.replace(/\{count:(\w+)\}/g, (m, id) => Math.min(count(s.players[pid], id), 99))
        .replace('{notes}', Object.keys(f.notes).filter((id) => s.notes[id]).length)
        .replace(/\{flags:([\w,]+)\}/g, (m, l) => l.split(',').filter((k) => s.world.flags[k]).length);
    }
    return '';
  }

  function sceneFor(s, pid) {
    const p = s.players[pid], f = floorOf(s);
    if (!p.room) return { name: null };
    const r = roomOf(s, p.room);
    const dark = isDark(s) && f.blackout && !r.safe;
    const flooded = f.tide && r.deep && isHigh(s);
    const inEnc = s.encounter && s.encounter.players.includes(pid);
    let name, light = r.light || 'lit', flicker = !!r.flicker;
    if (inEnc) {
      const enc = f.encounters[s.encounter.key];
      name = (p.san <= SAN_LOW && enc.sceneLow) || enc.scene;
      return { name, danger: true, flicker: true };
    }
    let base = r.scene;
    for (const si of r.sceneIf || []) if (test(s, pid, si.if)) { base = si.scene; break; }
    if (flooded) light = 'high';
    if (dark) { light = r.emergency ? 'emergency' : 'dark'; flicker = false; if (p.san <= SAN_GLITCH && f.encounters.main && f.encounters.main.sceneLow) return { name: f.encounters.main.sceneLow, dark: true, halluc: true }; }
    const torch = p.flags.torch && p.flags.torch >= s.turn && (light === 'dark' || light === 'emergency');
    const pickName = (b, l) => [b + '_' + l, b + '_lit', b].find((n) => BR.SCENE_SET.has(n));
    name = pickName(base, torch ? 'dim' : light) || pickName(base, light);
    return { name, flicker, dark: light === 'dark', torch: !!torch, danger: s.world.sound >= 2 };
  }

  function exprFor(s, pid) {
    const p = s.players[pid];
    if (!p.room && !p.npc) return 'base';
    const r = p.room ? roomOf(s, p.room) : null;
    const ctx = { sound: s.world.sound, encounter: !!(s.encounter && s.encounter.players.includes(pid)), safe: !!(r && r.safe), flash: p.flashUntil >= s.turn ? p.flash : null };
    for (const e of BR.EXPRESSIONS) if (e.when(p, ctx)) return e.id;
    return 'base';
  }

  function statusChips(s, pid) {
    const p = s.players[pid], chips = [];
    if (p.waiting) chips.push('기다림');
    if (p.down) chips.push('쓰러짐');
    if (p.flags.hanging) chips.push('매달림');
    if (!p.down && p.hp <= 3) chips.push('다침');
    if (!p.down && p.san <= SAN_LOW) chips.push('지침');
    if (p.san <= SAN_GLITCH) chips.push('환청');
    if (s.encounter && s.encounter.players.includes(pid)) chips.push('마주침');
    if (p.flags.quietRun) chips.push('발소리 줄임');
    if (p.flags.crouch) chips.push('웅크림');
    const r = p.room && roomOf(s, p.room);
    if (r && r.safe && !p.down) chips.push('안전한 방');
    return chips;
  }

  // 저장 목록에 보일 요약
  function summary(s) {
    const f = floorOf(s);
    return {
      id: s.id, mode: s.mode, partnerKey: s.partnerKey, savedAt: s.savedAt,
      floor: s.floor, floorTitle: f ? f.title : BR.floorLabel(s.floor), rooms: Object.keys(s.world.visited).length,
      players: s.players.filter((p) => !p.absent).map((p) => ({ name: p.name, hp: p.hp, san: p.san, items: p.items.length, room: p.room && f && f.rooms[p.room] ? f.rooms[p.room].name : '' })),
      ended: s.ended,
    };
  }

  BR.Engine = { isLost, isHigh, camWatching, goalTargets, stepToward, newGame, act, choicesFor, sceneFor, exprFor, statusChips, goalText, summary, doorsOf, doorState, isDark, count, roomOf, floorOf, partnerHere, present, other, MAX_SLOTS, SAN_LOW, SAN_GLITCH, doorKey };
})(window.BR);
