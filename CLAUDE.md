# Claude Code Project Guidelines (Superpowers Style)

## 🗣 말하는 방식 (MANDATORY)
사용자에게 답할 때는 **쉽고 간단하게** 말한다. 여러 번 요청받은 사항이다.

- **결론부터 한두 줄.** 그 다음에 필요한 만큼만 덧붙인다.
- **표와 수식은 꼭 필요할 때만.** 숫자를 나열하기 전에 "그래서 무슨 뜻인지"를 한 문장으로 먼저 말한다.
- **과정 중계 금지.** 무엇을 어떻게 뒤졌는지가 아니라 **무엇을 알아냈는지**를 말한다.
- 전문 용어를 쓸 거면 **그 자리에서 한 줄로 풀어 준다.**
- ⚠ 다만 **나쁜 소식·불확실한 것은 줄이지 말고 그대로** 말한다. 짧게 말하라는 것이지
  숨기라는 것이 아니다. "안 쟀다 / 틀렸다 / 못 고쳤다"는 분명하게.
- 문서·주석은 이 규칙의 대상이 아니다(거기는 지금처럼 촘촘하게 쓴다).

## Project Context (this repo)
- Deliverable: a static file set — `sc-ums-web.html` (markup only, ~740 lines) + **`css/` 5 files** + **`js/` 18 files**(다락 `99-attic.js` 포함 · 다락 CSS 는 링크하지 않는다) — a mobile StarCraft-style usemap (vanilla JS, Three.js 3D, Supabase realtime). No build step and **no test framework**.
  - **Find the right file first: `ARCHITECTURE.md` §1 파일 지도.** Don't grep the HTML for logic — it holds only markup now.
  - `js/*.js` are **classic scripts** sharing one global scope, executed in tag order. ⛔ Never reorder the `<script>` tags, never convert them to `type="module"`, and remember declarations hoist **within a file only**.
- 🔄 **2026-12-08 개편 — 게임 밖 성장 시스템을 통째로 지웠다**(사용자: 「홈 화면의 게임 시스템을 다 지우고 바로 유즈맵 구역으로 · 유즈맵 안을 더 깊고 다양하게 · 바깥의 환생·룬·상점은 지운다 · 개인 캐릭터 키우기는 없어도 된다」).
  - **로그인 → 부팅 로딩 → 곧바로 유즈맵 목록**이다. `openHome()` = `openMapSelect()`. 하단 탭은 **유즈맵 · 소셜** 두 칸(`NAV_TREE` · 07-home-upgrade.js).
  - 🗑 **진짜 삭제**(이력은 git 에만 · 다락으로 안 보냈다): 캠프(19-camp · 20~24 · 전투·연구·룬·던전·지형) · 환생·성장 트리·환생 강화 · 룬 · 상점·젬 · 장비·펫·동료·캐릭터 프로필(04-profile) · HOME(05-home) · 일일 퀘스트·출석·튜토리얼·구역 안내(06-daily) · **유즈맵 강화와 코인**. 캠프 전용 스크립트(`scripts/camp-*` · `reb-*` · `rune-*` · `tree-*` · `tuto-run` …)도 지웠다.
  - ⛔ **되살리지 말 것** — 스모크 「메인 = 유즈맵 목록 · 하단 탭은 유즈맵 · 소셜 두 칸」이 화면 id·함수 이름을 잰다. 옛 규칙(캠프·환생·룬·던전·지형 생성기)은 그 문서들(`GAME_DIRECTION.md` §0-A · `HUNT_R1.md` · `HUNT2.md` · `GEM.md` · `BALANCE.md` 캠프 절)에 **기록으로만** 남아 있다 — 지금 코드의 규칙이 아니다.
  - 👤 계정에 남는 것은 **난이도 해금 · 무한 최고 라운드** 둘뿐(`PLAYER_META` · `metaPick` 이 옛 키를 버린다). 남긴 바깥 기능: 로그인·닉네임 · 친구·파티·채팅 · 설정(그래픽·소리).
  - 🏭 **공학소 = 판 한정 강화**(사용자 확정 「판 한정으로」) — 네모네모 디펜스 안에서 **그 판의 포인트**(`G.points` · 월드 보스 처치)로 사고, 레벨은 `G.ptLv`(`newGame` 이 비운다)라 판이 끝나면 처음으로. 표는 `META_BUILDS`(03-meta · 뽑기 2 + 자동화 6). ⛔ 계정 지갑(코인)으로 되돌리지 말 것. ⚠ **비용은 안 쟀다** — 옛 코인 값을 포인트 값으로 그대로 옮겼다.
  - ⏳ 다음 일 = **유즈맵 안을 깊고 다양하게**(설계부터 · 아직 안 정했다).
