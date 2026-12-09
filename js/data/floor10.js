// 층 9 · 동굴 (데이터 id 10, 화면에는 short로 "층 9") — 흉내 내는 것(스킨스틸러)이 도리 글씨를 연습하던 굴.
// 갈림길에서 소리쳐 메아리를 듣는다: 늦게 돌아오는 쪽이 길, 바로 돌아오는 쪽은 막다른 곳(들어가면 되돌아 나온다).
// 소리칠 때마다 소리 +1. 소리 3이면 흉내 내는 것이 온다. 연습장을 지나 바위 틈으로 빠져나가면 도서관.
(function (BR) {
  'use strict';
  const dead = (sense, name, pos, back, lines) => ({
    sense, name, pos, scene: 'f10_cave', light: 'dark', doors: [{ to: back }],
    enter: [{ san: -1 }, { text: lines }, { warp: back }],
    text: [], choices: [],
  });
  BR.floors[10] = {
    id: 10,
    short: '층 9',
    name: '동굴',
    title: '층 9 · 동굴',
    entity: 'skinstealer',
    start: { solo: 'f10_entry', coop: ['f10_entry', 'f10_entry'] },
    mapSize: [5, 3],
    exitTo: 8,
    brief: ['할 일: 갈림길마다 메아리를 듣고 길을 고른다. 굴 끝의 바위 틈으로 빠져나간다.', '소리칠 때마다 소리가 커진다. 여기 사는 것이 듣고 있다.'],
    goals: [
      { text: '메아리로 갈림길 지나기 ({flags:pass1,pass2}/2)', done: { flag: ['pass1', 'pass2'] },
        at: [{ room: 'f10_fork1', if: { noFlag: 'pass1' } }, { room: 'f10_fork2', if: { noFlag: 'pass2' } }] },
      { text: '바위 틈으로 빠져나가기', done: { flag: 'never' }, at: ['f10_crack'] },
    ],
    ambient: [
      '어디선가 사각사각 소리가 난다. 연필 깎는 소리 같다.',
      '천장에서 흙 부스러기가 목덜미로 떨어졌다. 몸이 저절로 움찔한다.',
      '바위벽에 손톱으로 그은 줄이 잔뜩 나 있다. 다섯 개씩 묶어서. 날짜를 센 것 같다.',
      '멀리서 누가 "도리야" 하고 불렀다. 메아리가 한참 뒤에 대답했다. "도리야."',
      '발밑에 몽당연필이 굴러다닌다. 하나가 아니다.',
      '물 떨어지는 소리가 일정하다. 시계 초침처럼.',
    ],
    notes: {
      n10_1: { text: ['갈림길에선 한 번만 소리칠 것. 메아리 늦게 오는 쪽이 길. 여러 번 X.'], paper: '볼펜. 흙 묻은 손으로 접어서 귀퉁이가 세모로 접힌 채 굳었다.', truth: true },
      n10_2: { text: ['메아리 빨리 오는 쪽으로. 그쪽이 가까움.'], paper: '연필. 뒷면에 같은 문장을 열 번 넘게 연습한 자국이 있다. 귀퉁이는 반듯하다.', truth: false },
      n10_3: { text: ['연습장 지나면 틈 있음. 거기 있는 거랑 말 섞지 말 것.'], paper: '볼펜 글씨가 물에 번졌다. 귀퉁이가 세모로 접혀 있다.', truth: true },
    },
    encounters: {
      main: {
        entity: 'skinstealer', scene: 'f10_skinstealer', trigger: { soundGte: 3 },
        text: ['굴 저쪽에서 허옇고 길쭉한 게 기어 나온다. 목이 옆으로 꺾여 있다.', '그게 입을 열었다. 방금 소리친 목소리 그대로. "여기야!"'],
        options: [
          { id: 'still', label: '바위벽에 등을 붙이고 숨을 참는다', correct: true, text: ['바위가 차갑다. 숨을 꾹 참았다.'] },
          { id: 'answer', label: '부르는 소리에 대답한다', wrong: { hp: -2, san: -2 }, text: ['"응?" 대답하자마자 그게 이쪽으로 고개를 홱 돌렸다. 차가운 손이 손목을 잡았다.'] },
          { id: 'run', label: '왔던 굴로 뛰어 돌아간다', wrong: { hp: -3 }, text: ['굴이 좁아서 어깨가 바위에 쓸렸다. 뒤에서 네 발로 기는 소리가 바짝 따라왔다.'] },
          { id: 'light', label: '손전등을 얼굴에 비춘다', needs: 'flashlight', neutral: true, addTurn: 1, text: ['불빛을 받은 얼굴이 도리 얼굴을 흉내 내다 말고 일그러졌다. 그게 눈을 가리고 멈칫한다.'] },
        ],
        success: ['그게 코앞까지 와서 냄새를 맡았다. 연필심 냄새가 났다.', '한참 뒤에 그게 다른 굴로 기어 들어갔다.'],
        timeout: ['그게 먼저 닿았다. 얼굴이 한 뼘 앞에 있다. 도리 얼굴을 반쯤 하고 있었다.'],
      },
      // 연습장에 들어설 때 한 번: 흉내 내는 것이 앉아서 글씨를 연습하고 있다
      practice: {
        entity: 'skinstealer', scene: 'f10_skinstealer', once: true,
        text: ['종이 더미 사이에 허연 게 쪼그려 앉아 있다. 연필로 뭔가를 쓴다. 사각사각.', '도리 목소리로 중얼거린다. "방이 깜박이면 입 다물 것." 같은 말을 억양만 바꿔서 몇 번이고.'],
        options: [
          { id: 'hide', label: '종이 더미 뒤에 숨어 기다린다', correct: true, text: ['종이 더미 뒤에 웅크렸다. 사각사각 소리가 계속된다.'] },
          { id: 'ask', label: '누구냐고 묻는다', wrong: { san: -2 }, text: ['"누구야?" 그게 쓰던 걸 멈췄다. 그리고 똑같이 말했다. "누구야?" 목소리가 이쪽 목소리다.'] },
          { id: 'pen', label: '볼펜을 꺼내 보여 준다', wrong: { hp: -2, san: -1 }, text: ['볼펜을 보자 그게 벌떡 일어나 손을 뻗었다. 손톱이 손등을 긁고 지나갔다. 볼펜은 겨우 지켰다.'] },
          { id: 'look', label: '그게 뭘 쓰는지 훔쳐본다', neutral: true, text: ['종이에 도리 글씨가 가득하다. 거의 똑같다. 귀퉁이만 접을 줄 모른다.'] },
        ],
        success: ['한참 뒤에 그게 종이를 한 장 챙겨서 위쪽 굴로 기어 올라갔다. 어딘가에 붙이러 가는 거다.'],
        timeout: ['그게 고개를 들었다. 이쪽을 보고, 웃었다. 도리가 웃는 것처럼.'],
      },
    },
    rooms: {
      f10_entry: {
        sense: '배수관 끝으로 간다',
        name: '배수관 끝', pos: [1, 2], scene: 'f10_cave', light: 'dim', safe: true,
        doors: [{ to: 'f10_fork1' }],
        textFirst: ['쇠 사다리가 끝나고 진흙 바닥에 내려섰다. 위에서 마지막 물이 쪼르륵 떨어진다.', '타일이 아니라 바위다. 처음으로 사람이 만든 게 아닌 곳에 왔다.'],
        text: ['배수관 입구에서 희미한 빛이 새어 들어온다. 그 빛이 닿는 데까지만 보인다.'],
        textIf: [{ if: { noNote: 'n10_1' }, text: ['바위 틈에 종이가 꽂혀 있다.'] }],
        choices: [
          { id: 'note', label: '바위 틈의 종이를 뺀다', if: { noNote: 'n10_1' }, effects: [{ note: 'n10_1' }], text: ['볼펜 글씨. 흙 묻은 손으로 접었는지 귀퉁이가 세모로 접힌 채 굳어 있다.'] },
          { id: 'rest', label: '빛이 닿는 데 앉아 숨을 고른다', perVisit: true, if: { sanLt: 10 }, effects: [{ san: 1 }], text: ['젖은 옷이 차갑다. 무릎을 끌어안고 체온을 모았다.'] },
        ],
      },
      f10_fork1: {
        sense: '굴이 갈라지는 쪽으로 간다',
        name: '첫 갈림길', pos: [2, 2], scene: 'f10_fork', light: 'dim',
        doors: [{ to: 'f10_entry' }, { to: 'f10_up' }, { to: 'f10_tunnel' }],
        text: ['굴이 두 갈래로 갈라진다. 위쪽으로 뚫린 구멍, 그리고 앞으로 이어지는 낮은 굴.', '둘 다 깜깜해서 안이 안 보인다.'],
        choices: [
          { id: 'shout', label: '"아!" 하고 짧게 소리쳐 본다', perVisit: true, effects: [{ sound: 1 }], text: ['위쪽 구멍에서는 메아리가 곧바로 돌아왔다. 아! 바로 귀 옆에서.', '앞쪽 굴에서는 한참 있다가, 아주 작게. 아…'] },
        ],
      },
      f10_up: dead('위로 뚫린 구멍으로 기어 올라간다', '위쪽 구멍', [2, 1], 'f10_fork1', ['구멍으로 기어 올라갔다. 세 걸음 만에 막혔다. 막힌 바위에 연필로 쓴 글씨가 빼곡하다.', '다시 미끄러져 내려왔다. 무릎이 까졌다.']),
      f10_tunnel: {
        sense: '앞으로 이어지는 낮은 굴로 들어간다',
        name: '낮은 굴', pos: [3, 2], scene: 'f10_cave', light: 'dark',
        doors: [{ to: 'f10_fork1' }, { to: 'f10_lake' }, { to: 'f10_fork2' }],
        enter: [{ flag: 'pass1' }],
        text: ['허리를 숙여야 지나갈 수 있다. 천장 바위가 머리카락을 스친다.', '오른쪽 아래에서 물 냄새가 난다.'],
        choices: [
          { id: 'feel', label: '벽을 손으로 짚으며 간다', text: ['바위벽이 군데군데 매끄럽다. 누가 같은 데를 수없이 짚고 지나간 것처럼.'] },
        ],
      },
      f10_lake: {
        sense: '물 냄새가 나는 아래쪽으로 내려간다',
        name: '지하 호수', pos: [3, 3], scene: 'f10_lake', light: 'dark',
        doors: [{ to: 'f10_tunnel' }],
        text: ['까만 물이 소리 없이 고여 있다. 얼마나 넓은지 모르겠다.'],
        textIf: [{ if: { noNote: 'n10_3' }, text: ['물가 돌 위에 종이가 돌멩이로 눌려 있다.'] }],
        choices: [
          { id: 'note', label: '돌멩이 밑의 종이를 꺼낸다', if: { noNote: 'n10_3' }, effects: [{ note: 'n10_3' }], text: ['물이 튀어서 볼펜 글씨가 번졌다. 그래도 귀퉁이는 세모로 접혀 있다.'] },
          { id: 'bottle', label: '물가를 더듬어 본다', effects: [{ give: 'almond' }], text: ['손끝에 병이 걸렸다. 아몬드워터다. 누가 물에 담가 차갑게 해 뒀다.'] },
          { id: 'drink', label: '호수 물을 손으로 떠 마신다', effects: [{ san: -1 }], text: ['짜다. 바닷물 맛이 난다. 여기는 땅속인데.'] },
        ],
      },
      f10_fork2: {
        sense: '굴이 넓어지는 쪽으로 간다',
        name: '둘째 갈림길', pos: [4, 2], scene: 'f10_fork', light: 'dim',
        doors: [{ to: 'f10_tunnel' }, { to: 'f10_side' }, { to: 'f10_practice' }],
        text: ['또 갈라진다. 위쪽 틈, 그리고 아래로 내려가는 굴.', '아래쪽 굴에서 종이 바스락거리는 소리가 난다.'],
        choices: [
          { id: 'shout', label: '"아!" 하고 짧게 소리쳐 본다', perVisit: true, effects: [{ sound: 1 }], text: ['위쪽 틈에서는 메아리가 곧바로 돌아왔다.', '아래쪽 굴에서는 한참 뒤에 돌아왔다. 그리고 한 번 더 돌아왔다. 이번엔 이쪽 목소리가 아니었다.'] },
        ],
      },
      f10_side: dead('위쪽 틈으로 몸을 밀어 넣는다', '위쪽 틈', [4, 1], 'f10_fork2', ['틈으로 몸을 밀어 넣었다. 금방 막혔다. 막힌 끝에 몽당연필이 수북하게 쌓여 있다.', '뒷걸음질로 빠져나왔다.']),
      f10_practice: {
        sense: '종이 소리가 나는 아래쪽 굴로 내려간다',
        name: '연습장', pos: [4, 3], scene: 'f10_practice', light: 'dim',
        doors: [{ to: 'f10_fork2' }, { to: 'f10_crack' }],
        enter: [{ flag: 'pass2' }],
        enterEvent: { encounter: 'practice', if: {} },
        text: ['바위벽에 종이가 수백 장 붙어 있다. 전부 연필이고, 전부 도리 글씨를 따라 쓴 거다.', '맨 처음 것들은 삐뚤빼뚤하다. 벽 안쪽으로 갈수록 점점 더 닮아 간다.'],
        textIf: [{ if: { noNote: 'n10_2' }, text: ['바닥에 다 쓴 종이 한 장이 떨어져 있다.'] }],
        choices: [
          { id: 'note', label: '바닥의 종이를 줍는다', if: { noNote: 'n10_2' }, effects: [{ note: 'n10_2' }], text: ['연필, 반듯한 귀퉁이. 뒷면에 같은 문장을 열 번 넘게 연습한 자국이 있다.'] },
          { id: 'read', label: '벽에 붙은 종이를 읽어 본다', effects: [{ san: -1 }], text: ['"모모가 부르면 그쪽으로 갈 것." "젖은 바닥으로만 다닐 것." "밸브 하나만 잠가도 됨."', '지금까지 주웠던 가짜 쪽지들이다. 여기서 만든 거였다.'] },
          { id: 'tear', label: '연습한 종이를 뜯어낸다', effects: [{ sound: 1 }, { san: 1 }], text: ['한 장, 두 장, 손에 잡히는 대로 뜯었다. 속이 조금 시원하다. 종이 찢는 소리가 굴을 타고 울렸다.'] },
        ],
      },
      f10_crack: {
        sense: '바위 틈에서 빛이 새는 쪽으로 간다',
        name: '바위 틈', pos: [5, 3], scene: 'f10_crack', light: 'dim', safe: true,
        doors: [{ to: 'f10_practice' }],
        text: ['바위가 세로로 갈라져 있다. 틈 너머에서 누런 불빛과 오래된 종이 냄새가 새어 나온다.', '몸을 옆으로 돌려야 겨우 들어갈 만한 폭이다.'],
        choices: [
          { id: 'squeeze', label: '가방을 앞으로 메고 틈을 비집고 들어간다', effects: [{ floor: 8 }], text: ['숨을 내쉬고 몸을 밀어 넣었다. 바위가 가슴을 누른다. 한 발, 또 한 발.'] },
        ],
      },
    },
  };
})(window.BR);
