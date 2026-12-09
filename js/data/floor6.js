// 층 6 — 보일러실. 엔티티 "데스모스"(공개 자료로 외형을 확인하지 못해 열기 속에 일렁이는 형체로 새로 구성).
// 초록 비상구 표시가 없는 문은 끓는 증기. 압력 밸브 셋을 잠그면 출구가 열린다. 몸을 낮추면 소리가 줄어든다.
(function (BR) {
  'use strict';
  const S = '초록 표시 붙은 문', N = '표시 없는 문';
  const valve = (id, flag) => ({ id, label: '압력 밸브를 잠근다', if: { noFlag: flag }, effects: [{ flag }, { sound: 1 }, { expr: 'joy' }], text: ['바퀴가 뻑뻑해서 소매로 손을 감싸고 돌렸다. 끼이익.', '쉭쉭거리던 소리가 잦아든다.'] });
  const trap = (name, pos, back) => ({
    sense: `${N}을 연다`, name, pos, scene: 'f6_trap', light: 'lit', doors: [{ to: back }],
    enter: [{ hp: -3 }, { expr: 'heat' }, { sound: 1 }],
    text: ['문을 여는 순간 끓는 김이 얼굴로 확 쏟아졌다. 눈을 못 뜨겠다.', '안쪽은 그냥 막혀 있다. 왜 열었을까.'],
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
    brief: ['할 일: 압력 밸브 세 개를 잠그면 출구 문이 열린다. 초록 비상구 표시가 없는 문은 열지 않는다.', '온도계가 올라가면 몸을 낮춘다.'],
    goals: [
      { text: '압력 밸브 잠그기 ({flags:v1,v2,v3}/3)', done: { flag: 'valves_done' },
        at: [{ room: 'f6_valve1', if: { noFlag: 'v1' } }, { room: 'f6_boiler', if: { noFlag: 'v2' } }, { room: 'f6_valve3', if: { noFlag: 'v3' } }] },
      { text: '출구 문으로 나가기', done: { flag: 'never' }, at: ['f6_exit'] },
    ],
    ambient: [
      '등에 땀이 줄줄 흐른다. 옷이 피부에 들러붙었다.',
      '파이프 하나가 쾅 하고 울렸다. 안에서 누가 망치로 친 것 같았다.',
      '벽에 붙은 안전 수칙 종이가 열기에 말려서 글자를 읽을 수가 없다.',
      '바닥에 고인 물이 따뜻하다. 목욕물 정도.',
      '보일러 박자에 맞춰서 심장이 뛰는 것 같다. 기분 탓이겠지.',
    ],
    notes: {
      n6_1: { text: ['초록 표시 없는 문 열지 말 것. 데었음.'], paper: '열기에 누렇게 바랬다. 볼펜 자국이 뒷면까지 눌렸다. 귀퉁이가 세모로 접혀 있다.', truth: true },
      n6_2: { text: ['온도계 올라가면 앉을 것. 앉아서 가면 발소리 작음.'], paper: '볼펜. 끝에 웅크린 사람을 작게 그려 놨다. 귀퉁이가 세모로 접혀 있다.', truth: true },
      n6_3: { text: ['밸브 하나만 잠가도 됨.'], paper: '연필 글씨가 열에 번졌다. 그런데 종이는 하나도 안 바랬다. 귀퉁이는 반듯하다.', truth: false },
    },
    rules: [
      { if: { flag: ['v1', 'v2', 'v3'] }, effects: [{ flag: 'valves_done' }, { link: ['f6_boiler', 'f6_exit'] }, { text: ['보일러가 길게 푸우 하고 김을 뺐다. 압력계 바늘이 뚝 떨어진다.', '출구 문 걸쇠가 덜컥 풀리는 소리가 났다.'] }], sys: '출구 문이 열렸다.' },
    ],
    anywhere: [
      { id: 'crouch', label: '몸을 낮춘다', if: { noPflag: 'crouch' }, repeat: true, effects: [{ pflag: 'crouch' }], text: ['무릎을 굽히고 허리를 숙였다. 뜨거운 공기가 머리 위로 지나간다. 바닥 쪽이 조금 덜 덥다.'] },
      { id: 'stand', label: '일어선다', if: { pflag: 'crouch' }, repeat: true, effects: [{ unpflag: 'crouch' }], text: ['허리를 폈다. 뚜둑 소리가 났다.'] },
    ],
    encounters: {
      main: {
        entity: 'desmos', scene: 'f6_desmos', trigger: { soundGte: 3 },
        text: ['김 너머로 공기가 사람 모양으로 일렁인다. 아스팔트 위 아지랑이처럼.', '그게 지나간 자리마다 파이프가 벌겋게 달아오른다.'],
        options: [
          { id: 'run', label: '돌아서서 뛴다', wrong: { hp: -3 }, effects: [{ expr: 'heat' }], text: ['등 뒤로 열기가 덮쳤다. 옷 타는 냄새가 난다.'] },
          { id: 'hide', label: '그 자리에 웅크려 숨을 참는다', correct: true, effects: [{ pflag: 'crouch' }] },
          { id: 'light', label: '손전등을 비춘다', needs: 'flashlight', wrong: { san: -2 }, text: ['불빛이 그대로 통과한다. 거기 아무것도 없는 것처럼. 그런데 열기는 그대로다.'] },
          { id: 'steam', label: '옆 밸브를 열어 김으로 가린다', neutral: true, addTurn: 1, effects: [{ hp: -1 }, { expr: 'heat' }], text: ['치익. 하얀 김이 벽처럼 피어올랐다. 손등을 데었다.'] },
        ],
        success: ['일렁이던 게 머리 위를 지나가더니 김 속으로 흩어졌다.'],
        timeout: ['열기가 온몸을 휘감았다. 숨을 들이쉬면 목이 탄다.'],
      },
    },
    rooms: {
      f6_entry: {
        sense: '계단 아래로 간다',
        name: '보일러실 입구', pos: [1, 2], scene: 'f6_hall', light: 'lit', safe: true,
        doors: [{ to: 'f6_hall' }, { to: 'f6_trap1' }],
        textFirst: ['계단을 다 내려오자 뜨거운 바람이 얼굴을 때렸다. 사우나 문을 연 것 같다.', '어딘가에서 보일러가 쿵, 쿵 뛴다. 바닥까지 울린다.'],
        text: ['벽에 온도계가 붙어 있다. 바늘이 노란 칸에 있다.', '문이 두 개다. 오른쪽 문에만 초록 비상구 표시가 붙어 있다.'],
        textIf: [{ if: { noNote: 'n6_1' }, text: ['온도계 밑에 종이가 테이프로 붙어 있다.'] }],
        choices: [
          { id: 'note', label: '온도계 밑의 종이를 뗀다', if: { noNote: 'n6_1' }, effects: [{ note: 'n6_1' }], text: ['종이가 열에 누렇게 바랬다. 볼펜, 세모로 접은 귀퉁이.'] },
          { id: 'rest', label: '계단에 앉아 숨을 고른다', if: { sanLt: 10 }, perVisit: true, effects: [{ san: 1 }], text: ['쇠 계단이 그나마 덜 뜨겁다. 이마를 대고 잠깐 있었다.'] },
        ],
      },
      f6_trap1: trap('증기실', [1, 1], 'f6_entry'),
      f6_hall: {
        sense: `${S}을 연다`,
        name: '파이프 통로', pos: [2, 2], scene: 'f6_hall', light: 'dim',
        doors: [{ to: 'f6_entry' }, { to: 'f6_valve1' }, { to: 'f6_boiler' }, { to: 'f6_trap2' }],
        text: ['굵은 파이프가 벽이랑 천장을 꽉 메웠다. 이음매마다 김이 샌다.', '문이 셋이다. 위쪽이랑 앞쪽 문에는 초록 표시가 있고, 아래쪽 문엔 없다.'],
        textIf: [{ if: { noNote: 'n6_2' }, text: ['파이프 틈에 종이가 끼어 있다.'] }],
        choices: [
          { id: 'note', label: '파이프 틈의 종이를 뺀다', if: { noNote: 'n6_2' }, effects: [{ note: 'n6_2' }], text: ['도리 글씨. 끝에 웅크린 사람을 졸라맨으로 그려 놨다. 도리는 원래 그림을 못 그린다.'] },
        ],
      },
      f6_trap2: trap('닫힌 보일러실', [2, 3], 'f6_hall'),
      f6_valve1: {
        sense: `${S} · 밸브 소리 쪽으로 간다`,
        name: '밸브실', pos: [2, 1], scene: 'f6_valve', light: 'dim',
        doors: [{ to: 'f6_hall' }],
        text: ['벽에 빨간 바퀴 밸브가 달려 있다. 압력계 바늘이 바르르 떤다.'],
        textIf: [{ if: { noNote: 'n6_3' }, text: ['압력계에 종이가 걸려 있다.'] }],
        choices: [valve('v1', 'v1'), { id: 'note', label: '압력계에 걸린 종이를 뗀다', if: { noNote: 'n6_3' }, effects: [{ note: 'n6_3' }], text: ['연필 글씨가 녹은 것처럼 번졌다. 이상하게 종이 자체는 하얗다. 이 열기 속에 있었는데.'] }],
      },
      f6_boiler: {
        sense: `${S} · 큰 기계 소리 쪽으로 간다`,
        name: '중앙 보일러', pos: [3, 2], scene: 'f6_boiler', light: 'dim',
        doors: [{ to: 'f6_hall' }, { to: 'f6_valve3' }, { to: 'f6_exit', state: 'locked', needs: { flag: 'valves_done' }, lockedText: '출구 문 걸쇠가 뜨겁게 달아서 잠겨 있다. 압력이 너무 높다.' }],
        enterEvent: { encounter: 'main', perRoom: true, if: { soundGte: 1 } },
        text: ['방 한가운데서 커다란 보일러가 쿵쿵 뛴다. 아래쪽 작은 창으로 불이 보인다.', '옆에 밸브가 하나 있다. 안쪽에 초록 표시 붙은 출구 문.'],
        choices: [valve('v2', 'v2'), { id: 'window', label: '불 보이는 창을 들여다본다', effects: [{ san: -1 }, { expr: 'heat' }], text: ['불길 속에서 사람 모양이 일렁였다. 착각일 거다. 눈썹이 그슬렸다.'] }],
      },
      f6_valve3: {
        sense: `${S} · 아래쪽으로 간다`,
        name: '배관 지하', pos: [3, 3], scene: 'f6_valve', light: 'dark',
        doors: [{ to: 'f6_boiler' }],
        enter: [{ san: -1 }],
        text: ['허리를 반으로 접어야 지나갈 수 있는 낮은 통로다. 끝에 밸브가 하나 있다.'],
        choices: [valve('v3', 'v3')],
      },
      f6_exit: {
        sense: '출구 문을 연다',
        name: '출구 계단', pos: [4, 2], scene: 'f6_exit', light: 'dim', safe: true,
        doors: [{ to: 'f6_boiler' }],
        text: ['선선한 바람이 분다. 살 것 같다.', '계단 위에서 음악 소리가 희미하게 들린다. 생일 파티 노래 같다. 고무풍선 냄새도 난다.'],
        choices: [{ id: 'up', label: '음악 소리 쪽으로 올라간다', effects: [{ floor: 7 }], text: ['계단 끝에서 알록달록한 불빛이 돌아간다.'] }],
      },
    },
  };
})(window.BR);