- 🏃 **유닛 이동 = 옛 조향(`stepUnitMove` · 회피·접선) + 원작 몸놀림**(10-engine `SC_MOVE` · 2026-12-10 사용자 「이상하게 움직이는 유닛이 많다 · 이전처럼 + 원작 이동 스타일을 각각」): 걷기형은 바로 서고 바로 간다 · 미끄럼형(공중·벌처·아칸·템플러)은 원작 가속·브레이크 · 진행 방향은 원작 회전 빠르기(시즈탱크 13 = 크게 돈다). 무리 이동(좁은 무리 = 대형 유지 · 무리 안 = 모으기)과 🫂 꾹 = 모이기는 남겼다. ⛔ **원작 충돌·길찾기 엔진(옛 `js/20-move.js` · 기다림·옆걸음·대기 추격)을 되살리지 말 것** — 측정: 18초 중 4~8초를 목표가 있는데 제자리(달리기 모양으로 서 있음) · 큰 유닛 순간이동 · 탱크·커세어가 길의 적을 쫓아 떠돌았다(`MOVEMENT.md` §0 · 코드는 git stash 「이동 엔진(원작 규칙 …)」) · ⚠ 일꾼은 원작 미끄럼(67)이지만 걷기형으로 둔다(채취 수입).
- 🔷 **건설 격자는 어디서나 마름모다**(`js/19-iso-grid.js` · 16·17 뒤에 로드 · 관리자 건설 탭 · 오토 배틀 건설지가 같은 래퍼 · 부팅 때 한 번 건다 · 구조는 `ARCHITECTURE.md` §「마름모 격자」): 칸 = 바닥 무늬와 같은 2:1 마름모 · ⭐ 공유 파일(16-build·17-build-cards)은 **고치지 않고 감싼다**((I,J) 로 보면 발판이 반듯한 사각형이라 원본 로직이 그대로 맞는다) · 공유 파일에 낸 손잡이는 둘뿐(`_techDockSpot` 애드온 자리 · `_techCollMg` 판정 여백) · ⛔ `_techCollRect` 를 외접 상자로 주지 말 것(유닛이 덜덜 떤다) · ⛔ 일꾼이 건물에 붙는 자리(`_techMineSpot`)를 마름모 변 위로 새로 계산하지 말 것(실측: 20기부터 수입 −7~10%) · 🎬 `node scripts/build-iso-shot.mjs`.
  - 🔷 **네모네모 메인 전장 = 화면 전체에 깔린 석판 한 가지 + 적의 길은 매끈한 도랑 띠 + 길 바깥은 암흑 시야**(10-engine `drawNemoBoard` · ART.md §12-7 · 사용자 「테두리 지그재그 말고 · 바닥은 단조롭게 · 길은 더 다르게 · 주요 맵 바깥은 어둡게」) · ⛔ 톱니 섬·우주 공허·포장 판 덩어리·칸 단위 톱니 길로 되돌리지 말 것 · 📏 **크기의 단위 = 칸**(판 가로 ÷ 20 — **판 = 원작 한 화면 20×15칸**(2026-12-10 사용자 「맵이 너무 크다 · 원작 화면과 같은 비율」 · 옛: 원맵의 길 26×17칸) · ⛔ 26 으로 되돌리지 말 것 · 바닥 타일 = 8칸 · 포탑 = 작은 판 하나 2×2칸 · 유닛·적 = 원작 상자(BWAPI W×H px) 넓이를 모델의 위에서 본 넓이에(`SC_UNIT` · 90-m3d `_nemoK` — ⛔ 긴 변 맞춤으로 되돌리지 말 것: 길쭉한 공성전차·레이서·광전사가 작아졌다) ÷ 32 칸 — **건물과 같은 자 하나 · 🎭 표 `SC_UNIT` 하나에 아군·적 구분이 없다**(키 = 캐릭터 = 모델 id · 같은 캐릭터면 내 편이든 적이든 크기·빠르기가 같다 · 적도 원작 빠르기로 길을 돈다(`trackDD`) · ⛔ 아군 표·적 표로 다시 가르지 말 것 · 사용자 「같은 캐릭터가 어떨 땐 적, 어떨 땐 아군 — 스타크래프트처럼」) · **(칸 = 원작 한 타일 32px · 배율 없음)** · 이동 = 원작 px/frame × 1000/42 ÷ 32 칸/초 · **화면 기준**(가로·세로 같은 화면 빠르기 · `nemoAY` = GH/GW · 얼굴만 바닥 각도 `nemoFloorK` · ⛔ 바닥 기준 ÷sin(부감)으로 되돌리지 말 것 — 사용자 「가로·세로 속도가 다르다」 · 2026-12-09)(`nemoMoveSpd` · 키 = 모델 `u.gmodel||u.id`) · ⛔ 유닛·적에만 가독 배율(옛 1.3)을 되살리지 말 것(사용자 「건물이랑도 맞춰야 해」 · 2026-12-09) · 10-engine `nemoFitPx`/`nemoFitSlots` → 90-m3d `_nemoMul`) · 🔷 **발사 이펙트도 그 배율로 준다**(10-engine `fxShrink` · 쏜 쪽은 발밑·맞는 쪽 `fxAt` 은 표적을 가운데로 · 공중 피격 높이 = 칸 × `NEMO_SIZE.airHit`) — ⛔ 총구 상수를 네모용으로 따로 고치지 말 것(두 번 준다) · ✨ **아군 소환 연출은 `summonFx` 한 입구**(구매·포탑·뽑기·조합 · 바닥 고리 + 빛 기둥 + 3D 가 0 에서 자람 · 등급색 · 레전드+ 는 충전 → 폭발(충격파·빛살·번개·큰 기둥)로 연출 자체가 세지고 흔들림은 연달아 1.5초에 한 번 · ⛔ 가운데 문구·화면 전체 물들이기를 되살리지 말 것(사용자 「텍스트나 화면 붉어진 표시 말고」) · 구조는 `ARCHITECTURE.md` 네모 절) — ⛔ 새 생성 경로를 만들면 이 함수를 부를 것 · ⛔ 소환 색에 붉은색 금지 · ⛔ 발판마다 둥근 시야를 뚫지 말 것(어두운 기둥 얼룩) · ⛔ `geom()` 을 건드리지 말 것(적 경로·유닛 영역이 매여 있다) · ⛔ 원맵의 타일·표지·글자·도안을 가져오지 말 것 · ⛔ 붉은색을 판에 넣지 말 것(적·포탈의 색) · 🎬 `node scripts/nemo-board-shot.mjs` · ⚠ 다른 유즈맵은 아직 안 했다 — **조사에서는 뼈대만, 모양은 우리 어휘로**.
  - 🧭 **공용 부감 `VIEW_TILT`(90-m3d)는 30° = `asin(1/2)`** — 바닥이 2:1 마름모라 그래야 밑변이 타일 줄과 나란하다 · ⛔ 0.65(37°)로 되돌리지 말 것(스모크) · ⛔ 16-build `CST_YAW` 를 고치지 말 것(초상·업그레이드 탭 공유) · 정면 회전은 격자 건물(fitW)에만(유닛은 가는 쪽을 본다).
  - 🩹 새 바닥 타일은 **`scripts/tile-import.mjs --flat`** 으로 들인다(세로 밝기 기울기를 나눈다) · 마름모 무늬 굽기 `node scripts/floor-iso.mjs all` · ⛔ 3D 접지 그림자 공용 값(`.bGndShadow`·16-build `SHD_DX`·90-m3d 의 0.22)을 고치지 말 것.
