/* ============================================================================
 * 03-meta.js — 메타 성장 — 데이터 + 저장/로드
 * sc-ums-web.html 에서 분리(2026-08-20). 로드 순서 = 파일명 번호 순.
 * ⛔ 순서를 바꾸거나 파일을 합치지 말 것 — 전역 스코프를 공유하는 통짜 코드다.
 * ========================================================================== */
// ============================================================================
// 메타 성장 시스템 — 데이터 레이어 (1단계: 데이터 + 저장/로드만. 게임플레이 연결은 다음 단계)
//   설계서: "네모네모 디펜스 — 메타 성장 시스템 설계서"
// ============================================================================
// 🎚 난이도 = **한 번씩 깨는 마일스톤 사다리**다(2026-08-19 재설계). 칸마다 적 체력 정확히 ×2 —
//   '메타를 한 겹 더 쌓으면 다음 칸'이 눈에 보이게. 끝없는 도전은 무한모드(highestRound)가 맡는다.
//   ⛔ 옛 곡선(HARD 3.5 · HELL 8 · FINAL 360)으로 되돌리지 말 것: NORMAL→HARD 가 ×4.4,
//     HELL→FINAL 이 ×45 라 사실상 통과 불가 구간이었고, 그래서 아무도 안 갔다.
//   coinMult 는 그대로 두고 **반복 보상의 난이도 배율(umDiffMul)로도 같은 값을 재사용**한다.
const DIFFICULTY = {
  easy:   { name:'EASY',   enemyHp:0.5, enemyAtk:1.0, coinMult:1.0, bossHp:1.0 },
  normal: { name:'NORMAL', enemyHp:1.0, enemyAtk:1.2, coinMult:1.5, bossHp:1.2 },
  hard:   { name:'HARD',   enemyHp:2.0, enemyAtk:1.5, coinMult:2.0, bossHp:1.6 },
  hell:   { name:'HELL',   enemyHp:4.0, enemyAtk:1.8, coinMult:2.5, bossHp:2.2 },
  nightmare:{ name:'FINAL',enemyHp:8.0, enemyAtk:2.2, coinMult:3.0, bossHp:2.8 },
};
const DIFFICULTY_ORDER = ['easy','normal','hard','hell','nightmare'];
// 메타 빌드 정의(설계서 4번). group: util / power / coop. 다음레벨 비용 = floor(start * rate^level)
// start=1레벨 비용 기준값, nMax=일반 레벨 수, max=일반+초월(초월 3레벨·효과 ×2/×4/×8). 비용은 metaNextCost(완만 감소배율) 참조.
// 🏭 **공학소 = 판 한정 강화**(2026-12-08 사용자 확정 「판 한정으로」). 네모네모 디펜스 안의 건물에서
//   **그 판에서 번 포인트(G.points · 월드 보스 처치)** 로 사고, 판이 끝나면 처음으로 돌아간다(G.ptLv).
//   ⛔ 계정에 남기지 말 것 — 영구 강화(옛 「유즈맵 강화」 스물셋 · 코인)는 「개인 캐릭터 키우기」라 지웠다.
const META_BUILDS = {   // 탭(group) → 섹션(sect) 2단 분류. 같은 sect끼리 묶여 헤더로 구분됨
  // ── 생산(뽑기·자동화) ──
  gacha_luck:    { name:'고등급 확률', desc:'레전드+ 뽑기 확률 가중 (+2%/Lv)', start:20, nMax:10, max:10, map:'nemo', group:'prod', sect:'뽑기' },
  gacha_double:  { name:'추가 생산',   desc:'뽑기 시 1기 추가 확률 (+1%/Lv)',  start:18, nMax:10, max:10, map:'nemo', group:'prod', sect:'뽑기' },
  // 자동화 해금(생산 섹션 통합) — 1회 구매로 인게임 on/off 토글 해금
  auto_unit:    { name:'자동 유닛 소환',  desc:'유닛 자동 뽑기 토글 해금 (0.33초마다 1기)',          start:250, nMax:1, max:1, map:'nemo', group:'prod', sect:'자동화' },
  auto_combine: { name:'자동 조합',       desc:'낮은 등급부터 자동 조합 토글 해금 (레전드까지·0.33초)', start:250, nMax:1, max:1, map:'nemo', group:'prod', sect:'자동화' },
  auto_energy:  { name:'자동 가스 변환', desc:'미네랄→가스 자동 변환 토글 해금 (0.33초마다)',      start:220, nMax:1, max:1, map:'nemo', group:'prod', sect:'자동화' },
  auto_pboss:   { name:'자동 개인 보스',   desc:'개인 보스를 쿨마다 자동 소환 토글 해금 (보스별 on/off)', start:400, nMax:1, max:1, map:'nemo', group:'prod', sect:'자동화' },
  auto_place:   { name:'자동 유닛 배치',   desc:'새 유닛을 트랙에 자동 정렬 토글 해금 (가운데 쌓임 방지)', start:200, nMax:1, max:1, map:'nemo', group:'prod', sect:'자동화' },
  auto_bossdeploy:{ name:'자동 보스 파견', desc:'가장 강한 유닛을 포인트방 보스에 자동 파견 토글 해금 (빈 슬롯 채움)', start:300, nMax:1, max:1, map:'nemo', group:'prod', sect:'자동화' },
};
// 비용 곡선: 일반 레벨 = start×(lv+1) (선형 — 1단계 start, 2단계 2×start … 딱 떨어지는 가격), 초월 레벨 = 일반 누적×[..] (5단위 반올림).
const META_COST_POW=1.0;
const META_TRANS_COST=[2.5,5,9];   // 초월 3레벨 비용 배수(일반 누적 대비) — 진짜 훨씬 비싸게(합 ≈16.5×)
function metaNMax(b){ return (b&&b.nMax!=null)?b.nMax:(b?b.max:0); }
function metaNormalTotal(b){ const n=metaNMax(b); let t=0; for(let i=0;i<n;i++) t+=Math.round(b.start*Math.pow(i+1,META_COST_POW)); return t; }
function metaNextCost(buildId, level){ const b=META_BUILDS[buildId]; if(!b) return null;
  const lv=(level==null)?buildLevel(buildId):level; if(lv>=b.max) return null;
  if(b.costs) return (b.costs[lv]!=null)?b.costs[lv]:null;   // 레벨별 고정 비용 배열(급격한 곡선용)
  const n=metaNMax(b);
  if(lv<n) return Math.round(b.start*Math.pow(lv+1, META_COST_POW));   // 일반 구간(선형 → start의 배수)
  return Math.round(metaNormalTotal(b)*(META_TRANS_COST[lv-n]||1.5)/5)*5; }  // 초월 구간(일반 누적의 배수, 5단위 반올림)
