/* ═══════════════════════════════════════════════════════════════════════════
 * 🗺 지형층 — 벽 · 언덕(고원) · 램프                 (2026-09-10 · 🔷 2026-12-08 마름모)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * ⭐ **왜 있나** — 그동안 「벽」을 바닥이 통째로 들어간 완성 타일로 만들려 했다.
 *    그러면 바닥 종류마다 벽 세트를 다시 뽑아야 하고(바닥 3 × 벽 12 = 36장),
 *    언덕이 들어오면 (바닥 × 벽 × 높이) 로 곱해진다. 그래서 층을 나눈다:
 *      ① 바닥 = 통 텍스처(.bmapFloor)      ② **지형 = 이 파일**(투명 배경)
 *      ③ 건물·유닛 = 3D(#techMap3d)
 *
 * 🔷 **칸은 마름모다**(2026-12-08 사용자: 「다른 구역의 맵들도 다 이 방식으로 — 맵 디자인이랑 시스템」).
 *    바닥 무늬·배치 격자가 마름모(19-camp 「🔷 마름모 격자」)인데 지형만 네모 블록이라 얹힌 것처럼 보였다.
 *    지형 칸 = **배치 칸 `TERR_K`×`TERR_K`**(= 바닥 무늬의 작은 판)이고 원점·위상은 바닥과 같다(`campFloorPhase`).
 *    ⛔ 네모 칸(안개 격자)으로 되돌리지 말 것. ⛔ 원점을 따로 두지 말 것(절벽이 판 한가운데를 지난다).
 *    칸 번호 (tx,ty) = 마름모 축 (I,J) 이라 이웃 넷이 곧 변을 맞댄 넷이다 — 흐름장·직선 판정은 그 위에서 그대로 돈다.
 *    화면에서의 자리는 **열 d = tx−ty · 줄 s = tx+ty** 로 읽는다(d 가 가로, s 가 세로).
 *
 * 👁 **안개와는 범위만 같다**(wy0·wy1). 안개 격자는 네모 그대로라, 시야 차단용 고저(`f.height`)는
 *    안개 칸의 **중심이 든 지형 칸**을 읽어 채운다(`campTerrPushHeight`). 한 칸 안쪽의 어긋남은 받아들였다.
 *    ⛔ 범위를 여기서 다시 계산하지 말 것(서명이 흔들려 매 프레임 다시 굽는다 · 2026-09-10).
 *
 * 🎨 **그림은 벡터다** — 경로(Path2D)를 한 번 만들어 두고(굽기) 매 프레임 뷰 변환만 걸어 칠한다.
 *    고원은 「위 끝 ~ 밑변 꺾은선」 한 폴리곤 · 절벽 앞면은 그 꺾은선을 **수직으로 내린 띠**다.
 *    ⭐ 남동을 보는 면은 밝고 남서를 보는 면은 어둡다(해는 오른쪽 위 · ART.md §18-8) — 이 두 톤이 높이를 말한다.
 *    ⛔ 칸마다 폴리곤을 그리지 말 것(반투명 윗면에 실금이 간다 · 수천 개를 매 프레임 칠한다).
 *    ⛔ 비트맵으로 굽지 말 것(확대하면 뭉갠다 — 바닥 붓 층이 SVG 인 것과 같은 이유).
 *
 * ⚠ **고원 자리는 적 기지 줄과 한 몸이다**(23-camp-dungeon CAMP_FOE_ROW · 위 절반이 고원에 선다).
 *   ⛔ 고원 줄을 여기서 새로 정하지 말 것.
 */

// ── 격자 ──────────────────────────────────────────────────────────────────
const TERR_K    = 2;        // 지형 칸 = 배치 칸 2×2(바닥 무늬의 작은 판 · 화면 약 17×9px) — ⚠ 4(큰 판)는 레인 가로가 10칸뿐이라 벽이 길을 막는다
const TERR_FACE = 0.0128;   // 절벽 앞면 높이(격자 gy) — 옛 값(네모 칸 × 0.62)과 같은 화면 높이
const TERR_LIP  = 0.0019;   // 윗입술·발치 그늘의 두께(격자 gy)
/* 🌒 **절벽·벽의 높이는 「명도 순서」가 말한다**(2026-12-08 사용자: 「오르막 계단·벽 구역을 그 게임 화면을 조사해서 개편」 · 조사 요지는 ART.md §18-10).
 *   그 게임의 화면에서 확인한 규칙: **가장자리 테 > 고지 윗면 > 낮은 바닥** 순으로 밝다 · 수직 면은 **남쪽 변에만** 두껍고
 *   북쪽 변은 실선 하나다 · 윤곽은 2:1 대각선 톱니다 · 밑동에 **뚜렷한 그림자는 없다**(낮은 땅이 어두운 것으로 높이를 낸다).
 *   → 우리 그림: 윗면 가장자리에 밝은 띠(`TERR_RIM`)를 하나 더 얹어 순서를 세우고, 그림자는 **옅은 접지 그늘**로만 둔다.
 *   ☀ 해는 오른쪽 위다(ART.md §18-8) → 그늘은 **왼쪽 아래(남서)** 로 눕는다: 남서를 보는 면(↘ 변) 밑에만 깔리고,
 *     남동을 보는 면(↗ 변)은 볕을 받는 쪽이라 발치 선만 남는다. ⛔ 양쪽에 똑같이 깔지 말 것(광원이 사라진다) ·
 *     ⛔ 진하게 올리지 말 것(.2 위 — 바닥에 검은 띠가 하나 더 생겨 절벽이 두 겹으로 읽힌다). */
const TERR_SHADOW = 0.0085;  // 그림자 길이(격자 gy · 남서 대각선의 세로 몫)
const TERR_SEAM   = 2;       // 절벽 앞면의 판 이음 간격(칸) — 이음이 있어야 「세운 판」으로 읽힌다(없으면 색 띠다)
const TERR_RIM    = 0.0052;  // 고원 윗면 가장자리의 밝은 띠 폭(격자 gy) — 끝이 한 번 더 밝아야 「여기서 끊긴다」가 멀리서도 보인다

// 🏔 적 고원의 **아래 끝** — 위쪽은 지도 끝까지 전부 고지다. 밑변은 이 줄에서 `TERR_EDGE_MAX` 줄까지 올라갔다 내려온다.
//   ⛔ 여기서 새 줄을 정하지 말 것 — 23-camp-dungeon CAMP_FOE_ROW 와 한 몸이다.
const TERR_PLATEAU_Y1 = -0.13;
/* ⛰ **밑변은 대각선 능선이다** — 마름모 변을 따라 곧게 달리다가 꺾인다(∧∨).
 *   ⛔ 줄마다 따로 굴리지 말 것: 한두 칸짜리 이·저가 번갈아 나와 **빗살**로 보인다(2026-09-10 실측 · 네모 시절과 같은 교훈).
 *   그래서 **곧은 구간의 길이에 바닥**을 둔다(`TERR_RUN_MIN`). 꺾일 때는 늘 반대로 꺾는다. */
const TERR_EDGE_MAX = 12;   // 밑변이 오르내리는 폭(화면 줄 s · 12줄 ≈ gy 0.067) — 곧은 구간의 **긴 쪽 한계**이기도 하다(한 열에 한 줄씩 가므로)
const TERR_RUN_MIN  = 9;    // 곧은 구간의 짧은 쪽 한계(화면 열 d) — ⚠ 오르막 폭 + 4 보다 짧으면 오르막 놓을 자리가 없다(꺾이는 자리에서 두 칸은 띄운다)
// 🚪 램프 — 고원으로 올라가는 길. ⛔ 빼지 말 것: 절벽이 길을 막으므로 램프가 유일한 통로다.
const TERR_RAMP_W  = 5;      // 램프 폭(칸) — ⚠ 3 칸이면 지도 축척에서 **사다리**로 보인다(실측)
/* 🚪 **오르막은 한 칸 만에 올라간다**(2026-09-11 사용자 확정: 「4칸에 걸쳐서가 아니고 1칸만에 바로」).
 *   ⛔ 여러 칸으로 늘려 「긴 비탈」로 되돌리지 말 것 — 고원을 그만큼 파먹어 적 기지 자리가 줄어든다. */
const TERR_RAMP_H  = 1;      // 램프 길이(칸)
const TERR_RAMP_N  = 2;      // 램프 개수
const TERR_RAMP_GAP = 12;    // 램프끼리 최소 거리(화면 열) — ⚠ 없으면 둘이 붙어 나 「넓은 오르막 하나」로 보인다(실측)
const TERR_RAMP_STEPS = 3;   // 비탈의 **단** 수 — 작은 크기에서 「걸어 내려간다」를 읽게 하는 유일한 신호
const TERR_RAMP_DROP = 0.0084;   // 비탈이 낮은 땅으로 뻗는 길이(격자 gy · 대각선의 세로 몫) — 지형 칸 한 칸 반
/* 🧱 벽 — **적 기지와 내 격자 사이의 통로에만** 둔다.
 *   ⛔ 내 격자(techY0 = 0.18 아래)에는 절대 두지 말 것 — 건물을 짓는 자리다.
 *   ⛔ 적 기지 줄(CAMP_FOE_ROW · 맨 아래가 tower1 = +0.02)과 겹치지 말 것 —
 *     겹치면 벽이 적 건물 위에 선다(2026-09-10 실측: 병영·미사일 포탑 자리에 벽이 났다).
 *   ⚠ 그래서 지금 쓸 수 있는 띠는 **0.05 ~ 0.16 뿐**이다. */
const TERR_WALL_ZONE = { y0:0.05, y1:0.16 };
const TERR_WALL_N    = 4;    // 덩어리 수
const TERR_WALL_W    = 4;    // 덩어리 긴 변(칸) — 2 + 0~이 값
const TERR_WALL_H    = 3;    // 덩어리 짧은 변(칸) — 2 + 0~(이 값 − 1)

let CAMPT = null;            // 지금 지형. 던전 밖에서는 null

// ── 만들기 ────────────────────────────────────────────────────────────────
/* 격자를 판다 — 화면 사각형(gx 0~1 · gy wy0~wy1)을 덮는 마름모 칸 전부.
 *   ⚠ 배열은 (I,J) 로 반듯해서 **화면 밖 칸이 절반**이다(마름모꼴로 남는다) — 그 칸들은 레인 밖이라 마스크가 막는다.
 *   ⚠ 칸 크기(cw·ch)를 **여기서 한 번 재서 들고 있는다** — 길찾기가 프레임마다 유닛마다 좌표를 바꾸는데
 *     그때마다 DOM 을 재면 느리고, 도중에 값이 바뀌면 칸이 밀린다(화면 크기가 바뀌면 서명이 달라져 다시 판다). */
