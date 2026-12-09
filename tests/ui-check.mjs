// 헤드리스 Chrome으로 index.html(file://)을 열어 시나리오를 돌리고 스크린샷·오류를 모은다.
// 사용: node tests/ui-check.mjs <출력폴더> [시나리오 이름…]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(process.argv[2] || path.join(tmpdir(), 'br-ui'));
const ONLY = process.argv.slice(3);
mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9300 + Math.floor(Math.random() * 500);
const prof = mkdtempSync(path.join(tmpdir(), 'br-prof-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, '--no-first-run', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect() {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/list`); const l = await r.json(); const pg = l.find((x) => x.type === 'page'); if (pg) return pg.webSocketDebuggerUrl; } catch (e) { /* 아직 */ }
    await sleep(200);
  }
  throw new Error('chrome 연결 실패');
}
const ws = new WebSocket(await connect());
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const wait = new Map(); const errors = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description).join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text + ' ' + (m.params.entry.url || ''));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 80) + ' → ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text)); return r.result.result.value; };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');

async function size(w, h, mobile) { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!mobile }); }
async function shot(name) {
  await sleep(500);
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.result.data, 'base64'));
}
async function overflow() { return ev('document.documentElement.scrollWidth > window.innerWidth + 1 ? document.documentElement.scrollWidth : 0'); }
async function open() {
  await send('Page.navigate', { url: pathToFileURL(path.join(ROOT, 'index.html')).href });
  await sleep(700);
}
// 사진 한 장을 기본 표정으로 넣어 둔다 (canvas로 만든 작은 그림)
const SEED_PHOTOS = `(() => { const mk = (c) => { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0,0,64,64); x.fillStyle = '#000'; x.fillRect(18,22,8,8); x.fillRect(38,22,8,8); x.fillRect(20,42,24,4); return k.toDataURL('image/png'); };
  localStorage.setItem('br.profile.0', JSON.stringify({ name: '도리', photos: { base: mk('#c9a', ), scared: mk('#7ab') } }));
  localStorage.setItem('br.profile.1', JSON.stringify({ name: '모모', photos: { base: mk('#9c7') } })); return 1; })()`;

