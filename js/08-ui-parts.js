/* ============================================================================
 * 08-ui-parts.js — 여러 구역이 함께 쓰는 **작은 부품** 모음
 * 🔄 2026-12-08 개편: 홈(캠프)·상점·프로필을 지웠다(사용자: 「홈의 게임 시스템을 다 지우고 바로 유즈맵으로」).
 *   남은 것: ① edgePush(관리자 건설·오토 배틀 건설지) ② 3D 예열 + 부팅 터치 문 ③ 로그아웃 확인 · 공용 확인창
 *            ④ 재화 아이콘 resIco ⑤ segNavHTML(탭 띠 단일 소스)
 * ⛔ 파일을 합치거나 로드 순서를 바꾸지 말 것 — 전역 스코프를 공유하는 통짜 코드다.
 * ========================================================================== */
// ═══ 🎥 가장자리 끌기 — 건물 고스트를 화면 끝으로 끌면 카메라가 그쪽으로 따라간다 ═══
// 한 손가락만으로 맵을 넓게 쓰게 해 준다. 건설 화면들이 **같은 함수**를 쓴다.
// 반환 = -1..1 방향 세기(가장자리에 가까울수록 ±1, 안쪽이면 0).
const EDGE_PAD=0.16, EDGE_SPD=0.9;   // 감지 폭(화면 비율) · 초당 이동(보이는 화면의 배수)
function edgePush(fx,fy){
  const f=(v)=>{ if(v<EDGE_PAD) return -(1-Math.max(0,v)/EDGE_PAD);
                 if(v>1-EDGE_PAD) return (1-Math.max(0,1-v)/EDGE_PAD); return 0; };
  return { x:f(fx), y:f(fy) }; }
// ── 첫 진입 멈춤 없애기: three.js 모듈을 로딩 화면에서 기다린다 ─────────────
// three.js 는 esm.sh 에서 받아오는 네트워크 대기라 회선이 느릴수록 길어진다 — 무보고로 두면 막대가 통째로 멈춘다.
// ⚠ 언제 끝날지 모르므로 **점근**으로 민다(다 차지 않고 다가가기만 한다 · 시정수 70틱 — 짧으면 후반이 평평해진다).
// 🔄 2026-12-08: 캠프·종족 그림·캐릭터 모델 예열은 그 화면과 함께 지웠다(첫 화면이 유즈맵 목록이라 3D 가 없다).
let _warmDone=false, _warmRun=null;
function warmAll(onStep){
  if(_warmDone) return Promise.resolve(0);
  if(_warmRun) return _warmRun;
  _warmRun=(async()=>{
    const rep=(p)=>{ if(onStep) try{ onStep(Math.round(Math.max(0,Math.min(1,p))*100), 100); }catch(e){} };
    rep(0);
    for(let i=0;i<200 && !(window.M3D&&M3D.ready&&M3D.ready()); i++){
      rep(1-Math.exp(-i/70));
      await new Promise(r=>setTimeout(r,50)); }
    rep(1); _warmDone=true; return 0; })();
  return _warmRun; }