function campTerrInit(wy0, wy1){
  const cw = _techCW(), ch = _techCH(), K = TERR_K, top = CAMP_ISO_TOP;
  const b0 = 2 * (wy0 - top) / ch, b1 = 2 * (wy1 - top) / ch, aw = 1 / cw;
  const ph = (typeof campFloorPhase === 'function') ? campFloorPhase() : { i:0, j:0 };   // 바닥 무늬를 민 양 — 칸 원점도 같이 민다
  const al = (v, p) => Math.floor((v - p) / K) * K + p;
  const i0 = al(b0, ph.i), j0 = al(b0 - aw, ph.j);
  const C = Math.ceil((b1 + aw - i0) / K) + 1, W = Math.ceil((b1 - j0) / K) + 1, n = C * W;
  const T = CAMPT = { cols:C, rows:W, K:K, i0:i0, j0:j0, cw:cw, ch:ch, top:top, wy0:wy0, wy1:wy1,
            h:new Uint8Array(n),   // 높이 0=저지 1=고지
            r:new Uint8Array(n),   // 램프 0/1 — 고지이면서 아래에서 올라올 수 있는 칸
            w:new Uint8Array(n),   // 벽 0/1
            cx:new Float32Array(n), cy:new Float32Array(n),   // 칸 중심(격자 좌표)
            dMin:-(W - 1), S:null, ramps:[], blobs:[], props:[], bake:null, sig:'' };
  for(let ty = 0; ty < W; ty++) for(let tx = 0; tx < C; tx++){
    const I = i0 + (tx + 0.5) * K, J = j0 + (ty + 0.5) * K, i = ty * C + tx;
    T.cx[i] = (I - J) * cw / 2; T.cy[i] = top + (I + J) * ch / 4; }
  return T; }
// 격자 좌표 → 칸 단위 실수 좌표(u = tx 쪽 · v = ty 쪽). ⚠ 객체를 안 만든다(유닛마다 프레임마다 불린다).
function _terrU(T, gx, gy){ return ((2 * (gy - T.top) / T.ch + gx / T.cw) - T.i0) / T.K; }
function _terrV(T, gx, gy){ return ((2 * (gy - T.top) / T.ch - gx / T.cw) - T.j0) / T.K; }
// 꼭짓점 → 격자 좌표. 화면 열 e 는 칸의 d 와 같은 눈금이고(칸의 동·서 꼭짓점이 d±1), 줄 σ 는 칸 중심의 s 눈금이다(남 꼭짓점이 s+1).
function _terrPX(T, e){ return (T.i0 - T.j0 + T.K * e) * T.cw / 2; }
function _terrPY(T, sg){ return T.top + (T.i0 + T.j0 + T.K * (sg + 1)) * T.ch / 4; }

/* 🎲 배치는 생성기가 뽑는다 — 규칙은 고정이고 자리만 씨앗이다(적 기지 campFoeLayout 과 같은 규약).
 *   ⛔ Math.random 을 쓰지 말 것: 저장·복원하면 지형이 바뀌고 스모크가 못 잰다. */
function campTerrGen(dg, seed){
  const T = CAMPT; if(!T) return null;
  // 🧹 **비우고 시작한다** — 같은 지형에 두 번 부르면 램프·벽이 **쌓인다**(2026-09-11 실측: 램프 12 → 22 → 33).
  T.h.fill(0); T.r.fill(0); T.w.fill(0); T.bake = null; T._blk = null; T._flow = null; T.ramps = []; T.blobs = []; T.props = [];
  const R = campFoeRng((seed >>> 0) ^ 0x9E3779B9 ^ ((dg | 0) * 2654435761));
  const C = T.cols, W = T.rows, dMin = T.dMin, nD = C + W - 1, L = campTerrLane();
  /* 🏔 고원 — **위 끝에서** 밑변까지 통째로 고지다. 밑변은 화면 열 d 마다 「여기까지 고지」인 줄 S[d] 다.
   *   ⭐ 이웃 열끼리 **늘 한 줄 차이**(±1)라서 경계가 마름모 변을 타고 곧게 달린다(그게 곧 대각선이다).
   *   ⚠ S[d] 의 홀짝은 d 와 같아야 한다 — 칸 (tx,ty) 는 d+s 가 짝수인 자리에만 있다. */
  const sBase = Math.round((4 * (TERR_PLATEAU_Y1 - T.top) / T.ch - T.i0 - T.j0) / T.K - 1);
  const S = T.S = new Int32Array(nD), turn = [0];          // turn = 꺾이는 자리(S 의 번호)
  /* ⭐ 구간 길이를 **남은 폭 안에서** 뽑는다 — 폭 끝에 부딪혀 일찍 꺾이면 두세 칸짜리 토막이 나고 그게 빗살이다.
   *   그래서 p 는 늘 「아래 띠(0~폭−바닥)」와 「위 띠」 사이를 오간다: 어느 쪽에서 꺾어도 반대쪽으로 바닥 길이만큼은 갈 수 있다. */
  const slack = TERR_EDGE_MAX - TERR_RUN_MIN;
  let dp = R() < 0.5 ? 1 : -1, p = dp > 0 ? Math.floor(R() * (slack + 1)) : TERR_EDGE_MAX - Math.floor(R() * (slack + 1));
  const pick = () => TERR_RUN_MIN + Math.floor(R() * ((dp > 0 ? TERR_EDGE_MAX - p : p) - TERR_RUN_MIN + 1));
  let run = pick();
  const sB = sBase + ((((sBase - p - dMin) % 2) + 2) % 2);   // 홀짝 맞춤 — 줄을 하나 내린다(p 를 건드리면 띠가 깨진다)
  for(let k = 0; k < nD; k++){
    S[k] = sB - p;
    if(run <= 0){ dp = -dp; run = pick(); turn.push(k); }
    p += dp; run--; }
  turn.push(nD - 1);
  for(let ty = 0; ty < W; ty++) for(let tx = 0; tx < C; tx++)
    if(tx + ty <= S[tx - ty - dMin]) T.h[ty * C + tx] = 1;
  /* 🚪 램프 — 곧은 구간 **한가운데**의 테두리 칸 `TERR_RAMP_W` 개. 구간 안이라 입구가 저절로 한 줄이다.
   *   ⚠ 레인 안에 있어야 한다(밖은 전장이 못 가는 자리 — 거기 난 오르막은 없는 것과 같다). */
  const cellOf = k => { const d = k + dMin, s = S[k], tx = (s + d) / 2, ty = (s - d) / 2;
    return (tx >= 0 && ty >= 0 && tx < C && ty < W) ? ty * C + tx : -1; };
  const cand = [];
  for(let t = 0; t + 1 < turn.length; t++){
    const ka = turn[t], kb = turn[t + 1], c0 = Math.round((ka + kb) / 2 - (TERR_RAMP_W - 1) / 2), c1 = c0 + TERR_RAMP_W - 1;
    if(c0 <= ka + 1 || c1 >= kb - 1) continue;             // 구간이 짧다 — 꺾이는 자리에 붙으면 비탈이 옆 절벽 면을 덮는다
    let ok = true;
    for(let k = c0; k <= c1; k++){ const i = cellOf(k); if(i < 0 || T.cx[i] < L.x0 + 0.02 || T.cx[i] > L.x1 - 0.02) ok = false; }
    if(ok) cand.push({ c0:c0, c1:c1, down:S[kb] > S[ka] }); }
  for(let i = cand.length - 1; i > 0; i--){ const j = Math.floor(R() * (i + 1)), t = cand[i]; cand[i] = cand[j]; cand[j] = t; }
  for(const q of cand){
    if(T.ramps.length >= TERR_RAMP_N) break;
    if(!T.ramps.every(o => Math.abs(o.c0 - q.c0) >= TERR_RAMP_GAP)) continue;   // 붙어 나면 하나 덜 둔다(붙여 두지 않는다)
    T.ramps.push(q);
    for(let k = q.c0; k <= q.c1; k++){
      const d = k + dMin;
      for(let g = 0; g < TERR_RAMP_H; g++){ const s = S[k] - 2 * g, tx = (s + d) / 2, ty = (s - d) / 2;
        if(tx >= 0 && ty >= 0 && tx < C && ty < W) T.r[ty * C + tx] = 1; } } }
  /* 🧱 벽 — 통로에 **마름모 덩어리** 몇 개(칸 블록 = 화면에서 마름모·평행사변형).
   *   ⚠ 서로 **한 칸은 띄운다** — 붙으면 한 덩어리로 보이는데 그림은 따로 그려 속에 테가 선다. */
  const free = (x0, y0, bw, bh) => {
    for(let y = y0 - 1; y <= y0 + bh; y++) for(let x = x0 - 1; x <= x0 + bw; x++){
      if(x < 0 || y < 0 || x >= C || y >= W) return false;
      const i = y * C + x;
      if(T.w[i]) return false;
      if(x >= x0 && y >= y0 && x < x0 + bw && y < y0 + bh
         && (T.cy[i] < TERR_WALL_ZONE.y0 || T.cy[i] > TERR_WALL_ZONE.y1 || T.cx[i] < 0.02 || T.cx[i] > 0.98)) return false; }
    return true; };
  for(let n = 0; n < TERR_WALL_N; n++) for(let tryN = 0; tryN < 12; tryN++){
    let bw = 2 + Math.floor(R() * (TERR_WALL_W + 1)), bh = 2 + Math.floor(R() * TERR_WALL_H);
    if(R() < 0.5){ const t = bw; bw = bh; bh = t; }        // 긴 변이 어느 대각선으로 눕나
    const gx = L.x0 + 0.04 + R() * (L.x1 - L.x0 - 0.08), gy = TERR_WALL_ZONE.y0 + R() * (TERR_WALL_ZONE.y1 - TERR_WALL_ZONE.y0);
    const x0 = Math.floor(_terrU(T, gx, gy)) - (bw >> 1), y0 = Math.floor(_terrV(T, gx, gy)) - (bh >> 1);
    if(!free(x0, y0, bw, bh)) continue;
    campTerrPlace('wall', x0, y0, bw, bh); break; }                               // 🧰 부품 표로 놓는다(아래 「지형 부품」)
  // 🚧 **길이 막히면 안 된다** — 릴레이 던전은 적이 나한테 와야 성립한다.
  //   막혔으면 마지막에 놓은 덩어리부터 걷어 내고 다시 잰다(⛔ 「그냥 두기」 금지).
  while(T.blobs.length && !campTerrConnected()){ const b = T.blobs.pop();
    for(let y = b.y; y < b.y + b.h; y++) for(let x = b.x; x < b.x + b.w; x++) T.w[y * C + x] = 0; }
  T._blk = null; T.bake = null;
  return T; }

