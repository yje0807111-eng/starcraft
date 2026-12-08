// ═══ 🔷 건설 격자 공용 부품 (2026-12-08 · js/19-camp.js 에서 떼어 냈다) ═══
//   건설 칸을 마름모로 만드는 래퍼 + 건물·유닛 각도 훅(m3dBuildView/m3dUnitShadow) + 바닥 원점.
//   관리자 건설 탭 · 오토 배틀 건설지 · 캠프가 **같은 것**을 쓴다 — 캠프를 지우는 개편(2026-12-08 사용자:
//   「홈 화면의 게임 시스템을 다 지우고 바로 유즈맵으로」)에서 살아남아야 해서 따로 뺐다.
//   ⚠ 이름의 `camp` 접두사는 옛 자리의 흔적이다(일괄 치환 금지 — 스모크·문서가 그 이름으로 잰다).
//   ⚠ 16-build · 17-build-cards **뒤에** 실려야 한다(그 함수들을 감싼다).
// 🔷 **마름모 격자의 원점 = 타일 바닥의 원점**(2026-12-07 · 아래 「🔷 마름모 격자」).
//   바닥 그림이 (x 0 · y CAMP_ISO_TOP)에서 깔리기 시작하므로, 격자도 거기서 세면 위상을 따로 맞출 일이 없다.
//   ⛔ 둘을 따로 두지 말 것 — 하나만 바꾸면 칸과 무늬가 통째로 어긋난다.
const CAMP_ISO_TOP = -0.80;
const CAMP_ISO_TILE = 8;   // 타일 한 장 = 가로 여덟 칸(큰 판 = 4×4칸 · 작은 판 = 2×2칸)
// 🌑 **유닛 발밑 그림자 — 캠프에서만 진하게, 왼쪽 아래로**(2026-12-07 · 90-m3d `syncBuild` 의 훅).
//   공용 그림자(0.22 · 몸통 바로 밑)는 유닛에 통째로 가려져, 중간 톤 타일 위에서 유닛이 떠 있었다.
//   방향은 건물·광맥의 DOM 그림자와 같다(광원 오른쪽 위 → 그림자 왼쪽 아래 · 16-build SHD_DX<0).
//   ⛔ 3D 쪽 상수를 올리지 말 것 — 메인 전장(M3D.sync)·초상이 같이 쓴다.
//   🔷 2026-12-08: **건설 맵 전체**(캠프 · 관리자 건설 탭 · 오토 배틀 건설지)가 같은 값이다 — 셋 다 중간 톤 마름모 타일 위다.
//     (이 훅을 읽는 곳은 `syncBuild` 하나이고, 그것을 부르는 곳도 건설 맵 하나다 · 14-input-fx)
const CAMP_UNIT_SHD = { k:1.9, dx:0.26, dz:0.16 };   // k = 농도 배수 · dx·dz = 그림자 반지름 대비 밀기
function m3dUnitShadow(){ return CAMP_UNIT_SHD; }
// 🧭 **건물 각도 — 바닥 타일에 앉힌다**(2026-12-07 사용자: 「건물 각도를 바닥에 붙어 있는 것처럼」 · 90-m3d `syncBuild` 의 훅).
//   바닥은 2:1 마름모(부감 30° · 격자 45°)인데 건물은 공용 값(부감 0.65 = 37° · 정면 `CST_YAW` −30°)이라
//   밑변이 타일 줄과 **어긋나**(19°/46° ↔ 타일 ±26.6°) 바닥 위에 비스듬히 얹힌 것처럼 보였다.
//   → 부감 = asin(1/2) · 정면 = −45°(건물별 보정 f 는 그대로 얹힌다 — 0·π 라 격자에 남는다).
//   ⛔ 16-build `CST_YAW` 를 고치지 말 것(초상·업그레이드 탭 공유) · 🔷 2026-12-08: **공용 부감 `VIEW_TILT` 도 30° 가 됐다**(사용자: 「다 맞춰줘」 — 전장(sync)은 이 훅을 안 지나 37° 로 남아 있었다). 이제 tilt 는 공용 값과 같은 수이고 이 훅이 실제로 바꾸는 것은 **정면(yaw)** 뿐이다.
//   🔷 2026-12-08: **건설 맵 전체**가 이 각도다(사용자: 「다른 구역의 맵들도 다 이 방식으로」) — 관리자 건설 탭·오토 배틀 건설지도 마름모 칸이다.
//   ⚠ 스웜 건물은 정면을 안 돌린다(유기체라 변이 없고 `CST_YAW` 도 안 탄다) · 🚶 **유닛도 같은 부감**이다(사용자: 「유닛도 건물이랑 같은 각도로」) — 정면은 안 건드린다(유닛은 가는 쪽을 본다).
const CAMP_BLD_VIEW = { tilt:Math.asin(0.5), yaw:function(face, id){
  return (String(id).indexOf('cb_swarm_') === 0) ? face : face + (-Math.PI / 4 - (typeof CST_YAW !== 'undefined' ? CST_YAW : -0.52)); } };
