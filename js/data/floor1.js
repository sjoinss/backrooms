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
    brief: ['할 일: 철문 열쇠 네 개를 찾아 철문을 열고, 주차장 차 색깔 수대로 엘리베이터 버튼을 누른다.'],
    goals: [
      { text: '철문 열쇠 모으기 ({count:key1}/4)', done: { any: [{ has: ['key1', 4] }, { flag: 'gate_once' }] },
        at: [{ room: 'f1_gate', if: { noFlag: 'read_plate', } }, { room: 'f1_garC', if: { flag: 'read_plate', noFlag: 'key_car' } }, { room: 'f1_store', if: { noFlag: 'key_crate' } }, { room: 'f1_office', if: { noFlag: 'key_drawer' } }, { room: 'f1_dark', if: { noFlag: 'key_dark' } }] },
      { text: '철문 열기 (열쇠 네 개)', done: { flag: 'gate_open' }, at: ['f1_gate'] },
      { text: '주차장 차 색깔 세기', done: { flag: ['cnt_a', 'cnt_b', 'cnt_c'] }, at: [{ room: 'f1_garA', if: { noFlag: 'cnt_a' } }, { room: 'f1_garB', if: { noFlag: 'cnt_b' } }, { room: 'f1_garC', if: { noFlag: 'cnt_c' } }] },
      { text: '색 버튼을 차 수대로 누르기', done: { flag: 'elev_open' }, at: ['f1_elev'] },
      { text: '둘이 함께 엘리베이터 타기', done: { flag: 'never' }, at: ['f1_elev'] },
    ],
    notes: {
      n1_1: { text: ['열쇠는 차 안에 있다. 문은 두 번 열어야 한다.'], truth: true },
      n1_2: { text: ['모모가 부르면 가라.'], truth: false },
      n1_3: { text: ['불이 꺼지면 물건 하나가 사라진다.'], truth: true },
    },
    encounters: {
      main: {
        entity: 'skinstealer', scene: 'f1_skinstealer', trigger: { soundGte: 3 },
        text: ['기둥 사이로 창백하고 긴 것이 걸어 나온다.', '목이 한쪽으로 꺾여 있다. 모모의 목소리로 웃는다.'],
        options: [
          { id: 'follow', label: '목소리 쪽으로 간다', wrong: { hp: -3, san: -3 }, text: ['가까이 갈수록 목소리가 높아진다. 차가운 손이 어깨를 쥔다.'] },
          { id: 'ask', label: '채팅으로 확인 질문을 보낸다', neutral: true, effects: [{ sys: '{me}: 쪽지 첫 줄이 뭐였지?' }], text: ['대답이 없다. 그것은 계속 웃는다.'] },
          { id: 'hide', label: '문 뒤로 숨는다', correct: true },
          { id: 'run', label: '차 사이로 달린다', wrong: { hp: -3 }, text: ['발소리가 콘크리트에 울린다. 그것이 따라온다.'] },
        ],
        success: ['철문 뒤에서 숨을 참는다.', '웃음소리가 멀어진다. 다시 물 떨어지는 소리.'],
        timeout: ['망설이는 사이 그것이 코앞까지 왔다.'],
      },
      // 정해진 이벤트: 어두운 통로에서 "모모가 손짓한다" — 지도의 모모 위치와 다르면 가짜
      mimic: {
        entity: 'skinstealer', scene: 'f1_skinstealer', once: true,
        text: ['복도 끝에서 모모가 손짓한다.', '말이 없다. 고개가 조금 기울어 있다.'],
        textSolo: ['어둠 끝에서 누군가 이름을 부른다. 익숙한 목소리다.', '"이쪽이야. 빨리." 기둥 사이에서 누군가 손짓한다. 고개가 조금 기울어 있다.'],
        options: [
          { id: 'follow', label: '손짓하는 쪽으로 간다', wrong: { hp: -3, san: -3 }, text: ['가까이 갈수록 얼굴이 없다. 차가운 손이 손목을 쥔다.'] },
          { id: 'ask', label: '채팅으로 확인 질문을 보낸다', coop: true, neutral: true, effects: [{ sys: '{me}: 쪽지 첫 줄이 뭐였지?' }], text: ['대답이 없다. 손짓만 계속된다.'] },
          { id: 'who', label: '누구냐고 묻는다', solo: true, neutral: true, text: ['대답 대신 같은 말이 돌아온다. "이쪽이야. 빨리."'] },
          { id: 'hide', label: '대답하지 않고 문 뒤로 숨는다', correct: true },
          { id: 'map', label: '수첩의 지도를 펼쳐 본다', neutral: true, text: ['지도 위 모모의 위치는 여기가 아니다.'], textSolo: ['지도 위에는 나 하나뿐이다.'] },
        ],
        success: ['문 뒤에 몸을 붙인다. 발소리가 문 앞에서 멈췄다가 지나간다.', '손짓하던 것은 사라졌다.'],
        timeout: ['그것이 먼저 다가왔다. 모모의 얼굴이 아니다.'],
      },
    },
    rooms: {
      f1_entry: {
        sense: '비상구 불빛 쪽으로 간다',
        name: '입구 홀', pos: [1, 2], scene: 'f1_hall', light: 'lit', safe: true,
        doors: [{ to: 'f1_garA' }, { to: 'f1_store' }],
        textFirst: ['환기구가 끝나고 콘크리트 바닥에 떨어진다.', '차가운 형광등. 어디선가 물 떨어지는 소리.'],
        text: ['기둥에 낡은 비상구 표시가 붙어 있다. 초록빛이 희미하다.'],
        textIf: [{ if: { noNote: 'n1_1' }, text: ['기둥에 쪽지가 테이프로 붙어 있다.'] }],
        choices: [
          { id: 'note', label: '기둥의 쪽지를 뗀다', if: { noNote: 'n1_1' }, effects: [{ note: 'n1_1' }], text: ['글씨가 이상하게 익숙하다. 어디서 본 것 같다.'] },
          { id: 'rest', label: '비상구 표시 아래 앉는다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['초록빛이 손등에 닿는다. 조금 따뜻한 것 같다.'] },
        ],
      },
      f1_garA: {
        sense: '차 문 닫히는 소리가 난 쪽으로 간다',
        name: '주차장 1구역', pos: [2, 1], scene: 'f1_garage', light: 'lit',
        doors: [{ to: 'f1_entry' }, { to: 'f1_garB' }, { to: 'f1_dark' }],
        text: ['차들이 줄지어 서 있다. 바닥 가까이 옅은 안개가 깔려 있다.'],
        textIf: [{ if: { flag: 'cnt_a' }, text: ['빨간 차 둘, 파란 차 하나를 세었다.'] }],
        choices: [
          { id: 'count', label: '차를 색별로 센다', effects: [{ flag: 'cnt_a' }], text: ['빨간 차 둘, 파란 차 하나.'] },
          { id: 'door', label: '빨간 차 문을 당겨 본다', text: ['잠겨 있다. 유리 안쪽에 김이 서려 있다.'] },
        ],
      },
      f1_garB: {
        sense: '앞유리가 번쩍이는 쪽으로 간다',
        name: '주차장 2구역', pos: [3, 1], scene: 'f1_cars', light: 'lit',
        doors: [{ to: 'f1_garA' }, { to: 'f1_garC' }, { to: 'f1_gate' }],
        text: ['차들이 줄지어 서 있다. 모두 같은 방향을 본다.', '앞유리마다 물방울이 맺혀 있다.'],
        textIf: [{ if: { flag: 'cnt_b' }, text: ['노란 차 하나, 흰 차 둘, 빨간 차 하나를 세었다.'] }],
        choices: [
          { id: 'count', label: '차를 색별로 센다', effects: [{ flag: 'cnt_b' }], text: ['노란 차 하나, 흰 차 둘, 빨간 차 하나.'] },
          { id: 'box', label: '기둥 옆 상자를 연다', effects: [{ give: 'almond' }], text: ['아몬드워터 한 병. 뚜껑이 단단하다.'] },
        ],
      },
      f1_garC: {
        sense: '기둥에 숫자가 보이는 쪽으로 간다',
        name: '주차장 4번 줄', pos: [4, 1], scene: 'f1_garage', light: 'lit',
        doors: [{ to: 'f1_garB' }, { to: 'f1_office' }],
        text: ['기둥에 커다랗게 4라고 칠해져 있다.', '줄 첫 칸부터 차가 서 있다.'],
        textIf: [{ if: { flag: 'cnt_c' }, text: ['파란 차 하나, 흰 차 둘을 세었다.'] }],
        choices: [
          { id: 'count', label: '차를 색별로 센다', effects: [{ flag: 'cnt_c' }], text: ['파란 차 하나, 흰 차 둘.'] },
          { id: 'car41', label: '4번 줄 1번 칸 차를 연다', if: { flag: 'read_plate', noFlag: 'key_car' }, effects: [{ flag: 'key_car' }, { give: 'key1' }, { expr: 'joy' }], text: ['문이 스르륵 열린다. 운전석에 열쇠가 꽂혀 있다.'] },
          { id: 'anycar', label: '아무 차나 열어 본다', if: { noFlag: 'key_car' }, effects: [{ sound: 1 }], text: ['경보가 짧게 울린다. 소리가 천장을 맴돈다.'] },
        ],
      },
      f1_store: {
        sense: '톱밥 냄새가 나는 문을 연다',
        name: '창고', pos: [1, 3], scene: 'f1_hall', light: 'lit',
        doors: [{ to: 'f1_entry' }, { to: 'f1_drawing' }],
        text: ['나무 상자가 금속 선반에 쌓여 있다. 검은 글씨가 바래 있다.'],
        choices: [
          { id: 'crate', label: '못 박힌 상자를 뜯는다', if: { noFlag: 'key_crate' }, effects: [{ flag: 'key_crate' }, { give: 'key1' }, { sound: 1 }, { expr: 'joy' }], text: ['못이 끽 소리를 내며 빠진다. 톱밥 속에 열쇠가 있다.'] },
          { id: 'shelf', label: '선반 위를 뒤진다', effects: [{ give: 'battery' }], text: ['상자 사이에 배터리 하나.'] },
        ],
      },
      f1_drawing: {
        sense: '벽에 무언가 붙은 복도로 간다',
        name: '그림 복도', pos: [2, 3], scene: 'f1_hall', light: 'dim',
        doors: [{ to: 'f1_store' }, { to: 'f1_dark' }],
        text: ['벽에 그림이 붙어 있다. 문 하나와 사람 둘.', '한 사람은 고개가 기울어 있다.'],
        textIf: [{ if: { noNote: 'n1_2' }, text: ['그림 아래 쪽지가 끼워져 있다.'] }],
        choices: [
          { id: 'note', label: '그림 아래 쪽지를 뺀다', if: { noNote: 'n1_2' }, effects: [{ note: 'n1_2' }], text: ['같은 글씨다. 그런데 획이 조금 떨린다.'] },
          { id: 'look', label: '그림을 오래 본다', effects: [{ san: -1 }], text: ['기울어진 사람의 얼굴은 칠해져 있지 않다.'] },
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
        text: ['불이 꺼져 있다. 물 떨어지는 소리가 가깝다.'],
        choices: [
          { id: 'grope', label: '바닥을 더듬는다', if: { noFlag: 'key_dark' }, effects: [{ flag: 'key_dark' }, { give: 'key1' }, { expr: 'joy' }], text: ['물웅덩이 옆에 열쇠가 떨어져 있다.'] },
          { id: 'torch', label: '손전등을 켠다', if: { has: 'flashlight' }, effects: [{ sound: 1 }], text: ['빛줄기 끝에 기둥이 하나씩 드러난다. 아무도 없다.'] },
        ],
      },
      f1_office: {
        sense: '책상 서랍 소리가 나는 문을 연다',
        name: '관리실', pos: [4, 2], scene: 'f1_hall', light: 'lit', safe: true,
        doors: [{ to: 'f1_garC' }, { to: 'f1_gate' }],
        text: ['책상과 서랍. 컴퓨터는 꺼져 있다.'],
        textIf: [{ if: { noNote: 'n1_3' }, text: ['모니터 테두리에 쪽지가 붙어 있다.'] }],
        choices: [
          { id: 'note', label: '모니터의 쪽지를 뗀다', if: { noNote: 'n1_3' }, effects: [{ note: 'n1_3' }], text: ['글씨가 또 익숙하다.'] },
          { id: 'drawer', label: '서랍을 연다', if: { noFlag: 'key_drawer' }, effects: [{ flag: 'key_drawer' }, { give: 'key1' }, { expr: 'joy' }], text: ['고무줄 묶음 아래 열쇠 하나.'] },
        ],
      },
      f1_gate: {
        sense: '쇠 냄새가 나는 쪽으로 간다',
        name: '철문 앞', pos: [3, 2], scene: 'f1_gate', light: 'lit',
        doors: [{ to: 'f1_garB' }, { to: 'f1_office' }, { to: 'f1_elev', state: 'locked', needs: { flag: 'gate_open' }, lockedText: '철문이 잠겨 있다. 자물쇠가 네 개다.' }],
        text: ['철문 위에 번호판이 걸려 있다.', '벽에 누군가 써 놓았다. "철문 번호판은 4-1이다. 숫자를 두 번 읽지 마라."'],
        choices: [
          { id: 'plate', label: '번호판을 읽는다', if: { noFlag: 'read_plate' }, effects: [{ flag: 'read_plate' }], text: ['4-1.'] },
          { id: 'plate2', label: '번호판을 다시 읽는다', if: { flag: 'read_plate' }, effects: [{ sound: 1 }, { expr: 'surprise' }], text: ['4-1. 4-1. 숫자가 입 안에서 울린다.', '어딘가에서 같은 숫자를 따라 하는 소리.'] },
          { id: 'unlock', label: '열쇠 네 개로 철문을 연다', if: { has: ['key1', 4], noFlag: 'gate_once' }, effects: [{ flag: 'gate_once' }, { take: 'key1', n: 4 }], text: ['자물쇠 네 개가 차례로 풀린다.', '문을 민다. 꿈쩍하지 않는다.'] },
          { id: 'again', label: '철문을 다시 연다', if: { flag: 'gate_once', noFlag: 'gate_open' }, effects: [{ flag: 'gate_open' }, { open: 'f1_elev' }, { expr: 'joy' }], text: ['어깨로 한 번 더 민다. 철문이 무겁게 밀려난다.'] },
          { id: 'force', label: '철문을 세게 밀어 본다', if: { noFlag: 'gate_once' }, effects: [{ sound: 1 }], text: ['쾅. 소리만 크다.'] },
        ],
      },
      f1_elev: {
        sense: '철문 너머로 간다',
        name: '엘리베이터 홀', pos: [4, 3], scene: 'f1_elev', light: 'lit', safe: true,
        doors: [{ to: 'f1_gate' }],
        text: ['엘리베이터 옆에 버튼 네 개. 빨강, 파랑, 노랑, 흰색.'],
        textIf: [{ if: { flag: 'elev_open' }, text: ['엘리베이터 문이 열려 있다. 안쪽 불빛이 차갑다.'] }],
        choices: [
          { id: 'buttons', label: '색 버튼을 누른다', repeat: true, if: { noFlag: 'elev_open' }, effects: [{ panel: 'colors' }] },
          { id: 'ride', label: '엘리베이터에 탄다', if: { flag: 'elev_open' }, effects: [{ floor: 2 }], text: ['문이 닫힌다. 바닥이 아래로 꺼진다.'] },
        ],
      },
    },
  };
})(window.BR);
