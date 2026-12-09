// 층 2 — 정전의 층. 켜짐 2턴 → 꺼짐 1턴. 꺼짐 턴에는 문이 2개인 방(안전)만 불이 켜져 있다.
// 단말기 암호: 쪽지 A·B·C의 밑줄 글자 → "들었어"
(function (BR) {
  'use strict';
  BR.floors[2] = {
    id: 2,
    name: '정전의 층',
    title: '층 2 · 정전의 층',
    entity: 'smiler',
    start: { solo: 'f2_hub', coop: ['f2_hub', 'f2_hub'] },
    mapSize: [5, 3],
    exitTo: 3,
    blackout: { on: 2, off: 1 },
    terminalCode: '들었어',
    brief: ['할 일: 쪽지 세 장에서 밑줄 친 글자를 모아 허브 단말기에 넣고, 게이트를 열어 파이프 복도로 나간다.', '불이 꺼지는 동안에는 문이 두 개인 방에 있어야 안전하다.'],
    goals: [
      { text: '밑줄 쪽지 모으기 ({notes}/3)', done: { any: [{ note: ['n2_a', 'n2_b', 'n2_c'] }, { flag: 'term_ok' }] },
        at: [{ room: 'f2_roomA', if: { noNote: 'n2_a' } }, { room: 'f2_roomB', if: { noNote: 'n2_b' } }, { room: 'f2_east', if: { noNote: 'n2_c' } }] },
      { text: '허브 단말기에 세 글자 넣기', done: { flag: 'term_ok' }, at: ['f2_hub'] },
      { text: '게이트 1 열기', done: { flag: 'gate1_open' }, at: ['f2_gate'] },
      { text: '파이프 복도로 나가기', done: { flag: 'never' }, at: ['f2_pipes'] },
    ],
    notes: {
      n2_a: { text: ['불이 꺼지면 아무도 ', { u: '들' }, '리지 않게 해라.'], truth: true },
      n2_b: { text: ['그것은 빛을 따라 ', { u: '었' }, '다.'], truth: true },
      n2_c: { text: ['나는 네 목소리를 알 ', { u: '어' }, '.'], truth: false },
    },
    encounters: {
      main: {
        entity: 'smiler', scene: 'f2_smiler', sceneLow: 'f2_smiler_many', trigger: { soundGte: 3 },
        text: ['어둠 속에 흰 점 두 개가 떠 있다.', '그 아래로 이빨이 한 줄, 천천히 벌어진다.'],
        options: [
          { id: 'run', label: '등을 돌려 달린다', wrong: { hp: -3 }, text: ['등 뒤에서 웃음이 따라붙는다. 무언가가 발목을 낚아챈다.'] },
          { id: 'back', label: '시선을 맞춘 채 천천히 물러난다', correct: true },
          { id: 'throw', label: '손전등을 멀리 던져 유인한다', needs: 'flashlight', correct: true, effects: [{ take: 'flashlight' }], text: ['빛이 굴러간다. 흰 점들이 빛을 따라 돌아선다.'] },
          { id: 'close', label: '눈을 감고 지나간다', wrong: { san: -3 }, text: ['눈꺼풀 안쪽에도 웃음이 보인다.'] },
        ],
        success: ['눈을 떼지 않고 한 걸음씩 물러난다.', '흰 점이 어둠 속으로 가라앉는다.'],
        timeout: ['이빨이 가까워진다. 숨이 닿는다.'],
      },
    },
    rooms: {
      f2_hub: {
        sense: '기계 소리가 큰 쪽으로 간다',
        name: '허브', pos: [3, 2], scene: 'f2_hub', light: 'lit', safe: true, emergency: true,
        doors: [{ to: 'f2_west' }, { to: 'f2_north' }, { to: 'f2_east' }, { to: 'f2_south' }],
        textFirst: ['엘리베이터 문이 열리자 기계 소리가 밀려든다.', '형광등이 일정한 간격으로 꺼졌다 켜진다.'],
        text: ['방 한가운데 단말기가 있다. 화면에 커서가 깜박인다. 글자 세 칸.'],
        textIf: [{ if: { flag: 'term_ok' }, text: ['단말기 화면: "게이트 1".'] }],
        choices: [
          { id: 'term', label: '단말기에 글자를 입력한다', repeat: true, if: { noFlag: 'term_ok' }, effects: [{ panel: 'code' }] },
          { id: 'rest', label: '불빛 아래 숨을 고른다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['기계 소리 사이로 숨을 센다. 하나, 둘, 셋.'] },
        ],
      },
      f2_west: {
        sense: '스프레이 냄새가 나는 복도로 간다',
        name: '서쪽 복도', pos: [2, 2], scene: 'f2_hall', light: 'lit', emergency: true,
        doors: [{ to: 'f2_hub' }, { to: 'f2_roomA' }],
        text: ['벽에 스프레이로 화살표가 그려져 있다. 반쯤 지워졌다.'],
        choices: [
          { id: 'look', label: '화살표를 따라 본다', text: ['화살표는 왼쪽 방을 가리킨다. 문이 두 개다.'] },
        ],
      },
      f2_roomA: {
        sense: '불빛이 꺼지지 않는 방으로 간다',
        name: '두 문 방 A', pos: [1, 2], scene: 'f2_twodoor', light: 'lit', safe: true,
        doors: [{ to: 'f2_west' }, { to: 'f2_south' }],
        text: ['양쪽 벽에 문이 하나씩. 불이 꺼지지 않는다.'],
        textIf: [{ if: { noNote: 'n2_a' }, text: ['문틀에 쪽지가 꽂혀 있다.'] }],
        choices: [
          { id: 'note', label: '문틀의 쪽지를 뺀다', if: { noNote: 'n2_a' }, effects: [{ note: 'n2_a' }], text: ['한 글자에 밑줄이 그어져 있다.'] },
        ],
      },
      f2_north: {
        sense: '형광등이 흔들리는 복도로 간다',
        name: '북쪽 복도', pos: [3, 1], scene: 'f2_hall', light: 'lit', emergency: true,
        doors: [{ to: 'f2_hub' }, { to: 'f2_roomB' }],
        text: ['노출된 형광등이 천장에 매달려 흔들린다.'],
        choices: [
          { id: 'listen', label: '귀를 기울인다', effects: [{ san: -1 }], text: ['기계 소리 아래에 무언가 이를 가는 소리.'] },
        ],
      },
      f2_roomB: {
        sense: '의자 넘어지는 소리가 난 방으로 간다',
        name: '두 문 방 B', pos: [4, 1], scene: 'f2_twodoor', light: 'lit', safe: true,
        doors: [{ to: 'f2_north' }, { to: 'f2_east' }],
        text: ['문이 두 개인 방. 바닥에 접이식 의자가 넘어져 있다.'],
        textIf: [{ if: { noNote: 'n2_b' }, text: ['의자 밑에 쪽지가 깔려 있다.'] }],
        choices: [
          { id: 'note', label: '의자 밑 쪽지를 꺼낸다', if: { noNote: 'n2_b' }, effects: [{ note: 'n2_b' }], text: ['밑줄 친 글자가 하나 있다. 글씨가 도리의 것과 닮았다.'] },
          { id: 'box', label: '구석 공구함을 연다', effects: [{ give: 'battery' }], text: ['배터리 하나가 굴러 나온다.'] },
        ],
      },
      f2_east: {
        sense: '썩은 냄새가 나는 쪽으로 간다',
        name: '기계실', pos: [4, 2], scene: 'f2_pipes', light: 'lit', emergency: true,
        doors: [{ to: 'f2_hub' }, { to: 'f2_roomB' }, { to: 'f2_gate' }],
        text: ['굵은 파이프가 벽을 따라 지나간다. 썩은 냄새가 난다.'],
        textIf: [{ if: { noNote: 'n2_c' }, text: ['파이프 이음매에 쪽지가 끼어 있다.'] }],
        choices: [
          { id: 'note', label: '파이프의 쪽지를 뺀다', if: { noNote: 'n2_c' }, effects: [{ note: 'n2_c' }], text: ['종이가 따뜻하다. 밑줄이 하나.'] },
          { id: 'crate', label: '드럼통 뒤를 뒤진다', effects: [{ give: 'almond' }], text: ['아몬드워터 한 병이 숨겨져 있다.'] },
        ],
      },
      f2_south: {
        sense: '유리 밟는 소리가 나는 복도로 간다',
        name: '남쪽 복도', pos: [3, 3], scene: 'f2_hall', light: 'lit', emergency: true,
        doors: [{ to: 'f2_hub' }, { to: 'f2_roomA' }, { to: 'f2_roomC' }],
        text: ['바닥에 유리 조각이 흩어져 있다. 밟으면 소리가 난다.'],
        choices: [
          { id: 'sweep', label: '발로 유리를 밀어낸다', effects: [{ sound: 1 }], text: ['자갈자갈. 소리가 생각보다 크다.'] },
        ],
      },
      f2_roomC: {
        sense: '벽에 숫자가 보이는 방으로 간다',
        name: '두 문 방 C', pos: [2, 3], scene: 'f2_twodoor', light: 'lit', safe: true,
        doors: [{ to: 'f2_south' }, { to: 'f2_gate' }],
        text: ['문이 두 개. 벽에 숫자 1이 크게 쓰여 있다.'],
        choices: [
          { id: 'look', label: '숫자를 들여다본다', text: ['페인트가 흘러내렸다. 같은 손이 쓴 것 같다.'] },
        ],
      },
      f2_gate: {
        sense: '셔터가 보이는 쪽으로 간다',
        name: '게이트 홀', pos: [4, 3], scene: 'f2_gate', light: 'lit', emergency: true,
        doors: [{ to: 'f2_east' }, { to: 'f2_roomC' }, { to: 'f2_pipes', state: 'locked', needs: { flag: 'gate1_open' }, lockedText: '게이트 1이 닫혀 있다.' }],
        text: ['셔터 세 개가 나란히 있다. 1, 2, 3.'],
        textIf: [{ if: { noFlag: 'term_ok' }, text: ['셔터마다 작은 빨간 불이 켜져 있다.'] }],
        choices: [
          { id: 'g1', label: '게이트 1을 연다', if: { flag: 'term_ok', noFlag: 'gate1_open' }, effects: [{ flag: 'gate1_open' }, { open: 'f2_pipes' }, { expr: 'joy' }], text: ['셔터가 덜컹거리며 올라간다. 너머에 파이프 복도.'] },
          { id: 'g2', label: '게이트 2를 연다', if: { flag: 'term_ok' }, effects: [{ sound: 1 }], text: ['셔터 너머는 벽이다. 쇳소리가 울린다.'] },
          { id: 'g3', label: '게이트 3을 연다', if: { flag: 'term_ok' }, effects: [{ sound: 1 }, { san: -1 }], text: ['셔터 너머에 같은 게이트 홀이 있다. 얼른 내린다.'] },
          { id: 'shake', label: '셔터를 흔든다', if: { noFlag: 'term_ok' }, effects: [{ sound: 1 }], text: ['잠겨 있다. 소리만 퍼진다.'] },
        ],
      },
      f2_pipes: {
        sense: '열린 셔터 너머로 간다',
        name: '파이프 복도', pos: [5, 3], scene: 'f2_pipes', light: 'lit', safe: true,
        doors: [{ to: 'f2_gate' }],
        text: ['파이프가 끝없이 이어진다. 뜨거운 김이 새어 나온다.', '멀리서 전기 웅웅거림이 들린다.'],
        choices: [
          { id: 'go', label: '파이프를 따라 내려간다', effects: [{ floor: 3 }], text: ['파이프 사이로 몸을 밀어 넣는다. 공기가 축축해진다.'] },
        ],
      },
    },
  };
})(window.BR);