// 빌드 효과 레벨: 일반=레벨 그대로, 초월 k단계=일반최대 nMax×2^k(효과가 ×2/×4/×8로 점프)
function _metaEffFromRaw(b, lv){ if(!b) return lv; const n=metaNMax(b); return (lv<=n)?lv:n*Math.pow(2, lv-n); }
function metaEffLv(id){ return _metaEffFromRaw(META_BUILDS[id], buildLevel(id)); }
// 플레이어 메타(계정별 영구 데이터) — 🔄 2026-12-08: **난이도 해금 · 무한 최고 라운드** 둘만 남았다.
//   코인 · 개인 프로필(캐릭터 · 펫 · 장비 · 젬 · 일일) · 영구 강화는 지웠다(사용자: 「개인 캐릭터 키우기는 없어도 된다」).
//   ⚠ 옛 저장(로컬·서버)에 남은 키는 **읽지 않고 버린다**(metaPick) — 다음 저장 때 사라진다.
function defaultMeta(){ return { highestRound:0, clearedDifficulty:'' }; }   // clearedDifficulty:''=아무것도 클리어 안 함(이지만 개방)
function metaPick(o){ const d=defaultMeta(); if(o && typeof o==='object') for(const k in d) if(o[k]!=null) d[k]=o[k]; return d; }
let PLAYER_META = defaultMeta();
function metaKey(){ const u=(typeof AUTH!=='undefined' && AUTH.user) ? AUTH.user : null;
  return 'nm_meta_' + (u ? (u.uid || u.email || u.nick || 'guest') : 'guest'); }
function loadMeta(){ try{ const raw=localStorage.getItem(metaKey()); PLAYER_META=metaPick(raw ? JSON.parse(raw) : null); }
  catch(e){ PLAYER_META=defaultMeta(); } return PLAYER_META; }
function saveMeta(){ try{ localStorage.setItem(metaKey(), JSON.stringify(PLAYER_META)); }catch(e){}
  if(typeof sbSaveMetaDebounced==='function') sbSaveMetaDebounced(); }   // 로컬 + 계정(서버) 동시 저장
// 🏭 공학소 레벨 = **이번 판**의 것(G.ptLv · newGame 이 비운다)
function buildLevel(id){ return (typeof G!=='undefined' && G && G.ptLv && G.ptLv[id]) || 0; }