const results = [];
const scen = {
  async main() {
    for (const [w, h] of [[1280, 720], [390, 844]]) { await size(w, h, w < 500); await open(); await shot(`main-${w}`); results.push(['main', w, await overflow()]); }
  },
  async solo() {
    await size(1280, 720); await open(); await ev(SEED_PHOTOS); await open();
    await ev(`BR.App.show('lobby', { mode: 'solo' })`); await sleep(300);
    await shot('lobby-1280');
    await ev(`[...document.querySelectorAll('#lobby button')].find(b=>b.textContent==='시작').click()`); await sleep(600);
    await shot('play-1280');
    // 몇 번 선택
    for (const k of ['1', '2', '1']) { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k, windowsVirtualKeyCode: 48 + +k }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, windowsVirtualKeyCode: 48 + +k }); await sleep(250); }
    await shot('play-1280-after');
    for (const w of [1440, 1024, 768, 390, 360]) { await size(w, w < 500 ? 844 : 900, w < 500); await sleep(300); await shot(`play-${w}`); results.push(['play', w, await overflow()]); }
    await size(1280, 720);
    await ev(`BR.Notebook.open('map')`); await shot('nb-map');
    await ev(`BR.Notebook.switchTab('notes')`); await shot('nb-notes');
    await ev(`BR.Notebook.itemSel='almond'; BR.Notebook.switchTab('items')`); await shot('nb-items');
    await ev(`BR.Notebook.openPlayers()`); await shot('players');
    await size(860, 700); await ev(`BR.Notebook.open('notes')`); await shot('nb-notes-860'); await ev(`BR.Notebook.openPlayers()`); await shot('players-860'); await ev(`BR.Notebook.close()`);
    await size(390, 844, true); await ev(`BR.Notebook.open('map')`); await shot('nb-map-390'); results.push(['nb', 390, await overflow()]);
    await ev(`BR.Notebook.close()`);
    await size(390, 844, true); await shot('play-solo-390');
    await size(1280, 720); await ev(`BR.Play.leave(); BR.App.show('continue')`); await shot('continue-list');
    // 핫시트 시작
    await ev(`BR.App.show('lobby', { mode: 'coop' }); const L = BR.App.screens.lobby; L.hotseat = true; L.render(); [...document.querySelectorAll('#lobby button')].find(b => b.textContent === '시작').click()`);
    await sleep(400); await shot('hotseat-1');
    await ev(`BR.Play.keyButtons[0].click()`); await sleep(300); await shot('hotseat-2');
    await size(390, 844, true); await sleep(300); await shot('hotseat-390'); await ev(`BR.Play.openSheet()`); await shot('chat-sheet-390'); await ev(`BR.Play.closeSheet()`);
    await ev(`BR.Notebook.openPlayers(0)`); await shot('players-390'); await ev(`BR.Notebook.close()`); await size(1280, 720); await ev(`BR.Notebook.openPlayers(0)`); await shot('players-coop'); await ev(`BR.Notebook.close(); const st = BR.App.session.state; st.picks = {}; st.players[1].room = st.players[0].room; BR.Notebook.itemSel='almond'; BR.Notebook.open('items')`); await ev(`document.querySelector('.idetail .btn.primary').click()`); await shot('give'); results.push(['play', 1280, await overflow()]);
  },
  async danger() {
    // 상태를 직접 만들어 위험·정전·글 깨짐 화면을 본다
    await size(1280, 720); await open(); await ev(SEED_PHOTOS);
    await ev(`(() => { const E = BR.Engine; const s = E.newGame({ mode: 'solo', names: ['도리','모모'] });
      s.players[0].san = 2; s.world.sound = 2; E.act(s, 0, { type:'pick', key:'go:f0_flicker' }); E.act(s, 0, { type:'pick', key:'c:speak' });
      BR.App.startSession({ mode:'solo', role:'local', state: s }); return s.encounter && s.encounter.key; })()`);
    await shot('danger-1280');
    await ev(`(() => { const E = BR.Engine; const s = BR.App.session.state; s.encounter = null; s.floor = 2; s.players[0].room = 'f2_north'; s.players[1].active = true; s.players[1].room='f2_north'; s.floorTurn0 = 0; s.turn = 2; s.players[0].san = 3; BR.Play.built=false; BR.Play.render(); return E.isDark(s); })()`);
    await shot('blackout-1280');
    await ev(`(() => { const s = BR.App.session.state; s.players[0].room='f1_elev'; s.players[1].room='f1_elev'; s.floor=1; s.turn=0; s.panel[0]='colors'; BR.Play.built=false; BR.Play.render(); })()`);
    await shot('panel-colors');
    await ev(`(() => { const s = BR.App.session.state; s.floor=2; s.players[0].room='f2_hub'; s.players[1].room='f2_hub'; s.panel[0]='code'; s.notes.n2_a={floor:2,room:'f2_roomA',mark:'trust',order:1,by:0}; BR.Play.render(); })()`);
    await shot('panel-code');
    await ev(`BR.Notebook.open('notes')`); await shot('nb-notes-underline');
  },
  async newfloors() {
    await size(1280, 720); await open(); await ev(SEED_PHOTOS);
    // 풀룸: 밀물 때 다이빙 풀, 썰물 때 레인
    await ev(`(() => { const E = BR.Engine; const s = E.newGame({ mode: 'solo', names: ['도리','모모'] });
      s.floor = 9; s.floorTurn0 = s.turn - 3; s.players[0].room = 'f9_lanes'; s.world.visited.f9_lanes = true;
      BR.App.startSession({ mode:'solo', role:'local', state: s }); BR.App.session.changed(); return E.isHigh(s); })()`);
    await shot('f9-high');
    await ev(`(() => { const s = BR.App.session.state; s.floorTurn0 = s.turn; BR.App.session.changed(); })()`); await shot('f9-low');
    await ev(`(() => { const E = BR.Engine; const s = BR.App.session.state; s.floor = 10; s.players[0].room = 'f10_fork2'; s.world.visited = { f10_entry: true, f10_fork1: true, f10_tunnel: true, f10_fork2: true }; BR.App.session.changed(); })()`);
    await shot('f10-fork');
  },
  async floor3() {
    await size(1280, 720); await open(); await ev(SEED_PHOTOS);
    await ev(`(() => { const E = BR.Engine; const s = E.newGame({ mode: 'solo', names: ['도리','모모'] });
      s.floor = 3; s.world.flags.spider_gone = true; s.world.flags.sec1_done = true; s.players[0].room = 'f3_water'; s.players[0].flags.w2 = true; s.players[0].items.push({ id: 'flashlight', n: 1 });
      BR.App.startSession({ mode:'solo', role:'local', state: s }); E.act(s, 0, { type: 'pick', key: 'go:f3_gen' }); BR.App.session.changed(); return s.encounter && s.encounter.key; })()`);
    await shot('f3-hound');
    await ev(`BR.App.session.dispatch({ type: 'pick', key: 'enc:flash' })`); await shot('f3-hound-flash');
    await ev(`(() => { const s = BR.App.session.state; s.encounter = null; s.players[0].room = 'f3_panel1'; BR.App.session.changed(); })()`); await shot('f3-panel');
    await size(390, 844, true); await ev(`(() => { const s = BR.App.session.state; s.players[0].room = 'f3_pipe'; s.world.flags.spider_gone = false; s.world.encUsed = {}; BR.Engine.act(s, 0, { type: 'pick', key: 'c:listen' }); BR.App.session.changed(); })()`); await shot('f3-spider-390');
  },
  async screens() {
    await size(1280, 720); await open(); await ev(SEED_PHOTOS);
    await ev(`BR.App.show('continue')`); await shot('continue-empty');
    await ev(`BR.App.show('settings')`); await shot('settings');
    await ev(`BR.App.show('lobby', { mode: 'coop' })`); await shot('lobby-coop');
    await ev(`BR.App.show('expressions', { pid: 0 })`); await shot('expressions');
    await size(390, 844, true); await ev(`BR.App.show('lobby', { mode: 'coop' })`); await shot('lobby-coop-390'); results.push(['lobby', 390, await overflow()]);
    await ev(`BR.App.show('expressions', { pid: 0 })`); results.push(['expr', 390, await overflow()]);
  },
};

for (const [name, fn] of Object.entries(scen)) {
  if (ONLY.length && !ONLY.includes(name)) continue;
  try { await fn(); console.log('ok', name); } catch (e) { console.log('FAIL', name, e.message); errors.push(e.message); }
}
for (const [what, w, of] of results) if (of) console.log(`가로 넘침: ${what} @${w}px → ${of}px`);
console.log(errors.length ? '오류:\n' + [...new Set(errors)].join('\n') : '오류 없음');
ws.close(); chrome.kill();