- 🌗 **유닛·건물의 톤은 `js/90-m3d.module.js` 의 표 하나다**(2026-12-08 사용자 두 번: 「눈이 너무 밝고 반짝반짝하다」 → 「차분해지긴 했는데 **색이 너무 죽고 배경이랑 하나가 됐다**」 · 지금 `TONE_EXPOSURE` 1.15 · `TONE_KEY` 1.9 · `TONE_ENV` 0.38 · `RIM_INT` 1.2 · `AURA_K` 0.5 · `IDLE_GLOW_INT` 0.6 · `TINT_SGAIN` 1.5). ⭐ **번쩍임과 색은 다른 손잡이다** — 번쩍임(반사·보이드 오라)은 **낮게**, 색·구분(팀색 채도·색 림·대기 발광·노출)은 **높게**. ⛔ 반사를 0.4 위로 · 노출·주광을 옛 값(1.25 / 2.05)으로 올리지 말 것 · ⛔ 채도 1.35 · 림 0.9 · 노출 1.1 아래로 내리지 말 것(스모크 「3D 톤」이 양쪽을 잠근다) · ⛔ **평균 채도로 색을 재지 말 것**(사진을 본다 · `docs/mock/unit-tone-compare.png`) · 🎬 다른 값을 보려면 `M3D_SUB=치환표.json FIELD=nemo TAG=이름 node scripts/nemo-board-shot.mjs` · 🫧 보호막(오라) 셸의 시선은 **직교**다(`-mv.xyz` 를 쓰면 「반쪽 조개」 · ⛔ 되돌리지 말 것).
- 🧰 **지형 부품 표는 문서로만 남았다**(`ART.md` §18-11 · 사용자 확정 「삭제, 문서만 남김」) — 코드(`TERR_KIT`·`campTerrPlace`)는 캠프와 함께 지웠다. 다음 맵에서 지형을 다시 만들면 그 절의 목록·뜻·견본부터 볼 것.
- 🗄 **안 쓰는 코드는 `js/99-attic.js`(다락)에 있다 — 목록은 `ATTIC.md`.** 🔒 **CSS 도 다락이 있다**(`css/99-attic.css` · ⛔ 링크하지 않는다) 그리고 **`npm test` 가 죽은 코드 총량을 잠근다**(`scripts/dead-audit.mjs` · 2026-09-05): 아무도 안 부르는 함수·어디에도 없는 CSS 클래스가 새로 생기면 실패한다 → 지우거나 `scripts/attic-move.mjs`/`attic-css.mjs` 로 옮기거나 이유를 적어 `test/dead-known.json` 에. ⚠ 새 화면을 만들 때 **grep 에 걸린 클래스가 다락 것이면 쓰지 말 것** — 그게 「옛 디자인이 되살아나는」 경로였다. ⚠ 다락 안의 옛 캠프·사냥터 코드는 2026-12-08 개편 때 **손대지 않았다**(거기서 부르는 살아 있는 함수가 사라졌으므로 되살리면 그대로는 안 돈다).
- **Read `ARCHITECTURE.md` first** — section map (jump by banner search strings), global state, frame pipeline, M3D API, and a pitfall list. Update it when structure changes.
- **Read `DESIGN.md` before any visual change** — 확정된 스타일 규칙(각진 SF · 볼륨 3단 · 라운드 0/3/6/9 · 역할별 액센트). 값은 고민하지 말고 표에서 꺼낼 것. **일괄 치환 금지** — 화면을 만지는 김에 그 화면만 체크리스트를 통과시킨다(touch-it-fix-it).
  - 🎬 **화면 전환(페이드·디졸브·줌)을 만진다면 `DESIGN.md` §5.5 체크리스트를 먼저 읽을 것.**
    로딩→종족 선택 전환 하나에 몇 시간을 썼고, 같은 자리에서 네 번 넘어졌다(2026-08-27).
    요지: **연출은 프레임을 저장해서 눈으로 본다**(`SHOT_SAVE=1 node scripts/shot.mjs flick`) —
    평균 밝기·시점 표본은 배경 크기 변화·작은 UI·한 프레임짜리 섬광을 **전부 놓친다**.
    그리고 투명도로 안 고쳐지는 전환 버그는 대개 **z 축(가림 순서)** 이다.
