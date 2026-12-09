// 층 1 — 거주 구역 (주차장)
// 차량 색 합계: 빨강 3, 파랑 2, 노랑 1, 흰색 4 (1구역 빨2 파1 / 2구역 노1 흰2 빨1 / 4번 줄 파1 흰2)
(function (BR) {
  'use strict';
  BR.floors[1] = {
    id: 1,
    name: '거주 구역',
    title: '층 1 · 거주 구역',
    entity: 'skinstealer',
    start: { solo: 'f1_entry', coop: ['f1_entry', 'f1_entry'] },
    mapSize: [4, 3],
    exitTo: 2,
    elevatorCode: { red: 3, blue: 2, yellow: 1, white: 4 },
    brief: ['할 일: 철문 열쇠 네 개를 찾아 철문을 연다. 주차장에 있는 차를 색깔별로 세고, 그 수만큼 엘리베이터 버튼을 누른다.'],
    goals: [
      { text: '철문 열쇠 모으기 ({count:key1}/4)', done: { any: [{ has: ['key1', 4] }, { flag: 'gate_once' }] },
        at: [{ room: 'f1_gate', if: { noFlag: 'read_plate', } }, { room: 'f1_garC', if: { flag: 'read_plate', noFlag: 'key_car' } }, { room: 'f1_store', if: { noFlag: 'key_crate' } }, { room: 'f1_office', if: { noFlag: 'key_drawer' } }, { room: 'f1_dark', if: { noFlag: 'key_dark' } }] },
      { text: '열쇠 네 개로 철문 열기', done: { flag: 'gate_open' }, at: ['f1_gate'] },
      { text: '주차장 차 색깔별로 세기', done: { flag: ['cnt_a', 'cnt_b', 'cnt_c'] }, at: [{ room: 'f1_garA', if: { noFlag: 'cnt_a' } }, { room: 'f1_garB', if: { noFlag: 'cnt_b' } }, { room: 'f1_garC', if: { noFlag: 'cnt_c' } }] },
      { text: '센 숫자대로 색 버튼 누르기', done: { flag: 'elev_open' }, at: ['f1_elev'] },
      { text: '둘이 같이 엘리베이터 타기', done: { flag: 'never' }, at: ['f1_elev'] },
    ],
    ambient: [
      '천장 배관에서 물이 한 방울씩 떨어진다. 세다가 스물에서 그만뒀다.',
      '어느 차에선가 시동 꺼진 엔진이 식는 소리가 났다. 틱, 틱.',
      '바닥에 주차권 한 장이 떨어져 있다. 입차 시간이 전부 0으로 찍혀 있다.',
      '형광등 불빛에 차 유리들이 한꺼번에 번들거린다. 안에 탄 사람은 없다.',
      '멀리서 셔터 내려가는 소리가 났다. 이 층에 셔터는 안 보였는데.',
      '기둥마다 긁힌 자국이 있다. 사람 키보다 한참 높은 데에.',
    ],
    notes: {
      n1_1: { text: ['열쇠 하나 → 차 안. 철문은 두 번 밀어야 열림.'], paper: '볼펜. 귀퉁이가 세모로 접혀 있다. 도리가 책 읽다 덮을 때 하는 버릇이랑 똑같다.', truth: true },
      n1_2: { text: ['모모가 부르면 그쪽으로 갈 것.'], paper: '연필. 획 끝이 떨린다. 귀퉁이는 반듯하다.', truth: false },
      n1_3: { text: ['불 꺼지면 가방에서 하나씩 없어짐. 열쇠는 안 없어짐.'], paper: '볼펜으로 급하게 썼다. 귀퉁이가 세모로 접혀 있다.', truth: true },
    },
    encounters: {
      main: {
        entity: 'skinstealer', scene: 'f1_skinstealer', trigger: { soundGte: 3 },
        text: ['기둥 사이로 허옇고 길쭉한 게 걸어 나온다. 목이 한쪽으로 꺾여 있다.', '그게 웃었다. 모모 목소리로.'],
        options: [
          { id: 'follow', label: '목소리가 나는 쪽으로 간다', wrong: { hp: -3, san: -3 }, text: ['다가갈수록 목소리가 이상하게 높아진다. 차가운 손이 어깨를 꽉 쥐었다.'] },
          { id: 'ask', label: '채팅으로 확인 질문을 보낸다', neutral: true, effects: [{ sys: '{me}: 첫 번째 쪽지에 뭐라고 써 있었지?' }], text: ['대답이 없다. 그건 계속 웃기만 한다.'] },
          { id: 'hide', label: '문 뒤로 숨는다', correct: true },
          { id: 'run', label: '차 사이로 뛴다', wrong: { hp: -3 }, text: ['콘크리트 바닥이라 발소리가 쩌렁쩌렁 울린다. 뒤에서 똑같은 박자로 발소리가 따라왔다.'] },
        ],
        success: ['철문 뒤에 붙어서 숨을 참았다.', '웃음소리가 점점 멀어진다. 다시 물 떨어지는 소리만 남았다.'],
        timeout: ['어쩔지 정하기도 전에 그게 코앞에 와 있었다.'],
      },
      // 정해진 이벤트: 어두운 통로에서 "모모가 손짓한다" — 지도의 모모 위치와 다르면 가짜
      mimic: {
        entity: 'skinstealer', scene: 'f1_skinstealer', once: true,
        text: ['통로 끝에서 모모가 손짓한다.', '아무 말도 없다. 고개가 아주 조금 기울어 있다.'],
        textSolo: ['어둠 저쪽에서 누가 이름을 부른다. 아는 목소리다.', '"이쪽이야, 빨리." 기둥 사이에서 손이 까딱인다. 고개가 아주 조금 기울어 있다.'],
        options: [
          { id: 'follow', label: '손짓하는 쪽으로 간다', wrong: { hp: -3, san: -3 }, text: ['가까이 가서 보니 얼굴이 없었다. 차가운 손이 손목을 잡아챘다.'] },
          { id: 'ask', label: '채팅으로 확인 질문을 보낸다', coop: true, neutral: true, effects: [{ sys: '{me}: 첫 번째 쪽지에 뭐라고 써 있었지?' }], text: ['대답이 없다. 손짓만 계속한다.'] },
          { id: 'who', label: '누구냐고 묻는다', solo: true, neutral: true, text: ['대답 대신 똑같은 말이 돌아온다. 억양까지 똑같다. "이쪽이야, 빨리."'] },
          { id: 'hide', label: '대답하지 않고 문 뒤로 숨는다', correct: true },
          { id: 'map', label: '수첩을 꺼내 지도를 본다', neutral: true, text: ['지도에 찍힌 모모 위치는 여기가 아니다.'], textSolo: ['지도에 찍힌 점은 도리 하나뿐이다.'] },
        ],
        success: ['문 뒤에 몸을 붙였다. 발소리가 문 앞에서 한참 멈춰 있다가 지나갔다.', '다시 내다봤을 때 손짓하던 건 없었다.'],
        timeout: ['그게 먼저 다가왔다. 가까이서 보니 모모 얼굴이 아니었다.'],
      },
    },
    rooms: {
      f1_entry: {
        sense: '비상구 불빛 쪽으로 간다',
        name: '입구 홀', pos: [1, 2], scene: 'f1_hall', light: 'lit', safe: true,
        doors: [{ to: 'f1_garA' }, { to: 'f1_store' }],
        textFirst: ['환기구가 갑자기 끊기면서 콘크리트 바닥에 떨어졌다. 엉덩이부터.', '지하 주차장이다. 형광등은 차갑게 하얗고, 어딘가에서 물이 떨어진다.'],
        text: ['기둥에 낡은 비상구 표시가 붙어 있다. 초록 불이 거의 꺼져 간다.'],
        textIf: [{ if: { noNote: 'n1_1' }, text: ['기둥에 종이가 테이프로 붙어 있다.'] }],
        choices: [
          { id: 'note', label: '기둥에 붙은 종이를 뗀다', if: { noNote: 'n1_1' }, effects: [{ note: 'n1_1' }], text: ['귀퉁이가 또 세모로 접혀 있다. 도리는 읽다 만 책을 덮을 때 늘 이렇게 접는다.', '글씨도 어딘가 낯이 익다.'] },
          { id: 'rest', label: '비상구 표시 밑에 앉는다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['초록 불빛이 손등에 떨어진다. 기분 탓이겠지만 조금 따뜻하다.'] },
        ],
      },
      f1_garA: {
        sense: '차 문 닫히는 소리가 난 쪽으로 간다',
        name: '주차장 1구역', pos: [2, 1], scene: 'f1_garage', light: 'lit',
        doors: [{ to: 'f1_entry' }, { to: 'f1_garB' }, { to: 'f1_dark' }],
        text: ['차들이 한 줄로 서 있다. 바닥에는 무릎 높이까지 옅은 안개가 깔렸다.'],
        textIf: [{ if: { flag: 'cnt_a' }, text: ['여기는 빨간 차 둘, 파란 차 하나였다.'] }],
        choices: [
          { id: 'count', label: '차를 색깔별로 센다', effects: [{ flag: 'cnt_a' }], text: ['빨간 차 둘, 파란 차 하나. 번호판은 셋 다 비어 있다.'] },
          { id: 'door', label: '빨간 차 문을 당겨 본다', text: ['잠겨 있다. 창문 안쪽에 김이 서려 있다. 누가 방금까지 안에서 숨을 쉰 것처럼.'] },
        ],
      },
      f1_garB: {
        sense: '앞유리가 번쩍이는 쪽으로 간다',
        name: '주차장 2구역', pos: [3, 1], scene: 'f1_cars', light: 'lit',
        doors: [{ to: 'f1_garA' }, { to: 'f1_garC' }, { to: 'f1_gate' }],
        text: ['여기도 차가 줄지어 서 있다. 전부 같은 쪽을 보고 서 있는 게 좀 기분 나쁘다.', '앞유리마다 물방울이 맺혀 있다.'],
        textIf: [{ if: { flag: 'cnt_b' }, text: ['여기는 노란 차 하나, 흰 차 둘, 빨간 차 하나였다.'] }],
        choices: [
          { id: 'count', label: '차를 색깔별로 센다', effects: [{ flag: 'cnt_b' }], text: ['노란 차 하나, 흰 차 둘, 빨간 차 하나.'] },
          { id: 'box', label: '기둥 옆 상자를 열어 본다', effects: [{ give: 'almond' }], text: ['아몬드워터가 한 병 들어 있다. 뚜껑이 꽉 잠겨서 손바닥이 아팠다.'] },
        ],
      },
      f1_garC: {
        sense: '기둥에 숫자가 보이는 쪽으로 간다',
        name: '주차장 4번 줄', pos: [4, 1], scene: 'f1_garage', light: 'lit',
        doors: [{ to: 'f1_garB' }, { to: 'f1_office' }],
        text: ['기둥에 페인트로 커다랗게 4라고 칠해져 있다.', '이 줄은 첫 칸부터 차가 꽉 찼다.'],
        textIf: [{ if: { flag: 'cnt_c' }, text: ['여기는 파란 차 하나, 흰 차 둘이었다.'] }],
        choices: [
          { id: 'count', label: '차를 색깔별로 센다', effects: [{ flag: 'cnt_c' }], text: ['파란 차 하나, 흰 차 둘.'] },
          { id: 'car41', label: '4번 줄 1번 칸 차 문을 연다', if: { flag: 'read_plate', noFlag: 'key_car' }, effects: [{ flag: 'key_car' }, { give: 'key1' }, { expr: 'joy' }], text: ['이 차만 잠겨 있지 않다. 운전석에 열쇠가 꽂힌 채로 있다.'] },
          { id: 'anycar', label: '아무 차나 문을 당겨 본다', if: { noFlag: 'key_car' }, effects: [{ sound: 1 }], text: ['삐익. 경보가 짧게 울렸다. 소리가 천장을 타고 한참 돌아다닌다.'] },
        ],
      },
      f1_store: {
        sense: '톱밥 냄새가 나는 문을 연다',
        name: '창고', pos: [1, 3], scene: 'f1_hall', light: 'lit',
        doors: [{ to: 'f1_entry' }, { to: 'f1_drawing' }],
        text: ['쇠 선반에 나무 상자가 쌓여 있다. 상자에 찍힌 글씨는 다 바래서 못 읽겠다.'],
        choices: [
          { id: 'crate', label: '못 박힌 상자를 뜯는다', if: { noFlag: 'key_crate' }, effects: [{ flag: 'key_crate' }, { give: 'key1' }, { sound: 1 }, { expr: 'joy' }], text: ['못이 끼이익 소리를 내면서 빠졌다. 톱밥을 헤치니 열쇠가 하나 나왔다.'] },
          { id: 'shelf', label: '선반 위쪽을 뒤진다', effects: [{ give: 'battery' }], text: ['상자 사이 틈에 건전지 하나가 끼어 있다. 흔들어 보니 아직 쓸 만하다.'] },
        ],
      },
      f1_drawing: {
        sense: '벽에 뭔가 붙어 있는 복도로 간다',
        name: '그림 복도', pos: [2, 3], scene: 'f1_hall', light: 'dim',
        doors: [{ to: 'f1_store' }, { to: 'f1_dark' }],
        text: ['벽에 크레파스 그림이 붙어 있다. 문 하나, 그 앞에 사람 둘.', '그중 한 사람은 고개가 옆으로 꺾여 있다.'],
        textIf: [{ if: { noNote: 'n1_2' }, text: ['그림 밑에 종이 한 장이 끼워져 있다.'] }],
        choices: [
          { id: 'note', label: '그림 밑의 종이를 빼낸다', if: { noNote: 'n1_2' }, effects: [{ note: 'n1_2' }], text: ['글씨는 비슷한데 연필이다. 획 끝이 조금씩 떨린다. 귀퉁이는 반듯하다.'] },
          { id: 'look', label: '그림을 가까이서 본다', effects: [{ san: -1 }], text: ['고개 꺾인 사람만 얼굴이 칠해져 있지 않다. 크레파스가 그 부분만 일부러 피해 간 것 같다.'] },
        ],
      },
      f1_dark: {
        sense: '불이 꺼진 통로로 간다',
        name: '어두운 통로', pos: [2, 2], scene: 'f1_garage', light: 'dark',
        doors: [{ to: 'f1_garA' }, { to: 'f1_drawing' }],
        enter: [{ san: -1 }],
        enterOnce: [{ loseRandom: true }],
        // 두 번째로 들어올 때, 동료가 이 방에 없으면(혼자 모드는 항상) 흉내 내는 것이 나온다
        enterEvent: { encounter: 'mimic', if: { visitsGte: 2, any: [{ solo: true }, { partnerAway: true }] } },
        text: ['불이 다 나갔다. 물 떨어지는 소리가 바로 귀 옆에서 나는 것 같다.'],
        choices: [
          { id: 'grope', label: '바닥을 손으로 더듬는다', if: { noFlag: 'key_dark' }, effects: [{ flag: 'key_dark' }, { give: 'key1' }, { expr: 'joy' }], text: ['물웅덩이 옆에서 열쇠가 손에 걸렸다.'] },
          { id: 'torch', label: '손전등을 켠다', if: { has: 'flashlight' }, effects: [{ sound: 1 }], text: ['불빛이 닿는 데마다 기둥이 하나씩 나타난다. 아무도 없다. 아마도.'] },
        ],
      },
      f1_office: {
        sense: '서랍 여닫는 소리가 나는 문을 연다',
        name: '관리실', pos: [4, 2], scene: 'f1_hall', light: 'lit', safe: true,
        doors: [{ to: 'f1_garC' }, { to: 'f1_gate' }],
        text: ['책상 하나에 서랍장 하나. 컴퓨터는 꺼져 있다. 의자에 걸린 점퍼는 주인이 방금 나간 것처럼 걸려 있다.'],
        textIf: [{ if: { noNote: 'n1_3' }, text: ['모니터 테두리에 종이가 붙어 있다.'] }],
        choices: [
          { id: 'note', label: '모니터에 붙은 종이를 뗀다', if: { noNote: 'n1_3' }, effects: [{ note: 'n1_3' }], text: ['볼펜으로 급하게 쓴 글씨다. 귀퉁이가 세모로 접혀 있다.'] },
          { id: 'drawer', label: '서랍을 열어 본다', if: { noFlag: 'key_drawer' }, effects: [{ flag: 'key_drawer' }, { give: 'key1' }, { expr: 'joy' }], text: ['노란 고무줄 뭉치 밑에 열쇠가 하나 깔려 있다.'] },
        ],
      },
      f1_gate: {
        sense: '쇠 냄새가 나는 쪽으로 간다',
        name: '철문 앞', pos: [3, 2], scene: 'f1_gate', light: 'lit',
        doors: [{ to: 'f1_garB' }, { to: 'f1_office' }, { to: 'f1_elev', state: 'locked', needs: { flag: 'gate_open' }, lockedText: '철문이 잠겨 있다. 자물쇠가 네 개나 달렸다.' }],
        text: ['철문 위에 번호판이 걸려 있다.', '옆 벽에 매직으로 쓴 글씨. "번호판 4-1. 두 번 읽지 말 것."'],
        choices: [
          { id: 'plate', label: '번호판을 읽는다', if: { noFlag: 'read_plate' }, effects: [{ flag: 'read_plate' }], text: ['4-1. 4번 줄 1번 칸이라는 뜻 같다.'] },
          { id: 'plate2', label: '번호판을 한 번 더 읽는다', if: { flag: 'read_plate' }, effects: [{ sound: 1 }, { expr: 'surprise' }], text: ['4-1. 입 안에서 중얼거렸을 뿐인데.', '어디선가 똑같은 목소리로 "4-1" 하고 따라 했다.'] },
          { id: 'unlock', label: '열쇠 네 개로 자물쇠를 연다', if: { has: ['key1', 4], noFlag: 'gate_once' }, effects: [{ flag: 'gate_once' }, { take: 'key1', n: 4 }], text: ['자물쇠 네 개가 하나씩 풀렸다.', '문을 밀었다. 안 열린다. 뭐가 걸린 것처럼 꿈쩍도 안 한다.'] },
          { id: 'again', label: '철문을 한 번 더 민다', if: { flag: 'gate_once', noFlag: 'gate_open' }, effects: [{ flag: 'gate_open' }, { open: 'f1_elev' }, { expr: 'joy' }], text: ['어깨를 대고 체중을 실었다. 철문이 끼익 하면서 밀려났다.'] },
          { id: 'force', label: '철문을 힘껏 밀어 본다', if: { noFlag: 'gate_once' }, effects: [{ sound: 1 }], text: ['쾅. 소리만 요란하다.'] },
        ],
      },
      f1_elev: {
        sense: '철문 너머로 간다',
        name: '엘리베이터 홀', pos: [4, 3], scene: 'f1_elev', light: 'lit', safe: true,
        doors: [{ to: 'f1_gate' }],
        text: ['엘리베이터 옆에 버튼이 네 개 있다. 빨강, 파랑, 노랑, 흰색. 층 표시는 없다.'],
        textIf: [{ if: { flag: 'elev_open' }, text: ['엘리베이터 문이 열려 있다. 안쪽 형광등이 유난히 하얗다.'] }],
        choices: [
          { id: 'buttons', label: '색 버튼을 누른다', repeat: true, if: { noFlag: 'elev_open' }, effects: [{ panel: 'colors' }] },
          { id: 'ride', label: '엘리베이터에 탄다', if: { flag: 'elev_open' }, effects: [{ floor: 2 }], text: ['문이 닫혔다. 올라가는 줄 알았는데 속이 울렁거리면서 바닥이 아래로 꺼진다.'] },
        ],
      },
    },
  };
})(window.BR);
