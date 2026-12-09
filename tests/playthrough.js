// 엔진 자동 진행 테스트: node tests/playthrough.js
// 혼자 모드와 핫시트(2인) 모드로 층 0~2를 끝까지 지나가는지 확인한다.
global.window = global;
global.document = undefined;
require('../js/util.js');
require('../js/data/common.js');
require('../js/data/scenes.js');
require('../js/data/floor0.js');
require('../js/data/floor1.js');
require('../js/data/floor2.js');
require('../js/data/floor3.js');
require('../js/data/floor4.js');
require('../js/data/floor5.js');
require('../js/data/floor6.js');
require('../js/data/floor7.js');
require('../js/data/floor8.js');
require('../js/data/floor9.js');
require('../js/data/floor10.js');
require('../js/data/floors-later.js');
require('../js/engine.js');
const E = BR.Engine;
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error('  ✗', m); } else console.log('  ✓', m); };

function pick(s, pid, key) {
  const ch = E.choicesFor(s, pid);
  const all = [...ch.actions, ...ch.moves];
  // 마주침이 끼어들면 맞는 대처를 고른다
  if (ch.encounter) {
    const enc = E.floorOf(s).encounters[s.encounter.key];
    const good = enc.options.find((o) => (o.correct || o.progress) && (!o.needs || E.count(s.players[pid], o.needs)));
    E.act(s, pid, { type: 'pick', key: 'enc:' + good.id });
    return pick(s, pid, key);
  }
  if (!all.some((c) => c.key === key) && !key.startsWith('panel:')) {
    throw new Error(`없는 선택지 ${key} @${s.players[pid].room}: ${all.map((c) => c.key).join(', ')}`);
  }
  E.act(s, pid, { type: 'pick', key });
}
const run = (s, pid, keys) => keys.forEach((k) => pick(s, pid, k));
const items = (s, pid) => s.players[pid].items.map((i) => i.id + '×' + i.n).join(' ');

console.log('방향·선택지');
{
  const t = E.newGame({ mode: 'solo', names: ['도리'] });
  ok(t.log.some((e) => e.kind === 'goal' && /할 일/.test(e.lines[0])), '층에 들어서면 할 일 안내');
  ok(t.log.some((e) => e.kind === 'goal' && /^목표 · /.test(e.lines[0])), '첫 목표 알림');
  E.act(t, 0, { type: 'pick', key: 'c:note' });
  ok(!E.choicesFor(t, 0).actions.some((a) => a.key === 'c:note'), '한 번 고른 선택지는 사라진다');
  const mv = E.choicesFor(t, 0).moves;
  ok(mv.every((m) => !/왼쪽|오른쪽/.test(m.label)) && mv.some((m) => /냄새|불빛/.test(m.label)), '처음 가는 문은 단서로: ' + mv.map((m) => m.label).join(' / '));
  ok(mv.filter((m) => m.toward).length === 1, '목표 쪽 문 하나 계산 (화면엔 힌트를 눌러야 보임)');
  t.players[0].san = 5; E.act(t, 0, { type: 'pick', key: 'c:rest' }); t.players[0].san = 5;
  ok(!E.choicesFor(t, 0).actions.some((a) => a.key === 'c:rest'), '쉬기는 방문마다 한 번');
}
console.log('혼자 모드');
const s = E.newGame({ mode: 'solo', names: ['도리', '모모'] });
ok(s.players[0].room === 'f0_start', '층 0 시작 방');
ok(E.count(s.players[0], 'almond') === 2 && E.count(s.players[0], 'flashlight') === 1, '아몬드워터 2병, 손전등');
run(s, 0, ['c:note', 'go:f0_wet', 'c:note', 'c:box', 'go:f0_arch', 'c:grope', 'go:f0_wet', 'go:f0_dark', 'c:note', 'go:f0_flicker', 'c:wait',
  'go:f0_doors', 'go:f0_dry', 'c:take', 'go:f0_red', 'c:peel']);