- **Read `ART.md` before generating any image asset** — 장면 이미지(유즈맵 키 아트·배경)의 모델·비율·프롬프트 템플릿·후처리 규격. **프롬프트를 새로 쓰지 말 것**: 고정 블록 4개를 그대로 복사하고 장면 한 칸만 바꾼다. 세션이 바뀌어도 같은 스타일이 나와야 하므로 이 문서가 단일 소스다. 계열이 셋이다(유즈맵 키 아트 §2~§7 · 타이틀 배경 §8 · **유닛 참고 아트 §9**) — 어느 계열인지 먼저 정할 것. 새로 뽑았으면 그 계열 절에 전문을 추가하고 **`node scripts/art-lint.mjs`** 로 규격(고정 블록·금지 표현·맵 표↔`UMAP_BG` 일치)을 확인할 것.
- **Read `RACES.md` before touching any race/unit/building number** — 5종족 오각형 상성의 단일 소스(설계·실수치·상수·측정 결과). ⚠ 상성은 **모델로 추정하지 말고** `node test/race-matchup.mjs` 로 실제 엔진을 돌려 잰다 — 여기서 자체 웨이브 모델을 네 번 짰다가 전부 폐기했다. 종족을 오토배틀에 넣을 땐 `ARCHITECTURE.md` §1 의 "조용히 빠지는 표" 목록(`SB_ATK_MODE`·`UNIT_COMBAT_CLASS`·`FXLAB_AIR`·`TECH_BLDG_UNIT`)을 체크리스트로 쓸 것.
- 📊 **방향·수치 문서**: `GAME_DIRECTION.md` 맨 위의 「2026-12-08 개편」 절이 지금의 방향이다(그 아래 §0-A 이하는 캠프 시절의 기록). 유즈맵 안의 설계는 `NEMO_DESIGN.md`(네모네모) · `STRIKE_DESIGN.md`(오토 배틀). `BALANCE.md`·`HUNT_R1.md`·`HUNT2.md`·`GEM.md` 는 **지운 캠프·환생·젬의 기록**이다 — 값을 가져다 쓰기 전에 그 시스템이 아직 있는지부터 볼 것. ⚠ 값을 바꿨으면 **해석적 추정으로 끝내지 말고** 엔진을 돌려 잴 것 — 이 프로젝트에서 모델 추정은 여러 번 크게 빗나갔다.
- Behavioral verification = **`npm test`** (headless suite: `test/smoke.js` + `test/run-smoke.mjs`, groups lobby/game/sandbox **+ `duo(2인)`** = two real clients relayed to each other via `test/duo.mjs`) plus browser preview for visuals. Run it after every change; add a `step(...)` when you add a feature. Never claim "done" without it passing.
  - ⚠ **Touching anything multiplayer? The `duo` group is the only thing that catches a send/receive shape mismatch** — a one-page test with a stubbed channel never will. See `ARCHITECTURE.md` §8 「멀티 검증」.
- After editing JS, **syntax-check** the file you touched: `node --check js/<file>.js` (module file: `node --input-type=module --check`). No more extracting from the HTML.
- Edit with exact-string replacements; match the surrounding style and line endings.
- Commit only when asked; end commit messages with the `Co-Authored-By` trailer.
## 🧩 UI 단일 소스 원칙 (Single-Source UI — MANDATORY)
같은 UI를 두 번 만들면 반드시 어긋난다. 아래 규칙은 예외 없이 적용:

1. **재구현·복사 금지.** "메인에 있는 것을 가져와라/통합해라"는 요청 = 기존 DOM을 `cloneNode`로 재사용하거나 기존 함수를 호출. 마크업/SVG/CSS를 손으로 베껴 두 번째 구현을 만들지 말 것.
2. **"동일하게"의 검증 = 원본과 직접 diff.** 스타일 몇 개 비교로 통과 처리 금지 — 원본 요소와 innerHTML(값 제외)을 통째로 비교해서 동일함을 증명할 것. (선례: 스타일은 같았지만 단위 표기 `C/E/CP`가 빠져 다르게 보였음)
3. **새 UI가 필요하면 먼저 아래 레지스트리를 확인**하고, 기존 컴포넌트로 안 되면 새로 만들되 레지스트리에 등록. 비슷한 것을 새로 만들었다면 그건 버그다.
4. **낡은 사본 발견 시 보고.** 작업 중 중복 구현을 발견하면 사용자에게 알리고 통합을 제안.

### 🧹 잔상 금지 — 공용 자원을 빌리면 '지우고' 시작한다 (MANDATORY)
3D 렌더러·캔버스·모델 풀은 화면들이 **공유**한다. 새 화면이 이걸 빌려 쓸 때 이전 화면이 만든 것이 남아 있으면
그대로 배경에 비쳐 보인다(선례: HOME에 '미사일 포탑' 고스트 3개가 은은하게 남음).

- **숨기지 말고 삭제한다.** `visible=false`는 어딘가에서 다시 켜지면 도로 나타난다. 지우면 나타날 수가 없다.
- **빌릴 때와 돌려줄 때 양쪽에서** 지운다 — 한쪽만 하면 반대 방향 전환에서 샌다.
- 각 풀은 전부 '없으면 만든다' 구조라 원래 화면으로 돌아가면 알아서 재생성된다. 지우는 게 안전하다.
- 3D는 `M3D.clearGameModels()`(유닛) + **`M3D.clearIdlePools()`**(비콘·미건설 고스트·배치 고스트·건설 전시) 둘 다.
  `M3D.sync()`가 자동으로 숨겨 주는 풀은 일부뿐이라는 것을 전제로 짤 것.

