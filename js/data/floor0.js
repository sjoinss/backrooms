// 층 0 — 로비 (튜토리얼). 형식은 docs/데이터형식.md 참고.
// 쪽지 감별: 진짜(도리가 쓴 것)는 볼펜으로 눌러 쓰고 귀퉁이 하나를 세모로 접어 둔다. 가짜는 귀퉁이가 반듯하다.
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
    brief: ['할 일: 사다리 부품 네 개를 모아 맞추고, 천장 구멍에 세워서 열쇠를 꺼낸다. 열쇠로 나무 문을 열고 구멍 난 바닥을 건너 환기구로 나간다.'],
    goals: [
      { text: '사다리 부품 모으기 ({count:ladder_part}/4)', done: { any: [{ has: ['ladder_part', 4] }, { has: 'ladder' }, { flag: 'ladder_up' }] },
        at: [{ room: 'f0_start', if: { noNote: 'n0_1' } }, { room: 'f0_flicker', if: { note: 'n0_1', noFlag: 'p_hidden' } }, { room: 'f0_dry', if: { noFlag: 'p_dry' } }, { room: 'f0_red', if: { noFlag: 'p_red' } }, { room: 'f0_arch', if: { noFlag: 'p_arch' } }] },
      { text: '부품 네 개로 사다리 만들기', done: { any: [{ has: 'ladder' }, { flag: 'ladder_up' }] } },
      { text: '천장 구멍 밑에 사다리 세우기', done: { flag: 'ladder_up' }, at: ['f0_ladder'] },
      { text: '사다리 타고 올라가 열쇠 꺼내기', done: { flag: 'got_key0' }, at: ['f0_ladder'] },
      { text: '나무 문 열고 구멍 난 바닥 건너기', done: { flag: 'pit_crossed' }, at: ['f0_pits'] },
      { text: '환기구로 나가기', done: { flag: 'never' }, at: ['f0_vent'] },
    ],
    // 조용한 턴에 가끔 한 줄 (같은 줄은 한 번만)
    ambient: [
      '형광등 하나가 틱, 하고 소리를 냈다. 그게 끝이었다.',
      '카펫에서 오래 안 빤 걸레 냄새가 올라온다.',
      '벽지 이음매가 딱 한 군데 어긋나 있다. 거기만 무늬가 반 칸 밀렸다.',
      '어디선가 콘센트 타는 냄새가 났다가 금방 사라졌다.',
      '같은 모퉁이를 세 번째 도는 것 같다. 확신은 없다.',
      '천장 타일 한 장이 누렇게 젖어 처져 있다. 금방이라도 떨어질 것처럼.',
    ],
    // 어느 방에서나 보이는 선택지
    anywhere: [
      { id: 'assemble', label: '부품 네 개를 맞춰 본다', if: { has: ['ladder_part', 4] }, repeat: true, effects: [{ take: 'ladder_part', n: 4 }, { give: 'ladder' }, { expr: 'joy' }], text: ['다리 두 개를 세우고 가로대를 끼운다. 연결쇠는 손바닥으로 몇 번 쳐서 박았다.', '좀 흔들리긴 해도 사다리 꼴은 된다.'] },
    ],
    notes: {
      n0_1: { text: ['깜박이는 방에선 입 다물어. 진짜로.'], paper: '볼펜으로 꾹꾹 눌러 썼다. 귀퉁이 하나가 세모로 접혀 있다.', truth: true },
      n0_2: { text: ['젖은 데로 다녀. 마른 데가 위험해.'], paper: '연필 글씨. 글자 크기가 자로 잰 듯 똑같다. 귀퉁이는 반듯하다.', truth: false },
      n0_3: { text: ['사다리 조각은 네 개야. 다섯 번째는 찾지 마.'], paper: '물에 번졌지만 볼펜 자국이 뒷면까지 배었다. 귀퉁이가 세모로 접혀 있다.', truth: true },
    },
    encounters: {
      main: {
        entity: 'bacteria', scene: 'f0_bacteria', trigger: { soundGte: 2 }, once: true,
        text: ['모퉁이 너머로 다리 하나가 먼저 나온다. 사람 다리라기엔 너무 가늘고 길다.', '그다음에 몸이 따라 나왔다. 검고, 바싹 말라서 갈라져 있다. 머리 비슷한 게 이쪽으로 천천히 돌아간다.'],
        options: [
          { id: 'run', label: '반대쪽으로 뛴다', wrong: { hp: -3 }, text: ['세 걸음도 못 가서 등이 확 긁혔다. 옷이 찢어진 게 느껴진다.'] },
          { id: 'hide', label: '모퉁이 뒤에 붙어 숨을 참는다', correct: true },
          { id: 'light', label: '손전등을 비춘다', needs: 'flashlight', wrong: { hp: -3 }, text: ['불빛이 닿는 순간 그게 이쪽으로 뛰어왔다. 빛을 보고 온 거다.'] },
          { id: 'shout', label: '소리를 질러 쫓아 본다', wrong: { hp: -3 }, text: ['목소리가 생각보다 작게 나왔다. 그건 물러나지 않았다.'] },
        ],
        success: ['벽에 등을 붙이고 숨을 참는다. 바로 옆에서 카펫 밟는 소리가 났다. 사각, 사각.', '소리가 멀어지고 나서야 숨을 쉬었다. 폐가 아프다.'],
        timeout: ['어디 숨을지 고르는 사이에 그게 먼저 왔다.'],
      },
    },
    rooms: {
      f0_start: {
        sense: '형광등 소리가 고르게 나는 문을 연다',
        name: '떨어진 방', pos: [1, 1], scene: 'f0_hall', light: 'lit', safe: true,
        doors: [{ to: 'f0_flicker' }, { to: 'f0_wet' }],
        textFirst: ['창고 지하 복도 끝 문을 열었는데 발밑에 바닥이 없었다.', '정신을 차려 보니 젖은 카펫에 엎어져 있다. 휴대폰은 화면이 안 켜진다. 배터리가 80%는 남아 있었는데.'],
        text: ['카펫이 젖어서 무릎이 축축하다. 누르면 물이 배어 나온다.', '머리 위 형광등이 계속 웅웅거린다. 귀가 익을 만하면 소리가 조금 높아진다.'],
        textIf: [{ if: { noNote: 'n0_1' }, text: ['벽에 종이 한 장이 테이프로 붙어 있다.'] }],
        enterOnce: [{ give: 'almond', n: 2 }, { give: 'flashlight' }, { sys: '가방을 열어 봤다. 아몬드워터 두 병, 손전등 하나.' }],
        choices: [
          { id: 'note', label: '벽에 붙은 종이를 뗀다', if: { noNote: 'n0_1' }, effects: [{ note: 'n0_1' }], text: ['테이프가 눅눅해서 쉽게 떨어진다. 볼펜으로 세게 눌러 쓴 글씨다. 귀퉁이 하나가 세모로 접혀 있다.'] },
          { id: 'call', label: '{you}{reul} 크게 불러 본다', if: { coop: true, partnerAway: true, noPflag: 'called' }, effects: [{ pflag: 'called' }, { sound: 1 }, { partnerText: ['멀리서 {me} 목소리가 들렸다. "{you}!" {room} 쪽이다.'] }], text: ['"{you}!" 메아리가 없다. 소리가 어디론가 빨려 들어간 느낌이다.', '그래도 저쪽까지는 들렸을 거다.'] },
          { id: 'rest', label: '벽에 기대 숨을 고른다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['눈을 감고 열까지 센다. 웅웅거리는 소리가 조금 덜 거슬린다.'] },
        ],
      },
      f0_flicker: {
        sense: '불빛이 깜박이는 쪽으로 간다',
        name: '깜박이는 복도', pos: [2, 1], scene: 'f0_hall', light: 'dim', flicker: true,
        doors: [{ to: 'f0_start' }, { to: 'f0_doors' }, { to: 'f0_dark' }],
        text: ['형광등이 켜졌다 꺼졌다 한다. 박자가 안 맞아서 계속 신경이 쓰인다.', '불이 꺼지는 순간마다 복도가 조금씩 길어 보인다.'],
        choices: [
          { id: 'wait', label: '아무 말 없이 기다린다', if: { note: 'n0_1', noFlag: 'p_hidden' }, effects: [{ flag: 'p_hidden' }, { give: 'ladder_part' }, { expr: 'joy' }],
            text: ['입을 꾹 다물고 섰다. 몇 번째 깜박임에선가 툭, 하고 뭔가 떨어졌다.', '들뜬 벽지 틈에 쇠막대가 끼어 있다. 사다리 가로대다.'] },
          { id: 'speak', label: '소리 내서 이름을 부른다', effects: [{ sound: 2 }, { expr: 'surprise' }],
            text: ['이름을 부르자마자 형광등이 전부 한꺼번에 밝아졌다가 꺼졌다.', '복도 저쪽에서 뭔가가 걷다가 멈췄다.'] },
        ],
      },
      f0_wet: {
        sense: '축축한 냄새가 나는 문을 연다',
        name: '젖은 카펫 방', pos: [1, 2], scene: 'f0_hall', light: 'lit',
        doors: [{ to: 'f0_start' }, { to: 'f0_arch' }, { to: 'f0_dark' }],
        text: ['카펫이 군데군데 젖어서 짙은 얼룩이 졌다. 젖은 데와 마른 데가 바둑판처럼 번갈아 있다.'],
        textIf: [{ if: { noNote: 'n0_2' }, text: ['얼룩 한가운데 종이가 떨어져 있다. 거기만 이상하게 말라 있다.'] }],
        choices: [
          { id: 'note', label: '바닥의 종이를 줍는다', if: { noNote: 'n0_2' }, effects: [{ note: 'n0_2' }], text: ['연필 글씨다. 글자가 너무 반듯하다. 젖은 바닥에 있었는데 종이는 바스락거린다.'] },
          { id: 'wetwalk', label: '젖은 데로만 밟고 간다', effects: [{ sound: 1 }, { expr: 'surprise' }], text: ['한 발 디디자 물이 발목까지 올라왔다. 철벅. 생각보다 소리가 컸다.'] },
          { id: 'drywalk', label: '마른 데로만 골라 간다', text: ['카펫이 바삭거린다. 아무 일도 없었다.'] },
          { id: 'box', label: '구석의 상자를 열어 본다', effects: [{ give: 'energybar' }], text: ['눅눅한 종이 상자다. 안에 포장도 안 뜯은 에너지바가 하나 있다. 유통기한 자리는 비어 있다.'] },
        ],
      },
      f0_doors: {
        sense: '복도가 두 갈래로 갈리는 쪽으로 간다',
        name: '갈림 복도', pos: [3, 1], scene: 'f0_doors', light: 'lit',
        doors: [{ to: 'f0_flicker' }, { to: 'f0_dry' }, { to: 'f0_ladder' }],
        text: ['양쪽 벽에 문이 하나씩 있다. 문틈으로 보이는 건 둘 다 깜깜하다.', '바닥 가까이에 콘센트가 하나 박혀 있다. 이런 데 왜 콘센트가 있는지 모르겠다.'],
        choices: [
          { id: 'outlet', label: '콘센트 구멍을 들여다본다', text: ['구멍이 생각보다 깊다. 미지근한 바람이 나온다. 안쪽 어딘가가 아주 넓은 것 같다.'] },
        ],
      },
      f0_dry: {
        sense: '먼지 냄새가 나는 문을 연다',
        name: '마른 방', pos: [4, 1], scene: 'f0_piece', sceneIf: [{ if: { flag: 'p_dry' }, scene: 'f0_hall' }], light: 'lit',
        doors: [{ to: 'f0_doors' }, { to: 'f0_red' }],
        text: ['이 방만 바닥이 바싹 말라 있다. 숨 쉴 때마다 먼지가 목에 걸린다.'],
        textIf: [{ if: { noFlag: 'p_dry' }, text: ['구석에 쇠막대 하나가 굴러다닌다.'] }],
        choices: [
          { id: 'take', label: '쇠막대를 줍는다', if: { noFlag: 'p_dry' }, effects: [{ flag: 'p_dry' }, { give: 'ladder_part' }, { expr: 'joy' }], text: ['사다리 다리 한쪽이다. 끝에 나사 구멍이 뚫려 있다.'] },
        ],
      },
      f0_red: {
        sense: '붉은 빛이 새어 나오는 문을 연다',
        name: '붉은 방', pos: [5, 1], scene: 'f0_red', light: 'lit',
        doors: [{ to: 'f0_dry' }],
        enter: [{ san: -1 }],
        text: ['벽지가 붉다. 벗겨진 틈으로 보이는 안쪽은 더 붉다.', '발을 뗄 때마다 카펫이 쩍쩍 달라붙는다. 뭐가 묻었는지는 생각 안 하기로 했다.'],
        choices: [
          { id: 'peel', label: '벗겨진 벽지를 들춰 본다', if: { noFlag: 'p_red' }, effects: [{ flag: 'p_red' }, { give: 'ladder_part' }, { expr: 'joy' }], text: ['벽지 뒤에 연결쇠가 박혀 있다. 빼내고 보니 손가락 끝이 붉게 물들었다. 안 지워진다.'] },
          { id: 'breathe', label: '눈을 감고 숫자를 센다', perVisit: true, effects: [{ san: 1 }], text: ['하나, 둘, 셋. 눈을 감아도 눈꺼풀 너머가 빨갛다. 그래도 조금 낫다.'] },
        ],
      },
      f0_arch: {
        sense: '바람이 빠져나가는 쪽으로 간다',
        name: '아치 방', pos: [1, 3], scene: 'f0_arch', light: 'lit',
        doors: [{ to: 'f0_wet' }],
        text: ['정면 벽이 아치 모양으로 뚫려 있다. 안쪽은 깜깜하다. 바람이 그쪽으로 빨려 들어간다.'],
        choices: [
          { id: 'grope', label: '아치 안쪽을 손으로 더듬는다', if: { noFlag: 'p_arch' }, effects: [{ flag: 'p_arch' }, { give: 'ladder_part' }, { expr: 'joy' }], text: ['손끝에 차가운 쇠가 걸렸다. 사다리 가로대다.'] },
          { id: 'look', label: '아치 너머를 들여다본다', text: ['눈이 어둠에 익자 보였다. 저 안에 지금 이 방이랑 똑같은 방이 있다. 그 너머에도 하나 더.'], effects: [{ san: -1 }] },
        ],
      },
      f0_dark: {
        sense: '불빛이 끊긴 쪽으로 간다',
        name: '정전 구역', pos: [2, 2], scene: 'f0_hall', light: 'dark',
        doors: [{ to: 'f0_flicker' }, { to: 'f0_wet' }],
        enter: [{ san: -1 }],
        text: ['여기는 불이 하나도 없다. 발목까지 물이 차 있다.', '형광등 소리가 안 들리니까 오히려 귀가 먹먹하다.'],
        textIf: [{ if: { noNote: 'n0_3' }, text: ['젖은 벽에 종이 한 장이 들러붙어 있다.'] }],
        choices: [
          { id: 'note', label: '벽에 들러붙은 종이를 뗀다', if: { noNote: 'n0_3' }, effects: [{ note: 'n0_3' }], text: ['물에 번졌지만 읽을 수는 있다. 볼펜 자국이 뒷면까지 배었다. 귀퉁이가 또 세모로 접혀 있다.'] },
          { id: 'fifth', label: '물속을 뒤져 다섯 번째 조각을 찾는다', if: { any: [{ has: ['ladder_part', 4] }, { has: 'ladder' }, { flag: 'ladder_up' }] },
            effects: [{ sound: 2 }, { expr: 'surprise' }], text: ['팔꿈치까지 넣고 휘저었다. 아무것도 안 잡힌다.', '대신 어둠 저쪽에서 물을 밟는 소리가 났다. 이쪽 소리가 아니다.'] },
          { id: 'torch', label: '손전등으로 바닥을 비춰 본다', if: { has: 'flashlight' }, effects: [{ sound: 1 }], text: ['물에 불빛이 번져서 눈이 부시다. 바닥엔 카펫뿐이다.'] },
        ],
      },
      f0_ladder: {
        sense: '천장에서 바람이 내려오는 쪽으로 간다',
        name: '천장 구멍 방', pos: [4, 2], scene: 'f0_hall', sceneIf: [{ if: { flag: 'ladder_up' }, scene: 'f0_ladder' }], light: 'lit',
        doors: [{ to: 'f0_doors' }, { to: 'f0_pits', state: 'locked', needs: { has: 'key0' }, take: 'key0', lockedText: '나무 문이 잠겨 있다. 손잡이가 조금도 안 돌아간다.', openText: '녹슨 열쇠가 뻑뻑하게 돌아간다. 나무 문이 열렸다.' }],
        text: ['천장 타일 한 장이 빠져 있다. 그 자리만 네모나게 깜깜하다.', '안쪽 벽에 나무 문이 하나 있다. 이 층에서 나무로 된 건 처음 본다.'],
        textIf: [{ if: { noFlag: 'got_key0' }, text: ['천장 구멍 안에서 뭔가 반짝였다.'] }],
        choices: [
          { id: 'reach', label: '까치발을 하고 손을 뻗는다', if: { noFlag: 'ladder_up' }, text: ['어림도 없다. 천장이 보기보다 훨씬 높다.'] },
          { id: 'set', label: '사다리를 세운다', if: { has: 'ladder', noFlag: 'ladder_up' }, effects: [{ take: 'ladder' }, { flag: 'ladder_up' }], text: ['구멍 바로 밑에 사다리를 세웠다. 젖은 카펫에 다리가 조금 파묻힌다.'] },
          { id: 'climb', label: '사다리를 타고 올라간다', if: { flag: 'ladder_up', noFlag: 'got_key0' }, effects: [{ flag: 'got_key0' }, { give: 'key0' }, { expr: 'joy' }], text: ['천장 안은 먼지가 손가락 한 마디만큼 쌓여 있다. 재채기를 겨우 참았다.', '더듬던 손끝에 차가운 열쇠가 닿았다.'] },
        ],
      },
      f0_pits: {
        sense: '나무 문을 연다',
        name: '구멍 방', pos: [5, 2], scene: 'f0_pits', light: 'lit',
        doors: [{ to: 'f0_ladder' }, { to: 'f0_vent', needs: { pvar: ['pit', '>=', 3] }, lockedText: '바닥에 뚫린 구멍들이 앞을 막고 있다.' }],
        text: ['바닥이 군데군데 네모나게 뚫려 있다. 카펫째로 뜯겨 나간 모양이다.', '구멍 안을 내려다보면 몇 미터 아래에서 빛이 끊긴다. 바닥은 안 보인다.'],
        textIf: [{ if: { pvar: ['pit', '>=', 3] }, text: ['건너편에 섰다. 환기구 바람이 목덜미에 닿는다.'] }],
        choices: [
          { id: 'climbup', label: '가장자리를 잡고 기어 올라간다', repeat: true, if: { pflag: 'hanging' }, effects: [{ unpflag: 'hanging' }, { hp: -1 }], text: ['손톱으로 카펫을 긁으면서 겨우 올라왔다. 팔이 덜덜 떨린다.'] },
          { id: 'rope', label: '밧줄을 내려 동료를 끌어올린다', repeat: true, if: { partnerHere: true, partnerPflag: 'hanging' }, effects: [{ partnerUnpflag: 'hanging' }, { sys: '{me}{ga} 밧줄로 {you}{reul} 끌어올렸다.' }], text: ['밧줄이 팽팽해진다. 손을 잡아 끌어올렸다. 둘 다 한참 말이 없었다.'] },
          { id: 'step', label: '천천히 한 걸음 내딛는다', repeat: true, if: { pvar: ['pit', '<', 3], noPflag: 'hanging' }, effects: [{ pvar: ['pit', 1] }], text: ['구멍 가장자리를 디뎠다. 카펫 밑이 다행히 단단하다.'] },
          { id: 'breath', label: '아래는 보지 않고 숨부터 고른다', repeat: true, if: { pvar: ['pit', '<', 3], noPflag: 'hanging' }, effects: [{ san: 1 }], text: ['발끝만 보면서 숨을 센다. 넷까지 세고 나니 다리가 덜 떨린다.'] },
          { id: 'hurry', label: '빨리 건너 버린다', repeat: true, if: { pvar: ['pit', '<', 3], noPflag: 'hanging' }, effects: [{ pvar: ['pit', 1] }, { sound: 1 }, { hp: -2 }, { pflag: 'hanging' }, { expr: 'surprise' }],
            text: ['발이 미끄러졌다. 한쪽 다리가 통째로 구멍에 빠졌다.', '가장자리를 붙잡고 겨우 매달렸다. 발밑으로 찬바람이 올라온다.'] },
        ],
        onPvar: { pit: { 3: [{ flag: 'pit_crossed' }, { expr: 'joy' }, { text: ['마지막 구멍을 넘었다. 건너왔다.'] }] } },
      },
      f0_vent: {
        sense: '기름 냄새가 나는 건너편으로 간다',
        name: '환기구 앞', pos: [6, 2], scene: 'f0_vent', light: 'lit', safe: true,
        doors: [{ to: 'f0_pits' }],
        text: ['벽 아래쪽에 쇠 격자가 달려 있다. 그 틈으로 바람이 들어온다.', '기계 기름 냄새가 난다. 여기 와서 처음 맡는 냄새다.'],
        choices: [
          { id: 'pry', label: '격자를 잡아 뜯는다', if: { noFlag: 'vent_open' }, effects: [{ flag: 'vent_open' }, { sound: 1 }], text: ['나사가 다 삭아 있었다. 몇 번 흔드니까 격자가 덜컥 빠졌다.'] },
          { id: 'enter', label: '환기구 안으로 기어 들어간다', if: { flag: 'vent_open' }, effects: [{ floor: 1 }], text: ['팔꿈치로 기어서 좁은 관을 지나간다. 갈수록 공기가 차가워진다.'] },
        ],
      },
    },
  };
})(window.BR);
