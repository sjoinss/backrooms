// 2인 협동 점검: 헤드리스 Chrome 안에 저장소가 분리된 창 두 개를 열고
// 코드 교환(WebRTC) → 시작 → 층 0과 층 1을 같이 지나가 층 2에 도착하는지 본다.
// 사용: node tests/coop-check.mjs [스크린샷 폴더]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(process.argv[2] || path.join(tmpdir(), 'br-coop'));
mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9700 + Math.floor(Math.random() * 100);
const prof = mkdtempSync(path.join(tmpdir(), 'br-prof-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, '--no-first-run', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const URL_ = process.env.BR_URL || pathToFileURL(path.join(ROOT, 'index.html')).href;

async function browserWs() {
  for (let i = 0; i < 50; i++) { try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); return (await r.json()).webSocketDebuggerUrl; } catch (e) { await sleep(200); } }
  throw new Error('chrome 연결 실패');
}
const ws = new WebSocket(await browserWs());
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const wait = new Map(); const errors = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
});
const send = (method, params = {}, sessionId) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });

async function page(name) {
  const ctx = (await send('Target.createBrowserContext')).result.browserContextId;
  const tid = (await send('Target.createTarget', { url: 'about:blank', browserContextId: ctx })).result.targetId;
  const sid = (await send('Target.attachToTarget', { targetId: tid, flatten: true })).result.sessionId;
  await send('Runtime.enable', {}, sid); await send('Page.enable', {}, sid);
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }, sid);
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, sid);
    if (r.result.exceptionDetails) throw new Error(name + ': ' + expr.slice(0, 60) + ' → ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result.result.value;
  };
  const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }, sid); writeFileSync(path.join(OUT, n + '.png'), Buffer.from(r.result.data, 'base64')); };
  await send('Page.navigate', { url: URL_ }, sid); await sleep(800);
  return { ev, shot, name };
}
const until = async (p, expr, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.ev(expr)) return true; await sleep(100); } throw new Error(`${p.name}: 기다림 초과 ${expr}`); };
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error('  ✗', m); } else console.log('  ✓', m); };

const seed = (name, color) => `(() => { const k = document.createElement('canvas'); k.width = k.height = 256; const x = k.getContext('2d'); x.fillStyle = '${color}'; x.fillRect(0,0,256,256); const im = x.getImageData(0, 0, 256, 256); let r = 7; for (let i = 0; i < im.data.length; i++) { r = (r * 1103515245 + 12345) & 0x7fffffff; if (i % 4 !== 3) im.data[i] = r & 255; } x.putImageData(im, 0, 0);
  localStorage.setItem('br.profile.0', JSON.stringify({ name: '${name}', photos: { base: k.toDataURL('image/webp', 0.8) } })); localStorage.setItem('br.settings', JSON.stringify({ stun: '', waitSec: 15 })); location.reload(); return 1; })()`;

const H = await page('host'), G = await page('guest');
await H.ev(seed('도리', '#c9a')); await G.ev(seed('모모', '#9c7')); await sleep(900);