/* 🚧 **무엇이 길을 막나** — 한 곳에서 정한다(흐름장·연결성 검사·스모크가 같은 자를 쓴다).
 *   ① 벽 · ② **절벽의 테두리**(고지인데 변을 맞댄 넷 중 저지가 하나라도 있는 칸).
 *   ⭐ 절벽을 「고원 전체」로 잡으면 적 기지가 통째로 장애물 안에 들어가 아군이 못 간다.
 *     막아야 하는 것은 **면이 아니라 경계**다 — 고원 안은 걸어 다닐 수 있어야 한다.
 *   🚪 **램프는 뚫려 있다** — 그것이 올라가는 유일한 길이다(⛔ 램프를 막으면 던전이 멈춘다).
 *   ⚠ 지도 **밖**은 「높다」로 친다 — 안 그러면 지도 네 변이 통째로 절벽이 된다. */
function campTerrHiAt(tx, ty){
  const T = CAMPT;
  if(tx < 0 || ty < 0 || tx >= T.cols || ty >= T.rows) return 1;   // 밖 = 높다
  return T.h[ty * T.cols + tx] > 0 ? 1 : 0; }
function campTerrBlockedAt(tx, ty){
  const T = CAMPT, i = ty * T.cols + tx;
  if(T.w[i]) return true;                       // 🧱 벽
  if(!T.h[i] || T.r[i]) return false;           // 저지·램프는 안 막는다
  return !campTerrHiAt(tx - 1, ty) || !campTerrHiAt(tx + 1, ty)
      || !campTerrHiAt(tx, ty - 1) || !campTerrHiAt(tx, ty + 1); }   // ⛰ 절벽 테두리
/* 🛤 **전장이 실제로 닿는 범위**(레인 상자 · 격자 좌표).
 *   ⚠ 지형 격자는 화면을 다 덮지만, **전장은 그만큼 못 간다**:
 *     `campG2W` 가 x 를 `0.5+(gx-0.5)/CAMP_LANE_W` 로 펴고 `strikeMoveToward` 가 0~world 로 자르므로
 *     격자 x 0.06 보다 왼쪽·0.94 보다 오른쪽은 **전부 같은 자리로 접힌다**. 세로도 마찬가지다(t 가 잘린다).
 *   ⛔ 이 범위를 흐름장에서 빼지 말 것 — 실측(2026-09-11): 유닛이 gx 0.06 에 서서 **gx 0.01 로 가라는
 *     지시를 30초 동안 받았다.** 갈 수 없는 칸이라 영영 안 움직였다(8판 중 1판). */
function campTerrLane(){
  const w = (typeof CAMP_LANE_W !== 'undefined') ? CAMP_LANE_W : 0.88;
  const top = (typeof CAMP_LANE_TOP !== 'undefined') ? CAMP_LANE_TOP : -0.26;
  const bot = (typeof CAMP_LANE_BOT !== 'undefined') ? CAMP_LANE_BOT : 0.62;
  const tmin = (typeof CAMP_LANE_TMIN !== 'undefined') ? CAMP_LANE_TMIN : (-0.14 / 0.72);
  return { x0: 0.5 - w / 2, x1: 0.5 + w / 2, y0: top + tmin * (bot - top), y1: bot }; }
/* 막힌 칸 표 — 흐름장·직선 판정·연결성 검사가 **같은 표**를 본다(한 번만 만든다).
 *   ⚠ 「지형이 막는가」(`campTerrBlockedAt`)와 다른 자다 — 여기엔 **레인 밖**이 함께 들어간다.
 *   🔷 레인 밖 = **칸이 통째로 밖**일 때다(칸 중심이 레인에서 반 칸 넘게 나갔다). 마름모 칸은 레인의 곧은 변에
 *     **걸쳐** 서므로, 중심만 보면 레인 끝에 선 유닛의 절반이 「막힌 칸」에 서게 된다 — 그 유닛은 프레임마다
 *     우회 계산을 탄다(2026-12-08 실측: 레인 아래 끝에 선 8기가 180초에 막힌 칸 2,900~9,500 유닛프레임).
 *     걸친 칸으로 난 우회점은 `campTerrWay` 가 레인 안으로 당겨 준다. */
function campTerrMask(){
  const T = CAMPT; if(!T) return null;
  if(T._blk) return T._blk;
  const C = T.cols, W = T.rows, m = new Uint8Array(C * W), L = campTerrLane(), hx = T.K * T.cw / 2, hy = T.K * T.ch / 4;
  for(let ty = 0; ty < W; ty++) for(let tx = 0; tx < C; tx++){ const i = ty * C + tx, gx = T.cx[i], gy = T.cy[i];
    m[i] = (gy < L.y0 - hy || gy > L.y1 + hy || gx < L.x0 - hx || gx > L.x1 + hx || campTerrBlockedAt(tx, ty)) ? 1 : 0; }
  T._blk = m; return m; }
/* 🚧 내 쪽 끝에서 적 쪽 끝까지 갈 수 있나 — 변을 맞댄 넷으로 번지는 flood fill.
 *   ⚠ **절벽도 함께 본다** — 벽만 보면 「램프가 벽에 막혔다」를 못 잡는다.
 *   ⚠ **레인 안에서만 잰다**(campTerrMask) — 그 밖은 전장이 못 가는 자리다.
 *   출발 = 레인 아래 끝에서 **한 칸 높이** 안의 칸 · 도착 = 위 끝에서 한 칸 높이 안의 칸. */
function campTerrConnected(){
  const T = CAMPT; if(!T) return true;
  T._blk = null;                       // 벽이 방금 바뀌었다 — 표를 다시 만든다
  const C = T.cols, W = T.rows, n = C * W, m = campTerrMask(), L = campTerrLane(), one = T.K * T.ch / 2;
  const seen = new Uint8Array(n), q = [];
  for(let i = 0; i < n; i++) if(!m[i] && T.cy[i] >= L.y1 - one){ seen[i] = 1; q.push(i); }
  for(let p = 0; p < q.length; p++){ const i = q[p], x = i % C, y = (i / C) | 0;
    if(T.cy[i] <= L.y0 + one) return true;
    const nb = [x > 0 ? i - 1 : -1, x < C - 1 ? i + 1 : -1, y > 0 ? i - C : -1, y < W - 1 ? i + C : -1];
    for(const j of nb){ if(j < 0 || seen[j] || m[j]) continue; seen[j] = 1; q.push(j); } }
  return false; }

// ── 그림 ──────────────────────────────────────────────────────────────────
/* ⚠ **고원 윗면은 반투명이다** — 바닥(타일·그림)이 비쳐야 「같은 땅이 솟았다」로 읽힌다.
 *   불투명하게 채우면 커다란 회청색 판이 된다(2026-09-10 실측). 높이는 **테와 앞면**이 말한다.
 * 🧱 **벽은 불투명이다** — 벽은 지형이 아니라 그 위에 선 물건이다.
 * ☀ `face` = 남서를 보는 면(그늘) · `face2` = 남동을 보는 면(볕) — ⛔ 한 톤으로 합치지 말 것(대각선 절벽이 납작해진다). */
/* 🎨 **재질은 던전(= 적 종족)마다 다르다** — 그 게임이 타일셋마다 절벽 재질을 갈아 끼우는 것과 같은 생각이다
 *   (강판 기지 · 암반 · 석조). 바닥 타일(19-camp `CAMP_TILE`)과 **같은 색 계열**이라야 한 땅으로 읽힌다.
 *   ⛔ 모양(경로)은 던전마다 바꾸지 않는다 — 바뀌는 것은 색뿐이다(무한층은 빌려 쓰는 던전의 것 · `campInfBase`).
 *   `step` = 계단 디딤판(위 → 아래 · 아래로 갈수록 그늘) · `rise` = 계단 챌판(볕 쪽 / 그늘 쪽). */
const TERR_SKIN = {
  1: {   // 유니온 — 청회색 강판
    hi:   { face:'#232935', face2:'#3b4557', line:'rgba(8,11,17,.72)', lip:'rgba(198,216,240,.62)', seam:'rgba(8,11,17,.34)' },
    wall: { top:'#4a5262', inset:'#2c323d', face:'#20242c', face2:'#343b48', edge:'#8b98b0', line:'#12151b', lip:'#7d89a0', seam:'rgba(8,11,17,.40)' },
    step: ['#8d9bb2', '#7a879d', '#687488'], rise: ['#39424f', '#252b36'] },
  2: {   // 스웜 — 잿빛 암반(마른 흙 위)
    hi:   { face:'#2a2622', face2:'#4a433a', line:'rgba(14,10,7,.72)', lip:'rgba(226,212,190,.56)', seam:'rgba(14,10,7,.30)' },
    wall: { top:'#5a534a', inset:'#37322c', face:'#26221e', face2:'#40392f', edge:'#9c907f', line:'#15120f', lip:'#8c8171', seam:'rgba(14,10,7,.38)' },
    step: ['#9a8f7f', '#857a6b', '#70665a'], rise: ['#463e34', '#2d2822'] },
  3: {   // 에테리얼 — 석조(금빛 테)
    hi:   { face:'#25262f', face2:'#40424f', line:'rgba(9,9,15,.72)', lip:'rgba(236,222,178,.66)', seam:'rgba(9,9,15,.32)' },
    wall: { top:'#51535f', inset:'#30313b', face:'#22232b', face2:'#383a46', edge:'#b3a77f', line:'#131318', lip:'#9a916f', seam:'rgba(9,9,15,.40)' },
    step: ['#9d9a94', '#878580', '#72706c'], rise: ['#3f404c', '#282932'] } };
function campTerrSkin(){
  const d = (typeof campDgN === 'function') ? campDgN() : 1, b = (typeof campInfBase === 'function') ? campInfBase(d) : d;
  return TERR_SKIN[b] || TERR_SKIN[1]; }
/* 🧱 **바닥이 타일이면 고원을 더 진하게 칠한다**(2026-09-11).
 *   옛 배경은 **그림에 고원이 이미 그려져** 있어서 이 층은 테와 앞면만 얹으면 됐다. 타일은 평평해서
 *   그 연한 값(.16)으로는 고원인지 아닌지가 안 읽힌다 — 「높은 데」라는 것을 이 층이 혼자 말해야 한다.
 *   ⛔ 옛 그림을 쓰는 던전에서 진한 값으로 되돌리지 말 것: 그림 위에 커다란 회청색 판이 얹힌다(실측). */
const TERR_HI_TOP = { scene:'rgba(120,140,170,.16)', tile:'rgba(152,174,208,.30)' };
function campTerrOnTile(){ return !!(typeof campTileOf === 'function' && typeof campDgN === 'function' && campTileOf(campDgN())); }

