// 층 7 — 파티룸. 파티고어(웃는 얼굴이 그려진 노란 사람형)에게 들키면 탁자 밑으로.
// 모든 문은 안전하지만 가는 곳이 다르다(웃음소리 문은 처음 방으로). 검은 풍선 속 열쇠 → VIP 방 미끄럼틀.
(function (BR) {
  'use strict';
  BR.floors[7] = {
    id: 7,
    name: '파티룸',
    title: '층 7 · 파티룸',
    entity: 'partygoer',
    start: { solo: 'f7_entry', coop: ['f7_entry', 'f7_entry'] },
    mapSize: [4, 3],
    exitTo: 8,
    brief: ['할 일: 풍선 방에서 열쇠를 찾아 VIP 방의 미끄럼틀로 내려간다.', '누군가 파티에 끼워 주려 하면, 탁자 밑으로.'],
    goals: [
      { text: '풍선 속 열쇠 찾기', done: { any: [{ has: 'key7' }, { flag: 'vip_open' }] }, at: ['f7_balloon'] },
      { text: 'VIP 방 문 열기', done: { flag: 'vip_open' }, at: ['f7_dance'] },
      { text: '미끄럼틀 타기', done: { flag: 'never' }, at: ['f7_vip'] },
    ],
    notes: {
      n7_1: { text: ['검은 풍선만 터뜨려라. 소리는 한 번이면 된다.'], truth: true },
      n7_2: { text: ['웃음소리가 나는 문은 처음으로 돌아간다.'], truth: true },
      n7_3: { text: ['같이 웃으면 친구가 된다 =)'], truth: false },
    },
    encounters: {
      main: {
        entity: 'partygoer', scene: 'f7_partygoer', trigger: { soundGte: 2 },
        text: ['"=)" 노란 얼굴 하나가 문틈으로 들어온다. 웃음이 그려져 있다.', '"파티에 온 걸 환영해!" 목소리가 너무 크다.'],
        options: [
          { id: 'laugh', label: '같이 웃는다', wrong: { san: -3 }, text: ['웃음이 멈추지 않는다. 내 얼굴도 그려진 것 같다.'] },
          { id: 'table', label: '탁자 밑으로 숨는다', correct: true, text: ['식탁보 아래로 기어든다. 노란 발이 지나간다.'] },
          { id: 'run', label: '문으로 달린다', wrong: { hp: -3 }, text: ['문마다 노란 얼굴이 기다리고 있다.'] },
          { id: 'gift', label: '선물 상자를 던져 시선을 돌린다', neutral: true, addTurn: 1, text: ['"선물이다!" 얼굴들이 상자 쪽으로 몰려간다.'] },
        ],
        success: ['음악이 멀어진다. 웃음소리가 다른 방으로 옮겨 간다.'],
        timeout: ['노란 손이 어깨를 잡는다. "같이 놀자 =)"'],
      },
    },
    rooms: {
      f7_entry: {
        sense: '처음 방으로 간다',
        name: '파티 입구', pos: [1, 2], scene: 'f7_party', light: 'lit', safe: true,
        doors: [{ to: 'f7_balloon' }, { to: 'f7_hall' }],
        textFirst: ['계단 끝에서 색종이가 쏟아진다.', '현수막에 "=)" 하나. 아무도 없는데 음악이 흐른다.'],
        text: ['풍선이 천장에 매달려 흔들린다. 케이크 냄새가 섞인 공기.'],
        textIf: [{ if: { noNote: 'n7_1' }, text: ['현수막 끈에 쪽지가 묶여 있다.'] }],
        choices: [
          { id: 'note', label: '현수막의 쪽지를 푼다', if: { noNote: 'n7_1' }, effects: [{ note: 'n7_1' }], text: ['도리의 글씨. 이번엔 서명까지 있다: 도리.'] },
          { id: 'rest', label: '구석 의자에 앉아 숨을 고른다', if: { sanLt: 10 }, perVisit: true, effects: [{ san: 1 }], text: ['음악이 조금 작아진 것 같다.'] },
        ],
      },
      f7_balloon: {
        sense: '풍선이 가득한 방으로 간다',
        name: '풍선 방', pos: [1, 1], scene: 'f7_balloon', light: 'lit',
        doors: [{ to: 'f7_entry' }],
        text: ['발목까지 풍선이 차 있다. 빨강, 노랑, 파랑… 그리고 검은 풍선 하나.'],
        choices: [
          { id: 'black', label: '검은 풍선을 터뜨린다', if: { noHas: 'key7', noFlag: 'vip_open' }, effects: [{ give: 'key7' }, { sound: 1 }, { expr: 'joy' }], text: ['펑. 고무 조각 사이로 작은 금색 열쇠가 떨어진다.'] },
          { id: 'red', label: '빨간 풍선을 터뜨린다', effects: [{ sound: 2 }, { expr: 'surprise' }], text: ['펑! 소리가 방을 울린다. 안에는 아무것도 없다.', '어딘가에서 웃음소리가 대답한다.'] },
          { id: 'string', label: '풍선 끈을 따라가 본다', text: ['끈들이 모두 문 쪽으로 이어진다. 누군가 매달아 둔 것이다.'] },
        ],
      },
      f7_hall: {
        sense: '음악이 들리는 복도로 간다',
        name: '파티 복도', pos: [2, 2], scene: 'f7_hall', light: 'lit',
        doors: [{ to: 'f7_entry' }, { to: 'f7_cake' }, { to: 'f7_laugh' }, { to: 'f7_dance' }],
        text: ['문 셋. 하나에서는 케이크 냄새, 하나에서는 웃음소리, 하나에서는 쿵쿵거리는 음악.'],
        choices: [],
      },
      f7_laugh: {
        sense: '웃음소리가 나는 문을 연다',
        name: '웃음 방', pos: [2, 3], scene: 'f7_party', light: 'lit',
        doors: [{ to: 'f7_hall' }],
        enter: [{ san: -1 }, { text: ['문을 열자… 처음 방이다. 등 뒤의 문이 사라졌다.'] }, { warp: 'f7_entry' }],
        text: [],
        choices: [],
      },
      f7_cake: {
        sense: '케이크 냄새가 나는 문을 연다',
        name: '케이크 방', pos: [2, 1], scene: 'f7_party', light: 'lit', safe: true,
        doors: [{ to: 'f7_hall' }],
        text: ['긴 탁자 위에 거대한 케이크. 촛불이 하나도 꺼지지 않는다. 탁자 밑은 어둡고 넓다.'],
        textIf: [{ if: { noNote: 'n7_2' }, text: ['케이크 접시 아래 쪽지.'] }, { if: { noNote: 'n7_3' }, text: ['선물 상자 리본에도 쪽지가 끼어 있다.'] }],
        choices: [
          { id: 'note', label: '접시 아래 쪽지를 뺀다', if: { noNote: 'n7_2' }, effects: [{ note: 'n7_2' }], text: ['크림이 묻어 번졌다.'] },
          { id: 'note3', label: '리본의 쪽지를 뺀다', if: { noNote: 'n7_3' }, effects: [{ note: 'n7_3' }], text: ['크레파스로 쓴 글씨. 도리의 글씨가 아니다.'] },
          { id: 'cake', label: '케이크를 한 조각 먹는다', effects: [{ san: 2 }], text: ['아몬드 맛이 난다. 이상하게 힘이 난다.'] },
        ],
      },
      f7_dance: {
        sense: '쿵쿵거리는 음악 쪽으로 간다',
        name: '댄스홀', pos: [3, 2], scene: 'f7_hall', light: 'dim',
        doors: [{ to: 'f7_hall' }, { to: 'f7_vip', state: 'locked', needs: { has: 'key7' }, take: 'key7', lockedText: '금색 자물쇠가 달린 VIP 문.', openText: '작은 금색 열쇠가 딱 맞는다.' }],
        enterEvent: { encounter: 'main', perRoom: true, if: {} },
        text: ['미러볼이 돈다. 바닥 조명이 음악에 맞춰 깜박인다. 구석에 식탁보 덮인 탁자.', '안쪽에 금색 자물쇠가 달린 VIP 문.'],
        choices: [],
      },
      f7_vip: {
        sense: 'VIP 문을 연다',
        name: 'VIP 방', pos: [4, 2], scene: 'f7_slide', light: 'dim', safe: true,
        doors: [{ to: 'f7_dance' }],
        enter: [{ flag: 'vip_open' }],
        text: ['조용하다. 방 한가운데 바닥으로 뚫린 미끄럼틀.', '아래에서 종이 냄새가 올라온다. 책 냄새.'],
        choices: [{ id: 'slide', label: '미끄럼틀을 탄다', effects: [{ floor: 8 }], text: ['몸이 아래로 쏟아진다. 한참을.'] }],
      },
    },
  };
})(window.BR);