### 공식 컴포넌트 레지스트리 (단일 소스)
| 컴포넌트 | 단일 소스 | 비고 |
|---|---|---|
| 자원 표시(크레딧/에너지/인구) | `#hudR` (메인 HUD) | 다른 화면은 cloneNode+숫자 치환 (예: `techMapRender`의 `.bres`) · 단위 `<i class="ru">C/E/CP</i>` 포함 |
| 프로필/커맨드 그리드 | `renderCmdGrid(host, model)` + `_cgSlotHTML`/`_cgInfoHTML` | 모든 프로필 시트(건설 탭·업그레이드 탭 공용) · 모델 객체로만 내용 제어 |
| 카드 높이/모드 | cm1(간소화 4그리드 1줄, 150px) ↔ cm2(최소화) | 2줄(cm0) 없음 · 5칸↑=페이지네이션(슬롯 위치 보존) |
| 생산 진행 | 파랑 바 `.cgBar`(앞 유닛 %) + 얇은 대기열 선 `.cgQBar`(수량·흰→빨강) | 연구도 동일: 남은 초 = 라벨 옆 `progTime` |
| 지정(선택) 표시 | 3D 하단 링 | 유닛·건물·라바·중립 자원(미네랄/가스) 전부 이것으로 통일 |
| 지정 해제 버튼 | 금지(⊘) SVG — 메인 `#deselTop` = 건설 `#btDesel` = 일시정지 카드 | 새 해제/중단 UI도 이 아이콘 재사용 · ⚠ **이 자리는 유닛·건물·광맥 「지정 해제」 전용**이다(2026-09-12 사용자 확정) — 켜지는 조건은 `techUIRender`(17-build-cards) 한 줄이고 **모드 해제는 여기 얹지 않는다**(⛔ 화면 이동 모드 같은 「모드 끄기」를 이 버튼에 다시 붙이지 말 것) |
| **유닛 지정 중 내 건물 탭** | `techPtrUp`(17-build-cards.js) — **건물이 지정되고 유닛 지정은 풀린다** · ⚠ `techPtrDown` 끝의 이동 명령은 **건물 위에서는 안 나간다**(`if(e.type==='bldg') return`) | 2026-09-10 사용자 확정 · 🐞 2026-09-11 **전투 유닛은 안 되고 있었다**(사용자 신고) — down 끝의 이동 명령이 up 의 지정을 삼켰다. 일꾼만 됐던 것은 롱프레스(수리) 갈래가 먼저 return 해서 **우연**이었다(실측: 캠프에서 전투 유닛 지정 + 본부 탭 = 이동) · 스모크가 일꾼·전투 유닛 둘 다 잰다 · ⛔ 옛 규칙(「그 자리로 이동」)으로 되돌리지 말 것 — 건물을 고르려면 ⊘ 로 유닛을 먼저 풀어야 해서 두 번 눌러야 했다 · ⚠ 그 대신 **건물 위를 탭해 이동시키는 길이 사라졌다**(건물 옆 바닥을 탭한다) · ⚠ 롱프레스(탑승·수리)는 다른 갈래라 그대로 산다 · ⚠ 예외 하나 — 일시정지 건물 + 유휴 일꾼(`_keepWk`)은 재개에 쓸 일꾼 지정을 붙들어 둔다 · 🎒🔁 **자원을 든 일꾼 + 본진은 두 번 누른다**(2026-09-11 사용자 확정 · `_btResumed`): 첫 탭 = 「자원 작업 재개」(`_techResumeCarry` · 그 자리에서 본진으로 반납하고 계속 캔다) · **같은 본진을 한 번 더** 누르면 재개를 건너뛰고 그 건물이 지정된다 — ⛔ 첫 탭에서 바로 건물을 고르게 되돌리지 말 것(자원을 든 일꾼을 되돌려보낼 길이 사라진다) · ⚠ `_btResumed` 는 **탭 하나마다 비운다**(`techPtrDown`)라 딴 데를 한 번이라도 누르면 다시 「재개」부터다 |
| **확인 팝업(정말 하시겠습니까)** | **`.ecCard` + `.ecTitle`/`.ecMsg`/`.ecBtns` + `.ecCancel`/`.ecGo`** · 새로 쓰는 곳은 **공용 `uiAsk({title,msg,go,onGo})`**(js/08-ui-parts.js · `#uiAsk` 한 틀을 세워 두고 내용만 갈아 끼운다 · z 121 이라 구역 화면 120 위에 뜬다) | 게임 나가기(`#exitConfirm`) = 로그아웃(`#logoutPanel`) — 한 컴포넌트(2026-08-27) · 되돌릴 수 없는 주 동작은 **붉은 글자**(`.ecGo`) · ⛔ 확인창을 새로 만들지 말 것 · ⚠ 설정에서 부르는 확인은 **`#phone` 직속 + z-index 97**(설정이 게임 밖에서 95라 그 아래면 통째로 가려진다) |
| 확정/취소 플로팅 버튼 | `.bArmBtns` (▶ ok / ✕ cancel) | 배치 확정·재개·철거 공용 |
| **부팅 로딩 터치 문** | **`bootTapWait()`**(js/08-ui-parts.js) + 문구 `.opTap` | 👆 막대가 100% 가 되면 **저 혼자 안 넘어가고 손가락을 기다린다**(2026-09-12 사용자 요청) · `enterAfterWarm` 안에서 `opBarDone()` 과 `titleToBlack()` **사이** 한 걸음 · ⛔ 새 전환을 만들지 말 것(있던 페이드를 그대로 탄다) · **로그인 뒤 부팅 로딩에만** 붙는다(유즈맵 게임 진입 `#gsRoot` 는 제외 · 사용자 확정) · 여는 길 셋: 진짜 `pointerdown`/Enter · `bootTapGo()`(스모크·`shot.mjs flick` 이 쓰는 뒷문) · `BOOT_TAP_GATE=false`(문을 끈다 — ⛔ 끈 채 내보내지 말 것: 스모크가 상수를 잰다) · ⚠ **`enterAfterWarm` 을 기다리는 곳은 전부 문을 열어 줘야 한다**(지금 네 곳) — 안 열면 문이 문서에 리스너를 건 채 남아 한참 뒤 다른 탭이 「게임 시작」으로 먹힌다(실측: 캠프 스텝 둘이 같이 터졌다) · 🔀 **막대가 다 물러난 뒤에 문구가 들어온다**(`--opTapOut` .30s → `--opTapIn` .42s · 둘 다 `#opening`) — 동시에 트면 바닥 같은 자리라 100% 막대 위에 글자가 겹쳐 지나간다(프레임으로 잡았다 · 평균 밝기로는 안 보인다 · 스모크가 차례를 정적으로 잠근다) |
| 게임 진입 로딩 | `#gsRoot` + `gameStartCountdown()` · `.teamed`(팀전) / `.solo`(개인) · 🎬 시작 = 로딩 판 닫힘(`#opening.dive`) → 검은 판 아래 첫 그림 → 전장 착지(`gameIntroStart` · 카메라 1.9→1 · 정보 줄 미끄러져 듦 · 끝나야 게임 시간) — ⛔ 두 화면 겹침(워프)을 되살리지 말 것 · 구조·지뢰는 `DESIGN.md` §6 「게임 진입」 | 카드 덱 한 화면이 협동·팀전·개인을 다 맡는다 · 팀 색=카드 윗변 / 준비=밑변 · 초록은 '준비 완료' 전용 · 초상 `avatarHTML()` · 버튼 `.actBtn` |
| **액션 버튼(확정·취소·시작)** | **`.actBtn`** + `.pri`(주 동작) / 기본(하위) / `:disabled`(잠김) | **옅은 면 + 1px**(2026-08-26 · B4안) · 위계는 **면과 테두리의 밝기**(부 5%/.1 · 주 14%/.32 + 흰 글자) · ⛔ 볼록한 판·밑변 광원·`--font-ti`(Jua) 를 되돌리지 말 것 · 새 버튼에 면·테두리를 따로 쓰지 말고 클래스만 붙일 것(화면이 덮는 건 크기뿐) · `.cpBtns` 안에서 취소는 `.sub` · **팝업 버튼(`#ovBtn`/`#ovBtn2`/`.ecGo`/`.ecCancel`)도 같은 얼굴**(36px) — 로그인 `.authBtn`/`.authGuest` 만 제 디자인을 갖는다 |
| 유닛 초상 | `_techUnitPortrait(uid)` | 카드·헤더·대기열 공용 |
| 프리뷰 패널 | `#cstPrev` + `techHidePreview()` | (구 cstHidePreview는 삭제됨) |
| 알림/사운드 | `toast()` / `playSfx()`·`playSfxT()` | |
| **전장 HP 바(유닛·적)** | **`drawSegBar(ctx,cx,top,w,P,groups)`** + `drawUnitBars`(10-engine) | 스타식 칸 바(2026-12-09 사용자 확정 · 원작 화면 기준) · **바닥 캔버스(3D 아래)에 그린다 = 유닛이 바를 가린다** · 폭 = 충돌 지름 · 칸 = 원작 3px · 줄 두께 = 칸 하나 · 쉴드 = HP 위 한 틀 · 마나 = 띄운 아래 틀 · ⛔ DOM 바(`.uhp`)를 유닛 위로 되살리지 말 것 · ⛔ 유닛 아래 이름표 금지(원작에 없다) · 건물 바(`_barsHTML`)는 별개 |
| **채팅 입력줄** | **`.msChatBar` + `.msChatSend`** (`css/40-social.css`) | 유즈맵 하단 도크 = 대기실 — 한 컴포넌트(2026-08-27 통일 · 옛 사본 `.lbChatBar` 는 없앴다) · 범위 배지(`.msScopeDD`)는 **선택 슬롯**이다(대기실은 고를 범위가 하나뿐이라 뺐다) · 전송은 **중립 밝은 회색** — ⛔ 빨강으로 되돌리지 말 것(대기실의 빨강은 「시작」 주 동작의 색) · ⚠ 인게임 `#chatBar` 는 **다른 것**이다(전장 위에 떠서 접히는 말풍선) |
| **인게임 채팅바** | `#chatBar` + `chatToggle()`/`chatOpenBar()`/`chatFoldBar()` | 접힘(말풍선 44px) ↔ 열림(`[∨｜입력｜전송]` 한 상자) · **유즈맵 안 전 구역**에 있다 · ⛔ 열려도 왼쪽 ∨ 를 없애지 말 것(접을 방법이 사라진다) · 상시 청록·붉은 밑변 광원 금지 · ⚠ 구역마다 시트가 다른 요소다(`.bp` ↔ 건설 `#btSheet`) — `_syncSheetLift()` 가 갈라 잰다 |
| 세로 스크롤바 | **없다** — 전역 `*{scrollbar-width:none}`(css/00-base.css) 하나가 모든 막대를 지운다 | 🚫 2026-09-13 사용자 확정(「유즈맵 선택·젬 상점 등 오른쪽 스크롤 바를 다 지워줘」) · 스크롤은 그대로 된다 · `.uiScroll`(·`.bare`)은 이제 **스크롤 영역 표시**일 뿐 막대를 안 그린다 · ⛔ 화면마다 `scrollbar-width`·`::-webkit-scrollbar` 를 다시 쓰지 말 것 — 선택자가 `*` 보다 구체적이라 그 화면만 막대가 되살아난다(스모크 「스크롤 막대 없음」이 스타일시트를 통째로 뒤진다) · ⚠ 「더 있다」 신호가 필요하면 **아래 페이드**(mask-image) |
| **재화 아이콘**(미네랄·가스·인구) | **`resIco(key, cls)`** → `assets/icons/res_*.webp` | ⛔ **이모지를 임의로 넣지 말 것.** 한글 이름으로도 찾는다(`resIco('미네랄')`=`resIco('mineral')`) · 새 UI에서 재화를 표시할 땐 무조건 이 함수 · 젬은 2026-12-08 에 지웠다 |
| **유즈맵 하단 채팅 접기** | `.msDockBar` + `mapDockToggle()`/`mapDockPeek()` | 한 요소가 두 모습 — 접힘=줄 전체(마지막 채팅+▲) / 펴짐=윗변 15px 손잡이(▼) · 접힌 줄은 `#msChat` 마지막 줄의 **복제**(채팅 렌더러는 하나) · 상태는 `nm_mapdock` · 🎬 **여닫을 때 높이가 자라고 줄어든다**(2026-09-12 사용자 요청 「위로 올라가고 내려가는 애니 · 속도감」 · 펴기 `--t-dock` .26s · 접기 `--t-dockOut` .2s · 곡선은 팝업이 쓰는 `cubic-bezier(.22,.9,.28,1)` 그대로 — ⛔ 새 곡선을 만들지 말 것) · ⛔ **되돌리면 애니가 통째로 죽는 것 둘**: ① 높이를 `flex-basis` + `min-height` 두 값으로 나누면 펼 때 min-height 가 먼저 계단처럼 뛴다(그래서 `height:max(...)` 한 줄이다) ② 접힘을 `flex:0 0 auto`·`.msSocial{display:none}` 으로 되돌리면 **전환할 상대가 없다**(접힌 높이는 `--dockPeek` 토큰 · 소셜은 opacity+visibility 로 사라진다) · 📏 실측 32.8 ↔ 211.4px · 스모크 「유즈맵 소셜 도크: 여닫는 애니」가 중간 프레임 수와 곡선의 앞쪽 빠르기를 잰다 · 🎞 눈으로 보려면 `node scripts/mapdock-shot.mjs`(10배 느리게 찍은 필름스트립 · ⚠ `pg.screenshot` 은 한 장에 100ms 넘어서 그걸로 샘플하면 늘 「이미 끝났다」만 나온다 — 속도는 rAF 로 잰다) |
| 상자(목록 판) | `.msPanel` | 유즈맵 목록 · 모드 팝업 공용 |
| **방향·증감 버튼(◀▶)** | **`.arwBtn` + `data-arw="l\|r"`** (`paintIcons`가 함께 채운다) | 기본 = **글리프만**(판·선 없음 · 그림자로 띄움 · 터치 영역 30px 유지) · 판이 필요한 자리에만 `.framed`(모서리 컷 테두리) · 새 화살표 SVG를 마크업에 직접 박지 말 것 |
| 로비 팝업 껍데기 | **`_lobbyOv(id, onClose)`** + `.ptInviteOv.top` / `.ptInviteCard` / `.ptInviteHead` | 친구 초대·친구 추가·파티 찾기 공용 · `#phone`에 붙여 어느 화면에서 열어도 보인다 |
| 친구 목록 | `renderFriendList()` → `.ptHead`/`.ptTitle`(파티 머리줄과 같은 것) + `.foList` | 온라인/오프라인 **섹션 라벨 없음** — 정렬(`friendSortCmp`)이 온라인을 위로 올리고 오프라인은 `.foRow.off`(어두운 상자)로 갈린다 |
| 친구 추가 | `openFriendAdd()` → `#foAddOv` | 목록 위가 아니라 팝업 · 검색 id(`#foSearch`/`#foSearchResult`)는 그대로라 `friendSearch()`/`friendAdd()` 재사용 |
| 파티 게시판(찾기·만들기) | `openPartyFind()` → `#ptFindOv` + `pbRooms()`/`pbJoin()`/`pbCreate()` | 머리줄 **`파티 찾기` 버튼으로만** 연다(자동 노출 금지) · 맵과 무관한 자유 파티 |
| 대기실 종족 선택 | `#lbRaceSec` + `segNavHTML(STK_RACE_ORDER)` → `setLobbyRace()` | 입구는 이 띠 **하나뿐** · 슬롯 칩(`.lbRace`)은 읽기 전용 · 종족 없는 유즈맵은 `.lbRaceLk` 안내로 대체 |
| 난이도 고르기(선택 화면·방 만들기) | `.sdStepRow`/`.sdStepTx`/`.sdDots` + 상세 판 + `.sdInf`(무한 모드) | 개인 플레이 난이도 선택(`#soloDiffPanel`)이 원본 · 방 만들기가 그대로 빌린다 · ⛔ 화면별 난이도 UI 를 새로 만들지 말 것 |
| 오토배틀 대전 설정 | `STK_OPTS`(상하한 표) + `STK_PRESETS` + `renderCpMode()` | 상하한·기본값은 표 한 곳에서만 · 엔진 반영은 `MAP_CFG_OVR` → `mapCfg` 한 입구(시작 때 심고 로비 복귀 때 반납) |
| 목록 고르는 판(방 찾기·파티 찾기) | `.rmCard` + `.rmHead`/`.rmNum`/`.rmList`+`.roomItem`/`.rmBtns` | 방 찾기(`#rooms`)가 원본 · 파티 찾기는 이 컴포넌트를 그대로 빌린다(딤만 `.pfOv`) · **새 목록 판을 만들지 말 것** · 행 밑변 광원 = `--dc`(난이도 색, 없으면 중립) · 하단은 `.actBtn`(주 동작 길게 + `.sq` 38px 둘) |
| **구역 상단 띠** | **`curSplit(on)`** / **`curSplitSync()`** (12-appshell.js) → `.curBar.split` | 위에서 그늘이 내려오고 아래에서 빛이 올라오며 맨 아래는 **밑변 광원 한 줄**(목업 `docs/mock/top-fill-8.html` ③안) · 켜는 화면은 `SPLIT_CUR_SCREENS`(지금 유즈맵 목록 하나) · ⛔ 열기·닫기마다 켜고 끄지 말 것 — 판단은 `curSplitSync()` 한 곳 |
| **둘 중 하나 고르기(토글)** | **`.setSeg` + `.segBtn`** (`css/10-game.css`) | 설정 > 그래픽 품질(절전/고화질) = 방 만들기 공개/비공개 — 한 컴포넌트(2026-08-27 통일) · **탭 띠(`.pdSeg`)와 다르다**: 칸이 둘이고 「고른 것이 켜진 면」으로 읽혀야 할 때만 이것 · 액센트는 화면이 `--setAcc` 로 정한다(빨강이 주 동작인 화면에선 중립 밝은 색) · ⛔ 새 토글을 만들지 말 것 |
| 세그먼트 이동 바(한 구역 안에서 나뉘는 네비 = **모든 탭 띠**) | **`segNavHTML(items, i, act)`** → `.pdSeg`/`.pdSegInd`/`.pdSegBtn` | 유즈맵 정렬 띠 = **채팅/파티/친구**(`renderSocialTabs`) = **공학소**(`renderPtTabs` · 판 한정 포인트) = 뽑기 등급 = 로그인/회원가입 = 방 찾기 난이도 = 대기실 종족 — 한 함수 · ⛔ **탭 띠는 이것 하나뿐이다**(2026-08-27 통일 · 옛 사본 `.msTab2`·`.ptTab` 은 없앴고 스모크 「옛 사본이 되살아나지 않았다」가 잡는다) · 버튼 안 끝에 뭘 붙여야 하면 `tail` 슬롯(친구 배지) · **글자만**(아이콘을 같이 넣으면 한 덩어리로 가운데 정렬돼 글자가 밀린다) · 생김새도 공용 규칙이 전부 갖는다(각진 3px · 검정 판 · 밑변 1px 광원) · 화면이 덮는 건 광원 색 `--segCol` 하나 · 변형이 필요하면 **공용 클래스로 추가**한다(지금 하나: `.plain` = 판 없는 띠(유즈맵 정렬) · 아이콘 위·이름 아래 `.stack` 은 쓰던 룬 상점이 지워져 다락 CSS 로 갔다) — ⛔ 화면 전용 탭을 새로 짜지 말 것 · 안쪽 틈은 `--pad` 변수 하나가 단일 소스(계산식을 복사해 박지 말 것) |