ok(E.count(s.players[0], 'ladder_part') === 4, '사다리 부품 4개: ' + items(s, 0));
ok(E.choicesFor(s, 0).actions.some((a) => a.key === 'a:assemble'), '부품 4개면 어느 방에서나 "맞춘다" 선택지');
E.act(s, 0, { type: 'pick', key: 'a:assemble' });
ok(E.count(s.players[0], 'ladder') === 1, '사다리 조립');
run(s, 0, ['go:f0_dry', 'go:f0_doors', 'go:f0_ladder', 'c:set', 'c:climb']);
ok(E.count(s.players[0], 'key0') === 1, '나무 문 열쇠');
run(s, 0, ['go:f0_pits']);
ok(s.players[0].room === 'f0_pits', '구멍 방 문 열림');
run(s, 0, ['c:step', 'c:breath', 'c:step', 'c:step', 'go:f0_vent', 'c:pry', 'c:enter']);
ok(s.floor === 1 && s.players[0].room === 'f1_entry', '층 1 도착');
ok(Object.keys(s.notes).length === 3, '층 0 쪽지 3장');

run(s, 0, ['c:note', 'go:f1_garA', 'c:count', 'go:f1_garB', 'c:count', 'c:box', 'go:f1_gate', 'c:plate', 'go:f1_garB', 'go:f1_garC', 'c:count', 'c:car41',
  'go:f1_office', 'c:note', 'c:drawer', 'go:f1_garC', 'go:f1_garB', 'go:f1_garA', 'go:f1_entry', 'go:f1_store', 'c:crate', 'c:shelf', 'go:f1_drawing', 'c:note',
  'go:f1_dark', 'c:grope']);
ok(E.count(s.players[0], 'key1') === 4, '철문 열쇠 4개: ' + items(s, 0));
// 어두운 통로에 두 번째로 들어오면 흉내 내는 것
run(s, 0, ['go:f1_garA', 'go:f1_dark']);
ok(s.encounter && s.encounter.key === 'mimic', '스킨스틸러 흉내 이벤트');
E.act(s, 0, { type: 'pick', key: 'enc:who' });
ok(s.encounter && s.encounter.turnsLeft === 2, '혼자: "누구냐고 묻는다"는 턴만 쓴다');
E.act(s, 0, { type: 'pick', key: 'enc:hide' });
ok(!s.encounter, '문 뒤로 숨어 피함');
run(s, 0, ['go:f1_garA', 'go:f1_garB', 'go:f1_gate', 'c:unlock', 'c:again', 'go:f1_elev']);
ok(s.players[0].room === 'f1_elev', '철문 두 번 열고 엘리베이터 홀');
pick(s, 0, 'c:buttons');
ok(s.panel[0] === 'colors', '버튼 패널');
E.act(s, 0, { type: 'pick', key: 'panel:' + JSON.stringify({ red: 3, blue: 2, yellow: 1, white: 4 }) });
ok(s.world.flags.elev_open, '엘리베이터 코드');
run(s, 0, ['c:ride']);
ok(s.floor === 2 && !s.players[1].active && !s.chat.some((c) => c.npc), '층 2 도착, 혼자 (NPC 없음)');

