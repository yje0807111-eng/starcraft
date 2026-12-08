/* ============================================================================
 * 07-home-upgrade.js — 하단 네비 · 유즈맵 소셜 도크
 * sc-ums-web.html 에서 분리(2026-08-20). 로드 순서 = 파일명 번호 순.
 * 🗄 2026-09-10 — 사냥터 UI(동료 뽑기·부스트·환생 팝업·업그레이드 격자)는 다락으로 갔다.
 *    HOME 메인이 캠프로 바뀌면서 열리는 길이 사라진 화면들이다(ATTIC.md 「🏘 마을」).
 * ⛔ 순서를 바꾸거나 파일을 합치지 말 것 — 전역 스코프를 공유하는 통짜 코드다.
 * ========================================================================== */
// ══ 하단 네비 = 2층(최상위 구역 → 구역 전용) ══════════════════════════
// 🔄 2026-12-08 개편(사용자: 「홈의 게임 시스템을 다 지우고 바로 유즈맵으로 · 하단 탭 줄은 남긴다」):
//   칸이 **유즈맵 · 소셜** 둘이다. 연구·환생·룬·상점 칸은 그 시스템과 함께 지웠다(이력은 git).
//   소셜 = 유즈맵 화면 아래 상주 도크(.msSocial 채팅·친구·파티)를 펴서 보여 준다 — ⛔ 소셜 UI 를 새로 만들지 말 것.
// ⚠ 마크업은 손으로 쓰지 않는다 — 이 표가 단일 소스이고 navPaint()가 칸을 만든다.
//   하위가 있는 구역(소셜)을 누르면 [‹ 뒤로][하위…] 로 내려가고, sub.cur 가 「지금 고른 것」을 .cur 로 켠다.
//   ⚠ 소셜의 go 는 유즈맵 화면을 연 뒤 **구역을 social 로 다시 적는다**(openMapSelect 가 navShow('map') 을 부르므로).
const NAV_TREE=[
  { k:'map',    label:'유즈맵', ico:'map',  go:()=>openMapSelect(), subs:[] },
  { k:'social', label:'소셜',   ico:'chat', go:()=>{ openMapSelect(); navShow('social'); mapOpenSocial(_mapSocial||'chat'); },
    cur:()=>_mapSocial, reset:()=>mapOpenSocial('chat'), subs:[
      { k:'chat',   label:'채팅', ico:'chat',   act:()=>mapOpenSocial('chat') },
      { k:'friend', label:'친구', ico:'friend', act:()=>mapOpenSocial('friend') },
      { k:'party',  label:'파티', ico:'party',  act:()=>mapOpenSocial('party') } ] },
];
const navSec=(k)=>NAV_TREE.find(x=>x.k===k)||null;
let _navSec='', _navDrill='';   // 지금 구역 / 내려가 있는 구역('' = 최상위)
// attr = 'nav'(구역) / 'sub'(구역 안 항목). 같은 키가 두 층에 있을 수 있어(정비 구역 = 장비 하위 = gear) 나눈다.
function _navCell(attr,k,label,ico,cls,fn){
  return '<button class="navIt'+(cls?' '+cls:'')+'" data-'+attr+'="'+k+'" onclick="'+fn+'">'
    +'<span data-ico="'+ico+'"></span>'+label+'</button>'; }
function navPaint(){ const b=document.getElementById('navBar'); if(!b) return;
  const sec=navSec(_navSec);
  let h='';
  if(_navDrill && sec){
    h+=_navCell('nav','back','뒤로','back','navBk','navBack()');   // 구역 이름 칸은 두지 않는다 — 하위에 자리를 준다
    const cur=sec.cur?sec.cur():null;
    for(const t of sec.subs) h+=_navCell('sub', t.k, t.label, t.ico, (cur===t.k?'cur':''), "navSub('"+t.k+"')");
  } else {
    for(const x of NAV_TREE){
      h+=_navCell('nav', x.k, x.label, x.ico, (x.k===_navSec?'on':''), "navGo('"+x.k+"')"); }
  }
  b.innerHTML=h;
  b.classList.toggle('drill', !!_navDrill);
  if(typeof paintIcons==='function') paintIcons(b); }
// 화면 전환이 부르는 쪽 — 구역이 바뀌면 최상위로 올라온다(같은 구역이면 내려간 상태를 지킨다)
function navShow(tab){ const b=document.getElementById('navBar'); if(!b) return;
  b.classList.toggle('hide', !tab);
  // ⚠ null 은 '숨김'일 뿐 '구역을 떠남'이 아니다 — 여기서 상태를 지우면
  //   showAppScreen 이 항상 navShow(null) 을 먼저 부르므로 내려간 상태가 매번 풀린다(마을 진입에서 밟았다).
  if(!tab) return;
  if(_navSec!==tab){ _navSec=tab; _navDrill=''; }   // 다른 구역으로 갔다 = 최상위로
  navPaint(); }
