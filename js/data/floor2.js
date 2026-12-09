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
    brief: ['할 일: 쪽지 세 장에서 밑줄 친 글자를 하나씩 모아 허브 단말기에 넣는다. 그러면 게이트가 열리고 파이프 복도로 나갈 수 있다.', '불은 주기적으로 나간다. 꺼져 있는 동안엔 문이 두 개 달린 방에 있어야 한다.'],
    goals: [
      { text: '밑줄 친 쪽지 모으기 ({notes}/3)', done: { any: [{ note: ['n2_a', 'n2_b', 'n2_c'] }, { flag: 'term_ok' }] },
        at: [{ room: 'f2_roomA', if: { noNote: 'n2_a' } }, { room: 'f2_roomB', if: { noNote: 'n2_b' } }, { room: 'f2_east', if: { noNote: 'n2_c' } }] },
      { text: '허브 단말기에 세 글자 넣기', done: { flag: 'term_ok' }, at: ['f2_hub'] },
      { text: '게이트 1 열기', done: { flag: 'gate1_open' }, at: ['f2_gate'] },
      { text: '파이프 복도로 나가기', done: { flag: 'never' }, at: ['f2_pipes'] },
    ],
    ambient: [
      '불이 들어올 때마다 형광등이 한 박자씩 늦게 켜진다. 꼭 누가 스위치를 하나하나 올리는 것처럼.',
      '벽 너머에서 냉장고 돌아가는 소리가 났다. 이 층에 냉장고가 있을 리가 없다.',
      '바닥에 운동화 자국이 찍혀 있다. 도리 신발이랑 사이즈가 같다.',
      '천장 스피커에서 지직거리는 소리가 잠깐 났다. 무슨 말인지는 못 알아들었다.',
      '정전이 지나간 자리마다 공기가 조금씩 차가워진다.',
    ],
    notes: {
      n2_a: { text: ['불 꺼지면 아무 소리도 안 ', { u: '들' }, '리게 해.'], paper: '볼펜. 귀퉁이가 세모로 접혀 있다.', truth: true },
      n2_b: { text: ['그건 빛을 따라와. 불빛 던져 주니까 그쪽으로 갔', { u: '었' }, '어.'], paper: '볼펜으로 눌러 써서 뒷면이 오돌토돌하다. 귀퉁이가 세모로 접혀 있다.', truth: true },
      n2_c: { text: ['나 네 목소리 알', { u: '어' }, '. 불러 줄게.'], paper: '연필. "알아"를 "알어"라고 썼다. 귀퉁이는 반듯하고 종이가 따뜻하다.', truth: false },
    },
    encounters: {
      main: {
        entity: 'smiler', scene: 'f2_smiler', sceneLow: 'f2_smiler_many', trigger: { soundGte: 3 },
        text: ['깜깜한 데 흰 점 두 개가 떠 있다. 눈높이보다 조금 높이.', '그 밑으로 이가 한 줄 드러난다. 웃는 입이 계속 옆으로 찢어진다.'],
        options: [
          { id: 'run', label: '돌아서서 뛴다', wrong: { hp: -3 }, text: ['등 뒤에서 웃음소리가 바짝 따라붙었다. 뭔가 발목을 확 낚아챘다.'] },
          { id: 'back', label: '눈을 마주친 채 천천히 뒷걸음질한다', correct: true },
          { id: 'throw', label: '손전등을 켜서 멀리 던진다', needs: 'flashlight', correct: true, effects: [{ take: 'flashlight' }], text: ['손전등이 바닥을 데굴데굴 굴러간다. 흰 점들이 빛을 따라 고개를 돌렸다.'] },
          { id: 'close', label: '눈을 감고 그냥 지나간다', wrong: { san: -3 }, text: ['눈을 감아도 보인다. 눈꺼풀 안쪽에 그 웃음이 그대로 있다.'] },
        ],
        success: ['눈을 떼지 않고 한 걸음, 또 한 걸음 물러났다.', '흰 점 두 개가 어둠 속으로 천천히 가라앉았다.'],
        timeout: ['이가 가까워진다. 숨결이 얼굴에 닿았다. 비린내가 난다.'],
      },
    },
    rooms: {
      f2_hub: {
        sense: '기계 소리가 큰 쪽으로 간다',
        name: '허브', pos: [3, 2], scene: 'f2_hub', light: 'lit', safe: true, emergency: true,
        doors: [{ to: 'f2_west' }, { to: 'f2_north' }, { to: 'f2_east' }, { to: 'f2_south' }],
        textFirst: ['엘리베이터 문이 열리자 기계 소리가 한꺼번에 쏟아져 들어온다.', '형광등이 일정하게 꺼졌다가 켜진다. 숫자를 세 보니 둘 켜지고 하나 꺼진다.'],
        text: ['방 한가운데 단말기가 놓여 있다. 초록 화면에 커서가 깜박인다. 빈칸이 세 개.'],
        textIf: [{ if: { flag: 'term_ok' }, text: ['단말기 화면에 "게이트 1"이라고 떠 있다.'] }],
        choices: [
          { id: 'term', label: '단말기에 글자를 넣는다', repeat: true, if: { noFlag: 'term_ok' }, effects: [{ panel: 'code' }] },
          { id: 'rest', label: '불빛 밑에서 숨을 고른다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['기계 소리에 맞춰서 숨을 쉰다. 들이쉬고, 내쉬고. 조금 낫다.'] },
        ],
      },
      f2_west: {
        sense: '스프레이 냄새가 나는 복도로 간다',
        name: '서쪽 복도', pos: [2, 2], scene: 'f2_hall', light: 'lit', emergency: true,
        doors: [{ to: 'f2_hub' }, { to: 'f2_roomA' }],
        text: ['벽에 스프레이로 화살표가 그려져 있다. 반은 누가 손바닥으로 문질러 지웠다.'],
        choices: [
          { id: 'look', label: '화살표 방향을 따라가 본다', text: ['화살표 끝에 방이 하나 있다. 문이 두 개 달린 방이다.'] },
        ],
      },
      f2_roomA: {
        sense: '불이 꺼지지 않는 방으로 간다',
        name: '두 문 방 A', pos: [1, 2], scene: 'f2_twodoor', light: 'lit', safe: true,
        doors: [{ to: 'f2_west' }, { to: 'f2_south' }],
        text: ['양쪽 벽에 문이 하나씩 있다. 이 방은 불이 안 나간다.'],
        textIf: [{ if: { noNote: 'n2_a' }, text: ['문틀 틈에 종이가 꽂혀 있다.'] }],
        choices: [
          { id: 'note', label: '문틀에 꽂힌 종이를 뺀다', if: { noNote: 'n2_a' }, effects: [{ note: 'n2_a' }], text: ['볼펜 글씨, 세모로 접힌 귀퉁이. 한 글자에만 밑줄이 그어져 있다.'] },
        ],
      },
      f2_north: {
        sense: '형광등이 흔들리는 복도로 간다',
        name: '북쪽 복도', pos: [3, 1], scene: 'f2_hall', light: 'lit', emergency: true,
        doors: [{ to: 'f2_hub' }, { to: 'f2_roomB' }],
        text: ['갓도 없는 형광등이 전선 하나에 매달려 흔들린다. 바람은 안 부는데.'],
        choices: [
          { id: 'listen', label: '가만히 귀를 기울인다', effects: [{ san: -1 }], text: ['기계 소리 밑에 다른 소리가 깔려 있다. 이를 가는 소리 같다. 아주 많이.'] },
        ],
      },
      f2_roomB: {
        sense: '의자 넘어지는 소리가 난 방으로 간다',
        name: '두 문 방 B', pos: [4, 1], scene: 'f2_twodoor', light: 'lit', safe: true,
        doors: [{ to: 'f2_north' }, { to: 'f2_east' }],
        text: ['여기도 문이 두 개다. 접이식 의자 하나가 바닥에 엎어져 있다.'],
        textIf: [{ if: { noNote: 'n2_b' }, text: ['의자 밑에 종이가 깔려 있다.'] }],
        choices: [
          { id: 'note', label: '의자 밑의 종이를 꺼낸다', if: { noNote: 'n2_b' }, effects: [{ note: 'n2_b' }], text: ['밑줄 친 글자가 하나 있다. 이 글씨, 아무리 봐도 도리 글씨다. 받침 ㅆ을 유난히 크게 쓰는 것까지.'] },
          { id: 'box', label: '구석 공구함을 열어 본다', effects: [{ give: 'battery' }], text: ['공구함을 기울이자 건전지 하나가 굴러 나왔다.'] },
        ],
      },
      f2_east: {
        sense: '썩은 냄새가 나는 쪽으로 간다',
        name: '기계실', pos: [4, 2], scene: 'f2_pipes', light: 'lit', emergency: true,
        doors: [{ to: 'f2_hub' }, { to: 'f2_roomB' }, { to: 'f2_gate' }],
        text: ['굵은 파이프가 벽을 타고 지나간다. 음식물 쓰레기 같은 냄새가 난다.'],
        textIf: [{ if: { noNote: 'n2_c' }, text: ['파이프 이음매 사이에 종이가 끼어 있다.'] }],
        choices: [
          { id: 'note', label: '파이프 사이의 종이를 빼낸다', if: { noNote: 'n2_c' }, effects: [{ note: 'n2_c' }], text: ['연필 글씨. 종이가 사람 체온처럼 따뜻하다. 밑줄 친 글자가 하나 있다.'] },
          { id: 'crate', label: '드럼통 뒤를 뒤진다', effects: [{ give: 'almond' }], text: ['드럼통 뒤에 아몬드워터가 한 병 숨겨져 있다. 누가 일부러 둔 것 같다.'] },
        ],
      },
      f2_south: {
        sense: '유리 밟히는 소리가 나는 복도로 간다',
        name: '남쪽 복도', pos: [3, 3], scene: 'f2_hall', light: 'lit', emergency: true,
        doors: [{ to: 'f2_hub' }, { to: 'f2_roomA' }, { to: 'f2_roomC' }],
        text: ['바닥에 유리 조각이 깔려 있다. 형광등 깨진 거다. 밟으면 소리가 난다.'],
        choices: [
          { id: 'sweep', label: '발로 유리를 밀어서 치운다', effects: [{ sound: 1 }], text: ['자그락자그락. 조심한다고 했는데 소리가 꽤 컸다.'] },
        ],
      },
      f2_roomC: {
        sense: '벽에 숫자가 보이는 방으로 간다',
        name: '두 문 방 C', pos: [2, 3], scene: 'f2_twodoor', light: 'lit', safe: true,
        doors: [{ to: 'f2_south' }, { to: 'f2_gate' }],
        text: ['문이 두 개다. 벽에 페인트로 1이라고 크게 써 놨다.'],
        choices: [
          { id: 'look', label: '숫자를 가까이서 본다', text: ['페인트가 흘러내린 채로 말랐다. 1자 끝을 살짝 꺾는 버릇이 쪽지 글씨랑 똑같다.'] },
        ],
      },
      f2_gate: {
        sense: '셔터가 보이는 쪽으로 간다',
        name: '게이트 홀', pos: [4, 3], scene: 'f2_gate', light: 'lit', emergency: true,
        doors: [{ to: 'f2_east' }, { to: 'f2_roomC' }, { to: 'f2_pipes', state: 'locked', needs: { flag: 'gate1_open' }, lockedText: '게이트 1 셔터가 내려와 있다.' }],
        text: ['셔터 세 개가 나란히 내려와 있다. 위에 1, 2, 3.'],
        textIf: [{ if: { noFlag: 'term_ok' }, text: ['셔터마다 작은 빨간 불이 들어와 있다.'] }],
        choices: [
          { id: 'g1', label: '게이트 1을 올린다', if: { flag: 'term_ok', noFlag: 'gate1_open' }, effects: [{ flag: 'gate1_open' }, { open: 'f2_pipes' }, { expr: 'joy' }], text: ['셔터가 덜컹덜컹 말려 올라간다. 그 너머로 파이프가 줄줄이 지나가는 복도가 보인다.'] },
          { id: 'g2', label: '게이트 2를 올린다', if: { flag: 'term_ok' }, effects: [{ sound: 1 }], text: ['셔터 뒤는 그냥 콘크리트 벽이다. 쇳소리만 쩌렁 울렸다.'] },
          { id: 'g3', label: '게이트 3을 올린다', if: { flag: 'term_ok' }, effects: [{ sound: 1 }, { san: -1 }], text: ['셔터 너머에 지금 서 있는 이 게이트 홀이 또 있다. 저쪽에도 누가 셔터를 올리고 있었다.', '얼른 도로 내렸다.'] },
          { id: 'shake', label: '셔터를 잡고 흔든다', if: { noFlag: 'term_ok' }, effects: [{ sound: 1 }], text: ['잠겨 있다. 철판 울리는 소리만 사방으로 퍼진다.'] },
        ],
      },
      f2_pipes: {
        sense: '열린 셔터 너머로 간다',
        name: '파이프 복도', pos: [5, 3], scene: 'f2_pipes', light: 'lit', safe: true,
        doors: [{ to: 'f2_gate' }],
        text: ['파이프가 끝도 없이 이어진다. 이음매마다 뜨거운 김이 샌다.', '멀리서 변압기 같은 웅웅 소리가 들린다.'],
        choices: [
          { id: 'go', label: '파이프를 따라 내려간다', effects: [{ floor: 3 }], text: ['파이프 사이로 몸을 비집고 들어간다. 갈수록 공기가 끈적해진다.'] },
        ],
      },
    },
  };
})(window.BR);