console.log('연결');
await H.ev(`BR.App.show('lobby', { mode: 'coop' }); 1`);
await G.ev(`BR.App.show('lobby', { mode: 'coop' }); BR.App.screens.lobby.tab = 'join'; BR.App.screens.lobby.render(); 1`);
if (process.env.LINK === 'manual') {
  await H.ev(`BR.App.screens.lobby.makeOffer()`);
  const offer = await H.ev(`BR.App.screens.lobby.offer`);
  ok(offer && offer.length > 100, `직접 코드 (${offer.length}자)`);
  await G.ev(`BR.App.screens.lobby.makeAnswer(${JSON.stringify(offer)})`);
  const answer = await G.ev(`BR.App.screens.lobby.answer`);
  ok(answer && answer.length > 100, `답장 코드 (${answer.length}자)`);
  await H.ev(`BR.App.screens.lobby.acceptAnswer(${JSON.stringify(answer)})`);
} else {
  await H.ev(`BR.App.screens.lobby.makeRoom()`);
  const code = await H.ev(`BR.App.screens.lobby.code`);
  ok(/^[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(code), '방 번호: ' + code);
  await H.shot('coop-room-host');
  await G.ev(`BR.App.screens.lobby.joinRoom(${JSON.stringify(code.toLowerCase())})`);
}
await until(H, `!!BR.App.screens.lobby.pending`, 20000);
ok(await H.ev(`BR.App.screens.lobby.pending.name`) === '모모', '방장에게 "모모가 들어오려고 해요"');
ok(await H.ev(`Object.keys(BR.App.screens.lobby.partnerPhotos).length`) === 0, '수락 전에는 사진을 받지 않는다');
ok(await G.ev(`Object.keys(BR.App.screens.lobby.partnerPhotos).length`) === 0, '수락 전에는 방장 사진도 오지 않는다');
await H.shot('coop-knock');
await H.ev(`BR.App.screens.lobby.acceptGuest(); 1`);
await until(H, `!!BR.App.screens.lobby.partner`);
ok(await H.ev(`BR.App.screens.lobby.partner.name`) === '모모', '상대 이름 받음');
ok(await H.ev(`!!BR.App.screens.lobby.partner.photos.base`), '상대 기본 사진 받음 (' + await H.ev(`BR.App.screens.lobby.partner.photos.base.length`) + '자, 16KB 넘는 크기)');
await H.shot('coop-lobby-host');
await H.ev(`[...document.querySelectorAll('#lobby button')].find(b => b.textContent === '시작').click(); 1`);
await until(G, `BR.App.cur === 'play' && !!BR.App.session`);
ok(await G.ev(`BR.App.session.me`) === 1, '들어온 쪽은 2번 플레이어');
ok(await G.ev(`BR.App.session.state.players[1].room`) === 'f0_doors', '서로 다른 방에서 시작');

// 한 턴: 둘이 각자 고르면 진행
const turn = async (hk, gk) => {
  const t0 = await H.ev(`BR.App.session.state.turn`);
  await H.ev(`BR.App.session.dispatch({ type: 'pick', key: ${JSON.stringify(hk)} }); 1`);
  await G.ev(`BR.App.session.dispatch({ type: 'pick', key: ${JSON.stringify(gk)} }); 1`);
  try { await until(G, `BR.App.session.state.turn > ${t0}`); }
  catch (e) {
    console.log('DEBUG', hk, gk, await H.ev(`JSON.stringify({ turn: BR.App.session.state.turn, picks: BR.App.session.state.picks, rooms: BR.App.session.state.players.map(p => p.room), link: BR.App.session.link.status, err: BR.App.session.link.lastErr, conn: !!(BR.App.session.link.conn && BR.App.session.link.conn.open) })`),
      await G.ev(`JSON.stringify({ turn: BR.App.session.state.turn, link: BR.App.session.link.status, size: JSON.stringify(BR.App.session.state).length })`));
    throw e;
  }
};
// 마주침이면 맞는 대처, 아니면 주어진 키
const smart = async (p, pid, key) => p.ev(`(() => { const s = BR.App.session.state; const E = BR.Engine;
  if (s.encounter && s.encounter.players.includes(${pid})) { const enc = E.floorOf(s).encounters[s.encounter.key]; const o = enc.options.find(o => o.correct && (!o.needs || E.count(s.players[${pid}], o.needs))); return 'enc:' + o.id; }
  const ch = E.choicesFor(s, ${pid}); const k = ${JSON.stringify(key)};
  return [...ch.actions, ...ch.moves].some((c) => c.key === k) || k.startsWith('panel:') ? k : 'wait'; })()`);
const step = async (hk, gk) => turn(await smart(H, 0, hk), await smart(G, 1, gk || 'wait'));

console.log('층 0 (같이)');
await step('c:note', 'go:f0_flicker');
await step('go:f0_flicker', 'wait');
ok(await H.ev(`BR.App.session.state.players[1].room`) === 'f0_flicker', '만남');
ok(await G.ev(`/도착했다/.test(BR.App.session.state.chat.map(c => c.text).join())`), '상대 이동이 채팅 시스템 줄로');
await G.ev(`BR.App.session.dispatch({ type: 'chat', text: '여기야' }); 1`);
await until(H, `BR.App.session.state.chat.some(c => c.text === '여기야')`);
ok(true, '채팅 전달');
// 건네기 (같은 방)
await H.ev(`BR.App.session.dispatch({ type: 'give', item: 'almond', n: 1, to: 1 }); 1`);
await until(G, `BR.Engine.count(BR.App.session.state.players[1], 'almond') === 1`);
ok(true, '건네기: 모모가 아몬드워터 받음');
const path0 = ['c:wait', 'go:f0_start', 'go:f0_wet', 'c:note', 'go:f0_arch', 'c:grope', 'go:f0_wet', 'go:f0_dark', 'c:note', 'go:f0_flicker', 'go:f0_doors', 'go:f0_dry', 'c:take', 'go:f0_red', 'c:peel'];
for (const k of path0) await step(k, k.startsWith('go:') ? k : 'wait');
ok(await H.ev(`BR.Engine.count(BR.App.session.state.players[0], 'ladder_part')`) === 4, '부품 4개');
await H.ev(`BR.App.session.dispatch({ type: 'use', item: 'ladder_part' }); 1`);
for (const k of ['go:f0_dry', 'go:f0_doors', 'go:f0_ladder', 'c:set', 'c:climb', 'go:f0_pits']) await step(k, k.startsWith('go:') ? k : 'wait');
for (let i = 0; i < 3; i++) await step('c:step', 'c:step');
for (const k of ['go:f0_vent', 'c:pry', 'c:enter']) await step(k, k.startsWith('go:') ? k : 'wait');
ok(await G.ev(`BR.App.session.state.floor`) === 1, '층 1 도착 (둘 다)');
if (process.env.DEBUG) console.log(await H.ev(`JSON.stringify({ rooms: BR.App.session.state.players.map(p => [p.room, p.hp, p.san, p.down, p.vars, p.flags]), log: BR.App.session.state.log.slice(-14).map(e => e.to + ':' + e.lines.join('/')) }, null, 1)`));
await G.shot('coop-floor1-guest');

console.log('층 1 (같이)');
const path1 = ['c:note', 'go:f1_garA', 'go:f1_garB', 'go:f1_gate', 'c:plate', 'go:f1_garB', 'go:f1_garC', 'c:car41', 'go:f1_office', 'c:drawer', 'go:f1_garC', 'go:f1_garB', 'go:f1_garA',
  'go:f1_entry', 'go:f1_store', 'c:crate', 'go:f1_drawing', 'go:f1_dark', 'c:grope', 'go:f1_garA', 'go:f1_garB', 'go:f1_gate', 'c:unlock', 'c:again', 'go:f1_elev', 'c:buttons'];
for (const k of path1) await step(k, k.startsWith('go:') ? k : 'wait');
ok(await H.ev(`BR.App.session.state.panel[0]`) === 'colors', '버튼 패널');
await step('panel:' + JSON.stringify({ red: 3, blue: 2, yellow: 1, white: 4 }), 'wait');
await step('c:ride', 'wait');
ok(await G.ev(`BR.App.session.state.floor`) === 2, '엘리베이터로 층 2 (둘 다 탑승)');
await H.shot('coop-floor2-host'); await G.shot('coop-floor2-guest');

// 시간 초과 → 기다림
console.log('시간 초과');
await H.ev(`BR.App.settings.waitSec = 5; 1`);
const t0 = await H.ev(`BR.App.session.state.turn`);
await H.ev(`BR.App.session.dispatch({ type: 'pick', key: 'go:f2_west' }); 1`);
await sleep(1200);
await G.shot('coop-waiting-guest');
await until(H, `BR.App.session.state.turn > ${t0}`, 9000);
ok(true, '한 명이 안 고르면 5초 뒤 기다림으로 처리');
ok(await G.ev(`BR.Save.list().length`) === 1 && await H.ev(`BR.Save.list()[0].partnerKey`) === await G.ev(`BR.Save.list()[0].partnerKey`), '양쪽 저장, 같은 partnerKey');

console.log(errors.length ? '페이지 오류:\n' + [...new Set(errors)].join('\n') : '페이지 오류 없음');
console.log(fails ? `실패 ${fails}` : '모두 통과');
ws.close(); chrome.kill();
process.exit(fails || errors.length ? 1 : 0);
