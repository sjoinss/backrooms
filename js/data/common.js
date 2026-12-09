// 물건 · 표정 · 소리 단계 · 엔티티 공통 데이터
(function (BR) {
  'use strict';

  // 4-3 소지품. use: 쓰기 효과 (effects 형식은 엔진과 같다)
  BR.ITEMS = {
    almond:     { icon: 'bottle', eff: '정신력 +5', name: '아몬드워터', desc: '상표 없는 병에 든 물. 아몬드 우유 비슷한 냄새가 난다. 정신력 +5.', use: [{ san: 5 }], useText: '아몬드워터를 마셨다. 미지근하고 달다. 손 떨림이 좀 멎는다.' },
    energybar:  { icon: 'bar', eff: '정신력 +2 · 다음 달리기 소리 없음', name: '에너지바', desc: '포장이 바스락거린다. 정신력 +2, 다음 달리기에 소리가 나지 않는다.', use: [{ san: 2 }, { pflag: 'quietRun' }], useText: '에너지바를 씹었다. 너무 달아서 이가 시리다. 다리에 힘이 좀 돈다.' },
    battery:    { icon: 'battery', eff: '손전등 충전', name: '배터리', desc: '손전등에 넣을 수 있다.', use: [{ pflag: 'charged' }], needs: 'flashlight', useText: '손전등 건전지를 갈아 끼웠다. 누렇던 불빛이 하얘졌다.' },
    flashlight: { icon: 'flashlight', eff: '어둠 밝힘', name: '손전등', desc: '어둠을 밝힌다. 엔티티의 눈을 비출 수 있다.', use: [{ torch: true }], keep: true, useText: '손전등을 켰다. 동그란 불빛 안쪽만 겨우 보인다.' },
    ladder_part:{ icon: 'part', eff: '4개 모으면 사다리', name: '사다리 부품', desc: '금속 다리, 가로대, 연결쇠. 네 개를 모으면 사다리가 된다.', combine: { n: 4, into: 'ladder' }, useText: '부품 네 개를 끼워 맞췄다. 좀 흔들리지만 사다리는 사다리다.' },
    ladder:     { icon: 'ladder', eff: '천장 구멍에 세운다', name: '사다리', desc: '접이식 금속 사다리. 천장에 닿을 만큼 길다.' },
    key0:       { icon: 'key', eff: '나무 문', name: '나무 문 열쇠', desc: '천장 안에서 찾은 열쇠. 녹이 슬어 있다.' },
    key1:       { icon: 'key', eff: '철문 · 4개 필요', name: '철문 열쇠', desc: '철문 자물쇠 하나에 맞는 열쇠. 네 개가 필요하다.' },
    key5:       { icon: 'key', eff: '엘리베이터 · 3개 필요', name: '엘리베이터 열쇠', desc: '자판기에서 나온 작은 열쇠. 세 개가 필요하다.' },
    key7:       { icon: 'key', eff: 'VIP 방 문', name: '금색 열쇠', desc: '검은 풍선 속에서 나온 작은 금색 열쇠.' },
    alarm:      { icon: 'note', eff: '던지면 울린다', name: '알람 시계', desc: '태엽식 알람 시계. 사서를 다른 곳으로 끌어낸다.' },
    spray:      { icon: 'spray', eff: '나방 떼에 사용', name: '살충제', desc: '나방 떼에 쓴다.' },
    mothjelly:  { icon: 'jelly', eff: '정신력 +2 · 달리기 1회 무소음', name: '나방 젤리', desc: '정신력 +2, 달리기 1회 무소음.', use: [{ san: 2 }, { pflag: 'quietRun' }], useText: '나방 젤리를 눈 딱 감고 삼켰다. 의외로 포도 맛이다.' },
  };

  // 4-7 표정 11종. 우선순위는 배열 순서(위가 먼저). 층 특수 표정도 여기 하나로 관리한다.
  // when(p, ctx): ctx = { sound, encounter(이 플레이어가 마주침 중), safe, flashTurn(1턴 표정) }
  BR.EXPRESSIONS = [
    { id: 'shock', desc: '층 3 전기 변전소', label: '감전',   lobby: false, special: 3, when: (p, c) => c.flash === 'shock' },
    { id: 'heat', desc: '층 6 보일러실', label: '더위',   lobby: false, special: 6, when: (p, c) => c.flash === 'heat' },
    { id: 'hurt', desc: '체력이 낮을 때', label: '다침',   lobby: true,  when: (p) => p.hp <= 3 },
    { id: 'scared', desc: '엔티티와 마주침', label: '겁먹음', lobby: true,  when: (p, c) => c.encounter },
    { id: 'surprise', desc: '갑작스런 소리·함정', label: '놀람', lobby: false, when: (p, c) => c.flash === 'surprise' },
    { id: 'blank', desc: '정신력이 매우 낮을 때', label: '멍함',   lobby: false, when: (p) => p.san <= 2 },
    { id: 'tired', desc: '정신력이 낮을 때', label: '지침',   lobby: false, when: (p) => p.san <= 4 },
    { id: 'tense', desc: '소리 2단계 이상', label: '긴장',   lobby: false, when: (p, c) => c.sound >= 2 },
    { id: 'joy', desc: '열쇠·출구를 찾았을 때', label: '기쁨',   lobby: false, when: (p, c) => c.flash === 'joy' },
    { id: 'relief', desc: '안전한 방', label: '안심',   lobby: true,  when: (p, c) => c.safe },
    { id: 'base', desc: '필수 · 평소', label: '기본',   lobby: true,  required: true, when: () => true },
  ];
  // 로비 4칸 순서
  BR.LOBBY_EXPR = ['base', 'scared', 'hurt', 'relief'];

  BR.SOUND_LABELS = ['조용함', '들림', '주의', '마주침'];

  // 엔티티: 마주침 장면 / 기본 대처. 층 데이터의 encounter가 이것을 가리킨다.
  BR.ENTITIES = {
    bacteria:    { name: '박테리아' },
    skinstealer: { name: '스킨스틸러' },
    smiler:      { name: '스마일러' },
    hound:       { name: '하운드' },
    smilerspider:{ name: '스마일러 스파이더' },
    moths:       { name: '나방 떼' },
    desmos:      { name: '데스모스' },
    partygoer:   { name: '파티고어' },
    librarian:   { name: '사서' },
    poolshadow:  { name: '물그림자' },
  };

  BR.floors = BR.floors || [];
  // 화면에 쓰는 층 이름표. 층 번호(id)와 보이는 번호가 다를 수 있다 (도서관은 id 8이지만 마지막 층).
  BR.floorLabel = (id) => (BR.floors[id] && BR.floors[id].short) || `층 ${id}`;
})(window.BR);
