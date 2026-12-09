// 층 5 — 공포 호텔.
// 1부: 살충제로 나방 떼를 젤리로 → 로비 자판기에 젤리를 넣어 엘리베이터 열쇠 3개 + 사진 속 사람 나이순 버튼(2431).
// 2부: 객실 번호 501~505 중 빠진 504호를 찾고, 종이 세 장을 모으면 비상계단 천장에 숫자(739)가 드러난다.
(function (BR) {
  'use strict';
  BR.floors[5] = {
    id: 5,
    name: '공포 호텔',
    title: '층 5 · 공포 호텔',
    entity: 'moths',
    start: { solo: 'f5_lobby', coop: ['f5_lobby', 'f5_lobby'] },
    mapSize: [4, 3],
    exitTo: 6,
    codes: {
      photo: { code: '2431', flag: 'photo_ok', len: 4, numeric: true, label: '엘리베이터 버튼 · 사진 번호 네 개', text: ['버튼 네 개에 차례로 불이 들어왔다. 엘리베이터 안에서 모터가 돌기 시작한다.'], sys: '엘리베이터 버튼이 맞았다.', fail: ['버튼 불이 한꺼번에 꺼졌다. 순서가 틀렸다.'] },
      exit: { code: '739', flag: 'stair_ok', len: 3, numeric: true, label: '비상계단 자물쇠 · 숫자 세 개', text: ['자물쇠가 툭 하고 풀렸다.'], sys: '비상계단 자물쇠가 풀렸다.' },
    },
    brief: ['할 일: 엘리베이터를 움직이려면 열쇠 세 개랑 버튼 순서가 필요하다. 나방 떼는 살충제로.', '객실층에 올라가면 번호가 하나 빠진 방을 찾는다.'],
    goals: [
      { text: '살충제 찾기', done: { any: [{ has: 'spray' }, { flag: 'moths_gone' }] }, at: ['f5_storage'] },
      { text: '세탁실 나방 떼 처리하기', done: { flag: 'moths_gone' }, at: ['f5_laundry'] },
      { text: '자판기에 젤리 넣고 열쇠 받기 ({count:key5}/3)', done: { any: [{ has: ['key5', 3] }, { flag: 'elev_keys' }] }, at: ['f5_lobby'] },
      { text: '사진 속 사람들 나이 보기', done: { flag: 'saw_photos' }, at: ['f5_gallery'] },
      { text: '엘리베이터에 열쇠 꽂고 버튼 누르기', done: { flag: ['elev_keys', 'photo_ok'] }, at: ['f5_lobby'] },
      { text: '객실층에서 빠진 방 번호 찾기', done: { flag: 'found_504' }, at: ['f5_hall2'] },
      { text: '찢긴 종이 모으기 ({flags:paper1,paper2,paper3}/3)', done: { flag: ['paper1', 'paper2', 'paper3'] },
        at: [{ room: 'f5_r501', if: { noFlag: 'paper1' } }, { room: 'f5_r503', if: { noFlag: 'paper2' } }, { room: 'f5_r504', if: { noFlag: 'paper3' } }] },
      { text: '비상계단 자물쇠 열기', done: { flag: 'stair_ok' }, at: ['f5_stair'] },
      { text: '계단으로 내려가기', done: { flag: 'never' }, at: ['f5_stair'] },
    ],
    ambient: [
      '어느 방에서 텔레비전 소리가 새어 나온다. 박수 소리만 계속 반복된다.',
      '복도 끝에 룸서비스 카트가 서 있다. 덮개 밑에서 김이 올라온다.',
      '"방해하지 마시오" 팻말이 문고리마다 걸려 있다. 전부 안쪽을 보고 걸렸다.',
      '샹들리에 유리알 하나가 혼자 흔들린다. 딸랑.',
      '카펫에 담뱃불 자국이 나 있다. 세어 보니 열세 개. 왜 셌는지 모르겠다.',
      '호텔 방향제 냄새가 너무 진해서 머리가 아프다. 그 밑에 다른 냄새가 깔려 있다.',
    ],
    notes: {
      n5_1: { text: ['나방에 약 뿌리면 단내 남. 자판기는 단 거 좋아함.'], paper: '볼펜. 귀퉁이에 객실 번호를 적어 놨다. 501, 502, 503, 504, 505. 귀퉁이가 세모로 접혀 있다.', truth: true },
      n5_2: { text: ['방 번호 셀 것. 없는 호수에 종이 있음.'], paper: '볼펜 글씨가 떨린다. 손이 많이 추웠나 보다. 귀퉁이가 세모로 접혀 있다.', truth: true },
      n5_3: { text: ['502호에 모모 있음. 문 좀 열어 줘.'], paper: '연필. 도리 글씨를 따라 그린 것 같다. ㄹ 꼬리가 너무 짧다. 귀퉁이는 반듯하다.', truth: false },
    },
    rules: [
      { if: { flag: ['paper1', 'paper2', 'paper3'] }, effects: [{ flag: 'ceiling_code' }, { text: ['찢긴 종이 세 장을 맞춰 보니 가장자리가 딱 맞물린다.', '합쳐 놓으니 약도가 된다. 화살표가 비상계단 천장을 가리킨다.'] }], sys: '종이 세 장이 모였다.' },
    ],
    encounters: {
      moths: {
        entity: 'moths', scene: 'f5_moths',
        text: ['문을 열자마자 하얀 가루가 확 쏟아졌다.', '나방이다. 수백 마리가 얼굴로 날아든다. 날갯짓 소리에 귀가 먹먹하다.'],
        options: [
          { id: 'spray', label: '살충제를 뿌린다', needs: 'spray', correct: true, effects: [{ flag: 'moths_gone' }, { give: 'mothjelly', n: 3 }], text: ['치이익. 나방들이 후두둑 떨어지더니 바닥에서 끈적하게 뭉쳤다.', '말캉한 덩어리 세 개. 젤리 같다. 일단 주웠다.'] },
          { id: 'flee', label: '문을 닫고 물러난다', correct: true, text: ['문을 닫았다. 문틈으로 가루가 계속 새어 나온다. 나방은 아직 안에 있다.'] },
          { id: 'swat', label: '손을 휘저어 쫓는다', wrong: { hp: -2, san: -2 }, text: ['날개가 입이랑 눈에 들러붙었다. 퉤퉤 뱉어도 가루가 혀에 남는다.'] },
          { id: 'hold', label: '숨을 참고 버틴다', wrong: { san: -3 }, text: ['결국 숨을 들이켰다. 가루가 콧속으로 들어왔다. 머리가 핑 돈다.'] },
        ],
        success: ['날갯짓 소리가 잦아들었다.'],
        timeout: ['나방에 둘러싸여서 앞이 하얗다. 정신이 아득하다.'],
      },
      mimic: {
        entity: 'skinstealer', scene: 'f5_skinstealer', once: true,
        text: ['502호 침대 끝에 모모가 등을 돌리고 앉아 있다.', '목이 천천히 돌아간다. 계속 돌아간다. 사람 목이 돌아갈 수 있는 데보다 더.'],
        textSolo: ['502호 침대 끝에 누가 등을 돌리고 앉아 있다.', '목이 천천히 돌아간다. 계속 돌아간다. 사람 목이 돌아갈 수 있는 데보다 더.'],
        options: [
          { id: 'go', label: '다가가서 어깨를 잡는다', wrong: { hp: -3, san: -3 }, text: ['어깨가 손안에서 물렁하게 푹 꺼졌다. 뼈가 없다.'] },
          { id: 'ask', label: '채팅으로 확인 질문을 보낸다', coop: true, neutral: true, effects: [{ sys: '{me}: 너 지금 어디야?' }], text: ['대답이 없다.'] },
          { id: 'out', label: '뒷걸음질로 나가서 문을 닫는다', correct: true, text: ['문을 닫았다. 안쪽에서 손톱으로 문을 긁는다. 사각, 사각.'] },
          { id: 'call', label: '이름을 불러 본다', wrong: { san: -2, sound: 1 }, text: ['대답이 왔다. 같은 목소리로. 반 박자 늦게.'] },
        ],
        success: ['긁는 소리가 멈췄다.'],
        timeout: ['그게 일어섰다. 머리가 천장에 닿는다.'],
      },
      main: {
        entity: 'hound', scene: 'f5_hound', trigger: { soundGte: 3 },
        text: ['복도 카펫 위로 뭔가 네 발로 미끄러지듯 다가온다. 길고 검은 머리카락이 카펫에 끌린다.'],
        options: [
          { id: 'run', label: '돌아서서 뛴다', wrong: { hp: -3 }, text: ['두꺼운 카펫에 발이 걸렸다. 넘어지면서 무릎을 찧었다.'] },
          { id: 'flash', label: '손전등을 비춘다', needs: 'flashlight', progress: 3, neutral: true, text: ['불빛을 맞은 그게 고개를 세차게 턴다.'] },
          { id: 'stare', label: '눈을 마주치고 버틴다', neutral: true, addTurn: 1, text: ['머리카락 너머 뭔가랑 눈이 마주쳤다. 그게 멈칫한다.'] },
          { id: 'room', label: '가까운 객실로 뛰어든다', wrong: { hp: -2, sound: 1 }, text: ['문이 잠겨 있다. 손잡이만 덜컹덜컹.'] },
        ],
        success: ['그게 복도 끝 어둠 속으로 기어 들어갔다.'],
        timeout: ['머리카락 사이로 입이 쩍 벌어졌다.'],
      },
    },
    rooms: {
      // ── 1부: 로비층 ──
      f5_lobby: {
        sense: '샹들리에 불빛이 보이는 로비로 간다',
        name: '호텔 로비', pos: [1, 2], scene: 'f5_lobby', light: 'lit', safe: true,
        doors: [{ to: 'f5_gallery' }, { to: 'f5_laundry' }, { to: 'f5_hall', state: 'locked', needs: { flag: ['elev_keys', 'photo_ok'] }, lockedText: '엘리베이터가 꿈쩍도 안 한다. 열쇠 구멍 셋에 버튼 넷.' }],
        textFirst: ['계단이 끝나자 빨간 카펫이랑 샹들리에가 나왔다. 호텔 로비다.', '프런트 종이 땡, 한 번 울렸다. 프런트엔 아무도 없다.'],
        text: ['프런트 옆에 오래된 자판기가 있다. 동전 넣는 데가 없고 대신 끈적한 투입구가 뚫려 있다.', '엘리베이터 옆에 열쇠 구멍 셋, 버튼 넷. 버튼마다 작은 액자 번호가 붙어 있다.'],
        textIf: [{ if: { noNote: 'n5_1' }, text: ['프런트 종 밑에 종이가 깔려 있다.'] }, { if: { flag: 'elev_keys' }, text: ['열쇠 세 개가 꽂혀 있다.'] }],
        choices: [
          { id: 'note', label: '종 밑의 종이를 꺼낸다', if: { noNote: 'n5_1' }, effects: [{ note: 'n5_1' }], text: ['도리 글씨. 귀퉁이 접힌 데 객실 번호를 적어 놨다. 501, 502, 503, 504, 505.'] },
          { id: 'vend', label: '자판기에 젤리를 넣는다', if: { has: 'mothjelly' }, repeat: true, effects: [{ take: 'mothjelly' }, { give: 'key5' }, { expr: 'joy' }], text: ['투입구가 젤리를 쭉 빨아들였다. 덜컹, 열쇠 하나가 떨어진다.', '자판기에서 트림 같은 소리가 났다. 못 들은 걸로 했다.'] },
          { id: 'keys', label: '엘리베이터에 열쇠 셋을 꽂는다', if: { has: ['key5', 3], noFlag: 'elev_keys' }, effects: [{ take: 'key5', n: 3 }, { flag: 'elev_keys' }], text: ['열쇠 세 개를 차례로 돌렸다. 버튼에 희미하게 불이 들어온다.'] },
          { id: 'buttons', label: '사진 번호 버튼을 누른다', if: { flag: 'elev_keys', noFlag: 'photo_ok' }, repeat: true, effects: [{ panel: 'code:photo' }] },
          { id: 'rest', label: '로비 소파에 앉아 숨을 고른다', if: { sanLt: 10 }, perVisit: true, effects: [{ san: 1 }], text: ['소파가 눅눅하다. 엉덩이가 축축해지는 게 느껴지지만 일어나기 싫다.'] },
        ],
      },
      f5_gallery: {
        sense: '액자가 걸린 복도로 간다',
        name: '사진 복도', pos: [1, 1], scene: 'f5_hall', light: 'dim',
        doors: [{ to: 'f5_lobby' }, { to: 'f5_storage' }],
        text: ['벽에 번호 붙은 액자가 네 개 걸려 있다.', '1번은 머리가 하얗게 센 할머니. 2번은 포대기에 싸인 아기. 3번은 넥타이 맨 중년 남자. 4번은 교복 입은 여자애.'],
        enter: [{ flag: 'saw_photos' }],
        choices: [
          { id: 'look', label: '사진 속 얼굴을 오래 본다', effects: [{ san: -1 }], text: ['네 사람이 다 같은 쪽을 보고 있다. 이쪽이다.', '한 발 옆으로 비켜서 봤다. 눈이 따라왔다.'] },
        ],
      },
      f5_storage: {
        sense: '약품 냄새가 나는 문을 연다',
        name: '청소 창고', pos: [2, 1], scene: 'f5_room', light: 'dim',
        doors: [{ to: 'f5_gallery' }],
        text: ['대걸레랑 양동이가 있다. 선반에 스프레이 통이 줄지어 서 있다.'],
        choices: [
          { id: 'spray', label: '살충제를 챙긴다', if: { noHas: 'spray', noFlag: 'moths_gone' }, effects: [{ give: 'spray' }], text: ['반쯤 남은 살충제다. 흔들어 보니 찰랑찰랑한다.'] },
          { id: 'shelf', label: '선반 밑을 뒤진다', effects: [{ give: 'battery' }], text: ['먼지 뭉치 사이에서 건전지 하나가 나왔다.'] },
        ],
      },
      f5_laundry: {
        sense: '날갯짓 소리가 나는 문을 연다',
        name: '세탁실', pos: [2, 2], scene: 'f5_room', light: 'dim',
        doors: [{ to: 'f5_lobby' }],
        enterEvent: { encounter: 'moths', if: { noFlag: 'moths_gone' } },
        text: ['세탁기 문이 다 열려 있다. 바닥에 하얀 가루가 깔렸다.'],
        textIf: [{ if: { flag: 'moths_gone' }, text: ['바닥에 젤리 뭉쳤던 자국만 끈적하게 남았다.'] }],
        choices: [
          { id: 'machine', label: '세탁기 안을 들여다본다', effects: [{ san: -1 }], text: ['빨래 대신 하얀 고치가 꽉 차 있다. 몇 개가 꿈틀거렸다.'] },
        ],
      },
      // ── 2부: 객실층 ──
      f5_hall: {
        sense: '엘리베이터를 타고 객실층으로 간다',
        name: '객실 복도', pos: [3, 2], scene: 'f5_hall', light: 'dim',
        doors: [{ to: 'f5_lobby' }, { to: 'f5_r501' }, { to: 'f5_r502' }, { to: 'f5_hall2' }],
        textFirst: ['엘리베이터 문이 열리자 객실 복도가 끝도 없이 뻗어 있다.', '카펫 무늬가 빙글빙글 돌아서 오래 보면 속이 울렁거린다.'],
        text: ['문패에 501, 502. 복도가 안쪽으로 꺾인다.'],
        choices: [
          { id: 'carpet', label: '카펫 무늬를 따라가 본다', effects: [{ san: -1 }], text: ['무늬가 화살표처럼 안쪽을 가리키는 것 같다. 아니다, 그냥 무늬다. 아마.'] },
        ],
      },
      f5_hall2: {
        sense: '복도 안쪽으로 간다',
        name: '복도 안쪽', pos: [4, 2], scene: 'f5_hall', light: 'dim',
        doors: [{ to: 'f5_hall' }, { to: 'f5_r503' }, { to: 'f5_stair' }, { to: 'f5_r504', state: 'locked', needs: { flag: 'found_504' }, lockedText: '벽지밖에 없다.' }],
        text: ['문패에 503, 505. 503이랑 505 사이 벽지만 혼자 새것이다.', '복도 끝에 초록 비상구 불빛이 있다.'],
        textIf: [{ if: { noNote: 'n5_2' }, text: ['505호 문고리에 종이가 걸려 있다.'] }, { if: { flag: 'found_504' }, text: ['찢어진 벽지 사이로 504호 문이 보인다.'] }],
        choices: [
          { id: 'note', label: '505호 문고리의 종이를 뺀다', if: { noNote: 'n5_2' }, effects: [{ note: 'n5_2' }], text: ['볼펜 글씨가 덜덜 떨렸다. 귀퉁이는 그래도 세모로 접혀 있다.'] },
          { id: 'peel', label: '503과 505 사이 벽지를 뜯는다', if: { noFlag: 'found_504' }, effects: [{ flag: 'found_504' }, { open: 'f5_r504' }, { sound: 1 }, { expr: 'joy' }], text: ['손톱으로 이음매를 긁어서 잡아당겼다. 벽지가 길게 찢어진다.', '그 밑에 문이 있다. 504호.'] },
          { id: '505', label: '505호 문을 열어 본다', effects: [{ san: -1 }], text: ['문 너머에 이 복도가 또 있다. 저 끝에서 누가 505호 문을 열고 이쪽을 보고 있다.', '얼른 닫았다.'] },
        ],
      },
      f5_r501: {
        sense: '501호 문을 연다',
        name: '501호', pos: [3, 1], scene: 'f5_room', light: 'dim',
        doors: [{ to: 'f5_hall' }],
        text: ['침대가 각 잡혀 정돈돼 있다. 협탁 위에 찢긴 종이 한 장.'],
        choices: [{ id: 'paper', label: '협탁 위 종이를 집는다', if: { noFlag: 'paper1' }, effects: [{ flag: 'paper1' }, { expr: 'joy' }], text: ['반쯤 찢긴 종이다. 굵게 "7"이라고 쓰여 있다.'] }],
      },
      f5_r502: {
        sense: '502호 문을 연다',
        name: '502호', pos: [4, 1], scene: 'f5_room', light: 'dark',
        doors: [{ to: 'f5_hall' }],
        enterEvent: { encounter: 'mimic', if: {} },
        text: ['불이 꺼져 있다. 침대 시트가 사람 모양으로 움푹 꺼져 있다.'],
        textIf: [{ if: { noNote: 'n5_3' }, text: ['문 안쪽에 종이가 테이프로 붙어 있다.'] }],
        choices: [{ id: 'note', label: '문 안쪽의 종이를 뗀다', if: { noNote: 'n5_3' }, effects: [{ note: 'n5_3' }], text: ['도리 글씨를 따라 그린 글씨다. ㄹ 꼬리가 짧고, 귀퉁이가 반듯하다.'] }],
      },
      f5_r503: {
        sense: '503호 문을 연다',
        name: '503호', pos: [4, 3], scene: 'f5_room', light: 'dim',
        doors: [{ to: 'f5_hall2' }],
        text: ['욕실 문이 반쯤 열려 있다. 거울에 김이 뿌옇게 서렸다. 방금 누가 샤워한 것처럼.'],
        choices: [
          { id: 'paper', label: '거울 틈에 끼운 종이를 뺀다', if: { noFlag: 'paper2' }, effects: [{ flag: 'paper2' }, { expr: 'joy' }], text: ['찢긴 종이에 "3".'] },
          { id: 'mirror', label: '거울의 김을 손으로 닦는다', effects: [{ san: -1 }], text: ['뒤를 돌아봤다. 아무도 없다.', '거울 속엔 두 사람이 서 있다.'] },
        ],
      },
      f5_r504: {
        sense: '504호 문을 연다',
        name: '504호', pos: [3, 3], scene: 'f5_room', light: 'dark',
        doors: [{ to: 'f5_hall2' }],
        enter: [{ san: -1 }],
        text: ['먼지가 발목까지 쌓였다. 아무도 안 들어왔던 방이다.', '그런데 침대 위에 가방이 두 개 있다. 하나는 지금 메고 있는 가방이랑 똑같다. 지퍼에 달린 열쇠고리까지.'],
        choices: [
          { id: 'paper', label: '가방 위의 종이를 집는다', if: { noFlag: 'paper3' }, effects: [{ flag: 'paper3' }, { expr: 'joy' }], text: ['찢긴 종이에 "9".'] },
          { id: 'bag', label: '똑같은 가방을 열어 본다', effects: [{ give: 'almond' }], text: ['아몬드워터 한 병. 그리고 수첩이 하나 들어 있다.', '도리 글씨로 꽉 차 있다. 이번 층 이야기까지 적혀 있다.'] },
        ],
      },
      f5_stair: {
        sense: '비상구 불빛 쪽으로 간다',
        name: '비상계단', pos: [2, 3], scene: 'f5_stair', light: 'dim', safe: true,
        doors: [{ to: 'f5_hall2' }],
        text: ['계단 문에 번호 자물쇠가 걸려 있다. 숫자 세 칸.'],
        textIf: [{ if: { flag: 'ceiling_code' }, text: ['천장을 올려다봤다. 아까는 그냥 얼룩이었는데, 지금은 숫자로 보인다. 7, 3, 9.'] }, { if: { noFlag: 'ceiling_code' }, text: ['천장에 누런 얼룩이 번져 있다. 무슨 모양 같기도 하다.'] }],
        choices: [
          { id: 'lock', label: '번호 자물쇠를 돌린다', if: { noFlag: 'stair_ok' }, repeat: true, effects: [{ panel: 'code:exit' }] },
          { id: 'down', label: '계단을 내려간다', if: { flag: 'stair_ok' }, effects: [{ floor: 6 }], text: ['아래에서 뜨거운 김이 훅 올라온다. 보일러 돌아가는 소리가 난다.'] },
        ],
      },
    },
  };
})(window.BR);