run(s, 0, ['go:f2_west', 'go:f2_roomA', 'c:note', 'go:f2_west', 'go:f2_hub', 'go:f2_north', 'go:f2_roomB', 'c:note', 'go:f2_east', 'c:note', 'go:f2_hub']);
ok(['n2_a', 'n2_b', 'n2_c'].every((n) => s.notes[n]), '층 2 쪽지 3장');
pick(s, 0, 'c:term');
E.act(s, 0, { type: 'pick', key: 'panel:들었어' });
ok(s.world.flags.term_ok, '단말기 암호 "들었어"');
run(s, 0, ['go:f2_east', 'go:f2_gate', 'c:g1', 'go:f2_pipes', 'c:go']);
ok(s.floor === 3 && s.players[0].room === 'f3_pipe', '층 3 도착 (파이프 굴)');
ok(s.encounter && s.encounter.key === 'spider', '들어서자 스마일러 스파이더 추격');
E.act(s, 0, { type: 'pick', key: 'enc:side' });
ok(!s.encounter && s.world.flags.spider_gone, '옆문으로 뛰어들어 벗어남');
s.players[0].hp = 10; s.players[0].san = 10;
run(s, 0, ['go:f3_entry', 'c:note', 'go:f3_panel1', 'c:Mx']);
ok(s.players[0].flash === 'shock', '레버 순서가 틀리면 감전 (표정 감전)');
ok(E.exprFor(s, 0) === 'shock', '감전 표정이 가장 먼저');
run(s, 0, ['c:R', 'c:M', 'c:L']);
ok(s.world.flags.sec1_done, '배전반 1: 오른쪽→가운데→왼쪽 → 게이트 2 열림');
run(s, 0, ['go:f3_gate2', 'go:f3_water', 'c:pipe', 'go:f3_gen']);
ok(s.encounter && s.encounter.key === 'main', '발전기실 하운드');
E.act(s, 0, { type: 'pick', key: 'enc:flash' }); E.act(s, 0, { type: 'pick', key: 'enc:flash' });
ok(s.encounter && s.encounter.prog.flash === 2, '손전등 두 번까지는 버틴다');
E.act(s, 0, { type: 'pick', key: 'enc:flash' });
ok(!s.encounter, '손전등 세 번 → 하운드가 물러남');
s.players[0].hp = 10; s.players[0].san = 10;
run(s, 0, ['c:l2a', 'go:f3_water', 'go:f3_cable', 'c:note', 'go:f3_store', 'c:l2b', 'go:f3_ctrl', 'c:l2c', 'c:note']);
ok(s.world.flags.sec2_done, '구간 2 레버 3개 → 게이트 3');
s.players[0].hp = 10; s.players[0].san = 10;
run(s, 0, ['go:f3_gate3', 'go:f3_den']);
s.players[0].hp = 10; s.players[0].san = 10;
run(s, 0, ['c:l3a', 'go:f3_flood', 'c:rail', 'go:f3_turbine', 'c:l3b', 'go:f3_relay', 'c:l3c']);
s.players[0].hp = 10; s.players[0].san = 10;
ok(s.world.flags.sec3_done, '구간 3 레버 3개 → 게이트 1 열림');
run(s, 0, ['go:f3_entry', 'c:gate1']);
ok(s.floor === 4 && s.players[0].room === 'f4_lobby', '층 4 도착');
// 카메라: 보는 턴에 움직이면 발각
const waitCam = (room) => { while (E.camWatching(s, room)) E.act(s, 0, { type: 'pick', key: 'c:camwait' }); };
run(s, 0, ['c:note', 'go:f4_cubeA']);
if (E.camWatching(s, 'f4_cubeA')) { E.act(s, 0, { type: 'pick', key: 'c:chairs' }); ok(s.world.flags.alarm, '카메라가 볼 때 움직이면 경보'); }
else { E.act(s, 0, { type: 'pick', key: 'c:camwait' }); E.act(s, 0, { type: 'pick', key: 'c:chairs' }); ok(s.world.flags.alarm, '카메라가 볼 때 움직이면 경보'); }
waitCam('f4_cubeA'); if (!s.world.flags.cnt_chair) { run(s, 0, ['c:chairs']); }
waitCam('f4_cubeA'); run(s, 0, ['go:f4_lobby', 'go:f4_meet', 'c:clocks', 'c:note']);
run(s, 0, ['go:f4_copy']); waitCam('f4_copy'); run(s, 0, ['c:note']); waitCam('f4_copy'); run(s, 0, ['go:f4_break', 'c:cups']);
ok(['cnt_chair', 'cnt_clock', 'cnt_cup'].every((k) => s.world.flags[k]), '의자·시계·컵 셈');
run(s, 0, ['go:f4_security', 'c:reset']);
ok(!s.world.flags.alarm, '경비실 리셋 버튼으로 경보 끔');
run(s, 0, ['go:f4_cubeB']); waitCam('f4_cubeB'); run(s, 0, ['c:keypad']);
E.act(s, 0, { type: 'pick', key: 'panel:435' });
ok(s.world.flags.keypad_ok, '키패드 435');
waitCam('f4_cubeB'); run(s, 0, ['go:f4_stairs', 'c:down']);
ok(s.floor === 5 && s.players[0].room === 'f5_lobby', '층 5 도착');
s.players[0].hp = 10; s.players[0].san = 10;
s.players[0].items = s.players[0].items.filter((i) => i.id === 'flashlight' || i.id === 'almond');
run(s, 0, ['c:note', 'go:f5_gallery', 'go:f5_storage', 'c:spray', 'go:f5_gallery', 'go:f5_lobby', 'go:f5_laundry']);
ok(s.encounter && s.encounter.key === 'moths', '세탁실 나방 떼');
E.act(s, 0, { type: 'pick', key: 'enc:spray' });
ok(E.count(s.players[0], 'mothjelly') === 3 && s.world.flags.moths_gone, '살충제로 나방 → 젤리 3');
run(s, 0, ['go:f5_lobby', 'c:vend', 'c:vend', 'c:vend', 'c:keys', 'c:buttons']);
E.act(s, 0, { type: 'pick', key: 'panel:2431' });
ok(s.world.flags.photo_ok && s.world.flags.elev_keys, '열쇠 셋 + 사진 나이순 2431');
s.players[0].hp = 10; s.players[0].san = 10;
run(s, 0, ['go:f5_hall', 'go:f5_r501', 'c:paper', 'go:f5_hall', 'go:f5_hall2', 'c:note', 'c:peel', 'go:f5_r504', 'c:paper', 'go:f5_hall2', 'go:f5_r503', 'c:paper', 'go:f5_hall2', 'go:f5_stair']);
ok(s.world.flags.ceiling_code, '종이 세 장 → 천장 숫자');
run(s, 0, ['c:lock']); E.act(s, 0, { type: 'pick', key: 'panel:739' });
run(s, 0, ['c:down']);
ok(s.floor === 6 && s.players[0].room === 'f6_entry', '층 6 도착');
s.players[0].hp = 10; s.players[0].san = 10;
run(s, 0, ['go:f6_trap1']);
ok(s.players[0].hp === 7 && s.players[0].flash === 'heat', '표시 없는 문 → 증기, 표정 더위');
s.players[0].hp = 10;
run(s, 0, ['go:f6_entry', 'c:note', 'go:f6_hall', 'a:crouch']);
const snd = s.world.sound; run(s, 0, ['go:f6_valve1', 'c:v1']);
ok(s.world.sound <= snd, '웅크리면 밸브 소리가 줄어든다');
run(s, 0, ['go:f6_hall', 'go:f6_boiler', 'c:v2', 'go:f6_valve3', 'c:v3']);
ok(s.world.flags.valves_done, '밸브 셋 → 출구 열림');
run(s, 0, ['go:f6_boiler', 'go:f6_exit', 'c:up']);
ok(s.floor === 7 && s.players[0].room === 'f7_entry', '층 7 도착');
s.players[0].hp = 10; s.players[0].san = 10; s.world.sound = 0;
run(s, 0, ['c:note', 'go:f7_hall', 'go:f7_laugh']);
ok(s.players[0].room === 'f7_entry', '웃음소리 문 → 처음 방으로');
run(s, 0, ['go:f7_balloon', 'c:black']);
ok(E.count(s.players[0], 'key7') === 1, '검은 풍선 → 금색 열쇠');
run(s, 0, ['go:f7_entry', 'go:f7_hall', 'go:f7_dance']);
ok(s.encounter && s.encounter.key === 'main', '댄스홀 파티고어');
E.act(s, 0, { type: 'pick', key: 'enc:table' });
ok(!s.encounter, '탁자 밑으로 숨어 피함');
run(s, 0, ['go:f7_vip', 'c:slide']);
ok(s.floor === 9 && s.players[0].room === 'f9_entry', '층 8 풀룸 도착 (id 9, 이름표 ' + BR.floorLabel(9) + ')');
{
  const step = (k) => pick(s, 0, k); // 마주침이 끼어들면 pick이 맞는 대처를 고른다
  const untilLow = (k) => { let g = 0; while (E.isHigh(s) && g++ < 6) step(k); };
  s.players[0].hp = 10; s.players[0].san = 10; s.world.sound = 0;
  ['c:note', 'go:f9_hall', 'go:f9_lounge', 'c:note', 'go:f9_hall', 'go:f9_lanes'].forEach(step);
  untilLow('c:murky'); step('c:tile');
  ok(s.world.flags.d_lane, '썰물 때 레인 바닥 숫자 3');
  ['go:f9_kiddie', 'c:ducks', 'go:f9_dive'].forEach(step);
  untilLow('c:murky'); step('c:tile');
  ok(s.world.flags.d_kid && s.world.flags.d_dive, '어린이 풀 8 · 다이빙 풀 1');
  ['go:f9_pump', 'c:panel', 'panel:381'].forEach(step);
  ok(s.world.flags.drained && !E.isHigh(s), '펌프 381 → 물이 빠지고 더는 차지 않는다');
  ['go:f9_drain', 'c:down'].forEach(step);
  ok(s.floor === 10 && s.players[0].room === 'f10_entry', '층 9 동굴 도착');
  s.players[0].hp = 10; s.players[0].san = 10; s.world.sound = 0;
  ['c:note', 'go:f10_fork1', 'c:shout', 'go:f10_up'].forEach(step);
  ok(s.players[0].room === 'f10_fork1', '메아리가 바로 오는 구멍은 막다른 곳 → 되돌아 나옴');
  s.world.sound = 0;
  ['go:f10_tunnel', 'go:f10_lake', 'c:note', 'go:f10_tunnel', 'go:f10_fork2', 'c:shout', 'go:f10_practice'].forEach(step);
  ok(s.world.flags.pass1 && s.world.flags.pass2 && s.world.encUsed['10:practice'], '갈림길 둘 통과, 연습장의 흉내 내는 것을 숨어서 넘김');
  ['c:note', 'go:f10_crack', 'c:squeeze'].forEach(step);
}
ok(s.floor === 8 && s.players[0].room === 'f8_entry', '도서관 도착');
s.players[0].hp = 10; s.players[0].san = 10; s.world.sound = 0;
for (const id of Object.keys(s.notes)) { const n = s.notes[id]; n.mark = BR.floors[n.floor].notes[id].truth ? 'trust' : 'doubt'; }
run(s, 0, ['c:note', 'c:clock', 'go:f8_stackA', 'c:tape', 'go:f8_stackB', 'c:tape', 'go:f8_archive', 'c:tape', 'go:f8_reading', 'c:watch', 'c:pc', 'go:f8_arcade', 'c:walk']);
ok(s.ended && s.ended.type === 'ending' && s.ended.kind === 'free', '혼자 · 쪽지 판단이 맞음 → 엔딩 "나감" (' + (s.ended && s.ended.right) + '/' + (s.ended && s.ended.total) + ')');
ok(Object.keys(s.notes).filter((k) => k.startsWith('n3')).length === 3, '층 3 쪽지 3장');
console.log('  상태: 턴', s.turn, '체력', s.players[0].hp, '정신력', s.players[0].san, '소리', s.world.sound);