// 최상위 칸 — 화면으로 이동하고, 하위가 있으면 그 구역 네비로 내려간다
function navGo(tab){ if(typeof playSfx==='function') playSfx('ui_tab');
  const sec=navSec(tab); if(!sec) return;
  const was=_navDrill;
  sec.go();                                   // 화면 이동(안에서 navShow 를 부르며 _navDrill 을 비운다)
  if(!sec.subs.length) return;
  // 구역에 '밖에서 들어올 때'는 늘 첫 하위로 되돌린다 — 유즈맵 하단 탭바(gtabDrill)와 같은 규칙.
  // 안 그러면 정비의 '펫'을 보다 나갔다 다시 들어와도 펫이 열려 있어 구역 이름과 내용이 어긋난다.
  // ⚠ sec.go() 가 이미 그 구역 내용을 그렸으므로 reset 은 반드시 그 뒤에(렌더까지 하는 setter 로) 부른다.
  if(was!==tab && sec.reset) sec.reset();
  _navDrill=tab; navPaint(); }
// 구역 전용 칸
function navSub(k){ const sec=navSec(_navDrill); if(!sec) return;
  const t=sec.subs.find(x=>x.k===k); if(!t) return;
  if(typeof playSfx==='function') playSfx('ui_tab');
  t.act(); navPaint(); }
// 유즈맵 소셜 — 화면 하단 상주 구역(#msSocialDock). 시트를 열지 않는다.
//   ⛔ 소셜 DOM(.msSocial)은 하나뿐: 유즈맵에 들어올 때 도크로 옮겨 쓰고(mapDockSocial),
//     마을 채팅 시트(twOpenChat)가 열릴 때 제자리(#twChat)로 돌려놓는다. id 기반 함수들이 그대로 동작한다.
let _mapSocial='chat';   // 기본 = 채팅
function mapDockSocial(){ const dock=document.getElementById('msSocialDock'), so=document.querySelector('.msSocial');
  if(!dock||!so) return;
  if(so.parentNode!==dock) dock.appendChild(so);
  if(!_mapSocial) _mapSocial='chat';
  // ⚠ 판을 **먼저** 그리고 나서 접기를 적용한다 — 접힌 줄이 그 판의 머리줄을 읽어 가기 때문이다
  if(typeof setBottomTab==='function') setBottomTab(_mapSocial);
  mapDockApply(); }
function mapOpenSocial(bt){ _mapSocial=bt;
  mapDockSet(true);   // 네비에서 채팅·친구·파티를 고른 것 = 펴 달라는 뜻
  if(typeof setBottomTab==='function') setBottomTab(bt);
  navPaint(); }
// ── 소셜 도크 접기/펴기 ──────────────────────────────────────────────
//  유즈맵 선택은 「고르는 화면」이라 기본은 접힘이다 — 목록이 화면을 거의 다 쓴다.
//  ⚠ 접힌 줄의 내용은 #msChat 의 마지막 줄을 **복제**한다. 채팅을 두 번 그리지 않는다.
const MAPDOCK_KEY='nm_mapdock';
let _mapDockOpen=(typeof _lsGet==='function') ? !!_lsGet(MAPDOCK_KEY,false) : false;
function mapDockApply(){ const dock=document.getElementById('msSocialDock'); if(!dock) return;
  dock.classList.toggle('collapsed', !_mapDockOpen);
  if(!_mapDockOpen) mapDockPeek(); }
function mapDockSet(open){ if(_mapDockOpen===!!open){ mapDockApply(); return; }
  _mapDockOpen=!!open; if(typeof _lsSet==='function') _lsSet(MAPDOCK_KEY,_mapDockOpen); mapDockApply(); }
function mapDockToggle(){ mapDockSet(!_mapDockOpen);
  if(typeof playSfx==='function') playSfx(_mapDockOpen?'ui_open':'ui_close');
  if(_mapDockOpen){ const c=document.getElementById('msChat'); if(c) c.scrollTop=c.scrollHeight; } }
// 접힌 줄 갱신 — 채팅이 한 줄 늘 때마다 addGlobalMsg/addWhisperMsg 가 불러 준다.
function mapDockPeek(){ const peek=document.getElementById('msDockPeek'); if(!peek) return;
  // 친구·파티 = 그 판의 **머리줄을 그대로** 읽는다(요약 문구를 새로 쓰지 않는다 — 수가 어긋날 자리가 없다).
  // ⚠ innerHTML 로 베끼지 말 것 — 머리줄 안에 id(#foCount)가 있어 같은 id 가 둘이 된다.
  if(_mapSocial && _mapSocial!=='chat'){
    const t=document.querySelector('#msPanelBody .ptTitle');
    peek.textContent = t ? t.textContent.replace(/\s+/g,' ').trim() : (_mapSocial==='party'?'파티':'친구');
    peek.classList.add('sum'); return; }
  peek.classList.remove('sum');
  const box=document.getElementById('msChat');
  // ⚠ 지금 범위(전체/파티/친구)에서 **실제로 보이는** 줄만 센다 — .msChat 의 표시 필터와 같은 규칙이다.
  //   전부 세면 파티 범위인데 전체 채팅 마지막 줄이 접힌 줄에 뜬다.
  const sc=(box&&box.dataset.scope)||'all';
  const lines=box? box.querySelectorAll('.mcLine.sc-'+sc+', .mcLine.whisper') : null;
  const last=(lines&&lines.length)? lines[lines.length-1] : null;
  if(!last){ peek.textContent='채팅'; return; }
  peek.innerHTML=last.innerHTML; }   // 복제 — 이름·구분자·본문 서식이 채팅과 그대로 같다
// ‹ 돌아가기 = 유즈맵 화면 + 최상위 네비
function navBack(){ if(typeof playSfx==='function') playSfx('ui_back');
  openHome();
  _navDrill=''; navPaint(); }
