// 층 3~7과 엔딩 — 구상만 있고 방은 비어 있다. 같은 형식으로 rooms/notes/encounters를 채우면 그대로 열린다.
// rooms가 비어 있는 층에 도착하면 게임은 "여기까지" 화면을 보여 준다.
(function (BR) {
  'use strict';
  const stub = (id, name, entity, extra) => Object.assign({
    id, name, title: `층 ${id} · ${name}`, entity,
    start: { solo: null, coop: [null, null] }, mapSize: [5, 3], exitTo: id + 1,
    goals: [], notes: {}, encounters: {}, rooms: {},
  }, extra || {});

  // (2→3) 파이프 복도의 스마일러 스파이더 1회 추격은 층 3의 첫 방 encounter로 넣는다.
  BR.floors[3] = stub(3, '전기 변전소', 'hound', { plan: '레버 3개 × 3구간, 감전 물. 하운드는 손전등 3번 비추기로 물러남. 층 특수 표정 "감전".' });
  BR.floors[4] = stub(4, '폐업 사무실', null, { plan: '물건 개수 세기, 카메라 시야 피하기. 발각되면 리셋 버튼. 쪽지 필체가 도리의 것임을 확신.' });
  BR.floors[5] = stub(5, '공포 호텔', 'moths', { plan: '1부 사진 나이순 버튼, 살충제→젤리 3개→열쇠 3개. 2부 빠진 방 번호, 천장 글자.' });
  BR.floors[6] = stub(6, '보일러실', 'desmos', { plan: '온도계 신호, 앉아서 이동하면 소리 감소, 비상구 표시 없는 문은 위험. 층 특수 표정 "더위".' });
  BR.floors[7] = stub(7, '파티룸', 'partygoer', { plan: '숨어서 통과, 풍선 방, 미끄럼틀 방. 모든 문은 안전하지만 가는 곳이 다르다.' });
  BR.floors[8] = stub(8, '도서관', 'librarian', { title: '도서관', exitTo: null, ending: true,
    plan: 'VHS 테이프 수집 → 컴퓨터로 출구. 알람으로 사서 유인. 테이프에 이전의 도리와 모모. 이후 아케이드에서 엔딩 분기(함께 나감 / 혼자 나감 / 남음).' });
})(window.BR);