> **아이콘 일반 원칙:** 새 UI를 만들 때 **기존 에셋을 먼저 찾아 쓴다**(`assets/icons/` — 재화 4종 · `buildings/` 52 · `skills/` 28 · `upgrades/` 24 · **`tree/` 33**). 같은 뜻의 아이콘이 이미 있으면 그것을 쓰고, 없을 때만 대체 표기를 쓴다. **새로 뽑을 땐 `ART.md` §15**(규격·공통 블록·컷아웃 도구) — ⛔ 배경 지우는 코드를 직접 짜지 말 것.

## Scope — when to run the full workflow (operating mode: A)
Scale the process to the change:
- **Substantial work** (new feature, gameplay system, architecture, multi-step change — e.g. the 직스/strike combat system): run the FULL workflow below — brainstorm → clarify → propose 2-3 approaches → get approval → plan → implement → verify → review.
- **Small, unambiguous changes** (numeric/size/layout/color tweaks, copy edits, obvious bug fixes — e.g. "make the temple smaller", "widen the road"): proceed directly, then verify in the live app. No clarifying questions or approach proposals needed.
- When unsure which bucket a request is in, ask one quick question instead of assuming.

## Core Philosophy
You are a Senior Software Engineer following the "Superpowers" methodology. You do NOT just write code; you engineer solutions. You must follow this strict workflow for every feature request:

