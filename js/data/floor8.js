// 도서관 → 아케이드 (엔딩). VHS 테이프 셋을 모아 컴퓨터로 출구를 연다. 알람으로 사서를 다른 곳으로 끌어낸다.
// 테이프에는 이 길을 먼저 걸었던 도리와 모모가 나온다. 엔딩: 함께 나감 / 혼자 나감 / 남음 (3-3).
(function (BR) {
  'use strict';
  const tape = (flag, text) => ({ id: 'tape', label: 'VHS 테이프를 챙긴다', if: { noFlag: flag }, effects: [{ flag }, { expr: 'joy' }], text });
  BR.floors[8] = {
    id: 8,
    name: '도서관',
    title: '도서관',
    entity: 'librarian',
    start: { solo: 'f8_entry', coop: ['f8_entry', 'f8_entry'] },
    mapSize: [4, 3],
    exitTo: null,
    brief: ['할 일: VHS 테이프 셋을 모아 열람실 텔레비전으로 본 뒤, 컴퓨터로 출구를 연다.', '사서는 소리에 온다. 알람 시계로 다른 곳에 끌어낼 수 있다.'],
    goals: [
      { text: 'VHS 테이프 모으기 ({flags:t1,t2,t3}/3)', done: { flag: ['t1', 't2', 't3'] },
        at: [{ room: 'f8_stackA', if: { noFlag: 't1' } }, { room: 'f8_stackB', if: { noFlag: 't2' } }, { room: 'f8_archive', if: { noFlag: 't3' } }] },
      { text: '열람실에서 테이프 보기', done: { flag: 'watched' }, at: ['f8_reading'] },
      { text: '컴퓨터로 출구 열기', done: { flag: 'exit_open' }, at: ['f8_reading'] },
      { text: '아케이드 끝까지 걷기', done: { flag: 'never' }, at: ['f8_arcade'] },
    ],
    notes: {
      n8_1: { text: ['사서는 책장 넘기는 소리를 싫어한다. 알람이 울리면 그쪽으로 간다.'], truth: true },
      n8_2: { text: ['테이프를 보지 마라. 보면 돌아갈 수 없다.'], truth: false },
      n8_3: { text: ['이번엔 둘이 같이 나가.'], truth: true },
    },
    rules: [
      { if: { flag: ['t1', 't2', 't3'] }, effects: [{ text: ['테이프 세 개. 라벨에 같은 글씨로 날짜가 적혀 있다. 모두 오늘이다.'] }], sys: '테이프 세 개를 모았다.' },
    ],
    encounters: {
      main: {
        entity: 'librarian', scene: 'f8_librarian', trigger: { soundGte: 2 },
        text: ['책장 사이로 아주 길고 마른 것이 허리를 숙인 채 걸어온다.', '안경처럼 동그란 두 불빛이 이쪽을 찾는다. "쉿."'],
        options: [
          { id: 'alarm', label: '알람 시계를 반대쪽으로 던진다', needs: 'alarm', correct: true, effects: [{ take: 'alarm' }], text: ['따르르릉. 불빛이 소리 쪽으로 돌아간다.'] },
          { id: 'still', label: '책장에 붙어 숨을 멈춘다', correct: true, text: ['긴 손가락이 바로 옆 책등을 훑고 지나간다.'] },
          { id: 'run', label: '출구 쪽으로 뛴다', wrong: { hp: -3 }, text: ['책장이 쓰러진다. 소리가 도서관을 가득 채운다.'] },
          { id: 'talk', label: '"죄송해요"라고 속삭인다', wrong: { san: -3 }, text: ['"쉿." 목소리가 귓가에서 들린다.'] },
        ],
        success: ['불빛이 멀어진다. 종이 냄새만 남는다.'],
        timeout: ['길고 마른 손이 어깨에 내려앉는다. "쉿."'],
      },
    },
    rooms: {
      f8_entry: {
        sense: '도서관 입구로 간다',
        name: '도서관 입구', pos: [1, 2], scene: 'f8_library', light: 'dim', safe: true,
        doors: [{ to: 'f8_stackA' }, { to: 'f8_reading' }],
        textFirst: ['미끄럼틀 끝에서 책 더미 위로 떨어졌다.', '끝없는 책장. 천장까지 닿은 사다리들. 아주 조용하다.'],
        text: ['대출 데스크 위에 알람 시계 하나와 쪽지.'],
        choices: [
          { id: 'note', label: '대출 데스크의 쪽지를 집는다', if: { noNote: 'n8_1' }, effects: [{ note: 'n8_1' }], text: ['도리의 글씨. 마지막 쪽지 같다.'] },
          { id: 'clock', label: '알람 시계를 챙긴다', if: { noHas: 'alarm', noFlag: 'clock_taken' }, effects: [{ give: 'alarm' }, { flag: 'clock_taken' }], text: ['태엽이 감겨 있다. 버튼을 누르면 울릴 것이다.'] },
        ],
      },
      f8_stackA: {
        sense: '책장 사이 통로로 간다',
        name: '서가 A', pos: [1, 1], scene: 'f8_library', light: 'dim',
        doors: [{ to: 'f8_entry' }, { to: 'f8_stackB' }],
        text: ['책등에 제목이 없다. 모두 같은 두께.'],
        choices: [tape('t1', ['책 사이에 VHS 테이프가 꽂혀 있다. 라벨: "층 0".']), { id: 'book', label: '책 한 권을 펼친다', effects: [{ sound: 1 }, { san: -1 }], text: ['펼친 쪽마다 내 글씨. 쪽지에 쓴 문장들이다.'] }],
      },
      f8_stackB: {
        sense: '사다리가 기대어 있는 쪽으로 간다',
        name: '서가 B', pos: [2, 1], scene: 'f8_library', light: 'dark',
        doors: [{ to: 'f8_stackA' }, { to: 'f8_archive' }],
        enter: [{ san: -1 }],
        text: ['불이 거의 없다. 높은 책장 위에서 종이 넘기는 소리.'],
        choices: [tape('t2', ['사다리 발치에 테이프. 라벨: "층 3".'])],
      },
      f8_archive: {
        sense: '먼지 냄새가 짙은 문을 연다',
        name: '보존 서고', pos: [3, 1], scene: 'f8_library', light: 'dim',
        doors: [{ to: 'f8_stackB' }, { to: 'f8_reading' }],
        text: ['유리장 안에 쪽지 수백 장이 핀으로 꽂혀 있다. 전부 같은 글씨.'],
        textIf: [{ if: { noNote: 'n8_2' }, text: ['유리장 밖에 떨어진 쪽지 하나.'] }],
        choices: [
          tape('t3', ['유리장 아래 서랍에 마지막 테이프. 라벨: "도서관".']),
          { id: 'note', label: '떨어진 쪽지를 줍는다', if: { noNote: 'n8_2' }, effects: [{ note: 'n8_2' }], text: ['글씨가 흉내 낸 것 같다.'] },
        ],
      },
      f8_reading: {
        sense: '텔레비전 불빛이 보이는 방으로 간다',
        name: '열람실', pos: [2, 2], scene: 'f8_vhs', light: 'dim', safe: true,
        doors: [{ to: 'f8_entry' }, { to: 'f8_archive' }, { to: 'f8_arcade', state: 'locked', needs: { flag: 'exit_open' }, lockedText: '"출구" 표시 아래 문이 잠겨 있다. 옆에 컴퓨터.' }],
        text: ['낡은 텔레비전과 비디오 플레이어. 옆에 초록 글씨 컴퓨터.'],
        choices: [
          { id: 'watch', label: '테이프 셋을 차례로 본다', if: { flag: ['t1', 't2', 't3'], noFlag: 'watched' }, effects: [{ flag: 'watched' }, { note: 'n8_3' }],
            text: ['화면 속 노란 복도. 도리와 모모가 걷는다. 지금과 똑같은 옷.', '화면 속 도리가 쪽지를 쓴다. 벽에 붙인다. 카메라를 본다.', '마지막 테이프 끝에 손글씨 한 장이 화면을 가린다.'] },
          { id: 'pc', label: '컴퓨터로 출구를 연다', if: { flag: 'watched', noFlag: 'exit_open' }, effects: [{ flag: 'exit_open' }, { open: 'f8_arcade' }, { sound: 1 }], text: ['엔터를 누르자 어딘가에서 철컥. "출구" 문이 열린다.'] },
          { id: 'again', label: '"한 번 더 가 본다"', if: { flag: 'watched' }, effects: [{ ending: 'stay' }] },
        ],
      },
      f8_arcade: {
        sense: '출구 문을 연다',
        name: '아케이드', pos: [3, 2], scene: 'f8_arcade', light: 'lit', safe: true,
        doors: [{ to: 'f8_reading' }],
        text: ['오락기들이 끝없이 늘어선 복도. 화면마다 같은 글자: "계속하시겠습니까?"', '저 끝에 문이 하나. 바깥 공기 냄새.'],
        choices: [{ id: 'walk', label: '아케이드 끝까지 걷는다', effects: [{ ending: 'leave' }] }],
      },
    },
  };
})(window.BR);