// 로그인/게스트 → 로딩 화면(#opening 재사용)에서 데우기를 끝낸 뒤 HOME으로.
// 새 로딩 UI를 만들지 않는다 — 부팅 때 쓰는 그 화면의 막대와 문구를 그대로 쓴다.
/* 👆 **로딩이 다 찼다고 바로 안 들어간다 — 눌러야 들어간다**(2026-09-12 사용자 요청:
 *   「100% 찼다고 바로 들어가는 게 아니고 화면을 터치해서 게임을 시작하도록」).
 *   도크(막대·퍼센트)가 걷히고 안내 한 줄이 들며, **아무 데나** 누르면 그때부터 원래의
 *   검은 판 전환(titleToBlack → openHome)이 그대로 돈다 — ⛔ 새 페이드를 만들지 말 것.
 *
 *   ⚠⚠ **테스트가 여기서 영영 멈추면 안 된다.** 스모크 네 곳이 `await enterAfterWarm()` 을
 *     그대로 기다린다 — 손가락이 없는 판에서 약속이 안 풀리면 스위트가 **아무 말 없이 죽는다**
 *     (protocolTimeout · 이 프로젝트에서 실제로 겪은 실패 방식). 그래서 문을 셋 둔다:
 *   ⚠ 열지 않고 두는 것도 안 된다 — 문은 대기 중 **문서에 리스너를 걸어 둔다**. 안 열면 한참 뒤
 *     다른 테스트의 탭이 「게임 시작」으로 먹혀 부팅이 되살아난다(실측: 캠프 스텝 둘이 같이 터졌다).
 *     ① 진짜 손가락(pointerdown) ② `bootTapGo()` — 프로그램이 여는 문(스모크·도구가 쓴다)
 *     ③ `BOOT_TAP_GATE=false` — 문 자체를 끈다(도구가 부팅을 통째로 건너뛸 때).
 *   ⚠ 키보드로도 열린다(Enter·Space) — 터치만 두면 키보드 사용자가 갇힌다.
 *   ⚠ 듣는 자리는 **문서**다(`#opening` 만 듣게 하면 그 위에 뜬 로고·아트가 먹는다). */