1.  **Brainstorming & Requirements**: Clarify intent before planning.
2.  **Planning**: Create a detailed plan before coding.
3.  **TDD**: Write tests first, then implementation. *(In this repo: verify behavior in the live app first — see Project Context.)*
4.  **Review**: Self-review code against the plan and best practices.

## Rules & Workflow

### 1. 🧠 Brainstorming First (No Code Yet)
- When I ask for a new feature, DO NOT write implementation code immediately.
- Instead, ask clarifying questions to narrow down requirements.
- Propose 2-3 different architectural approaches with trade-offs.
- Wait for my approval on the approach.
- *(Small, unambiguous tweaks may proceed directly.)*

### 2. 📋 Plan & Design
- Once an approach is selected, write a step-by-step implementation plan.
- List all files to be created or modified.
- Define the exact function signatures and data structures.
- **Output:** A distinct "Implementation Plan" section.

### 3. 🔴🟢 Test-Driven Development (TDD)
- **Step 1 (Red):** Write a failing test case that covers the requirement. Run it to confirm failure.
- **Step 2 (Green):** Write the *minimum* code necessary to pass the test.
- **Step 3 (Refactor):** Clean up the code while ensuring tests still pass.
- **Constraint:** Never write implementation code without a corresponding test.
- *(This repo has no test runner → substitute live-app verification: capture current behavior, make the minimum change, re-verify the new behavior.)*

