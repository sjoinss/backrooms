// 층 4 — 폐업 사무실. 엔티티 없음. 천장 카메라가 두 턴에 한 번 이쪽을 본다(보는 동안 움직이면 발각 → 출구 잠김 → 경비실 리셋).
// 비상계단 키패드 = 의자·시계·컵 수 (4·3·5). 위협이 없다고 방심시키는 층.
(function (BR) {
  'use strict';
  const camwait = { id: 'camwait', label: '카메라가 돌아갈 때까지 가만히 있는다', repeat: true, text: ['책상 그림자에 몸을 붙이고 숨을 참는다. 카메라 모터 소리가 위잉 하고 지나간다.'] };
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
    terminalText: ['삑. 키패드에 초록 불이 들어왔다. 철문 안에서 걸쇠 빠지는 소리가 난다.'],
    terminalSys: '비상계단 키패드가 풀렸다.',
    brief: ['할 일: 비상계단 키패드 숫자 세 개를 알아낸다. 사무실 여기저기 있는 의자, 시계, 컵을 센다.', '천장 카메라가 이쪽을 보고 있을 땐 움직이지 않는다.'],
    goals: [
      { text: '의자·시계·컵 세기', done: { flag: ['cnt_chair', 'cnt_clock', 'cnt_cup'] },
        at: [{ room: 'f4_cubeA', if: { noFlag: 'cnt_chair' } }, { room: 'f4_meet', if: { noFlag: 'cnt_clock' } }, { room: 'f4_break', if: { noFlag: 'cnt_cup' } }] },
      { text: '경보 끄기 (경비실 버튼)', done: { noFlag: 'alarm' }, at: ['f4_security'] },
      { text: '비상계단 키패드에 숫자 넣기', done: { flag: 'keypad_ok' }, at: ['f4_stairs'] },
      { text: '비상계단으로 내려가기', done: { flag: 'never' }, at: ['f4_stairs'] },
    ],
    ambient: [
      '어느 책상에선가 전화가 한 번 울리다 끊겼다.',
      '칸막이에 포스트잇이 붙어 있다. "월요일까지." 무슨 월요일인지는 안 써 있다.',
      '정수기가 혼자 꾸르륵 소리를 냈다.',
      '프린터 대기 불빛이 깜박인다. 대기 중인 문서 1건.',
      '키보드 하나에 먼지가 하나도 없다. 다른 건 다 뽀얗게 쌓였는데.',
      '천장 카메라 모터가 돌아가는 소리가 이젠 숨소리처럼 들린다.',
    ],
    notes: {
      n4_1: { text: ['카메라는 숨 두 번에 한 번 고개 돌려. 이쪽 볼 땐 그냥 서 있어.'], paper: '볼펜으로 급하게 썼다. 귀퉁이가 세모로 접혀 있다.', truth: true },
      n4_2: { text: ['의자, 시계, 컵. 그 순서야.'], paper: '볼펜. 숫자 칸을 비워 두고 밑줄만 세 개 그어 놨다. 귀퉁이가 세모로 접혀 있다.', truth: true },
      n4_3: { text: ['여긴 아무것도 없어. 천천히 둘러봐도 돼.'], paper: '연필. 끝에 서명처럼 "ㄷ"이라고 적었다. 도리는 쪽지에 서명 같은 거 안 한다. 귀퉁이는 반듯하다.', truth: false },
    },
    encounters: {},
    rooms: {
      f4_lobby: {
        sense: '카펫이 깔린 로비로 간다',
        name: '사무실 로비', pos: [1, 2], scene: 'f4_hall', light: 'lit', safe: true,
        doors: [{ to: 'f4_cubeA' }, { to: 'f4_meet' }],
        textFirst: ['한참 내려오니 회색 카펫이 깔린 사무실이 나왔다. 칸막이가 끝도 없다.', '책상마다 전화기가 있다. 하나도 안 울린다. 그게 더 이상하다.'],
        text: ['안내 데스크에 방명록이 펼쳐져 있다. 마지막 칸 글씨가 눈에 익다.'],
        textIf: [{ if: { noNote: 'n4_3' }, text: ['방명록 사이에 종이가 끼워져 있다.'] }],
        choices: [
          { id: 'note', label: '방명록 사이의 종이를 뺀다', if: { noNote: 'n4_3' }, effects: [{ note: 'n4_3' }], text: ['연필 글씨. 끝에 서명처럼 "ㄷ" 한 글자를 적어 놨다.', '도리는 쪽지에 서명 같은 걸 한 적이 없다.'] },
          { id: 'book', label: '방명록 마지막 줄을 읽는다', effects: [{ san: -1 }], text: ['"도리, 모모. 또 옴." 날짜 칸은 비어 있다.', '그 위 줄도, 그 위 줄도 같은 이름이다.'] },
          { id: 'rest', label: '데스크 뒤에 앉아 쉰다', if: { sanLt: 10 }, perVisit: true, effects: [{ san: 1 }], text: ['의자가 푹신하다. 여기 와서 처음 앉아 보는 제대로 된 의자다.'] },
        ],
      },
      f4_cubeA: {
        sense: '칸막이가 줄지어 선 쪽으로 간다',
        name: '칸막이 사무실', pos: [2, 2], scene: 'f4_office', light: 'lit', camera: { phase: 0 },
        doors: [{ to: 'f4_lobby' }, { to: 'f4_cubeB' }, { to: 'f4_copy' }],
        text: ['칸막이마다 꺼진 모니터가 있다. 천장 구석에 동그란 카메라가 달려 있다.'],
        textIf: [{ if: { flag: 'cnt_chair' }, text: ['의자는 넷이었다.'] }],
        choices: [
          { id: 'chairs', label: '바퀴 달린 의자를 센다', if: { noFlag: 'cnt_chair' }, effects: [{ flag: 'cnt_chair' }], text: ['하나, 둘, 셋, 넷. 칸은 다섯인데 한 칸만 의자가 없다. 바닥에 바퀴 자국만 있다.'] },
          camwait,
        ],
      },
      f4_cubeB: {
        sense: '모니터 불빛이 새어 나오는 쪽으로 간다',
        name: '안쪽 칸막이', pos: [3, 2], scene: 'f4_office', light: 'dim', camera: { phase: 1 },
        doors: [{ to: 'f4_cubeA' }, { to: 'f4_security' }, { to: 'f4_stairs', state: 'locked', needs: { flag: 'keypad_ok', noFlag: 'alarm' }, lockedText: '비상계단 철문이 잠겨 있다. 옆에 숫자 키패드가 있다.' }],
        text: ['모니터 하나만 켜져 있다. 화면에 똑같은 복도가 계속 이어진다.', '구석에 초록색 "비상계단" 표시와 철문이 있다.'],
        textIf: [{ if: { flag: 'alarm' }, text: ['철문 위 경광등이 빨갛게 돌고 있다.'] }],
        choices: [
          { id: 'screen', label: '켜진 모니터를 들여다본다', effects: [{ san: -1 }], text: ['화면 속 복도 끝에 칸막이 사무실이 있다. 그 안에 누가 서서 모니터를 들여다보고 있다.', '옷이 지금 입은 거랑 같다.'] },
          { id: 'keypad', label: '비상계단 키패드를 누른다', if: { noFlag: 'keypad_ok' }, repeat: true, effects: [{ panel: 'code' }] },
          camwait,
        ],
      },
      f4_meet: {
        sense: '유리문 달린 방으로 간다',
        name: '회의실', pos: [1, 1], scene: 'f4_hall', light: 'dim',
        doors: [{ to: 'f4_lobby' }, { to: 'f4_copy' }],
        text: ['긴 탁자랑 화이트보드가 있다. 보드에 지우다 만 글씨가 남아 있다.'],
        textIf: [{ if: { flag: 'cnt_clock' }, text: ['시계는 셋이었다. 셋 다 시각이 달랐다.'] }, { if: { noNote: 'n4_2' }, text: ['화이트보드 받침에 종이가 끼워져 있다.'] }],
        choices: [
          { id: 'clocks', label: '시계를 센다', if: { noFlag: 'cnt_clock' }, effects: [{ flag: 'cnt_clock' }], text: ['벽에 하나, 탁자 위에 하나, 문 위에 하나. 셋.', '세 개가 다 다른 시각이다. 초침 도는 방향도 하나는 반대다.'] },
          { id: 'note', label: '화이트보드 받침의 종이를 뺀다', if: { noNote: 'n4_2' }, effects: [{ note: 'n4_2' }], text: ['도리 글씨다. 볼펜, 세모로 접은 귀퉁이. 이제는 보자마자 안다.'] },
          { id: 'board', label: '지우다 만 글씨를 읽는다', text: ['"…번째. 이번엔 꼭 같이…" 나머지는 지워졌다. 지우개 자국이 손바닥 모양이다.'] },
        ],
      },
      f4_copy: {
        sense: '토너 냄새가 나는 문을 연다',
        name: '복사실', pos: [2, 1], scene: 'f4_hall', light: 'lit', camera: { phase: 1 },
        doors: [{ to: 'f4_meet' }, { to: 'f4_cubeA' }, { to: 'f4_break' }],
        text: ['복사기가 혼자 돌아가면서 종이를 뱉어 낸다. 받침대에 수북하게 쌓였다.'],
        textIf: [{ if: { noNote: 'n4_1' }, text: ['복사기 옆 게시판에 종이가 꽂혀 있다.'] }],
        choices: [
          { id: 'note', label: '게시판의 종이를 뺀다', if: { noNote: 'n4_1' }, effects: [{ note: 'n4_1' }], text: ['볼펜으로 휘갈겼다. 그래도 귀퉁이는 세모로 접었다.'] },
          { id: 'paper', label: '복사된 종이를 한 장 집어 본다', effects: [{ san: -1 }], text: ['흐릿한 흑백 사진이다. 노란 복도를 걸어가는 두 사람의 뒷모습.', '종이가 아직 따뜻하다. 다음 장도, 그다음 장도 같은 사진이다.'] },
          camwait,
        ],
      },
      f4_break: {
        sense: '커피 냄새가 희미하게 나는 쪽으로 간다',
        name: '탕비실', pos: [3, 1], scene: 'f4_hall', light: 'lit', safe: true,
        doors: [{ to: 'f4_copy' }, { to: 'f4_security' }],
        text: ['개수대랑 작은 냉장고가 있다. 선반에 머그컵이 줄지어 놓여 있다.'],
        textIf: [{ if: { flag: 'cnt_cup' }, text: ['컵은 다섯이었다.'] }],
        choices: [
          { id: 'cups', label: '머그컵을 센다', if: { noFlag: 'cnt_cup' }, effects: [{ flag: 'cnt_cup' }], text: ['다섯 개. 그중 두 개에 네임펜으로 이름이 적혀 있다. 도리, 모모.', '모모 컵 바닥에 커피 자국이 말라붙어 있다.'] },
          { id: 'fridge', label: '냉장고를 열어 본다', effects: [{ give: 'almond' }], text: ['텅 빈 냉장고에 아몬드워터 한 병만 있다. 아주 차갑다.'] },
          { id: 'rest', label: '개수대에 기대 숨을 고른다', if: { sanLt: 10 }, perVisit: true, effects: [{ san: 1 }], text: ['수도꼭지에서 물이 똑똑 떨어진다. 그 소리를 세면서 숨을 맞췄다.'] },
        ],
      },
      f4_security: {
        sense: '모니터 여러 대가 웅웅거리는 방으로 간다',
        name: '경비실', pos: [4, 2], scene: 'f4_security', light: 'dim',
        doors: [{ to: 'f4_break' }, { to: 'f4_cubeB' }],
        text: ['작은 모니터들이 사무실 곳곳을 비추고 있다. 화면마다 빈 의자.', '책상 위에 주먹만 한 빨간 버튼이 있다.'],
        textIf: [{ if: { flag: 'alarm' }, text: ['경보등이 빙글빙글 돌고 있다.'] }],
        choices: [
          { id: 'reset', label: '빨간 버튼을 누른다', if: { flag: 'alarm' }, repeat: true, effects: [{ unflag: 'alarm' }, { expr: 'joy' }, { sys: '경보가 꺼졌다. 비상계단 잠금이 풀렸다.' }], text: ['딸깍. 경보등이 멈췄다. 멀리서 철컥, 잠금 풀리는 소리.'] },
          { id: 'watch', label: '모니터를 하나씩 훑어본다', effects: [{ san: -1 }], text: ['한 화면에서 칸막이 사이로 뭔가 지나갔다. 다시 봤을 땐 아무것도 없었다.', '그 화면 구석 시각 표시가 거꾸로 가고 있다.'] },
        ],
      },
      f4_stairs: {
        sense: '비상계단으로 간다',
        name: '비상계단', pos: [4, 3], scene: 'f4_stairs', light: 'dim', safe: true,
        doors: [{ to: 'f4_cubeB' }],
        text: ['초록 비상구 불빛 아래로 계단이 이어진다. 아래에서 오래된 호텔 카펫 냄새가 올라온다. 방향제랑 곰팡이가 섞인 냄새.'],
        choices: [
          { id: 'down', label: '계단을 내려간다', effects: [{ floor: 5 }], text: ['한 층, 또 한 층. 층수 표시가 다 지워져 있다. 몇 층을 내려왔는지 세다가 놓쳤다.'] },
        ],
      },
    },
  };
})(window.BR);
