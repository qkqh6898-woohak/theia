# 테이아 (THEIA)

휴대폰 가로 화면용 웹 게임. 메인은 오토체스(8명, 나 + 컴퓨터 7명 또는 친구와 둘이)이고, 소환·기사단·모험이 곁들여져 있다.
HTML + CSS + 순수 JavaScript + WebGL. 빌드 도구와 외부 라이브러리는 쓰지 않는다.

- 해 보기: https://theia.qkqh6898.workers.dev
- 내려받기: [<kbd> ⬇ 안드로이드 앱 받기 (theia.apk) </kbd>](https://github.com/qkqh6898-woohak/theia/releases/latest/download/theia.apk) · [<kbd> ⬇ 게임 전체 받기 (theia.zip) </kbd>](https://github.com/qkqh6898-woohak/theia/releases/latest/download/theia.zip) · [릴리즈 목록](https://github.com/qkqh6898-woohak/theia/releases)
- 버전은 `site/ui.js`의 `VER`
- 휴대폰 브라우저에서는 설정의 "홈 화면에 추가"로 앱처럼 설치할 수 있다(아이폰 포함). 다른 기기의 저장은 설정의 "저장 옮기기"로 가져온다.

## 안드로이드 앱

`android/`는 공개판 게임을 가로 전체 화면으로 여는 얇은 앱이다(게임 파일은 들어 있지 않다). 저장은 앱 안에 남는다.
빌드: `ANDROID_TOOLCHAIN=<도구 폴더> bash android/build.sh theia.apk` (JDK 17, Android 빌드 도구 35, android-35 필요).
서명 키는 처음 빌드할 때 `android/signing/`에 만들어지고 저장소에는 올리지 않는다. 같은 키로 서명해야 덮어 설치된다.
새 버전을 낼 때 릴리즈에 `theia.apk`와 `theia.zip`을 같은 이름으로 붙이면 받기 버튼이 그대로 동작한다.

## 실행

### 모험 카드 제작소 체험판

Windows에서 `start_adventure.cmd`를 실행하거나 이미 열려 있는
http://127.0.0.1:8798/ 에 접속한다. 처음 빌드할 때는 Python과 Node.js가 필요하다.

1. **모험 → 카드 제작소**에서 PNG, JPG, GIF, WebP, APNG, MP4 또는 WebM을 넣는다.
2. **능력치 추천**으로 카드의 속성, 등급, 공격력, 체력, 스킬을 확인한다.
3. 필요한 경우 스킬 연출 파일을 더 넣고 **카드 저장**을 누른다.
4. **5인 편성**에서 카드를 골라 도전한다. 빈 슬롯에는 기사가 자동으로 배정된다.
5. 카드의 게이지가 차면 테두리가 빛난다. 카드 터치 또는 숫자키 1~5로 스킬을 쓴다.

새로 추가한 전용 카드 126장과 기존 34장을 모험에서 사용할 수 있다. 기존에 생성한 반복
애니메이션 5개와 투명 테두리 5종이 들어 있다. 새로 가져온 파일은 현재 브라우저의
`127.0.0.1:8798` 저장소에 보관한다. Windows 실행기는 PC에 설치된 Qwen 3.5 4B를
쓸 수 있으면 로컬 이미지 분석을 활성화한다. API는 로컬 모델이 응답하지 않거나
사용할 수 없을 때 이미지 색상과 힌트로 추천한다.

### 기존 정적 실행

    python -m http.server 8791 --bind 127.0.0.1 -d site

브라우저에서 http://localhost:8791 을 연다. 화면 기준 크기는 844x390.

## 파일

| 파일 | 하는 일 |
|---|---|
| `site/index.html` | 시작 파일, 스크립트와 CSS 순서 |
| `site/core.js` | 소환, 성장, 모험 전투 규칙 |
| `site/chess.js` | 오토체스 규칙(시너지, 아이템, 전투, 컴퓨터 상대) |
| `site/chess-ui.js` | 오토체스 화면 |
| `site/ui.js` | 첫 화면, 소환, 기사단, 모험, 설정 |
| `site/stage3d.js`, `weapons.js`, `monpose.js` | 3D 인물, 무기, 몬스터 움직임 |
| `site/live.js`, `fx.js` | 그림 움직임, 효과 |
| `site/sound.js`, `words.js`, `guide.js` | 소리, 쉬운 설명 글, 도움말 |
| `site/duo.js`, `duo-text.js` | 둘이 하기. 초대는 링크(`?r=코드`)로 하고, 앱이나 홈 화면 앱에서는 친구 탭의 "초대 링크 붙여넣기"로 들어간다 |
| `site/save-move.js`, `save-move.css` | 저장 옮기기(2.19.0). 코드나 파일로 내보내고 가져온다. 한 번 되돌릴 수 있다. 옮기는 저장 이름은 `CLEAN` 목록 |
| `site/card-stand.js` | 직접 만든 카드의 전신 그림(2.19.0). 투명하거나 단색 배경이면 오려서 세우고, 아니면 액자 카드로 세운다 |
| `site/*.css` | 뒤에 읽는 파일이 앞을 덮는다. 마지막은 `gallery*.css` |
| `site/gallery.css` | 2.15.0 화면 공통 규칙(색, 틀, 버튼, 탭, 눈금). 머리말의 규칙을 먼저 읽는다 |
| `site/gallery-chrome.css`, `gallery-lobby.css`, `gallery-roster.css`, `gallery-adventure.css` | 공통 틀, 로비, 소환·기사단, 모험 화면 |
| `site/gallery-chess.css` | 체스 화면. 직접 고치지 않는다. `dev/gallery-chess.src.css`를 고치고 `python dev/chess-expand.py`를 돌린다 |
| `dev/shotcdp.mjs` | Edge로 실제 화면을 띄워 단계별로 찍는다. 단계 파일은 `dev/shots-*.json` |
| `web/src/` | 웹용 서버(Cloudflare Worker)와 연결 코드 |
| `web/src/sw.js`, `pwa.js`, `manifest.webmanifest`, `icons/` | 홈 화면에 추가와 느린 연결에서의 시작(2.19.0). `sw.js`의 목록은 `dev/buildweb.py`가 채운다 |
| `dev/make-icons.py` | 정사각 그림 한 장으로 웹과 안드로이드 아이콘을 만든다 |
| `site/fonts-ks.css`, `dev/font-fill.py` | 게임 글꼴에 없는 한글 글자를 채우는 보충 글꼴(2.19.0). 그 글자가 화면에 나올 때만 받는다. 원본 글꼴 파일을 넘겨 다시 만든다 |
| `dev/duo-check.mjs` | 브라우저 두 개로 친구 대전을 끝까지 돌려 양쪽 결과가 같은지 본다 |
| `dev/import-ndrive-cards.py` | 모험 카드 그림과 `site/card-assets.js`를 다시 만든다(2.16.0). N 드라이브 NAIA 원화에 배경을 얹고 대기 모션을 줄여 넣는다. 빠진 그림은 지우지 않고 `dev/retired-art/`로 옮긴다. 옛 `dev/import-card-assets.py`는 다시 돌리지 않는다(뺀 카드가 되살아난다) |
| `dev/import-loop-cards.py`, `site/assets/custom-cards-loop/` | 움직이는 모험 카드(2.20.0). 그림 폴더의 정지 그림과 반복 영상으로 카드 그림, 작은 대기 모션, 큰 그림, 반복 영상(H.264, 폭 480, 소리 없음, 약 300 KB)을 만들어 `site/card-assets.js` 끝에 붙인다. 카드의 `loop`는 상세, 크게 보기, 승리 화면에서 돌고, `focus`는 넓은 화면이 볼 높이, `line`은 보고서의 한 줄, `wide`와 `wideLoop`는 가로 그림을 크게 볼 때 쓰는 전체 그림이다. 목록, 스킬 컷인, 움직임 줄이기 설정에서는 정지 그림만 보인다. 확인은 `dev/shots-loop.json` |
| `site/adv-extra.js`, `adv-extra.css` | 모험 편의 기능(2.21.0). 깬 스테이지 자동 반복(3, 5, 10회. 매번 실제로 싸우고 보상도 한 판씩 받는다), 같은 속성 2명부터 붙는 속성 공명(아군만, 전투 시작 때 확정. 체스에는 없다), SSR 확정까지 남은 횟수, 중복 카드가 무엇이 됐는지, 패배 안내, 자리를 비운 동안 쌓인 수입 표시. 숫자는 파일 위쪽 표(`RESONANCE` 등)에서 고치고, 화면은 `ui.js`가 그린다. 새로 저장하는 값은 없다. 확인은 `dev/shots-v221.json` |
| `dev/buildweb.py` | `site`를 `web/public`으로 채운다. 지운 파일은 `web/public`에서 따로 치워야 한다(덮어쓰기만 함) |
| `dev/t/` | 자동 시험 도구 |

## 고칠 때 지킬 것

- 둘이 하기는 두 기기가 같은 씨앗 값으로 전투를 각자 계산한다. `chess.js`의 전투 난수 순서를 바꾸면 결과가 어긋난다. 화면 효과에만 `Math.random`을 쓴다.
- 저장 이름(`starlight-knights-v1` 등)은 바꾸지 않는다. 이미 하던 사람의 기록이 사라진다.
- `web/public`은 직접 고치지 않는다. `site`를 고치고 `dev/buildweb.py`를 돌린다.
- 배포는 항상 `dev/buildweb.py`의 결과로 한다. `sw.js`와 `index.html`이 어긋나면 새 버전이 설치되지 않는다.
- 127.0.0.1에서는 서비스 워커를 켜지 않는다. 시험할 때만 주소 끝에 `?sw=1`을 붙인다.
- 진행 상황을 담는 저장 이름을 새로 만들면 `site/save-move.js`의 `CLEAN`에도 넣는다. 빠지면 저장 옮기기에서 누락된다.
- 카드의 반복 영상은 서비스 워커가 저장하지 않는다. 연결이 없으면 같은 자리에 큰 정지 그림이 보인다. 영상 한 개는 350 KB를 넘기지 않는다.
- 검은 테마, 중세풍 금색 테두리, 신화에서 따온 이름을 유지한다.

## 의견을 줄 때

1. 어느 화면, 어느 파일의 무엇인지
2. 왜 문제인지(재미, 보기 불편함, 오류, 속도)
3. 어떻게 바꾸면 되는지
4. 급한 순서

특히 궁금한 것: 처음 하는 사람이 바로 이해하는지, 오토체스의 균형과 재미, 작은 화면에서 읽기 쉬운지, 오류와 느린 곳.

## 음악

OpenGameArt의 CC0 곡과, 공개된 Musopen·미국 공군·해병대 군악대 녹음이다.
