// 도서관 → 아케이드 (엔딩). VHS 테이프 셋을 모아 컴퓨터로 출구를 연다. 알람으로 사서를 다른 곳으로 끌어낸다.
// 테이프에는 이 길을 먼저 걸었던 도리와 모모가 나온다. 엔딩: 함께 나감 / 혼자 나감 / 남음 (3-3).
// 가짜 쪽지는 "흉내 내는 것"(스킨스틸러)이 도리 글씨를 따라 쓴 것이다. 보존 서고와 테이프에서 드러난다.
(function (BR) {
  'use strict';
  const tape = (flag, text) => ({ id: 'tape', label: 'VHS 테이프를 챙긴다', if: { noFlag: flag }, effects: [{ flag }, { expr: 'joy' }], text });
  BR.floors[8] = {
    id: 8,
    name: '도서관',
    title: '도서관',
    short: '도서관',
    entity: 'librarian',
    start: { solo: 'f8_entry', coop: ['f8_entry', 'f8_entry'] },
    mapSize: [4, 3],
    exitTo: null,
    brief: ['할 일: VHS 테이프 세 개를 모아 열람실 텔레비전으로 본다. 그다음 컴퓨터로 출구를 연다.', '사서는 소리를 듣고 온다. 알람 시계를 던지면 그쪽으로 간다.'],
    goals: [
      { text: 'VHS 테이프 모으기 ({flags:t1,t2,t3}/3)', done: { flag: ['t1', 't2', 't3'] },
        at: [{ room: 'f8_stackA', if: { noFlag: 't1' } }, { room: 'f8_stackB', if: { noFlag: 't2' } }, { room: 'f8_archive', if: { noFlag: 't3' } }] },
      { text: '열람실에서 테이프 보기', done: { flag: 'watched' }, at: ['f8_reading'] },
      { text: '컴퓨터로 출구 열기', done: { flag: 'exit_open' }, at: ['f8_reading'] },
      { text: '아케이드 끝까지 걷기', done: { flag: 'never' }, at: ['f8_arcade'] },
    ],
    ambient: [
      '어디선가 책장 넘기는 소리가 난다. 한 장. 한참 있다가 또 한 장.',
      '대출 카드 한 장이 발밑에 떨어져 있다. 빌린 사람 이름 칸이 전부 "도리"다.',
      '천장까지 닿은 사다리 하나가 혼자 끼익 하고 옆으로 밀려갔다.',
      '먼지 냄새 사이로 아주 희미하게 아몬드 냄새가 난다.',
      '"정숙" 팻말이 책장마다 붙어 있다. 그중 하나는 손톱으로 긁혀 있다.',
    ],
    notes: {
      n8_1: { text: ['사서는 책장 넘기는 소리 싫어해. 알람 울리면 그쪽으로 가.'], paper: '볼펜. 귀퉁이가 세모로 접혀 있다. 지금까지 본 것 중에 글씨가 제일 차분하다.', truth: true },
      n8_2: { text: ['테이프 보지 마. 보면 못 돌아가.'], paper: '연필. 도리 글씨를 아주 잘 따라 썼다. 그래도 귀퉁이가 반듯하다.', truth: false },
      n8_3: { text: ['이번엔 같이 나가.'], paper: '볼펜. 귀퉁이가 세모로 접혀 있다. 화면 속 도리가 방금 쓴 쪽지다.', truth: true },
    },
    rules: [
      { if: { flag: ['t1', 't2', 't3'] }, effects: [{ text: ['테이프 세 개. 라벨마다 같은 글씨로 날짜를 적어 놨다. 셋 다 오늘 날짜다.'] }], sys: '테이프 세 개를 모았다.' },
    ],
    encounters: {
      main: {
        entity: 'librarian', scene: 'f8_librarian', trigger: { soundGte: 2 },
        text: ['책장 사이로 아주 길고 마른 게 허리를 반으로 접은 채 걸어온다.', '안경알처럼 동그란 불빛 두 개가 이쪽저쪽을 훑는다. "쉿."'],
        options: [
          { id: 'alarm', label: '알람 시계를 반대쪽으로 던진다', needs: 'alarm', correct: true, effects: [{ take: 'alarm' }], text: ['따르르르릉! 불빛 두 개가 소리 나는 쪽으로 휙 돌아갔다.'] },
          { id: 'still', label: '책장에 딱 붙어서 숨을 참는다', correct: true, text: ['긴 손가락이 바로 옆 책등을 하나하나 훑으면서 지나갔다. 손톱이 종이처럼 얇다.'] },
          { id: 'run', label: '출구 쪽으로 뛴다', wrong: { hp: -3 }, text: ['어깨가 책장에 부딪쳤다. 책이 우르르 쏟아지는 소리가 도서관을 꽉 채웠다.'] },
          { id: 'talk', label: '"죄송해요" 하고 속삭인다', wrong: { san: -3 }, text: ['"쉿." 바로 귓가에서 들렸다. 차가운 숨이 귓바퀴에 닿았다.'] },
        ],
        success: ['불빛이 멀어진다. 오래된 종이 냄새만 남았다.'],
        timeout: ['길고 마른 손이 어깨에 살며시 얹혔다. "쉿."'],
      },
    },
    rooms: {
      f8_entry: {
        sense: '도서관 입구로 간다',
        name: '도서관 입구', pos: [1, 2], scene: 'f8_library', light: 'dim', safe: true,
        doors: [{ to: 'f8_stackA' }, { to: 'f8_reading' }],
        textFirst: ['바위 틈을 비집고 나오자 발밑이 꺼지면서 책 더미 위로 굴러떨어졌다. 먼지가 확 피어올랐다.', '책장이 끝도 없다. 천장까지 사다리가 걸쳐져 있다. 너무 조용해서 자기 숨소리가 거슬린다.'],
        text: ['대출 데스크 위에 알람 시계 하나랑 종이 한 장이 놓여 있다.'],
        choices: [
          { id: 'note', label: '대출 데스크의 종이를 집는다', if: { noNote: 'n8_1' }, effects: [{ note: 'n8_1' }], text: ['도리 글씨다. 지금까지 본 것 중에 제일 차분한 글씨. 마지막 쪽지 같다.'] },
          { id: 'clock', label: '알람 시계를 챙긴다', if: { noHas: 'alarm', noFlag: 'clock_taken' }, effects: [{ give: 'alarm' }, { flag: 'clock_taken' }], text: ['태엽이 감겨 있다. 위쪽 버튼을 누르면 울릴 것 같다. 실수로 누르지 않게 손으로 꼭 쥐었다.'] },
        ],
      },
      f8_stackA: {
        sense: '책장 사이 통로로 간다',
        name: '서가 A', pos: [1, 1], scene: 'f8_library', light: 'dim',
        doors: [{ to: 'f8_entry' }, { to: 'f8_stackB' }],
        text: ['책등에 제목이 하나도 없다. 두께도 다 똑같다.'],
        choices: [tape('t1', ['책 사이에 VHS 테이프가 꽂혀 있다. 라벨에 볼펜으로 "층 0".']), { id: 'book', label: '책 한 권을 꺼내 펼친다', effects: [{ sound: 1 }, { san: -1 }], text: ['펼치는 쪽마다 도리 글씨다. 지금까지 주운 쪽지 문장들이 그대로 적혀 있다.', '다음 장에는 아직 못 본 문장들이 있다. 얼른 덮었다.'] }],
      },
      f8_stackB: {
        sense: '사다리가 기대 있는 쪽으로 간다',
        name: '서가 B', pos: [2, 1], scene: 'f8_library', light: 'dark',
        doors: [{ to: 'f8_stackA' }, { to: 'f8_archive' }],
        enter: [{ san: -1 }],
        text: ['불빛이 거의 없다. 높은 책장 꼭대기 어딘가에서 종이 넘기는 소리가 난다.'],
        choices: [tape('t2', ['사다리 발치에 테이프가 떨어져 있다. 라벨에 "층 3".'])],
      },
      f8_archive: {
        sense: '먼지 냄새가 짙은 문을 연다',
        name: '보존 서고', pos: [3, 1], scene: 'f8_library', light: 'dim',
        doors: [{ to: 'f8_stackB' }, { to: 'f8_reading' }],
        text: ['유리장 안에 쪽지 수백 장이 핀으로 꽂혀 있다. 곤충 표본처럼.', '왼쪽 칸은 볼펜에 귀퉁이가 접혀 있다. 오른쪽 칸은 연필에 귀퉁이가 반듯하다. 오른쪽 칸 이름표에 "흉내"라고 적혀 있다.'],
        textIf: [{ if: { noNote: 'n8_2' }, text: ['유리장 밖에 쪽지 하나가 떨어져 있다.'] }],
        choices: [
          tape('t3', ['유리장 밑 서랍에 마지막 테이프가 있다. 라벨에 "도서관".']),
          { id: 'note', label: '떨어진 쪽지를 줍는다', if: { noNote: 'n8_2' }, effects: [{ note: 'n8_2' }], text: ['연필, 반듯한 귀퉁이. 오른쪽 칸에서 떨어진 거다.'] },
        ],
      },
      f8_reading: {
        sense: '텔레비전 불빛이 보이는 방으로 간다',
        name: '열람실', pos: [2, 2], scene: 'f8_vhs', light: 'dim', safe: true,
        doors: [{ to: 'f8_entry' }, { to: 'f8_archive' }, { to: 'f8_arcade', state: 'locked', needs: { flag: 'exit_open' }, lockedText: '"출구"라고 쓰인 문이 잠겨 있다. 옆에 컴퓨터가 있다.' }],
        text: ['배불뚝이 텔레비전이랑 비디오 플레이어가 있다. 옆에는 초록 글씨 컴퓨터.'],
        choices: [
          { id: 'watch', label: '테이프 세 개를 차례로 튼다', if: { flag: ['t1', 't2', 't3'], noFlag: 'watched' }, effects: [{ flag: 'watched' }, { note: 'n8_3' }],
            text: ['화면에 노란 복도가 나온다. 도리랑 모모가 걸어간다. 지금 입은 옷 그대로.', '두 번째 테이프. 화면 속 도리가 무릎에 종이를 대고 볼펜으로 뭔가 쓴다. 귀퉁이를 세모로 접어서 벽에 붙인다. 그 뒤 기둥 그늘에서 허연 손이 연필을 쥐고 따라 쓴다.', '마지막 테이프. 화면 속 도리가 카메라를 똑바로 보더니 종이 한 장을 렌즈에 갖다 댄다.'] },
          { id: 'pc', label: '컴퓨터로 출구를 연다', if: { flag: 'watched', noFlag: 'exit_open' }, effects: [{ flag: 'exit_open' }, { open: 'f8_arcade' }, { sound: 1 }], text: ['화면에 "출구를 여시겠습니까?" 엔터를 눌렀다. 어딘가에서 철컥.', '"출구" 문이 열렸다.'] },
          { id: 'again', label: '"한 번 더 가 본다"', if: { flag: 'watched' }, effects: [{ ending: 'stay' }] },
        ],
      },
      f8_arcade: {
        sense: '출구 문을 연다',
        name: '아케이드', pos: [3, 2], scene: 'f8_arcade', light: 'lit', safe: true,
        doors: [{ to: 'f8_reading' }],
        text: ['오락기가 양쪽으로 끝없이 늘어선 복도다. 화면마다 같은 글자가 깜박인다. "계속하시겠습니까?"', '저 끝에 문이 하나 있다. 바깥 냄새가 난다. 비 온 뒤 아스팔트 냄새.'],
        choices: [{ id: 'walk', label: '아케이드 끝까지 걷는다', effects: [{ ending: 'leave' }] }],
      },
    },
  };
})(window.BR);