console.log('분위기 한 줄');
{
  const a = E.newGame({ mode: 'solo', names: ['도리'] });
  for (let i = 0; i < 24; i++) E.act(a, 0, { type: 'pick', key: i % 2 ? 'go:f0_start' : 'go:f0_flicker' });
  const amb = a.log.filter((e) => e.kind === 'ambient').map((e) => e.lines[0]);
  ok(amb.length >= 2 && new Set(amb).size === amb.length, `조용한 턴에 가끔 나오고 겹치지 않는다 (${amb.length}줄)`);
}
console.log('핫시트(2인) 모드');
const h = E.newGame({ mode: 'hotseat', names: ['도리', '모모'] });
ok(h.players[0].room === 'f0_start' && h.players[1].room === 'f0_doors', '서로 다른 방에서 시작');
{
  const call = E.choicesFor(h, 0).actions.find((c) => c.key === 'c:call');
  ok(call && call.label === '모모를 크게 불러 본다', '부르기 선택지는 상대 이름으로: ' + (call && call.label));
  const g = E.newGame({ mode: 'hotseat', names: ['도리', '모모'] });
  E.act(g, 0, { type: 'pick', key: 'c:call' }); E.act(g, 1, { type: 'pick', key: 'c:outlet' });
  ok(g.log.some((e) => e.to === 1 && e.kind === 'event' && /도리 목소리.*떨어진 방 쪽/.test(e.lines[0])), '부르면 상대가 어느 방에서 났는지 듣는다');
}
E.act(h, 0, { type: 'pick', key: 'c:note' });
ok(h.turn === 0, '한 명만 고르면 턴이 넘어가지 않는다');
E.act(h, 1, { type: 'pick', key: 'go:f0_flicker' });
ok(h.turn === 1, '둘 다 고르면 한 턴');
ok(h.log.some((e) => e.to === 1 && e.kind === 'partner' && /^도리 \(다른 방\): /.test(e.lines[0])) && h.log.some((e) => e.to === 0 && e.kind === 'partner' && /^모모/.test(e.lines[0])), '서로 무엇을 골랐는지 로그에 남는다');
E.act(h, 0, { type: 'pick', key: 'go:f0_flicker' });
E.act(h, 1, { type: 'timeout' });
ok(h.players[0].room === 'f0_flicker' && h.players[1].room === 'f0_flicker', '같은 방에서 만남 (상대는 기다림 처리)');
E.act(h, 0, { type: 'give', item: 'almond', n: 1, to: 1 });
ok(E.count(h.players[1], 'almond') === 1 && /건넸다/.test(h.chat[h.chat.length - 1].text), '건네기 + 채팅 한 줄: ' + h.chat[h.chat.length - 1].text);
// 소리 → 박테리아
E.act(h, 0, { type: 'pick', key: 'c:speak' });
E.act(h, 1, { type: 'pick', key: 'c:speak' });
ok(h.encounter && h.encounter.players.length === 2, '소리 2 이상 → 박테리아 마주침 (둘 다)');
E.act(h, 0, { type: 'pick', key: 'enc:run' });
E.act(h, 1, { type: 'pick', key: 'enc:hide' });
ok(!h.encounter && h.players[0].hp === 7, '한 명이 맞게 대처하면 물러난다, 틀린 사람은 체력 -3');
// 쓰러짐과 일으키기
h.players[1].hp = 1;
h.world.sound = 0;
E.act(h, 0, { type: 'pick', key: 'go:f0_start' });
E.act(h, 1, { type: 'pick', key: 'go:f0_start' });
h.players[1].hp = 0;
E.act(h, 0, { type: 'pick', key: 'wait' });
E.act(h, 1, { type: 'pick', key: 'wait' });
ok(h.players[1].down, '체력 0 → 쓰러짐');
const ch = E.choicesFor(h, 0);
ok(ch.actions.some((a) => a.key === 'revive'), '동료가 일으키기 선택지');
E.act(h, 0, { type: 'pick', key: 'revive' });
ok(!h.players[1].down && h.players[1].hp === 3, '아몬드워터 1개로 체력 3 회복');
// 정신력 ≤ 2 → 가짜 선택지
h.players[0].san = 2;
ok(E.choicesFor(h, 0).actions.some((a) => a.fake), '정신력 2 이하 가짜 선택지');
ok(E.exprFor(h, 0) === 'blank', '표정 멍함');