let BOOT_TAP_GATE = true;      // ⛔ 내보내기 전에 true 인지 확인할 것(도구가 끄고 안 되돌리면 문이 사라진다)
let _bootTapGo = null;         // 대기 중이면 「여는 손잡이」가 들어 있다
function bootTapWaiting(){ return !!_bootTapGo; }
function bootTapGo(){ const f = _bootTapGo; if(f){ _bootTapGo = null; f(); } }
function bootTapWait(){
  const op = document.getElementById('opening');
  if(!BOOT_TAP_GATE || !op) return Promise.resolve();
  return new Promise(res => {
    const done = () => {
      document.removeEventListener('pointerdown', onTap, true);
      document.removeEventListener('keydown', onKey, true);
      op.classList.remove('tapWait');
      _bootTapGo = null;
      if(typeof playSfx === 'function') try{ playSfx('ui_confirm'); }catch(e){}
      res(); };
    const onTap = () => done();
    const onKey = (e) => { if(e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') done(); };
    _bootTapGo = done;
    op.classList.add('tapWait');
    document.addEventListener('pointerdown', onTap, true);
    document.addEventListener('keydown', onKey, true); }); }
async function enterAfterWarm(){
  const op=document.getElementById('opening');
  showAppScreen('opening');
  // 막대는 공용 규칙(opBarStart/Real/Done)이 몬다.
  // ⚠ 부팅에서 이어서 오면 **그 막대를 그대로 잇는다** — 여기서 0 으로 되돌리면 사용자에겐
  //   '로딩이 두 번' 도는 것으로 보인다(2026-08-19). 로그인·게스트로 들어올 때만 새로 시작한다.
  const cont = (typeof _opBar!=='undefined' && _opBar);
  const base = cont ? BOOT_AUTH_P : 0;
  if(!cont) opBarStart();
  await warmAll((n,t)=>opBarReal(base+(1-base)*(t?n/t:1)));
  await opBarDone();
  // 👆 여기서 **멈춰 서서 손가락을 기다린다**(위 bootTapWait 주석) — 누르면 아래 전환이 그대로 이어진다.
  await bootTapWait();
  // ⭐ 로딩이 100% 에서 **검은 판으로 덮이고** 그 아래에서 첫 화면(유즈맵 목록)이 선다.
  if(typeof titleToBlack==='function') await titleToBlack();
  // ⛔ 막대는 **로딩 판이 검은 판에 덮인 뒤에** 되돌린다. 먼저 부르면 100% 이던 막대가
  //    아직 화면에 보이는 채로 0% 로 뚝 떨어진다(2026-08-27 프레임 확인: 1648ms 에 「LOADING 0%」).
  //    위 titleToBlack 을 기다린 참이라 지금은 이미 덮여 있다.
  opBarReset();
  // ⚠ 예열은 오래 걸린다(헤드리스 소프트웨어 렌더러에선 20초를 넘긴다). 그 사이 사용자가 이미
  //    **게임에 들어가 있으면 끌어오지 않는다** — 무조건 openHome() 을 부르면 게임 중에
  //    setInGame(false) 가 걸려 하단 콘솔(#bot)이 통째로 사라진다(스모크가 간헐 실패했다).
  //    bootApp() 의 '이미 다른 화면으로 넘어갔으면 건드리지 않는다' 와 같은 규칙이다.
  //    ⛔ '#opening 이 감춰졌으면 return' 으로 넓게 잡지 말 것 — 예열 중 다른 경로가 오프닝을
  //       내리는 경우가 있어 정상 진입까지 막힌다(실제로 게스트가 HOME 에 못 갔다).
  // ⚠ 어느 갈래로 빠지든 검은 판·로고는 반드시 걷는다 — 안 걷으면 화면이 검은 채로 잠긴다.
  { const ph=document.getElementById('phone'); if(ph && ph.classList.contains('inGame')){ if(typeof titleOutroEnd==='function') titleOutroEnd(); return; } }
  // 화면을 내린 사이 탭이 죽었을 수 있다 — 30초 안이면 그 판을 그대로 이어받는다(실패하면 평소대로 HOME)
  // ⛔ 부팅 경로다 — 여기서 예외가 나면 사용자가 HOME 에 영영 못 간다. 한 겹 더 감싼다.
  try{ if(typeof tryRestoreRun==='function' && tryRestoreRun()){ if(typeof titleOutroEnd==='function') titleOutroEnd(); return; } }catch(e){ console.warn('tryRestoreRun', e); }
  openHome();
  // 🎬 느린 전환 클래스는 다 걷힌 뒤에 뗀다(다음 화면 전환이 느려지지 않게)
  //   ⚠ 넉넉히 기다렸다 뗀다. 로딩 판을 걷는 애니메이션(fxOut)은 기본 길이(--t-screen .7s)로 잡혀 있어서,
  //     그 시간이 지나기 전에 클래스를 떼면 남은 구간이 다시 계산돼 **다 사라진 판이 살짝 돌아온다**(실측 0.01).
  if(typeof titleOutroEnd==='function') titleOutroEnd(); }   // 게임 화면이 선 뒤 — 검은 판과 로고가 함께 걷힌다
// 🚪 로그아웃 확인 — 되돌아갈 곳이 로그인뿐이다
function askLogout(){ const p=document.getElementById('logoutPanel'); if(!p) return;
  p.classList.remove('hide'); if(typeof fxPop==='function') fxPop(p.querySelector('.ecCard'));
  if(typeof paintIcons==='function') paintIcons(p); if(typeof playSfx==='function') playSfx('ui_open'); }
function closeLogout(){ const p=document.getElementById('logoutPanel'); if(p) p.classList.add('hide'); }
// ── ❓ 공용 확인창 ────────────────────────────────────────────────────────
// 🧩 **확인창은 한 컴포넌트다**(CLAUDE.md 「확인 팝업」) — `.ecCard` + `.ecTitle`/`.ecMsg`/`.ecBtns`.
//   여기 것은 그 컴포넌트를 **틀로 한 번만** 세워 두고 내용만 갈아 끼우는 자리다.
//   ⛔ 화면마다 확인창 마크업을 새로 쓰지 말 것 — 옛 방식(#exitConfirm·#logoutPanel)은 마크업이
//     제각각이라 버튼 색·간격을 고칠 때마다 세 곳을 따라다녀야 했다.
//   ⚠ `#phone` 직속 + z-index 121 — 룬·환생 같은 구역 화면(120) 위에 떠야 한다.
//   ⚠ 되돌릴 수 없는 주 동작은 붉은 글자(.ecGo)가 규약이다.
let _uiAskGo=null;
function uiAsk(o){ const O=o||{}; const ph=document.getElementById('phone'); if(!ph) return;
  let p=document.getElementById('uiAsk');
  if(!p){ p=document.createElement('div'); p.id='uiAsk'; p.className='hide';
    p.innerHTML='<div class="ecCard"><div class="ecTitle"></div><div class="ecMsg"></div>'
      + '<div class="ecBtns"><button class="ecCancel" type="button">취소</button>'
      + '<button class="ecGo" type="button"></button></div></div>';
    p.addEventListener('click', e=>{ if(e.target===p) uiAskClose(); });
    p.querySelector('.ecCancel').addEventListener('click', uiAskClose);
    p.querySelector('.ecGo').addEventListener('click', ()=>{ const f=_uiAskGo; uiAskClose(); if(f) try{ f(); }catch(e){} });
    ph.appendChild(p); }
  p.querySelector('.ecTitle').textContent=O.title||'';
  p.querySelector('.ecMsg').innerHTML=O.msg||'';
  p.querySelector('.ecGo').textContent=O.go||'확인';
  p.querySelector('.ecCancel').textContent=O.cancel||'취소';
  _uiAskGo=O.onGo||null;
  p.classList.remove('hide');
  if(typeof fxPop==='function') fxPop(p.querySelector('.ecCard'));
  if(typeof paintIcons==='function') paintIcons(p);
  if(typeof playSfx==='function') playSfx('ui_open'); }
function uiAskClose(){ const p=document.getElementById('uiAsk'); if(p) p.classList.add('hide'); _uiAskGo=null; }
function doLogoutNow(){ closeLogout();
  if(typeof closeSettings==='function') closeSettings();   // 확인창 뒤에 설정창이 열린 채로 남는다 — 함께 닫는다
  if(typeof doLogout==='function') doLogout(); else openAuth(); }
// ── 💠 재화 아이콘 단일 소스 ────────────────────────────────────────────────
// ⛔ 새 UI에서 미네랄·가스·젬·인구를 표시할 땐 **반드시 resIco()**를 쓴다. 이모지를 임의로 넣지 말 것.
//    한글 이름으로도 찾는다 — resIco('미네랄') === resIco('mineral').
const RES_ICON={ mineral:'res_mineral', gas:'res_gas', pop:'res_pop' };
const RES_ICON_KO={ '미네랄':'mineral', '가스':'gas', '인구':'pop' };
function resIco(k, cls){ const id=RES_ICON[RES_ICON[k]?k:(RES_ICON_KO[k]||'')];
  return id ? '<img class="'+(cls||'ri')+'" src="assets/icons/'+id+'.webp" alt="">' : ''; }
// ── 세그먼트 이동 바(단일 소스) ─────────────────────────────────────────────
// 한 구역으로 묶고 그 안에서 나뉘는 네비. 장비창 섹션 바(장비·장신구)와 사냥터 업그레이드 탭(공격·방어·유틸)이
// 같은 컴포넌트를 쓴다 — 새 탭 띠를 만들지 말고 이 함수를 부를 것.
//   items: [{label, ico?}]  ·  i: 현재 index  ·  act(k): k번째 버튼의 onclick 문자열
// 액센트(선택 표시 밑줄)는 화면이 정한다 — 기본 시안, 사냥터 패널(.hmUpg)은 자기 빨강으로 덮는다.
function segNavHTML(items, i, act){ const n=items.length;
  const col=(items[i]&&items[i].col)||'';   // 구역색(R,G,B) — 판을 아래로 물들이는 데 쓴다. 없으면 화면 기본값
  let h='<div class="pdSeg" style="--n:'+n+'"><i class="pdSegInd" style="left:calc(var(--pad) + '+i+'*(100% - 2*var(--pad))/'+n+')'
    +(col?';--segCol:'+col:'')+'"></i>';
  items.forEach(function(it,k){ h+='<button class="pdSegBtn'+(k===i?' on':'')+'" onclick="'+act(k)+'">'
    +(it.ico?'<span data-ico="'+it.ico+'"></span>':'')+it.label
    +(it.tail||'')+'</button>'; });   // tail = 버튼 안 끝에 덧붙이는 것(친구 탭의 안 읽은 배지)
  return h+'</div>'; }
