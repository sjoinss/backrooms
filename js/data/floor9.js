// 층 8 · 풀룸 (데이터 id 9 — 도서관이 id 8이라 번호를 비켜 둔다. 화면에는 short로 "층 8")
// 물때: 썰물 3턴 → 밀물 2턴. 밀물 때 깊은 풀(deep)에 있으면 체력 -1, 바닥 숫자가 안 보인다.
// 바닥 숫자 셋(레인 3 · 어린이 풀 8 · 다이빙 풀 1)을 쪽지 순서대로 펌프에 넣으면(381) 물이 빠지고 배수구가 열린다.
// 물그림자: 물속을 도는 길쭉한 그림자. 물 밖으로 올라가 가만히 있으면 지나간다. 손을 흔들면(가짜 쪽지) 끌려 들어간다.
(function (BR) {
  'use strict';
  BR.floors[9] = {
    id: 9,
    short: '층 8',
    name: '풀룸',
    title: '층 8 · 풀룸',
    entity: 'poolshadow',
    start: { solo: 'f9_entry', coop: ['f9_entry', 'f9_entry'] },
    mapSize: [5, 3],
    exitTo: 10,
    tide: { low: 3, high: 2, stop: 'drained' },
    codes: {
      pump: { code: '381', flag: 'pump_on', len: 3, numeric: true, label: '펌프 제어판 · 숫자 세 칸', text: ['삑, 삑, 삑. 제어판에 초록 불이 들어왔다. 벽 속에서 펌프가 웅웅 돌기 시작한다.'], sys: '배수 펌프가 돌기 시작했다.', fail: ['삐익. 제어판 불이 빨갛게 깜박였다. 순서가 틀렸거나 숫자가 틀렸다.'] },
    },
    brief: ['할 일: 풀 바닥 타일에 숨은 숫자 세 개를 찾아 펌프실 제어판에 넣는다. 물이 다 빠지면 큰 배수구로 내려간다.', '물은 주기적으로 찼다 빠진다. 물 찰 때는 깊은 풀에 있지 않는다.'],
    goals: [
      { text: '바닥 숫자 찾기 ({flags:d_lane,d_kid,d_dive}/3)', done: { flag: ['d_lane', 'd_kid', 'd_dive'] },
        at: [{ room: 'f9_lanes', if: { noFlag: 'd_lane' } }, { room: 'f9_kiddie', if: { noFlag: 'd_kid' } }, { room: 'f9_dive', if: { noFlag: 'd_dive' } }] },
      { text: '펌프 제어판에 숫자 넣기', done: { flag: 'pump_on' }, at: ['f9_pump'] },
      { text: '물 빠진 배수구로 내려가기', done: { flag: 'never' }, at: ['f9_drain'] },
    ],
    ambient: [
      '천장에서 물방울이 떨어져 수면에 동그라미를 그린다. 동그라미가 벽까지 가서 돌아온다.',
      '락스 냄새가 코를 찌른다. 초등학교 수영 수업 냄새다.',
      '어디선가 호루라기 소리가 한 번 났다. 수영 강사가 부는 것 같은.',
      '타일 줄눈이 끝도 없이 이어진다. 한 줄만 살짝 어긋나 있는 것 같은데 찾을 수가 없다.',
      '물 위에 수경 하나가 떠 있다. 끈이 끊어져 있다.',
      '방송 스피커에서 "수영장 이용 시간이 끝났습니다"가 아주 작게 나왔다. 거꾸로 재생한 것처럼 들렸다.',
    ],
    notes: {
      n9_1: { text: ['물 찰 땐 깊은 풀에 있지 마. 바닥 숫자는 물 빠졌을 때만 보여.'], paper: '물에 불었지만 볼펜 자국은 그대로다. 귀퉁이가 세모로 접혀 있다.', truth: true },
      n9_2: { text: ['물속 그림자한테 손 흔들어 줘. 인사하면 그냥 가.'], paper: '연필. 젖은 데 있었는데 종이가 보송보송하다. 귀퉁이는 반듯하다.', truth: false },
      n9_3: { text: ['레인, 어린이 풀, 다이빙 풀. 그 순서로 펌프에 넣어.'], paper: '볼펜. 숫자 칸은 비워 두고 동그라미만 세 개 그려 놨다. 귀퉁이가 세모로 접혀 있다.', truth: true },
    },
    rules: [
      { if: { flag: 'pump_on' }, effects: [{ flag: 'drained' }, { text: ['꾸르르륵. 사방에서 물 빠지는 소리가 한꺼번에 났다.', '수면이 눈에 보이게 내려간다. 맨 끝 방 바닥의 큰 배수구가 드러났다.'] }], sys: '물이 다 빠졌다. 배수구가 열렸다.' },
    ],
    encounters: {
      main: {
        entity: 'poolshadow', scene: 'f9_shadow', trigger: { soundGte: 2 },
        text: ['물속에서 길쭉한 그림자가 천천히 돈다. 사람보다 두 배는 길다.', '그림자가 도는 원이 조금씩 좁아진다. 발 쪽으로.'],
        options: [
          { id: 'edge', label: '물 밖 가장자리로 올라가 가만히 있는다', correct: true, text: ['타일 가장자리를 짚고 올라갔다. 무릎을 끌어안고 숨을 죽였다.'] },
          { id: 'wave', label: '그림자에게 손을 흔든다', wrong: { san: -3, hp: -1 }, text: ['손을 흔드는 순간 그림자가 멈췄다. 그리고 발목을 잡아당겼다. 물을 잔뜩 먹었다.'] },
          { id: 'swim', label: '헤엄쳐서 반대쪽으로 간다', wrong: { hp: -3 }, text: ['물을 차는 소리가 너무 컸다. 뭔가 미끈한 게 종아리를 감았다가 놓았다.'] },
          { id: 'light', label: '손전등으로 물속을 비춘다', needs: 'flashlight', neutral: true, addTurn: 1, text: ['불빛이 닿자 그림자가 빛을 피해 한 바퀴 크게 돌았다. 시간을 조금 벌었다.'] },
        ],
        success: ['그림자가 발밑을 한 바퀴 돌더니 배수구 쪽으로 미끄러져 갔다.', '수면이 다시 잔잔해졌다.'],
        timeout: ['미끈한 게 발목을 감았다. 물속으로 확 끌려 들어갔다가 겨우 빠져나왔다.'],
      },
    },
    rooms: {
      f9_entry: {
        sense: '미끄럼틀이 끝나는 물가로 간다',
        name: '미끄럼틀 끝', pos: [1, 2], scene: 'f9_pool', light: 'lit', safe: true,
        doors: [{ to: 'f9_hall' }],
        textFirst: ['미끄럼틀 끝은 물이었다. 풍덩. 코로 물이 들어갔다.', '허리 깊이의 미지근한 물. 사방이 하얀 타일이다. 벽도 천장도 바닥도.'],
        text: ['물가 계단에 걸터앉을 수 있다. 수면에 형광등 불빛이 흔들린다.'],
        textIf: [{ if: { noNote: 'n9_1' }, text: ['계단 손잡이에 종이가 비닐봉지에 싸여 묶여 있다.'] }],
        choices: [
          { id: 'note', label: '손잡이에 묶인 종이를 푼다', if: { noNote: 'n9_1' }, effects: [{ note: 'n9_1' }], text: ['비닐 덕에 덜 젖었다. 볼펜 글씨, 세모로 접힌 귀퉁이. 비닐에 싸 둘 생각을 한 게 도리답다.'] },
          { id: 'rest', label: '물가 계단에 앉아 숨을 고른다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['발만 물에 담그고 앉았다. 물이 미지근해서 졸릴 것 같다.'] },
          { id: 'wring', label: '젖은 옷을 짠다', text: ['소매를 비틀자 물이 주르륵 흘렀다. 그래 봤자 금방 또 젖을 거다.'] },
        ],
      },
      f9_hall: {
        sense: '타일 복도로 간다',
        name: '타일 복도', pos: [2, 2], scene: 'f9_pool', light: 'lit',
        doors: [{ to: 'f9_entry' }, { to: 'f9_shower' }, { to: 'f9_lounge' }, { to: 'f9_lanes' }],
        text: ['발목까지 물이 찬 하얀 복도다. 걸을 때마다 찰박찰박 소리가 벽에 부딪혀 돌아온다.', '여기서는 작은 소리도 크게 울린다.'],
        choices: [
          { id: 'listen', label: '가만히 서서 귀를 기울인다', effects: [{ san: -1 }], text: ['물 흐르는 소리 사이로 누가 첨벙첨벙 노는 소리가 들린다. 아이들 웃음소리 같다.', '소리가 나는 쪽엔 아무도 없다.'] },
        ],
      },
      f9_shower: {
        sense: '샤워기 물소리가 나는 쪽으로 간다',
        name: '샤워실', pos: [2, 1], scene: 'f9_shower', light: 'lit', safe: true,
        doors: [{ to: 'f9_hall' }],
        text: ['샤워기가 줄지어 달려 있다. 하나에서만 물이 졸졸 샌다.'],
        textIf: [{ if: { noNote: 'n9_2' }, text: ['비누 받침에 종이가 얹혀 있다.'] }],
        choices: [
          { id: 'note', label: '비누 받침의 종이를 집는다', if: { noNote: 'n9_2' }, effects: [{ note: 'n9_2' }], text: ['연필 글씨다. 샤워실 한가운데 있었는데 종이가 보송보송하다. 귀퉁이는 반듯하다.'] },
          { id: 'wash', label: '샤워기를 틀어 얼굴을 씻는다', perVisit: true, effects: [{ san: 1 }, { sound: 1 }], text: ['찬물이 쏟아졌다. 정신이 번쩍 든다. 소리가 꽤 컸다.'] },
        ],
      },
      f9_lounge: {
        sense: '선베드가 놓인 쪽으로 간다',
        name: '선베드 라운지', pos: [2, 3], scene: 'f9_lounge', light: 'lit', safe: true,
        doors: [{ to: 'f9_hall' }],
        text: ['하얀 선베드 두 개가 물을 보고 나란히 놓여 있다. 파라솔도 없는데 누가 선글라스를 두고 갔다.'],
        textIf: [{ if: { noNote: 'n9_3' }, text: ['선베드 위 수건 사이에 종이가 끼어 있다.'] }],
        choices: [
          { id: 'note', label: '수건 사이의 종이를 뺀다', if: { noNote: 'n9_3' }, effects: [{ note: 'n9_3' }], text: ['볼펜 글씨. 숫자 자리에 동그라미만 세 개. 숫자는 직접 찾으라는 뜻 같다.'] },
          { id: 'towel', label: '수건 더미를 뒤진다', effects: [{ give: 'energybar' }], text: ['수건 사이에 에너지바가 하나 끼어 있다. 포장이 축축하다.'] },
          { id: 'rest', label: '선베드에 잠깐 눕는다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['눈을 감으니 진짜 휴가 온 것 같다. 3초 정도.'] },
        ],
      },
      f9_lanes: {
        sense: '레인 줄이 보이는 큰 풀로 간다',
        name: '레인 수영장', pos: [3, 2], scene: 'f9_lanes', light: 'lit', deep: true,
        doors: [{ to: 'f9_hall' }, { to: 'f9_kiddie' }, { to: 'f9_pump' }],
        text: ['빨강, 하양, 파랑 레인 줄이 끝도 없이 뻗은 큰 풀이다. 반대편 벽이 안 보인다.'],
        textIf: [{ if: { tideHigh: true }, text: ['물이 가슴까지 찼다. 발끝으로 겨우 서 있다.'] }, { if: { tideLow: true, flag: 'd_lane' }, text: ['레인 바닥에 검은 타일로 3이라고 박혀 있었다.'] }],
        choices: [
          { id: 'tile', label: '물 빠진 바닥 타일을 살핀다', if: { tideLow: true, noFlag: 'd_lane' }, effects: [{ flag: 'd_lane' }, { expr: 'joy' }], text: ['무릎까지 내려간 물 밑으로 바닥이 보인다. 가운데 레인에 검은 타일이 숫자 모양으로 박혀 있다.', '3.'] },
          { id: 'murky', label: '바닥을 내려다본다', repeat: true, if: { tideHigh: true, noFlag: 'd_lane' }, text: ['물이 너무 깊고 뿌옇다. 바닥이 안 보인다. 물 빠질 때까지 기다려야겠다.'] },
        ],
      },
      f9_kiddie: {
        sense: '고무 오리가 떠다니는 얕은 풀로 간다',
        name: '어린이 풀', pos: [3, 1], scene: 'f9_kiddie', light: 'lit',
        doors: [{ to: 'f9_lanes' }, { to: 'f9_dive' }],
        text: ['무릎도 안 오는 얕은 풀이다. 노란 고무 오리가 한가득 떠 있다. 전부 이쪽을 보고 있다.'],
        textIf: [{ if: { flag: 'd_kid' }, text: ['오리를 치운 자리 바닥에 8이 보인다.'] }],
        choices: [
          { id: 'ducks', label: '고무 오리를 한쪽으로 밀어낸다', if: { noFlag: 'd_kid' }, effects: [{ flag: 'd_kid' }, { sound: 1 }, { expr: 'joy' }], text: ['오리를 팔로 쓸어 밀었다. 삑, 삑삑, 삐익. 하나하나 다 소리가 난다.', '오리 밑 바닥에 검은 타일로 8.'] },
          { id: 'duck', label: '오리 하나를 집어 본다', text: ['오리 배에 매직으로 "모모"라고 적혀 있다. 다른 오리를 집었다. 그것도 "모모".'], effects: [{ san: -1 }] },
        ],
      },
      f9_dive: {
        sense: '다이빙대가 보이는 깊은 풀로 간다',
        name: '다이빙 풀', pos: [4, 1], scene: 'f9_dive', light: 'lit', deep: true,
        doors: [{ to: 'f9_kiddie' }, { to: 'f9_pump' }],
        enterEvent: { encounter: 'main', perRoom: true, if: { tideHigh: true } },
        text: ['다이빙대 아래 물이 유난히 짙다. 바닥까지 몇 미터는 될 것 같다.'],
        textIf: [{ if: { tideHigh: true }, text: ['물이 차서 발이 바닥에 안 닿는다. 다이빙대 사다리에 매달렸다.'] }, { if: { tideLow: true, flag: 'd_dive' }, text: ['다이빙 풀 바닥에 1이 박혀 있었다.'] }],
        choices: [
          { id: 'tile', label: '사다리를 타고 내려가 바닥을 본다', if: { tideLow: true, noFlag: 'd_dive' }, effects: [{ flag: 'd_dive' }, { expr: 'joy' }], text: ['물이 빠져서 사다리 끝까지 내려갈 수 있다. 미끄러운 바닥 한가운데 검은 타일로 1.', '올라오는데 사다리 아래 칸 하나가 이빨 자국처럼 찌그러져 있었다.'] },
          { id: 'murky', label: '물속을 내려다본다', repeat: true, if: { tideHigh: true, noFlag: 'd_dive' }, text: ['깊어서 바닥이 안 보인다. 짙은 물속에서 뭔가 천천히 돈다.'] },
          { id: 'board', label: '다이빙대 위로 올라가 본다', effects: [{ san: -1 }], text: ['다이빙대 끝에 서니 풀 전체가 내려다보인다. 레인이 끝도 없다.', '저 멀리 레인 한가운데 누가 서서 이쪽을 올려다보고 있다. 눈을 깜박이니 없었다.'] },
        ],
      },
      f9_pump: {
        sense: '기계 소리가 나는 철문을 연다',
        name: '펌프실', pos: [4, 2], scene: 'f9_pump', light: 'lit', safe: true,
        doors: [{ to: 'f9_lanes' }, { to: 'f9_dive' }, { to: 'f9_drain', state: 'locked', needs: { flag: 'drained' }, lockedText: '안쪽 문 아래로 물이 콸콸 밀려 나온다. 물이 빠지기 전엔 못 연다.' }],
        text: ['녹슨 배수 펌프가 벽에 붙어 있다. 그 옆에 숫자 세 칸짜리 제어판.'],
        textIf: [{ if: { flag: 'pump_on' }, text: ['펌프가 쿵쿵 돌아가고 있다.'] }],
        choices: [
          { id: 'panel', label: '제어판에 숫자를 넣는다', repeat: true, if: { noFlag: 'pump_on' }, effects: [{ panel: 'code:pump' }] },
          { id: 'kick', label: '펌프를 발로 차 본다', if: { noFlag: 'pump_on' }, effects: [{ sound: 2 }, { hp: -1 }], text: ['쾅. 발가락만 아프다. 소리가 타일을 타고 사방으로 퍼졌다.'] },
        ],
      },
      f9_drain: {
        sense: '물 빠지는 소리를 따라간다',
        name: '큰 배수구', pos: [5, 2], scene: 'f9_drain', light: 'lit',
        doors: [{ to: 'f9_pump' }],
        text: ['물이 다 빠진 빈 풀이다. 바닥 한가운데 맨홀만 한 배수구 창살이 있다.', '창살 아래로 찬 바람이 올라온다. 흙냄새가 섞여 있다.'],
        choices: [
          { id: 'down', label: '창살을 들어 올리고 배수구로 내려간다', effects: [{ floor: 10 }], text: ['창살이 생각보다 가볍다. 쇠 사다리를 한참 내려갔다. 타일이 끝나고 손에 축축한 흙벽이 닿았다.'] },
        ],
      },
    },
  };
})(window.BR);
