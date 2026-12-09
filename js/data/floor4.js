// 층 4 — 폐업 사무실. 엔티티 없음. 천장 카메라가 두 턴에 한 번 이쪽을 본다(보는 동안 움직이면 발각 → 출구 잠김 → 경비실 리셋).
// 비상계단 키패드 = 의자·시계·컵 수 (4·3·5). 위협이 없다고 방심시키는 층.
(function (BR) {
  'use strict';
  const camwait = { id: 'camwait', label: '카메라가 돌아갈 때까지 가만히 있는다', repeat: true, text: ['숨을 죽이고 책상 그림자에 붙어 선다.'] };
  BR.floors[4] = {
    id: 4,
    name: '폐업 사무실',
    title: '층 4 · 폐업 사무실',
    entity: null,
    start: { solo: 'f4_lobby', coop: ['f4_lobby', 'f4_lobby'] },
    mapSize: [4, 3],
    exitTo: 5,
    terminalCode: '435',
    terminalFlag: 'keypad_ok',
    terminalText: ['삑. 키패드에 초록 불이 들어온다. 철문 자물쇠가 풀린다.'],
    terminalSys: '비상계단 키패드가 풀렸다.',
    brief: ['할 일: 비상계단 키패드의 숫자 세 개를 찾는다. 사무실 곳곳의 의자, 시계, 컵을 센다.', '천장 카메라가 이쪽을 보는 동안에는 움직이지 말 것.'],
    goals: [
      { text: '의자·시계·컵 세기', done: { flag: ['cnt_chair', 'cnt_clock', 'cnt_cup'] },
        at: [{ room: 'f4_cubeA', if: { noFlag: 'cnt_chair' } }, { room: 'f4_meet', if: { noFlag: 'cnt_clock' } }, { room: 'f4_break', if: { noFlag: 'cnt_cup' } }] },
      { text: '들킨 경보 끄기 (경비실 버튼)', done: { noFlag: 'alarm' }, at: ['f4_security'] },
      { text: '비상계단 키패드에 숫자 넣기', done: { flag: 'keypad_ok' }, at: ['f4_stairs'] },
      { text: '비상계단으로 내려가기', done: { flag: 'never' }, at: ['f4_stairs'] },
    ],
    notes: {
      n4_1: { text: ['카메라는 숨을 두 번 쉴 때마다 고개를 돌린다. 볼 때는 서 있어라.'], truth: true },
      n4_2: { text: ['의자, 시계, 컵. 그 순서다.'], truth: true },
      n4_3: { text: ['여기엔 아무것도 없다. 천천히 둘러봐도 된다.'], truth: false },
    },
    encounters: {},
    rooms: {
      f4_lobby: {
        sense: '카펫이 깔린 로비로 간다',
        name: '사무실 로비', pos: [1, 2], scene: 'f4_hall', light: 'lit', safe: true,
        doors: [{ to: 'f4_cubeA' }, { to: 'f4_meet' }],
        textFirst: ['계단을 한참 내려오자 회색 카펫과 칸막이가 나타난다.', '전화기가 줄지어 있다. 아무도 받지 않는다.'],
        text: ['안내 데스크 위에 먼지 앉은 방명록. 마지막 이름 칸에 낯익은 글씨.'],
        textIf: [{ if: { noNote: 'n4_3' }, text: ['방명록 사이에 쪽지가 끼워져 있다.'] }],
        choices: [
          { id: 'note', label: '방명록의 쪽지를 뺀다', if: { noNote: 'n4_3' }, effects: [{ note: 'n4_3' }], text: ['쪽지 끝에 서명처럼 "ㄷ" 한 글자.'] },
          { id: 'book', label: '방명록 마지막 줄을 읽는다', effects: [{ san: -1 }], text: ['"도리, 모모. 다시 옴." 날짜 칸은 비어 있다.'] },
          { id: 'rest', label: '데스크 뒤에 앉아 숨을 고른다', if: { sanLt: 10 }, perVisit: true, effects: [{ san: 1 }], text: ['형광등이 일정하다. 이상할 만큼 조용하다.'] },
        ],
      },
      f4_cubeA: {
        sense: '칸막이가 늘어선 쪽으로 간다',
        name: '칸막이 사무실', pos: [2, 2], scene: 'f4_office', light: 'lit', camera: { phase: 0 },
        doors: [{ to: 'f4_lobby' }, { to: 'f4_cubeB' }, { to: 'f4_copy' }],
        text: ['칸막이마다 꺼진 모니터. 천장 모서리에 카메라가 달려 있다.'],
        textIf: [{ if: { flag: 'cnt_chair' }, text: ['의자는 모두 넷이었다.'] }],
        choices: [
          { id: 'chairs', label: '바퀴 달린 의자를 센다', if: { noFlag: 'cnt_chair' }, effects: [{ flag: 'cnt_chair' }], text: ['하나, 둘, 셋… 넷. 한 칸만 의자가 없다.'] },
          camwait,
        ],
      },
      f4_cubeB: {
        sense: '모니터 불빛이 새는 쪽으로 간다',
        name: '안쪽 칸막이', pos: [3, 2], scene: 'f4_office', light: 'dim', camera: { phase: 1 },
        doors: [{ to: 'f4_cubeA' }, { to: 'f4_security' }, { to: 'f4_stairs', state: 'locked', needs: { flag: 'keypad_ok', noFlag: 'alarm' }, lockedText: '비상계단 문이 잠겨 있다. 옆에 숫자 키패드.' }],
        text: ['모니터 하나만 켜져 있다. 화면에 같은 복도가 끝없이 이어진다.', '구석에 "비상계단" 표시와 철문.'],
        textIf: [{ if: { flag: 'alarm' }, text: ['철문 위 경광등이 붉게 돈다.'] }],
        choices: [
          { id: 'screen', label: '켜진 모니터를 들여다본다', effects: [{ san: -1 }], text: ['화면 속 복도 끝에 칸막이 사무실이 보인다. 그 안에 내가 서 있다.'] },
          { id: 'keypad', label: '비상계단 키패드를 누른다', if: { noFlag: 'keypad_ok' }, repeat: true, effects: [{ panel: 'code' }] },
          camwait,
        ],
      },
      f4_meet: {
        sense: '유리문이 달린 방으로 간다',
        name: '회의실', pos: [1, 1], scene: 'f4_hall', light: 'dim',
        doors: [{ to: 'f4_lobby' }, { to: 'f4_copy' }],
        text: ['긴 탁자와 화이트보드. 보드에 지워지다 만 글씨.'],
        textIf: [{ if: { flag: 'cnt_clock' }, text: ['시계는 셋이었다. 모두 다른 시각.'] }, { if: { noNote: 'n4_2' }, text: ['화이트보드 받침에 쪽지가 끼워져 있다.'] }],
        choices: [
          { id: 'clocks', label: '벽시계를 센다', if: { noFlag: 'cnt_clock' }, effects: [{ flag: 'cnt_clock' }], text: ['벽에 하나, 탁자 위에 하나, 문 위에 하나. 셋.', '세 시계가 모두 다른 시각을 가리킨다.'] },
          { id: 'note', label: '화이트보드의 쪽지를 뺀다', if: { noNote: 'n4_2' }, effects: [{ note: 'n4_2' }], text: ['도리의 글씨다. 이제 의심할 것도 없다.'] },
          { id: 'board', label: '지워지다 만 글씨를 읽는다', text: ['"…번째. 이번엔 꼭…" 나머지는 지워졌다.'] },
        ],
      },
      f4_copy: {
        sense: '토너 냄새가 나는 문을 연다',
        name: '복사실', pos: [2, 1], scene: 'f4_hall', light: 'lit', camera: { phase: 1 },
        doors: [{ to: 'f4_meet' }, { to: 'f4_cubeA' }, { to: 'f4_break' }],
        text: ['복사기가 혼자 종이를 뱉어 낸다. 모두 같은 사진이다.'],
        textIf: [{ if: { noNote: 'n4_1' }, text: ['복사기 옆 게시판에 쪽지가 꽂혀 있다.'] }],
        choices: [
          { id: 'note', label: '게시판의 쪽지를 뺀다', if: { noNote: 'n4_1' }, effects: [{ note: 'n4_1' }], text: ['급하게 쓴 글씨.'] },
          { id: 'paper', label: '나온 종이를 본다', effects: [{ san: -1 }], text: ['흐릿한 사진. 노란 복도에 두 사람의 뒷모습.'] },
          camwait,
        ],
      },
      f4_break: {
        sense: '커피 냄새가 희미한 쪽으로 간다',
        name: '탕비실', pos: [3, 1], scene: 'f4_hall', light: 'lit', safe: true,
        doors: [{ to: 'f4_copy' }, { to: 'f4_security' }],
        text: ['개수대와 작은 냉장고. 선반에 머그컵이 줄지어 있다.'],
        textIf: [{ if: { flag: 'cnt_cup' }, text: ['컵은 다섯이었다.'] }],
        choices: [
          { id: 'cups', label: '머그컵을 센다', if: { noFlag: 'cnt_cup' }, effects: [{ flag: 'cnt_cup' }], text: ['다섯. 두 개에 이름이 적혀 있다. 도리, 모모.'] },
          { id: 'fridge', label: '냉장고를 연다', effects: [{ give: 'almond' }], text: ['아몬드워터 한 병이 차갑다.'] },
          { id: 'rest', label: '개수대에 기대 숨을 고른다', if: { sanLt: 10 }, perVisit: true, effects: [{ san: 1 }], text: ['물방울 떨어지는 소리를 센다.'] },
        ],
      },
      f4_security: {
        sense: '모니터 여러 대가 웅웅거리는 방으로 간다',
        name: '경비실', pos: [4, 2], scene: 'f4_security', light: 'dim',
        doors: [{ to: 'f4_break' }, { to: 'f4_cubeB' }],
        text: ['작은 모니터들이 사무실 곳곳을 비춘다. 화면마다 빈 의자.', '책상 위에 커다란 빨간 버튼.'],
        textIf: [{ if: { flag: 'alarm' }, text: ['경보등이 돌고 있다.'] }],
        choices: [
          { id: 'reset', label: '빨간 리셋 버튼을 누른다', if: { flag: 'alarm' }, repeat: true, effects: [{ unflag: 'alarm' }, { expr: 'joy' }, { sys: '경보가 꺼졌다. 출구 잠금이 풀렸다.' }], text: ['딸깍. 경보등이 멈춘다. 멀리서 잠금이 풀리는 소리.'] },
          { id: 'watch', label: '모니터를 훑어본다', effects: [{ san: -1 }], text: ['한 화면 속 칸막이 사이로 무언가 지나간다. 다시 보니 아무것도 없다.'] },
        ],
      },
      f4_stairs: {
        sense: '비상계단으로 간다',
        name: '비상계단', pos: [4, 3], scene: 'f4_stairs', light: 'dim', safe: true,
        doors: [{ to: 'f4_cubeB' }],
        text: ['초록 비상구 불빛. 계단이 아래로 이어진다. 아래에서 뜨거운 공기가 올라온다.'],
        choices: [
          { id: 'down', label: '계단을 내려간다', effects: [{ floor: 5 }], text: ['한 층, 또 한 층. 공기가 점점 뜨거워진다.'] },
        ],
      },
    },
  };
})(window.BR);
