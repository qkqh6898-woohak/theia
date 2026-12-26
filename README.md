# 테이아 (THEIA)

휴대폰 가로 화면용 웹 게임. 메인은 오토체스(8명, 나 + 컴퓨터 7명 또는 친구와 둘이)이고, 소환·기사단·모험이 곁들여져 있다.
HTML + CSS + 순수 JavaScript + WebGL. 빌드 도구와 외부 라이브러리는 쓰지 않는다.

- 해 보기: https://theia.qkqh6898.workers.dev
- 버전은 `site/ui.js`의 `VER`

## 실행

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
| `site/duo.js`, `duo-text.js` | 둘이 하기 |
| `site/*.css` | 뒤에 읽는 파일이 앞을 덮는다. 마지막은 `pi.css` |
| `web/src/` | 웹용 서버(Cloudflare Worker)와 연결 코드 |
| `dev/buildweb.py` | `site`를 `web/public`으로 채운다 |
| `dev/t/` | 자동 시험 도구 |

## 고칠 때 지킬 것

- 둘이 하기는 두 기기가 같은 씨앗 값으로 전투를 각자 계산한다. `chess.js`의 전투 난수 순서를 바꾸면 결과가 어긋난다. 화면 효과에만 `Math.random`을 쓴다.
- 저장 이름(`starlight-knights-v1` 등)은 바꾸지 않는다. 이미 하던 사람의 기록이 사라진다.
- `web/public`은 직접 고치지 않는다. `site`를 고치고 `dev/buildweb.py`를 돌린다.
- 검은 테마, 중세풍 금색 테두리, 신화에서 따온 이름을 유지한다.

## 의견을 줄 때

1. 어느 화면, 어느 파일의 무엇인지
2. 왜 문제인지(재미, 보기 불편함, 오류, 속도)
3. 어떻게 바꾸면 되는지
4. 급한 순서

특히 궁금한 것: 처음 하는 사람이 바로 이해하는지, 오토체스의 균형과 재미, 작은 화면에서 읽기 쉬운지, 오류와 느린 곳.

## 음악

OpenGameArt의 CC0 곡과, 공개된 Musopen·미국 공군·해병대 군악대 녹음이다.