console.log('보안: 엉뚱한 행동은 무시');
{
  const t = E.newGame({ mode: 'coop', names: ['도리', '모모'] });
  const before = JSON.stringify(t);
  E.act(t, 1, { type: 'mark', note: '__proto__', mark: 'trust' });
  ok(({}).mark === undefined, '쪽지 표시로 프로토타입 오염 불가');
  E.act(t, 1, { type: 'pin', room: '__proto__', text: 'x' });
  E.act(t, 1, { type: 'pick', key: 'fake:가짜 글' });
  E.act(t, 1, { type: 'pick', key: 'c:없는선택지' });
  E.act(t, 1, { type: 'give', item: 'constructor', n: 1, to: 0 });
  E.act(t, 1, { type: 'use', item: 'toString' });
  E.act(t, 5, { type: 'chat', text: 'x' });
  ok(JSON.stringify(t) === before, '없는 선택지·물건·방·플레이어 번호는 상태를 바꾸지 않는다');
}
console.log('힌트: 헤맬 때만');
{
  const w = E.newGame({ mode: 'solo', names: ['도리'] });
  ok(!E.isLost(w, 0), '처음엔 힌트 없음');
  const a = w.players[0].room, b = E.choicesFor(w, 0).moves.find((m) => !m.locked).room;
  let lostAt = -1;
  for (let i = 0; i < 14 && lostAt < 0; i++) { E.act(w, 0, { type: 'pick', key: 'go:' + (i % 2 ? a : b) }); if (E.isLost(w, 0)) lostAt = i; }
  ok(lostAt >= 4, `같은 방만 오가면 ${lostAt + 1}번째 이동에 힌트가 나온다`);
  w.world.flags.test_progress = true; E.act(w, 0, { type: 'pick', key: 'go:' + (w.players[0].room === a ? b : a) });
  ok(!E.isLost(w, 0), '새로 알아낸 게 생기면 힌트가 다시 사라진다');
}
console.log(fails ? `실패 ${fails}` : '모두 통과');
process.exit(fails ? 1 : 0);