/* ══ 🧰 지형 부품 표 — 맵을 만들 때 꺼내 쓰는 요소 전부 (2026-12-08) ════════════════════════
 *   사용자: 「앞으로 지형이나 맵을 만들 때 모든 요소를 쓸 수 있게, 따로 말하지 않은 지형·칸·요소도 바로 만들 수 있게 저장해 놔 줘」.
 *   ⭐ **요소 하나 = 표 한 줄**이다. 놓는 길은 `campTerrPlace(이름, x, y, w, h)` 하나이고(칸 = 지형 칸 · 마름모 축),
 *     그 한 줄이 그림(굽기) · 통행(흐름장) · 연결성 검사까지 한꺼번에 건다. 생성기(`campTerrGen`)의 벽도 이 길로 놓는다.
 *   📖 카탈로그(뜻 · 언제 쓰나 · 견본 그림)는 **ART.md §18-11** · 견본 시트는 `node scripts/camp-terr-shot.mjs` → docs/mock/camp-terr-kit.png.
 *   표의 열:
 *     `block` — 1 = 길을 막는다(벽과 같은 자 `T.w`) · 0 = **뚫는다**(다리 — 구덩이·물 위에 놓으면 그 칸이 다시 열린다) · 없음 = 통행과 무관(바닥 장식)
 *     `up`    — 솟은 것(값 = 높이 · 절벽 높이의 배수). 뒤에서 앞으로 그리고, 바닥에 기초 자리와 그늘을 깐다.
 *     `draw(K, b)` — 그림. K = 굽기 도구(아래 `campTerrBake` 가 준다) · b = 놓인 자리 {x,y,w,h}.
 *   ⛔ 요소를 표 밖에서(굽기 안에 직접) 그리지 말 것 — 그러면 다음 맵에서 꺼내 쓸 수 없다.
 *   ⛔ 색을 새로 정하지 말 것 — 재질은 스킨(`TERR_SKIN`)에서 꺼낸다(던전이 바뀌면 같이 바뀐다). 재질과 무관한 것(물·경고색·표지등)만 `TERR_KIT_COL`.
 *   ⚠ 생성기 밖에서 놓은 것은 **지형이 다시 파일 때 사라진다**(씨앗 생성물이 아니다) — 맵에 늘 있어야 하면 `campTerrGen` 안에서 놓는다.
 *   ⚠ 시야(안개 고저)는 안 건드린다 — 벽도 시야는 안 막는다(막는 것은 고원뿐이다). */
const TERR_KIT_COL = { pit:'#0b0e13', water:'rgba(38,108,138,.90)', glint:'rgba(196,238,255,.46)', shore:'rgba(168,222,246,.62)',
  hazA:'#cfab3a', hazB:'#1a1b1e', glow:'rgba(118,230,255,.92)', halo:'rgba(118,230,255,.17)',
  road:'rgba(226,236,252,.11)', mark:'rgba(226,236,252,.34)', soot:'rgba(4,6,9,.21)' };
// 솟은 상자 — 벽·난간·기둥이 같이 쓴다. 밑동은 발판에서 절벽 높이만큼 아래다(절벽·벽의 옛 관례 그대로) · 윗면은 거기서 H 위.
function _terrBox(K, b, H, groove){
  const SW = K.SW, top = K.F - H, P = K.P, n = P(b.x, b.y, top), e = P(b.x + b.w, b.y, top), s = P(b.x + b.w, b.y + b.h, top), w = P(b.x, b.y + b.h, top);
  K.dia(K.add(SW.top), b.x, b.y, b.w, b.h, top);
  if(groove && b.w > 1.2 && b.h > 1.2){                    // 윗면의 홈 — 어두운 마름모 위에 윗면 색을 다시 얹어 **한 줄**만 남긴다
    K.dia(K.add(SW.inset), b.x + 0.28, b.y + 0.28, b.w - 0.56, b.h - 0.56, top);
    K.dia(K.add(SW.top), b.x + 0.42, b.y + 0.42, b.w - 0.84, b.h - 0.84, top); }
  const edge = K.add(SW.edge); K.band(edge, w[0], w[1], n[0], n[1], 0, K.LIP * 1.4); K.band(edge, n[0], n[1], e[0], e[1], 0, K.LIP * 1.4);   // 북쪽 두 변의 밝은 테
  K.band(K.add(SW.face), w[0], w[1], s[0], s[1], 0, H); K.band(K.add(SW.face2), s[0], s[1], e[0], e[1], 0, H);
  const seam = K.add(SW.seam), sh = Math.max(0, H - 2 * K.LIP);                  // 판 이음 — 칸 경계마다
  for(let i = 1; i < b.w; i++){ const q = P(b.x + i, b.y + b.h, top); seam.rect(q[0] - K.seamW / 2, q[1] + K.LIP, K.seamW, sh); }
  for(let j = 1; j < b.h; j++){ const q = P(b.x + b.w, b.y + j, top); seam.rect(q[0] - K.seamW / 2, q[1] + K.LIP, K.seamW, sh); }
  const lip = K.add(SW.lip); K.band(lip, w[0], w[1], s[0], s[1], 0, K.LIP); K.band(lip, s[0], s[1], e[0], e[1], 0, K.LIP);
  const line = K.add(SW.line); K.band(line, w[0], w[1], s[0], s[1], H - K.LIP, H); K.band(line, s[0], s[1], e[0], e[1], H - K.LIP, H); }
// 꺼진 자리 — 구덩이·물이 같이 쓴다. 깊이 D 만큼 내려간 바닥과, 위에서 보이는 **북쪽 두 안벽**(절벽의 거울: 솟은 것은 남쪽 면이 보이고 꺼진 것은 북쪽 면이 보인다).
function _terrSink(K, b, D, floor){
  const d = Math.min(K.dd(D), b.w * 0.6, b.h * 0.6), x = b.x, y = b.y, w = b.w, h = b.h, t = 0.11;
  K.dia(K.add(floor), x, y, w, h, 0);
  K.poly(K.add(K.SH.face2), [[x, y + h], [x, y], [x + d, y + d], [x + d, y + h]]);     // 북서 안벽 — 남동을 본다(볕)
  K.poly(K.add(K.SH.face),  [[x, y], [x + w, y], [x + w, y + d], [x + d, y + d]]);     // 북동 안벽 — 남서를 본다(그늘)
  K.poly(K.add(K.SH.line),  [[x, y], [x + w, y], [x + w, y + t], [x + t, y + t], [x + t, y + h], [x, y + h]]);   // 북쪽 두 변 — 떨어지는 모서리
  return d; }