function m3dBuildView(){ return CAMP_BLD_VIEW; }

// ── 🔷 마름모 격자 — 배치 칸을 바닥 무늬에 맞춘다(2026-12-07 사용자 요청) ─────────────
//   바닥은 2:1 마름모 타일이고 건물도 그 각도로 앉는다(m3dBuildView). 그런데 배치 칸만 화면에 반듯한
//   정사각이라, 건물은 마름모로 서 있는데 「차지하는 칸」은 네모였다. 칸을 마름모로 바꾼다.
//   📐 칸 = 화면에서 가로 cw · 세로 cw/2 인 마름모. 꼭짓점 (I,J) 의 자리:
//        x = (I − J)·cw/2        y = CAMP_ISO_TOP + (I + J)·ch/4
//      건물은 발판의 **가로 칸 수 n 그대로 n×n** 을 차지한다 — 화면 폭이 n·cw 로 같아서 3D 크기(fitW)가 안 바뀐다.
//   ⭐ **(I,J) 로 보면 발판이 다시 반듯한 사각형이다.** 그래서 공유 코드(17-build-cards)의 겹침 검사를
//      그대로 쓴다 — `_techSnap` 이 c0·r0 자리에 I·J 를 돌려줄 뿐이다. `_techFoot` 은 화면 외접 상자(n × n/2)를
//      돌려주므로 3D 밑동(아래 꼭짓점)·그림자·탭 판정·건설 지점이 저절로 따라온다.
//   ⛔ 공유 파일(16-build · 17-build-cards)의 로직을 고치지 말 것 — 전부 여기서 감싼다(원본에 낸 것은 감쌀 손잡이 둘뿐:
//      `_techDockSpot` 애드온 자리 · `_techCollMg` 판정 여백).
//   🔷 **건설 격자는 어디서나 마름모다**(2026-12-08 사용자: 「다른 구역의 맵들도 다 이 방식으로 — 맵 디자인이랑 시스템」).
//      캠프 · 관리자 건설 탭 · 오토 배틀 건설지가 **같은 래퍼**를 탄다 — 부팅 때 한 번 건다(이 파일 맨 끝).
//      ⛔ `campIsoOn()` 에 「캠프일 때만」을 되돌리지 말 것: 화면마다 칸 모양이 갈리면 바닥 타일·건물 각도(m3dBuildView)가 어긋난다.
//      ⚠ 캠프와 다른 것은 **판정 여백 하나**다(campIsoColl) — 관리자·오토 배틀은 심시티 여백을 그대로 (I,J) 에서 쓴다.
//   ⚠ 축 정렬로 남긴 것: 안개 격자 · 광맥 · 가스 구역 그림 · 구역 경계(.bOob) · 크립·동력장·언덕 그림.
//   ponytail: 화면 비율이 바뀌면 저장된 건물이 다른 칸으로 읽힐 수 있다(옛 격자도 같았다) — 문제가 되면 칸 번호로 저장.
let _campIsoOff = false;   // 원본 계산을 잠깐 빌릴 때(일꾼 자리) — 그동안 감싼 함수가 전부 원본으로 돈다
function campIsoOn(){ return !_campIsoOff; }
function campIsoOf(x, y){ const a = x / _techCW(), b = 2 * (y - CAMP_ISO_TOP) / _techCH(); return { i:b + a, j:b - a }; }
function campIsoAt(i, j){ return { x:(i - j) * _techCW() / 2, y:CAMP_ISO_TOP + (i + j) * _techCH() / 4 }; }
// 중심 (x,y) 에 n×n 을 놓을 때의 칸 — 구역 밖으로 나가지 않게 중심부터 가둔다(스냅 뒤 반 칸 넘침은 둔다)
function campIsoSnap(x, y, n){
  const cw = _techCW(), ch = _techCH();
  x = Math.max(TECH_GRID.x0 + n * cw / 2, Math.min(TECH_GRID.x1 - n * cw / 2, x));
  y = Math.max(techY0() + n * ch / 4, Math.min(techY1() - n * ch / 4, y));
  const p = campIsoOf(x, y), i0 = Math.round(p.i - n / 2), j0 = Math.round(p.j - n / 2), c = campIsoAt(i0 + n / 2, j0 + n / 2);
  return { c0:i0, r0:j0, w:n, h:n, cx:c.x, cy:c.y };
}
// ⛽ 가스 구역(화면 4×2칸 사각)이 덮는 마름모 칸 — 4×4 블록의 외접 상자가 딱 그 크기다
let _campIsoGas = null;   // techArmValid 가 도는 동안 TECH_GAS 를 잠깐 바꿔 끼우므로 미리 계산해 둔 값
function campIsoGas(){
  if(_campIsoGas) return _campIsoGas;
  const cw = _techCW(), ch = _techCH();
  return campIsoSnap(TECH_GRID.x0 + (TECH_GAS.c0 + TECH_GAS.w / 2) * cw, techY0() + (TECH_GAS.r0 + TECH_GAS.h / 2) * ch, TECH_GAS.w);
}
function _campIsoWrap(name, fn){
  const o = window[name]; if(typeof o !== 'function') return;
  window[name] = function(){
    if(!campIsoOn()) return o.apply(this, arguments);
    const a = [o]; for(let k = 0; k < arguments.length; k++) a.push(arguments[k]);
    return fn.apply(this, a); };
}
let _campIsoPatched = false;
function campPatchIso(){
  if(_campIsoPatched || typeof window === 'undefined') return;
  _campIsoPatched = true;
  _campIsoWrap('_techFoot', function(o, race, bk){ const f = o(race, bk); return { w:f.w, h:f.w / 2 }; });
  // 🔗 애드온 자리 — 본체의 I+ 변(화면 오른쪽 아래 변)에 붙고 아래 꼭짓점 쪽으로 맞춘다(「오른쪽·하단」의 마름모판)
  _campIsoWrap('_techDockSpot', function(o, pf, f){
    const n = f.w, i0 = pf.c0 + pf.w, j0 = pf.r0 + pf.h - n, c = campIsoAt(i0 + n / 2, j0 + n / 2), hx = n * _techCW() / 2, hy = n * _techCH() / 4;
    if(c.x - hx < TECH_GRID.x0 || c.x + hx > TECH_GRID.x1 || c.y - hy < techY0() || c.y + hy > techY1()) return null;   // 구역 밖
    return { c0:i0, r0:j0, w:n, h:n, cx:c.x, cy:c.y }; });
  _campIsoWrap('_techSnap', function(o, x, y, w){ return campIsoSnap(x, y, w); });
  _campIsoWrap('_techFootBlockCells', function(o, s){ const out = [];
    for(const e of G.tech.ents){ if(!_techBlocksBuild(e)) continue;
      const p = campIsoOf(e.x, e.y), c = Math.floor(p.i), r = Math.floor(p.j);
      if(c >= s.c0 && c < s.c0 + s.w && r >= s.r0 && r < s.r0 + s.h) out.push({ c:c, r:r }); }
    return out; });
  _campIsoWrap('_techFootUnexplored', function(o, s){ if(!techFogEnabled()) return false;
    for(let r = s.r0; r < s.r0 + s.h; r++) for(let c = s.c0; c < s.c0 + s.w; c++){
      const p = campIsoAt(c + 0.5, r + 0.5); if(techFogVisAt(p.x, p.y) === 0) return true; }
    return false; });
  _campIsoWrap('_techGasOverlap', function(o, s){ const g = campIsoGas();
    return s.c0 < g.c0 + g.w && s.c0 + s.w > g.c0 && s.r0 < g.r0 + g.h && s.r0 + s.h > g.r0; });
  // 가스 건물 조건(`s.c0===TECH_GAS.c0 && s.r0===TECH_GAS.r0`)은 원본 안에 있다 — 그동안만 좌표를 마름모 값으로 바꿔 끼운다
  //   ⛔ 원복을 반드시 한다 — TECH_GAS 는 공용 객체다(가스 구역 그림·채취가 같은 값을 읽는다).
  _campIsoWrap('techArmValid', function(o, x, y){
    const g = campIsoGas(), c = TECH_GAS.c0, r = TECH_GAS.r0;
    _campIsoGas = g; TECH_GAS.c0 = g.c0; TECH_GAS.r0 = g.r0;
    try { return o(x, y); } finally { TECH_GAS.c0 = c; TECH_GAS.r0 = r; _campIsoGas = null; } });
  // 발판 표시는 원본이 칸 번호로 네모를 그린다(인라인) — 그린 직후에 마름모로 갈아 끼운다
  _campIsoWrap('techMapRender', function(o){ o(); campIsoArmDraw(); });
  // ── 🧭 길찾기·충돌도 마름모로 ──
  //   원본 길찾기(16-build `_techFindPath`)는 **반듯한 사각형**만 돌아간다. 마름모 발판은 (I,J) 로 보면
  //   반듯한 사각형이므로, 길찾기가 도는 동안만 좌표를 (I,J) 로 바꿔 넘기고 결과를 되돌린다(로직은 원본 그대로).
  //   그 동안 `_techCollRect`·`_techMineralRects`·`_techNavUnitRects` 도 같은 좌표로 답한다(_campNavOn).
  //   ponytail: 「가장 짧은 길」을 (I,J) 거리로 고른다 — 화면 거리와 조금 다르다. 못 지나가는 곳을 지나가지는 않는다.
  const nav = function(o, e, a){   // a = [x,y, x,y …] 월드 좌표 → 길찾기 좌표로 바꿔 원본을 부른다
    if(_campNavOn) return o.apply(null, [e].concat(a));
    const E = Object.create(e), p = campNavOf(e.x, e.y), b = []; E.x = p.x; E.y = p.y; E._navSrc = e;
    for(let k = 0; k < a.length; k += 2){ const q = campNavOf(a[k], a[k + 1]); b.push(q.x, q.y); }
    _campNavOn = true; try { return o.apply(null, [E].concat(b)); } finally { _campNavOn = false; } };
  _campIsoWrap('_techFindPath', function(o, e, tx, ty){
    if(_campNavOn) return o(e, tx, ty);
    return nav(o, e, [tx, ty]).map(function(q){ return campNavAt(q.x, q.y); }); });
  _campIsoWrap('_techSegClear', function(o, e, ax, ay, bx, by){ return nav(o, e, [ax, ay, bx, by]); });
  _campIsoWrap('_techNavUnitRects', function(o, e, sx, sy, tx, ty){
    if(!_campNavOn) return o(e, sx, sy, tx, ty);
    const a = campNavAt(sx, sy), b = campNavAt(tx, ty), cw = _techCW();
    return o(e._navSrc || e, a.x, a.y, b.x, b.y).map(function(R){   // 서 있는 유닛 = 제 반폭만 한 작은 칸
      const c = campNavOf((R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2), h = (R.x1 - R.x0) / 2 / cw * CAMP_NAV_K;
      return { x0:c.x - h, x1:c.x + h, y0:c.y - h, y1:c.y + h }; }); });
  _campIsoWrap('_techMineralRects', function(o){
    if(!_campNavOn) return o();
    return (G.tech.minerals || []).map(function(m){ const c = campNavOf(m.x, m.y), h = CAMP_NAV_K;   // 광맥 한 덩이 ≈ 중심 ±1칸(옆 덩이와 겹쳐 틈이 없다)
      return { x0:c.x - h, x1:c.x + h, y0:c.y - h, y1:c.y + h }; }); });
  // 건물의 판정 사각 — 길찾기 중에는 (I,J) 발판 그대로, 그 밖에서는 **마름모 안에 들어가는 사각**(반폭·반높이의 절반).
  //   ⚠ 밖의 것은 안전망일 뿐이다: 원본 밀어내기(16-build techTick)가 이걸 쓰는데, 유닛은 아래 campIsoPush 가
  //     마름모 밖에 붙들어 두므로 거의 발동하지 않는다. 외접 상자로 주면 마름모 변을 따라 걷는 유닛을 계속 밀어내 덜덜 떤다.
  _campIsoWrap('_techCollRect', function(o, b, e){
    const s = _techEntFoot(b);
    if(_campNavOn){ const R = campIsoColl(b, e, s), p = campNavIJ(R.i0, R.j0), q = campNavIJ(R.i1, R.j1); return { x0:p.x, y0:p.y, x1:q.x, y1:q.y }; }
    const hx = s.w * _techCW() / 4, hy = s.w * _techCH() / 8;
    return { x0:s.cx - hx, x1:s.cx + hx, y0:s.cy - hy, y1:s.cy + hy }; });
  // 일꾼이 건물(본부·정제소)에 붙는 자리 — **원본 계산 그대로**(옛 네모 발판 기준), 마름모 안에 떨어질 때만 변 밖으로 뺀다.
  //   ⛔ 마름모 변 위로 새로 계산하지 말 것 — 해 봤더니 일꾼 20기부터 수입이 7~10% 줄었다(2026-12-08 실측 · 번갈아 2회:
  //     옛 격자 637/1,247 · 변 위 자리 577/1,151 (20기/40기 분당) — 길찾기·밀어내기는 영향이 없었다).
  //     고친 뒤 번갈아 2회: 5기 186↔170 · 10기 333↔330 · 20기 621↔636 · 40기 1,241↔1,239 (마름모↔옛 격자) — 흔들림 안이다.
  //   ⚠ 안쪽 자리를 그대로 두면 campIsoPush 가 밀어내 반납 자리에서 떤다. 광맥(건물 아님)은 원본 그대로.
  _campIsoWrap('_techMineSpot', function(o, res, fx, fy){
    if(!res.bk) return o(res, fx, fy);
    let sp; _campIsoOff = true; try { sp = o(res, fx, fy); } finally { _campIsoOff = false; }
    const s = _techEntFoot(res), g = CAMP_ISO_STAND, p = campIsoOf(sp.x, sp.y);
    const pL = p.i - (s.c0 - g), pR = s.c0 + s.w + g - p.i, pT = p.j - (s.r0 - g), pB = s.r0 + s.h + g - p.j;
    if(pL <= 0 || pR <= 0 || pT <= 0 || pB <= 0) return sp;
    const m = Math.min(pL, pR, pT, pB);
    if(m === pL) p.i = s.c0 - g; else if(m === pR) p.i = s.c0 + s.w + g; else if(m === pT) p.j = s.r0 - g; else p.j = s.r0 + s.h + g;
    return campIsoAt(p.i, p.j); });
  _campIsoWrap('techTick', function(o, dt){ const r = o(dt); campIsoPush(); return r; });
}
// 길찾기 좌표 — (I,J) 를 0~1 안으로 줄인 것. 원본이 노드를 x 0.02~0.98 · y 0.12~0.98 로 거르므로 그 안에 들어와야 한다.
//   구역 한가운데(0.5, 0.5)를 (0.5, 0.55)에 두고 한 칸을 CAMP_NAV_K 로 센다(전장 맨 위 gy −0.43 까지 0.2~0.8 안).
const CAMP_NAV_K = 0.0015;
const CAMP_ISO_STAND = 0.3;   // 일꾼 자리가 발판 안에 떨어졌을 때 변 밖으로 빼는 여유(칸)
let _campNavOn = false;
function campNavIJ(i, j){ const c = campIsoOf(0.5, 0.5); return { x:0.5 + (i - c.i) * CAMP_NAV_K, y:0.55 + (j - c.j) * CAMP_NAV_K }; }
function campNavOf(x, y){ const p = campIsoOf(x, y); return campNavIJ(p.i, p.j); }
function campNavAt(u, v){ const c = campIsoOf(0.5, 0.5); return campIsoAt(c.i + (u - 0.5) / CAMP_NAV_K, c.j + (v - 0.55) / CAMP_NAV_K); }
// 🧱 유닛을 마름모 발판 밖으로 — 원본 밀어내기(16-build techTick)와 **같은 규칙**을 (I,J) 에서 돈다
//   (완성·일시정지 건물만 · 공중·짓는 일꾼·가스 채취 중은 통과 · 가장 얕게 박힌 변으로 즉시).
// 🧱 건물의 판정 사각을 (I,J) 로 — 16-build `_techCollRect` 의 마름모판: 발판에서 심시티 여백을 깎고 유닛 통과 반경만큼 부풀린다.
//   길찾기(장애물)와 밀어내기(campIsoPush)가 **같은 사각**을 쓴다 — 갈리면 길찾기가 낸 틈을 밀어내기가 막는다.
//   ⚠ **캠프는 여백을 안 쓴다**(발판 그대로) — 2026-12-07 에 그 값으로 일꾼 수입·떨림을 재서 맞췄다. ⛔ 캠프에 여백을 켜려면 다시 잴 것.
//   ponytail: 심시티 여백·등급 지름은 「칸」 단위 그대로 (I,J) 에 옮겼다 — 막히는 조합은 같지만 화면 거리로는 틈이 좁다(마름모 칸의 폭 = cw/√5).
const CAMP_ISO_CR = 2.24;   // 화면 칸(cw) → 마름모 칸: 변 사이 폭이 cw/√5 라 √5 를 곱한다(심시티가 아닌 종족의 유닛 반경에만)
function campIsoColl(b, e, s){
  s = s || _techEntFoot(b);
  const R = { i0:s.c0, i1:s.c0 + s.w, j0:s.r0, j1:s.r0 + s.h };
  if(!e) return R;
  const m = _techCollMg(b, e), cr = m.sim ? m.cr : m.cr * CAMP_ISO_CR;
  R.i0 += m.mg.l - cr; R.i1 -= m.mg.r - cr; R.j0 += m.mg.t - cr; R.j1 -= m.mg.b - cr;
  if(b._dockOf != null){   // 🔗 애드온 = 본체와 한 덩어리(원본과 같은 봉인 — 위쪽 노치·이음새를 본체까지 넓힌다)
    const par = G.tech.ents.find(function(q){ return q.eid === b._dockOf && q.type === 'bldg' && q.bt <= 0 && !q._lifted; });
    if(par){ const pr = campIsoColl(par, e); R.j0 = Math.min(R.j0, pr.j0); R.i0 = Math.min(R.i0, pr.i1 - 0.001); } }
  return R;
}
function campIsoPush(){
  const T = G.tech; if(!T) return;
  for(const bd of T.ents){ if(bd.type !== 'bldg' || bd._lifted || (bd.bt > 0 && !bd._bpause)) continue;
    const s = _techEntFoot(bd);
    for(const e of T.ents){ if(e.type !== 'unit' && e.type !== 'worker') continue;
      if(_techAirOf(e) || e.build === bd.eid || (e._inGas && e._gEid === bd.eid)) continue;
      const R = campIsoColl(bd, e, s), p = campIsoOf(e.x, e.y), pL = p.i - R.i0, pR = R.i1 - p.i, pT = p.j - R.j0, pB = R.j1 - p.j;
      if(pL <= 0 || pR <= 0 || pT <= 0 || pB <= 0) continue;
      const m = Math.min(pL, pR, pT, pB);
      if(m === pL) p.i = R.i0; else if(m === pR) p.i = R.i1; else if(m === pT) p.j = R.j0; else p.j = R.j1;
      const w = campIsoAt(p.i, p.j); e.x = w.x; e.y = w.y; } }
}
// 🔷 배치 중 발판 — 마름모 + 칸 줄. 원본이 만든 `.bfoot` 요소를 그대로 쓰고(상태 클래스 ok/bad/warn 이 붙어 있다) 모양만 바꾼다.
//   확정·취소 버튼도 같은 이유로 자리를 다시 준다(원본은 칸 번호를 화면 좌표로 읽어 화면 밖으로 보낸다).
function campIsoArmDraw(){
  const T = G.tech; if(!T || !T.arm || !T.armXY) return;
  const foot = document.querySelector('#cstMain .bfoot, #cstLabels .bfoot'); if(!foot) return;
  const n = _techFoot(T.race, T.arm).w, s = _techSnap(T.armXY.x, T.armXY.y, n);
  const P = function(i, j){ const w = campIsoAt(i, j); return _techW2S(w.x, w.y); };
  const t = P(s.c0, s.r0), r = P(s.c0 + n, s.r0), b = P(s.c0 + n, s.r0 + n), l = P(s.c0, s.r0 + n);
  const pc = function(v){ return (v * 100).toFixed(2) + '%'; };
  foot.classList.add('iso');
  foot.style.left = pc(l.x); foot.style.top = pc(t.y); foot.style.width = pc(r.x - l.x); foot.style.height = pc(b.y - t.y);
  // 그림 좌표: 가로 2n · 세로 n(칸 꼭짓점 (i,j) → (i − j + n, (i + j)/2))
  let h = '<svg viewBox="0 0 ' + (2 * n) + ' ' + n + '" preserveAspectRatio="none"><polygon class="o" points="' + n + ',0 ' + (2 * n) + ',' + (n / 2) + ' ' + n + ',' + n + ' 0,' + (n / 2) + '"/>';
  for(let k = 1; k < n; k++)
    h += '<path d="M' + (n + k) + ' ' + (k / 2) + 'L' + k + ' ' + ((n + k) / 2) + 'M' + (n - k) + ' ' + (k / 2) + 'L' + (2 * n - k) + ' ' + ((n + k) / 2) + '"/>';
  for(const c of _techFootBlockCells(s)){ const i = c.c - s.c0, j = c.r - s.r0, x = i - j + n, y = (i + j) / 2;   // 유닛이 선 칸 = 빨강
    h += '<polygon class="x" points="' + x + ',' + y + ' ' + (x + 1) + ',' + (y + 0.5) + ' ' + x + ',' + (y + 1) + ' ' + (x - 1) + ',' + (y + 0.5) + '"/>'; }
  foot.innerHTML = h + '</svg>';
  const btn = document.querySelector('#cstMain .bArmBtns, #cstLabels .bArmBtns');
  if(btn){ btn.style.left = pc(b.x); btn.style.top = pc(b.y); }
}
// 🔷 마름모 격자는 **부팅 때 한 번** 건다 — 캠프에 들어가지 않고 관리자 건설 탭·오토 배틀로 가도 같은 칸이어야 한다.
campPatchIso();
