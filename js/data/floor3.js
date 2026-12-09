// 층 3 — 전기 변전소. 구간 3개 × 레버 3개, 감전되는 물, 하운드(손전등 세 번).
// 들어오는 길(파이프 굴)에서 스마일러 스파이더에게 한 번 쫓긴다.
// 쪽지 필체가 도리의 것임을 "확신"하는 층.
(function (BR) {
  'use strict';
  const lever = (id, side, done, others) => [
    // 구간 2·3 레버: 방마다 하나
    { id, label: `${side} 레버를 올린다`, if: { noFlag: done }, effects: [{ flag: done }, { sound: 1 }, { expr: 'joy' }],
      text: ['레버가 뻑뻑하다. 두 손으로 매달리다시피 해서 올렸다.', '벽 속 어딘가에서 기계가 웅, 하고 돌기 시작한다.'] },
  ];
  BR.floors[3] = {
    id: 3,
    name: '전기 변전소',
    title: '층 3 · 전기 변전소',
    entity: 'hound',
    start: { solo: 'f3_pipe', coop: ['f3_pipe', 'f3_pipe'] },
    mapSize: [5, 3],
    exitTo: 4,
    brief: ['할 일: 구간마다 레버 세 개를 올리면 다음 게이트가 열린다. 세 구간을 다 켜면 입구의 게이트 1이 열린다.', '파랗게 빛나는 물은 밟지 않는다. 하운드가 나오면 손전등.'],
    goals: [
      { text: '파이프 굴 빠져나가기', done: { flag: 'spider_gone' } },
      { text: '배전반 1 레버 올리기 ({flags:l1_R,l1_M,l1_L}/3)', done: { flag: 'sec1_done' }, at: ['f3_panel1'] },
      { text: '구간 2 레버 올리기 ({flags:l2a,l2b,l2c}/3)', done: { flag: 'sec2_done' },
        at: [{ room: 'f3_gen', if: { noFlag: 'l2a' } }, { room: 'f3_store', if: { noFlag: 'l2b' } }, { room: 'f3_ctrl', if: { noFlag: 'l2c' } }] },
      { text: '구간 3 레버 올리기 ({flags:l3a,l3b,l3c}/3)', done: { flag: 'sec3_done' },
        at: [{ room: 'f3_den', if: { noFlag: 'l3a' } }, { room: 'f3_turbine', if: { noFlag: 'l3b' } }, { room: 'f3_relay', if: { noFlag: 'l3c' } }] },
      { text: '게이트 1로 나가기', done: { flag: 'never' }, at: ['f3_entry'] },
    ],
    ambient: [
      '머리카락이 정전기 때문에 자꾸 얼굴에 달라붙는다.',
      '벽돌 사이에서 탄 고무 냄새가 난다.',
      '케이블 하나가 혼자 툭 튀었다. 그 뒤로 한참 조용했다.',
      '어디선가 개 짖는 소리가 났다. 개 짖는 소리를 사람이 흉내 내는 것 같았다.',
      '안전모 하나가 바닥에 뒹군다. 안쪽에 매직으로 이름이 적혀 있었는데 지워졌다.',
      '형광등이 지직거릴 때마다 팔에 소름이 돋는다. 전기 때문인지 아닌지 모르겠다.',
    ],
    notes: {
      n3_1: { text: ['레버는 오른쪽부터. 왼쪽 먼저 올리면 불꽃 튐. (손 데었음)'], paper: '볼펜. ㄹ 꼬리를 길게 빼는 글씨. 귀퉁이가 세모로 접혀 있다.', truth: true },
      n3_2: { text: ['빛나는 물 밟지 말 것. 개 → 불빛 3번 비추면 눈 감고 감.'], paper: '볼펜으로 급하게 썼다. 귀퉁이가 세모로 접혀 있다.', truth: true },
      n3_3: { text: ['개 오면 뛸 것. 문 하나만 넘으면 됨.'], paper: '연필. 글자 간격이 모눈종이처럼 고르다. 귀퉁이는 반듯하다.', truth: false },
    },
    // 레버가 모두 올라가면 다음 게이트가 열린다
    rules: [
      { if: { flag: ['l1_R', 'l1_M', 'l1_L'] }, effects: [{ flag: 'sec1_done' }, { text: ['멀리서 덜컹, 게이트 2 자물쇠 풀리는 소리가 났다.'] }], sys: '게이트 2가 열렸다.' },
      { if: { flag: ['l2a', 'l2b', 'l2c'] }, effects: [{ flag: 'sec2_done' }, { text: ['파랗게 빛나던 물이 한 번에 꺼졌다. 게이트 3 쪽에서 모터가 돌기 시작한다.'] }], sys: '게이트 3이 열렸다.' },
      { if: { flag: ['l3a', 'l3b', 'l3c'] }, effects: [{ flag: 'sec3_done' }, { link: ['f3_entry', 'f3_relay'] }, { text: ['변전소 전체가 한꺼번에 웅 울렸다. 발바닥까지 떨린다.', '입구 쪽 게이트 1의 빨간 불이 초록으로 바뀌었다.'] }], sys: '게이트 1이 열렸다.' },
    ],
    encounters: {
      // 하운드: 소리 3단계, 또는 구간 3의 방에 들어설 때
      main: {
        entity: 'hound', scene: 'f3_hound', trigger: { soundGte: 3 },
        text: ['낮게 으르렁거리는 소리가 들린다.', '사람이다. 아니, 사람처럼 생긴 게 바닥에 납작 엎드려서 네 발로 기어 온다. 길고 검은 머리카락이 얼굴을 다 덮었다.'],
        options: [
          { id: 'run', label: '돌아서서 뛴다', wrong: { hp: -3 }, text: ['콘크리트 긁는 소리가 순식간에 따라붙었다. 종아리가 찢어졌다.'] },
          { id: 'flash', label: '손전등을 얼굴에 비춘다', needs: 'flashlight', progress: 3, neutral: true, text: ['불빛이 머리카락 사이로 파고든다. 그게 고개를 마구 흔든다.'] },
          { id: 'stare', label: '눈을 마주치고 버틴다', neutral: true, addTurn: 1, text: ['머리카락 틈으로 눈 같은 게 보였다. 눈이 마주쳤다. 그게 멈칫한다.'] },
          { id: 'door', label: '문 하나만 넘으면 된다, 뛴다', wrong: { hp: -3, san: -1 }, text: ['문을 넘었다. 발소리는 그대로 따라 넘어왔다.'] },
        ],
        success: ['그게 앞발로 눈을 가리고 끙끙대면서 뒷걸음질 친다.', '어둠 속으로 기어 들어가서 안 보이게 됐다.'],
        timeout: ['머리카락이 갈라지더니 그 안에서 입이 열렸다. 생각보다 훨씬 컸다.'],
      },
      // 들어오는 길의 짧은 추격 (스마일러 스파이더, 한 번)
      spider: {
        entity: 'smilerspider', scene: 'f3_spider', once: true,
        text: ['파이프 위에서 뭔가 거꾸로 매달린 채 내려온다.', '거꾸로 된 웃는 얼굴. 거기 붙은 다리를 세다가 일곱에서 그만뒀다.'],
        options: [
          { id: 'side', label: '옆문으로 몸을 던진다', correct: true, effects: [{ sound: 1 }], text: ['옆문으로 몸을 날렸다. 문틀에 어깨가 쓸렸다.'] },
          { id: 'look', label: '웃는 얼굴을 마주 본다', wrong: { san: -3 }, text: ['웃음이 점점 넓어진다. 귀 밑까지. 머릿속이 하얘졌다.'] },
          { id: 'hide', label: '파이프 사이에 웅크린다', wrong: { hp: -2 }, text: ['가느다란 다리 하나가 등을 톡톡 두드리며 더듬는다.'] },
          { id: 'back', label: '왔던 길로 돌아간다', wrong: { hp: -2, san: -1 }, text: ['뒤가 막혀 있다. 짚은 파이프가 뜨거워서 손을 데었다.'] },
        ],
        success: ['문을 쾅 닫았다. 문 너머에서 다리로 파이프 긁는 소리가 점점 멀어진다.'],
        timeout: ['다리들이 어깨를 감쌌다. 겨우 뿌리치고 바닥을 굴러 빠져나왔다.'],
        after: [{ flag: 'spider_gone' }],
      },
    },
    rooms: {
      // ── 들어오는 길 ──
      f3_pipe: {
        sense: '파이프 굴로 돌아간다',
        name: '파이프 굴', pos: [1, 1], scene: 'f3_pipes', light: 'dim',
        doors: [{ to: 'f3_entry', needs: { flag: 'spider_gone' }, lockedText: '옆문이 안쪽에서 걸려 있다. 위에서 뭔가 내려온다.' }],
        textFirst: ['파이프 사이로 한참을 미끄러져 내려왔다. 바지가 다 젖었다.', '뜨거운 김이 훅 끼친다. 머리 위에서 누가 파이프를 손톱으로 긁는다.'],
        text: ['천장이고 벽이고 굵은 파이프로 꽉 찼다. 이음매에서 시커먼 물이 흘러나온다.'],
        enterEvent: { encounter: 'spider', if: { noFlag: 'spider_gone' } },
        choices: [
          { id: 'listen', label: '위를 올려다본다', if: { noFlag: 'spider_gone' }, effects: [{ encounter: 'spider' }], text: ['파이프 틈에 웃는 얼굴 하나가 거꾸로 걸려 있다.'] },
          { id: 'touch', label: '파이프에 손을 대 본다', effects: [{ hp: -1 }], text: ['앗, 뜨거. 손바닥이 벌겋게 달아올랐다.'] },
        ],
      },
      // ── 구간 1 (안전) ──
      f3_entry: {
        sense: '윙윙거리는 소리 쪽으로 간다',
        name: '변전소 입구', pos: [2, 1], scene: 'f3_gate', light: 'lit', safe: true,
        doors: [{ to: 'f3_pipe' }, { to: 'f3_panel1' }, { to: 'f3_relay', state: 'locked', needs: { flag: 'sec3_done' }, lockedText: '점검 통로가 잠겨 있다. 전기가 안 들어온다.' }],
        textFirst: ['문을 열자 웅웅거리는 소리가 가슴뼈까지 울린다.', '벽돌 색이 제각각이다. 천장을 따라 팔뚝만 한 케이블이 지나간다.'],
        text: ['정면에 쇠창살 게이트가 있다. 흰 페인트로 "1". 위에 빨간 불이 들어와 있다.'],
        textIf: [{ if: { noNote: 'n3_1' }, text: ['게이트 옆 배전함 틈에 종이가 끼어 있다.'] }, { if: { flag: 'sec3_done' }, text: ['게이트 위 불이 초록색으로 바뀌어 있다.'] }],
        choices: [
          { id: 'note', label: '배전함 틈의 종이를 뺀다', if: { noNote: 'n3_1' }, effects: [{ note: 'n3_1' }], text: ['이제 아니라고 할 수가 없다. 도리 글씨다.', 'ㄹ 꼬리를 길게 빼는 것, 귀퉁이를 세모로 접는 것. 도리가 언제 이걸 썼는지만 모르겠다.'] },
          { id: 'gate1', label: '게이트 1을 연다', if: { flag: 'sec3_done' }, effects: [{ floor: 4 }], text: ['쇠창살이 옆으로 드르륵 밀려난다. 너머에서 오래된 서류 냄새가 난다.'] },
          { id: 'shake', label: '게이트를 잡고 흔들어 본다', if: { noFlag: 'sec3_done' }, effects: [{ sound: 1 }], text: ['꿈쩍도 안 한다. 쇳소리만 복도를 타고 멀리 간다.'] },
          { id: 'rest', label: '케이블 밑에 앉아 숨을 고른다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['웅웅 소리가 일정하다. 시끄럽긴 한데, 일정하니까 오히려 덜 무섭다.'] },
        ],
      },
      f3_panel1: {
        sense: '딸깍거리는 소리가 나는 문을 연다',
        name: '배전반 1', pos: [3, 1], scene: 'f3_panel', light: 'lit', safe: true,
        doors: [{ to: 'f3_entry' }, { to: 'f3_gate2' }],
        text: ['벽에 커다란 배전반이 붙어 있다. 레버 세 개가 나란히 내려가 있다.'],
        textIf: [{ if: { flag: 'sec1_done' }, text: ['레버 세 개가 다 올라가 있다.'] }],
        choices: [
          { id: 'R', label: '오른쪽 레버를 올린다', repeat: true, if: { noFlag: 'l1_R' }, effects: [{ flag: 'l1_R' }], text: ['딸깍. 배전반에 불 하나가 들어왔다.'] },
          { id: 'M', label: '가운데 레버를 올린다', repeat: true, if: { flag: 'l1_R', noFlag: 'l1_M' }, effects: [{ flag: 'l1_M' }], text: ['딸깍. 두 번째 불.'] },
          { id: 'Mx', label: '가운데 레버를 올린다', repeat: true, if: { noFlag: 'l1_R' }, effects: [{ hp: -2 }, { sound: 1 }, { expr: 'shock' }], text: ['파직! 불꽃이 손등을 때렸다. 팔꿈치까지 찌릿하다.', '레버가 혼자 툭 떨어졌다.'] },
          { id: 'L', label: '왼쪽 레버를 올린다', repeat: true, if: { flag: ['l1_R', 'l1_M'], noFlag: 'l1_L' }, effects: [{ flag: 'l1_L' }, { expr: 'joy' }], text: ['딸깍. 세 번째 불까지 들어왔다.'] },
          { id: 'Lx', label: '왼쪽 레버를 올린다', repeat: true, if: { noFlag: 'l1_M' }, effects: [{ hp: -2 }, { sound: 1 }, { expr: 'shock' }, { unflag: 'l1_R' }], text: ['파직! 불꽃이 튀면서 올려 놨던 레버까지 전부 떨어졌다.'] },
        ],
      },
      f3_gate2: {
        sense: '쇠창살이 보이는 쪽으로 간다',
        name: '게이트 2', pos: [4, 1], scene: 'f3_gate', light: 'lit',
        doors: [{ to: 'f3_panel1' }, { to: 'f3_water', state: 'locked', needs: { flag: 'sec1_done' }, lockedText: '게이트 2가 잠겨 있다. 위에 불이 꺼져 있다.' }],
        text: ['쇠창살 게이트에 "2". 창살 너머에서 물 흐르는 소리가 난다.'],
        textIf: [{ if: { noFlag: 'sec1_done' }, text: ['게이트 위 불이 꺼져 있다.'] }],
        choices: [
          { id: 'peek', label: '창살 사이로 들여다본다', text: ['바닥에 물이 고여 있다. 물이 파랗게 빛난다. 수족관 조명처럼.'] },
        ],
      },
      // ── 구간 2 (물, 하운드 몇 마리) ──
      f3_water: {
        sense: '물 흐르는 소리 쪽으로 간다',
        name: '물 찬 복도', pos: [4, 2], scene: 'f3_water', sceneIf: [{ if: { flag: 'sec2_done' }, scene: 'f3_flood' }], light: 'lit',
        doors: [{ to: 'f3_gate2' }, { to: 'f3_gen', needs: { pflag: 'w2' }, lockedText: '빛나는 물이 길을 막고 있다.' }, { to: 'f3_cable', needs: { pflag: 'w2' }, lockedText: '빛나는 물이 길을 막고 있다.' }],
        text: ['발목까지 물이 찼다. 물이 파랗게 빛나면서 지직거린다. 가까이 가면 팔에 털이 선다.'],
        textIf: [{ if: { pflag: 'w2' }, text: ['지금은 물 건너편에 서 있다.'] }],
        choices: [
          { id: 'wade', label: '그냥 물을 건넌다', repeat: true, if: { noPflag: 'w2', noFlag: 'sec2_done' }, effects: [{ hp: -3 }, { expr: 'shock' }, { pflag: 'w2' }], text: ['발을 담그는 순간 온몸이 튀어 올랐다. 이가 저절로 딱딱 부딪친다.', '어떻게 건넜는지 기억이 잘 안 난다.'] },
          { id: 'pipe', label: '벽 파이프에 매달려 건넌다', repeat: true, if: { noPflag: 'w2' }, effects: [{ sound: 1 }, { pflag: 'w2' }], text: ['파이프가 끼익끼익 운다. 발끝이 물에 닿을락 말락 한다.', '건너편에 겨우 내려섰다.'] },
          { id: 'safe', label: '빛이 꺼진 물을 건넌다', repeat: true, if: { noPflag: 'w2', flag: 'sec2_done' }, effects: [{ pflag: 'w2' }], text: ['이제 그냥 차가운 물이다. 신발 속까지 젖은 것만 빼면.'] },
          { id: 'back', label: '파이프에 매달려 되돌아간다', repeat: true, if: { pflag: 'w2' }, effects: [{ sound: 1 }, { unpflag: 'w2' }], text: ['다시 게이트 쪽으로 건너왔다.'] },
        ],
      },
      f3_gen: {
        sense: '열기가 나오는 문을 연다',
        name: '발전기실', pos: [5, 2], scene: 'f3_gen', light: 'lit',
        doors: [{ to: 'f3_water' }],
        enterEvent: { encounter: 'main', perRoom: true, if: { noFlag: 'l2a' } },
        text: ['집채만 한 발전기가 방을 꽉 채우고 있다. 들어서자마자 얼굴이 화끈하다.'],
        choices: [
          ...lever('l2a', '발전기 옆', 'l2a'),
          { id: 'box', label: '공구 상자를 열어 본다', effects: [{ give: 'battery' }], text: ['드라이버 밑에 건전지 하나가 굴러다닌다.'] },
        ],
      },
      f3_cable: {
        sense: '불꽃이 튀는 복도로 간다',
        name: '케이블 복도', pos: [3, 2], scene: 'f3_hall', light: 'dim',
        doors: [{ to: 'f3_water' }, { to: 'f3_store' }],
        text: ['끊어진 케이블이 천장에서 늘어져 있다. 끝에서 가끔 파란 불꽃이 튄다.'],
        textIf: [{ if: { noNote: 'n3_2' }, text: ['벽돌 틈에 종이가 꽂혀 있다.'] }],
        choices: [
          { id: 'note', label: '벽돌 틈의 종이를 뺀다', if: { noNote: 'n3_2' }, effects: [{ note: 'n3_2' }], text: ['도리 글씨. 앞의 것보다 훨씬 급하게 썼다. 그래도 귀퉁이는 접었다.'] },
          { id: 'cable', label: '늘어진 케이블을 옆으로 치운다', effects: [{ hp: -1 }, { expr: 'shock' }], text: ['손끝이 찌릿했다. 케이블은 그대로 다시 늘어진다. 괜히 건드렸다.'] },
        ],
      },
      f3_store: {
        sense: '조용한 문을 연다',
        name: '자재 창고', pos: [2, 2], scene: 'f3_hall', light: 'lit', safe: true,
        doors: [{ to: 'f3_cable' }, { to: 'f3_ctrl' }],
        text: ['선반마다 전선 뭉치랑 고무장갑이 쌓여 있다. 구석에 손바닥만 한 천사 조각상이 하나 있다.', '이 방은 이상하게 조용하다.'],
        choices: [
          ...lever('l2b', '선반 뒤', 'l2b'),
          { id: 'shelf', label: '선반을 뒤진다', effects: [{ give: 'almond' }], text: ['장갑 상자 뒤에 아몬드워터가 한 병 있다.'] },
          { id: 'rest', label: '조각상 옆에 앉아 쉰다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['조각상 얼굴이 하도 만져져서 반질반질하다. 여기 앉았던 사람이 많았나 보다.'] },
        ],
      },
      f3_ctrl: {
        sense: '모니터 지직거리는 소리가 나는 문을 연다',
        name: '제어실', pos: [1, 2], scene: 'f3_panel', light: 'dim',
        doors: [{ to: 'f3_store' }, { to: 'f3_gate3', state: 'locked', needs: { flag: 'sec2_done' }, lockedText: '게이트 3이 잠겨 있다.' }],
        text: ['계기판 바늘이 전부 0에 가 있다. 모니터 하나만 혼자 지직거린다.'],
        textIf: [{ if: { noNote: 'n3_3' }, text: ['모니터 밑에 종이가 붙어 있다.'] }],
        choices: [
          ...lever('l2c', '계기판 밑', 'l2c'),
          { id: 'note', label: '모니터 밑의 종이를 뗀다', if: { noNote: 'n3_3' }, effects: [{ note: 'n3_3' }], text: ['연필이다. 글씨는 도리 것 같은데 너무 고르다. 쫓기면서 쓴 글씨가 이렇게 반듯할 리 없다.'] },
          { id: 'monitor', label: '모니터를 들여다본다', effects: [{ san: -1 }], text: ['화면 속 복도에 두 사람이 서 있다. 뒷모습이 낯익다. 한 사람이 천천히 돌아보려는 순간 화면이 꺼졌다.'] },
        ],
      },
      // ── 구간 3 (하운드가 곳곳에) ──
      f3_gate3: {
        sense: '게이트 3 너머로 간다',
        name: '게이트 3', pos: [1, 3], scene: 'f3_gate', light: 'dim',
        doors: [{ to: 'f3_ctrl' }, { to: 'f3_den' }],
        text: ['게이트 3 너머는 어둡다. 바닥에 길게 긁힌 자국이 여러 줄 나 있다.', '멀리서 으르렁거리는 소리가 난다.'],
        choices: [
          { id: 'listen', label: '숨을 죽이고 귀를 기울인다', effects: [{ san: -1 }], text: ['으르렁 소리가 두 군데서 들린다. 하나는 꽤 가깝다.'] },
        ],
      },
      f3_den: {
        sense: '으르렁거림이 들리는 쪽으로 간다',
        name: '하운드 굴', pos: [2, 3], scene: 'f3_hall', light: 'dark',
        doors: [{ to: 'f3_gate3' }, { to: 'f3_flood' }],
        enter: [{ san: -1 }],
        enterEvent: { encounter: 'main', perRoom: true, if: {} },
        text: ['바닥에 검은 머리카락이 뭉텅이로 흩어져 있다. 비린내가 코를 찌른다.'],
        choices: [...lever('l3a', '벽에 붙은', 'l3a')],
      },
      f3_flood: {
        sense: '김이 오르는 쪽으로 간다',
        name: '검은 물 방', pos: [3, 3], scene: 'f3_flood', light: 'dim',
        doors: [{ to: 'f3_den' }, { to: 'f3_turbine', needs: { pflag: 'w3' }, lockedText: '시커먼 물이 앞을 막고 있다.' }],
        text: ['바닥이 시커멓고 끈적한 물에 잠겨 있다. 김이 올라온다. 파이프에서 샌 기름 섞인 물이다.'],
        textIf: [{ if: { pflag: 'w3' }, text: ['지금은 건너편 난간 위에 있다.'] }],
        choices: [
          { id: 'wade', label: '검은 물을 그냥 건넌다', repeat: true, if: { noPflag: 'w3' }, effects: [{ hp: -4 }, { pflag: 'w3' }, { expr: 'surprise' }], text: ['뜨겁다. 정말 뜨겁다. 정강이가 익는 것 같다.', '이를 악물고 끝까지 건넜다.'] },
          { id: 'rail', label: '쇠 난간을 잡고 따라간다', repeat: true, if: { noPflag: 'w3' }, effects: [{ sound: 1 }, { pflag: 'w3' }], text: ['난간이 한 발짝마다 덜컹거린다. 소리가 물 위로 쫙 퍼졌다.'] },
          { id: 'back', label: '난간을 잡고 되돌아간다', repeat: true, if: { pflag: 'w3' }, effects: [{ sound: 1 }, { unpflag: 'w3' }], text: ['다시 하운드 굴 쪽으로 건너왔다.'] },
        ],
      },
      f3_turbine: {
        sense: '큰 기계가 멈춰 있는 방으로 간다',
        name: '터빈실', pos: [4, 3], scene: 'f3_gen', light: 'dim',
        doors: [{ to: 'f3_flood' }, { to: 'f3_relay' }],
        enterEvent: { encounter: 'main', perRoom: true, if: { soundGte: 1 } },
        text: ['멈춘 터빈이 방 한가운데 드러누워 있다. 날개 사이에 뭔가 웅크리고 자던 자국이 움푹 남았다. 아직 따뜻하다.'],
        choices: [...lever('l3b', '터빈 옆', 'l3b')],
      },
      f3_relay: {
        sense: '딸깍딸깍 소리가 이어지는 방으로 간다',
        name: '계전기실', pos: [5, 3], scene: 'f3_panel', light: 'dim',
        doors: [{ to: 'f3_turbine' }],
        enterEvent: { encounter: 'main', perRoom: true, if: { soundGte: 2 } },
        text: ['계전기가 벽을 따라 줄지어 딸깍거린다. 구석에 위로 올라가는 점검용 사다리가 있다.'],
        textIf: [{ if: { flag: 'sec3_done' }, text: ['사다리 꼭대기 해치가 열려 있다. 그 위로 입구 쪽 불빛이 보인다.'] }],
        choices: [...lever('l3c', '마지막', 'l3c')],
      },
    },
  };
})(window.BR);
