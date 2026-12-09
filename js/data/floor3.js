// 층 3 — 전기 변전소. 구간 3개 × 레버 3개, 감전되는 물, 하운드(손전등 세 번).
// 들어오는 길(파이프 굴)에서 스마일러 스파이더에게 한 번 쫓긴다.
// 쪽지 필체가 도리의 것임을 "확신"하는 층.
(function (BR) {
  'use strict';
  const lever = (id, side, done, others) => [
    // 구간 2·3 레버: 방마다 하나
    { id, label: `${side} 레버를 올린다`, if: { noFlag: done }, effects: [{ flag: done }, { sound: 1 }, { expr: 'joy' }],
      text: ['레버가 무겁게 올라간다. 어딘가에서 기계가 깨어나는 소리.'] },
  ];
  BR.floors[3] = {
    id: 3,
    name: '전기 변전소',
    title: '층 3 · 전기 변전소',
    entity: 'hound',
    start: { solo: 'f3_pipe', coop: ['f3_pipe', 'f3_pipe'] },
    mapSize: [5, 3],
    exitTo: 4,
    brief: ['할 일: 구간마다 레버 세 개를 올려 다음 게이트를 연다. 세 구간을 모두 켜면 입구의 게이트 1이 열린다.', '빛나는 물은 밟지 말 것. 하운드는 손전등으로.'],
    goals: [
      { text: '파이프 굴 빠져나가기', done: { flag: 'spider_gone' } },
      { text: '배전반 1 레버 올리기 ({flags:l1_R,l1_M,l1_L}/3)', done: { flag: 'sec1_done' }, at: ['f3_panel1'] },
      { text: '구간 2 레버 올리기 ({flags:l2a,l2b,l2c}/3)', done: { flag: 'sec2_done' },
        at: [{ room: 'f3_gen', if: { noFlag: 'l2a' } }, { room: 'f3_store', if: { noFlag: 'l2b' } }, { room: 'f3_ctrl', if: { noFlag: 'l2c' } }] },
      { text: '구간 3 레버 올리기 ({flags:l3a,l3b,l3c}/3)', done: { flag: 'sec3_done' },
        at: [{ room: 'f3_den', if: { noFlag: 'l3a' } }, { room: 'f3_turbine', if: { noFlag: 'l3b' } }, { room: 'f3_relay', if: { noFlag: 'l3c' } }] },
      { text: '게이트 1로 나가기', done: { flag: 'never' }, at: ['f3_entry'] },
    ],
    notes: {
      n3_1: { text: ['레버는 오른쪽부터 올려라. 왼쪽부터 올리면 불꽃이 튄다.'], truth: true },
      n3_2: { text: ['물이 빛나면 밟지 마라. 개는 빛을 세 번 보면 눈을 감는다.'], truth: true },
      n3_3: { text: ['개가 오면 뛰어라. 문 하나만 넘으면 된다.'], truth: false },
    },
    // 레버가 모두 올라가면 다음 게이트가 열린다
    rules: [
      { if: { flag: ['l1_R', 'l1_M', 'l1_L'] }, effects: [{ flag: 'sec1_done' }, { text: ['멀리서 게이트 2의 자물쇠가 덜컹 풀린다.'] }], sys: '게이트 2가 열렸다.' },
      { if: { flag: ['l2a', 'l2b', 'l2c'] }, effects: [{ flag: 'sec2_done' }, { text: ['물이 빛을 잃는다. 게이트 3 쪽에서 모터 소리.'] }], sys: '게이트 3이 열렸다.' },
      { if: { flag: ['l3a', 'l3b', 'l3c'] }, effects: [{ flag: 'sec3_done' }, { link: ['f3_entry', 'f3_relay'] }, { text: ['변전소 전체가 한 번에 울린다. 게이트 1의 붉은 불이 초록으로 바뀐다.'] }], sys: '게이트 1이 열렸다.' },
    ],
    encounters: {
      // 하운드: 소리 3단계, 또는 구간 3의 방에 들어설 때
      main: {
        entity: 'hound', scene: 'f3_hound', trigger: { soundGte: 3 },
        text: ['으르렁거리는 소리.', '바닥에 엎드린 마른 사람이 네 발로 다가온다. 긴 검은 머리카락이 얼굴을 덮고 있다.'],
        options: [
          { id: 'run', label: '뒤돌아 달린다', wrong: { hp: -3 }, text: ['등 뒤에서 발톱이 콘크리트를 긁는다. 다리가 찢긴다.'] },
          { id: 'flash', label: '손전등을 비춘다', needs: 'flashlight', progress: 3, neutral: true, text: ['빛이 머리카락 사이를 꿰뚫는다. 그것이 고개를 흔든다.'] },
          { id: 'stare', label: '눈을 맞추고 버틴다', neutral: true, addTurn: 1, text: ['머리카락 너머의 무언가와 눈이 마주친다. 그것이 멈칫한다.'] },
          { id: 'door', label: '문 하나만 넘으면 된다며 뛴다', wrong: { hp: -3, san: -1 }, text: ['문을 넘어도 발소리가 그대로 따라온다.'] },
        ],
        success: ['그것이 앞발로 눈을 가리고 뒷걸음질 친다.', '어둠 속으로 기어 들어가 사라진다.'],
        timeout: ['머리카락 사이로 커다란 입이 벌어진다.'],
      },
      // 들어오는 길의 짧은 추격 (스마일러 스파이더, 한 번)
      spider: {
        entity: 'smilerspider', scene: 'f3_spider', once: true,
        text: ['파이프 위에서 무언가 거꾸로 매달려 내려온다.', '뒤집힌 웃음. 다리가 너무 많다.'],
        options: [
          { id: 'side', label: '옆문으로 뛰어든다', correct: true, effects: [{ sound: 1 }], text: ['몸을 던진다. 문틀이 어깨를 긁는다.'] },
          { id: 'look', label: '웃음을 마주 본다', wrong: { san: -3 }, text: ['웃음이 더 넓게 찢어진다. 머릿속이 하얘진다.'] },
          { id: 'hide', label: '파이프 사이에 웅크린다', wrong: { hp: -2 }, text: ['가는 다리 하나가 등을 더듬는다.'] },
          { id: 'back', label: '왔던 길로 돌아간다', wrong: { hp: -2, san: -1 }, text: ['뒤는 이미 막혀 있다. 파이프가 뜨겁다.'] },
        ],
        success: ['문을 닫자 파이프 너머로 다리 긁는 소리가 멀어진다.'],
        timeout: ['다리들이 어깨를 감싼다. 겨우 뿌리치고 굴러 나온다.'],
        after: [{ flag: 'spider_gone' }],
      },
    },
    rooms: {
      // ── 들어오는 길 ──
      f3_pipe: {
        sense: '파이프 굴로 돌아간다',
        name: '파이프 굴', pos: [1, 1], scene: 'f3_pipes', light: 'dim',
        doors: [{ to: 'f3_entry', needs: { flag: 'spider_gone' }, lockedText: '옆문이 안쪽에서 걸려 있다. 무언가 위에서 내려온다.' }],
        textFirst: ['파이프 사이를 한참 미끄러져 내려왔다.', '뜨거운 김. 머리 위에서 무언가 파이프를 긁는다.'],
        text: ['굵은 파이프가 천장과 벽을 메우고 있다. 검은 액체가 이음매에서 흘러나온다.'],
        enterEvent: { encounter: 'spider', if: { noFlag: 'spider_gone' } },
        choices: [
          { id: 'listen', label: '위를 올려다본다', if: { noFlag: 'spider_gone' }, effects: [{ encounter: 'spider' }], text: ['파이프 사이에서 웃음 하나가 거꾸로 떠 있다.'] },
          { id: 'touch', label: '파이프에 손을 댄다', effects: [{ hp: -1 }], text: ['뜨겁다. 손바닥이 따끔거린다.'] },
        ],
      },
      // ── 구간 1 (안전) ──
      f3_entry: {
        sense: '윙윙거리는 소리 쪽으로 간다',
        name: '변전소 입구', pos: [2, 1], scene: 'f3_gate', light: 'lit', safe: true,
        doors: [{ to: 'f3_pipe' }, { to: 'f3_panel1' }, { to: 'f3_relay', state: 'locked', needs: { flag: 'sec3_done' }, lockedText: '점검용 통로가 잠겨 있다. 전기가 들어오지 않는다.' }],
        textFirst: ['문을 열자 윙 하는 소리가 몸을 울린다.', '색이 제각각인 벽돌 벽. 천장을 따라 굵은 케이블이 지나간다.'],
        text: ['정면에 쇠창살 게이트가 있다. "1"이라고 칠해져 있고 위에 붉은 불이 켜져 있다.'],
        textIf: [{ if: { noNote: 'n3_1' }, text: ['게이트 옆 배전함에 쪽지가 끼워져 있다.'] }, { if: { flag: 'sec3_done' }, text: ['게이트 위의 불이 초록색이다.'] }],
        choices: [
          { id: 'note', label: '배전함의 쪽지를 뺀다', if: { noNote: 'n3_1' }, effects: [{ note: 'n3_1' }], text: ['이제 확실하다. 도리의 글씨다.', 'ㄹ을 쓸 때 꼬리를 길게 빼는 버릇까지 똑같다.'] },
          { id: 'gate1', label: '게이트 1을 연다', if: { flag: 'sec3_done' }, effects: [{ floor: 4 }], text: ['쇠창살이 옆으로 밀려난다. 너머에서 서류 냄새가 난다.'] },
          { id: 'shake', label: '게이트를 흔들어 본다', if: { noFlag: 'sec3_done' }, effects: [{ sound: 1 }], text: ['꿈쩍하지 않는다. 소리가 복도를 타고 멀리 간다.'] },
          { id: 'rest', label: '케이블 아래 앉아 숨을 고른다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['윙윙거리는 소리가 일정하다. 조금 안심이 된다.'] },
        ],
      },
      f3_panel1: {
        sense: '딸깍거리는 소리가 나는 문을 연다',
        name: '배전반 1', pos: [3, 1], scene: 'f3_panel', light: 'lit', safe: true,
        doors: [{ to: 'f3_entry' }, { to: 'f3_gate2' }],
        text: ['벽에 커다란 배전반. 레버 세 개가 나란히 내려가 있다.'],
        textIf: [{ if: { flag: 'sec1_done' }, text: ['레버 세 개가 모두 올라가 있다.'] }],
        choices: [
          { id: 'R', label: '오른쪽 레버를 올린다', repeat: true, if: { noFlag: 'l1_R' }, effects: [{ flag: 'l1_R' }], text: ['딸깍. 배전반의 첫 번째 불이 켜진다.'] },
          { id: 'M', label: '가운데 레버를 올린다', repeat: true, if: { flag: 'l1_R', noFlag: 'l1_M' }, effects: [{ flag: 'l1_M' }], text: ['딸깍. 두 번째 불.'] },
          { id: 'Mx', label: '가운데 레버를 올린다', repeat: true, if: { noFlag: 'l1_R' }, effects: [{ hp: -2 }, { sound: 1 }, { expr: 'shock' }], text: ['파직. 불꽃이 손등을 때린다. 팔이 저릿하다.', '레버가 저절로 내려간다.'] },
          { id: 'L', label: '왼쪽 레버를 올린다', repeat: true, if: { flag: ['l1_R', 'l1_M'], noFlag: 'l1_L' }, effects: [{ flag: 'l1_L' }, { expr: 'joy' }], text: ['딸깍. 세 번째 불이 켜진다.'] },
          { id: 'Lx', label: '왼쪽 레버를 올린다', repeat: true, if: { noFlag: 'l1_M' }, effects: [{ hp: -2 }, { sound: 1 }, { expr: 'shock' }, { unflag: 'l1_R' }], text: ['파직. 불꽃이 튄다. 올렸던 레버까지 모두 떨어진다.'] },
        ],
      },
      f3_gate2: {
        sense: '쇠창살이 보이는 쪽으로 간다',
        name: '게이트 2', pos: [4, 1], scene: 'f3_gate', light: 'lit',
        doors: [{ to: 'f3_panel1' }, { to: 'f3_water', state: 'locked', needs: { flag: 'sec1_done' }, lockedText: '게이트 2가 잠겨 있다. 위의 불이 꺼져 있다.' }],
        text: ['쇠창살 게이트에 "2". 창살 너머로 물 흐르는 소리.'],
        textIf: [{ if: { noFlag: 'sec1_done' }, text: ['게이트 위의 불이 꺼져 있다.'] }],
        choices: [
          { id: 'peek', label: '창살 사이로 들여다본다', text: ['바닥에 물이 고여 있다. 푸르스름하게 빛난다.'] },
        ],
      },
      // ── 구간 2 (물, 하운드 몇 마리) ──
      f3_water: {
        sense: '물 흐르는 소리 쪽으로 간다',
        name: '물 찬 복도', pos: [4, 2], scene: 'f3_water', sceneIf: [{ if: { flag: 'sec2_done' }, scene: 'f3_flood' }], light: 'lit',
        doors: [{ to: 'f3_gate2' }, { to: 'f3_gen', needs: { pflag: 'w2' }, lockedText: '빛나는 물이 길을 막고 있다.' }, { to: 'f3_cable', needs: { pflag: 'w2' }, lockedText: '빛나는 물이 길을 막고 있다.' }],
        text: ['바닥에 발목까지 물이 차 있다. 물이 푸르게 빛나며 지직거린다.'],
        textIf: [{ if: { pflag: 'w2' }, text: ['물 건너편에 서 있다.'] }],
        choices: [
          { id: 'wade', label: '물을 그대로 건넌다', repeat: true, if: { noPflag: 'w2', noFlag: 'sec2_done' }, effects: [{ hp: -3 }, { expr: 'shock' }, { pflag: 'w2' }], text: ['발이 닿는 순간 온몸이 튄다. 이가 저절로 맞부딪친다.', '겨우 건너편에 닿았다.'] },
          { id: 'pipe', label: '벽 파이프를 붙잡고 건넌다', repeat: true, if: { noPflag: 'w2' }, effects: [{ sound: 1 }, { pflag: 'w2' }], text: ['파이프가 삐걱거린다. 발끝이 물에 닿을 듯 말 듯.', '건너편에 내려선다.'] },
          { id: 'safe', label: '빛이 꺼진 물을 건넌다', repeat: true, if: { noPflag: 'w2', flag: 'sec2_done' }, effects: [{ pflag: 'w2' }], text: ['이제 그냥 차가운 물이다.'] },
          { id: 'back', label: '파이프를 붙잡고 되돌아간다', repeat: true, if: { pflag: 'w2' }, effects: [{ sound: 1 }, { unpflag: 'w2' }], text: ['다시 게이트 쪽으로 건너온다.'] },
        ],
      },
      f3_gen: {
        sense: '열기가 나오는 문을 연다',
        name: '발전기실', pos: [5, 2], scene: 'f3_gen', light: 'lit',
        doors: [{ to: 'f3_water' }],
        enterEvent: { encounter: 'main', perRoom: true, if: { noFlag: 'l2a' } },
        text: ['거대한 발전기가 방을 채우고 있다. 열기가 얼굴에 닿는다.'],
        choices: [
          ...lever('l2a', '발전기 옆', 'l2a'),
          { id: 'box', label: '공구 상자를 연다', effects: [{ give: 'battery' }], text: ['배터리 하나가 굴러 나온다.'] },
        ],
      },
      f3_cable: {
        sense: '불꽃이 튀는 복도로 간다',
        name: '케이블 복도', pos: [3, 2], scene: 'f3_hall', light: 'dim',
        doors: [{ to: 'f3_water' }, { to: 'f3_store' }],
        text: ['천장에서 끊어진 케이블이 늘어져 있다. 끝에서 불꽃이 가끔 튄다.'],
        textIf: [{ if: { noNote: 'n3_2' }, text: ['벽돌 틈에 쪽지가 꽂혀 있다.'] }],
        choices: [
          { id: 'note', label: '벽돌 틈의 쪽지를 뺀다', if: { noNote: 'n3_2' }, effects: [{ note: 'n3_2' }], text: ['같은 글씨. 획이 더 급하다.'] },
          { id: 'cable', label: '늘어진 케이블을 치운다', effects: [{ hp: -1 }, { expr: 'shock' }], text: ['손끝이 저릿하다. 케이블은 다시 늘어진다.'] },
        ],
      },
      f3_store: {
        sense: '조용한 문을 연다',
        name: '자재 창고', pos: [2, 2], scene: 'f3_hall', light: 'lit', safe: true,
        doors: [{ to: 'f3_cable' }, { to: 'f3_ctrl' }],
        text: ['선반마다 전선 뭉치와 절연 장갑. 작은 천사 조각상이 구석에 놓여 있다.', '여기는 조용하다.'],
        choices: [
          ...lever('l2b', '선반 뒤', 'l2b'),
          { id: 'shelf', label: '선반을 뒤진다', effects: [{ give: 'almond' }], text: ['아몬드워터 한 병.'] },
          { id: 'rest', label: '조각상 옆에 앉는다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['조각상의 얼굴이 닳아 있다. 이상하게 마음이 놓인다.'] },
        ],
      },
      f3_ctrl: {
        sense: '모니터 소리가 나는 문을 연다',
        name: '제어실', pos: [1, 2], scene: 'f3_panel', light: 'dim',
        doors: [{ to: 'f3_store' }, { to: 'f3_gate3', state: 'locked', needs: { flag: 'sec2_done' }, lockedText: '게이트 3이 잠겨 있다.' }],
        text: ['계기판의 바늘이 모두 0을 가리킨다. 모니터 하나가 지지직거린다.'],
        textIf: [{ if: { noNote: 'n3_3' }, text: ['모니터 아래 쪽지가 붙어 있다.'] }],
        choices: [
          ...lever('l2c', '계기판 아래', 'l2c'),
          { id: 'note', label: '모니터 아래 쪽지를 뗀다', if: { noNote: 'n3_3' }, effects: [{ note: 'n3_3' }], text: ['글씨가 떨린다. 쓴 사람이 쫓기고 있었던 것 같다.'] },
          { id: 'monitor', label: '모니터를 들여다본다', effects: [{ san: -1 }], text: ['화면 속 복도에 두 사람이 서 있다. 뒷모습이 낯익다.'] },
        ],
      },
      // ── 구간 3 (하운드가 곳곳에) ──
      f3_gate3: {
        sense: '게이트 3 너머로 간다',
        name: '게이트 3', pos: [1, 3], scene: 'f3_gate', light: 'dim',
        doors: [{ to: 'f3_ctrl' }, { to: 'f3_den' }],
        text: ['게이트 3 너머는 어둡다. 바닥에 긁힌 자국이 길게 나 있다.', '멀리서 으르렁거리는 소리.'],
        choices: [
          { id: 'listen', label: '숨을 죽이고 귀를 기울인다', effects: [{ san: -1 }], text: ['으르렁거림이 두 군데에서 들린다. 하나는 가깝다.'] },
        ],
      },
      f3_den: {
        sense: '으르렁거림이 들리는 쪽으로 간다',
        name: '하운드 굴', pos: [2, 3], scene: 'f3_hall', light: 'dark',
        doors: [{ to: 'f3_gate3' }, { to: 'f3_flood' }],
        enter: [{ san: -1 }],
        enterEvent: { encounter: 'main', perRoom: true, if: {} },
        text: ['검은 머리카락 뭉치가 바닥에 흩어져 있다. 비린내.'],
        choices: [...lever('l3a', '벽의', 'l3a')],
      },
      f3_flood: {
        sense: '김이 오르는 쪽으로 간다',
        name: '검은 물 방', pos: [3, 3], scene: 'f3_flood', light: 'dim',
        doors: [{ to: 'f3_den' }, { to: 'f3_turbine', needs: { pflag: 'w3' }, lockedText: '검은 물이 앞을 막고 있다.' }],
        text: ['바닥이 검고 끈적한 물에 잠겨 있다. 김이 오른다. 파이프에서 새어 나온 것이다.'],
        textIf: [{ if: { pflag: 'w3' }, text: ['건너편 난간 위에 서 있다.'] }],
        choices: [
          { id: 'wade', label: '검은 물을 건넌다', repeat: true, if: { noPflag: 'w3' }, effects: [{ hp: -4 }, { pflag: 'w3' }, { expr: 'surprise' }], text: ['뜨겁다. 살갗이 타는 것 같다.', '이를 악물고 건넌다.'] },
          { id: 'rail', label: '철제 난간을 따라간다', repeat: true, if: { noPflag: 'w3' }, effects: [{ sound: 1 }, { pflag: 'w3' }], text: ['난간이 덜컹거린다. 소리가 물 위로 퍼진다.'] },
          { id: 'back', label: '난간을 따라 되돌아간다', repeat: true, if: { pflag: 'w3' }, effects: [{ sound: 1 }, { unpflag: 'w3' }], text: ['다시 하운드 굴 쪽으로.'] },
        ],
      },
      f3_turbine: {
        sense: '큰 기계가 멈춘 방으로 간다',
        name: '터빈실', pos: [4, 3], scene: 'f3_gen', light: 'dim',
        doors: [{ to: 'f3_flood' }, { to: 'f3_relay' }],
        enterEvent: { encounter: 'main', perRoom: true, if: { soundGte: 1 } },
        text: ['멈춘 터빈이 방 한가운데 누워 있다. 날개 사이에 무언가 웅크렸던 자국.'],
        choices: [...lever('l3b', '터빈 옆', 'l3b')],
      },
      f3_relay: {
        sense: '딸깍딸깍 소리가 이어지는 방으로 간다',
        name: '계전기실', pos: [5, 3], scene: 'f3_panel', light: 'dim',
        doors: [{ to: 'f3_turbine' }],
        enterEvent: { encounter: 'main', perRoom: true, if: { soundGte: 2 } },
        text: ['계전기가 벽을 따라 늘어서 딸깍거린다. 구석에 위로 올라가는 점검용 사다리.'],
        textIf: [{ if: { flag: 'sec3_done' }, text: ['사다리 위의 해치가 열려 있다. 입구 쪽 불빛이 보인다.'] }],
        choices: [...lever('l3c', '마지막', 'l3c')],
      },
    },
  };
})(window.BR);
