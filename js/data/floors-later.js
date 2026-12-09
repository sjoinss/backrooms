// 층 3~7과 엔딩 — 구상만 있고 방은 비어 있다. 같은 형식으로 rooms/notes/encounters를 채우면 그대로 열린다.
// rooms가 비어 있는 층에 도착하면 게임은 "여기까지" 화면을 보여 준다.
(function (BR) {
  'use strict';
  const stub = (id, name, entity, extra) => Object.assign({
    id, name, title: `층 ${id} · ${name}`, entity,
    start: { solo: null, coop: [null, null] }, mapSize: [5, 3], exitTo: id + 1,
    goals: [], notes: {}, encounters: {}, rooms: {},
  }, extra || {});

    // 층 3은 floor3.js
  // 층 4는 floor4.js
  // 층 5는 floor5.js
  // 층 6은 floor6.js
  // 층 7은 floor7.js
  // 도서관은 floor8.js
})(window.BR);
