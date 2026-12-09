# 백룸 탐사

텍스트 선택지 중심의 정적 웹 호러 게임. 바닐라 HTML/CSS/JS, 서버 없음, 최대 2인.

## 실행

- 온라인: https://sjoinss.github.io/backrooms/
- 로컬: `index.html`을 브라우저로 바로 열면 된다(file://에서도 동작하도록 모듈 대신 일반 스크립트를 쓴다).

### 둘이 하기
1. 두 사람 모두 위 주소를 연다 → 각자 로비에서 기본 사진 등록.
2. A: 둘이 시작 → 방 만들기 → 나온 **방 번호 10자리**(예: `K7Q2M-X9P4T`)를 B에게 알려 준다.
3. B: 둘이 시작 → 방 들어가기 → 번호 입력 → 들어가기.
4. A 화면에 "모모가 들어오려고 해요"가 뜨면 **수락** → 시작.

번호로 안 되면 연결 칸 아래 "직접 코드 교환"으로 예전처럼 긴 코드를 주고받는다(서버를 전혀 거치지 않음).

### 보안·개인정보
- **사진·채팅·게임 상태**는 두 브라우저 사이 WebRTC로만 오가고 DTLS로 암호화된다. 중계(TURN)를 거쳐도 중계 서버는 내용을 볼 수 없다.
- **PeerJS 신호 서버(0.peerjs.com)**는 처음 연결을 이어 줄 때만 쓰인다. 서버가 아는 것은 방 번호(무작위 10자리)와 접속 IP뿐이다. 연결되면 양쪽 모두 서버에서 빠지므로 같은 번호로 더 들어올 수 없다.
- **방장 수락 전에는** 이름 말고 아무것도(사진·저장 정보) 보내지 않는다. 두 번째 접속은 자동으로 끊는다.
- **사진**: 기기 안에서 256px로 줄여 다시 저장하므로 위치 같은 촬영 정보(EXIF)가 지워진다. 내 사진은 내 브라우저(localStorage)에만, 상대 사진은 게임 중 메모리에만 있고 저장되지 않는다. 서버나 GitHub에 올라가지 않는다. 받은 사진은 WebP/JPEG/PNG data URL만 받는다(SVG 거부).
- **받은 데이터 검사**: 상대 행동은 화면에 보이는 선택지·가진 물건·있는 쪽지/방만 받고, 메시지 크기·횟수를 제한한다. 모든 글은 textContent로만 그린다.
- **다시 이어하기**: 방장이 그 게임의 비밀 키를 알 때만 같은 게임의 저장 시각·기록을 주고받는다. 다른 게임 기록은 오가지 않는다.
- **CSP**: 스크립트는 사이트 파일만, 네트워크는 PeerJS 신호 서버·Google Fonts만 허용.
- PeerJS 1.5.5는 `js/vendor/`에 고정해 두었다(npm 무결성 해시 확인, MIT).

## 폴더

| 경로 | 내용 |
|---|---|
| `index.html`, `css/style.css` | 화면 골격, 디자인 토큰(2-3)과 반응형 |
| `js/engine.js` | 플레이 엔진. 상태는 순수 JSON이라 저장·네트워크 전송에 그대로 쓴다 |
| `js/data/floor0~4.js` | 층 0~4 콘텐츠(방·선택지·쪽지·엔티티). 코드와 분리 |
| `js/data/floors-later.js` | 층 5~7·도서관 자리. 방이 비어 있으면 "여기까지" 화면 |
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

## 층 4 (폐업 사무실)

엔티티 없음. 천장 카메라가 두 턴에 한 번 이쪽을 보고(글로 알려 줌), 보는 동안 움직이면 경보 → 비상계단이 잠긴다 → 경비실 빨간 버튼으로 해제. "카메라가 돌아갈 때까지 가만히 있는다"로 기다린다. 의자 4·시계 3·컵 5를 세어 비상계단 키패드에 435. 자료 조사는 시간 관계로 지침 6장 구상만으로 만들었다.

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
10. **연결**: 방 번호(PeerJS) 기본, 직접 코드 교환은 대체. 직접 연결이 막힌 망에서는 PeerJS의 공개 중계(TURN)를 거친다(내용은 암호화).
11. **사진 필수**: 기본 사진이 없으면 시작 버튼이 잠긴다(지침 4-7 "필수").

## 열린 질문 (지침 10장)

1. 저장이 어긋날 때: 제안안대로 구현함 — 합류 전에 두 기록의 시각을 보여 주고 "더 나중 기록에 맞추기"를 기본으로 묻는다.
2. 2인 턴: "둘 다 골라야 진행 + 15초 뒤 기다림"으로 구현(설정에서 5~60초). 핫시트에는 시간 제한 없음.
3. 두 번째 회차 쪽지 세트: 만들지 않음.
4. 설정 항목: 글 속도, 글 깨짐 끄기, 소리, 기다리는 시간, STUN 주소, 크레딧.
