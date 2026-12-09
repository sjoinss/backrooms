# 백룸 탐사

텍스트 선택지 중심의 정적 웹 호러 게임. 바닐라 HTML/CSS/JS, 서버 없음, 최대 2인.

## 실행

- 온라인: https://sjoinss.github.io/backrooms/
- 로컬: `index.html`을 브라우저로 바로 열면 된다(file://에서도 동작하도록 모듈 대신 일반 스크립트를 쓴다).

### 둘이 테스트하기
1. 두 사람 모두 위 주소를 연다 → 각자 로비에서 기본 사진 등록.
2. A: 둘이 시작 → 방 만들기 → 코드 만들기 → 코드를 B에게 보낸다(메신저 등).
3. B: 둘이 시작 → 들어가기 → 받은 코드 붙여 넣기 → 답장 코드 만들기 → A에게 보낸다.
4. A: 답장 코드 붙여 넣기 → 연결 → 시작.

회사망·일부 모바일망처럼 막힌 네트워크에서는 연결이 안 될 수 있다(TURN 서버 없음). 그때는 같은 와이파이에서 시도하거나 "한 화면에서 번갈아"를 쓴다.

## 폴더

| 경로 | 내용 |
|---|---|
| `index.html`, `css/style.css` | 화면 골격, 디자인 토큰(2-3)과 반응형 |
| `js/engine.js` | 플레이 엔진. 상태는 순수 JSON이라 저장·네트워크 전송에 그대로 쓴다 |
| `js/data/floor0~3.js` | 층 0~3 콘텐츠(방·선택지·쪽지·엔티티). 코드와 분리 |
| `js/data/floors-later.js` | 층 4~7·도서관 자리. 방이 비어 있으면 "여기까지" 화면 |
| `js/data/common.js` | 물건, 표정 11종(`EXPRESSIONS` 배열 하나), 엔티티 이름 |
| `js/save.js` / `js/net.js` | localStorage 저장 / WebRTC 코드 교환 |
| `js/ui-*.js`, `js/scene.js`, `js/app.js` | 화면 |
| `assets/scenes/*.png` | 장면 도트 50장 (136×56) |
| `art/` | 도트 생성: `gen-briefs.mjs`(장면 정의) → pixelcore → `export.sh`, 엔티티는 `entities.py`가 픽셀 단위로 그려 합성 |
| `tests/` | 자동 점검 (아래) |

## 층 추가하기

`js/data/floors-later.js`의 층에 `rooms`, `notes`, `encounters`, `goals`, `start`를 `floor0.js`와 같은 형식으로 채운다. 엔진 코드는 고치지 않아도 된다.

- 방: `name, pos:[열,행], scene, light(lit|dim|dark), safe, doors:[{to, state:'locked', needs, take, lockedText}], text, textIf, enter, enterOnce, enterEvent, choices`
- 선택지: `{ id, label, if: 조건, once, effects: [...], text: [...] }`
- 조건: `flag, noFlag, pflag, has:[물건,개수], note, noNote, soundGte, sanLt, solo, coop, partnerHere, partnerAway, pvar:[이름,비교,값], visitsGte, any, not`
- 효과: `give, take, flag, unflag, pflag, unpflag, hp, san, sound, expr, note, open, link:[방,방], text, sys, pvar, panel, loseRandom, encounter, floor`
- 층 규칙 `rules: [{ if, effects, sys }]`: 조건이 처음 맞을 때 한 번 (예: 레버 세 개 → 게이트 열림)
- 마주침 선택지: `correct`, `wrong:{hp,san}`, `neutral`, `progress: n`(n번 해야 통함, 손전등 세 번), `addTurn`, `needs`, `solo`/`coop`
- 방의 `enterEvent: { encounter, if, perRoom }`: 들어올 때 마주침 (perRoom이면 방마다 한 번)
- 층 특수 표정(감전·더위 등)은 `EXPRESSIONS`에 줄을 더하고, 효과 `{ expr: 'shock' }`로 띄운다.
- 새 장면은 `art/gen-briefs.mjs`의 `SCENES`에 더하고 `art/export.sh`를 돌린다.

## 장면 도트 다시 만들기

```sh
npx skills add xikhar/pixelcore -a claude-code   # pixelcore 설치 (.claude/skills/pixelcore)
node .claude/skills/pixelcore/scripts/new-project.mjs art/tmp --kind still --size 136x56 && cp -r art/tmp/engine art/scenes/ && rm -rf art/tmp   # 엔진 복사
cd art && ./export.sh                            # 브리프 생성 → plan → PNG 50장 → js/data/scenes.js
```

이 PC에서는 Chrome의 기본 그래픽(D3D11)에서 pixelcore 셰이더 링크가 실패해 `--gpu vulkan`으로 렌더한다(`export.sh`에 들어 있음).

## 점검

```sh
node tests/playthrough.js        # 엔진: 혼자 층 0→2 완주, 2인 턴·건네기·마주침·쓰러짐·일으키기
node tests/ui-check.mjs <폴더>    # 헤드리스 Chrome: 화면 스크린샷, 360~1440px 가로 넘침, 콘솔 오류
node tests/coop-check.mjs <폴더>  # 창 두 개로 WebRTC 연결 → 층 0·1 같이 클리어 → 층 2, 시간 초과
```

## 층 3 (전기 변전소)

파이프 굴(스마일러 스파이더 추격) → 구간 1 배전반(레버는 오른쪽부터, 틀리면 감전) → 게이트 2 → 구간 2(빛나는 물, 레버 3개가 방마다, 하운드) → 게이트 3 → 구간 3(하운드 굴, 검은 물, 레버 3개) → 점검 사다리로 입구 → 게이트 1. 하운드는 손전등을 세 번 비추면 물러나고(둘이면 한 턴에 두 번), 눈을 맞추면 한 턴을 번다. 쪽지 필체가 도리의 것임을 확신하는 층.

## 지침과 다르게 정했거나 새로 정한 것

0. **혼자 모드에는 동료가 없다.** 모모 무전·합류·NPC 채팅을 없앴고, 혼자일 때 오른쪽 채팅 자리에는 소지품 6칸이 보인다. 스킨스틸러 흉내 이벤트는 혼자일 때 "누군가 이름을 부르는" 장면으로 바뀐다.
0. **엔티티 도트**는 pixelcore의 도형 브리프로는 40~50px 실루엣이 덩어리로만 나와서, 배경은 pixelcore로 렌더하고 엔티티는 `art/entities.py`에서 픽셀 단위로 그려 합성한다.

1. **사다리 부품**은 한 종류 물건으로 겹친다(×4). 4종을 따로 두면 시작 소지품과 합쳐 6칸을 넘는다.
2. **숨은 네 번째 부품**: 쪽지 1("깜박이는 방에서는 말하지 마라")을 읽은 뒤 깜박이는 복도에서 "말없이 기다린다"를 고르면 나온다.
3. **층 1 번호판 문장**("철문 번호판은 4-1이다…")은 쪽지가 아니라 철문 옆 벽 글씨로 두었다. 층마다 쪽지 3장 규칙을 지키려고.
4. **층 2 쪽지 참/거짓**: A·B 참, C("나는 네 목소리를 알 어") 거짓. 지침에 없어 새로 정함.
5. **스킨스틸러 흉내 이벤트**는 어두운 통로에 두 번째로 들어올 때, 동료가 그 방에 없으면(혼자 모드는 항상) 나온다. "확인 질문"과 "지도 보기"는 턴만 쓰는 중립 선택.
6. **불이 꺼지면 물건이 사라짐**: 열쇠와 사다리 부품은 제외(진행이 막히지 않게).
7. **정신력 0**도 쓰러짐으로 친다. 모두 쓰러지면 마지막 안전한 방에서 체력 5 이상·정신력 5로 다시 시작.
8. **둘이 시작**하면 층 0에서만 서로 다른 방(떨어진 방 / 갈림 복도)에서 시작해 서로를 찾는다.
9. **소리 단계**는 3턴 조용하면 1 내려간다. 안전한 방에서는 엔티티 마주침이 시작되지 않는다.
10. **연결 도우미(STUN)** 기본값은 `stun:stun.l.google.com:19302`(인터넷 너머 연결용). 설정에서 비우면 같은 네트워크에서만 연결된다.
11. **사진 필수**: 기본 사진이 없으면 시작 버튼이 잠긴다(지침 4-7 "필수").

## 열린 질문 (지침 10장)

1. 저장이 어긋날 때: 제안안대로 구현함 — 합류 전에 두 기록의 시각을 보여 주고 "더 나중 기록에 맞추기"를 기본으로 묻는다.
2. 2인 턴: "둘 다 골라야 진행 + 15초 뒤 기다림"으로 구현(설정에서 5~60초). 핫시트에는 시간 제한 없음.
3. 두 번째 회차 쪽지 세트: 만들지 않음.
4. 설정 항목: 글 속도, 글 깨짐 끄기, 소리, 기다리는 시간, STUN 주소, 크레딧.