const TERR_KIT = {
  // ── 솟은 것(길을 막는다) ──
  wall:   { block:1, up:1.0,  draw:(K, b) => _terrBox(K, b, K.F, true) },                 // 🧱 구조물 벽 — 통로를 가르는 덩어리(생성기가 쓰는 것)
  fence:  { block:1, up:0.42, draw:(K, b) => _terrBox(K, b, K.F * 0.42, false) },         // 🚧 난간·낮은 담 — 길은 막되 낮아서 뒤가 보인다(구역을 가를 때)
  pillar: { block:1, up:2.1,  draw:(K, b) => _terrBox(K, b, K.F * 2.1, true) },           // 🗼 기둥·탑신 — 좁고 높다(1~2칸 · 길목의 표지)
  rock:   { block:1, up:0.9,  draw:(K, b) => {                                            // 🪨 암반 더미 — 모서리를 깎은 자연물(판 이음·홈 없음)
    const SW = K.SW, H = K.F * 0.9, top = K.F - H, c = Math.min(0.42, b.w * 0.3, b.h * 0.3), x = b.x, y = b.y, w = b.w, h = b.h;
    const A = K.P(x + w, y + c, top), B = K.P(x + w, y + h - c, top), Cq = K.P(x + w - c, y + h, top), D = K.P(x + c, y + h, top);
    K.poly(K.add(SW.top), [[x + c, y, top], [x + w - c, y, top], [x + w, y + c, top], [x + w, y + h - c, top], [x + w - c, y + h, top], [x + c, y + h, top], [x, y + h - c, top], [x, y + c, top]]);
    K.poly(K.add(SW.edge), [[x + c, y, top], [x + w - c, y, top], [x + w - c, y + 0.13, top], [x + c + 0.13, y + 0.13, top], [x + 0.13, y + c + 0.13, top], [x, y + c, top]]);   // 볕 받는 북쪽 모서리
    K.band(K.add(SW.face2), A[0], A[1], B[0], B[1], 0, H); K.band(K.add(SW.inset), B[0], B[1], Cq[0], Cq[1], 0, H); K.band(K.add(SW.face), Cq[0], Cq[1], D[0], D[1], 0, H);
    const line = K.add(SW.line); K.band(line, A[0], A[1], B[0], B[1], H - K.LIP, H); K.band(line, B[0], B[1], Cq[0], Cq[1], H - K.LIP, H); K.band(line, Cq[0], Cq[1], D[0], D[1], H - K.LIP, H); } },
  // ── 꺼진 것(길을 막는다) ──
  pit:    { block:1, draw:(K, b) => { _terrSink(K, b, K.F * 0.9, TERR_KIT_COL.pit); } },  // 🕳 구덩이 — 못 건너는 낮은 곳(다리로 잇는다)
  water:  { block:1, draw:(K, b) => {                                                     // 💧 물·냉각수 — 얕게 꺼진 자리에 물이 찼다(물가는 밝은 테)
    const d = _terrSink(K, b, K.F * 0.34, TERR_KIT_COL.water), x = b.x, y = b.y, w = b.w, h = b.h, g = K.add(TERR_KIT_COL.glint);
    K.poly(K.add(TERR_KIT_COL.shore), [[x + d, y + d], [x + w, y + d], [x + w, y + d + 0.1], [x + d + 0.1, y + d + 0.1], [x + d + 0.1, y + h], [x + d, y + h]]);   // 물가 — 안벽이 물에 닿는 선
    for(let i = 0; i < Math.max(2, Math.round(w * h / 3)); i++){                          // 물결 — 화면에서 **가로로** 누운 짧은 빛(축에서는 대각선)
      const cx = x + d + 0.5 + K.hash(b.x * 7 + i, b.y) * (w - d - 1), cy = y + d + 0.5 + K.hash(b.y * 5 + i, b.x + 3) * (h - d - 1), l = 0.22 + K.hash(i, b.x + b.y) * 0.3;
      K.poly(g, [[cx - l, cy + l], [cx + l, cy - l], [cx + l + 0.06, cy - l + 0.06], [cx - l + 0.06, cy + l + 0.06]]); } } },
  // ── 뚫는 것 ──
  bridge: { block:0, draw:(K, b) => {                                                     // 🌉 다리·통로 판 — 구덩이·물 위에 놓으면 그 칸이 다시 열린다
    const SW = K.SW, x = b.x, y = b.y, w = b.w, h = b.h, t = 0.14, lon = w >= h, s = K.P(x + w, y + h), wq = K.P(x, y + h), e = K.P(x + w, y);
    K.band(K.add(SW.face), wq[0], wq[1], s[0], s[1], 0, K.F * 0.2); K.band(K.add(SW.face2), s[0], s[1], e[0], e[1], 0, K.F * 0.2);   // 판의 두께
    K.dia(K.add(K.SK.step[0]), x, y, w, h, 0);
    const seam = K.add(SW.seam), rail = K.add(SW.edge);
    if(lon){ for(let i = 1; i < w; i++) K.dia(seam, x + i - 0.04, y, 0.08, h, 0); K.dia(rail, x, y, w, t, 0); K.dia(rail, x, y + h - t, w, t, 0); }   // 가는 쪽으로 난간 둘 · 가로 이음
    else   { for(let j = 1; j < h; j++) K.dia(seam, x, y + j - 0.04, w, 0.08, 0); K.dia(rail, x, y, t, h, 0); K.dia(rail, x + w - t, y, t, h, 0); } } },
  // ── 바닥 장식(통행과 무관) ──
  road:   { draw:(K, b) => { const t = 0.1, lon = b.w >= b.h, m = K.add(TERR_KIT_COL.mark);  // 🛣 포장 길 — 옅게 밝은 띠 + 양옆 선(가는 방향을 말한다)
    K.dia(K.add(TERR_KIT_COL.road), b.x, b.y, b.w, b.h, 0);
    if(lon){ K.dia(m, b.x, b.y, b.w, t, 0); K.dia(m, b.x, b.y + b.h - t, b.w, t, 0); for(let i = 0.25; i < b.w - 0.4; i++) K.dia(m, b.x + i, b.y + b.h / 2 - t / 2, 0.5, t, 0); }   // 가운데 점선 — 칸마다 한 토막
    else   { K.dia(m, b.x, b.y, t, b.h, 0); K.dia(m, b.x + b.w - t, b.y, t, b.h, 0); for(let j = 0.25; j < b.h - 0.4; j++) K.dia(m, b.x + b.w / 2 - t / 2, b.y + j, t, 0.5, 0); } } },
  hazard: { draw:(K, b) => { const t = 0.34, A = K.add(TERR_KIT_COL.hazA), B = K.add(TERR_KIT_COL.hazB), x = b.x, y = b.y, w = b.w, h = b.h;   // ⚠ 경고 띠 — 둘레를 도는 노랑·검정 토막(위험 구역·기지 가장자리)
    for(let i = 0; i < w * 2; i++){ const q = i % 2 ? B : A, l = Math.min(0.5, w - i * 0.5); K.dia(q, x + i * 0.5, y, l, t, 0); K.dia(q, x + i * 0.5, y + h - t, l, t, 0); }
    for(let j = 1; j < h * 2 - 1; j++){ const q = j % 2 ? B : A; K.dia(q, x, y + j * 0.5, t, 0.5, 0); K.dia(q, x + w - t, y + j * 0.5, t, 0.5, 0); } } },
  pad:    { draw:(K, b) => { const t = 0.13, m = K.add(TERR_KIT_COL.mark), x = b.x, y = b.y, w = b.w, h = b.h, c = 0.55;   // 🔲 표지 판 — 가는 테 + 모서리 꺾쇠 + 가운데 불빛(착륙장·거점 자리)
    K.dia(K.add(TERR_KIT_COL.road), x, y, w, h, 0);
    K.dia(m, x, y, w, t, 0); K.dia(m, x, y + h - t, w, t, 0); K.dia(m, x, y + t, t, h - 2 * t, 0); K.dia(m, x + w - t, y + t, t, h - 2 * t, 0);
    const k = K.add('rgba(226,236,252,.62)'); for(const q of [[x, y], [x + w - c, y], [x, y + h - c], [x + w - c, y + h - c]]){ K.dia(k, q[0], q[1], c, t * 1.6, 0); K.dia(k, q[0], q[1], t * 1.6, c, 0); }
    K.dia(K.add(TERR_KIT_COL.halo), x + w / 2 - 0.7, y + h / 2 - 0.7, 1.4, 1.4, 0); K.dia(K.add(TERR_KIT_COL.glow), x + w / 2 - 0.22, y + h / 2 - 0.22, 0.44, 0.44, 0); } },
  vent:   { draw:(K, b) => { const SW = K.SW, x = b.x, y = b.y, w = b.w, h = b.h;   // ♨ 환기구 — 어두운 구멍 위의 **밝은 살**(바닥에 박힌 설비 · 살이 어두우면 그냥 구멍으로 읽힌다)
    K.dia(K.add(SW.edge), x, y, w, h, 0); K.dia(K.add(TERR_KIT_COL.pit), x + 0.13, y + 0.13, w - 0.26, h - 0.26, 0);
    const sl = K.add(SW.top);                                                             // ⚠ 구멍 **뒤에** 더한다 — 경로는 더한 차례대로 칠한다(앞에 더하면 구멍이 살을 덮는다)
    for(let j = 0.36; j < h - 0.3; j += 0.42) K.dia(sl, x + 0.26, y + j, w - 0.52, 0.15, 0); } },
  light:  { draw:(K, b) => { const cx = b.x + b.w / 2, cy = b.y + b.h / 2;                 // 💡 바닥 표지등 — 길·입구를 짚는 작은 불
    K.dia(K.add(TERR_KIT_COL.halo), cx - 0.75, cy - 0.75, 1.5, 1.5, 0); K.dia(K.add(TERR_KIT_COL.glow), cx - 0.2, cy - 0.2, 0.4, 0.4, 0); } },
  scorch: { draw:(K, b) => { const c = K.P(b.x + b.w / 2, b.y + b.h / 2), rx = (b.w + b.h) * K.T.K * K.T.cw / 4, ry = (b.w + b.h) * K.T.K * K.T.ch / 8;   // 🔥 그을음 — 겹쳐 진해지는 타원 셋(폭발 자국·불탄 자리)
    for(const k of [1, 0.7, 0.42]) K.add(TERR_KIT_COL.soot).ellipse(c[0], c[1], rx * k, ry * k, 0, 0, Math.PI * 2); } },
  rubble: { draw:(K, b) => { const SW = K.SW, dk = K.add('rgba(4,6,9,.42)'), a = K.add(SW.face2), t = K.add(SW.edge), n = Math.max(3, Math.round(b.w * b.h * 1.5));   // 🧱 잔해 — 흩어진 돌 조각(무너진 자리 · 자원 둘레)
    for(let i = 0; i < n; i++){ const cx = b.x + 0.3 + K.hash(b.x * 3 + i, b.y + 1) * (b.w - 0.6), cy = b.y + 0.3 + K.hash(b.y * 3 + i, b.x + 2) * (b.h - 0.6), r = 0.13 + K.hash(i, b.x * 5 + b.y) * 0.17, up = -K.F * 0.16;
      K.poly(dk, [[cx - r, cy + 0.1], [cx, cy - r + 0.1], [cx + r + 0.1, cy], [cx + 0.1, cy + r + 0.1]]);
      K.poly(a, [[cx - r, cy, up], [cx - r * 0.2, cy - r, up], [cx + r, cy - r * 0.4, up], [cx + r, cy - r * 0.4], [cx + r * 0.6, cy + r * 0.7], [cx - r * 0.3, cy + r * 0.8], [cx - r, cy]]);
      K.poly(t, [[cx - r, cy, up], [cx - r * 0.2, cy - r, up], [cx + r, cy - r * 0.4, up], [cx + r * 0.6, cy + r * 0.7, up], [cx - r * 0.3, cy + r * 0.8, up]]); } } },
};
/* 🧰 **놓기 — 요소를 맵에 올리는 유일한 길.** (x,y) = 지형 칸(마름모 축 · `_terrU/_terrV` 로 격자 좌표에서 바꾼다) · (w,h) = 칸 수.
 *   막는 요소는 벽과 같은 표(`T.w`)에 찍고, 다리는 그 칸을 다시 연다. 그림·흐름장은 다음 프레임에 다시 만든다.
 *   ⚠ 벽은 `T.blobs` 에(연결성 검사가 「막혔으면 마지막 덩어리부터 걷는다」), 나머지는 `T.props` 에 든다.
 *   ⚠ **길을 막아도 되는지는 부르는 쪽이 본다** — 막는 요소를 놓은 뒤에는 `campTerrConnected()` 로 길이 남았는지 확인할 것. */
function campTerrPlace(kind, x, y, w, h){
  const T = CAMPT, def = TERR_KIT[kind]; if(!T || !def) return null;
  const b = { k:kind, x:x, y:y, w:w, h:h };
  if(def.block != null) for(let yy = Math.floor(y); yy < y + h; yy++) for(let xx = Math.floor(x); xx < x + w; xx++)
    if(xx >= 0 && yy >= 0 && xx < T.cols && yy < T.rows) T.w[yy * T.cols + xx] = def.block ? 1 : 0;
  (kind === 'wall' ? T.blobs : T.props).push(b);
  T._blk = null; T._flow = null; T.bake = null;
  return b; }

// ── 굽기 ──────────────────────────────────────────────────────────────────
/* 지형 전체를 **경로 묶음**으로 만든다 — 지형이 바뀔 때만 부른다. 좌표는 격자 좌표 그대로다(그릴 때 뷰 변환을 건다).
 *   📏 `_terrBakes` 는 **몇 번 구웠나**다(스모크가 잰다). 프레임마다 늘면 서명이 흔들린다는 뜻이다
 *     (2026-09-10 에 그 때문에 화면이 멎었다 — 그때는 비트맵이었지만 가드는 그대로 둔다). */
