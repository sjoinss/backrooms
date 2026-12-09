// 층 0 — 로비 (튜토리얼). 형식은 docs/데이터형식.md 참고.
(function (BR) {
  'use strict';
  BR.floors[0] = {
    id: 0,
    name: '로비',
    title: '층 0 · 로비',
    entity: 'bacteria',
    start: { solo: 'f0_start', coop: ['f0_start', 'f0_doors'] },
    mapSize: [6, 3],
    exitTo: 1,
    brief: ['할 일: 사다리 부품 네 개를 모아 사다리를 세우고, 천장 구멍 속 열쇠로 나무 문을 연다. 구멍 방을 건너 환기구로 나간다.'],
    goals: [
      { text: '사다리 부품 모으기 ({count:ladder_part}/4)', done: { any: [{ has: ['ladder_part', 4] }, { has: 'ladder' }, { flag: 'ladder_up' }] },
        at: [{ room: 'f0_start', if: { noNote: 'n0_1' } }, { room: 'f0_flicker', if: { note: 'n0_1', noFlag: 'p_hidden' } }, { room: 'f0_dry', if: { noFlag: 'p_dry' } }, { room: 'f0_red', if: { noFlag: 'p_red' } }, { room: 'f0_arch', if: { noFlag: 'p_arch' } }] },
      { text: '부품 네 개를 맞춰 사다리 만들기', done: { any: [{ has: 'ladder' }, { flag: 'ladder_up' }] } },
      { text: '천장 구멍에 사다리 세우기', done: { flag: 'ladder_up' }, at: ['f0_ladder'] },
      { text: '사다리를 올라 열쇠 꺼내기', done: { flag: 'got_key0' }, at: ['f0_ladder'] },
      { text: '나무 문을 열고 구멍 방 건너기', done: { flag: 'pit_crossed' }, at: ['f0_pits'] },
      { text: '환기구로 나가기', done: { flag: 'never' }, at: ['f0_vent'] },
    ],
    // 어느 방에서나 보이는 선택지
    anywhere: [
      { id: 'assemble', label: '사다리 부품 네 개를 맞춘다', if: { has: ['ladder_part', 4] }, repeat: true, effects: [{ take: 'ladder_part', n: 4 }, { give: 'ladder' }, { expr: 'joy' }], text: ['다리 둘, 가로대, 연결쇠. 딸깍 맞물린다. 사다리가 섰다.'] },
    ],
    notes: {
      n0_1: { text: ['전등이 깜박이는 방에서는 말하지 마라.'], truth: true },
      n0_2: { text: ['카펫이 젖은 곳은 걸어도 된다. 마른 곳이 위험하다.'], truth: false },
      n0_3: { text: ['사다리는 네 조각이다. 다섯 번째를 찾지 마라.'], truth: true },
    },
    encounters: {
      main: {
        entity: 'bacteria', scene: 'f0_bacteria', trigger: { soundGte: 2 }, once: true,
        text: ['모퉁이 너머에서 가는 다리가 하나 나온다. 또 하나.', '검고 마른 것이 천천히 고개를 돌린다.'],
        options: [
          { id: 'run', label: '반대쪽으로 달린다', wrong: { hp: -3 }, text: ['달리는 소리가 복도를 채운다. 무언가가 등을 긁고 지나간다.'] },
          { id: 'hide', label: '모퉁이에 숨어 숨을 멈춘다', correct: true },
          { id: 'light', label: '손전등을 비춘다', needs: 'flashlight', wrong: { hp: -3 }, text: ['빛이 닿자 그것이 곧장 달려든다.'] },
          { id: 'shout', label: '소리를 질러 쫓는다', wrong: { hp: -3 }, text: ['외침이 벽지에 먹힌다. 그것은 물러나지 않는다.'] },
        ],
        success: ['숨을 참는다. 가는 발소리가 바로 옆을 지나간다.', '멀어진다. 형광등 소리만 남았다.'],
        timeout: ['피할 곳을 찾기 전에 그것이 닿았다.'],
      },
    },
    rooms: {
      f0_start: {
        sense: '형광등 소리가 일정한 문을 연다',
        name: '떨어진 방', pos: [1, 1], scene: 'f0_hall', light: 'lit', safe: true,
        doors: [{ to: 'f0_flicker' }, { to: 'f0_wet' }],
        textFirst: ['문을 연 순간 바닥이 사라졌다.', '눈을 뜨자 젖은 카펫과 형광등 소리뿐이다. 휴대폰은 꺼져 있다.'],
        text: ['카펫이 젖어 있다. 발밑에서 물이 배어 나온다.', '형광등이 윙 소리를 낸다. 끊기지 않는다.'],
        textIf: [{ if: { noNote: 'n0_1' }, text: ['벽에 종이 한 장이 붙어 있다.'] }],
        enterOnce: [{ give: 'almond', n: 2 }, { give: 'flashlight' }, { sys: '가방에 아몬드워터 두 병과 손전등이 있다.' }],
        choices: [
          { id: 'note', label: '벽의 쪽지를 뗀다', if: { noNote: 'n0_1' }, effects: [{ note: 'n0_1' }], text: ['종이가 눅눅하다. 볼펜으로 꾹꾹 눌러 쓴 글씨.'] },
          { id: 'call', label: '모모를 부른다', if: { coop: true, noPflag: 'called' }, effects: [{ pflag: 'called' }, { sound: 1 }], text: ['목소리가 벽지에 먹힌다.', '멀리서 형광등이 한 번 깜박였다.'] },
          { id: 'rest', label: '벽에 기대 숨을 고른다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['윙 소리에 귀가 익는다.'] },
        ],
      },
      f0_flicker: {
        sense: '불빛이 깜박이는 쪽으로 간다',
        name: '깜박이는 복도', pos: [2, 1], scene: 'f0_hall', light: 'dim', flicker: true,
        doors: [{ to: 'f0_start' }, { to: 'f0_doors' }, { to: 'f0_dark' }],
        text: ['멀리서 형광등이 한 번 깜박였다.', '또 깜박인다. 일정하지 않다.'],
        choices: [
          { id: 'wait', label: '말없이 기다린다', if: { note: 'n0_1', noFlag: 'p_hidden' }, effects: [{ flag: 'p_hidden' }, { give: 'ladder_part' }, { expr: 'joy' }],
            text: ['숨을 죽인다. 깜박임 사이로 무언가 떨어지는 소리.', '들뜬 벽지 틈에 금속 가로대가 끼어 있다.'] },
          { id: 'speak', label: '소리 내어 이름을 부른다', effects: [{ sound: 2 }, { expr: 'surprise' }],
            text: ['목소리가 울리자 형광등이 크게 운다.', '멀리 무언가가 멈췄다.'] },
        ],
      },
      f0_wet: {
        sense: '축축한 냄새가 나는 문을 연다',
        name: '젖은 카펫 방', pos: [1, 2], scene: 'f0_hall', light: 'lit',
        doors: [{ to: 'f0_start' }, { to: 'f0_arch' }, { to: 'f0_dark' }],
        text: ['카펫이 군데군데 젖어 짙은 얼룩이 졌다.', '마른 곳과 젖은 곳이 바둑판처럼 섞여 있다.'],
        textIf: [{ if: { noNote: 'n0_2' }, text: ['얼룩 위에 쪽지가 떨어져 있다.'] }],
        choices: [
          { id: 'note', label: '바닥의 쪽지를 줍는다', if: { noNote: 'n0_2' }, effects: [{ note: 'n0_2' }], text: ['젖지 않은 종이. 누군가 일부러 여기에 둔 것 같다.'] },
          { id: 'wetwalk', label: '젖은 곳을 따라 걷는다', effects: [{ sound: 1 }, { expr: 'surprise' }], text: ['물이 발목까지 올라온다. 철벅, 소리가 크다.'] },
          { id: 'drywalk', label: '마른 곳을 골라 걷는다', text: ['카펫이 바스락거린다. 아무 일도 없다.'] },
          { id: 'box', label: '구석 상자를 연다', effects: [{ give: 'energybar' }], text: ['눅눅한 종이 상자. 에너지바 하나가 들어 있다.'] },
        ],
      },
      f0_doors: {
        sense: '복도가 갈라지는 쪽으로 간다',
        name: '갈림 복도', pos: [3, 1], scene: 'f0_doors', light: 'lit',
        doors: [{ to: 'f0_flicker' }, { to: 'f0_dry' }, { to: 'f0_ladder' }],
        text: ['양쪽 벽에 문이 하나씩 나 있다. 둘 다 어둡다.', '콘센트 하나가 바닥 가까이 박혀 있다.'],
        choices: [
          { id: 'outlet', label: '콘센트를 들여다본다', text: ['구멍 안이 깊다. 바람이 나온다.'] },
        ],
      },
      f0_dry: {
        sense: '먼지 냄새가 나는 문을 연다',
        name: '마른 방', pos: [4, 1], scene: 'f0_piece', sceneIf: [{ if: { flag: 'p_dry' }, scene: 'f0_hall' }], light: 'lit',
        doors: [{ to: 'f0_doors' }, { to: 'f0_red' }],
        text: ['바닥이 바싹 말라 있다. 먼지 냄새.'],
        textIf: [{ if: { noFlag: 'p_dry' }, text: ['구석에 금속 막대 하나가 놓여 있다.'] }],
        choices: [
          { id: 'take', label: '금속 막대를 줍는다', if: { noFlag: 'p_dry' }, effects: [{ flag: 'p_dry' }, { give: 'ladder_part' }, { expr: 'joy' }], text: ['사다리 다리 한쪽이다. 끝에 나사 구멍이 있다.'] },
        ],
      },
      f0_red: {
        sense: '붉은 빛이 새는 문을 연다',
        name: '붉은 방', pos: [5, 1], scene: 'f0_red', light: 'lit',
        doors: [{ to: 'f0_dry' }],
        enter: [{ san: -1 }],
        text: ['벽지가 붉다. 벗겨진 틈 아래가 더 붉다.', '카펫이 끈적하게 발에 붙는다.'],
        choices: [
          { id: 'peel', label: '벗겨진 벽지를 들춘다', if: { noFlag: 'p_red' }, effects: [{ flag: 'p_red' }, { give: 'ladder_part' }, { expr: 'joy' }], text: ['벽지 뒤에 연결쇠가 박혀 있다. 손가락이 붉게 물든다.'] },
          { id: 'breathe', label: '눈을 감고 숫자를 센다', perVisit: true, effects: [{ san: 1 }], text: ['하나, 둘, 셋. 붉은빛이 눈꺼풀 너머에 있다.'] },
        ],
      },
      f0_arch: {
        sense: '바람이 빠져나가는 쪽으로 간다',
        name: '아치 방', pos: [1, 3], scene: 'f0_arch', light: 'lit',
        doors: [{ to: 'f0_wet' }],
        text: ['정면 벽이 아치 모양으로 뚫려 있다. 안쪽은 어둡다.'],
        choices: [
          { id: 'grope', label: '아치 안을 더듬는다', if: { noFlag: 'p_arch' }, effects: [{ flag: 'p_arch' }, { give: 'ladder_part' }, { expr: 'joy' }], text: ['차가운 쇠붙이가 손에 걸린다. 사다리 가로대다.'] },
          { id: 'look', label: '아치 너머를 본다', text: ['어둠 속에 같은 방이 하나 더 있다. 그 너머에도.'], effects: [{ san: -1 }] },
        ],
      },
      f0_dark: {
        sense: '불빛이 끊긴 쪽으로 간다',
        name: '정전 구역', pos: [2, 2], scene: 'f0_hall', light: 'dark',
        doors: [{ to: 'f0_flicker' }, { to: 'f0_wet' }],
        enter: [{ san: -1 }],
        text: ['불이 없다. 발목까지 물이 고여 있다.', '소리가 거의 없다.'],
        textIf: [{ if: { noNote: 'n0_3' }, text: ['젖은 벽에 종이가 들러붙어 있다.'] }],
        choices: [
          { id: 'note', label: '젖은 벽의 쪽지를 뗀다', if: { noNote: 'n0_3' }, effects: [{ note: 'n0_3' }], text: ['글씨가 번졌지만 읽을 수 있다.'] },
          { id: 'fifth', label: '물속에서 다섯 번째 조각을 찾는다', if: { any: [{ has: ['ladder_part', 4] }, { has: 'ladder' }, { flag: 'ladder_up' }] },
            effects: [{ sound: 2 }, { expr: 'surprise' }], text: ['물속을 휘젓는다. 손끝에 아무것도 걸리지 않는다.', '대신, 무언가 물을 밟는 소리가 난다.'] },
          { id: 'torch', label: '손전등으로 바닥을 비춘다', if: { has: 'flashlight' }, effects: [{ sound: 1 }], text: ['물 위에 빛이 번진다. 바닥에는 카펫뿐이다.'] },
        ],
      },
      f0_ladder: {
        sense: '천장에서 바람이 내려오는 쪽으로 간다',
        name: '천장 구멍 방', pos: [4, 2], scene: 'f0_hall', sceneIf: [{ if: { flag: 'ladder_up' }, scene: 'f0_ladder' }], light: 'lit',
        doors: [{ to: 'f0_doors' }, { to: 'f0_pits', state: 'locked', needs: { has: 'key0' }, take: 'key0', lockedText: '나무 문이 잠겨 있다.', openText: '녹슨 열쇠가 돌아간다. 나무 문이 열린다.' }],
        text: ['천장 타일 하나가 없다. 네모난 어둠.', '안쪽 벽에 나무 문이 하나 있다.'],
        textIf: [{ if: { noFlag: 'got_key0' }, text: ['천장 구멍 안에서 무언가 반짝인다.'] }],
        choices: [
          { id: 'reach', label: '손을 뻗어 본다', if: { noFlag: 'ladder_up' }, text: ['닿지 않는다. 천장이 생각보다 높다.'] },
          { id: 'set', label: '사다리를 세운다', if: { has: 'ladder', noFlag: 'ladder_up' }, effects: [{ take: 'ladder' }, { flag: 'ladder_up' }], text: ['사다리를 구멍 아래에 세운다. 다리가 카펫에 살짝 묻힌다.'] },
          { id: 'climb', label: '사다리를 오른다', if: { flag: 'ladder_up', noFlag: 'got_key0' }, effects: [{ flag: 'got_key0' }, { give: 'key0' }, { expr: 'joy' }], text: ['천장 안은 먼지투성이다.', '손끝에 차가운 열쇠가 닿는다.'] },
        ],
      },
      f0_pits: {
        sense: '나무 문을 연다',
        name: '구멍 방', pos: [5, 2], scene: 'f0_pits', light: 'lit',
        doors: [{ to: 'f0_ladder' }, { to: 'f0_vent', needs: { pvar: ['pit', '>=', 3] }, lockedText: '바닥 구멍이 길을 막고 있다.' }],
        text: ['바닥이 군데군데 네모나게 빠져 있다.', '구멍 안은 몇 걸음 아래에서 빛이 끊긴다.'],
        textIf: [{ if: { pvar: ['pit', '>=', 3] }, text: ['건너편 바닥에 서 있다. 환기구 바람이 느껴진다.'] }],
        choices: [
          { id: 'climbup', label: '가장자리를 붙잡고 기어오른다', repeat: true, if: { pflag: 'hanging' }, effects: [{ unpflag: 'hanging' }, { hp: -1 }], text: ['손톱이 카펫을 긁는다. 겨우 올라섰다.'] },
          { id: 'rope', label: '밧줄을 내려 동료를 끌어올린다', repeat: true, if: { partnerHere: true, partnerPflag: 'hanging' }, effects: [{ partnerUnpflag: 'hanging' }, { sys: '{me}{ga} 밧줄로 {you}{reul} 끌어올렸다.' }], text: ['밧줄이 팽팽해진다. 손이 맞잡힌다.'] },
          { id: 'step', label: '천천히 한 걸음', repeat: true, if: { pvar: ['pit', '<', 3], noPflag: 'hanging' }, effects: [{ pvar: ['pit', 1] }], text: ['가장자리를 디딘다. 카펫 아래가 단단하다.'] },
          { id: 'breath', label: '숨 고르기', repeat: true, if: { pvar: ['pit', '<', 3], noPflag: 'hanging' }, effects: [{ san: 1 }], text: ['구멍을 내려다보지 않는다. 숨을 센다.'] },
          { id: 'hurry', label: '서두른다', repeat: true, if: { pvar: ['pit', '<', 3], noPflag: 'hanging' }, effects: [{ pvar: ['pit', 1] }, { sound: 1 }, { hp: -2 }, { pflag: 'hanging' }, { expr: 'surprise' }],
            text: ['발이 미끄러진다. 한쪽 다리가 구멍에 빠졌다.', '가장자리를 붙잡고 매달렸다.'] },
        ],
        onPvar: { pit: { 3: [{ flag: 'pit_crossed' }, { expr: 'joy' }, { text: ['마지막 구멍을 넘었다. 건너편이다.'] }] } },
      },
      f0_vent: {
        sense: '기계 냄새가 나는 건너편으로 간다',
        name: '환기구 앞', pos: [6, 2], scene: 'f0_vent', light: 'lit', safe: true,
        doors: [{ to: 'f0_pits' }],
        text: ['벽 아래에 금속 격자가 있다. 바람이 새어 나온다.', '기계 기름 냄새.'],
        choices: [
          { id: 'pry', label: '격자를 뜯어낸다', if: { noFlag: 'vent_open' }, effects: [{ flag: 'vent_open' }, { sound: 1 }], text: ['나사가 삭아 있다. 격자가 덜컹 빠진다.'] },
          { id: 'enter', label: '환기구로 들어간다', if: { flag: 'vent_open' }, effects: [{ floor: 1 }], text: ['좁은 관 안을 기어간다. 공기가 차가워진다.'] },
        ],
      },
    },
  };
})(window.BR);