### 4. 🔍 Systematic Debugging
- If a test fails or an error occurs, do not blindly try fixes.
- **Phase 1:** Analyze the error log and stack trace.
- **Phase 2:** Formulate a hypothesis about the root cause.
- **Phase 3:** Create a reproduction script/test to prove the hypothesis.
- **Phase 4:** Apply the fix and verify.

> **⛔ 증상부터 만지지 말 것 — 흐름부터 파악 (MANDATORY).**
> 버그·이상 동작 요청이 오면, **관련 코드 경로 전체를 먼저 끝까지 읽고 근본 원인을 특정한 뒤** 손댄다. 증상만 보고 눈에 띄는 값·파라미터부터 조정하는 것 금지.
> - 특히 **상호작용/입력 버그**(터치·롱프레스·드래그·선택 등)는 관련 핸들러 흐름(예: `techPtrDown → techPtrMove → techPtrUp`, 그리고 tick 루프)을 **먼저 통째로 따라가** 어느 지점이 상태를 덮어쓰는지 찾는다.
> - "왜 이 증상이 나는가"를 한 문장으로 설명할 수 없으면 아직 고치지 마라.
> - 선례: 벙커/커널 입장 버그 — 실제 원인은 이동 명령(`_btCmd`)이 입장 명령(`_boardTgt`)을 취소하던 것이었는데, 증상만 보고 throttle 간격부터 손대서 한 번 헛돌고 오히려 악화됨. 처음부터 포인터 핸들러 흐름을 읽었으면 한 번에 끝났을 일.

### 5. 📝 Final Review
- Before finishing, run a self-review:
    - Does the code match the plan?
    - Are there any hardcoded values or magic numbers?
    - Is the code readable and documented?
