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
      photo: { code: '2431', flag: 'photo_ok', len: 4, numeric: true, label: '엘리베이터 버튼 · 사진 번호 네 개', text: ['버튼 네 개에 차례로 불이 들어온다. 엘리베이터가 깨어난다.'], sys: '엘리베이터 버튼이 맞았다.', fail: ['버튼 불이 모두 꺼진다. 순서가 틀렸다.'] },
      exit: { code: '739', flag: 'stair_ok', len: 3, numeric: true, label: '비상계단 자물쇠 · 숫자 세 개', text: ['자물쇠가 툭 풀린다.'], sys: '비상계단 자물쇠가 풀렸다.' },
    },
    brief: ['할 일: 엘리베이터를 움직이려면 열쇠 세 개와 버튼 순서가 필요하다. 나방은 살충제로.', '객실층에 가면 번호가 하나 빠진 방을 찾는다.'],
    goals: [
      { text: '살충제 찾기', done: { any: [{ has: 'spray' }, { flag: 'moths_gone' }] }, at: ['f5_storage'] },
      { text: '세탁실 나방 떼 쫓기', done: { flag: 'moths_gone' }, at: ['f5_laundry'] },
      { text: '자판기에 젤리 넣어 열쇠 받기 ({count:key5}/3)', done: { any: [{ has: ['key5', 3] }, { flag: 'elev_keys' }] }, at: ['f5_lobby'] },
      { text: '사진 속 사람들 나이 확인하기', done: { flag: 'saw_photos' }, at: ['f5_gallery'] },
      { text: '엘리베이터에 열쇠 꽂고 버튼 누르기', done: { flag: ['elev_keys', 'photo_ok'] }, at: ['f5_lobby'] },
      { text: '객실층에서 빠진 방 번호 찾기', done: { flag: 'found_504' }, at: ['f5_hall2'] },
      { text: '종이 모으기 ({flags:paper1,paper2,paper3}/3)', done: { flag: ['paper1', 'paper2', 'paper3'] },
        at: [{ room: 'f5_r501', if: { noFlag: 'paper1' } }, { room: 'f5_r503', if: { noFlag: 'paper2' } }, { room: 'f5_r504', if: { noFlag: 'paper3' } }] },
      { text: '비상계단 자물쇠 열기', done: { flag: 'stair_ok' }, at: ['f5_stair'] },
      { text: '계단으로 내려가기', done: { flag: 'never' }, at: ['f5_stair'] },
    ],
    notes: {
      n5_1: { text: ['나방은 약을 맞으면 단 것이 된다. 자판기는 단 것을 좋아한다.'], truth: true },
      n5_2: { text: ['방 번호를 세어라. 없는 방에 종이가 있다.'], truth: true },
      n5_3: { text: ['502호에 모모가 있다. 문을 열어 줘.'], truth: false },
    },
    rules: [
      { if: { flag: ['paper1', 'paper2', 'paper3'] }, effects: [{ flag: 'ceiling_code' }, { text: ['종이 세 장의 찢긴 가장자리가 맞물린다. 지도처럼 화살표 하나 — 비상계단 천장.'] }], sys: '종이 세 장이 모였다.' },
    ],
    encounters: {
      moths: {
        entity: 'moths', scene: 'f5_moths',
        text: ['문을 열자 하얀 가루가 쏟아진다.', '수백 마리 나방이 얼굴로 날아든다. 날갯짓 소리가 귀를 덮는다.'],
        options: [
          { id: 'spray', label: '살충제를 뿌린다', needs: 'spray', correct: true, effects: [{ flag: 'moths_gone' }, { give: 'mothjelly', n: 3 }], text: ['쉬익. 나방들이 바닥에 떨어져 끈적한 덩어리로 뭉친다.', '젤리 세 덩이를 주웠다.'] },
          { id: 'flee', label: '문을 닫고 물러선다', correct: true, text: ['문틈으로 가루가 새어 나온다. 나방은 아직 안에 있다.'] },
          { id: 'swat', label: '손을 휘저어 쫓는다', wrong: { hp: -2, san: -2 }, text: ['날개가 입과 눈에 달라붙는다.'] },
          { id: 'hold', label: '숨을 참고 버틴다', wrong: { san: -3 }, text: ['가루가 콧속으로 들어온다. 머리가 핑 돈다.'] },
        ],
        success: ['날갯짓 소리가 잦아든다.'],
        timeout: ['나방 떼에 휩싸여 정신이 아득해진다.'],
      },
      mimic: {
        entity: 'skinstealer', scene: 'f5_skinstealer', once: true,
        text: ['502호 안, 침대 끝에 모모가 앉아 있다. 등을 보인 채.', '목이 천천히, 너무 많이 돌아간다.'],
        textSolo: ['502호 안, 침대 끝에 누군가 앉아 있다. 등을 보인 채.', '목이 천천히, 너무 많이 돌아간다.'],
        options: [
          { id: 'go', label: '다가가 어깨를 잡는다', wrong: { hp: -3, san: -3 }, text: ['어깨가 손 안에서 물렁하게 꺼진다.'] },
          { id: 'ask', label: '채팅으로 확인 질문을 보낸다', coop: true, neutral: true, effects: [{ sys: '{me}: 지금 어디야?' }], text: ['대답이 없다.'] },
          { id: 'out', label: '뒷걸음질로 나가 문을 닫는다', correct: true, text: ['문을 닫는다. 안에서 손톱이 문을 긁는다.'] },
          { id: 'call', label: '이름을 부른다', wrong: { san: -2, sound: 1 }, text: ['같은 목소리로 대답이 돌아온다. 조금 늦게.'] },
        ],
        success: ['긁는 소리가 멎었다.'],
        timeout: ['그것이 일어선다. 키가 천장에 닿는다.'],
      },
      main: {
        entity: 'hound', scene: 'f5_hound', trigger: { soundGte: 3 },
        text: ['복도 카펫 위로 무언가 네 발로 미끄러져 온다. 긴 검은 머리카락.'],
        options: [
          { id: 'run', label: '뒤돌아 달린다', wrong: { hp: -3 }, text: ['카펫이 발을 붙잡는다.'] },
          { id: 'flash', label: '손전등을 비춘다', needs: 'flashlight', progress: 3, neutral: true, text: ['빛을 맞은 그것이 고개를 흔든다.'] },
          { id: 'stare', label: '눈을 맞추고 버틴다', neutral: true, addTurn: 1, text: ['머리카락 너머와 눈이 마주친다. 멈칫한다.'] },
          { id: 'room', label: '가까운 객실로 뛰어든다', wrong: { hp: -2, sound: 1 }, text: ['문이 잠겨 있다. 손잡이만 덜컹거린다.'] },
        ],
        success: ['그것이 복도 끝 어둠으로 기어 들어간다.'],
        timeout: ['머리카락 사이로 입이 벌어진다.'],
      },
    },
    rooms: {
      // ── 1부: 로비층 ──
      f5_lobby: {
        sense: '샹들리에 불빛이 보이는 로비로 간다',
        name: '호텔 로비', pos: [1, 2], scene: 'f5_lobby', light: 'lit', safe: true,
        doors: [{ to: 'f5_gallery' }, { to: 'f5_laundry' }, { to: 'f5_hall', state: 'locked', needs: { flag: ['elev_keys', 'photo_ok'] }, lockedText: '엘리베이터가 움직이지 않는다. 열쇠 구멍 셋과 버튼 넷.' }],
        textFirst: ['계단 끝에서 붉은 카펫과 샹들리에가 나타난다.', '프런트 종이 한 번 울린다. 아무도 없다.'],
        text: ['프런트 옆에 낡은 자판기. 동전 구멍 대신 끈적한 투입구가 있다.', '엘리베이터 옆에 열쇠 구멍 셋, 버튼 넷. 버튼마다 작은 액자 번호가 붙어 있다.'],
        textIf: [{ if: { noNote: 'n5_1' }, text: ['프런트 종 아래에 쪽지가 깔려 있다.'] }, { if: { flag: 'elev_keys' }, text: ['열쇠 셋이 꽂혀 있다.'] }],
        choices: [
          { id: 'note', label: '종 아래 쪽지를 꺼낸다', if: { noNote: 'n5_1' }, effects: [{ note: 'n5_1' }], text: ['도리의 글씨. 쪽지 귀퉁이에 객실 번호 목록이 적혀 있다: 501, 502, 503, 504, 505.'] },
          { id: 'vend', label: '자판기에 젤리를 넣는다', if: { has: 'mothjelly' }, repeat: true, effects: [{ take: 'mothjelly' }, { give: 'key5' }, { expr: 'joy' }], text: ['투입구가 젤리를 삼킨다. 덜컹, 열쇠 하나가 떨어진다.'] },
          { id: 'keys', label: '열쇠 셋을 엘리베이터에 꽂는다', if: { has: ['key5', 3], noFlag: 'elev_keys' }, effects: [{ take: 'key5', n: 3 }, { flag: 'elev_keys' }], text: ['열쇠 셋이 차례로 돌아간다. 버튼에 희미한 불이 들어온다.'] },
          { id: 'buttons', label: '사진 번호 버튼을 누른다', if: { flag: 'elev_keys', noFlag: 'photo_ok' }, repeat: true, effects: [{ panel: 'code:photo' }] },
          { id: 'rest', label: '로비 소파에 앉아 숨을 고른다', if: { sanLt: 10 }, perVisit: true, effects: [{ san: 1 }], text: ['소파가 눅눅하다. 그래도 앉을 수 있다.'] },
        ],
      },
      f5_gallery: {
        sense: '액자가 걸린 복도로 간다',
        name: '사진 복도', pos: [1, 1], scene: 'f5_hall', light: 'dim',
        doors: [{ to: 'f5_lobby' }, { to: 'f5_storage' }],
        text: ['벽에 번호 붙은 액자 넷.', '1번 흰머리 할머니. 2번 강보에 싸인 아기. 3번 넥타이를 맨 중년 남자. 4번 교복 입은 소녀.'],
        enter: [{ flag: 'saw_photos' }],
        choices: [
          { id: 'look', label: '사진 속 얼굴을 오래 본다', effects: [{ san: -1 }], text: ['네 사람 모두 같은 쪽을 보고 있다. 이쪽이다.'] },
        ],
      },
      f5_storage: {
        sense: '약품 냄새가 나는 문을 연다',
        name: '청소 창고', pos: [2, 1], scene: 'f5_room', light: 'dim',
        doors: [{ to: 'f5_gallery' }],
        text: ['대걸레와 양동이. 선반에 스프레이 통이 줄지어 있다.'],
        choices: [
          { id: 'spray', label: '살충제를 챙긴다', if: { noHas: 'spray', noFlag: 'moths_gone' }, effects: [{ give: 'spray' }], text: ['반쯤 남은 살충제. 흔들자 찰랑거린다.'] },
          { id: 'shelf', label: '선반 아래를 뒤진다', effects: [{ give: 'battery' }], text: ['배터리 하나.'] },
        ],
      },
      f5_laundry: {
        sense: '날갯짓 소리가 나는 문을 연다',
        name: '세탁실', pos: [2, 2], scene: 'f5_room', light: 'dim',
        doors: [{ to: 'f5_lobby' }],
        enterEvent: { encounter: 'moths', if: { noFlag: 'moths_gone' } },
        text: ['세탁기들이 입을 벌리고 있다. 바닥에 하얀 가루.'],
        textIf: [{ if: { flag: 'moths_gone' }, text: ['바닥에 나방 젤리 자국만 남았다.'] }],
        choices: [
          { id: 'machine', label: '세탁기 안을 들여다본다', effects: [{ san: -1 }], text: ['빨래 대신 하얀 고치가 가득하다.'] },
        ],
      },
      // ── 2부: 객실층 ──
      f5_hall: {
        sense: '엘리베이터를 타고 객실층으로 간다',
        name: '객실 복도', pos: [3, 2], scene: 'f5_hall', light: 'dim',
        doors: [{ to: 'f5_lobby' }, { to: 'f5_r501' }, { to: 'f5_r502' }, { to: 'f5_hall2' }],
        textFirst: ['엘리베이터 문이 열리자 끝없는 객실 복도.', '카펫 무늬가 눈을 어지럽힌다.'],
        text: ['문패: 501, 502. 복도가 안쪽으로 꺾인다.'],
        choices: [
          { id: 'carpet', label: '카펫 무늬를 따라 본다', effects: [{ san: -1 }], text: ['무늬가 화살표처럼 안쪽을 가리킨다. 아니, 그냥 무늬다.'] },
        ],
      },
      f5_hall2: {
        sense: '복도 안쪽으로 간다',
        name: '복도 안쪽', pos: [4, 2], scene: 'f5_hall', light: 'dim',
        doors: [{ to: 'f5_hall' }, { to: 'f5_r503' }, { to: 'f5_stair' }, { to: 'f5_r504', state: 'locked', needs: { flag: 'found_504' }, lockedText: '벽지뿐이다.' }],
        text: ['문패: 503, 505. 503과 505 사이 벽지가 유난히 새것이다.', '복도 끝에 초록 비상구 불빛.'],
        textIf: [{ if: { noNote: 'n5_2' }, text: ['505호 문고리에 쪽지가 걸려 있다.'] }, { if: { flag: 'found_504' }, text: ['찢긴 벽지 사이로 504호 문이 드러나 있다.'] }],
        choices: [
          { id: 'note', label: '505호 문고리의 쪽지를 뺀다', if: { noNote: 'n5_2' }, effects: [{ note: 'n5_2' }], text: ['글씨가 떨린다.'] },
          { id: 'peel', label: '503과 505 사이 벽지를 뜯는다', if: { noFlag: 'found_504' }, effects: [{ flag: 'found_504' }, { open: 'f5_r504' }, { sound: 1 }, { expr: 'joy' }], text: ['벽지가 길게 찢어진다. 그 아래 504호 문.'] },
          { id: '505', label: '505호 문을 연다', effects: [{ san: -1 }], text: ['문 너머에 같은 복도가 있다. 얼른 닫는다.'] },
        ],
      },
      f5_r501: {
        sense: '501호 문을 연다',
        name: '501호', pos: [3, 1], scene: 'f5_room', light: 'dim',
        doors: [{ to: 'f5_hall' }],
        text: ['정돈된 침대. 협탁 위에 찢긴 종이 한 장.'],
        choices: [{ id: 'paper', label: '협탁의 종이를 집는다', if: { noFlag: 'paper1' }, effects: [{ flag: 'paper1' }, { expr: 'joy' }], text: ['찢긴 종이. 굵은 숫자 "7".'] }],
      },
      f5_r502: {
        sense: '502호 문을 연다',
        name: '502호', pos: [4, 1], scene: 'f5_room', light: 'dark',
        doors: [{ to: 'f5_hall' }],
        enterEvent: { encounter: 'mimic', if: {} },
        text: ['불이 꺼져 있다. 침대 시트가 사람 모양으로 꺼져 있다.'],
        textIf: [{ if: { noNote: 'n5_3' }, text: ['문 안쪽에 쪽지가 테이프로 붙어 있다.'] }],
        choices: [{ id: 'note', label: '문 안쪽 쪽지를 뗀다', if: { noNote: 'n5_3' }, effects: [{ note: 'n5_3' }], text: ['도리의 글씨를 흉내 낸 글씨. 획이 조금씩 틀리다.'] }],
      },
      f5_r503: {
        sense: '503호 문을 연다',
        name: '503호', pos: [4, 3], scene: 'f5_room', light: 'dim',
        doors: [{ to: 'f5_hall2' }],
        text: ['욕실 문이 반쯤 열려 있다. 거울에 김이 서려 있다.'],
        choices: [
          { id: 'paper', label: '거울 틈의 종이를 뺀다', if: { noFlag: 'paper2' }, effects: [{ flag: 'paper2' }, { expr: 'joy' }], text: ['찢긴 종이. 숫자 "3".'] },
          { id: 'mirror', label: '거울의 김을 닦는다', effects: [{ san: -1 }], text: ['내 뒤에 아무도 없다. 그런데 거울 속엔 둘이다.'] },
        ],
      },
      f5_r504: {
        sense: '504호 문을 연다',
        name: '504호', pos: [3, 3], scene: 'f5_room', light: 'dark',
        doors: [{ to: 'f5_hall2' }],
        enter: [{ san: -1 }],
        text: ['먼지가 발목까지 쌓여 있다. 아무도 들어온 적이 없는 방.', '그런데 침대 위에 가방 두 개. 하나는 내 것이다.'],
        choices: [
          { id: 'paper', label: '가방 위의 종이를 집는다', if: { noFlag: 'paper3' }, effects: [{ flag: 'paper3' }, { expr: 'joy' }], text: ['찢긴 종이. 숫자 "9".'] },
          { id: 'bag', label: '내 가방을 연다', effects: [{ give: 'almond' }], text: ['아몬드워터 한 병과, 내 글씨로 가득한 수첩.'] },
        ],
      },
      f5_stair: {
        sense: '비상구 불빛 쪽으로 간다',
        name: '비상계단', pos: [2, 3], scene: 'f5_stair', light: 'dim', safe: true,
        doors: [{ to: 'f5_hall2' }],
        text: ['계단 문에 번호 자물쇠. 숫자 세 개.'],
        textIf: [{ if: { flag: 'ceiling_code' }, text: ['천장을 올려다보니, 얼룩이 숫자처럼 보인다. 7, 3, 9.'] }, { if: { noFlag: 'ceiling_code' }, text: ['천장에 얼룩이 번져 있다. 무언가 모양 같기도 하다.'] }],
        choices: [
          { id: 'lock', label: '번호 자물쇠를 돌린다', if: { noFlag: 'stair_ok' }, repeat: true, effects: [{ panel: 'code:exit' }] },
          { id: 'down', label: '계단을 내려간다', if: { flag: 'stair_ok' }, effects: [{ floor: 6 }], text: ['아래에서 뜨거운 김이 올라온다. 보일러 소리.'] },
        ],
      },
    },
  };
})(window.BR);
