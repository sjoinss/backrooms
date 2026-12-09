// 층 6 — 보일러실. 엔티티 "데스모스"(공개 자료로 외형을 확인하지 못해 열기 속에 일렁이는 형체로 새로 구성).
// 초록 비상구 표시가 없는 문은 끓는 증기. 압력 밸브 셋을 잠그면 출구가 열린다. 몸을 낮추면 소리가 줄어든다.
(function (BR) {
  'use strict';
  const S = '초록 표시가 붙은 문', N = '표시 없는 문';
  const valve = (id, flag) => ({ id, label: '압력 밸브를 잠근다', if: { noFlag: flag }, effects: [{ flag }, { sound: 1 }, { expr: 'joy' }], text: ['바퀴가 뻑뻑하다. 끼익— 돌아간다. 쉭 소리가 잦아든다.'] });
  const trap = (name, pos, back) => ({
    sense: `${N}을 연다`, name, pos, scene: 'f6_trap', light: 'lit', doors: [{ to: back }],
    enter: [{ hp: -3 }, { expr: 'heat' }, { sound: 1 }],
    text: ['문을 여는 순간 끓는 증기가 쏟아진다. 얼굴이 타는 것 같다.', '안쪽은 막혀 있다.'],
    choices: [],
  });
  BR.floors[6] = {
    id: 6,
    name: '보일러실',
    title: '층 6 · 보일러실',
    entity: 'desmos',
    start: { solo: 'f6_entry', coop: ['f6_entry', 'f6_entry'] },
    mapSize: [4, 3],
    exitTo: 7,
    heatSignal: true,
    brief: ['할 일: 압력 밸브 세 개를 잠가 출구 문을 연다. 초록 비상구 표시가 없는 문은 열지 말 것.', '온도계가 오르면 몸을 낮춘다.'],
    goals: [
      { text: '압력 밸브 잠그기 ({flags:v1,v2,v3}/3)', done: { flag: 'valves_done' },
        at: [{ room: 'f6_valve1', if: { noFlag: 'v1' } }, { room: 'f6_boiler', if: { noFlag: 'v2' } }, { room: 'f6_valve3', if: { noFlag: 'v3' } }] },
      { text: '출구 문으로 나가기', done: { flag: 'never' }, at: ['f6_exit'] },
    ],
    notes: {
      n6_1: { text: ['초록 표시가 없는 문은 열지 마라.'], truth: true },
      n6_2: { text: ['온도계가 오르면 앉아라. 앉으면 발소리가 줄어든다.'], truth: true },
      n6_3: { text: ['밸브는 하나만 잠가도 된다.'], truth: false },
    },
    rules: [
      { if: { flag: ['v1', 'v2', 'v3'] }, effects: [{ flag: 'valves_done' }, { link: ['f6_boiler', 'f6_exit'] }, { text: ['보일러가 깊게 한숨을 쉰다. 압력계 바늘이 떨어진다. 출구 문 걸쇠가 풀린다.'] }], sys: '출구 문이 열렸다.' },
    ],
    anywhere: [
      { id: 'crouch', label: '몸을 낮춘다', if: { noPflag: 'crouch' }, repeat: true, effects: [{ pflag: 'crouch' }], text: ['무릎을 굽힌다. 뜨거운 공기가 머리 위로 지나간다.'] },
      { id: 'stand', label: '일어선다', if: { pflag: 'crouch' }, repeat: true, effects: [{ unpflag: 'crouch' }], text: ['허리를 편다.'] },
    ],
    encounters: {
      main: {
        entity: 'desmos', scene: 'f6_desmos', trigger: { soundGte: 3 },
        text: ['증기 너머 공기가 사람 모양으로 일렁인다.', '그것이 지나간 자리의 파이프가 붉게 달아오른다.'],
        options: [
          { id: 'run', label: '뒤돌아 달린다', wrong: { hp: -3 }, effects: [{ expr: 'heat' }], text: ['등 뒤로 열기가 덮친다. 옷이 그을린다.'] },
          { id: 'hide', label: '그 자리에 웅크려 숨을 죽인다', correct: true, effects: [{ pflag: 'crouch' }] },
          { id: 'light', label: '손전등을 비춘다', needs: 'flashlight', wrong: { san: -2 }, text: ['빛이 일렁임을 그대로 통과한다.'] },
          { id: 'steam', label: '옆 밸브를 열어 증기로 가린다', neutral: true, addTurn: 1, effects: [{ hp: -1 }, { expr: 'heat' }], text: ['쉬익. 하얀 증기 벽이 생긴다. 손등이 데인다.'] },
        ],
        success: ['일렁임이 머리 위를 지나 증기 속으로 흩어진다.'],
        timeout: ['열기가 온몸을 감싼다.'],
      },
    },
    rooms: {
      f6_entry: {
        sense: '계단 아래로 간다',
        name: '보일러실 입구', pos: [1, 2], scene: 'f6_hall', light: 'lit', safe: true,
        doors: [{ to: 'f6_hall' }, { to: 'f6_trap1' }],
        textFirst: ['계단 끝에서 뜨거운 바람이 얼굴을 친다.', '어디선가 거대한 심장처럼 보일러가 뛰고 있다.'],
        text: ['벽에 온도계가 붙어 있다. 바늘이 노란 칸에 있다.', '문 둘. 오른쪽 문에만 초록 비상구 표시.'],
        textIf: [{ if: { noNote: 'n6_1' }, text: ['온도계 아래 쪽지가 테이프로 붙어 있다.'] }],
        choices: [
          { id: 'note', label: '온도계 아래 쪽지를 뗀다', if: { noNote: 'n6_1' }, effects: [{ note: 'n6_1' }], text: ['종이가 열기에 누렇게 바랬다.'] },
          { id: 'rest', label: '계단에 앉아 숨을 고른다', if: { sanLt: 10 }, perVisit: true, effects: [{ san: 1 }], text: ['계단의 쇠가 조금 차갑다.'] },
        ],
      },
      f6_trap1: trap('증기실', [1, 1], 'f6_entry'),
      f6_hall: {
        sense: `${S}을 연다`,
        name: '파이프 통로', pos: [2, 2], scene: 'f6_hall', light: 'dim',
        doors: [{ to: 'f6_entry' }, { to: 'f6_valve1' }, { to: 'f6_boiler' }, { to: 'f6_trap2' }],
        text: ['굵은 파이프가 벽과 천장을 메운다. 이음매에서 김이 샌다.', '문 셋. 위쪽과 앞쪽 문에 초록 표시, 아래쪽 문엔 없다.'],
        textIf: [{ if: { noNote: 'n6_2' }, text: ['파이프 틈에 쪽지가 끼어 있다.'] }],
        choices: [
          { id: 'note', label: '파이프 틈의 쪽지를 뺀다', if: { noNote: 'n6_2' }, effects: [{ note: 'n6_2' }], text: ['도리의 글씨. 끝에 그림: 웅크린 사람.'] },
        ],
      },
      f6_trap2: trap('닫힌 보일러실', [2, 3], 'f6_hall'),
      f6_valve1: {
        sense: `${S} · 밸브 소리 쪽으로 간다`,
        name: '밸브실', pos: [2, 1], scene: 'f6_valve', light: 'dim',
        doors: [{ to: 'f6_hall' }],
        text: ['벽에 붉은 바퀴 밸브. 압력계 바늘이 떨린다.'],
        textIf: [{ if: { noNote: 'n6_3' }, text: ['압력계에 쪽지가 걸려 있다.'] }],
        choices: [valve('v1', 'v1'), { id: 'note', label: '압력계의 쪽지를 뗀다', if: { noNote: 'n6_3' }, effects: [{ note: 'n6_3' }], text: ['글씨가 녹아내린 것처럼 번져 있다.'] }],
      },
      f6_boiler: {
        sense: `${S} · 큰 기계 소리 쪽으로 간다`,
        name: '중앙 보일러', pos: [3, 2], scene: 'f6_boiler', light: 'dim',
        doors: [{ to: 'f6_hall' }, { to: 'f6_valve3' }, { to: 'f6_exit', state: 'locked', needs: { flag: 'valves_done' }, lockedText: '출구 문 걸쇠가 뜨겁게 잠겨 있다. 압력이 너무 높다.' }],
        enterEvent: { encounter: 'main', perRoom: true, if: { soundGte: 1 } },
        text: ['거대한 보일러가 방 한가운데서 쿵쿵 뛴다. 아래쪽 창으로 불길이 보인다.', '옆에 밸브 하나. 안쪽에 초록 표시가 붙은 출구 문.'],
        choices: [valve('v2', 'v2'), { id: 'window', label: '불길 창을 들여다본다', effects: [{ san: -1 }, { expr: 'heat' }], text: ['불길 속에 사람 모양이 일렁인다. 착각이다. 아마도.'] }],
      },
      f6_valve3: {
        sense: `${S} · 아래쪽으로 간다`,
        name: '배관 지하', pos: [3, 3], scene: 'f6_valve', light: 'dark',
        doors: [{ to: 'f6_boiler' }],
        enter: [{ san: -1 }],
        text: ['허리를 숙여야 할 만큼 낮은 통로. 끝에 밸브 하나.'],
        choices: [valve('v3', 'v3')],
      },
      f6_exit: {
        sense: '출구 문을 연다',
        name: '출구 계단', pos: [4, 2], scene: 'f6_exit', light: 'dim', safe: true,
        doors: [{ to: 'f6_boiler' }],
        text: ['선선한 바람. 계단 위에서 희미하게 음악 소리가 들린다. 풍선 냄새.'],
        choices: [{ id: 'up', label: '음악 소리 쪽으로 올라간다', effects: [{ floor: 7 }], text: ['계단이 끝나자 알록달록한 빛.'] }],
      },
    },
  };
})(window.BR);