let _terrBakes = 0;
function campTerrBake(){
  _terrBakes++;
  const T = CAMPT; if(!T || typeof Path2D === 'undefined') return null;
  const S = T.S, nD = S.length, dMin = T.dMin, SK = campTerrSkin(), SH = SK.hi, SW = SK.wall;
  const out = [], add = col => { const p = new Path2D(); out.push([p, col]); return p; };
  const SHADE = 'rgba(0,0,0,.18)', sdy = TERR_SHADOW, sdx = sdy * 2 * T.cw / T.ch;   // 🌒 그림자 = 남서(↙)로 민 그림 · 2:1 대각선
  const seamW = 0.0022;                                                             // 판 이음의 굵기(격자 gx · 화면 1px 남짓)
  // 선분 (x0,y0)→(x1,y1) 을 수직으로 a~b 만큼 내린 띠
  const band = (p, x0, y0, x1, y1, a, b) => { p.moveTo(x0, y0 + a); p.lineTo(x1, y1 + a); p.lineTo(x1, y1 + b); p.lineTo(x0, y0 + b); p.closePath(); };
  const px = k => _terrPX(T, k + dMin), py = k => _terrPY(T, S[k] + 1);   // 밑변 꺾은선의 k 번째 점(= 그 열 테두리 칸의 남 꼭짓점)
  // 🏔 고원 윗면 — 위 끝에서 밑변 꺾은선까지 한 폴리곤
  { const p = add(TERR_HI_TOP[campTerrOnTile() ? 'tile' : 'scene']), yTop = T.wy0 - 0.5;
    p.moveTo(px(0), yTop); for(let k = 0; k < nD; k++) p.lineTo(px(k), py(k)); p.lineTo(px(nD - 1), yTop); p.closePath(); }
  /* 🏔 절벽 앞면 — 꺾은선을 수직으로 내린 띠. **이게 없으면 높이로 안 읽힌다.**
   *   오른쪽으로 갈수록 내려가는 변(↘)은 남서를 보는 면이라 그늘, 올라가는 변(↗)은 남동을 보는 면이라 볕이다.
   *   🚪 오르막 자리는 뺀다 — 거기는 떨어지는 데가 아니다. ⚠ 테(윗입술)도 같이 걷는다:
   *     안 걷으면 밝은 선이 입구를 가로질러 「구멍에 뚜껑을 덮은」 꼴이 된다(2026-09-11). */
  const gap = new Uint8Array(nD);                          // gap[k] = 선분 k→k+1 이 오르막이다
  for(const q of T.ramps){ q.a = q.down ? q.c0 - 1 : q.c0; q.b = q.down ? q.c1 : q.c1 + 1;   // ↘ 구간은 칸의 왼쪽 변, ↗ 구간은 오른쪽 변이 드러난다
    for(let k = q.a; k < q.b; k++) gap[k] = 1; }
  { const shade = add(SHADE), rim = add('rgba(226,236,252,.11)');   // ⚠ 그림자가 **먼저**다(앞면이 그 위에 선다)
    const fa = add(SH.face), fb = add(SH.face2), seam = add(SH.seam), lip = add(SH.lip), line = add(SH.line);
    for(let k = 0; k + 1 < nD; k++){ if(gap[k]) continue;
      const x0 = px(k), y0 = py(k), x1 = px(k + 1), y1 = py(k + 1), sw = S[k + 1] > S[k];   // sw = 남서를 보는 면(↘ · 그늘)
      if(sw){ const f = TERR_FACE - TERR_LIP;              // 🌒 그늘 면의 밑동에서 남서로 눕는 그림자(한 방향으로만 감는다 — 겹쳐도 진해지지 않는다)
        shade.moveTo(x0, y0 + f); shade.lineTo(x1, y1 + f); shade.lineTo(x1 - sdx, y1 + f + sdy); shade.lineTo(x0 - sdx, y0 + f + sdy); shade.closePath(); }
      band(rim, x0, y0, x1, y1, -TERR_RIM, 0);             // 윗면 가장자리 — 끝으로 갈수록 한 번 더 밝다
      band(sw ? fa : fb, x0, y0, x1, y1, 0, TERR_FACE);
      if(k % TERR_SEAM === 0 && !(k > 0 && gap[k - 1])) seam.rect(x0 - seamW / 2, y0 + TERR_LIP, seamW, TERR_FACE - 2 * TERR_LIP);   // 판 이음
      band(lip, x0, y0, x1, y1, 0, TERR_LIP);              // 윗입술 — 「여기서 떨어진다」
      band(line, x0, y0, x1, y1, TERR_FACE - TERR_LIP, TERR_FACE); } }   // 발치 그늘
  /* 🚪 **오르막** — 절벽에 난 **틈**이다. 고원 끝(밑변 꺾은선)에서 낮은 땅으로 **변에 수직으로**(대각선) 내려간다.
   *   ⛔⛔ 꺾은선 **위**(고원 안)에서 그리기 시작하지 말 것 — 고원과 다른 것은 무엇이든
   *     「고원에 올려놓은 상자」로 읽힌다(2026-09-11 실측 · 세 번 헛돌았다).
   *   🪜 **진짜 계단이다**(2026-12-08 사용자: 「오르막 계단을 개편」). 그 게임의 오르막에서 가져온 것은 셋이다:
   *     멀리서는 **「밝은 절벽 테가 끊긴 틈」**으로 읽힌다 · 방향은 **변에 수직인 대각선**(남쪽으로만 내려간다) ·
   *     **위가 밝고 아래로 어두워진다**. 양옆 장식·난간은 버렸다. 옛 그림은 반투명 띠 셋이라 바닥이 비쳐
   *     「유리판」으로 보였다 → **불투명한 입체**로 바꿨다. 단마다 둘로 선다:
   *       · **디딤판** = 바깥(변에 수직)으로 한 뼘 나간 평평한 면 — 위가 밝고 아래로 갈수록 그늘(`step`)
   *       · **챌판** = 그 끝에서 **수직으로** 내려가는 면 — 절벽 앞면과 같은 볕·그늘 규칙(`rise`)
   *     단 높이의 합 = 절벽 높이 · 나간 길이의 합 = `TERR_RAMP_DROP` 이라 꼭대기는 절벽 윗선, 바닥은 저지에 닿는다.
   *   ⭐ 읽히게 하는 것: ① **단 셋**(「걸어 내려간다」) ② 단 사이의 **어두운 챌판**(밝은 선을 쓰면 사다리 가로대가 된다)
   *     ③ **톱니 옆면**(계단 입체의 옆구리 — 꼭대기는 폭 0 · 아래로 벌어진다 · ⛔ 폭이 일정한 띠는 난간이 된다).
   *   🔷 옆면은 **보이는 쪽 하나**만 그린다 — ↘ 변(남서를 보는 절벽)에 난 계단은 오른쪽 옆구리(남동 · 볕)가,
   *     ↗ 변에 난 계단은 왼쪽 옆구리(남서 · 그늘)가 보인다. 반대쪽은 계단에 가려 안 보이는 면이다.
   *   🧹 발치에는 **착지 자리**를 옅게 깐다(계단 아래 반 뼘 · 닳아 밝아진 바닥) — 낮은 땅에서 「여기가 입구」가 보인다. */
  { const N = TERR_RAMP_STEPS, ky = TERR_RAMP_DROP, kx = ky * 2 * T.cw / T.ch, F = TERR_FACE;   // 바깥(변에 수직) 방향 = 2:1 대각선
    const treads = SK.step.map(add), riseA = add(SK.rise[0]), riseB = add(SK.rise[1]);
    const sideA = add(SH.face), sideB = add(SH.face2), foot = add('rgba(8,11,17,.46)'), land = add('rgba(226,236,252,.10)');
    for(const q of T.ramps){
      const x0 = px(q.a), y0 = py(q.a), x1 = px(q.b), y1 = py(q.b), ox = (q.down ? -kx : kx) / N, oy = ky / N, fy = F / N;
      const rise = q.down ? riseB : riseA;                 // ↘ 변의 챌판은 남서를 본다(그늘) · ↗ 변은 남동(볕)
      // 착지 자리 — 계단이 끝나는 선에서 한 단 더 나간 띠(바닥 위 · 맨 먼저)
      { const bx = ox * N, by = oy * N + F;
        land.moveTo(x0 + bx, y0 + by); land.lineTo(x1 + bx, y1 + by); land.lineTo(x1 + bx + ox * 1.6, y1 + by + oy * 1.6); land.lineTo(x0 + bx + ox * 1.6, y0 + by + oy * 1.6); land.closePath(); }
      for(let g = 0; g < N; g++){ const bx = ox * g, by = (oy + fy) * g, t = treads[Math.min(g, treads.length - 1)];
        t.moveTo(x0 + bx, y0 + by); t.lineTo(x1 + bx, y1 + by); t.lineTo(x1 + bx + ox, y1 + by + oy); t.lineTo(x0 + bx + ox, y0 + by + oy); t.closePath();   // 디딤판
        band(rise, x0 + bx + ox, y0 + by + oy, x1 + bx + ox, y1 + by + oy, 0, fy); }                                                                // 챌판
      band(foot, x0 + ox * N, y0 + (oy + fy) * N, x1 + ox * N, y1 + (oy + fy) * N, -TERR_LIP * 0.8, TERR_LIP * 0.6);   // 맨 아래 단이 바닥에 닿는 선
      // 톱니 옆면 — 꼭대기 끝점에서 계단을 따라 내려갔다가 바닥으로 돌아온다
      const ex = q.down ? x1 : x0, ey = q.down ? y1 : y0, sd = q.down ? sideB : sideA;
      sd.moveTo(ex, ey);
      for(let g = 0; g < N; g++){ sd.lineTo(ex + ox * (g + 1), ey + (oy + fy) * g + oy); sd.lineTo(ex + ox * (g + 1), ey + (oy + fy) * (g + 1)); }
      sd.lineTo(ex, ey + F); sd.closePath(); } }
  /* 🧱🧰 **놓인 요소** — 벽(`T.blobs`)과 그 밖의 부품(`T.props`)을 부품 표(`TERR_KIT`)로 그린다.
   *   순서: ① 바닥에 붙은 것(꺼진 것 · 다리 · 장식 — 놓인 차례대로) ② 솟은 것의 **기초 자리와 그늘**(전부 먼저 — 이웃의 그늘이
   *   벽 위로 올라타지 않게) ③ 솟은 것을 **뒤에서 앞으로**(앞 덩어리가 뒤 덩어리의 앞면을 가린다).
   *   🏗 벽의 그림(2026-12-08 개편 · 사용자: 「주변 벽 구역」): 옛 그림은 한 톤의 어두운 상자라 「바닥에 놓인 뚜껑」이었다. 넷을 더했다 —
   *     기초 자리(밑동 둘레 바닥이 한 뼘 어둡다) · 남서로 눕는 옅은 그늘 · 윗면의 홈 한 줄 · 앞면의 판 이음.
   *     ⛔ 윗면을 바닥보다 어둡게 되돌리지 말 것(구멍으로 읽힌다 — 솟은 것은 볕을 받는다 · 조사: 구조물 벽은 밝은 윗면 + 어두운 바닥). */
  { const VX = (x, y) => ((T.i0 + T.K * x) - (T.j0 + T.K * y)) * T.cw / 2, VY = (x, y) => T.top + ((T.i0 + T.K * x) + (T.j0 + T.K * y)) * T.ch / 4;
    const P = (x, y, dy) => [VX(x, y), VY(x, y) + (dy || 0)];
    const poly = (p, pts) => { pts.forEach((q, i) => { const c = P(q[0], q[1], q[2]); if(i) p.lineTo(c[0], c[1]); else p.moveTo(c[0], c[1]); }); p.closePath(); };
    const dia = (p, x, y, w, h, dy) => poly(p, [[x, y, dy], [x + w, y, dy], [x + w, y + h, dy], [x, y + h, dy]]);
    const hash = (a, b) => { let h = Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const K = { T:T, SK:SK, SH:SH, SW:SW, F:TERR_FACE, LIP:TERR_LIP, seamW:seamW, add:add, band:band, P:P, poly:poly, dia:dia, hash:hash,
                dd:D => D / (T.K * T.ch / 2) };              // 화면에서 수직으로 D 내린 것 = 축에서 (x,y) 둘 다 이만큼
    const items = T.blobs.concat(T.props || []), kitOf = b => TERR_KIT[b.k] || TERR_KIT.wall;
    for(const b of items) if(!kitOf(b).up) kitOf(b).draw(K, b);
    const ups = items.filter(b => kitOf(b).up).sort((a, c) => (a.x + a.y) - (c.x + c.y));
    { const apron = add('rgba(6,9,14,.24)'), shade = add(SHADE);
      for(const b of ups){ const k = kitOf(b).up, top = TERR_FACE * (1 - k), ox = sdx * Math.min(1.6, k), oy = sdy * Math.min(1.6, k);
        dia(apron, b.x - 0.4, b.y - 0.4, b.w + 0.8, b.h + 0.8, TERR_FACE);
        const n = P(b.x, b.y, top), e = P(b.x + b.w, b.y, top), s2 = P(b.x + b.w, b.y + b.h, TERR_FACE), w = P(b.x, b.y + b.h, top);
        shade.moveTo(n[0] - ox, n[1] + oy); shade.lineTo(e[0] - ox, e[1] + oy); shade.lineTo(e[0] - ox, e[1] - top + TERR_FACE + oy);   // 실루엣(윗면 + 앞면)을 남서로 민 것
        shade.lineTo(s2[0] - ox, s2[1] + oy); shade.lineTo(w[0] - ox, w[1] - top + TERR_FACE + oy); shade.lineTo(w[0] - ox, w[1] + oy); shade.closePath(); } }
    for(const b of ups) kitOf(b).draw(K, b); }
  T.bake = { paths:out }; return T.bake; }

// ── 화면에 그리기 ──────────────────────────────────────────────────────────
/* 캔버스는 **`.bmap` 안 · z-index 1**(⛰ 옛 .bHill 과 같은 자리 = 「지형은 엔티티 아래」).
 *   ⚠ `renderBuildTab` 이 #cstMain 을 innerHTML 로 통째로 갈아 끼우므로 매 프레임 사라진다 —
 *     같은 요소를 **다시 꽂는다**. ⛔ 새로 만들지 말 것. */
let _terrCv = null;
function campTerrCanvas(){
  const map = document.querySelector('#cstMain .bmap'); if(!map) return null;
  if(!_terrCv){ _terrCv = document.createElement('canvas'); _terrCv.className = 'bmapTerr'; }
  if(_terrCv.parentNode !== map){ const fl = map.querySelector('.bmapFloor');
    if(fl && fl.nextSibling) map.insertBefore(_terrCv, fl.nextSibling); else map.insertBefore(_terrCv, map.firstChild); }
  return _terrCv; }
/* 🌫 켜고 끄기 — 던전이면 만들고 캠프(집)면 버린다. campFogSync 와 같은 규약. */
function campTerrOn(){ return (typeof campDgN === 'function') && campDgN() > 0; }
/* ⭐ **범위는 안개에서 받아 온다**(`G.tech.fog.wy0/wy1`).
 *   ⛔ `campFogTop()` 을 여기서 다시 부르지 말 것 — 그 값은 적 기지 배치의 흔들림을 타서
 *     프레임마다 미세하게 달라진다. 서명이 그때마다 바뀌면 **매 프레임 다시 판다**.
 *   ⚠ 서명에 **칸 높이(ch)** 가 든다 — 마름모 칸은 화면 비율을 타므로 화면이 바뀌면 다시 파야 한다. */
function campTerrSync(){
  const f = (typeof G !== 'undefined' && G.tech) ? G.tech.fog : null;
  // ⚠ 안개가 **꺼져 있어도** 지형은 남는다 — 범위만 빌리는 것이지 안개에 딸린 층이 아니다.
  if(!campTerrOn() || !f){
    CAMPT = null; if(_terrCv && _terrCv.parentNode) _terrCv.parentNode.removeChild(_terrCv);
    // 🧹 **집으로 돌아왔으면 안개의 고저도 걷는다**(2026-09-10 스모크가 잡았다).
    //   ⚠ **우리가 심어 둔 것일 때만** 지운다 — 안 그러면 관리자 탭의 테스트 언덕(TECH_HILL)까지 지운다.
    if(_terrPushed && f){ f.height.fill(0); _terrPushed = false; }
    return false; }
  const C0 = (typeof campState === 'function') ? campState() : null;
  const dg = campDgN(), seed = (C0 && C0.foeSeed) || 1;
  const wy0 = (f.wy0 == null ? 0 : f.wy0), wy1 = (f.wy1 == null ? 1 : f.wy1);
  const ph = (typeof campFloorPhase === 'function') ? campFloorPhase() : { i:0, j:0 };
  const sig = dg + '/' + seed + '/' + wy0.toFixed(4) + '/' + wy1.toFixed(4) + '/' + _techCH().toFixed(6) + '/' + ph.i + ',' + ph.j + '/' + (campTerrOnTile() ? 'T' : 'S');
  if(CAMPT && CAMPT.sig === sig) return true;
  campTerrInit(wy0, wy1); campTerrGen(dg, seed); CAMPT.sig = sig;
  campTerrPushHeight(f);   // 👁 지형이 새로 생겼으면 안개의 고저도 갈아 끼운다(씨앗이 바뀌면 절벽 자리도 바뀐다)
  return true; }
/* ══ 👁 시야 차단 — 안개에 고저를 준다 (2026-09-10 · 2단계) ═══════════════════════════
 *   ⭐ **막는 일은 이미 엔진이 한다** — `_fogReveal` 의 `if(!air && fogHeightAt(...)>vh) continue;`
 *     한 줄이 「저지 → 고지」를 이미 자르고 있었다. 새로 만든 것은 **배열을 채우는 함수 둘**뿐이다.
 *     ⛔ 차단 규칙을 새로 짜지 말 것.
 *   🔷 안개 칸은 네모 · 지형 칸은 마름모다 — 안개 칸의 **중심이 든 지형 칸**의 높이를 준다.
 *   🚪 **램프는 「낮은 쪽」으로 친다.** 비탈이니 아래에서 보이는 것이 맞고, 그래야 올라갈 길이 보인다.
 *     ⛔ 램프를 고지로 치지 말 것 — 통로가 통째로 어둠에 잠겨 「어디로 올라가나」가 사라진다.
 *   ⚠ 공중 유닛은 지형을 무시한다(엔진이 `air` 로 이미 가른다). */
let _terrPushed = false;   // 우리가 안개에 고저를 심어 두었나(집으로 돌아갈 때 걷기 위해)
function campTerrPushHeight(fog){
  const f = fog || ((typeof G !== 'undefined' && G.tech) ? G.tech.fog : null);
  const T = CAMPT;
  if(!f || !T) return 0;
  const y0 = (f.wy0 == null ? 0 : f.wy0), span = (f.wy1 == null ? 1 : f.wy1) - y0;
  let n = 0;
  for(let fy = 0; fy < f.rows; fy++) for(let fx = 0; fx < f.cols; fx++){
    const i = campTerrIdxAt((fx + 0.5) / f.cols, y0 + ((fy + 0.5) / f.rows) * span);
    const h = (i < 0) ? 1 : (T.r[i] ? 0 : T.h[i]);   // 🚪 램프 = 비탈 → 낮은 쪽 · 격자 밖 = 높다(campTerrHiAt 과 같은 규약)
    f.height[fy * f.cols + fx] = h; if(h) n++; }
  /* 🚪 **오르막 칸이 든 안개 칸은 반드시 낮다** — 두 격자가 어긋나 있어서, 중심만 읽으면 오르막 칸의 넷 중 하나가
   *   옆 고지 칸으로 읽혀 **통로가 어둠에 잠긴다**(2026-12-08 실측 300판: 오르막 2,700칸 중 661칸). */
  for(let i = 0; i < T.r.length; i++){ if(!T.r[i]) continue;
    const fx = Math.floor(T.cx[i] * f.cols), fy = Math.floor((T.cy[i] - y0) / span * f.rows);
    if(fx < 0 || fy < 0 || fx >= f.cols || fy >= f.rows) continue;
    const j = fy * f.cols + fx; if(f.height[j]){ f.height[j] = 0; n--; } }
  _terrPushed = true;
  return n; }
/* 👁 **엔진이 부르는 훅** — `techFogInit` 이 격자를 새로 판 직후. 캠프 밖에서는 스스로 빠진다.
 *   ⚠ 여기서 `campTerrSync` 만 부르고 끝내면 안 된다 — 지형 서명이 그대로면 sync 는 아무것도
 *     안 하는데, **안개는 방금 새로 파여 높이가 0**이다. 그래서 늘 다시 밀어 넣는다. */
function campTerrHeightFill(f){
  if(!f || !campTerrSync()) return 0;
  return campTerrPushHeight(f); }

/* ══ 🚶 길막기 — 전장 흐름장 (2026-09-11 · 3단계) ══════════════════════════════════
 * ⛔ **먼저 두 번 실패했다. 되돌리기 전에 여기를 읽을 것.**
 *   ① 2026-09-05 — 건물을 「원형 장애물」로 만들어 국소 회피에 맡겼다 → **아군이 갇혔다**
 *     (의무병이 아군에게서 1152 → 1387 로 멀어졌다 · 19-camp.js 3017). 길찾기가 없으면 뒤로 길이 안 난다.
 *   ② 2026-09-10 — 지형을 **`_techNavRects` 에 얹어** 기지의 A\*(`_techFindPath`)를 빌리려 했다 →
 *     **또 갇혔다.** 원인은 그 함수가 **기지 격자 전용**이라는 것이다: 노드를 고를 때 `p[1]>0.12` 로
 *     거르므로(16-build.js) **격자 위 지형의 꼭짓점이 전부 버려진다** — 장애물은 보되 **돌아갈 모서리가
 *     하나도 안 생긴다.** 실측 A/B 6판: 지형 끔 6/6 전진 · 지형 켬 **4/6**(두 판은 반대로 가서 굳었다).
 *   ⛔ 그래서 지형을 `_techNavRects` 에 넣지 말 것. 16-build.js 도 못 고친다(관리자 탭·오토배틀 공유).
 *
 * ⭐ **그래서 전장은 제 길찾기를 갖는다 — 지형 격자 위의 흐름장이다.**
 *   목적지 칸마다 **BFS 거리 지도**를 한 장 만들고(캐시), 유닛은 제 칸에서 **내리막**만 따라간다.
 *   · 유닛 수에 비례하지 않는다(지도 한 장을 전군이 나눠 읽는다)
 *   · y 제한이 없다(격자 위 적 기지까지 같은 격자다)
 *   · 지형은 안 변하니 목적지당 **한 번만** 계산한다
 *   ⚠ **목표를 바꾸기만 한다** — 그 뒤의 건물 회피(`_techFindPath`)는 그대로 돈다. 두 길찾기가
 *     각자 제 일만 한다: 지형은 흐름장, 건물은 A\*. ⛔ 하나로 합치려 하지 말 것.
 *   ⚠ **밀어내기는 하지 않는다** — 억지로 밀려 들어간 유닛도 흐름을 타고 스스로 나온다(①의 교훈).
 */
const TERR_WAY_NEAR  = 1;    // 🎯 우회점을 최대 몇 칸 앞까지 줄까 — 실측으로 고른 값(표는 ARCHITECTURE §지형층)
const TERR_WAY_STEPS = 28;    // 흐름을 따라 앞을 내다보는 칸 수(끈 당기기)
const TERR_FLOW_KEEP = 8;     // 들고 있는 흐름장 수(목적지별)
const TERR_SEG_MAX   = 400;   // 직선 판정에서 훑는 칸 수 상한(격자가 170×170 쯤이라 |dx|+|dy| 는 340 을 못 넘는다)

function campTerrIdxAt(gx, gy){
  const T = CAMPT; if(!T) return -1;
  const x = Math.floor(_terrU(T, gx, gy)), y = Math.floor(_terrV(T, gx, gy));
  return (x < 0 || y < 0 || x >= T.cols || y >= T.rows) ? -1 : y * T.cols + x; }
/* 직선이 지형에 막히나 — **선이 지나는 칸을 빠짐없이 훑는다**(격자 행진 · Amanatides–Woo).
 *   ⛔⛔ **선 위에 점을 찍어 보는 방식으로 되돌리지 말 것**(2026-09-11 실측). 절벽 테두리는
 *     **한 칸 두께**라 선이 그 한 칸을 **점 사이로 건너뛴다** — 막혔는데 「안 막혔다」가 되어
 *     우회가 아예 안 걸리고 유닛이 절벽을 그대로 통과했다(절벽 통과 614회 중 **38.8%** 가 이것이었다).
 *     점을 더 촘촘히 찍는 것으로는 못 고친다: 칸 모서리를 스치므로 어떤 간격에도 빈틈이 남는다.
 *   ⚠ 이 방식은 **더 엄하다** — 모서리를 스치기만 해도 「막혔다」가 된다. 그래서 `campTerrWay` 가
 *     더 자주 걸리고(우회가 늘고) 끈 당기기의 웨이포인트도 짧아진다. 둘 다 의도한 것이다.
 *   ⚠ 벽에 바싹 붙으면 **바로 옆 칸도 「안 보인다」**가 되는데, 그 자리는 `campTerrWay` 의
 *     `best < 0 → first` 안전망이 받는다(거기 주석 참고 · 빼면 유닛이 선다).
 *   ⚠ 매 프레임 유닛마다 불리므로 상한을 둔다. */
function campTerrSegBlocked(x0, y0, x1, y1){
  const T = CAMPT; if(!T) return false;
  const m = campTerrMask(), C = T.cols, W = T.rows;
  const ax = _terrU(T, x0, y0), ay = _terrV(T, x0, y0);       // 칸 단위 실수 좌표로
  const bx = _terrU(T, x1, y1), by = _terrV(T, x1, y1);
  const dx = bx - ax, dy = by - ay;
  let cx = Math.floor(ax), cy = Math.floor(ay);
  const ex = Math.floor(bx), ey = Math.floor(by);
  const hit = (x, y) => (x >= 0 && y >= 0 && x < C && y < W) ? m[y * C + x] : 0;
  if(hit(cx, cy)) return true;
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
  const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity;         // 한 칸 건너는 데 드는 t
  const tdy = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  let tmx = dx !== 0 ? (dx > 0 ? (cx + 1 - ax) : (ax - cx)) * tdx : Infinity;
  let tmy = dy !== 0 ? (dy > 0 ? (cy + 1 - ay) : (ay - cy)) * tdy : Infinity;
  for(let g = 0; g < TERR_SEG_MAX; g++){
    if(cx === ex && cy === ey) return false;
    if(tmx < tmy){ cx += sx; tmx += tdx; } else { cy += sy; tmy += tdy; }
    if(hit(cx, cy)) return true; }
  return false; }
/* 목적지 칸 → 거리 지도(BFS). ⚠ 목적지가 막힌 칸이면(건물이 절벽 테두리에 섰다) **둘레에서** 시작한다. */
function campTerrFlow(goal){
  const T = CAMPT; if(!T) return null;
  if(!T._flow) T._flow = new Map();
  const hit = T._flow.get(goal); if(hit) return hit;
  const C = T.cols, W = T.rows, n = C * W, m = campTerrMask();
  const dist = new Int32Array(n).fill(-1), q = [];
  const seed = i => { if(i >= 0 && i < n && dist[i] < 0 && !m[i]){ dist[i] = 0; q.push(i); } };
  seed(goal);
  if(!q.length){ const gx = goal % C, gy = (goal / C) | 0;
    for(let r = 1; r <= 4 && !q.length; r++)
      for(let dy = -r; dy <= r; dy++) for(let dx = -r; dx <= r; dx++){
        if(Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = gx + dx, y = gy + dy; if(x < 0 || y < 0 || x >= C || y >= W) continue;
        seed(y * C + x); } }
  for(let p = 0; p < q.length; p++){
    const i = q[p], x = i % C, y = (i / C) | 0, d = dist[i] + 1;
    if(x > 0    && dist[i - 1] < 0 && !m[i - 1]){ dist[i - 1] = d; q.push(i - 1); }
    if(x < C - 1 && dist[i + 1] < 0 && !m[i + 1]){ dist[i + 1] = d; q.push(i + 1); }
    if(y > 0    && dist[i - C] < 0 && !m[i - C]){ dist[i - C] = d; q.push(i - C); }
    if(y < W - 1 && dist[i + C] < 0 && !m[i + C]){ dist[i + C] = d; q.push(i + C); } }
  if(T._flow.size >= TERR_FLOW_KEEP) T._flow.delete(T._flow.keys().next().value);
  T._flow.set(goal, dist);
  return dist; }
function _terrDownhill(i, d){
  const T = CAMPT, C = T.cols, W = T.rows, x = i % C, y = (i / C) | 0;
  let best = -1, bd = d[i];
  const try_ = j => { if(j >= 0 && j < C * W && d[j] >= 0 && d[j] < bd){ bd = d[j]; best = j; } };
  if(x > 0) try_(i - 1); if(x < C - 1) try_(i + 1);
  if(y > 0) try_(i - C); if(y < W - 1) try_(i + C);
  return best; }
/* 🚶 **다음에 향할 지점** — 지형이 직선을 안 막으면 `null`(아무것도 안 바꾼다).
 *   막으면 흐름을 따라가며 **직선이 통하는 가장 먼 칸**을 돌려준다(끈 당기기 — 계단식 경로 제거). */
function campTerrWay(gA, gB){
  const T = CAMPT; if(!T) return null;
  if(!campTerrSegBlocked(gA.gx, gA.gy, gB.gx, gB.gy)) return null;
  const goal = campTerrIdxAt(gB.gx, gB.gy), from = campTerrIdxAt(gA.gx, gA.gy);
  if(goal < 0 || from < 0) return null;
  const d = campTerrFlow(goal); if(!d) return null;
  let cur = from;
  if(d[cur] < 0){                       // 내가 막힌 칸에 밀려 들어갔다 → 가장 가까운 갈 수 있는 칸으로
    const C = T.cols, W = T.rows, x = cur % C, y = (cur / C) | 0; let pick = -1, pd = 1e9;
    for(let r = 1; r <= 3 && pick < 0; r++)
      for(let dy = -r; dy <= r; dy++) for(let dx = -r; dx <= r; dx++){
        const nx = x + dx, ny = y + dy; if(nx < 0 || ny < 0 || nx >= C || ny >= W) continue;
        const j = ny * C + nx; if(d[j] < 0 || d[j] >= pd) continue; pd = d[j]; pick = j; }
    if(pick < 0) return null; cur = pick; }
  let best = -1, first = -1, step = cur;
  const u0 = _terrU(T, gA.gx, gA.gy), v0 = _terrV(T, gA.gx, gA.gy);
  for(let k = 0; k < TERR_WAY_STEPS; k++){
    const nx = _terrDownhill(step, d); if(nx < 0) break; step = nx;
    if(first < 0) first = nx;
    if(campTerrSegBlocked(gA.gx, gA.gy, T.cx[step], T.cy[step])) break;   // 여기서부터는 안 보인다 → 앞의 것이 답
    best = step;
    if(d[step] === 0) break;
    /* 🎯 **너무 멀리 보지 않는다**(2026-09-11) — 끈 당기기가 「보이는 가장 먼 칸」을 주면 목표가 멀어지고,
     *   목표가 멀수록 이동 엔진의 회피·조향이 명령 방향에서 벌어질 여지가 커진다(실측 평균 38.6°).
     *   ⚠ 너무 짧게 주면 흐름장의 4방향 계단을 그대로 따라가 **지그재그**가 되어 느려진다 —
     *   값은 실측으로 골랐다(표는 ARCHITECTURE §지형층). */
    if(Math.hypot((step % T.cols) + 0.5 - u0, ((step / T.cols) | 0) + 0.5 - v0) >= TERR_WAY_NEAR) break; }
  /* ⚠ **한 칸도 안 보여도 포기하지 않는다.** 벽에 바싹 붙어 서면 바로 옆 칸의 **중심까지도**
   *   선이 벽 모서리를 스쳐 「안 보인다」가 된다. 거기서 null 을 주면 직선으로 벽을 밀고,
   *   이동 물리의 진행도 창(`_pgHold`)이 걸려 **그대로 선다**(실측 8판 중 1판 · 2026-09-11).
   *   바로 옆 칸은 어차피 붙어 있으니 그냥 준다 — 한 걸음이라도 흐름을 타면 곧 풀린다. */
  if(best < 0) best = first;
  if(best < 0) return null;
  // 🛤 레인의 변에 걸친 칸이면 중심이 레인 밖일 수 있다 — **레인 안으로 당겨** 준다(밖은 전장이 접어 버리는 자리다)
  const L = campTerrLane();
  return { gx:Math.max(L.x0, Math.min(L.x1, T.cx[best])), gy:Math.max(L.y0, Math.min(L.y1, T.cy[best])) }; }

/* 매 프레임 — 구워 둔 경로에 뷰 변환을 걸어 칠한다. ⚠ 캔버스는 기기 픽셀로 잡는다(벡터라 선명하게 그릴 수 있다). */
function campTerrDraw(){
  if(!campTerrSync()) return false;
  const cv = campTerrCanvas(), map = document.getElementById('cstMain'); if(!cv || !map) return false;
  const W = map.clientWidth || 360, H = map.clientHeight || 480, dpr = Math.min(2, window.devicePixelRatio || 1);
  const pw = Math.round(W * dpr), phh = Math.round(H * dpr);
  if(cv.width !== pw || cv.height !== phh){ cv.width = pw; cv.height = phh; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, pw, phh);
  const T = CAMPT, bake = T.bake || campTerrBake(); if(!bake) return false;
  const o = _techW2S(0, 0), e = _techW2S(1, 1);
  x.setTransform((e.x - o.x) * pw, 0, 0, (e.y - o.y) * phh, o.x * pw, o.y * phh);
  for(const q of bake.paths){ x.fillStyle = q[1]; x.fill(q[0]); }
  x.setTransform(1, 0, 0, 1, 0, 0);
  return true; }
