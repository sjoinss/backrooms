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
    exitTo: 9,
    brief: ['할 일: 풍선 방에서 열쇠를 찾아 VIP 방 문을 열고, 그 안의 미끄럼틀로 내려간다.', '누가 파티에 끼워 주려고 하면 탁자 밑으로.'],
    goals: [
      { text: '풍선 속 열쇠 찾기', done: { any: [{ has: 'key7' }, { flag: 'vip_open' }] }, at: ['f7_balloon'] },
      { text: 'VIP 방 문 열기', done: { flag: 'vip_open' }, at: ['f7_dance'] },
      { text: '미끄럼틀 타기', done: { flag: 'never' }, at: ['f7_vip'] },
    ],
    ambient: [
      '스피커에서 생일 축하 노래가 나온다. "사랑하는"에서 자꾸 튄다. 사랑하는, 사랑하는, 사랑하는.',
      '바닥에 떨어진 고깔모자를 밟았다. 안에 뭔가 물컹한 게 있었다. 안 봤다.',
      '누가 휘파람을 불었다. 아주 가까이서.',
      '색종이 조각이 머리에서 떨어진다. 언제 붙었는지 모르겠다.',
      '어디선가 풍선 하나가 천천히 바람 빠지는 소리를 낸다. 끝도 없이 길다.',
    ],
    notes: {
      n7_1: { text: ['검은 풍선만 터뜨려. 소리는 한 번이면 돼. 거의 다 왔어.'], paper: '볼펜. 귀퉁이가 세모로 접혀 있다. 마지막 문장만 글씨가 조금 크다.', truth: true },
      n7_2: { text: ['웃음소리 나는 문은 처음 방으로 돌아가.'], paper: '볼펜 글씨에 생크림이 묻어 번졌다. 귀퉁이가 세모로 접혀 있다.', truth: true },
      n7_3: { text: ['같이 웃으면 친구 된다 =)'], paper: '크레파스. 귀퉁이는 반듯하다. 끝에 웃는 얼굴이 그려져 있다.', truth: false },
    },
    encounters: {
      main: {
        entity: 'partygoer', scene: 'f7_partygoer', trigger: { soundGte: 2 },
        text: ['문틈으로 노란 얼굴 하나가 쑥 들어온다. 얼굴에 웃는 표정이 매직으로 그려져 있다. =)', '"파티에 온 걸 환영해!" 목소리가 귀가 아플 만큼 크다.'],
        options: [
          { id: 'laugh', label: '따라서 웃는다', wrong: { san: -3 }, text: ['한번 웃기 시작하니까 멈춰지지가 않는다. 볼이 아프다. 얼굴에 뭔가 그려지는 느낌이 든다.'] },
          { id: 'table', label: '탁자 밑으로 숨는다', correct: true, text: ['식탁보 밑으로 기어 들어갔다. 노란 발이 바로 앞을 지나간다. 발가락이 없다.'] },
          { id: 'run', label: '문으로 뛴다', wrong: { hp: -3 }, text: ['문을 열었다. 거기도 노란 얼굴이 서서 기다리고 있었다.'] },
          { id: 'gift', label: '선물 상자를 던져 시선을 돌린다', neutral: true, addTurn: 1, text: ['"선물이다!" 노란 얼굴들이 우르르 상자 쪽으로 몰려간다.'] },
        ],
        success: ['음악 소리가 멀어진다. 웃음소리가 다른 방으로 옮겨 갔다.'],
        timeout: ['노란 손이 어깨를 턱 잡았다. "같이 놀자 =)"'],
      },
    },
    rooms: {
      f7_entry: {
        sense: '처음 방으로 간다',
        name: '파티 입구', pos: [1, 2], scene: 'f7_party', light: 'lit', safe: true,
        doors: [{ to: 'f7_balloon' }, { to: 'f7_hall' }],
        textFirst: ['계단 끝에 다다르자 머리 위에서 색종이가 쏟아졌다. 펑, 하는 소리도 없이.', '현수막에 "=)" 하나만 크게 그려져 있다. 아무도 없는데 음악이 나온다.'],
        text: ['천장에 매달린 풍선들이 흔들린다. 케이크 냄새가 난다. 너무 달아서 조금 역하다.'],
        textIf: [{ if: { noNote: 'n7_1' }, text: ['현수막 끈에 종이가 묶여 있다.'] }],
        choices: [
          { id: 'note', label: '현수막 끈에 묶인 종이를 푼다', if: { noNote: 'n7_1' }, effects: [{ note: 'n7_1' }], text: ['도리 글씨. 맨 끝 문장만 다른 문장보다 글씨가 크다. 꾹꾹 눌러서.'] },
          { id: 'rest', label: '구석 의자에 앉아 숨을 고른다', if: { sanLt: 10 }, perVisit: true, effects: [{ san: 1 }], text: ['귀를 막고 앉아 있었다. 음악이 아주 조금 작아진 것 같다.'] },
        ],
      },
      f7_balloon: {
        sense: '풍선이 가득한 방으로 간다',
        name: '풍선 방', pos: [1, 1], scene: 'f7_balloon', light: 'lit',
        doors: [{ to: 'f7_entry' }],
        text: ['풍선이 발목까지 차 있다. 빨강, 노랑, 파랑. 그 사이에 검은 풍선이 딱 하나 있다.'],
        choices: [
          { id: 'black', label: '검은 풍선을 터뜨린다', if: { noHas: 'key7', noFlag: 'vip_open' }, effects: [{ give: 'key7' }, { sound: 1 }, { expr: 'joy' }], text: ['펑. 고무 조각 사이로 작은 금색 열쇠가 툭 떨어졌다.'] },
          { id: 'red', label: '빨간 풍선을 터뜨린다', effects: [{ sound: 2 }, { expr: 'surprise' }], text: ['펑! 생각보다 훨씬 컸다. 안에는 아무것도 없다.', '어딘가에서 "하하!" 하고 웃음소리가 대답했다.'] },
          { id: 'string', label: '풍선 끈을 따라가 본다', text: ['끈이 전부 문 쪽으로 모인다. 누가 일부러 하나하나 묶어 놨다.'] },
        ],
      },
      f7_hall: {
        sense: '음악이 들리는 복도로 간다',
        name: '파티 복도', pos: [2, 2], scene: 'f7_hall', light: 'lit',
        doors: [{ to: 'f7_entry' }, { to: 'f7_cake' }, { to: 'f7_laugh' }, { to: 'f7_dance' }],
        text: ['문이 셋이다. 하나에선 케이크 냄새, 하나에선 깔깔거리는 웃음소리, 하나에선 쿵쿵거리는 음악이 새어 나온다.'],
        choices: [],
      },
      f7_laugh: {
        sense: '웃음소리가 나는 문을 연다',
        name: '웃음 방', pos: [2, 3], scene: 'f7_party', light: 'lit',
        doors: [{ to: 'f7_hall' }],
        enter: [{ san: -1 }, { text: ['문을 열었더니 처음 방이다. 뒤돌아보니 방금 열고 들어온 문이 없다.'] }, { warp: 'f7_entry' }],
        text: [],
        choices: [],
      },
      f7_cake: {
        sense: '케이크 냄새가 나는 문을 연다',
        name: '케이크 방', pos: [2, 1], scene: 'f7_party', light: 'lit', safe: true,
        doors: [{ to: 'f7_hall' }],
        text: ['긴 탁자 위에 사람 키만 한 케이크가 있다. 촛불이 하나도 안 꺼진다. 불어도 안 꺼진다.', '탁자 밑은 어둡고 생각보다 넓다.'],
        textIf: [{ if: { noNote: 'n7_2' }, text: ['케이크 접시 밑에 종이가 깔려 있다.'] }, { if: { noNote: 'n7_3' }, text: ['선물 상자 리본에도 종이가 끼어 있다.'] }],
        choices: [
          { id: 'note', label: '접시 밑의 종이를 뺀다', if: { noNote: 'n7_2' }, effects: [{ note: 'n7_2' }], text: ['생크림이 묻어서 글씨가 번졌다. 볼펜, 세모로 접힌 귀퉁이.'] },
          { id: 'note3', label: '리본에 끼운 종이를 뺀다', if: { noNote: 'n7_3' }, effects: [{ note: 'n7_3' }], text: ['크레파스로 꾹꾹 쓴 글씨. 도리 글씨가 아니다. 흉내도 안 냈다.'] },
          { id: 'cake', label: '케이크를 한 조각 떼어 먹는다', effects: [{ san: 2 }], text: ['아몬드 맛이 난다. 먹으면 안 될 것 같았는데 기운이 난다. 한 조각 더 먹고 싶은 걸 참았다.'] },
        ],
      },
      f7_dance: {
        sense: '쿵쿵거리는 음악 쪽으로 간다',
        name: '댄스홀', pos: [3, 2], scene: 'f7_hall', light: 'dim',
        doors: [{ to: 'f7_hall' }, { to: 'f7_vip', state: 'locked', needs: { has: 'key7' }, take: 'key7', lockedText: '금색 자물쇠가 달린 VIP 문이다.', openText: '작은 금색 열쇠가 딱 맞는다. 찰칵.' }],
        enterEvent: { encounter: 'main', perRoom: true, if: {} },
        text: ['미러볼이 돌아간다. 바닥 조명이 음악에 맞춰 번쩍인다. 구석에 식탁보 덮인 탁자가 있다.', '안쪽에 금색 자물쇠가 달린 VIP 문.'],
        choices: [],
      },
      f7_vip: {
        sense: 'VIP 문을 연다',
        name: 'VIP 방', pos: [4, 2], scene: 'f7_slide', light: 'dim', safe: true,
        doors: [{ to: 'f7_dance' }],
        enter: [{ flag: 'vip_open' }],
        text: ['문을 닫으니 음악이 뚝 끊겼다. 귀가 멍하다.', '방 한가운데 바닥에 미끄럼틀 구멍이 뚫려 있다. 아래에서 락스 냄새가 올라온다. 수영장 냄새.'],
        choices: [{ id: 'slide', label: '미끄럼틀을 탄다', effects: [{ floor: 9 }], text: ['몸이 아래로 쏟아진다. 생각보다 훨씬 오래.'] }],
      },
    },
  };
})(window.BR);
