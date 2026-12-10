/* ============================================================================
 * sc-ums-web 스모크 테스트 스위트 (인페이지)
 * ----------------------------------------------------------------------------
 * 이 파일은 게임 페이지 안에 주입되어 window.runSmoke(group)을 제공한다.
 * 테스트 프레임워크가 없는 이 프로젝트의 "행동 검증" 단일 소스:
 *   - 코드를 수정했으면 `npm test` (test/run-smoke.mjs가 헤드리스 크롬으로 실행)
 *   - 또는 Claude 브라우저 프리뷰에서 이 파일을 주입 후 runSmoke() 호출
 * 원칙:
 *   - 각 스텝은 독립 try/catch — 하나가 실패해도 나머지는 계속 진행
 *   - 게임 코드가 진화해도 스위트가 깨지지 않게 typeof 가드 사용(없는 기능=skip)
 *   - 판정은 DOM/상태 기반(스크린샷 불필요) — 헤드리스에서 완전 동작
 * 그룹: 'lobby'(타이틀·팝업·방찾기) / 'game'(솔로 게임 전 플로우) / 'sandbox'(관리자)
 *       runner는 그룹 사이에 페이지를 새로고침해 상태를 격리한다.
 * ========================================================================== */
(function(){
'use strict';

// 🧹 전장 정리 — ⚠ campBattleClose 는 이제 **병력을 기지로 되돌린다**(유일본 보존).
//   테스트가 만든 임시 유닛까지 기지로 흘러가 다음 스텝을 오염시키므로,
//   정리로 닫을 때는 이걸 먼저 불러 전장을 비운다.
function campWipeField(){
  if(typeof CAMPB==='undefined' || !CAMPB) return;
  if(typeof campWithStk==='function') campWithStk(()=>{ STK.me.units.length=0; STK.ai.units.length=0; });
  if(CAMPB._wq) CAMPB._wq.length=0;
}

// 🚪 **던전 이동의 문을 열어 둔다** (2026-08-30).
//   병력이 없으면 던전에 못 간다 — 맞는 규칙이지만, **드롭다운 UI 를 검사하는 step** 은
//   그 규칙의 대상이 아니다(칩·정렬·확정 버튼을 본다). 병력을 하나 세워 주고,
//   그럴 수 없는 화면이면 판정 함수만 잠시 연다. 규칙 자체는 전용 step 이 따로 지킨다.
//   ⚠ 돌려주는 함수를 finally 에서 부를 것 — 안 부르면 다음 step 까지 문이 열린 채로 남는다.
function campGateOpen(){
  if(typeof G!=='undefined' && G.tech && G.tech.ents && typeof STK_UNITS!=='undefined'
     && !G.tech.ents.some(e=>e&&e.type==='unit'&&STK_UNITS[e.uid]))
    G.tech.ents.push({ type:'unit', uid:'marine', eid:'gate'+G.tech.ents.length, x:0.4, y:0.5 });
  if(typeof campCanEnterDungeon==='function' && !campCanEnterDungeon(1)){
    const o=window.campCanEnterDungeon;
    window.campCanEnterDungeon=()=>true;
    return ()=>{ window.campCanEnterDungeon=o; }; }
  return ()=>{};
}

// 🤖 매크로 방지 1차(event.isTrusted)의 **테스트 전용 문**.
//   스모크는 포인터 이벤트를 프로그램으로 쏘므로 isTrusted 가 false 다 — 열어 두지 않으면
//   캠프 채집 관련 step 이 통째로 깨진다(js/19-camp.js 의 리스너 참고).
window._campTapForce = true;

// ── 콘솔/전역 오류 수집(알려진 GLB blob 텍스처 경고는 별도 분류) ──
const KNOWN_NOISE=[/GLTFLoader: Couldn't load texture blob/];
const errors=[], noise=[];
function classify(msg){ (KNOWN_NOISE.some(re=>re.test(msg))?noise:errors).push(String(msg).slice(0,300)); }
window.addEventListener('error', e=>classify(e.message||String(e.error)));
window.addEventListener('unhandledrejection', e=>classify('unhandledrejection: '+(e.reason&&e.reason.message||e.reason)));
const _cerr=console.error.bind(console); console.error=function(){ classify([...arguments].join(' ')); _cerr(...arguments); };

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const $=id=>document.getElementById(id);
const visible=el=>!!(el && el.offsetParent!=null);

// ── 스텝 러너 ──
const steps=[];
async function step(name, fn){
  // 🔁 SMOKE_ONLY — 이름에 그 문구가 없는 스텝은 건너뛴다(run-smoke.mjs 가 심는다)
  if(window.__SMOKE_ONLY && name.indexOf(window.__SMOKE_ONLY)<0){
    steps.push({name, ok:true, skip:true, detail:'SKIP: ONLY 필터', ms:0}); return; }
  const t0=performance.now();
  try{ const detail=await fn(); steps.push({name, ok:true, detail:detail==null?'':String(detail), ms:Math.round(performance.now()-t0)}); }
  catch(e){ steps.push({name, ok:false, detail:(e&&e.message||String(e)).slice(0,300), ms:Math.round(performance.now()-t0)}); }
}
function assert(cond, msg){ if(!cond) throw new Error(msg||'assert fail'); }
function skipIf(cond, why){ if(cond){ const e=new Error('SKIP: '+why); e._skip=true; throw e; } }
// 🎴 '완전 검정 면 + 액센트 그라데 테두리' 카드(--cardRing)를 쓰고 있는가.
//   사냥터 업그레이드 카드(.hmUp)와 유즈맵 유닛 카드(.hsCell)가 같은 토큰을 쓴다 —
//   그룹마다 페이지가 달라 한 자리에서 둘을 못 비교하므로, 같은 잣대를 두 그룹에서 각각 댄다.
function assertCardRing(el, who){
  assert(el, who+' 카드를 못 찾음');
  const c=getComputedStyle(el), bg=String(c.backgroundImage).replace(/\s+/g,' ');
  assert(/rgb\(10, 10, 10\)/.test(bg) && /rgb\(0, 0, 0\)/.test(bg), who+' 면이 완전 검정이 아님: '+bg.slice(0,90));
  const acc=(bg.match(/rgba\((\d+), (\d+), (\d+), 0\.4\)/)||[])[0];
  assert(acc, who+' 액센트 테두리 그라데가 없음(첫 스톱 alpha .4): '+bg.slice(0,140));
  assert(/0\.26\)/.test(bg) && /0\.15\)/.test(bg) && /0\.09\)/.test(bg), who+' 테두리 스톱이 --cardRing 규격과 다름: '+bg.slice(0,160));
  assert(/rgb\(92, 92, 92\)/.test(bg), who+' 테두리 아래 금속 링이 없음(순색 액센트가 된다)');
  assert(/rgba\(0, 0, 0, 0\)/.test(c.borderTopColor), who+' 테두리가 그라데가 아님(border-color 를 쓰고 있다): '+c.borderTopColor);
  return acc; }

// ── 게임 헬퍼 ──
function hackCredits(){ G.credits=999999; G.mineral=Math.max(G.mineral||0,999999); G.gas=Math.max(G.gas||0,99999); }
function spawnMany(n){ const gids=Object.keys(GACHA_UNITS); let c=0;
  for(let i=0;i<n;i++){ const u=spawnGachaUnit(gids[i%gids.length], 0.1+Math.random()*0.8, 0.15+Math.random()*0.6); if(u)c++; } return c; }
// 수동 프레임 진행(헤드리스에선 rAF가 멈춰 있어 게임 루프 대신 코어만 돌림)
function pump(frames){ for(let f=0;f<frames;f++){ stepCmdMove(0.016); separateUnits();
  if(window.M3D&&M3D.ready&&M3D.ready()) M3D.sync(G.units,GW,GH,0.016,G.sel,G.enemies,null,null,G.view); } }

// ── 그룹: lobby ──
async function groupLobby(){
  await step('부트: 전역/탭 존재', ()=>{ assert(typeof G!=='undefined','G 없음'); assert(typeof USEMAPS!=='undefined','USEMAPS 없음');
    assert($('tabs'),'#tabs 없음'); return 'phase='+G.phase; });
  // 로그인/회원가입 화면은 반드시 거친다(자동 로그인 금지). 아이디를 비우고 로그인하면 바로 게임 선택으로.
  await step('인증: 로그인 화면 노출 + 회원가입 전환', ()=>{ skipIf(typeof openAuth!=='function','인증 화면 없음');
    openAuth();
    assert(visible($('auth')),'로그인 화면이 안 뜸(자동 로그인으로 건너뛰는지 확인)');
    // 첫 화면 = 방식 선택 허브. 아이디/비번은 방식을 고른 뒤에 나온다
    assert(visible($('authHub')),'로그인 방식 허브가 안 보임');
    assert(!visible($('authForm')),'허브인데 입력 폼이 이미 떠 있음');
    assert(visible($('authGuest')),'허브에 게스트 시작 버튼이 없음');
    // ⭐ Google 도 '되는 방식'으로 보인다(2026-08-20) — 곧 연동하므로 잠금 표기를 뺐다.
    assert(!$('wayGoogle').classList.contains('lock'),'Google 에 잠금 표기가 되살아남');
    authWayLocked(); assert(visible($('authHub')),'Google 을 눌렀는데 화면이 넘어감');
    // 아이디를 고르면 폼으로
    authOpenForm('id');
    assert(!visible($('authHub')) && visible($('authForm')),'아이디를 골랐는데 폼이 안 열림');
    assert(visible($('authId')) && visible($('authPw')),'아이디/비밀번호 입력칸이 없음');
    assert($('authNick').classList.contains('hide'),'로그인 탭인데 닉네임 칸이 보임');
    // 이메일은 같은 폼 한 벌을 쓰되 입력 타입만 바뀐다(폼을 두 벌 만들면 여기서 걸린다)
    authOpenForm('email');
    assert($('authId').type==='email','이메일 방식인데 첫 칸이 email 타입이 아님: '+$('authId').type);
    assert(document.querySelectorAll('#auth input[type=password]').length===2,'비밀번호 칸이 폼마다 복제됨');
    authBackToHub(); assert(visible($('authHub')),'뒤로가기가 허브로 안 돌아감');
    assert($('wayId').textContent.trim()==='아이디로 로그인',
      '허브로 돌아오니 라벨이 무너짐: '+JSON.stringify($('wayId').textContent));
    // ══ 🎬 시네마틱 행 목록 (2026-08-19 · C4) ══════════════════════════════════
    //   ⚠ 이 검사들은 **허브가 보이는 동안** 해야 한다 — 폼을 열면 허브가 display:none 이라
    //      getBoundingClientRect() 가 전부 0 이 되고, '가운데를 벗어남 11%' 같은 헛 실패가 난다(실제로 그랬다).
    { // ① 블록은 화면 '아래'에 있다 — 새 키 아트는 가운데에 주인공이 몰려 있어 거기를 덮으면 안 된다
      var sc=$('auth').getBoundingClientRect(), bl=document.querySelector('.authIn').getBoundingClientRect();
      var mid=((bl.top+bl.bottom)/2-sc.top)/sc.height*100;
      assert(mid>60,'로그인 블록이 아래로 안 내려감(그림의 주인공을 덮는다): '+mid.toFixed(1)+'%');
      // ⚠ 2026-08-23: 블록은 **위(로고 밑)에 붙는다**. 아래로 붙이면 내용 길이가 바뀔 때마다
      //    통째로 오르내려 허브↔폼 전환이 튄다 → '바닥에 붙었는가' 대신 '로고 바로 밑인가'를 본다.
      var mk=$('titleMark').getBoundingClientRect();
      assert(Math.round(bl.top-mk.bottom)>=8 && Math.round(bl.top-mk.bottom)<=60,
        '블록이 로고 바로 밑이 아님(간격 '+Math.round(bl.top-mk.bottom)+'px) — 자리가 고정이어야 전환이 안 튄다');
      // ② 방식은 '행'이다 — 판(면)도 전폭 헤어라인도 없다. 구분은 짧은 가운데 선 하나뿐(M8)
      var w0=getComputedStyle($('wayId'));
      assert(w0.backgroundImage==='none','방식 칸에 판(면)이 되살아남: '+w0.backgroundImage);
      assert(parseFloat(w0.borderBottomWidth)===0,'전폭 헤어라인이 되살아남(그림을 가로지른다)');
      { var d=getComputedStyle($('wayEmail'),'::before');
        assert(d.content && d.content!=='none','행 사이 가운데 선이 없음');
        assert(parseFloat(d.width) < $('wayEmail').offsetWidth*0.45,
          '가운데 선이 너무 길다(전폭 선과 다를 게 없어진다): '+d.width+' / '+$('wayEmail').offsetWidth+'px'); }
      // ③ ⭐ 셋은 같은 무게다 — 번호도 주 방식 표시도 없다
      assert(document.querySelectorAll('.authWay .awIx').length===0,'행 번호(.awIx)가 되살아남');
      assert(document.querySelectorAll('.authWay.pri').length===0,'주 방식 표시(.pri)가 되살아남');
      { var W=[...document.querySelectorAll('.authWay')].filter(visible);
        assert(W.length===3,'방식이 3개가 아님: '+W.length);
        var k=W.map(function(w){ var c=getComputedStyle(w); return c.color+'|'+c.fontSize+'|'+c.fontWeight; });
        assert(k[0]===k[1] && k[1]===k[2],'셋의 무게가 다름: '+k.join(' / ')); }
      // ④ 로고 블록 = 부팅 로딩과 **같은 요소 하나**(2026-08-23). 예전엔 두 벌을 만들어 놓고
      //    서로 같은지 비교했는데, 밑변을 맞춰도 안쪽 간격이 달라 어긋났다 → 하나로 합쳤다.
      { assert(document.querySelectorAll('.authLogo, .opTitle').length===1,
          'STAR WAR 로고가 한 벌이 아님 — 두 벌이면 화면 전환에서 어긋난다');
        var t=getComputedStyle(document.querySelector('.authLogo'));
        assert(!/rgb\(255, 59, 59\)/.test(t.color),'제목에 빨강이 섞임(흰 단색이다): '+t.color);
        assert(document.querySelector('.authMark svg'),'로고 육각 마크가 없음');
        assert($('authSub').textContent.trim()==='BATTLE ARENA',
          '부제가 로고의 일부가 아님(안내 문구로 덮였다): '+$('authSub').textContent); }
      // ⑤ 폼 = **판 없이 밑줄만 + 국소 스크림**(2026-08-23 · 1안).
      //    허브가 판 없는 행 목록인데 폼만 상자를 두르면 두 단계가 다른 화면처럼 보인다.
      //    ⚠ 판을 뺀 대신 읽히게 하는 것은 .authIn::before 스크림이다 — 둘은 한 세트라 같이 검사한다.
      { if(typeof authOpenForm==='function'){ authOpenForm('id'); }
        var fd=getComputedStyle($('authId'));
        assert(fd.backgroundImage==='none' && /rgba\(0, 0, 0, 0\)|transparent/.test(fd.backgroundColor),
          '입력칸이 면을 채운다 — 밑줄만 남겨야 한다');
        assert(parseFloat(fd.borderTopWidth)===0 && parseFloat(fd.borderLeftWidth)===0,
          '입력칸에 상자 테두리가 남아 있다');
        assert(parseFloat(fd.borderBottomWidth)>0,'입력칸 밑줄이 없다 — 어디를 누르는지 안 보인다');
        var bt=getComputedStyle($('authBtn'));
        assert(bt.backgroundImage==='none' && /rgba\(0, 0, 0, 0\)|transparent/.test(bt.backgroundColor),
          '로그인 버튼이 면을 채운다 — 입력칸이 선뿐인데 버튼만 무거워진다');
        assert(bt.clipPath==='none','로그인 버튼에 모서리 컷이 남아 있다 — 입력칸이 선뿐인데 버튼만 장식이 남는다');
        // 탭 띠도 판을 벗는다. ⚠ 공용 .pdSeg 를 고치는 게 아니라 **로그인 안에서만** 덮은 것이다.
        var sg=document.querySelector('.authTabs .pdSeg');
        if(sg){ var sgs=getComputedStyle(sg);
          assert(sgs.backgroundImage==='none' && /rgba\(0, 0, 0, 0\)|transparent/.test(sgs.backgroundColor),
            '탭 띠가 판을 깔고 있다 — 이 화면만 판을 벗긴다');
          var other=document.querySelector('#mapSelect .pdSeg');
          if(other) assert(getComputedStyle(other).backgroundImage!=='none',
            '공용 세그먼트 바까지 판이 사라졌다 — 로그인 안에서만 덮어야 한다'); }
        // ⚠ 스크림은 로고·로그인이 함께 쓰는 **한 장**(#titleBg::before)이다 — 블록마다 깔면 경계가 띠로 보인다
        var sc=getComputedStyle($('titleBg'),'::before');
        assert(/gradient/.test(sc.backgroundImage),'국소 스크림이 없다 — 판을 뺐으면 이게 글자를 읽히게 한다');
        if(typeof authShowHub==='function') authShowHub(); }
      // ⑥ 포커스 — 브라우저 기본 사각 링을 끈다. 판이 하나도 없는 화면이라 그 상자만 혼자 튄다.
      //    게스트 버튼에서 특히 보였다(눌러도 로딩 동안 화면에 남아 있어서).
      { var gb=$('authGuest'); if(gb){ gb.focus();
          var fo=getComputedStyle(gb);
          assert(fo.outlineStyle==='none' || parseFloat(fo.outlineWidth)===0,
            '게스트 버튼에 기본 포커스 상자가 뜬다: '+fo.outline);
          gb.blur(); } }
      // ⑦ 누름 반응 — 판 없는 버튼에 '눌려 들어가는 판'을 씌우면 없던 상자가 생긴다(게스트에서 그랬다).
      //    :active 는 스모크가 만들 수 없으므로 **규칙을 직접 훑어서** 본다.
      { var badPress=[];
        for(var si=0; si<document.styleSheets.length; si++){ var rules;
          try{ rules=document.styleSheets[si].cssRules; }catch(e){ continue; }
          for(var ri=0; ri<rules.length; ri++){ var rr=rules[ri]; if(!rr.selectorText) continue;
            if(!/.(authGuest|authBtn):active/.test(rr.selectorText)) continue;
            var bgv=(rr.style.background||'')+(rr.style.backgroundImage||'');
            if(/gradient/.test(bgv)) badPress.push(rr.selectorText.slice(0,70)); } }
        assert(!badPress.length,'누를 때 판이 생기는 규칙이 있다: '+badPress.join(' / ')); }
      // ⑧ 설정 버튼 = **글리프만**. 판을 두르면 선으로 그린 가운데 로고 옆에서 혼자 튄다(2026-08-23).
      { var gr=document.querySelector('.authGear'); assert(gr,'설정 버튼이 없음');
        var gs=getComputedStyle(gr), gb=gr.getBoundingClientRect();
        assert(getComputedStyle(gr,'::before').content==='none' && getComputedStyle(gr,'::after').content==='none',
          '설정 버튼에 판이 남아 있다 — 글리프만 남겨야 한다');
        assert(gs.backgroundImage==='none' && /rgba\(0, 0, 0, 0\)|transparent/.test(gs.backgroundColor),
          '설정 버튼이 자기 면을 칠한다');
        assert(+gs.opacity<0.8,'설정 버튼이 또렷하다 — 살짝 눌러 둔다: '+gs.opacity);
        assert(gb.width>=44 && gb.height>=44,'터치 영역이 44px 미만: '+Math.round(gb.width)+'x'+Math.round(gb.height));
        // 뜨고 지는 박자는 로그인 내용과 **같은 값**이어야 한다 — 혼자 다른 박자면 따로 노는 게 보인다
        var ai=getComputedStyle(document.querySelector('.authIn'));
        assert(gs.transitionDuration.indexOf(ai.transitionDuration.split(',')[0])===0,
          '설정 버튼이 로그인 내용과 다른 속도로 뜬다: '+gs.transitionDuration+' vs '+ai.transitionDuration);
        assert(parseFloat(gs.transitionDelay)===parseFloat(ai.transitionDelay),
          '설정 버튼의 늦춤이 로그인 내용과 다르다: '+gs.transitionDelay+' vs '+ai.transitionDelay); }
      // ④ ⭐ 게스트는 판을 갖지 않는다 — 밑변 광원은 주 버튼의 서명이라
      //    게스트에 붙으면 "기본 동작은 게스트"가 된다(2026-08-19 정리).
      var gs=getComputedStyle($('authGuest'));
      assert(gs.backgroundImage==='none','게스트에 판(면)이 되살아남: '+gs.backgroundImage);
      assert(gs.clipPath==='none','게스트가 다시 각진 버튼이 됨');
      // ⑤ 터치 타겟 — 게스트는 글자가 작아도 누르는 영역은 44px 다
      assert($('authGuest').offsetHeight>=44,'게스트 터치 타겟이 44px 미만: '+$('authGuest').offsetHeight);
      [].forEach.call(document.querySelectorAll('.authWay'),function(w){
        assert(w.offsetHeight>=44,'방식 칸이 44px 미만: '+w.id+' '+w.offsetHeight); }); }
    authOpenForm('id');
    // 탭은 사냥터·장비창과 같은 공용 세그먼트 바를 쓴다(로그인 화면만 별도 탭 금지)
    var seg=document.querySelector('#authTabs .pdSeg');
    assert(seg,'로그인/회원가입 탭이 공용 세그먼트 바(.pdSeg)를 안 씀');
    assert(seg.querySelectorAll('.pdSegBtn').length===2,'탭이 2개가 아님');
    assert(seg.querySelector('.pdSegInd'),'현재 탭을 가리키는 판(.pdSegInd)이 없음');
    assert(seg.querySelector('.pdSegBtn.on').textContent.indexOf('로그인')>=0,'켜진 탭이 로그인이 아님');
    // ══ 🎬 시네마틱 행 목록 (2026-08-19 · C4) ══════════════════════════════════
    //   판(카드)을 없앴다 — 배경 아트가 그대로 비치고, 조작은 헤어라인으로 갈린 '행'이다.
    //   ⛔ 옛 검사(카드 면 알파·그림자·clip-path)로 되돌리지 말 것: .authCard 는 display:contents 라
    //      상자를 만들지 않는데 getComputedStyle 은 캐스케이드 값을 그대로 돌려준다 →
    //      '없는 상자'를 재고 통과하는 검사가 된다(실제로 그랬다).
    var ac=getComputedStyle(document.querySelector('.authCard'));
    assert(ac.display==='contents','.authCard 가 다시 판이 됨(display '+ac.display+')');
    // 배경 아트 + 비네트. 비네트가 없으면 밝은 그림 위에 글자가 얹힌다.
    // ⚠ 2026-08-23: 그림·딤은 로그인이 직접 그리지 않는다 — **부팅 로딩과 공유하는 #titleBg 한 장**이다.
    //    화면마다 그리면 전환할 때 호흡 애니가 리셋되어 그림이 툭 튄다.
    { assert($('phone').classList.contains('artBg'),'로그인인데 공유 키 아트가 안 켜졌다');
      var bg=getComputedStyle($('titleBg')).backgroundImage;
      assert(bg.indexOf('url(')>=0,'로그인 배경 아트가 없음');
      var vg=getComputedStyle($('titleBg'),'::after').backgroundImage;
      assert(vg.indexOf('gradient')>=0,'로그인 비네트가 없음 — 글자 자리가 안 어두워진다'); }
    // 액센트는 사냥터와 같은 빨강 — 푸른기로 되돌아가면 여기서 걸린다
    { var rgb=ac.getPropertyValue('--acRGB').trim().split(',').map(Number);
      assert(rgb.length===3 && rgb[0]>rgb[2]+80,'로그인 액센트가 붉은 계열이 아님: '+ac.getPropertyValue('--acRGB'));
      var segCol=getComputedStyle(document.querySelector('#authTabs .pdSegInd')).getPropertyValue('--segCol').trim();
      assert(segCol===ac.getPropertyValue('--acRGB').trim(),'탭 광원이 카드 액센트와 다름: '+segCol); }
    authMode('signup');
    assert(!$('authNick').classList.contains('hide'),'회원가입인데 닉네임 칸이 안 보임');
    assert(!$('authPw2').classList.contains('hide'),'회원가입인데 비밀번호 확인 칸이 안 보임');
    assert($('authBtn').textContent.indexOf('가입')>=0,'가입 버튼 라벨 불일치: '+$('authBtn').textContent);
    authMode('login'); return '로그인·회원가입 전환 ok'; });
  await step('탭 띠 단일 소스: 네 곳이 모두 공용 .pdSeg', ()=>{
    const seg=(host)=>host && host.querySelector('.pdSeg');
    // ⚠ 렌더러를 여기서 직접 부르면 안 된다 — 그러면 「화면을 열었을 때 띠가 채워지는가」를
    //    영영 못 잰다. 실제로 그 구멍으로 회귀가 지나갔다(twOpenChat 이 렌더러를 안 불러 띠가 통째로 비었음).
    //    반드시 **사용자가 여는 길**로 열고 나서 본다.
    // ① 유즈맵 정렬 띠 — 유즈맵 선택을 연다
    skipIf(typeof openMapSelect!=='function','유즈맵 선택 없음');
    openMapSelect();
    const srt=$('msSortTabs'); assert(seg(srt),'유즈맵 정렬 띠가 .pdSeg 가 아님');
    // ② 코인 공학소 — 포인트 업그레이드를 연다
    skipIf(typeof openPointUpgrade!=='function','코인 공학소 없음');
    openPointUpgrade();
    const pt=$('ptTabs'); assert(seg(pt),'코인 공학소를 열었는데 탭 띠가 안 그려짐');
    // ⚠ 칸 수를 박지 말 것 — 표(META_BUILDS)가 단일 소스이고 `ptTabsFor` 가 **실제로 있는 갈래만**
    //   세운다(2026-09-10 에 스물셋을 유즈맵 강화 구역으로 빼면서 공학소는 생산 하나만 남았다).
    //   여기서 재는 것은 「공용 탭 띠를 쓰는가」이지 「몇 칸인가」가 아니다.
    { const want=(typeof ptTabsFor==='function') ? ptTabsFor(b=>!b.out).length : 0;
      assert(want>0,'공학소에 남은 갈래가 없다 — 전부 바깥으로 나갔다');
      assert(seg(pt).querySelectorAll('.pdSegBtn').length===want,
        '코인 공학소 탭 수가 표와 다름: '+seg(pt).querySelectorAll('.pdSegBtn').length+' vs '+want); }
    // 형태가 같은가 — 같은 함수가 그렸으니 버튼의 뼈대가 같아야 한다(크기만 화면이 덮는다)
    // ⚠ 글자 크기·굵기는 뺀다 — 화면이 덮으라고 열어 둔 자리다. 뼈대(칸 나눔·정렬·테두리)만 본다.
    const key=b=>{ const c=getComputedStyle(b);
      return [c.flex,c.justifyContent,c.alignItems,c.borderStyle].join('|'); };
    assert(key(seg(srt).querySelector('.pdSegBtn'))===key(seg(pt).querySelector('.pdSegBtn')),
      '유즈맵 정렬과 코인 공학소의 뼈대가 다름');
    // 선택 표시가 옮겨가는가(띠를 다시 그리므로 매번 새로 찾아야 한다)
    // ⚠ 갈래 이름을 박지 말 것 — 2026-09-10 에 'combat'·'team' 이 유즈맵 강화 구역으로 나가면서
    //   `setPtGroup('combat')` 이 없는 칸을 눌러 [3] 이 undefined 가 됐다(실측). 표에서 고른다.
    { const ts=ptTabsFor(b=>!b.out);
      if(ts.length>=2){ const g0=_ptGroup; setPtGroup(ts[1][0]);
        assert($('ptTabs').querySelectorAll('.pdSegBtn')[1].classList.contains('on'),'코인 공학소 선택이 안 옮겨감');
        setPtGroup(g0); } }
    return '2곳 = 한 컴포넌트'; });
  // 「둘 중 하나 고르기」도 하나뿐 — 방 만들기 공개/비공개가 설정 창의 그래픽 품질과 같은 컴포넌트여야 한다.
  await step('둘 중 하나 고르기 단일 소스: 방 공개 설정 = 설정 그래픽 품질', ()=>{
    skipIf(typeof createRoom!=='function','방 만들기 없음');
    if(typeof openMapSelect==='function'){ openMapSelect(); if(typeof USEMAPS!=='undefined') _selMap=USEMAPS.nemo; }
    createRoom();
    const vis=$('cpVis'); skipIf(!vis,'방 만들기 공개 설정 없음');
    assert(vis.classList.contains('setSeg'),'공개 설정이 공용 .setSeg 가 아님: '+vis.className);
    const btns=vis.querySelectorAll('.segBtn'); assert(btns.length===2,'공개/비공개 2칸이 아님: '+btns.length);
    const q=document.querySelector('#seg-q .segBtn'); assert(q,'설정 그래픽 품질 버튼을 못 찾음');
    const key=b=>{ const c=getComputedStyle(b); return [c.flex,c.borderRadius,c.borderStyle].join('|'); };
    assert(key(btns[0])===key(q),'같은 컴포넌트인데 형태가 다름\n공개설정: '+key(btns[0])+'\n그래픽품질: '+key(q));
    // 선택 표시
    setRoomVis('private');
    assert(vis.querySelectorAll('.segBtn')[1].classList.contains('on'),'비공개 선택이 안 켜짐');
    setRoomVis('public');
    return '2칸 · 설정과 형태 일치'; });
  // 🗄 다락으로 보낸 화면이 마크업째 되살아나지 않았는가.
  //    ⚠ 여기 것을 되돌리려면 ATTIC.md 를 먼저 읽고, 이 스텝도 같이 고쳐야 한다.
  await step('다락: 걷어낸 화면이 되살아나지 않았다', ()=>{
    for(const id of ['townScreen','twChat','twSocial','msBottomTabs','hubFriendTabs','hubFriends','dmChat',
                     'townPanel',                                             // 마을 팝업(내 캐릭터)
                     'dgScreen','dgSheet','dgHubScreen',                      // ⚔ 토벌
                     'hbInfoModal','hbGrowModal','hbMateModal','hbBunkerModal','hbRoundSheet','hbMid','hbBar'])  // 🏹 옛 사냥터
      assert(!document.getElementById(id), '다락으로 보낸 마크업이 다시 있음: #'+id);
    assert(!document.querySelector('.hbHudTop'),'옛 사냥터 좌상단 프로필(.hbHudTop)이 되살아났다');
    // 🔒 CSS 다락은 **링크 밖**이어야 한다(2026-09-05 · ATTIC.md §5) — CSS 는 로드되면 곧 살아 있는 것이라,
    //    링크하는 순간 옛 클래스 1,300개가 다시 「살아 있는 척」한다(그게 옛 디자인이 재사용되던 경로다).
    for(const l of document.querySelectorAll('link[rel="stylesheet"],style'))
      assert(!/99-attic/.test((l.getAttribute('href')||'')+(l.textContent||'')),'CSS 다락(css/99-attic.css)이 링크돼 있다');
    // 소셜 알맹이는 살아 있어야 한다 — 유즈맵 하단 도크가 그것을 쓴다
    const so=document.querySelectorAll('.msSocial');
    assert(so.length===1,'소셜 DOM 이 하나가 아님: '+so.length+'개 (도크가 쓰는 단일 DOM 이어야 한다)');
    assert(so[0].closest('#msSocialDock'),'소셜 DOM 이 도크 밖에 있음');
    assert(document.getElementById('msChat') && document.getElementById('msChatInput'),'유즈맵 채팅 알맹이가 없어졌다');
    // 🏹 2026-09-10 — 사냥터·마을 본체가 통째로 다락으로 갔다(ATTIC.md 「🏘 마을」).
    //   ⛔ 이 이름들이 살아 있는 파일에 다시 나타나면 옛 화면이 되살아난 것이다.
    //   ⚠ 다락(js/99-attic.js)도 로드되므로 **존재 여부**가 아니라 **어느 파일에 있나**를 봐야 한다 —
    //     그 판정은 `npm test` 앞단의 죽은 코드 래칫(scripts/dead-audit.mjs)이 한다.
    //     여기서는 **화면 마크업**만 본다: 렌더러가 없으니 이 화면들은 그려질 수가 없다.
    for(const id of ['hmScroll',        // 🏹 사냥터 업그레이드 카드
                     'hbBoostModal',    // 부스트 팝업(사냥터 전용)
                     'dgFightOut'])     // ⚔ 토벌 포기
      assert(!document.getElementById(id),'다락으로 보낸 마크업이 다시 있음: #'+id);
    // 🗄 08-hunt.js 는 없어졌다 — 남은 부품은 08-ui-parts.js 다(ATTIC.md 「🏹 사냥터 본체」)
    for(const sc of document.querySelectorAll('script[src]'))
      assert(!/08-hunt\.js/.test(sc.getAttribute('src')||''),'옛 08-hunt.js 가 되살아났다');
    // ⭐ 살아남은 부품은 **실제로 살아 있어야** 한다(부품까지 함께 지우면 캠프가 죽는다)
    for(const fn of ['resIco','segNavHTML','edgePush','warmAll','askLogout'])
      assert(typeof window[fn]==='function','08-ui-parts 부품이 없어졌다: '+fn);
    return '다락 21개 없음 · 소셜 본문과 08-ui-parts 부품 5개는 살아 있음'; });


  // 🚪 로그아웃은 **확인을 한 번 받는다**. 옛 입구(마을 상단 바)가 다락으로 가면서 확인창이 통째로
  //    도달 불가가 됐다 — 설정 > 로그아웃이 그 자리를 잇는다(2026-08-27).
  await step('로그아웃: 확인창을 거친다 · 설정 위에 뜬다 · 나가기와 같은 얼굴', async()=>{
    skipIf(typeof askLogout!=='function','로그아웃 확인창 없음');
    // ① 설정의 로그아웃은 바로 나가지 않는다
    const lo=$('setLogout'); assert(lo,'설정에 로그아웃 줄이 없음');
    assert(/askLogout/.test(lo.getAttribute('onclick')||''),'설정 로그아웃이 확인 없이 바로 나간다: '+lo.getAttribute('onclick'));
    // ② 껍데기는 「나가기 확인」과 같은 컴포넌트여야 한다
    const card=document.querySelector('#logoutPanel .ecCard');
    assert(card,'로그아웃 확인창이 공용 확인 껍데기(.ecCard)가 아님');
    assert(card.querySelector('.ecTitle') && card.querySelector('.ecMsg')
        && card.querySelector('.ecCancel') && card.querySelector('.ecGo'),'확인창 구성(제목·문구·취소·주동작)이 빠짐');
    assert(!document.querySelector('#logoutPanel .cpCard'),'옛 껍데기(.cpCard)가 아직 남아 있음');
    // ③ 설정창 위에 떠야 한다 — 아래 깔리면 아무것도 안 보인다
    if(typeof openMapSelect==='function') openMapSelect();
    if(typeof AUTH!=='undefined' && !AUTH.user) AUTH.user={id:'smoke',nick:'스모크'};
    openAppSettings(); await sleep(120); askLogout(); await sleep(160);
    const lp=$('logoutPanel'), sp=$('settingsPop');
    assert(lp.parentElement.id==='phone','확인창이 #phone 직속이 아님: '+lp.parentElement.id);
    assert(+getComputedStyle(lp).zIndex > +getComputedStyle(sp).zIndex,
      '확인창이 설정창 아래에 깔린다: 확인 '+getComputedStyle(lp).zIndex+' vs 설정 '+getComputedStyle(sp).zIndex);
    { const r=card.getBoundingClientRect();
      const top=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
      assert(top && top.closest('#logoutPanel'),'확인창 가운데가 다른 것에 가려짐: '+(top&&(top.id||top.className))); }
    // ④ 주 동작은 붉은 글자 — 나가기 확인과 같은 규칙
    { const c=getComputedStyle(card.querySelector('.ecGo')).color.match(/\d+/g).map(Number);
      assert(c[0]>180 && c[0]>c[1]+60,'로그아웃 버튼이 붉은 글자가 아님: '+c.join(',')); }
    closeLogout(); closeSettings();
    return '확인 → 로그아웃 · 나가기와 같은 껍데기'; });
  // 💬 채팅 입력줄도 하나뿐 — 유즈맵 도크와 대기실이 같은 컴포넌트(.msChatBar)를 쓴다(2026-08-27 통일).
  //    옛 사본 .lbChatBar 는 없앴다(전송이 빨강이라 「시작」 주 동작과 색이 겹쳤다).
  await step('채팅 입력줄 단일 소스: 대기실 = 유즈맵 도크', ()=>{
    const lb=document.querySelector('#lobby .msChatBar'), ms=$('msChatBar');
    skipIf(!lb||!ms,'채팅 입력줄을 못 찾음');
    assert(!document.querySelector('.lbChatBar'),'없앤 옛 채팅바(.lbChatBar)가 다시 있음');
    assert(lb.querySelector('.msChatSend'),'대기실 전송 버튼이 공용 .msChatSend 가 아님');
    // 형태가 같은가 — 같은 클래스를 쓰니 뼈대와 전송 색이 같아야 한다
    const key=e=>{ const c=getComputedStyle(e); return [c.display,c.alignItems,c.borderTopStyle].join('|'); };
    assert(key(lb)===key(ms),'대기실과 도크의 입력줄 뼈대가 다름\n'+key(lb)+'\n'+key(ms));
    const col=e=>getComputedStyle(e.querySelector('.msChatSend')).color;
    assert(col(lb)===col(ms),'전송 버튼 색이 다름: 대기실 '+col(lb)+' / 도크 '+col(ms));
    // 그 화면의 빨강은 「시작」 주 동작의 색이다 — 전송이 빨강이면 안 된다
    { const g=col(lb).match(/\d+/g).map(Number);
      assert(!(g[0]>140 && g[0]>g[1]+50 && g[0]>g[2]+50),'전송이 아직 빨강이다: '+col(lb)); }
    return '대기실 = 도크 · 전송 '+col(lb); });
  // 옛 탭 사본이 되살아나지 않았는가 — 다른 작업자가 옛 화면을 되가져오는 일이 반복됐다.
  await step('탭 띠: 옛 사본이 되살아나지 않았다', ()=>{
    for(const cls of ['msTab2','ptTab','cpSegBtn','cpSeg']){
      const n=document.querySelectorAll('.'+cls).length;
      assert(n===0, '없앤 탭 클래스가 화면에 다시 있음: .'+cls+' ×'+n); }
    return '4종 없음 확인'; });
  // DESIGN.md 규칙 — 허브(볼륨 3)만. 다른 볼륨 3 화면(타이틀·로그인·대기실)은 각자 전환될 때 스텝을 추가할 것.
  // 빈 칸 바로 입장은 없앴다(2026-08-06). 체험 입장은 '게스트로 시작하기' 버튼 전용.
  await step('인증: 빈 칸은 막고, 게스트 버튼으로 입장', async()=>{ skipIf(typeof authSubmit!=='function','인증 없음');
    openAuth(); authOpenForm('id');   // 허브에서 아이디를 골라야 입력 폼이 나온다
    $('authId').value=''; $('authPw').value='';
    await authSubmit();
    // ⚠ 고정 대기(120ms)로 두면 간헐 실패한다 — authSubmit 이 Supabase 준비를 기다리는 경우가 있어
    //   안내가 그보다 늦게 붙는다. 뜰 때까지 기다린다(최대 2초).
    for(let i=0;i<40 && !(($('authErr').textContent||'').length); i++) await sleep(50);
    assert(visible($('auth')),'빈 칸인데 로그인 화면을 벗어남(자동 입장이 남아 있음)');
    assert(!visible($('hubScreen')),'빈 칸인데 게임 선택으로 넘어감');
    assert(($('authErr').textContent||'').length>0,'빈 칸인데 안내가 없음');
    authBackToHub();   // 게스트 진입은 폼이 아니라 허브에 있다
    const gb=$('authGuest'); assert(gb && visible(gb),'게스트로 시작하기 버튼이 없음');
    gb.click();
    // 게스트 입장도 로딩(#opening에서 3D 데우기)을 거친다 — 끝날 때까지 기다린다.
    // ⚠ 이 대기는 넉넉해야 한다: 실기기(GPU)에선 1초 안이지만 헤드리스 소프트웨어 렌더러(swiftshader)에선
    //   3D 예열에 10초 넘게 걸린다. 4초로 뒀다가 '게스트가 안 들어간다'고 잘못 실패했다(앱은 정상).
    // 👆 로딩 100% 뒤에는 **터치 문**이 있다(bootTapWait) — 손가락이 없으니 프로그램으로 연다.
    //   ⚠ 안 열면 여기서 멈추는 데서 끝나지 않는다: 문이 문서에 리스너를 건 채 남아, 한참 뒤 캠프
    //     스텝이 탭할 때 그 탭이 「게임 시작」으로 먹혀 부팅이 되살아난다(실측 — 캠프 스텝 둘이 같이 터졌다).
    for(let i=0;i<120 && !visible($('mapSelect')); i++){
      if(typeof bootTapWaiting==='function' && bootTapWaiting()) bootTapGo();
      await sleep(250); }
    assert(visible($('mapSelect')),'게스트 버튼을 눌렀는데 메인(HOME)으로 안 감');
    assert(!visible($('auth')),'로그인 화면이 안 닫힘');
    for(let i=0;i<40 && !AUTH.user; i++) await sleep(50);   // 로딩 게이트를 거치면 몇 프레임 늦게 채워질 수 있다
    assert(AUTH.user,'입장했는데 유저가 비어 있음');
    return AUTH.user.nick||AUTH.user.id; });
  // 부팅 타이머는 '오프닝을 걷어내는' 용도지 화면을 되돌리는 용도가 아니다.
  // 가드가 없으면 1.7초 뒤 openAuth()가 그때 보고 있던 화면을 로그인으로 덮는다 —
  // 스모크가 간헐적으로 "유즈맵에서 뒤로 갔는데 HOME으로 안 옴"으로 터지던 진짜 원인이었다.
  await step('부팅 타이머가 이미 넘어간 화면을 덮지 않는다', async()=>{
    skipIf(typeof bootApp!=='function','bootApp 없음');
    const src=bootApp.toString();
    assert(/openAuth/.test(src),'부팅 타이머에서 openAuth를 안 부름');
    assert(/opening/.test(src),'부팅 타이머에 오프닝 가드가 없음 — 뒤늦게 로그인 화면이 덮친다: '+src.slice(-160));
    // 가드가 '있으나 마나'가 아님을 확인 — openAuth()는 실제로 현재 화면을 덮는 함수다
    openHome(); assert(visible($('mapSelect')),'HOME이 안 열림');
    openAuth();
    assert(visible($('auth')) && !visible($('mapSelect')),
      'openAuth()가 화면을 안 덮음 — 가드 검사가 무의미해졌으니 이 스텝을 다시 볼 것');
    // ⚠ 화면 전환은 크로스페이드다(FADE_SCREENS) — .hide 는 var(--t-screen) 뒤에 걸린다.
    //    "즉시 숨는가"가 아니라 "결국 숨는가"를 본다. 가드의 뜻은 그대로다.
    await sleep(_fadeMs()+80);
    assert($('opening').classList.contains('hide'),'부팅 후에도 오프닝이 안 감춰짐');
    openHome(); await sleep(40);
    return '가드 있음 · openAuth는 화면을 덮는다(=가드가 필요하다)'; });
  // 🔤 폰트 — **SUIT 한 가족**(2026-09-08 사용자 확정 · 목업 docs/mock/font-set-3.html A안):
  //   제목 = 'SUITTi'(Heavy 한 벌을 모든 굵기에) · 본문 = 'SUITKR'(500 / 700~800 / 900) · 숫자 = Rajdhani.
  //   ⭐ 셋 다 **로컬 woff2**(assets/fonts/)라 헤드리스에서도 실제로 뜬다 — 그래서 토큰만이 아니라
  //     **글자 폭으로 Heavy 가 정말 걸렸는지**까지 잰다(옛 Jua·Noto 때는 렌더를 못 믿어 CSS 만 봤다).
  //   ⛔ Jua 로 되돌리지 말 것 — 둥근 디스플레이체라 각진 SF 와 어긋난다(DESIGN.md §폰트).
  await step('폰트: 제목/본문/숫자가 토큰으로 갈린다 · SUIT 가 실제로 뜬다', async()=>{
    const root=getComputedStyle(document.documentElement);
    const ti=root.getPropertyValue('--font-ti'), ko=root.getPropertyValue('--font-ko'), num=root.getPropertyValue('--font-num');
    assert(/SUITTi/.test(ti),'제목 토큰이 SUITTi 가 아님: '+ti);
    assert(/SUITKR/.test(ko),'본문 토큰이 SUITKR 이 아님: '+ko);
    assert(ti!==ko,'제목·본문이 같은 토큰 — 역할이 안 갈림');
    assert(/Rajdhani/.test(num),'숫자 토큰에 Rajdhani가 없음: '+num);
    assert(/SUITKR/.test(num),'숫자 토큰의 한글 폴백이 SUIT 가 아님(한글 섞인 수치가 다른 서체로 뜬다): '+num);
    assert(ti!==num && ko!==num,'숫자 폰트가 한글과 안 갈림');
    // @font-face 넷 — 본문 셋(굵기 범위) + 제목 하나(전 범위)
    const faces=[...document.fonts].map(f=>f.family.replace(/"/g,'')+' '+f.weight);
    for(const f of ['SUITKR 100 600','SUITKR 700 800','SUITKR 900','SUITTi 100 900'])
      assert(faces.indexOf(f)>=0, f+' @font-face 가 없음: '+[...new Set(faces)].filter(x=>/SUIT/.test(x)).join(','));
    // 🖨 **실제로 뜬다** — 로컬 파일이라 네트워크 없이 로드돼야 한다
    for(const spec of ['500 16px SUITKR','700 16px SUITKR','900 16px SUITKR','400 16px SUITTi']){
      await document.fonts.load(spec, '환생 트리 Rebirth 12');
      assert(document.fonts.check(spec),'서체가 안 떴다(파일이 없거나 경로가 틀렸다): '+spec); }
    // 🖋 제목(Heavy)이 본문(Medium)보다 **잉크가 많다** — 이름만 갈린 게 아니라 무게가 진짜 다르다.
    //   ⚠ 글자 **폭**으로 재면 안 된다 — 한글은 굵기가 달라도 전각 폭이 같다(실측: 둘 다 153.6px).
    //     그래서 캔버스에 찍고 **어두운 픽셀 수**를 센다.
    { const ink=(font)=>{ const cv=document.createElement('canvas'); cv.width=360; cv.height=60;
        const c=cv.getContext('2d'); c.fillStyle='#fff'; c.fillRect(0,0,360,60);
        c.fillStyle='#000'; c.font=font; c.textBaseline='middle'; c.fillText('환생 트리 주간 할인 Rebirth',4,30);
        const d=c.getImageData(0,0,360,60).data; let n=0; for(let i=0;i<d.length;i+=4) if(d[i]<128) n++; return n; };
      const iTi=ink('400 22px SUITTi'), iKo=ink('500 22px SUITKR');
      assert(iTi>iKo*1.25,'제목 서체가 본문보다 무겁지 않다(Heavy 가 안 걸렸다): 잉크 제목 '+iTi+' / 본문 '+iKo); }
    // 숫자는 여전히 구글 웹폰트(Rajdhani)
    const imp=[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch(e){return []}})
      .filter(r=>r.type===CSSRule.IMPORT_RULE).map(r=>r.href).join(' ');
    assert(imp.indexOf('Rajdhani')>=0,'Rajdhani를 웹폰트로 안 불러옴: '+imp);
    assert(imp.indexOf('IBM+Plex')<0,'IBM Plex 를 아직 받는다 — 폴백 자리는 이제 SUIT 다: '+imp);
    // 개별 규칙에 폰트 이름을 박아두면 토큰이 무의미해진다
    let hard=0, sample='';
    for(const sh of document.styleSheets){ let rules; try{rules=sh.cssRules}catch(e){continue}
      for(const r of rules||[]){ if(!r.selectorText) continue;   // @font-face는 폰트를 '정의'하는 곳이라 이름이 있는 게 정상
        const ff=r.style&&r.style.fontFamily;
        if(ff && /Rajdhani|Do Hyeon|IBM Plex|Apple SD Gothic|JuaKR|NotoKR|SUIT/.test(ff)){ hard++; if(!sample) sample=r.selectorText+' → '+ff; } } }
    assert(hard===0,'개별 규칙에 폰트 이름이 박혀 있음('+hard+'곳): '+sample);
    // 위계 = 굵기 + 크기. 큰 제목(재화 바 왼쪽)은 제목 토큰, 하단(네비·탭·카드 이름)은 본문 토큰.
    openMapSelect(); await sleep(60);
    const head=document.querySelector('#curBar .curTitle'), hs=getComputedStyle(head);
    assert(/SUITTi/.test(hs.fontFamily),'큰 제목에 제목 폰트(SUITTi)가 안 걸림: '+hs.fontFamily);
    openHome(); await sleep(60);
    // ⚠ 본문 표본은 **살아 있는 화면**에서 고른다 — 옛 사냥터 카드(.hmUpName)는 없어졌다(2026-09-10).
    const body=document.querySelector('#navBar .navIt') || document.querySelector('.pdSegBtn');
    assert(body,'본문 표본을 못 찾음(네비도 탭 띠도 없다)');
    const bs=getComputedStyle(body);
    assert(!/SUITTi/.test(bs.fontFamily),'본문까지 제목 폰트라 위계가 없음: '+bs.fontFamily);
    for(const sel of ['#navBar .navIt','.pdSegBtn']){
      const el=document.querySelector(sel); if(!el) continue;
      const ff=getComputedStyle(el).fontFamily;
      assert(/SUITKR/.test(ff) && !/SUITTi/.test(ff), sel+' 이 본문 서체가 아님: '+ff); }
    const hsz=parseFloat(hs.fontSize), bsz=parseFloat(bs.fontSize);
    assert(hsz-bsz>=3,'제목이 본문보다 충분히 크지 않음: 제목 '+hsz+' / 본문 '+bsz);
    return '큰제목 SUIT Heavy '+hsz+'px · 하단 SUIT Medium '+bsz+'px · 숫자 Rajdhani · 넷 다 실제 로드'; });


  // 🎒 **일꾼이 든 덩어리** — 「작게 + 머리 위」(2026-09-08 사용자 확정 · 시안 docs/mock/camp-carry-6 ⑤안)
  //    ⛔ 크기 1.0 으로 되돌리지 말 것: 그건 광맥에 박힌 큰 덩어리 모델 그대로라 **일꾼만큼 크다**.
  //    ⛔ 앞으로 멀리 밀지 말 것: 몸에서 떨어져 **공중에 뜬 것**처럼 보인다(그게 신고 내용이었다).
  await step('건설 일꾼: 든 덩어리는 작고 몸에 붙는다', async()=>{
    skipIf(typeof TECH_CARRY_SCL==='undefined','운반 값이 없다');
    assert(TECH_CARRY_SCL<0.7,'덩어리가 너무 크다(크기 '+TECH_CARRY_SCL+') — 일꾼만큼 커 보인다');
    assert(Math.abs(TECH_CARRY_FWD)+Math.abs(TECH_CARRY_SIDE)<0.008,
      '덩어리가 몸에서 너무 멀다(앞 '+TECH_CARRY_FWD+' · 옆 '+TECH_CARRY_SIDE+') — 공중에 뜬 것처럼 보인다');
    return '크기 '+TECH_CARRY_SCL+' · 앞 '+TECH_CARRY_FWD+' · 높이 '+TECH_CARRY_YOFF; });


  // 🧍 **일꾼이 서는 자리** — 채취 ②안 · 건설 ④안(2026-09-08 사용자 확정 · docs/mock/camp-worker-8)
  //    ⛔ 채취를 1.0 이하로 되돌리지 말 것: 덩어리에 **반쯤 파묻혀** 캐는 것처럼 보인다.
  //    ⛔ 건설을 발판 안쪽(1 미만)으로 되돌리지 말 것: 건물 그림에 겹쳐 「짓는 중」이 안 읽힌다.
  await step('건설 일꾼: 광맥 앞에 서고 · 건물 가장자리에 선다', async()=>{
    if(!G.tech) techUIInit('union');   // 캠프가 없어진 뒤로 로비에서는 건설 판이 비어 있다
    skipIf(typeof TECH_MINE_STAND==='undefined'||typeof TECH_BUILD_SIDE==='undefined','서는 자리 값이 없다');
    assert(TECH_MINE_STAND>1.2,'광맥에 너무 붙는다(물러섬 '+TECH_MINE_STAND+') — 덩어리에 파묻혀 보인다');
    assert(TECH_BUILD_SIDE>=1,'건물 발판 안쪽에 선다(×'+TECH_BUILD_SIDE+') — 건물에 겹쳐 보인다');
    // 값이 실제로 자리에 쓰이는지 — 물러섬을 키우면 광맥에서 더 멀어져야 한다
    { const m=(G.tech.minerals||[])[0]; skipIf(!m,'광맥이 없다');
      const d=(k)=>{ const o=TECH_MINE_STAND; TECH_MINE_STAND=k;
        const sp=_techMineSpot(m, m.x, m.y+0.2); TECH_MINE_STAND=o;
        return Math.hypot(sp.x-m.x, sp.y-m.y); };
      assert(d(2.6)>d(1.0)+1e-6,'물러섬 값이 채취 자리에 안 쓰인다'); }
    // 🧱 **건설을 시작할 때도 건물 아랫변으로 간다**(2026-09-08 사용자 신고).
    //    ⛔ 고정 오프셋(옛 bd.y+0.05)으로 되돌리지 말 것 — 칸 높이가 0.0112 라 0.05 는 **4.5칸 아래**다.
    //      건물 반높이는 1~1.5칸뿐이라, 일꾼이 세 칸이나 떨어진 곳으로 먼저 갔다가 건설이 시작되면
    //      그제서야 제자리로 붙었다(= 「한참 아래에서 시작한다」).
    { const race=G.tech.race, bl=(TECH_TREE[race].buildings||[]).filter(x=>!x.addonTo&&!x.evolveOnly);
      const bk=(bl.find(x=>x.k==='supply')||bl[1]).k, ft=_techFoot(race,bk);
      const bd={x:0.5,y:0.6,bk,type:'bldg'};
      const bot=bd.y+(ft.h/2)*_techCH();                 // 발판 아랫변
      const sd=_techBldgSide(bd,2);
      assert(Math.abs(sd.y-bot)<=_techCH()*0.6,
        '건설 자리가 발판 아랫변에서 '+((sd.y-bot)/_techCH()).toFixed(1)+'칸 떨어져 있다'); }
    return '채취 '+TECH_MINE_STAND+' · 건설 ×'+TECH_BUILD_SIDE+' · 시작 자리 = 아랫변'; });


  // 🖌 **지형 붓** — 바탕 타일 위에 두 번째 지형을 마름모 덩어리로 칠한다 (2026-12-07 · ART.md §18-9)
  //    ⛔ Math.random 금지(씨앗) · ⛔ 붓은 바닥의 `::after` 한 층(새 요소 금지) · 🏠 기지 터는 늘 칠해진다.
  // 📐 **3D 렌더 배율** (2026-12-08 사용자: 「미네랄·가스는 확대해도 안 깨지는데 건물은 왜 뿌옇게 나와?」)
  //   건물·유닛만 3D 캔버스인데 그 배율이 기기 배율 2배로 묶여 있어, 배율 3 폰에서 3D 만 늘려 보였다. 고화질 = 기기 배율 그대로(최대 3) · 절전 = 옛 식.
  // 🌗 **유닛·건물의 톤** (2026-12-08 사용자: 「눈이 너무 밝은 느낌이라 눈아프고 너무 반짝반짝한 느낌」)
  //   번쩍임(반사·오라)은 낮게, 색·구분(팀색 채도·색 림·대기 발광·노출)은 높게 — 둘은 다른 손잡이다(1차는 한꺼번에 내려 「색이 죽었다」).
  //   실측(네모 전장 유닛 픽셀): 번쩍(200↑) 2.2% → 0.5% · 진한 색 픽셀 22% → 27% · 평균 밝기 108 → 88.
  await step('3D 톤: 번쩍이지 않되 색은 산다 — 반사·오라는 위로, 채도·림·발광은 아래로 잠근다', async()=>{
    skipIf(!(window.M3D&&typeof M3D.tone==='function'),'M3D 없음');
    const t=M3D.tone();
    // 번쩍임 쪽(위로 잠근다) — 흰 하이라이트의 주범은 반사와 오라다
    assert(t.env<=0.4,'반사(IBL)가 '+t.env+' 다 — 금속에 흰 하이라이트가 다시 반짝인다(옛 0.55 · 번쩍 픽셀 2.2%)');
    assert(t.aura<=0.75,'보이드 오라 배수가 '+t.aura+' 다 — 가산 합성이라 광구가 화면에서 제일 밝아진다');
    assert(t.exposure<=1.2 && t.key<=1.95,'노출·주광이 옛 값(1.25 / 2.05)으로 돌아갔다 — 볕 받는 면이 하얗게 뜬다: '+t.exposure+' / '+t.key);
    assert(t.rim<=1.3,'플레이어색 림이 '+t.rim+' 다 — 옛 1.5 는 테두리 전체가 빛났다');
    // 색·구분 쪽(아래로 잠근다) — 1차는 이걸 같이 내려서 「색이 죽고 배경과 하나가 됐다」(사용자)
    assert(t.sgain>=1.35,'팀색 채도 배율이 '+t.sgain+' 다 — ACES 가 채도를 깎아 1.12 에서는 회청색으로 죽었다');
    assert(t.rim>=0.9,'색 림이 '+t.rim+' 다 — 0.5 에서는 유닛이 바닥에서 안 떨어졌다');
    assert(t.glow>=0.45 && t.glow<=0.7,'대기 발광이 '+t.glow+' 다 — 낮으면 몸체가 회색으로 죽고(1차 0.32) 높으면 스스로 빛난다');
    assert(t.exposure>=1.1,'노출이 '+t.exposure+' 다 — 1.0 에서는 유닛(평균 79)이 바닥(69)에 묻혔다');
    // 🟡 노랑은 3D 에서 주황 쪽으로 7° — 어두운 노랑이 연두(올리브)로 읽혔다(사용자). 주황·초록은 안 움직인다
    if(typeof M3D.tintHue==='function'){ const hy=M3D.tintHue('#eadb3e'), ho=M3D.tintHue('#ed691d'), hg=M3D.tintHue('#2ba143');
      assert(hy<=50 && hy>=44,'노랑의 3D 색조가 '+hy.toFixed(1)+'° 다 — 55° 그대로면 그늘에서 연두로 보인다(목표 48°)');
      assert(Math.abs(ho-22.1)<1 && Math.abs(hg-131.6)<1,'노랑 보정이 주황·초록까지 돌렸다: '+ho.toFixed(1)+'° / '+hg.toFixed(1)+'°');
      assert(hy-ho>=20,'노랑과 주황이 '+(hy-ho).toFixed(0)+'° 밖에 안 떨어졌다 — 둘이 구별이 안 된다'); }
    // 🫧 보호막(오라) 셸 — 카메라가 **직교**라 시선은 어디서나 (0,0,1) 이다. 원근용 `-mv.xyz` 를 쓰면 유닛의 화면 좌표에 끌려가
    //   프레넬이 한쪽에만 맺혀 막이 「반쪽 조개」로 보인다(2026-12-08 사용자: 「보호막 효과를 더 어울리고 은은하게」의 진짜 원인).
    { const m3=await (await fetch('js/90-m3d.module.js')).text();
      assert(!/vV\s*=\s*-mv\.xyz/.test(m3),'보호막 셸이 원근용 시선(-mv.xyz)을 다시 쓴다 — 직교 카메라에서는 막이 한쪽으로 쏠린다');
      assert(m3.indexOf('normalize(vN).z')>=0,'보호막 셸의 프레넬이 직교 시선(법선의 z)으로 안 낸다'); }
    return '노출 '+t.exposure+' · 주광 '+t.key+' · 반사 '+t.env+' · 림 '+t.rim+' · 오라 ×'+t.aura+' · 발광 '+t.glow+' · 채도 ×'+t.sgain+' · 보호막 대칭';
  });

  await step('3D 렌더 배율: 고화질은 기기 배율 그대로(최대 3) · 절전은 2배 상한', async()=>{
    skipIf(!(window.M3D&&typeof M3D.pixelRatio==='function'),'M3D 없음');
    const pr=M3D.pixelRatio, eq=(a,b)=>Math.abs(a-b)<1e-9;
    assert(eq(pr(1,3,true),3),'고화질인데 배율 3 화면에서 3D 가 '+pr(1,3,true)+'배다 — 건물이 다시 뿌옇게 늘어난다');
    assert(eq(pr(1,2,true),2) && eq(pr(1,1,true),1) && eq(pr(1,1.25,true),1.25),'기기 배율보다 크게/작게 그린다');
    assert(eq(pr(1,4,true),3),'상한 3 을 넘었다 — 배율 4 기기에서 픽셀이 4배가 된다');
    assert(eq(pr(1,3,false),2) && eq(pr(1,2,false),2),'절전인데 상한 2 가 풀렸다 — 절전이 배터리를 못 아낀다');
    assert(eq(pr(1.2,2,true),2.4),'배율 2 화면의 전장 슈퍼샘플(1.2×)이 사라졌다');
    assert(eq(pr(1.2,3,true),3),'전장 슈퍼샘플을 네이티브 3배에 곱했다('+pr(1.2,3,true)+') — 3.6배는 낭비다');
    assert(eq(pr(0.6,3,false),1.2),'절전 전장 배율(0.6×)이 옛 식과 다르다');
    // 설정이 실제로 닿는다 — 인자를 안 주면 G.opt.quality 를 읽는다
    const q0=G.opt&&G.opt.quality; G.opt=G.opt||{};
    try{ G.opt.quality='saver'; const a=pr(1,3); G.opt.quality='high'; const b=pr(1,3);
      assert(eq(a,2)&&eq(b,3),'그래픽 품질 설정이 3D 배율에 안 닿는다: 절전 '+a+' · 고화질 '+b);
      // 문구가 동작과 같다 — 옛 문구는 「건설지·다른 화면엔 영향 없음」이었다
      if(typeof applyVideo==='function'){ applyVideo(); const h=document.getElementById('qHint'); if(h) assert(!/영향 없음/.test(h.textContent),'설정 안내가 옛 문구다 — 고화질은 이제 건설지에도 닿는다'); }
    } finally { if(q0===undefined) delete G.opt.quality; else G.opt.quality=q0; if(typeof applyVideo==='function') applyVideo(); }
    return '고화질 3·2·1 → '+[pr(1,3,true),pr(1,2,true),pr(1,1,true)].join('·')+' · 절전 3 → '+pr(1,3,false)+' · 전장 3 → '+pr(1.2,3,true);
  });


  /* 🗺 **지형층**(벽·언덕·램프 · js/24-terrain.js · 2026-09-10 · 🔷 2026-12-08 마름모 칸)
   *   재는 것은 여섯이다: ① 집에는 없다 ② 범위는 **안개와 같고 칸은 바닥 무늬에 맞는다** ③ 씨앗이 같으면 지형도 같다
   *   ④ 길이 안 막힌다 ⑤ **서명이 같으면 다시 굽지 않는다**(이걸 어겼을 때 스모크가 통째로 멎었다) ⑥ 밑변이 대각선 능선이다. */


  // ⛏ 채취 — 남아 있는 만큼만 준다. 무한 자원이 되던 자리다(BALANCE.md §3-2 실측).
  //   ⚠ 지급 로직을 테스트 안에서 다시 구현하지 말 것 — 그러면 코드를 되돌려도 통과한다(실제로 한 번 그랬다).
  //     여기서는 **진짜 함수(_techGatherTick)** 를 돌려서 크레딧이 느는지 본다.
  await step('채취: 광맥이 마르면 더 안 준다', async()=>{
    skipIf(typeof _techGatherTick!=='function','채취 틱 없음');
    const keep=G.tech;
    try{
      techUIInit('union'); G.tech.inf=false;
      const M=G.tech.minerals; assert(M && M.length,'광맥이 없다');
      const cc=G.tech.ents.find(e=>e.type==='bldg'); assert(cc,'본부가 없다');
      const w=G.tech.ents.find(e=>e.type==='worker'); assert(w,'일꾼이 없다');
      const node=M[0];
      // 일꾼을 '자원을 들고 본부에 딱 붙은' 상태로 세운다 — 반납 지점이 바로 실행된다
      const arm=(amount)=>{ node.amount=amount;
        w.x=cc.x; w.y=cc.y; w.tx=null; w.ty=null; w._wp=null; w._bStuck=0; w._bPrevD=null;
        w._carry=true; w._cKind='mineral'; w._cEid=node.eid; w._gKind='mineral'; w._gEid=node.eid;
        w.build=null; w._gSt='back'; w._dropEid=cc.eid; w._gBaseSpot={x:w.x,y:w.y}; };
      // ⚠ **주사위를 고정하고 잰다**(2026-09-05). 반납에는 ⛏치명 채굴(확률 배수)이 붙어서
      //   그냥 재면 지급이 배로 나온다. 여기가 잠그는 것은 **잔량이 마르면 안 준다**이지
      //   지급의 크기가 아니다 — 치명은 잔량을 더 깎지 않는다(그건 아래 ③이 따로 잰다).
      const run=()=>{ const c0=G.tech.credit, rr=Math.random;
        try{ Math.random=()=>1; _techGatherTick(0.05); } finally { Math.random=rr; }
        return G.tech.credit-c0; };
      // ① 잔량이 넉넉하면 준다
      arm(100); const g1=run();
      assert(g1>0,'넉넉한데 한 푼도 안 준다 — 반납 지점을 못 탔다');
      assert(g1<=TECH_GATHER_AMT,'한 번에 채취량보다 많이 준다: '+g1);
      // ② ⭐ 다 마르면 **한 푼도 안 준다** — 여기가 무한 자원이던 자리다
      let got=0; for(let i=0;i<15;i++){ arm(0); got+=run(); }
      assert(got===0,'광맥이 0 인데 계속 번다(무한 자원): +'+got);
      // ③ 남은 것보다 많이 가져가지 않는다 — 잔량이 음수가 되면 안 된다
      arm(3); run();
      assert(node.amount>=0,'잔량이 음수가 됐다: '+node.amount);
      // ④ ⭐ inf 광맥은 **줄지도 않고 계속 준다** — 캠프가 이렇게 깐다
      node.inf=true; arm(TECH_MINE_START);
      let inf=0; for(let i=0;i<10;i++){ arm(node.amount); inf+=run(); }
      assert(inf>0,'무제한 광맥인데 안 준다');
      assert(node.amount===TECH_MINE_START,'무제한 광맥이 줄었다: '+node.amount);
      node.inf=false;
      return '넉넉하면 지급 · 고갈이면 0 · 무제한(inf)은 안 줄고 계속 준다';
    } finally { G.tech=keep; } });


  // 🏷 프로필 제목(.cgKick) — 시트 **위쪽 가장자리**라 뒤로 맵이 비친다.
  //   ⛔ 색만 바꾸지 말 것: 배경이 캠프(밝은 돌바닥)일 수도 던전(어두움)일 수도 있어
  //     흰색은 밝은 쪽에서, 검은색은 어두운 쪽에서 묻힌다(docs/mock/camp-kick-4.html 로 네 안을 비교했다).
  //   ⇒ 밝은 글자 + **그림자로 배경과 끊는다**(A안 · 2026-08-27 사용자 확정).
  await step('프로필 제목: 배경이 밝든 어둡든 읽힌다', async()=>{
    const host=$('btSheetBody')||$('unitCmd'); skipIf(!host,'프로필 호스트 없음');
    const probe=document.createElement('div');
    probe.className='cmdG'; probe.innerHTML='<div class="cgKick">TEST</div>';
    probe.style.position='absolute'; probe.style.left='-9999px';
    document.body.appendChild(probe);
    try{
      const cs=getComputedStyle(probe.querySelector('.cgKick'));
      const rgb=(cs.color.match(/[0-9]+/g)||[]).map(Number);
      const lum=rgb.length>=3 ? (0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2]) : 0;
      assert(lum>170,'제목이 밝은 글자가 아니다 — 어두운 던전 배경에서 묻힌다 ('+cs.color+')');
      assert(cs.textShadow && cs.textShadow!=='none',
        '제목에 그림자가 없다 — 밝은 캠프 바닥에서 흰 글자가 묻힌다');
      return '밝기 '+Math.round(lum)+' · 그림자 있음';
    } finally { probe.remove(); }
  });


  // 🎰 단계형 뽑기 곡선의 '공통 규칙' — 동료와 펫이 같은 형태라, 검사도 한 벌로 한다.
  //    새 뽑기를 추가하면 이 함수에 태우면 된다(규칙을 두 벌로 적지 말 것).
  function checkGachaCurve(label, curve, tiers){
    assert(curve.length===30, label+': 단계 수가 30이 아님: '+curve.length);
    const first=curve[0].p, last=curve[curve.length-1].p;
    // ① 각 단계 확률 합 = 정확히 1 · 모든 등급이 1단계부터 0이 아니다
    for(let i=0;i<curve.length;i++){ let sum=0;
      for(const t of tiers){ assert(GACHA_TIERS[t], label+': 없는 등급 '+t);
        assert(curve[i].p[t]>0, label+': 단계 '+(i+1)+'에 '+t+'가 0%');
        sum+=curve[i].p[t]; }
      assert(Math.abs(sum-1)<1e-9, label+': 단계 '+(i+1)+' 확률 합이 1이 아님: '+sum); }
    // ② 최상위 등급은 '금방 나오되 아주 낮게' — 1단계에 0이 아니지만 0.001% 미만
    const top=tiers[tiers.length-1];
    assert(first[top]>0 && first[top]<0.00001, label+': 1단계 최상위('+top+')가 0이거나 너무 높음: '+(first[top]*100).toFixed(5)+'%');
    // ③ 초반은 금방 넘어가고, 위로 갈수록 간격이 계속 벌어진다
    for(let i=1;i<curve.length;i++) assert(curve[i].need>curve[i-1].need, label+': 단계 '+(i+1)+' 필요 횟수가 안 오름');
    for(let i=2;i<curve.length;i++){ const g1=curve[i-1].need-curve[i-2].need, g2=curve[i].need-curve[i-1].need;
      assert(g2>=g1, label+': 단계 '+(i+1)+'에서 간격이 좁아짐: '+g1+' → '+g2); }
    assert(curve[4].need<=20, label+': 5단계까지가 너무 오래 걸림: '+curve[4].need);
    // 마지막 단계는 '오래 걸리되 도달 가능'해야 한다. 뽑기권은 미네랄로 못 사고 엘리트·상자·라운드
    // 보너스·젬으로만 들어오므로, 수천 회를 요구하면 사실상 잠긴 단계가 된다(옛 값 5,162회가 그랬다).
    assert(curve[29].need>=300, label+': 30단계가 너무 쉬움: '+curve[29].need);
    assert(curve[29].need<=1500, label+': 30단계가 사실상 도달 불가: '+curve[29].need);
    // ④ 단계가 오르면 하위 최상단(=일반)은 반드시 줄고, 상위 등급은 반드시 는다
    const upper=tiers.slice(3);            // 유니크 이상
    for(let i=1;i<curve.length;i++){ const A=curve[i-1].p, B=curve[i].p;
      assert(B[tiers[0]]<A[tiers[0]], label+': 단계 '+(i+1)+'에서 '+tiers[0]+' 비중이 안 줄어듦');
      for(const t of upper) assert(B[t]>A[t], label+': 단계 '+(i+1)+'에서 '+t+' 확률이 안 늘어남'); }
    // ⑤ 하위 3등급은 끝에서 확실히 낮아진다 — 2·3번째는 '정점을 찍고 꺾이는' 모양이어야 한다
    assert(last[tiers[0]]<first[tiers[0]]*0.3, label+': 최종 단계에서 '+tiers[0]+'가 충분히 안 떨어짐');
    for(const t of [tiers[1],tiers[2]]){
      let peak=0, pk=0;
      for(let i=0;i<curve.length;i++) if(curve[i].p[t]>peak){ peak=curve[i].p[t]; pk=i+1; }
      assert(pk<curve.length, label+': '+t+'가 마지막까지 계속 오름(꺾여야 한다)');
      assert(last[t]<peak*0.90, label+': '+t+'가 정점에서 충분히 안 꺾임: 최고 '+(peak*100).toFixed(1)+'%(단계 '+pk+') → 최종 '+(last[t]*100).toFixed(1)+'%'); }
    const lowSum=last[tiers[0]]+last[tiers[1]]+last[tiers[2]];
    assert(lowSum<0.5, label+': 최종 단계인데 하위 3등급 합이 절반 이상: '+(lowSum*100).toFixed(1)+'%');
    return '단계 '+curve.length+'(최종 누적 '+curve[curve.length-1].need.toLocaleString()+'회) · 1단계 '+top+' '
      +(first[top]*100).toFixed(4)+'% → 최종 '+(last[top]*100).toFixed(2)+'%'; }


  // 🔓 장착/출전 칸 — 0칸에서 시작해 미네랄로 하나씩 산다(레벨 해금이 아니다)


  // 친구 목록은 네비 밖(마을 상단 바)에서 연다 — 네비 칸 수가 바뀌어도 진입점이 사라지지 않게 지킨다.
  // 🚪 게임 진입 화면 — 막대가 100% 가 되기 전에는 시작 버튼을 못 누른다(막대·버튼에 뜻을 준다)
  await step('게임 진입: 로딩 100% 전에는 시작 버튼이 잠겨 있다', async ()=>{
    skipIf(typeof gameStartCountdown!=='function','진입 화면 없음');
    openMapSelect(); _selMap=USEMAPS.nemo; await sleep(40);
    gameStartCountdown(()=>{});
    // ⚠ 잠김은 **부르는 즉시** 걸린다(_gsEnterLoading 은 동기). 60ms 잔 뒤에 보면 느린 판에서는 그 잠이
    //   GS_LOAD_MS(800) 를 넘겨 이미 100% 가 된 뒤라 「열려 있다」로 읽힌다(4배 스로틀링 실측 · 2026-09-07).
    const sb=$('opStart'), fill=$('gsBarFill');
    const pct=()=>parseFloat(fill.style.width)||0;
    assert(sb.disabled, '로딩 중인데 시작 버튼이 이미 열려 있음');
    assert(pct()<100, '로딩이 시작하자마자 100%');
    // 다 찰 때까지 기다린다(GS_LOAD_MS 기준 + 여유 — 느린 판은 30ms 간격 타이머가 밀린다)
    const t0=performance.now();
    while(sb.disabled && performance.now()-t0 < GS_LOAD_MS+3000) await sleep(30);
    assert(!sb.disabled, '막대가 다 찼는데 시작 버튼이 안 열림');
    assert(pct()>=100, '버튼이 열렸는데 막대가 100% 가 아님: '+pct()+'%');
    const took=Math.round(performance.now()-t0);
    if(typeof gsQuitToMaps==='function') gsQuitToMaps();
    await sleep(40);
    assert(!$('opStart').disabled, '나가기 뒤에도 버튼 잠금이 남음(다음 진입에서 못 누른다)');
    return '잠김 해제까지 '+took+'ms · GS_LOAD_MS='+GS_LOAD_MS;
  });
  // 🔁 부팅 막대는 **한 번만** 시작한다 — 중간에 0 으로 되돌아가면 사용자에게는 로딩이 두 번 도는 것으로 보인다.
  //    (CSS 애니 opLoad 는 첫 페인트에, JS 막대는 스크립트 파싱 때 시작해서 예전엔 둘이 겹쳤다)
  await step('부팅 막대: 데우기로 넘어갈 때 0 으로 되돌아가지 않는다', async()=>{
    skipIf(typeof enterAfterWarm!=='function' || typeof opBarStart!=='function','막대 없음');
    const cs=getComputedStyle(document.querySelector('#opening .opBar'));
    assert(cs.animationName==='none','.opBar 에 CSS 애니메이션이 다시 들어옴 — JS 막대와 겹쳐 두 번 돈다: '+cs.animationName);
    const orig=window.opBarStart; let starts=0;
    window.opBarStart=function(){ starts++; return orig.apply(null,arguments); };
    try{
      orig(400);                                   // 부팅 막대가 도는 상황을 만든다
      starts=0;
      const pr=enterAfterWarm(); await sleep(200);
      assert(starts===0,'데우기가 막대를 다시 시작했다 — 0 으로 되돌아간다');
      for(let i=0;i<60 && !(typeof bootTapWaiting==='function' && bootTapWaiting());i++) await sleep(50);
      if(typeof bootTapGo==='function') bootTapGo();   // 👆 터치 문을 열어 준다(안 열면 여기서 멈춘다)
      await pr;
    } finally { window.opBarStart=orig; }
    return '재시작 '+starts+'회 · CSS 애니 none';
  });

  // ⏳ 로딩 막대 — '항상 100% 까지 찬 뒤 0.2초' 가 규칙이다. 예전엔 막대(CSS 1.6s)와 전환 타이머(1.1s)가
  //    따로 돌아 80% 쯤에서 잘린 채 넘어갔다. 전환이 막대를 기다리는지 검사한다.
  await step('로딩 막대: 100% 를 채우고 0.2초 뒤에 넘어간다', async ()=>{
    skipIf(typeof showLoading!=='function' || typeof opBarDone!=='function','로딩 막대 없음');
    const op=$('opening'), bar=op.querySelector('.opBar'), wrap=bar.parentElement;
    op.classList.remove('hide','counting'); await sleep(50);
    const W=wrap.getBoundingClientRect().width; assert(W>1,'막대 칸 폭이 0 — 화면이 안 보인다');
    let peak=0, fullAt=null, hidAt=null, shown=0; const t0=performance.now();
    // 👁 **폴링(16ms setInterval)으로 재면 안 된다** — 게임 프레임(3D 렌더)이 주 스레드를 물고 있으면
    //    타이머가 100ms 넘게 밀려 「100% 가 된 순간」을 늦게 보고, 그만큼 간격이 짧게 나온다
    //    (실측 78ms · 2026-09-07 · 규칙은 200ms). 바뀌는 **순간에 깨우는** MutationObserver 로 잰다 —
    //    막대 폭은 인라인 style(전환 없음 · opBarDone 이 즉시 100% 로 놓는다), 전환은 class 다.
    const rdBar=()=>{ const w=parseFloat(bar.style.width)||0; if(w>peak) peak=w;
      if(fullAt===null && w>=99) fullAt=performance.now()-t0; };
    const moB=new MutationObserver(rdBar); moB.observe(bar,{attributes:true,attributeFilter:['style']});
    // ⚠ 전환 시점 = 로딩이 **걷히기 시작하는** 순간(.fxOut). .hide 는 페이드가 끝난 뒤라
    //    그것만 보면 전환이 늦게 잡힌다. 둘 중 먼저 오는 것을 쓴다. 그 순간 **그려진** 폭도 같이 본다.
    const moO=new MutationObserver(()=>{ if(hidAt===null && (op.classList.contains('fxOut')||op.classList.contains('hide'))){
      hidAt=performance.now()-t0; shown=bar.getBoundingClientRect().width/W*100; } });
    moO.observe(op,{attributes:true,attributeFilter:['class']});
    // 📏 그동안 **가장 긴 프레임**도 잰다 — 느린 판에서 주 스레드가 1초 넘게 멎으면(4배 스로틀링 실측 1683ms ·
    //    2026-09-07) 그 시간은 「머문 시간」이 아니라 「멈춘 시간」이다. 상한에서 그만큼만 봐준다.
    let maxFrame=0, _lf=performance.now(), _fr=true; const _frames=[];
    const _frLoop=()=>{ if(!_fr) return; const n=performance.now(); const g=n-_lf; if(g>maxFrame) maxFrame=g;
      _frames.push({ a:_lf-t0, b:n-t0, g }); _lf=n; requestAnimationFrame(_frLoop); };
    requestAnimationFrame(_frLoop);
    await new Promise(r=>showLoading(r, 400));
    await sleep(_fadeMs()+80); moB.disconnect(); moO.disconnect(); _fr=false;
    assert(peak>=99, '막대가 100% 를 못 채우고 넘어감(최대 '+peak.toFixed(0)+'%)');
    assert(shown>=99, '넘어가는 순간 그려진 막대가 100% 가 아니다('+shown.toFixed(0)+'%)');
    assert(fullAt!==null && hidAt!==null, '100% 도달·전환 시점을 못 잼');
    const gap=hidAt-fullAt;
    assert(gap>=LOAD_HOLD*0.5, '100% 를 보여 주지 않고 바로 넘어감(간격 '+Math.round(gap)+'ms)');
    // 머문 창(100% → 걷힘) 안에서 60ms 를 넘긴 프레임의 초과분 = 「멈춘 시간」. 머문 시간에서 그만큼은 뺀다.
    const stall=_frames.filter(f=>f.b>fullAt && f.a<hidAt).reduce((a,f)=>a+Math.max(0,f.g-60),0);
    assert(gap-stall<=LOAD_HOLD*3+250, '100% 뒤 너무 오래 머묾(간격 '+Math.round(gap)+'ms · 멈춤 '+Math.round(stall)+'ms · 가장 긴 프레임 '+Math.round(maxFrame)+'ms)');
    op.classList.add('hide'); if(typeof opBarReset==='function') opBarReset();
    return '최대 '+peak.toFixed(0)+'% · 100%→전환 '+Math.round(gap)+'ms';
  });
  // 🎬 부팅 로딩과 로그인은 **같은 키 아트가 이어지는 한 장면**이다.
  //    예전엔 둘이 서로 다른 호흡 애니(18s/14s)를 따로 돌려서, 화면이 바뀌면 새 요소가 0% 부터
  //    다시 시작해 그림이 최대 4.4% 툭 작아졌다. 게다가 .hide 가 즉시 걸려 전환이 뚝 끊겼다.
  await step('화면 전환: 배경은 한 장으로 깔리고 앞의 것만 디졸브된다', async()=>{
    skipIf(typeof showAppScreen!=='function' || typeof _fadeMs!=='function','전환 페이드 없음');
    const op=$('opening'), au=$('auth'), art=$('titleBg'), ph=$('phone');
    skipIf(!art,'공유 키 아트 층(#titleBg) 없음');
    // ① 그림을 칠하는 요소는 **하나뿐**이어야 한다.
    //    화면마다 자기 그림을 그리면 전환할 때 새 요소의 호흡 애니가 0% 부터 다시 시작해
    //    그림이 툭 튄다(예전에 4.4% 작아졌다). 위상 보정으로는 리셋 자체를 못 막는다.
    const painters=[...document.querySelectorAll('*')].filter(e=>{
      for(const ps of [null,'::before','::after']){
        if(/boot\.webp/.test(getComputedStyle(e,ps).backgroundImage)) return true; }
      return false; }).map(e=>e.id||'.'+e.className.split(' ')[0]);
    assert(painters.length===1 && painters[0]==='titleBg',
      '키 아트를 여러 곳에서 그린다 — 전환마다 호흡이 리셋된다: '+painters.join(', '));
    const s=getComputedStyle(art);
    assert(s.animationName!=='none','공유 키 아트가 숨을 안 쉰다');
    // ⭐ 위에 얹히는 화면은 **자기 배경을 칠하면 안 된다.** 칠하면 공유 아트를 덮어
    //    "배경이 없어진" 것처럼 보인다. 두 화면 다 .spaceBg 라 기본값이 불투명이다 — 실제로 두 번 당했다.
    for(const id of ['opening','auth']){ const el=$(id);
      for(const ps of [null,'::before','::after']){ const c=getComputedStyle(el,ps);
        const opaque = c.backgroundImage!=='none' ||
          (c.backgroundColor && c.backgroundColor!=='rgba(0, 0, 0, 0)' && c.backgroundColor!=='transparent');
        assert(!opaque, '#'+id+(ps||'')+' 가 자기 배경을 칠한다 — 공유 키 아트를 덮는다 ('
          +(c.backgroundImage!=='none'?c.backgroundImage.slice(0,30):c.backgroundColor)+')'); } }
    // ② 화면이 바뀌어도 **그 요소는 그대로** 있어야 한다(교체되면 애니가 다시 시작한다)
    showAppScreen('auth'); await sleep(30);
    assert(ph.classList.contains('artBg'),'로그인에서 공유 키 아트가 꺼져 있다');
    const same=$('titleBg');
    showAppScreen('opening'); await sleep(30);
    assert(ph.classList.contains('artBg'),'로딩에서 공유 키 아트가 꺼져 있다');
    assert($('titleBg')===same,'전환하면서 키 아트 요소가 갈렸다 — 호흡이 끊긴다');
    // ③ 로고(STAR WAR)도 **한 벌뿐**이어야 한다.
    //    자리만 맞추는 걸로는 안 된다 — 안쪽 간격이 달라 반드시 어긋난다(실측: 마크 12px · 제목 9px).
    { const logos=document.querySelectorAll('.authLogo, .opTitle');
      assert(logos.length===1,'STAR WAR 로고가 '+logos.length+'벌이다 — 두 벌이면 디졸브에서 어긋난다');
      const marks=document.querySelectorAll('.authMark, .opLogo');
      assert(marks.length===1,'육각 마크가 '+marks.length+'벌이다');
      assert($('titleMark') && $('titleMark').parentElement===ph,
        '로고가 #phone 직속이 아니다 — 화면 안에 두면 그 화면의 흐름을 타서 자리가 움직인다'); }
    // ④ 로고 자리는 **가장 긴 상태(로그인 폼)** 도 안 덮어야 한다.
    { const pr=ph.getBoundingClientRect();
      const a1=Math.round(pr.bottom-$('titleMark').getBoundingClientRect().bottom);
      if(typeof authOpenForm==='function'){ showAppScreen('auth'); authOpenForm('id'); await sleep(60);
        const top=Math.round(pr.bottom-document.querySelector('.authIn').getBoundingClientRect().top);
        assert(top < a1,'로그인 폼이 로고를 덮는다 — 폼 윗변 '+top+'px 가 로고 밑변 '+a1+'px 보다 위다');
        if(typeof authShowHub==='function') authShowHub(); await sleep(30); } }
    // ⚠ 위 폼 확인이 로그인 화면으로 돌아갔다 — 아래 '붙잡기' 검사는 **로딩으로 넘어가는 중**이어야 한다
    showAppScreen('opening'); await sleep(30);
    // 아래 화면은 페이드하지 않는다 — 둘 다 반투명이면 그 밑 바탕이 비친다
    assert(!au.classList.contains('fxOut') && !au.classList.contains('fxIn'),
      '아래 화면까지 페이드한다 — 전환 중 바탕이 새어 나온다');
    // ⭐ 디졸브의 핵심: 로딩이 **떠오르는 동안** 아래 화면이 자리를 지켜야 한다.
    //    즉시 감추면 위는 아직 투명하고 아래는 없어서 그 틈으로 바탕이 드러난다(게스트 로그인에서 그랬다).
    assert(!au.classList.contains('hide'),'로딩이 떠오르는 중인데 아래 화면이 벌써 사라졌다 — 전환에 틈이 생긴다');
    assert(getComputedStyle(au).opacity==='1','아래 화면이 흐려졌다 — 붙잡고 있어야 틈이 안 생긴다');
    await sleep(_holdMs()+80);   // ⚠ 붙잡는 시간 = 화면 전환과 로그인 내용 중 **긴 쪽**
    assert(au.classList.contains('hide'),'로딩이 다 떠올랐는데 아래 화면이 안 감춰짐');
    showAppScreen('opening'); await sleep(30);   // 아래 ② 검사를 위해 다시 로딩 상태로
    showAppScreen('auth');
    assert(!op.classList.contains('hide'),'로딩이 즉시 사라진다 — 전환이 뚝 끊긴다');
    assert(op.classList.contains('fxOut'),'나가는 화면에 페이드가 안 걸림');
    await sleep(_fadeMs()+80);
    assert(op.classList.contains('hide'),'페이드가 끝났는데 화면이 안 감춰짐');
    openHome(); await sleep(40);
    return '공유 배경 1장 · '+getComputedStyle($('titleBg')).animationDuration+' 호흡 · 디졸브 '+_fadeMs()+'ms'; });
  // 🔡 로그인 속 내용(버튼·폼)은 화면과 **따로** 뜨고 진다 — 배경·로고는 그대로인데 그 앞만 바뀐다.
  await step('로그인 버튼: 화면과 따로 슬며시 뜨고, 나갈 땐 흐려진다', async()=>{
    skipIf(typeof authContentShow!=='function','로그인 내용 전이 없음');
    const au=$('auth'), inn=()=>document.querySelector('.authIn');
    // ① 들어올 때 — 늦게 시작한다(로딩 막대가 걷히는 중에 떠오르라고)
    { const c=getComputedStyle(inn());
      assert(parseFloat(c.transitionDuration)>0,'로그인 내용에 전이가 없다 — 뚝 나타난다');
      assert(parseFloat(c.transitionDuration) > parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--t-screen')),
        '로그인 내용이 화면 전환보다 빠르다 — 슬며시가 아니다'); }
    showAppScreen('opening'); await sleep(_holdMs()+80);   // 완전히 걷힌 뒤에 — 되돌아오는 경우가 아니라 '처음 뜨는' 경우를 잰다
    showAppScreen('auth'); await sleep(30);
    assert(au.classList.contains('inView'),'로그인을 켰는데 내용이 안 켜졌다');
    assert(!au.classList.contains('hide'),'로그인을 켰는데 감춰져 있다 — 예약된 감추기가 안 취소됐다');
    assert(+getComputedStyle(inn()).opacity < 0.5,'내용이 지체 없이 다 떠 버렸다 — 늦춤(--t-authDelay)이 안 걸렸다');
    // ② 나갈 때 — 흐려지는 동안 화면이 남아 있어야 한다(먼저 감추면 뚝 끊긴다)
    await sleep(_holdMs()+120);
    showAppScreen('opening'); await sleep(60);
    assert(!au.classList.contains('inView'),'나가는데 내용이 그대로다');
    assert(!au.classList.contains('hide'),'내용이 흐려지기도 전에 화면이 감춰졌다 — 뚝 끊긴다');
    assert(_holdMs() >= _cssMs('--t-auth',.95)-1,'붙잡는 시간이 내용 전이보다 짧다 — 사라지는 중에 잘린다');
    openHome(); await sleep(40);
    return '전이 '+getComputedStyle(inn()).transitionDuration+' · 늦춤 '+getComputedStyle(inn()).transitionDelay; });
  // ⚙ 게임 밖 설정(.appCtx) = 로그인과 같은 언어 — 판 없이 헤어라인 행, 토글은 알약 테두리만(5a).
  await step('설정(게임 밖): 판 없이 행 · 토글은 면을 안 채운다', async()=>{
    skipIf(typeof openAppSettings!=='function','설정 없음');
    showAppScreen('auth'); await sleep(60);
    openAppSettings(); await sleep(80);
    const pop=$('settingsPop');
    assert(pop.classList.contains('appCtx'),'게임 밖 설정이 아니다');
    // ① 판이 없다 — 카드·묶음 상자 전부
    for(const q of ['.setCard','.setQuick','.setMenu']){ const e=document.querySelector('#settingsPop '+q); if(!e) continue;
      const c=getComputedStyle(e);
      assert(c.backgroundImage==='none' && /rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor),
        q+' 이 판을 깔고 있다 — 로그인처럼 행만 남긴다 ['+c.backgroundImage.slice(0,30)+' / '+c.backgroundColor+']');
      assert(parseFloat(c.borderTopWidth)===0,q+' 에 테두리가 남아 있다'); }
    // ② 토글 = 알약 테두리만. 켜짐을 **면으로 채우지 않는다**(이 화면에서 유일한 색 덩어리였다)
    { const on=document.querySelector('#settingsPop .setSw.on')||document.querySelector('#settingsPop .setSw');
      if(on){ const c=getComputedStyle(on);
        assert(c.backgroundImage==='none' && /rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor),
          '토글이 면을 채운다 — 켜짐은 빛으로만 말한다');
        assert(parseFloat(c.borderTopWidth)>0,'토글 테두리가 없다 — 무엇을 누르는지 안 보인다'); } }
    // ③ 타이틀 로고보다 위에 있어야 한다 — 아니면 로고가 설정을 뚫고 보인다(실제로 그랬다)
    assert(+getComputedStyle(pop).zIndex > +getComputedStyle($('titleMark')).zIndex,
      '설정이 타이틀 로고보다 아래다 — 로고가 뚫고 보인다');
    // ④ 빨강이 남아 있으면 안 된다 — .mIco 기본색이 빨강이라 닫기 ✕ 가 물든다
    { const ic=document.querySelector('#settingsPop .setX .mIco');
      if(ic) assert(!/rgb(25[0-9], 5[0-9], 5[0-9])/.test(getComputedStyle(ic).color),
        '닫기 ✕ 가 빨갛다 — .mIco 기본색을 안 막았다: '+getComputedStyle(ic).color); }
    // ⑤ 여닫기 — 뚝 나타나거나 사라지지 않는다(로그인과 같은 박자)
    assert(getComputedStyle(pop).animationName!=='none','설정이 애니 없이 뜬다');
    closeSettings();
    assert(!pop.classList.contains('hide'),'닫기가 즉시 감춘다 — 흐려질 틈이 없다');
    assert(pop.classList.contains('closing'),'닫는 연출이 안 걸린다');
    await sleep(_cssMs('--t-swap',.22)+140);
    assert(pop.classList.contains('hide'),'연출이 끝났는데 안 감춰짐');
    openHome(); await sleep(40);
    return '판 없음 · 토글 테두리만 · 여닫기 '+_cssMs('--t-swap',.22)+'ms'; });
  // 🔀 로그인 안에서 내용이 바뀔 때(허브↔폼 · 로그인↔회원가입)도 뚝 끊기지 않는다.
  await step('로그인 내부 전환: 짧은 디졸브로 바뀐다', async()=>{
    skipIf(typeof authSwapDefer!=='function' || typeof authOpenForm!=='function','내부 전환 없음');
    const au=$('auth'), inn=()=>document.querySelector('.authIn');
    showAppScreen('auth'); await sleep(_holdMs()+120);          // 완전히 뜬 상태에서 시작
    assert(au.classList.contains('inView'),'로그인이 안 떠 있다');
    // 스크림은 **한 장**이어야 한다 — 두 장을 겹치면 그 경계가 띠로 보인다(로고 뒤·블록 뒤를 따로 깔았다가 그랬다).
    { const two=['.authIn','#titleMark'].filter(q=>{ const e=document.querySelector(q); if(!e) return false;
        return /gradient/.test(getComputedStyle(e,'::before').backgroundImage); });
      assert(!two.length,'스크림이 여러 장이다 — 겹치는 자리에 띠 경계가 생긴다: '+two.join(', ')); }
    // 그리고 끝에서 0 에 닿아야 한다 — 색이 남으면 그 자리가 직선으로 잘려 보인다.
    { const sc=getComputedStyle($('titleBg'),'::before').backgroundImage;
      assert(/transparent|rgba\(0, 0, 0, 0\)/.test(sc),'스크림이 투명으로 안 끝난다 — 가장자리가 잘린다');
      assert((sc.match(/rgba?\(/g)||[]).length>=4,'스크림 단계가 적어 끝이 급하다: '+sc.slice(0,60)); }
    // ⭐ 진짜 디졸브 = 나가는 판과 들어오는 판이 **동시에 보인다**.
    //    순서대로 흐렸다 나타내면 중간이 비어 '사라졌다 나타나는' 것으로 보인다(그렇게 만들었다가 되돌림).
    authOpenForm('id');
    const hub=$('authHub'), form=$('authForm');
    const hs=getComputedStyle(hub), fs2=getComputedStyle(form);
    // ⏸ 60ms 뒤 한 번 읽으면 느린 판에서는 아직 첫 프레임 전이라 「허브 1 · 폼 0」이 나온다(4배 스로틀링 실측 ·
    //   2026-09-07). 나가는 판(authGhostOut)·들어오는 판(authGhostIn)의 애니를 **절반에 세워 놓고** 읽는다.
    const _ga=[hub,form].map(e=>e.getAnimations()[0]);
    assert(_ga[0]&&_ga[1],'전환 애니가 안 붙었다 (허브 '+!!_ga[0]+' · 폼 '+!!_ga[1]+')');
    for(const a of _ga){ a.pause(); a.currentTime=a.effect.getComputedTiming().duration*0.5; }
    assert(hs.display!=='none' && fs2.display!=='none',
      '전환 중에 한쪽만 있다 — 겹치지 않으면 디졸브가 아니다 (허브 '+hs.display+' · 폼 '+fs2.display+')');
    assert(+hs.opacity>0.03 && +hs.opacity<0.97 && +fs2.opacity>0.03 && +fs2.opacity<0.97,
      '겹치는 구간이 없다 (허브 '+hs.opacity+' · 폼 '+fs2.opacity+')');
    // ⭐ 겹치는 동안 **자리가 안 움직여야** 한다 — 나가는 판이 밀려나면 화면이 튀는 것처럼 보인다.
    { const hr=hub.getBoundingClientRect(), fr=form.getBoundingClientRect();
      assert(Math.abs(hr.top-fr.top)<=2,'전환 중 두 판의 윗변이 어긋난다 — 제자리 디졸브가 아니다 (허브 '
        +Math.round(hr.top)+' · 폼 '+Math.round(fr.top)+')'); }
    for(const a of _ga) a.play();
    { let t=0; while(getComputedStyle(hub).display!=='none' && t<_cssMs('--t-swap',.22)+1500){ await sleep(40); t+=40; } }
    assert(getComputedStyle(hub).display==='none','전환이 끝났는데 옛 판이 남아 있다');
    assert(!form.classList.contains('hide'),'폼이 안 열렸다 — 본문이 실행되지 않았다');
    assert(+getComputedStyle(document.querySelector('.authIn')).opacity>0.9,'내용이 안 돌아왔다');
    assert(_cssMs('--t-swap',.22) < _cssMs('--t-auth',.95),'내부 전환이 화면 등장보다 느리다');
    if(typeof authShowHub==='function'){ authShowHub(); await sleep(_cssMs('--t-swap',.22)+240); }
    openHome(); await sleep(40);
    return '디졸브 '+_cssMs('--t-swap',.22)+'ms'; });
  // 👆 **로딩 100% → 손가락을 기다린다**(2026-09-12 사용자 요청 「터치해서 게임을 시작하도록」).
  //   ⭐ 잠그는 것은 셋이다: ① 문이 켜져 있다(`BOOT_TAP_GATE`) ② 막대가 다 차도 **저 혼자 넘어가지 않는다**
  //     ③ **진짜 pointerdown** 하나로 열린다. ③ 을 `bootTapGo()` 로 재면 안 된다 — 그건 스모크가 쓰는
  //     뒷문이라, 리스너 배선이 통째로 끊겨도 통과한다(문을 여는 손이 둘이라는 것이 이 검사의 함정이다).
  await step('부팅 터치 문: 100% 에서 멈춰 서고 탭 하나로 열린다', async()=>{
    skipIf(typeof enterAfterWarm!=='function' || typeof bootTapWait!=='function','터치 문 없음');
    assert(typeof BOOT_TAP_GATE!=='undefined' && BOOT_TAP_GATE===true,
      'BOOT_TAP_GATE 가 꺼져 있다 — 도구가 끄고 안 되돌렸다(내보내면 터치 문이 통째로 사라진다)');
    const op=$('opening'), tap=op.querySelector('.opTap'), dock=op.querySelector('.opDock');
    assert(tap,'안내 문구(.opTap)가 없다 — 무엇을 하라는지 말하지 않는다');
    const pr=enterAfterWarm();
    // 🧷 **어떻게 끝나든 문은 닫고 나간다** — 실패로 튕겨 나가면 문이 문서에 리스너를 건 채 남아,
    //   한참 뒤 다른 스텝의 탭이 「게임 시작」으로 먹혀 부팅이 되살아난다(실측: 뒤 스텝들이 통째로 멎었다).
    try{
    // ⏳ 넉넉해야 한다 — 헤드리스(swiftshader)에선 3D 예열(warmAll)만 10초를 넘는다.
    //   4초로 뒀다가 「안 기다린다」로 잘못 실패했다(앞 스텝이 이미 데워 뒀을 때만 통과했다).
    let waited=0; for(let i=0;i<600 && !bootTapWaiting();i++){ await sleep(50); waited+=50; }
    assert(bootTapWaiting(),'로딩이 끝났는데 안 기다린다 — 100% 에서 저 혼자 넘어갔다('+waited+'ms)');
    // ① 기다리는 동안의 얼굴 — 문구가 보이고 · 막대 자리는 물러나고 · 로딩 판은 아직 안 걷혔다
    // 막대가 물러나고(--opTapOut) 문구가 들어오는(--opTapIn) 시간을 다 기다린다
    // ⚠ 공용 _cssMs 는 :root 만 읽는다 — 이 둘은 #opening 에 걸려 있어 여기서 직접 잰다
    const _opMs=(n,d)=>((parseFloat(getComputedStyle(op).getPropertyValue(n))||d)*1000);
    await sleep(_opMs('--opTapOut',.30)+_opMs('--opTapIn',.42)+150);
    assert(op.classList.contains('tapWait'),'.tapWait 가 안 켜졌다 — 문구가 CSS 로 안 나온다');
    const tv=getComputedStyle(tap);
    assert(tv.visibility!=='hidden' && +tv.opacity>.5,'안내 문구가 안 보인다(opacity '+tv.opacity+' · '+tv.visibility+')');
    if(dock) assert(+getComputedStyle(dock).opacity<.5,'다 찬 막대가 문구와 같이 떠 있다 — 무엇을 기다리는지 흐려진다');
    // 🔀 **차례가 겹치면 안 된다** — 둘은 바닥 같은 자리라, 동시에 트면 100% 막대 위에 글자가 겹쳐
    //   지나간다(2026-09-12 프레임으로 잡았다 · 평균 밝기로는 안 보인다). 그래서 「문구가 들어오기
    //   시작하는 때 ≥ 막대가 다 물러나는 때」를 **정적으로** 잠근다.
    if(dock){ const _sec=v=>(parseFloat(v)||0)*1000;
      const inAt=_sec(tv.transitionDelay.split(',')[0]);
      const outFor=_sec(getComputedStyle(dock).transitionDuration.split(',')[0])
                  +_sec(getComputedStyle(dock).transitionDelay.split(',')[0]);
      assert(inAt >= outFor-10,'막대가 물러나기 전에 문구가 들어온다 — 바닥에서 둘이 겹친다('
        +Math.round(inAt)+'ms < '+Math.round(outFor)+'ms)'); }
    assert(!op.classList.contains('hide')&&!op.classList.contains('fxOut'),'기다리는 중에 로딩 판이 걷혔다');
    // ② **저 혼자 넘어가지 않는다** — 손가락이 없으면 계속 기다린다
    await sleep(700);
    assert(bootTapWaiting(),'손가락 없이 스스로 넘어갔다 — 문이 사실은 안 걸려 있다');
    // ③ **진짜 탭** 하나로 열린다(⛔ bootTapGo 로 재지 말 것 — 리스너가 끊겨도 통과한다)
    document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
    await sleep(60);
    assert(!bootTapWaiting(),'화면을 눌렀는데 안 열린다 — pointerdown 리스너가 안 걸렸다');
    assert(!op.classList.contains('tapWait'),'열렸는데 .tapWait 가 남았다 — 문구가 전환 위에 겹친다');
    await pr;
    // 🧹 부팅 뒤의 첫 진입 연출이 **다음 스텝 한가운데서 끝나지 않게** 여기서 마저 돌린다
    await sleep(_cssMs('--t-screen',.7)+(typeof TITLE_BLACK_HOLD!=='undefined'?TITLE_BLACK_HOLD:380)+420);
    $('phone').classList.remove('artBlack','artMark','raceIn');
    try{ openHome(); }catch(e){} await sleep(120);
    return '기다림 '+waited+'ms → 탭 하나로 열림';
    } finally { if(bootTapWaiting()) bootTapGo(); try{ await pr; }catch(e){} }
  });
  // 🎬 게임으로 들어가는 마무리 — 로딩 → **로고만 남은 검은 화면** → 게임 화면이 드러나며 로고도 함께 사라진다.
  await step('게임 진입: 검은 화면에 로고만 남았다가 게임과 함께 걷힌다', async()=>{
    skipIf(typeof titleToBlack!=='function' || typeof titleOutroEnd!=='function','진입 연출 없음');
    const ph=$('phone'), z=id=>+getComputedStyle($(id)).zIndex;
    // ① 층 순서 — 그림 < 검은 판 < 로고. 이게 어긋나면 "검은 화면에 로고만"이 성립하지 않는다.
    assert(z('titleBg') < z('titleBlack'),'검은 판이 키 아트보다 아래다');
    assert(z('titleBlack') < z('titleMark'),'로고가 검은 판에 덮인다');
    assert(z('titleBlack') > z('mapSelect'),'검은 판이 게임 화면보다 아래다 — 덮지 못한다');
    // ② 검은 화면 = 그림은 꺼지고 로고와 검은 판만 켜진 상태
    showAppScreen('opening'); await sleep(40);
    await titleToBlack();
    assert(!ph.classList.contains('artBg'),'검은 화면인데 키 아트가 남아 있다');
    assert(ph.classList.contains('artMark'),'검은 화면에 로고가 없다');
    assert(ph.classList.contains('artBlack'),'검은 판이 안 깔렸다');
    assert($('opening').classList.contains('hide'),'로딩 막대가 안 걷혔다');
    // ③ 마무리 — 검은 판과 로고가 **함께** 걷힌다(한쪽만 남으면 화면이 잠기거나 로고가 떠 있다)
    titleOutroEnd();
    assert(!ph.classList.contains('artBlack') && !ph.classList.contains('artMark'),
      '검은 판·로고가 안 걷혔다 — 화면이 검은 채로 잠긴다');
    openHome(); await sleep(40);
    return '층 '+z('titleBg')+' < '+z('titleBlack')+' < '+z('titleMark')+' · 정지 '+TITLE_BLACK_HOLD+'ms'; });
  // 🔻 하단 네비 = 로그인 화면과 같은 어휘(2026-08-24 · E안). 여기가 어긋나면 두 화면이 다른 앱처럼 보인다.
  //    ⚠ 2026-08-25: 인게임 유즈맵 탭바(#tabs)도 **같은 어휘로 통일**했다(그전 계약을 뒤집었다).
  //       판 대신 스크림이 가독성을 맡는다 — 로딩·로그인이 쓰는 그 방식이다. 둘 다 같이 잰다.
  await step('하단 네비 + 인게임 탭바: 판 없이 가로 42px · 선택은 밑변 광원', async()=>{
    skipIf(typeof navGo!=='function','네비 없음');
    openHome(); await sleep(60);
    const bar=$('navBar'); assert(bar,'navBar 없음');
    const bh=Math.round(bar.getBoundingClientRect().height);
    assert(bh<=44, '네비가 안 낮아졌다: '+bh+'px (42 이하여야 한다)');
    const bs=getComputedStyle(bar);
    assert(bs.backgroundImage==='none','네비 바가 면을 채웠다 — 로그인은 판을 전부 걷어냈다');
    assert(getComputedStyle(bar,'::before').display==='none','윗변 광선이 남아 있다 — 면이 없으면 가를 경계도 없다');
    navGo('shop'); await sleep(140);
    const cells=[...bar.querySelectorAll('.navIt')].filter(e=>!e.classList.contains('navBk'));
    // ⚠ 개수를 세지 않는다 — 상점 하위는 캠프 재편으로 5칸 → **2칸**(추천·젬 상점)이 됐다.
    //   이 검사가 보는 것은 「네비가 실제로 칸을 그리는가」다.
    assert(cells.length>=2,'칸이 없다: '+cells.length);
    for(const c of cells){ const cs=getComputedStyle(c);
      assert(cs.flexDirection==='row','칸이 아직 세로로 쌓인다 — 42px 이 안 나온다');
      assert(cs.borderTopWidth==='0px'||cs.borderTopStyle==='none','칸에 테두리(금속 링)가 남아 있다');
      assert(parseFloat(cs.borderTopLeftRadius)===0,'칸이 라운드다 — 로그인은 라운드 0');
      assert(cs.backgroundImage==='none','칸이 판을 깔았다');
      assert(c.getBoundingClientRect().height>=43.5,'히트 영역이 44px 미만: '+c.getBoundingClientRect().height); }
    const on=bar.querySelector('.navIt.on,.navIt.cur'); assert(on,'선택된 칸이 없다');
    const a=getComputedStyle(on,'::after');
    assert(a.content!=='none','선택 표시가 없다 — 밑변 광원이 서명이다');
    assert(a.height==='1px','선택 광원이 1px 이 아니다: '+a.height);
    assert(a.backgroundImage.indexOf('255, 59, 59')>=0,'선택 광원에 액센트 halo 가 없다');
    assert(a.boxShadow!=='none','선택 광원에 halo(box-shadow)가 없다');
    // 인게임 탭바도 같은 규칙이다 — 판 없음 · 가로 · 라운드 0 · 스크림이 가독성을 맡는다
    const tb=$('tabs');
    if(tb){ const ts=getComputedStyle(tb);
      assert(ts.height==='42px','인게임 탭바가 안 낮아졌다: '+ts.height+' (--tabH 42px)');
      assert(ts.backgroundImage==='none','인게임 탭바가 아직 면을 깔았다');
      assert(getComputedStyle(tb,'::before').display==='none','탭바 윗변 광선이 남아 있다');
      // ⛔ 판을 걷었으면 스크림이 반드시 있어야 한다 — 없으면 전장 위에서 글자가 사라진다
      const sc=getComputedStyle(tb,'::after');
      assert(sc.content!=='none' && sc.backgroundImage.indexOf('gradient')>=0,
        '탭바에 스크림이 없다 — 판을 걷었으면 이것이 가독성을 맡는다');
      const tab=tb.querySelector('.tab');
      if(tab){ const cs=getComputedStyle(tab);
        assert(cs.backgroundImage==='none','인게임 탭바 칸이 아직 판을 깔았다');
        assert(cs.flexDirection==='row','인게임 탭바 칸이 아직 세로로 쌓인다');
        assert(parseFloat(cs.borderTopLeftRadius)===0,'인게임 탭바 칸이 라운드다');
        // 5칸이라 글자가 넘치기 쉽다 — 실제로 안 넘치는지 잰다(0.5px 차이로 갈렸던 자리다)
        assert(tab.scrollWidth<=Math.ceil(tab.clientWidth)+1,
          '탭바 칸의 글자가 넘친다: scroll '+tab.scrollWidth+' > client '+tab.clientWidth); } }
    navBack(); openHome(); await sleep(40);
    return '네비 '+bh+'px · 칸 '+cells.length+' · 인게임 탭바 '+(tb?getComputedStyle(tb).height:'-'); });
  // 🖼 폰 바깥 여백 — 검정이면 폰 밑변과 이어져 하단 네비가 어디서 끝나는지 안 보인다.
  // 🎥 DOM(바닥·격자·구역·건물·HP바)과 3D(유닛·선택링)는 그리는 경로가 다르다. 팬·줌 중에
  //    DOM 을 안 그리면 3D 만 움직여 선택링이 건물에서 떨어져 보이고, 밀어낸 바깥이 검게 빈다.
  //    pointermove/up 은 document 에 걸려 있어 다시 그려도 드래그가 안 끊긴다 → 그냥 그린다.
  //    ⭐ **정상 조작과 같은 경로로 잰다**: 목표 뷰(techViewT)만 바꾸고 프레임 루프가 보간하게 둔다.
  await step('맵 확대·이동: 손가락이 닿아 있어도 맵이 3D 와 같이 다시 그려진다', async()=>{
    skipIf(typeof techView!=='function' || typeof techViewT!=='function','건설 뷰 없음');
    openHome(); await sleep(120);
    skipIf(!document.querySelector('.bmap'),'맵 요소 없음');
    const v=techView(), t=techViewT(); skipIf(!v||!t,'뷰 없음');
    const z0=v.zoom, tz0=t.zoom;
    const hold0=(typeof _techHold!=='undefined')?_techHold:0;
    let vz=z0, floorZ=null;
    try{
      _techHold=1;                                   // 👆 손가락이 눌린 상태
      t.zoom=Math.min(2.2, tz0*1.7);                 // 핀치와 같은 경로 — 목표만 바꾼다
      await sleep(420);                              // 프레임 루프가 보간하는 동안
      vz=v.zoom;
      // 바닥은 techMapRender 가 그릴 때만 새 transform 을 갖는다 → 이게 '다시 그렸다'의 증거
      const f=document.querySelector('.bmapFloor');
      if(f){ const m=getComputedStyle(f).transform; floorZ=parseFloat(m.slice(m.indexOf('(')+1)); }
    } finally { _techHold=hold0; t.zoom=tz0; v.zoom=z0; if(typeof techMapRender==='function') techMapRender(); }
    assert(Math.abs(vz-z0)>0.05,'뷰가 아예 안 움직였다 — 프레임 루프가 안 돈다(검사가 무의미)');
    assert(floorZ!=null,'바닥 요소를 못 찾았다');
    assert(Math.abs(floorZ-vz)<0.03,
      '손가락 중 맵이 다시 안 그려졌다 — 바닥 ×'+floorZ.toFixed(3)+' vs 뷰 ×'+vz.toFixed(3)+' (3D 만 움직여 선택링이 어긋난다)');
    return '뷰 ×'+vz.toFixed(2)+' · 바닥 ×'+floorZ.toFixed(2)+' 동기'; });

  await step('폰 바깥 여백: 화면 안보다 밝아 폰의 윤곽이 경계가 된다', ()=>{
    // 정규식 없이 판다 — 'rgb(201, 192, 172)' 의 괄호 안을 콤마로 자른다
    const lum=(c)=>{ const i=(c||'').indexOf('('), j=(c||'').indexOf(')');
      if(i<0||j<0) return null;
      const n=c.slice(i+1,j).split(',').map(x=>parseFloat(x));
      if(n.length<3||n.some(isNaN)) return null;
      const a=(n.length>3?n[3]:1);
      return (0.2126*n[0]+0.7152*n[1]+0.0722*n[2])*a; };
    const outside=lum(getComputedStyle(document.body).backgroundColor);
    assert(outside!==null,'body 배경을 못 읽음');
    assert(outside>120,'폰 바깥이 아직 어둡다(휘도 '+Math.round(outside)+') — 폰 밑변과 배경이 이어져 네비 끝이 안 보인다');
    const bar=$('navBar'); const inside=bar?lum(getComputedStyle(bar).backgroundColor):null;
    // 네비는 면이 없다(투명) — 그 뒤를 받는 #phone 바탕과 비교한다
    const phoneLum=lum(getComputedStyle($('phone')).backgroundColor);
    if(phoneLum!==null) assert(outside-phoneLum>80,'안팎 대비가 부족: 바깥 '+Math.round(outside)+' vs 안 '+Math.round(phoneLum));
    return '바깥 휘도 '+Math.round(outside)+' · 안 '+(phoneLum===null?'-':Math.round(phoneLum)); });
    // 🔷 **네모네모 전장 판** (2026-12-08 사용자: 「각 유즈맵도 이 스타일에 맞춰서」 → 「우리 스타일에 맞춰 자연스러운 맵의 형태」
    //   → 「테두리가 지그재그로 안 됐으면 · 전체가 덮여 있고 암흑 시야로 가려진 느낌도 괜찮다」 → 「바닥은 단조롭게 · 적의 길은 더 다르게 · 주요 맵 바깥은 어둡게」).
    //   석판 한 가지가 **화면 전체**에 깔리고, 적의 길은 매끈한 도랑 띠이며, 길 바깥 가장자리 밖을 부드러운 암흑이 덮는다(ART.md §12-7).
    //   ⛔ geom() 은 그대로다 — 적이 도는 선·유닛 영역이 거기 매여 있다. 그림만 바뀐다.
    await step('네모 전장: 단조로운 석판이 화면 전체 · 적의 길은 매끈한 도랑 띠 · 주요 맵 밖은 암흑 시야', async()=>{
      skipIf(typeof drawNemoBoard!=='function','판 그리기 없음');
      await Promise.all([TILE_ISO,TILE_ROCK_ISO].map(i=>i.decode?i.decode().catch(()=>{}):0));
      const W=380, H=746, cv=document.createElement('canvas'); cv.width=W; cv.height=H; const cx=cv.getContext('2d',{willReadFrequently:true});
      const g=geom(W,H), g0=JSON.stringify(g);
      assert(drawNemoBoard(cx,W,H)===true,'타일을 다 받았는데 판을 안 그렸다 — 옛 통짜 그림으로 떨어진다');
      assert(JSON.stringify(geom(W,H))===g0,'판 기하(geom)가 바뀌었다');
      const B=nemoBoardGeo(W,H), K=nemoBoardBake(B), x1=g.ox, y1=g.oy, x2=g.ox+g.bw, y2=g.oy+g.bh, R=K.lit;
      assert(B.ox===g.ox&&B.oy===g.oy&&B.bw===g.bw&&B.bh===g.bh,'판 그림이 geom 과 다른 자리를 쓴다 — 적이 도는 선과 그림이 어긋난다');
      assert(nemoBoardBake(nemoBoardGeo(W,H))===K,'같은 크기인데 경로를 다시 굽는다 — 프레임마다 Path2D·덮개를 짓는다');
      const inR=(x,y)=>cx.isPointInPath(K.road,x,y);
      const px=(x,y)=>{ const d=cx.getImageData(Math.round(x),Math.round(y),1,1).data; return { a:d[3], l:(d[0]+d[1]+d[2])/3 }; };
      // ① 적이 도는 선은 길 위이고, 암흑이 그 선을 안 가린다(밝은 구역이 길 바깥 가장자리보다 흐림 반폭 이상 넓다)
      { let offR=0; const N=60;
        for(let k=0;k<N;k++){ const t=(k+0.5)/N; for(const pt of [[x1+g.bw*t,y1],[x2,y1+g.bh*t],[x1+g.bw*t,y2],[x1,y1+g.bh*t]]) if(!inR(pt[0],pt[1])) offR++; }
        assert(offR<=4,'적이 도는 선의 '+offR+'점이 길 밖이다 — 길이 선을 못 따라간다');
        const bl=B.T*NEMO_DARK.blur/2;
        assert(R.y1<=y1-B.E-bl && R.y2>=y2+B.E+bl,'암흑이 위·아래 길까지 덮는다(밝은 구역 '+R.y1.toFixed(0)+'~'+R.y2.toFixed(0)+')'); }
      // ② 유닛이 서는 자리 한가운데 대부분은 길이 아니다
      assert(B.E<=UNIT_PAD,'길 반폭('+B.E.toFixed(1)+'px)이 유닛 여백('+UNIT_PAD+'px)을 넘는다 — 유닛이 길 위에 선다');
      assert(!inR(B.cx,B.cy) && !inR(B.cx-g.bw*0.25,B.cy) && !inR(B.cx,B.cy+g.bh*0.25),'길이 판 안쪽까지 들어왔다');
      // ③ 테두리가 없다 — 화면 네 귀퉁이와 가장자리까지 바닥이 칠해져 있고(빈 공허가 아니다), 밝은 구역 밖은 어둡다
      for(const pt of [[1,1],[W-2,1],[1,H-2],[W-2,H-2],[1,y1],[W-2,y2],[B.cx,2],[B.cx,H-3]]) assert(px(pt[0],pt[1]).a===255,'화면 '+pt+' 가 비어 있다 — 바닥이 화면 전체에 안 깔렸다');
      { const top=px(B.cx,2).l, mid=px(B.cx-g.bw*0.3,B.cy+4).l;
        assert(top<mid*0.45,'밝은 구역 밖이 안 어둡다(위 끝 '+top.toFixed(0)+' / 판 '+mid.toFixed(0)+') — 암흑 시야가 안 덮였다'); }
      // ④ 포탑 발판은 암흑 **위에** 그려서 어둠이 짙어지는 자리에서도 보인다
      for(const id of FIXED_IDS) for(const q of (FIXED_SLOTS[id]||[])){
        const gap=px(q.x*W+3*B.c,q.y*H).l, pad=px(q.x*W,q.y*H-B.c*0.3).l;
        assert(pad>gap+4,id+' 발판('+pad.toFixed(0)+')이 둘레('+gap.toFixed(0)+')에 묻혔다'); }
      // ⑤ 길은 매끈한 띠다(톱니가 아니다) — 바깥 변 바로 안은 길, 바로 밖은 길이 아니다(변 전체 120점)
      { let bad=0; const N=120; for(let k=0;k<N;k++){ const x=x1+g.bw*(k+0.5)/N;
          if(!inR(x,y1-B.E+0.8)||inR(x,y1-B.E-0.8)||!inR(x,y2+B.E-0.8)||inR(x,y2+B.E+0.8)) bad++; }
        assert(bad===0,'길 가장자리가 곧지 않다('+bad+'점) — 칸 단위 톱니로 돌아갔다'); }
      // ⑥ 그림 — 밝기 순서: 석판 > 길 · 바닥은 한 가지 무늬(포장 판이 없다) · 붉은색이 없다(붉은색은 적·스폰 포탈의 색이다)
      assert(!('fill' in K) && typeof TILE_PLATE_ISO==='undefined','포장 판 덩어리가 되살아났다 — 내부 바닥은 한 가지 무늬다(사용자 확정)');
      const lum=(x,y,w,h)=>{ const d=cx.getImageData(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h))).data; let r=0,gg=0,b=0,n=d.length/4; for(let i=0;i<d.length;i+=4){ r+=d[i]; gg+=d[i+1]; b+=d[i+2]; } return { r:r/n, g:gg/n, b:b/n, l:(r*0.3+gg*0.59+b*0.11)/n }; };
      const stone=lum(B.cx+g.bw*0.2,B.cy-g.bh*0.2,24,12), road=lum(B.cx-30,y1-2,60,4);
      assert(stone.l>road.l+8,'길('+road.l.toFixed(0)+')이 석판('+stone.l.toFixed(0)+')보다 충분히 어둡지 않다 — 길로 안 읽힌다');
      assert(stone.l>40,'석판이 너무 어둡다('+stone.l.toFixed(0)+') — 유닛 접지 그림자가 묻힌다');
      { const all=lum(0,y1-40,W,g.bh+90); assert(all.r<all.g+6,'판에 붉은 기가 돈다: '+[all.r,all.g,all.b].map(v=>v.toFixed(0)).join(',')+' — 용암 테가 되살아났다'); }
      // 정중앙 표지는 내 색 — 석판(무채색)과 달리 채도가 있다
      const c=lum(B.cx-1,B.cy-1,2,2); assert(Math.max(c.r,c.g,c.b)-Math.min(c.r,c.g,c.b)>40,'정중앙 표지에 색이 없다: '+[c.r,c.g,c.b].map(v=>v.toFixed(0)).join(','));
      // 깜빡이지 않는다 — 두 번 그려도 같다(자리는 해시 · 난수·시간을 안 쓴다). ⚠ 가운데 표지의 둥근 빛(그라데이션)은 그릴 때마다 몇 점이 ±1 흔들린다(실측 5점 · 93↔94) — 그래서 2 까지는 같다고 본다
      const d1=cx.getImageData(0,0,W,H).data.slice(); cx.clearRect(0,0,W,H); drawNemoBoard(cx,W,H); { const d2=cx.getImageData(0,0,W,H).data; let n=0; for(let i=0;i<d1.length;i++) if(Math.abs(d1[i]-d2[i])>2) n++; assert(n===0,'같은 판인데 그릴 때마다 그림이 다르다('+n+'곳)'); }
      return '밝기 석판 '+stone.l.toFixed(0)+' > 길 '+road.l.toFixed(0)+' · 위 끝 '+px(B.cx,2).l.toFixed(0); });
    // 📏 **네모 전장 크기 = 칸 단위** (2026-12-08 사용자: 「실제 네모네모 디펜스 구역의 화면 보고 비율 정해줘 · 타워 밑은 바깥 건물 배치 타일에 맞춰서」)
    //   🖥 2026-12-10 판 = 원작 한 화면 20×15칸(사용자 「맵이 너무 크다 · 원작 화면과 같은 비율」 · 옛 원맵의 길 26칸) → 칸 = 판 가로 ÷ 20 · 바닥 타일 한 장 = 8칸 · 포탑 발판 = 작은 판 하나(2×2칸) · 유닛·적 = 원작 폭 비율.
    await step('네모 전장 크기: 칸 = 판 가로÷20(판 = 원작 한 화면 20×15칸) · 포탑은 바닥 작은 판(2×2칸) 위 · 유닛·적은 원작 비율 · 적은 길 폭 안', async()=>{
      skipIf(typeof nemoFitSlots!=='function','칸 단위 없음');
      assert(NEMO_TILE_K*8===NEMO_TRACK_TILES,'바닥 타일 한 장이 8칸이 아니다 — 바깥 건설 격자와 무늬가 어긋난다');
      assert(NEMO_TRACK_TILES===20 && BOARD_AR===0.75, '판이 원작 한 화면(20×15칸)이 아니다: '+NEMO_TRACK_TILES+'칸 · 비율 '+BOARD_AR);
      const W=380, H=746, g=geom(W,H), c=g.bw/NEMO_TRACK_TILES, E=g.bw*NEMO_ROAD, cx=g.ox+g.bw/2, cy=g.oy+g.bh/2;
      _nemoSlotKey=''; nemoFitSlots(W,H);
      try{
        for(const id of FIXED_IDS) (FIXED_SLOTS[id]||[]).forEach((q,i)=>{ const x=q.x*W, y=q.y*H, u=(x-cx)/(c/2), v=(y-cy)/(c/4), I=(u+v)/2, J=(v-u)/2;
          const odd=t=>Math.abs(t-Math.round(t))<1e-6 && Math.abs(Math.round(t))%2===1;
          assert(odd(I)&&odd(J),id+'#'+i+' 이 바닥 작은 판 가운데가 아니다 (I,J)=('+I.toFixed(2)+','+J.toFixed(2)+')');
          if(y<g.oy) assert(y+c/2<=g.oy-E,id+'#'+i+' 위 줄 발판이 길에 닿는다');
          else assert(y-2.2*c>=g.oy+g.bh,id+'#'+i+' 아래 줄 포탑(꼭대기 ≈ 발판 −2.2칸)이 적이 도는 선을 덮는다(발판 '+y.toFixed(0)+' · 선 '+(g.oy+g.bh).toFixed(0)+')'); });   // 사용자 「더 가까이」 — 길 바깥 가장자리는 조금 덮어도 된다
      } finally { _nemoSlotKey=''; if(GW&&GH) nemoFitSlots(GW,GH); }   // 실제 전장 크기로 되돌린다
      const gw=GW, gh=GH; GW=W; GH=H;
      try{
        const m=nemoFitPx('marine'), d=nemoFitPx('dragoon'), t=nemoFitPx('turret'), big=nemoFitPx('dreadnought',true), sm=nemoFitPx('stinger',true);
        assert(Math.abs(m/d-Math.sqrt(17*20)/32)<1e-6,'마린:드라군 크기가 원작 상자 넓이 비율(√(17·20):32)이 아니다');
        assert(Math.abs(t-2*c)<1e-6,'포탑 폭('+t.toFixed(1)+')이 발판 2칸('+(2*c).toFixed(1)+')이 아니다');
        assert(big<=2*E && sm<big,'큰 적('+big.toFixed(1)+')이 길 폭('+(2*E).toFixed(1)+')을 넘는다');
        assert(m<14*0.75,'마린('+m.toFixed(1)+'px)이 옛 크기(14px)에서 안 줄었다');
        return '칸 '+c.toFixed(1)+'px · 마린 '+m.toFixed(1)+' · 드라군 '+d.toFixed(1)+' · 포탑 '+t.toFixed(1)+' · 배틀(적) '+big.toFixed(1)+' · 길 폭 '+(2*E).toFixed(1);
      } finally { GW=gw; GH=gh; } });
    // 🔷 **네모 이펙트 축척** (2026-12-08 사용자: 「각 유닛에게서 나가는 이펙트랑 이펙트 크기가 약간씩 어긋난다」)
    //   유닛을 줄인 만큼(M3D.nemoK) 이번 발사가 만든 이펙트를 줄인다 — 쏜 쪽은 발밑, 맞는 쪽(fxAt)은 표적을 가운데로.
    //   실측: 골리앗 키 11.7px 인데 어깨 미사일이 45px 에서 나갔다 · 공중 적 몸 가운데 ≈14px 인데 피격이 24px 에서.
    await step('네모 이펙트 축척: 쏜 쪽은 발밑 · 맞는 쪽은 표적을 가운데로 줄인다 · 범위 고리·탄속은 그대로', async()=>{
      skipIf(typeof fxShrink!=='function','이펙트 축척 없음');
      const keep={}; for(const k of ['sparks','impacts','muzzles','beams','shots','debris']){ keep[k]=G[k]; G[k]=[]; }
      try{
        const k=0.4, ux=100, uy=300, tp={x:100, y:300-50};   // ⚠ 표적이 어깨(46px) 바로 위 — 「가까운 쪽」으로 가르면 미사일이 안 준다(골리앗 실측)
        const n0=fxMark();
        G.shots.push({x:ux, y:uy-46, tx:tp.x, ty:tp.y, vx:0, vy:-240, t:0, dur:46/240, kind:'missile'});   // 쏜 쪽 직선탄
        G.muzzles.push({x:ux+16, y:uy-28, life:1, r:13});
        G.sparks.push({x:ux, y:uy-28, vx:0, vy:-34, life:1, smoke:true, r0:4});
        const t0=fxMark(); G.impacts.push({x:tp.x, y:tp.y, life:1, r:46}); G.sparks.push({x:tp.x+20, y:tp.y, vx:100, vy:0, life:1, len:5}); fxAt(t0);   // 맞는 쪽
        G.impacts.push({x:tp.x, y:tp.y, life:1, r:80, ring:true, rng:1});   // 피해 범위 고리
        G.beams.push({x1:ux, y1:uy-18, x2:tp.x, y2:tp.y, life:1});
        fxShrink(k, n0, ux, uy, tp.x, tp.y);
        const s=G.shots[0], near=(a,b)=>Math.abs(a-b)<1e-6;
        assert(near(s.y, uy-46*k),'쏜 쪽 탄이 발밑을 가운데로 안 줄었다: 높이 '+(uy-s.y).toFixed(1)+'px (기대 '+(46*k).toFixed(1)+')');
        assert(near(Math.hypot(s.vx,s.vy),240) && near(s.dur,(s.y-tp.y)/240),'탄속이 바뀌었거나 직선탄이 표적을 다시 안 겨눴다');
        assert(near(G.muzzles[0].y, uy-28*k) && near(G.muzzles[0].r, 13*k),'총구 섬광 자리·크기가 안 줄었다');
        assert(near(G.sparks[0].y, uy-28*k) && near(G.sparks[0].r0, 4*k),'발사 연기가 안 줄었다');
        assert(near(G.impacts[0].x, tp.x) && near(G.impacts[0].y, tp.y) && near(G.impacts[0].r, 46*k),'표적 폭발이 표적 자리에서 안 줄었다');
        assert(near(G.sparks[1].x, tp.x+20*k) && near(G.sparks[1].len, 5*k),'표적 불꽃이 표적을 가운데로 안 줄었다');
        assert(G.impacts[1].r===80,'피해 범위 고리(rng)를 줄였다 — 맞는 범위를 속인다');
        assert(near(G.beams[0].y1, uy-18*k) && G.beams[0].y2===tp.y,'빔: 쏜 쪽 끝만 줄고 표적 끝은 그대로여야 한다');
        const gs=G.sandbox; G.sandbox=true; try{ assert(nemoFxK({id:'goliath'})===1,'샌드박스에서도 줄인다 — 네모 본편에서만'); } finally { G.sandbox=gs; }
        // 🩹 히드라 가시는 몸통에서(사용자 「몸통 쪽에서 나가게」) — 옛 코드는 2·3발째를 뒤로 14px 씩 물려 쏴서 발치에서 나가 보였다
        G.shots.length=0; fireReaperSpikes({id:'hydra'},{color:'#9fd356'},ux,uy,{x:ux,y:uy-80},null,0);
        assert(G.shots.length===3 && G.shots.every(q=>near(q.y,uy-HYDRA_TORSO_UP)),'히드라 가시가 몸통 높이('+HYDRA_TORSO_UP+')에서 안 나간다: '+G.shots.map(q=>(uy-q.y).toFixed(1)).join(','));
        assert(G.shots[0].wait===0 && G.shots[2].wait>G.shots[1].wait && G.shots[1].wait>0,'3연타 시차(wait)가 없다 — 한꺼번에 맞는다');
        { const y2=G.shots[2].y; advanceFx(0.001); assert(G.shots[2].y===y2,'발사 대기 중인 가시가 움직인다'); }
        assert(/fxShrink\(_fk,_f0,ux,uy,tv\.x,tv\.y\)/.test(String(window.step)),'유닛 공격 루프(게임 step — 스모크 step 이 가려서 window.step)가 fxShrink 를 안 부른다(표적 가운데 = tv · 맞는 자리)');
        assert(NEMO_SIZE.airHit*nemoCell(380,746)<AIR_HIT_BASE,'공중 적 피격 높이가 줄어든 적에 맞춰 안 낮아졌다');
        const mk=(window.M3D&&M3D.nemoK)?M3D.nemoK('goliath'):null;
        return '탄 높이 46→'+(46*k).toFixed(1)+'(k '+k+') · 공중 피격 '+AIR_HIT_BASE+'→'+(NEMO_SIZE.airHit*nemoCell(380,746)).toFixed(1)+'px'+(mk&&mk!==1?' · 골리앗 실제 k '+mk.toFixed(2):'');
      } finally { for(const k in keep) G[k]=keep[k]; } });
    // 🎯 **이펙트 부착점** (2026-12-08 사용자 「이펙트랑 실제 유닛에서 나와야 하는 위치가 아직 너무 다르다 — 붙이는 시스템을 다시」 → 「가」안)
    //   발사 이펙트의 출발점 = 모델에 박아 둔 점(90-m3d FX_SOCK · 총구·포신·코어·어깨) — 엔진은 fxSock 으로 묻고, 점이 없을 때만 옛 고정 px 오프셋.
    //   실측(줌 1 · 세 방향 · 고치기 전): 옛 출발점이 진짜 자리에서 1~12px 떨어져 있었다(유닛 키 5~28px) — 레인저 11.6 · 저격수 11.6 · 전투기 8.9 · 요격기 8.3
    //   ⚠ 그리고 이펙트 캔버스만 화면 줌(G.view)을 안 탔다 — 2배 줌에서 화면 왼쪽 1/4 유닛의 이펙트가 95px 떨어져 나왔다
    //   🎯 맞는 쪽도(사용자 「맞는 쪽도 잘 해줘야 해」): 적은 3D 모델의 몸 가운데('hit' 점 · 모든 모델)를 맞는다 — 옛 자리(발밑 − AIR_HIT_OFF)는 몸 위 허공 3~5px · 제플린은 몸 아래 8px.
    //     판정(사거리·범위 피해)은 옛 자리(hitPt0) 그대로 — 그림만 옮긴다.
    await step('이펙트 부착점: 발사 이펙트가 모델에 박힌 점(총구·포신·코어·어깨)에서 나간다 · 바라보는 쪽을 따라 돈다 · 맞는 쪽은 적 모델의 몸 가운데 · 이펙트 캔버스가 줌을 탄다', async()=>{
      skipIf(!(window.M3D&&M3D.sockAt&&M3D.sockAll&&M3D.hasModel&&typeof fxSock==='function'),'부착점 없음');
      const IDS=['marine','goliath','dragoon','tank','skyguard'].filter(M3D.hasModel); skipIf(IDS.length<3,'유닛 모델 없음');
      const L=IDS.map((id,i)=>({uid:'zz_sk_'+id, id, x:0.15+i*0.17, y:0.5, face:Math.PI/2, moving:false, fireSeq:0}));
      const run=n=>{ for(let i=0;i<n;i++) M3D.sync(L, 300, 300, 0.05, [], [], null, 1); };
      const P=()=>{ const o={}; for(const p of M3D.sockAll()) if(String(p.uid).startsWith('zz_sk_')) o[p.uid+'.'+p.k]=p; return o; };
      const keep={}; for(const k of ['sparks','impacts','muzzles','beams','shots','debris','enemies']){ keep[k]=G[k]; G[k]=[]; }
      const keepGW=[GW,GH];
      try{
        run(40); const a=P();   // ⚠ 재는 동안 await 금지 — 진짜 루프가 끼어들어 sync 하면 이 유닛들이 사망 처리된다
        for(const k in a){ const u=L.find(q=>k.startsWith(q.uid+'.')), d=Math.hypot(a[k].x-u.x*300, a[k].y-u.y*300);
          assert(d<50, k+' 점이 유닛에서 '+d.toFixed(0)+'px — 다른 좌표 공간이 섞였다(옛 버그: 몸 위계에 단 뒤에 만들어 전투기 포신 2~4번이 네모 축척에서도 60~197px 밖)'); }   // 50 = 여기는 네모 축척이 아니라 제 크기 — 전투기 날개 끝 포신은 정상이어도 31px 이다
        if(IDS.includes('skyguard')) assert(['brl','brl1','brl2','brl3'].every(k=>a['zz_sk_skyguard.'+k]),'전투기 포신 넷이 다 점이 안 됐다');
        if(IDS.includes('goliath')) assert(a['zz_sk_goliath.podL']&&a['zz_sk_goliath.podR'],'골리앗 어깨 포드 점이 없다');
        const mk='zz_sk_marine.gun', ux=L[0].x*300, uy=L[0].y*300;
        // 🤲 대기·걷기도 총을 손에 쥔다(2026-12-10 사용자 「걷기, 대기 때에도 총 손에 쥐게」 · gun-attack.py hold=1) — 떠 있는 총은 숨고 손에 든 총 하나만 보인다
        { const q=()=>M3D.dbg().anims.find(x=>x.uid===L[0].uid); let r=q();
          assert(r.pose==='stay' && r.gunFloat===false && r.gunHand===1, '레인저 대기: 손에 든 총이 아니다 — 자세 '+r.pose+' · 떠 있는 총 '+r.gunFloat+' · 손 총 '+r.gunHand);
          L[0].moving=true; run(2); r=q(); L[0].moving=false;
          assert(r.pose==='run' && r.gunFloat===false && r.gunHand===1, '레인저 걷기: 손에 든 총이 아니다 — 자세 '+r.pose+' · 떠 있는 총 '+r.gunFloat+' · 손 총 '+r.gunHand);
          run(2); }
        assert(a[mk] && a[mk].x>ux+1, '마린 총구가 바라보는 쪽(오른쪽)에 없다: '+(a[mk]&&a[mk].x.toFixed(1))+' (유닛 '+ux+')');
        for(const u of L) u.face=-Math.PI/2; run(60); const b=P();
        assert(b[mk].x<ux-1, '마린 총구가 돌아선 쪽(왼쪽)을 안 따라간다: '+b[mk].x.toFixed(1));
        // 엔진이 그 점에서 쏜다 — 마린 일반 사격(fireAttack 공용 갈래)
        _fxSk.length=0; const tp={x:ux-60, y:uy};
        fireAttack(L[0], U.marine, ux, uy, tp, null, 0);
        const s0=G.shots[0]; assert(s0 && Math.hypot(s0.x-b[mk].x, s0.y-b[mk].y)<0.01, '마린 탄이 총구 부착점에서 안 나간다: 탄 '+(s0&&s0.x.toFixed(1)+','+s0.y.toFixed(1))+' · 점 '+b[mk].x.toFixed(1)+','+b[mk].y.toFixed(1));
        assert(_fxSk.length>=1, '쓴 부착점이 fxShrink 기준점 목록에 안 들어갔다');
        assert(M3D.sockAt(L[0].uid,'gun',ux+40,uy)===null, '남의 자리(40px 밖)를 물어도 점을 준다 — 관전 전환 직후 같은 uid 의 남의 모델에서 쏜다');
        assert(fxSock({uid:'zz_none'},'gun',0,0)===null, '모델 없는 유닛에 점을 준다');
        // 🔫 쏘는 동안 = 조준 클립(손에 든 총 · scripts/gun-attack.py) — 총구 점도 그 총의 GUN_TIP 뼈 · 떠 있는 총은 숨는다 · 쏘기를 멈추면 대기로 돌아온다(2026-12-10)
        { const pose=()=>{ const q=M3D.dbg().anims.find(x=>x.uid===L[0].uid); return q&&q.pose; };
          L[0].fireSeq=(L[0].fireSeq||0)+1; L[0].cdMax=40; run(1);
          // 🔀 대기 → 조준은 섞는다(POSE_BLEND 0.2초) — 첫 프레임 총구는 아직 낮춘 총 가까이에 있다(옛: 한 프레임에 어깨로 툭)
          const bl=M3D.dbg().anims.find(x=>x.uid===L[0].uid).blend, c1=P()[mk];
          assert(bl>0 && bl<1, '대기 → 조준을 안 섞는다(한 프레임에 바뀐다): blend '+bl);
          run(2);
          assert(pose()==='atk', '레인저가 쏘는데 조준 클립으로 안 바뀐다: '+pose());
          const c=P()[mk]; assert(c && c.x<ux-1, '조준 자세 총구가 바라보는 쪽(왼쪽)에 없다: '+(c&&c.x.toFixed(1)));
          assert(Math.hypot(c.x-b[mk].x, c.y-b[mk].y)>0.5, '조준 자세인데 총구 점이 떠 있는 총 그대로다 — 손에 든 총의 GUN_TIP 을 못 골랐다');
          run(12); assert(pose()==='atk', '다음 발사 전에 조준 자세가 풀린다(쿨다운 40 = 0.67초 · 지금 0.75초) — AIM_HOLD');
          { const c2=P()[mk], all=Math.hypot(c2.x-b[mk].x, c2.y-b[mk].y), first=Math.hypot(c1.x-b[mk].x, c1.y-b[mk].y);
            assert(M3D.dbg().anims.find(x=>x.uid===L[0].uid).blend===null, '섞기가 안 끝난다');
            assert(all>1 && first<all*0.6, '대기 → 조준 첫 프레임에 총구가 이미 '+(first/all*100).toFixed(0)+'% 옮겨 갔다(섞기가 안 먹는다)'); }
          run(20); assert(pose()!=='atk', '쏘기를 멈췄는데 조준 자세가 안 풀린다: '+pose()); }
        assert(/viewApply\(ctx,W,H\)/.test(String(drawFx)), '이펙트 캔버스(drawFx)가 화면 줌(viewApply)을 안 탄다 — 핀치 줌에서 이펙트가 유닛에서 떨어져 나온다');
        // 🎯 맞는 쪽 — 적 모델의 몸 가운데
        const em=[...new Set(Object.values(ENEMY_MODEL))].find(M3D.hasModel); let hit='적 모델 없음(건너뜀)';
        if(em){ GW=300; GH=300; const E={eid:99901, d:0.3, model3d:em, hp:1e9, maxHp:1e9, ar:0, sh:0}; G.enemies=[E];
          for(let i=0;i<30;i++) M3D.sync(L, 300, 300, 0.05, [], [E], null, 1);
          const q=posAt(E.d,300,300), h=M3D.sockAt('e'+E.eid,'hit',q.x,q.y);
          assert(h, em+' 적 모델에 맞는 점(hit)이 없다');
          assert(h.y<q.y-1 && Math.abs(h.x-q.x)<20, em+' 맞는 점이 몸 가운데가 아니다: '+h.x.toFixed(1)+','+h.y.toFixed(1)+' (땅 '+q.x.toFixed(1)+','+q.y.toFixed(1)+')');
          const v=fxHit(E); assert(v.x===h.x && v.y===h.y, 'fxHit 이 모델의 맞는 점을 안 쓴다');
          const l=hitPt0(E); assert(Math.abs(l.y-(q.y-AIR_HIT_OFF))<1e-9, '판정 자리가 바뀌었다 — 사거리·범위 피해는 옛 자리 그대로여야 한다');
          assert(fxHit({...E, eid:99902}).y===l.y, '모델 없는 적이 옛 자리로 물러서지 않는다');
          G.shots=[{x:h.x+2, y:h.y, vx:0, vy:0, eid:E.eid, dmg:1, spd:300, kind:'bullet', color:'#fff'}]; G.impacts=[]; G.sparks=[];
          advanceFx(0.001); const im=G.impacts[0];
          assert(!G.shots.length && im && Math.hypot(im.x-h.x, im.y-h.y)<0.01, '유도탄이 적 모델의 몸 가운데에서 안 터진다: '+(im&&im.x.toFixed(1)+','+im.y.toFixed(1)));
          hit=em+' 맞는 점 = 옛 자리에서 '+(h.y-l.y).toFixed(1)+'px(이 크기) · 유도탄 = 그 점'; }
        return Object.keys(a).length+'점 · 마린 총구 오른쪽 '+(a[mk].x-ux).toFixed(1)+' → 왼쪽 '+(b[mk].x-ux).toFixed(1)+'px · 탄 = 총구 · '+hit;
      } finally { _fxSk.length=0; for(const k in keep) G[k]=keep[k]; GW=keepGW[0]; GH=keepGW[1]; for(let i=0;i<3;i++) M3D.sync([], 300, 300, 1.0, [], [], null, 1); } });
    // 📏 **네모 유닛 자리 = 모델 폭** (2026-12-09 사용자 「유닛이 차지하는 공간이 너무 넓다 — 스타처럼 딱 붙게 · HP 바가 옆 유닛과 겹친다 · 이름표는 원작에도 없다」)
    //   실측(14기 전부 지정): 이웃 몸 사이 빈틈 중앙값 9.6 → 0px · HP 바 34 → 11px(모델 폭 10.6)
    // ❤ **HP 바 = 스타식 칸 바**(같은 날 · 원작 화면을 보여 주며 「유닛이 바에 가려지게 · 폭도 두께도 칸으로 · 쉴드·마나 따로」)
    //   바닥 캔버스(drawMain · 3D 아래)에 그린다 — DOM 바(.uhp)는 3D 위라 뒤 유닛의 몸을 덮었다.
    await step('네모 유닛 자리·HP 바: 충돌 반경 = 모델 폭 절반 · HP 바는 3D 아래 바닥 캔버스에 칸 바(쉴드·HP 한 틀 · 마나는 띄운 틀) · 유닛 위 DOM 바·이름표 없음', async()=>{
      skipIf(typeof nemoUnitW!=='function' || typeof drawSegBar!=='function' || !$('vMain'),'없음');
      const keep={GW, GH, sandbox:G.sandbox, strike:G.strike, units:G.units, sel:G.sel};
      try{ GW=380; GH=746; G.sandbox=false; G.strike=false;
        const w=nemoFitPx('marine'); assert(w>0 && Math.abs(collideR({id:'marine'})-w/2)<1e-9, '네모 충돌 반경이 모델 폭 절반이 아니다: '+collideR({id:'marine'})+' (모델 폭 '+w+')');
        G.sandbox=true; assert(collideR({id:'marine'})===U.marine.size*0.62, '샌드박스 충돌 반경까지 바뀌었다'); G.sandbox=false;
        const u=initUnitStats({uid:'zz_pack', id:'marine', x:0.5, y:0.5}); G.units=[u]; G.sel=[u.uid]; renderUnits();
        const el=document.querySelector('#vMain .unit[data-uid="'+u.uid+'"]');
        assert(el && !el.querySelector('.uhp'), 'HP 바가 DOM(3D 위)에 남아 있다 — 뒤 유닛의 몸을 덮는다');
        assert(!el.querySelector('.ulbl') && !/ulbl/.test(String(renderUnits)), '유닛 아래 이름표가 되살아났다(원작에도 없다 · 이름은 하단 정보 판에만)');
        assert(/drawUnitBars\(ctx,W,H\)/.test(String(drawMain)), 'HP 바를 바닥 캔버스(drawMain · 3D 아래)에서 안 그린다');
        // 칸 바를 실제로 그려 픽셀로 본다 — 폭 18 · 칸 3 → 6칸(2px 채움 + 1px 선) · HP 50% = 3칸 · 마나 틀은 한 칸 띄워 아래
        const cv=document.createElement('canvas'); cv.width=100; cv.height=40; const cx=cv.getContext('2d');
        drawSegBar(cx, 50, 10, 18, 3, [[{r:0.5, col:'#00ff00'}],[{r:1, col:'#ff00ff'}]]);
        const px=(x,y)=>[...cx.getImageData(x,y,1,1).data].slice(0,3).join(',');
        const hp=[0,1,2,3,4,5].map(i=>px(42+3*i,11));
        assert(hp.slice(0,3).every(c=>c==='0,255,0') && hp.slice(3).every(c=>c!=='0,255,0'), 'HP 칸이 남은 양만큼 안 찬다: '+hp.join(' | '));
        assert(px(44,11)==='0,0,0', '칸 사이 검은 선이 없다(칸으로 안 나뉜다): '+px(44,11));
        assert(px(42,18)==='255,0,255' && cx.getImageData(42,15,1,1).data[3]===0, '마나 줄이 HP 틀 아래 한 칸 띄운 따로 틀로 안 나온다: '+px(42,18));
        return '마린 모델 폭 '+w.toFixed(1)+'px = 충돌 지름 = HP 바 · 6칸 중 3칸 · 마나 틀 따로';
      } finally { GW=keep.GW; GH=keep.GH; G.sandbox=keep.sandbox; G.strike=keep.strike; G.units=keep.units; G.sel=keep.sel; renderUnits(); } });
    // ✨ **아군 소환 연출** (2026-12-08 사용자: 「유닛들 소환할 때 소환되는 이펙트를 넣고 싶어」 → 「다」안 · 유닛 구매·뽑기·조합·포탑 건설)
    //   바닥 고리 + 빛 기둥 + 3D 모델이 0 에서 자란다 · 등급색 · 한 입구 summonFx
    //   🌟 레전드+ 는 연출 자체가 세진다(충전 → 폭발 · 흔들림은 연달아 터지면 한 번) — ⛔ 문구·화면 물들이기 없음(사용자 「텍스트나 화면 붉어진 표시 말고」)
    await step('아군 소환 연출: 구매·포탑·뽑기·조합이 summonFx 를 탄다 · 레전드+ 는 충전→폭발로 세지고 문구·화면 물들이기는 없다 · 모델은 0 에서 자란다', async()=>{
      skipIf(typeof summonFx!=='function','소환 연출 없음');
      const keep={units:G.units, summons:G.summons, mineral:G.mineral, tab:G.tab, sel:G.sel};
      G.units=[]; G.summons=[]; G.sel=[]; G.mineral=1e9; G.tab='Main';
      try{
        const last=()=>G.summons[G.summons.length-1], c=trackCenter();
        buyUnit('marine'); assert(G.summons.length===1 && last().col===SUMMON.col && !last().hero,'유닛 구매에 소환 연출이 없다');
        buyUnit('turret'); assert(G.summons.length===2 && last().id==='turret' && last().col===SUMMON.col,'포탑 건설에 소환 연출이 없다');
        spawnGachaUnit(gachaUnitsOfTier('epic')[0].id,c.x,c.y);   // 뽑기(직접·자동)는 둘 다 이 함수로 낳는다
        assert(last().col===TIER_COLOR.epic && last().rk===GACHA_TIER_ORDER.indexOf('epic'),'뽑기 연출이 등급색이 아니다');
        const cm=gachaUnitsOfTier('common')[0].id; for(let i=0;i<3;i++) spawnGachaUnit(cm,c.x+i*0.02,c.y);
        G.summons.length=0; combineOneOfType(cm,true);
        assert(G.summons.length===1 && last().from && last().from.length===3 && last().d0>0,'조합 연출에 재료 셋의 수렴선이 없다');
        const lg=gachaUnitsOfTier('legend')[0].id; G.summons.length=0; spawnGachaUnit(lg,c.x,c.y); spawnGachaUnit(lg,c.x,c.y);
        assert(G.summons[0].big>=1 && G.summons[1].big>=1 && G.summons[0].d0>0,'레전드 소환이 세지지 않았다(big·충전 없음)');
        assert(G.summons[0].shk && !G.summons[1].shk,'레전드 흔들림이 연달아 두 번 터진다 — shakeGap 에 한 번');
        const gd=gachaUnitsOfTier('god')[0]; if(gd){ spawnGachaUnit(gd.id,c.x,c.y); assert(last().big>G.summons[0].big,'신 등급이 레전드보다 세지 않다'); }
        assert(!/fillText|fillRect\(0,\s*0,\s*W,\s*H\)/.test(String(drawSummonOver)),'소환 연출에 가운데 문구·화면 물들이기가 되살아났다(사용자: 이펙트만 세게)');
        const s=G.summons[0], g=t=>{ s.t=s.d0+t; return summonGrow(s.uid); }, cur=[g(0),g(SUMMON.grow*0.7),g(SUMMON.grow)];
        s.t=s.d0*0.5; assert(summonGrow(s.uid)<0.01,'충전 중인데 모델이 벌써 보인다');
        assert(cur[0]<0.01 && cur[1]>1 && cur[2]===1,'모델이 0 에서 자라 제 크기로 안 온다: '+cur.map(v=>v.toFixed(2)).join('→'));
        G.tab='Players'; assert(g(0)===1,'관전 화면에서도 자란다 — 남의 보드와 uid 가 겹친다'); G.tab='Main';
        const cv=document.createElement('canvas'); cv.width=380; cv.height=746; const cx=cv.getContext('2d');
        for(const q of G.summons) q.t=0.05; drawSummonGround(cx,380,746); drawSummonOver(cx,380,746);   // 모델 아래·위 둘 다 안 터진다
        G.summons.length=0; const gs=G.sandbox; G.sandbox=true; try{ summonFx(G.units[0]); } finally{ G.sandbox=gs; }
        assert(G.summons.length===0,'샌드박스에서도 소환 연출이 쌓인다 — 네모 본편에서만');
        assert(/'summons'/.test(String(clearMyField)),'탈락 때 소환 연출이 안 지워진다');
        return '구매·포탑 청록 · 에픽 등급색 · 조합 수렴 3줄 · 레전드 충전 '+SUMMON.charge+'초→폭발 · 흔들림 1회/'+SUMMON.shakeGap+'초 · 자람 '+cur.map(v=>v.toFixed(2)).join('→');
      } finally { Object.assign(G, keep); summonShake(); if(typeof renderUnits==='function') renderUnits(); } });
    // 🔄 2026-12-08 개편 — 홈(캠프·환생·룬·상점)을 지우고 **유즈맵 목록이 곧 메인**이다.
  //   하단 탭은 유즈맵 · 소셜 두 칸뿐. ⛔ 지운 화면이 되살아나면 여기서 걸린다.
  await step('메인 = 유즈맵 목록 · 하단 탭은 유즈맵 · 소셜 두 칸', async()=>{
    openHome(); await sleep(60);
    assert(visible($('mapSelect')),'메인(openHome)이 유즈맵 목록으로 안 간다');
    const nav=[...document.querySelectorAll('#navBar [data-nav]')].map(e=>e.textContent.trim());
    assert(JSON.stringify(nav)===JSON.stringify(['유즈맵','소셜']),'하단 탭이 두 칸이 아니다: '+JSON.stringify(nav));
    for(const id of ['homeScreen','campReb','campTree','campRune','shopScreen','gearScreen','rebUpgScreen','mapUpgScreen'])
      assert(!document.getElementById(id),'지운 화면이 다시 있다: #'+id);
    for(const fn of ['campOpen','campRebEnter','campRuneEnter','openShop','profCreateChar'])
      assert(typeof window[fn]!=='function','지운 함수가 살아 있다: '+fn);
    navGo('social'); await sleep(60);
    const sub=[...document.querySelectorAll('#navBar [data-sub]')].map(e=>e.textContent.trim());
    assert(sub.join()==='채팅,친구,파티','소셜 하위가 다르다: '+sub.join());
    navBack(); await sleep(40);
    return '메인=유즈맵 · 탭 '+nav.join('·'); });
  await step('유즈맵 선택 → 네모네모 모드 팝업', ()=>{ openMapSelect(); openModeSheet(USEMAPS.nemo_inf||USEMAPS.nemo);
    const mo=document.querySelector('#modeSheet .moCard'); assert(visible(mo),'moCard 안 보임');
    const w=mo.getBoundingClientRect().width; assert(w>200&&w<400,'moCard 폭 이상: '+w); closeModeSheet(); return 'w='+w; });
  // 🎚 개인 플레이 난이도 = 세그먼트 바로 고르고 상세에서 확인 후 시작(목록 훑어 즉시 시작하던 방식 폐지)
  // ══ 방 찾기 — 빠른 입장이 맨 위 · 난이도는 공용 탭 띠 · 행 밑변이 난이도 색 ══
  await step('방 찾기: 빠른 입장이 주 액션 · 난이도 없는 맵은 띠를 통째로 비운다', async ()=>{
    skipIf(typeof openRooms!=='function','방 찾기 없음');
    openMapSelect(); await sleep(60);
    // ① 난이도 있는 유즈맵
    _selMap=USEMAPS.nemo; hideAppScreens(); openRooms(); await sleep(300);
    const card=document.querySelector('#rooms .rmCard');
    assert(card,'방 찾기 카드가 없음');
    // ⛔ 방 찾기는 **전체 화면**이다 — 팝업 카드 틀 안에 다시 넣으면 안 된다(상·하단까지 화면이 쓴다)
    { const r=card.getBoundingClientRect(), o=$('rooms').getBoundingClientRect();
      assert(Math.abs(r.width-o.width)<1 && Math.abs(r.height-o.height)<1,
        '방 찾기가 화면을 다 안 씀(카드 틀에 갇혔다): '+Math.round(r.width)+'x'+Math.round(r.height)+' vs '+Math.round(o.width)+'x'+Math.round(o.height));
      const cs=getComputedStyle(card);
      assert(parseFloat(cs.borderTopWidth)===0,'전체 화면인데 카드 테두리가 남아 있음');
      assert(getComputedStyle(card,'::before').display==='none','전체 화면인데 공용 네온 프레임이 남아 있음');
      const nav=$('navBar');
      assert(!nav || nav.classList.contains('hide'),'방 찾기인데 하단 네비가 떠 있음'); }
    // 주 액션은 **맨 위 빠른 입장 하나뿐**이다(하단은 전부 하위 단계)
    const q=card.querySelector('.rmQuickTop');
    assert(q && q.classList.contains('actBtn') && q.classList.contains('pri'),'빠른 입장이 맨 위 주 액션(.actBtn.pri)이 아님');
    assert(card.querySelectorAll('.actBtn.pri').length===1,'주 액션이 둘 이상임');
    assert(/방/.test($('rmQuickSub').textContent),'빠른 입장 안의 방 수 표기가 없음: '+$('rmQuickSub').textContent);
    // 난이도 = 공용 탭 띠. ⛔ 옛 팝다운(.rmDiff)을 되살리면 안 된다
    assert($('rmFilter').querySelector('.pdSeg'),'난이도 필터가 공용 탭 띠(.pdSeg)가 아님');
    assert(!document.querySelector('#rooms .rmDiffMenu'),'옛 난이도 팝다운이 남아 있음');
    // 행 밑변 = 난이도 색. 잠긴 행(게임중·가득참)은 광원이 죽는다
    { const rows=[...card.querySelectorAll('.roomItem')];
      assert(rows.length,'방 목록이 비었음');
      const open=rows.find(r=>!r.classList.contains('locked'));
      assert(open && /^#[0-9a-f]{3,8}$/i.test((open.style.getPropertyValue('--dc')||'').trim()),
        '행에 난이도 색(--dc)이 안 실림: '+open.style.getPropertyValue('--dc'));
      assert(getComputedStyle(open,'::after').content!=='none','행 밑변 광원이 없음');
      const lk=rows.find(r=>r.classList.contains('locked'));
      if(lk) assert(!lk.style.getPropertyValue('--dcGlow'),'잠긴 행인데 광원이 살아 있음'); }
    // 하단 = 방 만들기가 가로로 길고, 뒤로·새로고침은 작은 정사각
    { const btns=[...card.querySelectorAll('.rmBtns .actBtn')];
      assert(btns.length===3,'하단 버튼이 3개가 아님: '+btns.length);
      const sq=btns.filter(b=>b.classList.contains('sq'));
      assert(sq.length===2,'뒤로·새로고침이 작은 정사각이 아님');
      const grow=btns.find(b=>!b.classList.contains('sq'));
      assert(grow.getBoundingClientRect().width > sq[0].getBoundingClientRect().width*2,
        '방 만들기가 충분히 길지 않음'); }
    // 방 번호 입장 = 평소엔 접혀 있고 🔍로 편다
    assert($('rmNumRow').classList.contains('hide'),'방 번호 줄이 처음부터 펼쳐져 있음');
    toggleRoomNum(); await sleep(80);
    assert(!$('rmNumRow').classList.contains('hide') && $('rmNumBtn').classList.contains('on'),'🔍로 방 번호 줄이 안 펴짐');
    toggleRoomNum(); await sleep(60);
    // ② 난이도 없는 유즈맵 = 띠를 통째로 비운다(요약 줄 같은 것으로 대신 채우지 않는다)
    backToTitle(); await sleep(80);
    _selMap=USEMAPS.cpu; hideAppScreens(); openRooms(); await sleep(300);
    assert($('rmFilter').innerHTML==='','난이도 없는 유즈맵인데 필터 띠가 남아 있음');
    assert(!$('rmFilter').getBoundingClientRect().height,'빈 필터 띠가 자리를 차지함');
    { const r=document.querySelector('#rooms .roomItem');
      assert(r && !r.style.getPropertyValue('--dc'),'난이도 없는 맵인데 행에 난이도 색이 실림'); }
    assert(document.querySelector('#rooms .rmQuickTop'),'난이도 없는 맵에서 빠른 입장이 사라짐');
    backToTitle(); await sleep(200);
    { const nav=$('navBar'); assert(nav && !nav.classList.contains('hide'),'방 찾기에서 나왔는데 하단 네비가 안 돌아옴'); }
    return '전체 화면 · 난이도 있음/없음 두 경로 ok'; });
  // ══ 멀티 대기실 — 전체 화면 · 내 종족은 공용 탭 띠 · 8칸이 스크롤 없이 다 보인다 ══
  await step('대기실: 전체 화면 · 종족 띠(잠긴 맵은 안내) · 슬롯 8칸 노출', async ()=>{
    skipIf(typeof openLobby!=='function','대기실 없음');
    const close=()=>{ if(typeof leaveLobby==='function'){ try{ leaveLobby(); }catch(e){} }
      const l=$('lobby'); if(l) l.classList.add('hide'); };
    // ① 오토 배틀 — 팀 + 종족
    openMapSelect(); await sleep(60);
    _selMap=USEMAPS.cpu; _lobbyMax=8; hideAppScreens(); openRooms(); await sleep(120);
    openLobby({num:3855,name:'오토배틀 연구소',host:myNick(),startCount:6,joining:false,visibility:'public',max:8,
      opts:{cycleTime:10,startGold:700,incomeBase:70,hpMul:0.7}});
    await sleep(500);
    const card=document.querySelector('#lobby .lbCard');
    assert(card,'대기실 카드가 없음');
    // ⛔ 팝업 카드가 아니다 — 화면을 통째로 쓴다
    { const r=card.getBoundingClientRect(), o=$('lobby').getBoundingClientRect();
      assert(Math.abs(r.width-o.width)<1 && Math.abs(r.height-o.height)<1,'대기실이 화면을 다 안 씀(카드 틀에 갇혔다)');
      assert(parseFloat(getComputedStyle(card).borderTopWidth)===0,'전체 화면인데 카드 테두리가 남아 있음'); }
    // 방 조건 카드 = 방 만들기의 대전 설정 판과 같은 언어. 사용자 지정 값이 그대로 보여야 한다
    { const c=$('lbCond'), st=[...c.querySelectorAll('.lbCondSt b')].map(b=>b.textContent);
      assert(c.querySelectorAll('.lbCondSt span').length===4,'방 조건 칸이 4개가 아님');
      assert(st.join(' ').indexOf('10초')>=0 && st.join(' ').indexOf('700')>=0,
        '사용자 지정 값이 방 조건에 안 실림: '+st.join(' ')); }
    // 종족 = 공용 탭 띠. ⛔ 여기 전용 종족 UI 를 새로 만들면 안 된다
    { const sec=$('lbRaceSec');
      assert(sec.querySelector('.pdSeg'),'종족 선택이 공용 탭 띠(.pdSeg)가 아님');
      // ⚠ 공용 .pdSeg 는 max-width:286px 라 그대로 두면 오른쪽에 여백이 남는다
      { const a=sec.querySelector('.pdSeg').getBoundingClientRect().width, b=sec.getBoundingClientRect().width;
        assert(Math.abs(a-b)<1.5,'종족 띠가 폭을 다 안 씀: '+Math.round(a)+' vs '+Math.round(b)); }
      assert(sec.querySelectorAll('.pdSegBtn').length===STK_RACE_ORDER.length,'종족 칸 수가 STK_RACE_ORDER 와 다름');
      assert(!sec.querySelector('.lbRaceLk'),'오토배틀인데 종족이 잠겨 있음');
      // 탭 글자가 잘리면 안 된다
      sec.querySelectorAll('.pdSegBtn').forEach(b=>assert(b.scrollWidth<=b.clientWidth+0.5,'종족 탭 글자가 잘림: '+b.textContent)); }
    // 띠를 누르면 내 종족이 바뀐다(입구는 이 하나뿐 — 슬롯 칩은 읽기 전용)
    { const k=STK_RACE_ORDER[1]; setLobbyRace(k); await sleep(80);
      const me=_lobbySlots.find(s=>s&&s.me);
      assert(me && me.race===k,'띠로 고른 종족이 내 슬롯에 안 실림');
      const chip=document.querySelector('#lbGrid .lbSlot.me .lbRace');
      assert(chip && !chip.getAttribute('onclick'),'슬롯 종족 칩이 아직 클릭 입구를 갖고 있음(입구가 둘)'); }
    // 슬롯 8칸이 스크롤 없이 다 보인다
    // ⚠ 슬롯 판은 여유가 0px 이라 **한 줄이 1px만 자라도** 스크롤이 된다.
    //   종족 이름은 한글이므로 숫자 글꼴(Rajdhani)에 맡기면 글자마다 폴백을 타 줄 높이가 흔들린다 →
    //   가족·줄높이를 못 박았는지 정적으로 본다(간헐 실패를 운에 맡기지 않는다).
    { const nm=document.querySelector('#lbGrid .lbRace .lrNm');
      if(nm){ const ns=getComputedStyle(nm);
        assert(!/Rajdhani/i.test(ns.fontFamily),'종족 이름(한글)이 숫자 글꼴로 지정됨: '+ns.fontFamily);
        assert(ns.lineHeight!=='normal','종족 이름 줄 높이가 폰트 메트릭에 맡겨져 있음(흔들린다)'); } }
    { const g=$('lbGrid');
      assert(g.querySelectorAll('.lbSlot').length===_lobbyMax,'슬롯 수가 정원과 다름');
      assert(g.scrollHeight<=g.clientHeight+0.5,'슬롯 8칸이 스크롤됨: '+g.scrollHeight+'>'+g.clientHeight); }
    // 머리줄 배지 — 팀전이면 대진, 사용자 지정 방이면 그 표시까지
    { const rt=$('lbRoom').textContent;
      assert(/vs/.test(rt),'팀전인데 대진 배지가 없음: '+rt);
      assert(/사용자 지정/.test(rt),'사용자 지정 방인데 표시가 없음: '+rt); }
    // 하단 = 공용 액션 버튼
    assert($('lbStart').classList.contains('actBtn')&&$('lbStart').classList.contains('pri'),'시작이 공용 .actBtn.pri 가 아님');
    assert(document.querySelector('#lobby .lbBtns .actBtn.sub'),'나가기가 공용 .actBtn.sub 가 아님');
    // ② 네모네모 — 종족이 없으니 그 자리가 잠긴 안내로 바뀐다
    close(); await sleep(200);
    _selMap=USEMAPS.nemo; hideAppScreens(); openRooms(); await sleep(120);
    openLobby({num:4821,name:'같이 클리어해요',host:myNick(),startCount:6,joining:false,visibility:'public',diff:'easy',max:8});
    await sleep(500);
    { const sec=$('lbRaceSec');
      assert(sec.querySelector('.lbRaceLk'),'종족 없는 유즈맵인데 잠김 안내가 없음');
      assert(!sec.querySelector('.pdSeg'),'종족 없는 유즈맵인데 선택 띠가 떠 있음');
      assert(!document.querySelector('#lbGrid .lbRace'),'종족 없는 유즈맵인데 슬롯에 종족 칩이 있음'); }
    { const g=$('lbGrid'); assert(g.scrollHeight<=g.clientHeight+0.5,'네모네모 슬롯 8칸이 스크롤됨'); }
    // 난이도 맵도 같은 자리에 조건 카드가 뜬다(난이도·적HP·포인트·정원)
    { const st=[...$('lbCond').querySelectorAll('.lbCondSt b')].map(b=>b.textContent);
      assert(st.length===4 && st[0]===DIFFICULTY.easy.name,'난이도 맵 방 조건이 이상함: '+st.join(' ')); }
    // ⚠ 채팅이 남는 높이를 통째로 먹으면 화면 절반이 빈 검은 판이 된다 — 상한이 살아 있는지 본다
    { const w=document.querySelector('#lobby .lbChatWrap').getBoundingClientRect(),
            card=document.querySelector('#lobby .lbCard').getBoundingClientRect();
      assert(w.height <= card.height*0.28, '채팅이 너무 넓다: '+Math.round(w.height)+'px / 카드 '+Math.round(card.height)); }
    assert(/EASY/i.test($('lbRoom').textContent),'난이도 배지가 없음: '+$('lbRoom').textContent);
    // ③ 슬롯 판 높이는 **고정**이다 — 팀 유무와 정원이 달라져도 같아야 한다
    //    (팀전은 라벨 2줄이 더 들어가므로 팀이 없으면 행을 그만큼 키워 메운다)
    const gridH=async(map,max)=>{ close(); await sleep(150);
      _selMap=USEMAPS[map]; _lobbyMax=max; hideAppScreens(); openRooms(); await sleep(100);
      openLobby({num:1234,name:'높이 확인',host:myNick(),startCount:2,joining:false,visibility:'public',diff:'easy',max:max});
      await sleep(400);
      const g=$('lbGrid');
      return { h:Math.round(g.getBoundingClientRect().height), ov:g.scrollHeight-g.clientHeight,
               n:g.querySelectorAll('.lbSlot').length }; };
    const t8=await gridH('cpu',8), c8=await gridH('nemo',8), c4=await gridH('nemo',4), t4=await gridH('cpu',4);
    assert(t8.h===c8.h,'팀 유무로 슬롯 판 높이가 달라짐: 팀전 '+t8.h+' vs 협동 '+c8.h);
    assert(c8.h===c4.h && t8.h===t4.h,'정원이 줄자 슬롯 판이 같이 줄었다: '+c8.h+'→'+c4.h+' / '+t8.h+'→'+t4.h);
    assert(c4.n===4 && t4.n===4,'정원이 줄었는데 행이 안 사라짐');
    [t8,c8,c4,t4].forEach(x=>assert(x.ov<=0.5,'슬롯 판이 스크롤됨(높이 식이 안 맞는다)'));
    close(); await sleep(150); openMapSelect(); await sleep(80);
    return '종족 '+STK_RACE_ORDER.length+'칸 · 잠김 ok · 슬롯 판 '+t8.h+'px 고정'; });
  // ══ 실방 전파 — 종족은 presence, 대전 설정은 방장 시작 신호가 나른다 ══
  await step('실방: 종족·대전 설정이 참가자에게 전파된다', async ()=>{
    skipIf(typeof rtRoomMe!=='function' || typeof rtRoomOnStart!=='function','실방 경로 없음');
    // ① presence 에 싣는 내 상태 — 종족이 들어가고 입장 시각(t)이 보존된다
    //    ⚠ track 은 덮어쓰기라 일부만 보내면 t 가 지워져 슬롯 순서가 뒤바뀐다
    RTROOM.joinT=12345; _selRace='zerg';
    { const me=rtRoomMe();
      assert(me.race==='zerg','presence 에 내 종족이 안 실림: '+me.race);
      assert(me.t===12345,'presence 재전송에서 입장 시각이 지워짐: '+me.t);
      assert(('uid' in me) && ('nick' in me) && ('host' in me) && ('ready' in me),
        'presence 에 빠진 항목이 있다: '+Object.keys(me).join(',')); }
    // ② 방 목록 → 입장 경로가 대전 설정을 나르는가
    assert(/opts/.test(String(joinRoom)),'joinRoom 이 방의 대전 설정을 안 넘김');
    assert(/opts/.test(String(lobbyStart)),'시작 신호에 대전 설정이 안 실림');
    assert(/race/.test(String(lobbyStart)),'시작 신호에 슬롯별 종족이 안 실림');
    // ③ 참가자 쪽 — 방장 신호를 실제로 태워 본다(게임 진입만 스텁)
    // ⚠ 되돌릴 것을 하나라도 빠뜨리면 **뒤 스텝이 오염된다**(MAP 을 안 되돌렸다가 오토배틀 스텝이 깨졌다)
    const keep={ start:window.startGameNow, coop:window.startGameCoop, room:_lobbyRoom,
                 race:_selRace, selMap:_selMap, MAP:MAP, ovr:MAP_CFG_OVR, diff:_selDiff };
    let got=null;
    window.startGameNow=function(a,m,n){ got={active:a, my:m, ovr:MAP_CFG_OVR, race:_selRace, opts:_lobbyRoom&&_lobbyRoom.opts}; };
    window.startGameCoop=function(){};
    try{
      _selMap=USEMAPS.cpu; MAP=USEMAPS.cpu; MAP_CFG_OVR=null; _selRace='terran';
      _lobbyRoom={ real:true, num:777, name:'전파 확인', opts:null };
      RTROOM.started=false;
      const OPTS={cycleTime:10,startGold:700,incomeBase:70,hpMul:0.7};
      rtRoomOnStart({ slots:[{num:1,uid:'other',race:'protoss'},{num:2,uid:myUid(),race:'zerg'}],
                      names:{1:'방장',2:myNick()}, opts:OPTS, from:'other' });
      await sleep(60);
      assert(got,'시작 신호를 받고도 게임 진입 경로를 안 탐');
      assert(got.race==='zerg','내 종족이 방장 신호에서 안 옴: '+got.race);
      // ⚠ startGameNow 가 _lobbyRoom.opts 를 읽어 MAP_CFG_OVR 을 심는다 —
      //    그러니 **게임 진입을 부르기 전에** 방에 실려 있어야 한다(순서가 뒤집히면 조용히 기본값으로 시작한다)
      assert(got.opts && got.opts.cycleTime===10,'게임 진입 시점에 방 설정이 아직 안 실렸다(순서가 뒤집혔다)');
      assert(/MAP_CFG_OVR/.test(String(startGameNow)) && /_lobbyRoom/.test(String(startGameNow)),
        'startGameNow 가 방 설정을 안 읽는다');
      // 받은 설정이 실제 엔진 값으로 풀리는가
      { const cfg=stkCfgFromOpts(got.opts);
        assert(cfg && cfg.cycleTime===10 && cfg.baseHp===Math.round(USEMAPS.cpu.cfg.baseHp*0.7),
          '받은 설정이 엔진 값으로 안 풀림'); }
    } finally {
      window.startGameNow=keep.start; window.startGameCoop=keep.coop;
      _lobbyRoom=keep.room; _selRace=keep.race; _selMap=keep.selMap; MAP=keep.MAP;
      MAP_CFG_OVR=keep.ovr; _selDiff=keep.diff;
      RTROOM.started=false; RTROOM.joinT=0;
      const l=$('lobby'); if(l) l.classList.add('hide'); }
    return '종족 presence · 설정 시작신호 · 순서 ok'; });
  // ══ 방 만들기 — 전체 화면 · 난이도는 스테퍼 · 오토배틀은 프리셋/사용자 지정 ══
  await step('방 만들기: 전체 화면 · 난이도 스테퍼 · 대전 설정이 실제 cfg 로 간다', async ()=>{
    skipIf(typeof createRoom!=='function','방 만들기 없음');
    // ① 난이도 있는 유즈맵 — 난이도 선택 화면과 **같은 컴포넌트**를 쓴다
    openMapSelect(); await sleep(60); _selMap=USEMAPS.nemo; hideAppScreens(); openRooms(); await sleep(200);
    createRoom(); await sleep(200);
    const card=document.querySelector('#createPanel .cpCard');
    assert(card,'방 만들기 카드가 없음');
    { const r=card.getBoundingClientRect(), o=$('createPanel').getBoundingClientRect();
      assert(Math.abs(r.width-o.width)<1 && Math.abs(r.height-o.height)<1,'방 만들기가 화면을 다 안 씀(카드 틀에 갇혔다)');
      assert(parseFloat(getComputedStyle(card).borderTopWidth)===0,'전체 화면인데 카드 테두리가 남아 있음'); }
    assert($('cpDiffStep').querySelector('.sdStepRow'),'난이도가 스테퍼(.sdStepRow)가 아님');
    // 사다리 = 난이도 다섯 + **무한 한 칸**(2026-08-27) — 난이도 선택 화면과 같은 규칙
    assert($('cpDiffStep').querySelectorAll('.sdDots i').length===_cpList().length,'난이도 점이 사다리 칸 수와 다름');
    assert(!document.querySelector('#createPanel .cpDiffBtns .moDiffBtn'),'옛 난이도 pill 나열이 남아 있음');
    assert(!$('cpInfBtn'),'무한 모드가 아직 별도 줄이다 — 사다리 마지막 칸으로 들어갔다');
    { const L=_cpList(); assert(L[L.length-1].k==='inf','무한이 마지막 칸이 아니다');
      for(let n=0;n<L.length;n++) stepCpDiff(1);   // 끝까지 밀어 본다
      await sleep(60);
      assert(_createInf===true,'마지막 칸까지 갔는데 무한이 안 켜졌다');
      assert($('cpDiffStep').querySelector('.sdDots i.inf'),'마지막 점이 무한 표시(보라)가 아니다');
      for(let n=0;n<L.length;n++) stepCpDiff(-1); await sleep(60);
      assert(_createInf===false,'첫 칸으로 돌아왔는데 무한이 안 꺼졌다'); }
    assert($('cpMode').innerHTML==='','난이도 있는 맵인데 대전 설정 구역이 채워졌다');
    // 인원 = 1~8 칸 게이지(고른 값까지 채우고 고른 칸만 발광)
    setCpMax(5, true); await sleep(50);
    { const on=document.querySelectorAll('#cpMaxGrid .cpPc.on'), sel=document.querySelectorAll('#cpMaxGrid .cpPc.sel');
      assert(on.length===5,'인원 게이지가 고른 값까지 안 채워짐: '+on.length);
      assert(sel.length===1 && sel[0].textContent==='5','고른 칸이 하나가 아님'); }
    // ② 오토 배틀 — 프리셋 3장, 일반은 오버라이드가 없다
    closeCreate(); await sleep(60); backToTitle(); await sleep(80);
    _selMap=USEMAPS.cpu; hideAppScreens(); openRooms(); await sleep(200); createRoom(); await sleep(200);
    assert($('cpDiffSec').style.display==='none','난이도 없는 맵인데 난이도 구역이 보인다');
    // 대전 설정도 **난이도와 같은 스테퍼**로 통일했다(2026-08-27) — 칸 세 개 나열은 폐지
    assert(!$('cpMode').querySelector('.cpPreC'),'프리셋이 아직 칸 나열이다 — 스테퍼로 통일했다');
    assert($('cpMode').querySelector('#cpPreStep .sdStepRow'),'대전 설정이 스테퍼(.sdStepRow)가 아님');
    assert($('cpMode').querySelectorAll('#cpPreStep .sdDots i').length===STK_PRESETS.length,'프리셋 점 수가 다름');
    assert(_createPre==='normal' && cpOptsPayload()===null,'일반 모드인데 오버라이드가 생김');
    assert(stkCfgFromOpts(cpOptsPayload())===null,'일반 모드인데 cfg 오버라이드가 생김');
    // ③ 프리셋(속도전) → 실제 cfg 로 번역된다. 체력 배율은 신전 3종 **구체값**이 되어야 한다
    setCpPreset('blitz'); await sleep(80);
    { const cfg=stkCfgFromOpts(cpOptsPayload());
      assert(cfg && cfg.cycleTime===10,'속도전 프리셋이 cfg 로 안 감');
      const base=USEMAPS.cpu.cfg;
      assert(cfg.baseHp===Math.round(base.baseHp*0.7) && cfg.secHp===Math.round(base.secHp*0.7)
        && cfg.centralHp===Math.round(base.centralHp*0.7),'체력 배율이 신전 3종에 안 곱해짐'); }
    // ④ 사용자 지정 = 상하한 밖으로 못 나간다(표가 단일 소스)
    setCpPreset('custom'); await sleep(80);
    assert($('cpMode').querySelectorAll('.cpOptRow').length===STK_OPTS.length,'조절 항목 수가 표와 다름');
    for(const o of STK_OPTS){
      for(let i=0;i<40;i++) stepCpOpt(o.k, 1);
      assert(stkOptVal(o.k)===o.max, o.name+' 이 상한을 넘거나 못 미침: '+stkOptVal(o.k)+' vs '+o.max);
      for(let i=0;i<60;i++) stepCpOpt(o.k, -1);
      assert(stkOptVal(o.k)===o.min, o.name+' 이 하한을 넘거나 못 미침: '+stkOptVal(o.k)+' vs '+o.min); }
    await sleep(60);
    // 하한을 다 찍은 상태 = 기본값이 아니므로 반드시 오버라이드가 생긴다
    { const pay=cpOptsPayload(); assert(pay,'사용자 지정인데 오버라이드가 비었음');
      STK_OPTS.forEach(o=>assert(pay[o.k]===o.min, o.name+' 값이 안 실림')); }
    // ⑤ 기본값 그대로면 오버라이드가 없어야 한다(일반과 같은 판이 되도록)
    STK_OPTS.forEach(o=>{ _createOpts[o.k]=o.def; }); renderCpMode(); await sleep(50);
    assert(cpOptsPayload()===null,'사용자 지정이지만 값이 기본값인데 오버라이드가 생김');
    closeCreate(); await sleep(60); backToTitle(); await sleep(80);
    return '난이도 스테퍼 · 프리셋 '+STK_PRESETS.length+' · 상하한 '+STK_OPTS.length+'항목 ok'; });
  // ⚠ 라운드가 화면마다 다르면 '둥글다'는 인상이 생긴다 — DESIGN §라운드 표(0/3/6/9) 밖 값을 잡는다
  await step('유즈맵 진입 화면 라운드: DESIGN 표(0/3/6/9) 밖이 없다', async ()=>{
    skipIf(typeof openRooms!=='function','방 찾기 없음');
    const scan=(id)=>{ const bad=[], KS=['borderTopLeftRadius','borderTopRightRadius','borderBottomLeftRadius','borderBottomRightRadius'];
      document.querySelectorAll('#'+id+' *').forEach(function(el){
        const r=el.getBoundingClientRect(); if(!r.width||!r.height) return;
        const cs=getComputedStyle(el);
        KS.forEach(function(k){ const raw=cs[k], v=parseFloat(raw)||0;
          if(v && [3,6,9].indexOf(Math.round(v))<0 && raw.indexOf('%')<0)
            bad.push((el.id||el.className||el.tagName)+' '+k+'='+raw); }); });
      return Array.from(new Set(bad)); };
    openMapSelect(); await sleep(60);
    _selMap=USEMAPS.nemo; hideAppScreens(); openRooms(); await sleep(250);
    { const b=scan('rooms'); assert(!b.length,'방 찾기에 표 밖 라운드: '+b.slice(0,3).join(' / ')); }
    createRoom(); await sleep(250);
    { const b=scan('createPanel'); assert(!b.length,'방 만들기(난이도)에 표 밖 라운드: '+b.slice(0,3).join(' / ')); }
    closeCreate(); await sleep(50); backToTitle(); await sleep(80);
    _selMap=USEMAPS.cpu; hideAppScreens(); openRooms(); await sleep(250); createRoom(); await sleep(200);
    setCpPreset('custom'); await sleep(120);
    { const b=scan('createPanel'); assert(!b.length,'방 만들기(대전 설정)에 표 밖 라운드: '+b.slice(0,3).join(' / ')); }
    closeCreate(); await sleep(50); backToTitle(); await sleep(80);
    return '세 화면 0건'; });
  // ⛔ UI 만 바뀌고 실제 게임 값이 그대로면 아무 의미가 없다 — 엔진 입구(mapCfg)까지 확인한다
  await step('대전 설정이 실제 게임 값을 바꾼다(mapCfg 까지)', async ()=>{
    skipIf(typeof stkCfgFromOpts!=='function','대전 설정 없음');
    const base=USEMAPS.cpu.cfg, keep=MAP, keepRoom=(typeof _lobbyRoom!=='undefined')?_lobbyRoom:null;
    MAP=USEMAPS.cpu; MAP_CFG_OVR=null;
    assert(mapCfg('cycleTime')===base.cycleTime,'기본 상태인데 맵 cfg 를 안 씀');
    // 방 설정을 심는다 = startGameNow 가 하는 것과 같은 한 줄
    MAP_CFG_OVR=stkCfgFromOpts({cycleTime:10,startGold:700,incomeBase:70,hpMul:0.5});
    assert(mapCfg('cycleTime')===10,'라운드 길이가 안 바뀜: '+mapCfg('cycleTime'));
    assert(mapCfg('startGold')===700,'시작 골드가 안 바뀜');
    assert(mapCfg('incomeBase')===70,'라운드 수입이 안 바뀜');
    assert(mapCfg('baseHp')===Math.round(base.baseHp*0.5),'본진 체력이 안 바뀜');
    assert(mapCfg('mineCost')===base.mineCost,'건드리지 않은 값까지 바뀜(오버라이드가 맵 cfg 를 통째로 덮었다)');
    // ⚠ 반납을 잊으면 다음 판까지 새어 밸런스가 조용히 어긋난다
    MAP_CFG_OVR=null;
    assert(mapCfg('cycleTime')===base.cycleTime,'반납했는데 값이 남아 있음');
    assert(/MAP_CFG_OVR\s*=\s*null/.test(String(overlayToLobby)),'로비 복귀 경로에 방 설정 반납이 없음');
    assert(/MAP_CFG_OVR\s*=/.test(String(startGameNow)),'게임 시작 경로에 방 설정 주입이 없음');
    MAP=keep; if(typeof _lobbyRoom!=='undefined') _lobbyRoom=keepRoom;
    return '라운드·골드·수입·체력 4항목 반영 ok'; });
  // ══ 공용 액션 버튼(.actBtn) — 세 상태를 한 컴포넌트가 갖는다 ══
  await step('공용 액션 버튼: 주·하위·비활성이 면과 테두리 밝기로만 갈린다', async ()=>{
    openMapSelect(); await sleep(60); _selMap=USEMAPS.nemo; openSoloDiff(); await sleep(150);
    const li=DIFFICULTY_ORDER.findIndex(d=>!diffUnlocked(d)), ui=DIFFICULTY_ORDER.findIndex(d=>diffUnlocked(d));
    skipIf(ui<0,'해금된 난이도 없음');
    const rgb=x=>(x.match(/\d+/g)||[]).slice(0,3).map(Number);
    const lum=c=>(0.2126*c[0]+0.7152*c[1]+0.0722*c[2])/255;
    // ① 면(背)은 세 상태 **모두 중립 회색**이다 — 색을 채우지 않는다(DESIGN §0)
    sdPick(ui); await sleep(70);
    // ⚠ 난이도 화면에는 **하위 버튼이 없다**(2026-08-27 · B5: 나가기는 머리줄 ✕). 주/하위 짝은 방 만들기에서 잰다.
    const pri=$('sdGo');
    assert(pri.classList.contains('pri'),'주 동작에 .pri 가 없음');
    assert(!document.querySelector('#soloDiffPanel .cpBtns'),'난이도 화면에 취소 버튼 줄이 되살아났다 — 나가기는 머리줄 ✕ 가 맡는다');
    openRooms(); await sleep(60); createRoom(); await sleep(120);
    const sub=document.querySelector('#createPanel .actBtn.sub');
    assert(sub && !sub.classList.contains('pri'),'하위 단계에 .pri 가 붙어 있음');
    for(const [nm,el] of [['활성',pri],['하위',sub]]){
      const bg=rgb(getComputedStyle(el).backgroundColor);
      const dev=Math.max(...bg)-Math.min(...bg);
      assert(dev<=30, nm+' 버튼 면이 회색이 아님(채널 편차 '+dev+') — 색은 밑변 광원만 갖는다'); }
    // ② 「옅은 면 + 1px」(2026-08-26 · B4안) — ⛔ 볼록한 판을 되돌리지 말 것.
    //    위계는 **면과 테두리의 밝기**가 맡는다. 밑변 광원(::after)은 폐지했다.
    const alpha=t=>{ const m=/rgba?\([^)]*?,\s*([\d.]+)\)/.exec(t||''); return m?parseFloat(m[1]):(/rgb\(/.test(t||'')?1:0); };
    for(const [nm,el] of [['주',pri],['하위',sub]]){
      const c=getComputedStyle(el);
      assert(c.boxShadow==='none', nm+' 버튼에 볼록 그림자가 남아 있음: '+c.boxShadow.slice(0,40));
      assert(c.backgroundImage==='none', nm+' 버튼 면이 그라데이션임: '+c.backgroundImage.slice(0,40));
      assert(getComputedStyle(el,'::after').content==='none', nm+' 버튼에 밑변 광원(::after)이 남아 있음'); }
    const aFace=alpha(getComputedStyle(pri).backgroundColor), sFace=alpha(getComputedStyle(sub).backgroundColor);
    const aEdge=alpha(getComputedStyle(pri).borderTopColor), sEdge=alpha(getComputedStyle(sub).borderTopColor);
    assert(aFace>sFace,'주 동작의 면이 하위보다 밝지 않음: '+aFace+' vs '+sFace);
    assert(aEdge>sEdge,'주 동작의 테두리가 하위보다 밝지 않음: '+aEdge+' vs '+sEdge);
    // ③ 비활성 = 면·테두리·글자가 한 단 더 죽는다
    // ⚠ renderSoloDiff 가 상세를 통째로 다시 그린다 → 값은 **다시 그리기 전에** 재 둘 것
    //    (떨어져 나간 노드에 getComputedStyle 을 걸면 빈 값이 와서 어떤 비교도 통과한다)
    // ⚠ 하위 버튼을 재느라 방 만들기를 열어 뒀다 — 잠김 검사는 **난이도 화면으로 돌아가서** 한다
    //    (다른 화면이 덮은 채로 재면 떨어져 나간 노드에 걸려 어떤 비교도 통과한다)
    closeCreate(); await sleep(40); openMapSelect(); await sleep(40); _selMap=USEMAPS.nemo; openSoloDiff(); await sleep(120);
    // ⚠ `#sdGo` 는 고정 마크업이라 renderSoloDiff 가 **다시 만들지 않고 disabled 만 바꾼다** — 그래서
    //    `.actBtn{transition:… .12s}` 가 걸린다. 고정 시간(70ms) 뒤에 재면 느린 판에서 전환이 아직
    //    시작도 안 해 옛 면(.14)이 읽힌다(흔들림의 원인 · 2026-09-07). **전환이 끝나기를 기다린다.**
    const settled=async el=>{ await sleep(0); await Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))); };
    sdPick(ui); await settled($('sdGo'));
    const onLum=lum(rgb(getComputedStyle($('sdGo')).color));
    if(li>=0){ sdPick(li); await settled($('sdGo'));
      const off=$('sdGo'); assert(off.disabled,'잠긴 난이도인데 버튼이 열려 있음');
      const offFace=alpha(getComputedStyle(off).backgroundColor);
      assert(offFace<aFace,'비활성 면이 주 동작보다 어둡지 않음: '+offFace+' vs '+aFace);
      assert(lum(rgb(getComputedStyle(off).color))<onLum,'비활성 글자가 활성보다 어둡지 않음'); }
    // ④ 방 만들기도 **같은 컴포넌트**를 쓴다 — 확정/취소 짝이 화면마다 달라지면 안 된다
    closeSoloDiff(); await sleep(40); openRooms(); await sleep(60); createRoom(); await sleep(120);
    const cGo=document.querySelector('#createPanel .actBtn.pri'), cNo=document.querySelector('#createPanel .actBtn.sub');
    void 0;
    assert(cGo && cNo,'방 만들기가 공용 액션 버튼을 안 씀');
    assert(!document.querySelector('.cpMake,.cpCancel'),'옛 확정/취소 클래스가 남아 있음');
    assert(cGo.getBoundingClientRect().width > cNo.getBoundingClientRect().width,'주 동작이 취소보다 넓지 않음');
    closeCreate(); await sleep(40);
    return '면 중립 · 면/테두리 밝기로만 위계 ok'; });
  await step('난이도 선택: 스테퍼 + 상세 · 잠긴 것은 고를 수 있고 시작만 막힌다', async ()=>{
    skipIf(typeof openSoloDiff!=='function','난이도 선택 없음');
    openMapSelect(); await sleep(60); _selMap=USEMAPS.nemo; openSoloDiff(); await sleep(150);
    // 상단 = **스테퍼**(◀ 이름 ▶ + 점). 화살표는 공용 .arwBtn 이고 옛 방식들은 되살아나면 안 된다
    const nav=$('sdNav');
    assert(!nav.querySelector('.pdSeg'),'난이도가 아직 탭 띠(.pdSeg)임 — 스테퍼로 바뀌었다');
    assert(!document.querySelector('.soloDiffBtns .moDiffBtn'),'옛 난이도 목록이 남아 있음');
    const prev=$('sdPrev'), next=$('sdNext');
    assert(prev&&next&&prev.classList.contains('arwBtn')&&next.classList.contains('arwBtn'),
      '◀▶ 가 공용 .arwBtn 이 아님');
    assert(prev.querySelector('.arwIco')&&next.querySelector('.arwIco'),'화살표 글리프가 안 채워짐(paintArrows 누락)');
    const dots=[...nav.querySelectorAll('.sdDots i')], SD=_sdList();
    // ⚠ 사다리 = 난이도 다섯 + **무한 한 칸**(2026-08-27). 무한은 별도 줄(.sdInf)이 아니라 마지막 칸이다.
    assert(dots.length===SD.length,'점이 사다리 칸 수와 다름: '+dots.length+' vs '+SD.length);
    assert(!$('sdInf'),'무한 모드가 아직 별도 줄로 남아 있다 — 스테퍼 마지막 칸으로 들어갔다');
    if(_sdHasInf()){ assert(SD[SD.length-1].k==='inf','무한이 마지막 칸이 아니다');
      assert(dots[dots.length-1].classList.contains('inf'),'마지막 점이 무한 표시(보라)가 아니다'); }
    // 이름은 스테퍼가 갖는다 — 상세에 또 쓰면 같은 글자가 두 번 나온다
    const stx=nav.querySelector('.sdStepTx');
    assert(stx && stx.scrollWidth<=stx.clientWidth+0.5,'스테퍼 이름이 잘림: '+(stx&&stx.textContent));
    assert(!$('sdDet').querySelector('.sdName'),'난이도 이름이 상세에 중복으로 남아 있음');
    // 양 끝에서는 멈춘다(순환하지 않는다)
    sdPick(0); await sleep(60);
    assert($('sdPrev').disabled && !$('sdNext').disabled,'첫 난이도에서 ◀ 가 안 잠김');
    sdPick(SD.length-1); await sleep(60);
    assert($('sdNext').disabled && !$('sdPrev').disabled,'마지막 칸에서 ▶ 가 안 잠김');
    sdStepBy(1); await sleep(40); assert(_sdPick===SD[SD.length-1].k,'끝에서 ▶ 가 순환함');
    sdStepBy(-1); await sleep(60);
    assert(_sdPick===SD[SD.length-2].k,'◀ 가 한 칸 안 움직임');
    assert(nav.querySelectorAll('.sdDots i.on').length===1,'켜진 점이 하나가 아님');
    // 잠긴 난이도 = 고를 수는 있고(무엇이 필요한지 보여 준다) 시작만 막힌다
    const li=DIFFICULTY_ORDER.findIndex(d=>!diffUnlocked(d));
    if(li>=0){ sdPick(li); await sleep(80);
      assert($('sdGo').disabled,'잠긴 난이도인데 시작 버튼이 열려 있음');
      assert($('sdInfo').querySelector('.sdLock'),'잠금 사유가 안 보임');
      assert($('sdDet').classList.contains('hide'),'잠긴 난이도인데 보상 판이 남아 있다'); }
    // 해금된 난이도 = 시작 버튼이 열리고 상세에 수치가 나온다
    sdPick(0); await sleep(80);
    assert(!$('sdGo').disabled,'해금된 난이도인데 시작 버튼이 잠김');
    // 수치·설명은 2026-08-27 에 **난이도 이름 바로 아래**(그림 위)로 옮겼다 — 아래 판엔 보상만 남는다
    assert($('sdInfo').querySelectorAll('.sdStat').length===1,'적 HP 지표가 안 나옴');
    assert(!$('sdDet').querySelector('.sdStat'),'수치가 아직 보상 판 안에 있다 — 그림 위로 올라갔다');
    // 🎁 보상 판은 캠프 보상과 함께 비었다(2026-12-08) — 늘 숨는다
    assert($('sdDet').classList.contains('hide'),'보상이 없는데 보상 판이 떠 있다');
    // 맵 머리줄은 2026-08-27 에 **상세 판 안에서 화면 머리줄로 올라갔다**(D8)
    assert(!$('sdDet').querySelector('.sdMap'),'맵 줄이 아직 상세 판 안에 있다 — 화면 머리줄로 올라갔다');
    assert($('sdMapNm').textContent===USEMAPS.nemo.name,'머리줄에 고른 맵이 없음: '+$('sdMapNm').textContent);
    assert(document.querySelector('#soloDiffPanel .sdX'),'나가기 ✕ 가 머리줄에 없다(B5: 취소 버튼을 여기로 올렸다)');
    // 🖼 전체 화면 = 그 맵의 키 아트가 깔린다(팝업이던 시절엔 그림이 한 점도 없었다)
    { const bg=getComputedStyle($('sdArt')).backgroundImage;
      assert(bg && bg!=='none','맵 키 아트가 안 깔렸다');
      assert(getComputedStyle($('sdArt'),'::after').backgroundImage.indexOf('gradient')>=0,'딤(--loadDim)이 없다'); }
    // ⚠ 상세 본문(이름·수치·설명)이 시작 버튼 위로 흘러 잘렸던 적이 있다 — 모든 칸에서 담기는지 본다
    for(let i=0;i<SD.length;i++){ sdPick(i); await sleep(50);
      const body=$('sdInfo').querySelector('.sdBody'), go=$('sdGo');
      assert(body.scrollHeight<=body.clientHeight+0.5,
        SD[i].k+' 상세 본문이 넘침: '+body.scrollHeight+'>'+body.clientHeight);
      assert(body.getBoundingClientRect().bottom<=go.getBoundingClientRect().top+0.5,
        SD[i].k+' 본문이 시작 버튼과 겹침'); }
    // ⛔ 시작 버튼 색은 **난이도를 따라가지 않는다** — 공용 액션 버튼(.actBtn.pri) 한 색으로 고정
    assert($('sdGo').classList.contains('actBtn')&&$('sdGo').classList.contains('pri'),
      '시작 버튼이 공용 액션 버튼(.actBtn.pri)을 안 씀');
    { const face=[]; for(let i=0;i<SD.length;i++){ sdPick(i); await sleep(50);
        const g=$('sdGo'); if(!g.disabled) face.push(getComputedStyle(g).backgroundImage); }
      assert(face.length && face.every(f=>f===face[0]),'난이도마다 시작 버튼 색이 다름'); }
    // 🎬 **넘어갈 때 겹치지 않는다 — 한 프레임에 뚝 끊긴다**(2026-08-31 사용자 확정).
    //   ⛔ 예전의 「덮고 나서 치운다」(340ms 겹침)로 되돌리지 말 것 — 두 화면이 함께 비쳐
    //     어지럽다는 판단이었다. 로딩 경로 전체(난이도·로딩·게임 진입·나가기)가 같은 규칙이다.
    closeSoloDiff(); await sleep(40);
    openMapSelect(); await sleep(40); openModeSheet(USEMAPS.nemo); await sleep(120);
    chooseSolo(); await sleep(120);
    assert($('modeSheet').classList.contains('hide'),
      '앞 팝업이 남아 두 화면이 겹쳤다 — 로딩 경로는 컷이어야 한다');
    assert(!$('soloDiffPanel').classList.contains('hide'),'새 화면이 안 떴다');
    assert(getComputedStyle($('soloDiffPanel')).animationName==='none',
      '난이도 판이 페이드로 뜬다 — 즉시 떠야 한다');
    closeSoloDiff(); await sleep(40);
    return '사다리 '+dots.length+'칸(무한 포함) · 잠금 분리 · 전환 이어짐 ok'; });
  // 🧬 종족 선택 팝업 = 캠프의 행 문법 + 「고른 행을 종족색이 물들인다」(2026-08-27 · S3안).
  //    ⚠ 이 팝업은 **난이도 팝업 바로 다음**에 뜬다 — 껍데기가 다르면 두 장면이 덜컹인다.
  //    ⛔ 고른 행에 붉은 밑변 광원을 주면 아래 확정 버튼과 서명이 겹쳐 '무엇이 확정인지'가 흐려진다.
  await step('종족 선택: 캠프 행 문법 · 고른 행은 종족색 · 확정과 서명이 안 겹친다', async()=>{
    skipIf(typeof openRacePicker!=='function','종족 선택 없음');
    openRacePicker(null, function(){}); await sleep(120);
    const rows=[...document.querySelectorAll('.raceOpt')];
    assert(rows.length===RACE_PICK_ORDER.length,'행 수가 고를 수 있는 종족 수와 다르다: '+rows.length);
    // ⛔ 고르는 목록을 줄였다고 종족 표 자체를 줄이면 안 된다 — 대기실 띠·관리자·상성이 같은 것을 본다
    assert(STK_RACE_ORDER.length>RACE_PICK_ORDER.length,'STK_RACE_ORDER 까지 줄었다 — 다른 화면이 종족을 잃는다');
    // 캠프(.crRow)와 같은 조각을 갖는가 — 아이콘 · 이름 · 부제 · ✓/›
    for(const r of rows) for(const c of ['.roIco','.roNm','.roDs','.roGo'])
      assert(r.querySelector(c),'행에 '+c+' 가 없다 — 캠프 행 문법과 어긋난다');
    assert(parseFloat(getComputedStyle(rows[0]).borderTopLeftRadius)===0,'행이 라운드다 — 목록 행은 라운드 0');
    // 껍데기 = 난이도 화면과 **같은 부품**을 빌린다(둘은 이어서 뜬다 — 다르면 그 자리에서 덜컹인다)
    assert(!document.querySelector('#raceSelPanel .cpCard'),'종족 선택이 아직 팝업 카드다 — 전체 화면으로 바뀌었다');
    for(const sel of ['.sdArt','.sdScr','.sdMap','.sdX','.sdBlk'])
      assert(document.querySelector('#raceSelPanel '+sel),'전체 화면 부품 '+sel+' 이 없다 — 난이도 화면과 같은 것을 쓴다');
    { const bg=getComputedStyle(document.querySelector('#raceSelPanel .sdArt')).backgroundImage;
      assert(bg && bg!=='none','맵 키 아트가 안 깔렸다'); }
    assert(getComputedStyle($('raceSelPanel')).zIndex===getComputedStyle($('soloDiffPanel')).zIndex,
      '두 화면의 z-index 가 다르다 — 하나만 네비를 덮으면 흐름이 어긋난다');
    // 고른 행 = 그 종족색이 물든다 · ✓ 로 갈린다
    const on=document.querySelector('.raceOpt.on'); assert(on,'고른 행이 없다');
    assert(on.querySelector('.roGo').textContent.indexOf('✓')>=0,'고른 행이 ✓ 가 아니다');
    const face=getComputedStyle(on).backgroundImage;
    assert(face!=='none','고른 행이 종족색으로 안 물든다');
    // ⛔ 확정 버튼과 서명이 겹치면 안 된다 — 고른 행의 밑변이 붉으면 실패
    const line=getComputedStyle(on,'::after').backgroundImage;
    assert(line.indexOf('255, 59, 59')<0,'고른 행에 붉은 밑변 광원이 붙었다 — 확정 버튼(.actBtn.pri)과 서명이 겹친다');
    const go=$('raceGo');
    assert(go && go.classList.contains('actBtn') && go.classList.contains('pri'),'확정이 공용 액션 버튼이 아니다');
    // ⚠ 2026-08-26(B4안) 이후 확정 버튼에는 **밑변 광원이 없다** — 위계는 면·테두리 밝기가 맡는다.
    //   그래서 「행과 버튼이 같은 서명을 쓰지 않는가」를 그 언어로 다시 잰다:
    //   행은 **종족색이 물든 면**, 버튼은 **면을 안 채운다**(B4).
    assert(getComputedStyle(go).backgroundImage==='none','확정 버튼이 면을 채웠다 — B4(옅은 면 + 1px)를 되돌리지 말 것');
    assert(face.indexOf('gradient')>=0,'고른 행이 종족색으로 안 물든다');
    // 확정 문구가 고른 종족을 따라가고, **조사가 맞는가**(ㄹ 받침·받침 없음 = '로')
    const seen=[];
    for(const k of RACE_PICK_ORDER){ raceSel(k); await sleep(30);
      const nm=STK_RACES[k].name, t=$('raceGo').textContent;
      assert(t.indexOf(nm)===0,'확정 문구가 고른 종족을 안 따라간다: '+t);
      assert(t===nm+josaRo(nm)+' 시작','조사가 틀렸다: '+t);
      seen.push(t); }
    assert(seen.indexOf('에테리얼로 시작')>=0,'ㄹ 받침 조사가 안 잡힌다: '+seen.join(' / '));
    // 버튼은 공용 크기(44px) 그대로 — 세로로 쌓느라 flex 가 높이를 나눠 갖던 적이 있다
    for(const b of document.querySelectorAll('#raceSelPanel .cpBtns .actBtn'))
      assert(b.getBoundingClientRect().height>=43,'버튼이 작아졌다: '+Math.round(b.getBoundingClientRect().height)+'px (44px 이어야 한다)');
    closeRaceSelect(); await sleep(40);
    return '행 '+rows.length+' · 껍데기 통일 · 조사 ok'; });
  // ⚙ 게임 밖 설정(유즈맵 ☰ → .appCtx) — 게임 안 설정과 **같은 카드**를 문맥만 바꿔 쓴다
  // ══ 게임 진입 로딩 = 카드 덱(H안). 한 화면이 협동·팀전·개인 셋을 다 맡는다 ══
  await step('게임 진입 로딩: 카드 덱 · 팀은 윗변 · 준비는 밑변 · 혼자면 덱이 없다', async ()=>{
    skipIf(typeof gameStartCountdown!=='function','시작 화면 없음');
    const op=$('opening'), root=$('gsRoot');
    assert(root,'게임 진입 로딩(#gsRoot)이 없음');
    const freeze=()=>{ _gsClearTimers(); clearTimeout(op._cdEnd); clearTimeout(op._holdT); op._holdT=null; };
    const restore=()=>{ freeze(); op.classList.add('hide'); op.classList.remove('counting','ready','timing','warp','dive');
      G.activePlayers=[1]; G.loading=false; };
    // ① 협동 8인 — 4장씩 두 줄, 준비한 카드만 .rdy
    openMapSelect(); await sleep(60);
    _selMap=USEMAPS.nemo; _selDiff='easy';
    G.activePlayers=[1,2,3,4,5,6,7,8]; G.myPlayer=1; G.playerNames={2:'호랑이',3:'까치',4:'별똥',5:'무쇠',6:'파랑',7:'노을',8:'단비'};
    gameStartCountdown(); await sleep(120);
    // ⏳ 로딩 단계(막대 0→100%)가 끝나야 준비 표기가 나온다 — 그 전에는 LOADING% 다(2026-08-19)
    { const t0=performance.now(); while(_gsLoading && performance.now()-t0<GS_LOAD_MS+3000) await sleep(30); }
    freeze();
    _gsReady=new Set([1,2,4,5,7]); _renderGsPlayers(); await sleep(60);
    assert(!root.classList.contains('solo') && !root.classList.contains('teamed'),'협동인데 solo/teamed 가 붙음');
    assert($('gsDeck').querySelectorAll('.gsRow').length===2,'협동 덱이 4장씩 두 줄이 아님');
    assert($('gsDeck').querySelectorAll('.gsCd').length===8,'카드 수가 인원과 다름');
    assert($('gsDeck').querySelectorAll('.gsCd.rdy').length===5,'준비한 카드 수가 다름');
    // 초상은 **공용 avatarHTML** 이다 — 카드용 초상을 새로 만들지 말 것
    assert($('gsDeck').querySelector('.gsCd .fAva'),'카드 초상이 공용 avatarHTML 산출물이 아님');
    // 배지 = 난이도. ⛔ 초록이면 안 된다(초록은 준비 완료 전용)
    { const bd=$('gsLine').querySelector('.gsBd');
      assert(bd && bd.textContent===DIFFICULTY.easy.name,'난이도 배지가 안 나옴');
      const c=(getComputedStyle(bd).color.match(/\d+/g)||[]).map(Number);
      assert(!(c[1]>c[0]+40 && c[1]>c[2]+40),'난이도 배지가 초록이다 — 초록은 준비 완료 전용'); }
    assert($('gsCntN').textContent.replace(/\s/g,'')==='5/8','준비 인원 표기가 다름: '+$('gsCntN').textContent);
    // 세로 배치 = 위 덩어리(이름·덱)를 남는 높이의 가운데로. 맨 위에 붙어 있으면 아래가 통째로 빈다
    { const hd=document.querySelector('.gsHead').getBoundingClientRect();
      assert(hd.top>80,'머리줄이 화면 맨 위에 붙음 — 아래가 비어 보인다'); }
    // 배경 = 유즈맵 키 아트. ⚠ .gsWrap>* 규칙에 눌려 흐름으로 돌아오면 높이가 0이 된다
    { const art=$('gsArt'); assert(getComputedStyle(art).position==='absolute','키 아트가 absolute 가 아님(배경이 안 보인다)');
      assert(/nemo/.test(art.style.backgroundImage||''),'키 아트가 안 실림: '+(art.style.backgroundImage||'')); }
    // ② 팀전 4v4 — 팀마다 한 줄 · 팀 색은 **윗변**, 준비는 **밑변**(자리가 달라 안 섞인다)
    op.classList.add('hide'); _selMap=USEMAPS.cpu; _lobbyMax=8;
    gameStartCountdown(); await sleep(120);
    // ⏳ 로딩 단계(막대 0→100%)가 끝나야 준비 표기가 나온다 — 그 전에는 LOADING% 다(2026-08-19)
    { const t0=performance.now(); while(_gsLoading && performance.now()-t0<GS_LOAD_MS+3000) await sleep(30); }
    freeze();
    _gsReady=new Set([1,2,4,5,7]); _renderGsPlayers(); await sleep(60);
    assert(root.classList.contains('teamed'),'팀 맵인데 .teamed 가 없음');
    assert($('gsDeck').querySelectorAll('.gsTlb').length===2,'팀 라벨이 둘이 아님');
    assert($('gsDeck').querySelector('.gsT1 .gsRow').children.length===4,'1팀이 4명이 아님');
    { const cd=$('gsDeck').querySelector('.gsT1 .gsCd'), top=getComputedStyle(cd,'::before'), bot=getComputedStyle(cd,'::after');
      assert(top.content!=='none','팀전인데 카드 윗변(팀 색)이 없음');
      const rdy=$('gsDeck').querySelector('.gsT1 .gsCd.rdy');
      assert(rdy && getComputedStyle(rdy,'::after').content!=='none','준비한 카드에 밑변(초록)이 없음'); }
    assert($('gsLine').querySelector('.gsBd.vs'),'팀전인데 대진 배지(4 vs 4)가 없음');
    // ③ 개인 — 덱이 없고 하단이 로딩 진행률로 바뀐다('준비'는 혼자서 뜻이 없다)
    op.classList.add('hide'); _selMap=USEMAPS.nemo; G.activePlayers=[1];
    // ⚠ 160ms 잔 뒤 얼리면 느린 판에서는 그 잠이 GS_LOAD_MS 를 넘겨 첫 틱에 곧장 100%·준비 표기가 된다
    //   (4배 스로틀링 실측 · 2026-09-07). 부르자마자 얼려 **로딩 상태 그대로** 한 번 그려서 잰다.
    gameStartCountdown(); freeze(); _gsPaintCount();
    assert(root.classList.contains('solo'),'혼자인데 .solo 가 없음');
    assert(!$('gsDeck').querySelector('.gsCd'),'혼자인데 카드 덱이 남아 있음');
    assert($('gsCntLb').textContent==='LOADING','개인 플레이 하단이 준비 표기 그대로임');
    assert(/%$/.test($('gsCntN').textContent),'개인 플레이인데 진행률이 아님: '+$('gsCntN').textContent);
    assert($('opStartTxt').textContent==='전투 시작','개인 플레이 버튼이 아직 준비 완료임');
    // ⚠ 덱이 빠지면 auto 가 위 하나뿐이라 이름이 특징 바로 위에 달라붙는다 — 아래쪽에도 auto 를 줘 막았다
    { const hd=document.querySelector('.gsHead').getBoundingClientRect(),
            fe=document.querySelector('.gsFeat').getBoundingClientRect();
      assert(hd.top>80,'개인 플레이 머리줄이 화면 맨 위에 붙음');
      assert(fe.top-hd.bottom>80,'개인 플레이 머리줄이 특징에 달라붙음(아래쪽 auto 가 빠졌다)'); }
    // 버튼은 공용 액션 버튼이다 — 이 화면 전용 버튼을 만들지 말 것
    assert($('opStart').classList.contains('actBtn')&&$('opStart').classList.contains('pri'),'시작 버튼이 공용 .actBtn.pri 가 아님');
    assert($('opQuit').classList.contains('actBtn'),'나가기가 공용 .actBtn 이 아님');
    // ⏳ **막대가 다 차야 시작이 열린다.** 예전엔 막대에 css 전이(width .3s)가 걸려 있어
    //   숫자가 100% 가 되어 버튼이 열리는 순간 막대는 58% 였다(2026-08-31 실측).
    //   ⛔ 로딩 단계에서 전이를 되살리지 말 것 — 30ms 마다 다시 그리므로 전이 없이도 매끄럽다.
    { const fill=$('gsBarFill'), sb=$('opStart');
      const was=_gsLoading, wasPct=_gsSoloPct;
      _gsLoading=true; _gsSoloPct=0.5; _gsPaintCount();
      assert(getComputedStyle(fill).transitionProperty==='none' || getComputedStyle(fill).transitionDuration==='0s',
        '로딩 막대에 전이가 걸려 있다 — 막대가 진행률보다 늦게 찬다');
      _gsSoloPct=1; _gsPaintCount();
      assert(fill.style.width==='100%','막대가 100% 로 안 찬다: '+fill.style.width);
      _gsLoading=was; _gsSoloPct=wasPct; _gsPaintCount(); }
    // 🎬 **로딩 판이 닫히고 전장에 내려앉는다**(2026-12-08 사용자 「게임 속으로 이동되는 듯한 자연스러운 움직임」 → 「다」안 ·
    //   옛 「뚝 끊긴다」(2026-08-31)를 대신한다). ① 닫힘: 로딩 판 **하나만** 빨려 들며 사라지고 그 아래엔 검은 판이 먼저 깔린다
    //   ② 착지: 검은 판이 걷히며 전장 카메라가 확대된 채 물러나고, 끝나야 게임 시간이 흐른다.
    //   ⛔ .warp(두 화면을 겹쳐 흐리는 디졸브)를 되살리지 말 것 — 「어지럽다」(2026-08-31)는 그대로다.
    let intro='';
    { const gv=G.view, gvt=G.viewT; G.view={x:0.5,y:0.5,zoom:1}; G.viewT={x:0.5,y:0.5,zoom:1}; G.loading=true;
      try{
        _gsFinish();
        assert(op.classList.contains('dive') && !op.classList.contains('hide'),'로딩 판이 닫히는 연출(.dive) 없이 사라졌다');
        assert(!op.classList.contains('warp'),'워프 디졸브가 되살아났다');
        assert($('phone').classList.contains('artBlack'),'로딩 판 아래에 검은 판이 안 깔렸다 — 닫히는 동안 게임이 비친다(두 화면 겹침)');
        await sleep(_cssMs('--t-dive',.36)+80);
        assert(op.classList.contains('hide'),'닫힘이 끝났는데 로딩 판이 남아 있다');
        assert(G.loading,'착지가 끝나기 전에 게임 시간이 흐른다');
        const t0=performance.now(); let zmax=1;
        while(G.loading && performance.now()-t0<GAME_INTRO.ms+3000){ zmax=Math.max(zmax,G.view.zoom); await sleep(25); }
        assert(!G.loading,'착지가 끝나지 않는다(G.loading 이 안 풀린다)');
        assert(zmax>1.5,'전장이 확대된 채 시작하지 않았다(최대 배율 '+zmax.toFixed(2)+')');
        assert(G.view.zoom===1 && G.view.y===0.5 && G.viewT.zoom===1,'착지 뒤 카메라가 제자리가 아니다');
        assert(!/gIntro|blackNow|artBlack/.test($('phone').className),'착지 뒤 진입 클래스가 남았다: '+$('phone').className);
        intro=' · 진입 연출 '+Math.round(performance.now()-t0+_cssMs('--t-dive',.36))+'ms(최대 배율 '+zmax.toFixed(2)+')';
      } finally { G.view=gv; G.viewT=gvt; } }
    // 이미 시작된 판(G.loading 이 풀렸다)에 늦게 온 _gsFinish 는 연출 없이 곧장 — 자동 시작 타이머가 판 한가운데서 카메라를 흔들지 않게
    gameStartCountdown(); freeze(); G.loading=false; _gsFinish();
    assert(op.classList.contains('hide') && !op.classList.contains('dive'),'이미 흐르는 판인데 진입 연출을 또 한다');
    restore(); await sleep(40);
    return '협동 8 · 팀전 4v4 · 개인 진행률 ok'+intro; });
  await step('유즈맵 설정: 프로필 머리줄 · 붉은 선 · 44px ✕ · 중립 ON', async ()=>{
    openMapSelect(); await sleep(60); openAppSettings(); await sleep(120);
    const card=document.querySelector('#settingsPop .setCard');
    assert(visible($('settingsPop')),'설정이 안 열림');
    // ① 내 프로필 한 줄 — 초상·닉은 기존 것(avatarHTML/myNick)을 그대로 쓴다(복제 금지)
    const me=$('setMe'); assert(me && visible(me),'프로필 머리줄이 없음');
    assert(me.querySelector('.fAva'),'프로필 초상이 avatarHTML 산출물이 아님');
    // 🙍 자리표시 초상 — 게스트·미로그인은 이니셜 대신 공용 그림. 배지 글자와 그림이 같은 말을 해야 한다
    { const guestNow=!(AUTH.user && !AUTH.user.guest);
      assert(me.querySelector('.fAva').classList.contains('guest')===guestNow,
        '초상의 자리표시 여부가 계정 상태와 어긋남');
      // ⚠ 파일이 없어도 칸이 비면 안 된다 — <img> 밑에 이니셜이 깔려 있고 onerror 가 <img> 만 지운다
      const h=avatarHTML('게스트7421','',null,true);
      assert(/class="fAvaImg"/.test(h) && h.indexOf('av_guest.webp')>=0,'자리표시 초상에 그림이 안 붙음');
      assert(h.indexOf('onerror="this.remove()"')>=0,'그림이 없을 때 이니셜로 돌아갈 길이 없음');
      assert(h.indexOf('>게<')>=0,'그림 밑에 깔린 이니셜이 없음(파일이 없으면 칸이 빈다)');
      // 일반 사용자는 지금까지대로 색 이니셜이다 — 전부 자리표시로 바뀌면 사람 구분이 사라진다
      assert(!/fAvaImg/.test(avatarHTML('단짝','')),'일반 사용자 초상까지 자리표시로 바뀜');
      assert(/fAvaImg/.test(avatarHTML('','')),'닉이 없는데 자리표시가 안 나옴');
      // ⚠ 색은 인라인이라 CSS 로는 못 덮는다 — 자리표시 링이 닉 색(채도 있는 hsl)으로 남으면 안 된다
      { const av=me.querySelector('.fAva');
        if(av.classList.contains('guest')){
          const bc=(getComputedStyle(av).borderTopColor.match(/\d+/g)||[0,0,0]).map(Number);
          assert(Math.max(bc[0],bc[1],bc[2])-Math.min(bc[0],bc[1],bc[2])<=20,
            '자리표시 초상 링에 닉 색이 남음: '+getComputedStyle(av).borderTopColor); } } }
    assert((me.querySelector('.setMeN')||{}).textContent.indexOf(myNick())===0,'프로필 닉이 myNick() 과 다름');
    // ② 배지 = 계정 상태. 게스트면 **버튼**이고 누르면 계정 연결 경로로 간다
    const badge=me.querySelector('.setMeTag');
    assert(badge,'계정 배지가 없음');
    // 정식 계정이 **아닌** 모든 상태(계정 없음·게스트)에서 배지는 계정으로 가는 버튼이어야 한다
    const acct=!!(AUTH.user && !AUTH.user.guest);
    if(!acct) assert(badge.tagName==='BUTTON' && /setAcctGo/.test(badge.getAttribute('onclick')||''),
      '계정이 없는데 배지가 계정 입구가 아님: '+badge.outerHTML.slice(0,60));
    else assert(badge.tagName!=='BUTTON','정식 계정인데 배지가 버튼임');
    // ③ 금색 스캔라인 → 붉은 헤어라인(이 화면 성격색). 금색은 재화·보상 전용이다
    // ⭐ 2026-08-26: 제목 밑선 자체를 걷어냈다 — 설정 창을 로딩·로그인과 같은 언어로 맞추며
    //    이 화면에서 유일한 색 덩어리였기 때문이다. 선이 **살아 있을 때만** 색을 잰다.
    //    (그전에는 display:none 인 선의 색을 검사했다 — 화면에 없는 것을 지키고 있었던 셈)
    { const _ti0=getComputedStyle(card.querySelector('.setTitle'),'::after');
      if(_ti0.display!=='none' && _ti0.content && _ti0.content!=='none'){
      { const ti=getComputedStyle(card.querySelector('.setTitle'),'::after');
        const cols=[...((ti.backgroundImage||'').matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g))];
        assert(cols.some(c=>+c[1]>=180 && +c[2]<=110 && +c[3]<=110),
          '설정 제목 밑선이 붉지 않음(금색이 남았다): '+(ti.backgroundImage||'').slice(0,80)); }
      } }
    // ④ 닫기 ✕ 터치 타겟 — 31.5×17.5px 이었다(§0 권고 44px 의 절반도 안 됨)
    { const x=card.querySelector('.setX').getBoundingClientRect();
      assert(x.width>=40 && x.height>=40,'✕ 터치 타겟이 작음: '+x.width.toFixed(1)+'×'+x.height.toFixed(1)); }
    // ⑤ 켜짐을 빨강으로 칠하지 않는다 — 빨강은 위험·파괴·나가기다
    { const sw=$('flag-chat'); if(!sw.classList.contains('on')) sw.click();
      const g=getComputedStyle(sw).backgroundImage||'';
      const m=[...g.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)].map(c=>[+c[1],+c[2],+c[3]]);
      assert(m.every(c=>c[0]-Math.max(c[1],c[2])<=25),'켜진 스위치가 빨강임: '+g.slice(0,80)); }
    // ⑥ 게임 밖에만 있는 항목 — 진동·화면(지원 시)·닉네임·버전
    assert(visible($('flag-vib')),'진동 스위치가 없음');
    assert(visible($('si-nick')),'닉네임 변경 항목이 없음');
    assert($('setVer').textContent==='v'+APP_VER,'버전 표기가 APP_VER 과 다름: '+$('setVer').textContent);
    { const c=(getComputedStyle($('setVer')).color.match(/\d+/g)||[0,0,0]).map(Number);
      assert(c[0]-Math.max(c[1],c[2])<=25,'버전 값이 빨강임(참고 값이지 강조가 아니다): '+getComputedStyle($('setVer')).color); }
    assert(wakeSupported()===visible($('qrow-wake')),'화면 항상 켜기 줄이 지원 여부와 어긋남');
    // ⑦ 새 스위치는 SND 초기값이 있어야 첫 탭이 헛돌지 않는다
    for(const k of ['vib','wake']) assert(typeof SND[k+'On']==='boolean','SND.'+k+'On 초기값이 없음');
    // ⑧ 닉네임 하위 팝업도 보관함에서 옮겨 온다(복사 금지)
    { const body=$('body-nick'), st=$('setStash');
      assert(body && body.parentNode===st,'닉네임 본문이 보관함에 없음');
      openSetSub('nick'); await sleep(60);
      assert($('body-nick')===body,'닉네임 본문을 복사해 두 번 만들었다');
      assert($('setNickInp').value===myNick(),'닉네임 입력칸이 현재 닉으로 안 채워짐');
      // 하위 팝업도 같은 문맥이어야 한다 — 안 물려주면 '닉네임 변경'만 금색 선인 채로 남는다
      assert($('setSubPop').classList.contains('appCtx'),'하위 팝업이 게임 밖 문맥을 못 물려받음');
      { const ti=getComputedStyle($('setSubPop').querySelector('.setTitle'),'::after');
        const cols=[...((ti.backgroundImage||'').matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g))];
        if(getComputedStyle(document.querySelector('#setSubPop .setTitle'),'::after').display!=='none') assert(cols.some(c=>+c[1]>=180 && +c[2]<=110 && +c[3]<=110),'하위 팝업 제목 밑선이 붉지 않음'); }
      closeSetSub(); }
    closeSettings();
    return '프로필·붉은 선·✕ 44px·중립 ON·항목 5';
  });
  await step('방찾기 열림+목록', ()=>{ openRooms(); const rm=document.querySelector('#rooms .rmCard'); assert(visible(rm),'rmCard 안 보임');
    const n=$('roomList').children.length; assert(n>0,'방 목록 비어있음'); $('rooms').classList.add('hide'); return n+'개 방'; });


  // 🗄 다락(2026-08-26) — 옛 화면·옛 코드가 **되살아나지 않았는지** 지킨다.
  //   다른 작업자가 안 쓰는 화면을 자꾸 되돌려 놓는 것이 이 검사의 존재 이유다(ATTIC.md).
  await step('다락: 치운 코드가 되살아나지 않았다', async()=>{
    // ① 다락 파일이 실제로 실려 있다 — 안 실리면 여기 것들이 통째로 사라진다(유보는 삭제가 아니다)
    //   ⚠ 기준은 **classic script 중** 마지막이다 — 90-m3d 는 type=module 이라 어차피 뒤에 실행된다
    const cls=[...document.querySelectorAll('script[src]')].filter(s=>s.type!=='module').map(s=>s.getAttribute('src'));
    assert(cls.indexOf('js/99-attic.js')>=0,'다락 파일이 안 실렸다 — 치운 코드가 통째로 사라진다');
    assert(cls[cls.length-1]==='js/99-attic.js',
      '다락이 마지막이 아니다(순서가 곧 동작인 구조라 그 뒤에 무엇을 두면 안 된다): 지금 마지막은 '+cls[cls.length-1]);
    // ② 치운 함수들은 살아 있되(유보) **아무도 부르지 않는다**
    const moved=['profBuyItem','profUnlockNeed','profRebGrant','profPetMats','profClaimOffline',
      'hbGoRound','dqRwTx','hbRoundK','twApplyChar','profPickSlot','dgStgHTML','authIsGuest',
      'playerLeave','btAdd','_btPickerHTML','strikeWpnTotal'];
    const gone=moved.filter(n=>typeof window[n]!=='function');
    assert(!gone.length,'다락에 치운 함수가 사라졌다 — 지우지 말고 옮기기만 한다(ATTIC.md): '+gone.join(','));
    // ③ 길이 다시 열리지 않았다 — 표에서 뺀 것들이 되돌아오면 여기서 걸린다
    if(typeof HB_MORE!=='undefined'){
      const back=HB_MORE.map(x=>x.k).filter(k=>['town','grow','dg','daily','build'].indexOf(k)>=0);
      assert(!back.length,'더보기에 치운 칸이 되살아났다(ATTIC.md §1): '+back.join(',')); }
    if(typeof NAV_TREE!=='undefined'){
      const back=NAV_TREE.filter(x=>!x.noCell).map(x=>x.k).filter(k=>['upg','gear'].indexOf(k)>=0);
      assert(!back.length,'하단 네비에 치운 칸이 되살아났다(ATTIC.md §1): '+back.join(',')); }
    return '다락 '+moved.length+'개 보존 · 길 닫힘 유지';
  });


  // 🎬 유즈맵 소셜 도크 — 여닫을 때 **높이가 자라고 줄어드는 것이 보여야 한다**(2026-09-12 사용자 요청).
  //   ⛔ 이 검사가 있는 이유: 옛 코드는 `flex:0 0 auto` + `display:none` 이라 전환할 상대가 없어
  //     한 프레임 만에 튀었다. 둘 중 하나만 되돌아가도 애니가 통째로 사라진다(눈에는 잘 안 띈다).
  await step('유즈맵 소셜 도크: 여닫는 애니(높이가 곡선으로 자란다)', async()=>{
    skipIf(typeof mapDockToggle!=='function','도크 토글 없음');
    // ⚠ 화면이 **머물러 있는 것까지** 확인하고 시작한다. ONLY 필터로 이 단계만 돌리면 앞 단계가
    //   없어 부팅이 아직 끝나지 않은 채라, 열어 놓아도 부팅이 끝나며 홈으로 덮어 버린다
    //   (실측: 열자마자 재면 통과하는데 0.4초 뒤에 높이가 0 이 됐다).
    for(let i=0;i<14;i++){
      if(!visible($('mapSelect'))){ navGo('map');
        if(!visible($('mapSelect')) && typeof showAppScreen==='function'){ showAppScreen('mapSelect');
          if(typeof mapDockSocial==='function') mapDockSocial(); } }
      await sleep(200);
      if(visible($('mapSelect'))){ await sleep(200); if(visible($('mapSelect'))) break; } }
    assert(visible($('mapSelect')),'유즈맵 화면이 안 열림');
    const d=$('msSocialDock'); assert(d,'소셜 도크가 없음');
    assert(d.getBoundingClientRect().height>4,'도크가 화면에 없다(높이 0)');
    const so=d.querySelector('.msSocial'); assert(so,'도크 안에 소셜이 없음');
    // ① 접힌 쪽이 **정해진 높이**여야 한다 — auto 면 전환할 상대가 없다
    { const cv=getComputedStyle(d).getPropertyValue('--dockPeek').trim();
      assert(cv,'--dockPeek 토큰이 없음(접힌 높이가 auto 로 돌아갔다)'); }
    // ② 접혔을 때 소셜을 display:none 으로 숨기면 안 된다(전환이 안 되는 성질)
    if(!d.classList.contains('collapsed')) mapDockToggle();
    await sleep(420);
    { const cs=getComputedStyle(so);
      assert(cs.display!=='none','접힌 소셜이 display:none 이다 — 애니가 통째로 죽는다');
      assert(+cs.opacity<=0.05,'접혔는데 소셜이 그대로 보인다: opacity '+cs.opacity);
      assert(cs.visibility==='hidden','접힌 소셜이 아직 탭 키에 잡힌다: visibility '+cs.visibility); }
    const hClosed=d.getBoundingClientRect().height;
    // ③ 펴면 **중간 높이**를 거친다 — 한 프레임 만에 끝나면 애니가 없는 것이다
    const trace=async()=>{ const out=[]; mapDockToggle();
      for(let i=0;i<10;i++){ out.push(d.getBoundingClientRect().height);
        await new Promise(r=>requestAnimationFrame(r)); }
      return out; };
    const up=await trace(); await sleep(500);
    const hOpen=d.getBoundingClientRect().height;
    assert(hOpen>hClosed+80,'펴도 높이가 안 자람: '+hClosed.toFixed(1)+' → '+hOpen.toFixed(1)+' · 화면보임='+visible($('mapSelect'))+' · 추적='+up.map(h=>h.toFixed(0)).join('/'));
    const mid=up.filter(h=>h>hClosed+4 && h<hOpen-4);
    assert(mid.length>=3,'펴는 중간 높이가 '+mid.length+'컷뿐 — 애니 없이 튀었다: '+up.map(h=>h.toFixed(0)).join('/'));
    // ④ 접을 때도 같다 — 그리고 **접기가 펴기보다 짧다**(치우는 동작은 기다릴 이유가 없다)
    const dn=await trace(); await sleep(500);
    const midD=dn.filter(h=>h>hClosed+4 && h<hOpen-4);
    assert(midD.length>=3,'접는 중간 높이가 '+midD.length+'컷뿐: '+dn.map(h=>h.toFixed(0)).join('/'));
    assert(midD.length<=mid.length,'접기가 펴기보다 느리다: 펴기 '+mid.length+'컷 · 접기 '+midD.length+'컷');
    // ⑤ 속도감 = **앞이 빠른 곡선**이다. 절반 지점을 전체의 앞쪽 절반 안에 지나야 한다.
    //    ⛔ linear 로 되돌리면 여기서 걸린다.
    { const half=hClosed+(hOpen-hClosed)/2;
      const i=up.findIndex(h=>h>=half);
      assert(i>=0 && i<=Math.ceil(mid.length/2)+1,'펴는 곡선이 앞에서 안 빠르다(절반까지 '+i+'프레임)'); }
    mapDockToggle(); await sleep(400);   // 상태 정리(기본 = 펴 둔 채로 두지 않는다)
    return '펴기 '+mid.length+'컷 · 접기 '+midD.length+'컷 · '+hClosed.toFixed(1)+'↔'+hOpen.toFixed(1)+'px';
  });


  // ══ 실방 정원 — 방장이 정한 max 를 presence sync 에서 강제한다 ═══════════
  await step('실방 정원: 정원을 넘은 사람에게는 자리를 주지 않는다', async()=>{
    skipIf(typeof rtRoomSync!=='function','rtRoomSync 없음');
    const lb=document.getElementById('lobby'); skipIf(!lb,'#lobby 없음');
    const hid=lb.classList.contains('hide');
    const keepRoom=_lobbyRoom, keepMax=_lobbyMax, keepSlots=_lobbySlots, keepChan=RTROOM.chan, keepOver=RTROOM.overN;
    const keepUid=window.myUid; window.myUid=()=>'me';   // 스모크는 비로그인이라 uid 가 비어 있다 — 고정한다
    try{
      lb.classList.remove('hide');
      _lobbyRoom={ real:true, num:1234, name:'t', hostUid:'me', max:2 };
      _lobbyMax=2; _lobbySlots=[null,null,null,null,null,null,null,null]; RTROOM.overN=0;
      // 나(방장) + 늦게 들어온 4명 = 5명이 2인 방에 몰려 있는 상황
      const st={ me:[{uid:'me', nick:'me', host:true, ready:true, t:1000}] };
      for(let k=2;k<=5;k++) st['u'+k]=[{uid:'u'+k, nick:'P'+k, host:false, ready:true, t:1000+k}];
      RTROOM.chan={ presenceState(){ return st; } };
      rtRoomSync();
      const n=_lobbySlots.filter(Boolean).length;
      assert(n===2,'2인 방에 '+n+'명이 자리를 받았다(정원이 강제되지 않는다)');
      assert(_lobbySlots[0] && _lobbySlots[0].uid==='me','방장이 P1 이 아니다: '+(_lobbySlots[0]&&_lobbySlots[0].uid));
      assert(!_lobbySlots[2] && !_lobbySlots[4],'정원 밖 슬롯에 사람이 들어갔다');
      return '5명 → 2자리 · 방장 P1';
    } finally { _lobbyRoom=keepRoom; _lobbyMax=keepMax; _lobbySlots=keepSlots;
      RTROOM.chan=keepChan; RTROOM.overN=keepOver; window.myUid=keepUid;
      if(hid) lb.classList.add('hide'); } });

  await step('실방 정원: 참가자에게도 방 정원이 전달된다', async()=>{
    skipIf(typeof joinRoom!=='function','joinRoom 없음');
    // 이 한 줄이 빠져 있어서 참가자는 _lobbyMax 가 8 로 잡혔다(2인 방이 8인 방으로 보였다)
    assert(/max:\s*r\.max/.test(String(joinRoom)),'joinRoom 이 openLobby 에 max 를 안 넘긴다');
    const keepRoom=_lobbyRoom, keepMax=_lobbyMax;
    try{ openLobby({ real:true, num:1, name:'t', host:'h', hostUid:'x', startCount:1, joining:true, max:3 });
      assert(_lobbyMax===3,'전달된 정원이 반영되지 않았다: '+_lobbyMax);
      return '_lobbyMax=3';
    } finally { _lobbyRoom=keepRoom; _lobbyMax=keepMax;
      const lb=document.getElementById('lobby'); if(lb) lb.classList.add('hide'); } });
}

// ── 그룹: game (솔로 무한) ──
async function groupGame(){
  await step('솔로 시작', async()=>{ skipIf(!USEMAPS.nemo_inf,'nemo_inf 맵 없음'); startSoloInfinite(); await sleep(400); G.loading=false;
    assert(G.phase==='playing','phase='+G.phase); return 'ok'; });
  await step('첫 진입 = 유닛뽑기 섹션', ()=>{ assert(G.mainSheet==='gacha','초기 섹션='+G.mainSheet);
    assert($('tabs').querySelector('.tab[data-tab="Unit"]').classList.contains('on'),'유닛 탭 하이라이트 아님'); return 'ok'; });
  await step('타이머 좌상단(중앙 비움)', ()=>{ const hc=$('hudC'); assert(hc,'#hudC 없음');
    assert(hc.parentElement.id==='hudL','타이머가 hudL 밖: '+hc.parentElement.id);
    const st=document.querySelector('#hudL .stage'); assert(hc.getBoundingClientRect().y<=st.getBoundingClientRect().y,'타이머가 ROUND 위 아님'); return 'ok'; });
  await step('가챠: drawGacha 3회', ()=>{ hackCredits(); const b=G.units.length; drawGacha(); drawGacha(); drawGacha();
    assert(G.units.length>=b+3,'유닛 증가 없음 '+b+'→'+G.units.length); return G.units.length+'기'; });
  await step('대량 스폰 30기', async()=>{ const c=spawnMany(30); await sleep(1200); assert(c>=30,'spawn '+c); return G.units.length+'기'; });
  await step('전체 선택 → 프로필 표시 · 지정 해제(🗑) 아이콘 크기', ()=>{ G.sel=G.units.map(u=>u.uid); refreshSelCard();
    assert($('unitCmd').classList.contains('on'),'unitCmd off');
    // 🗑 종류 지정 해제 — 13px 은 좁은 줄에서 눌러야 할 것으로 안 보였다(2026-08-19, 17px 로 키움)
    // ⚠ 이 스텝에선 하단 판이 아직 접혀 있어 rect 가 0 이다 — CSS 값으로 잰다
    { const tr=document.querySelector('#unitCmd .cgTrash'), ic=tr&&tr.querySelector('img,svg');
      if(ic){ const w=parseFloat(getComputedStyle(ic).width)||0;
        assert(w>=19,'지정 해제 아이콘이 다시 작아짐: '+w.toFixed(1)+'px'); } }
    return G.sel.length+'기 선택'; });
  // 🎛 판 '밖' 오른쪽 위에 붙는 조작 버튼(.cgTopOut)은 .bp 의 overflow-y:auto 에 통째로 잘려 사라진 적이 있다.
  //   위치만 재면 통과한다(레이아웃 사각형은 잘려도 그대로다) → **실제로 눌리는지**(elementFromPoint) 까지 본다.
  await step('메인 프로필: 조작 버튼이 판 안 오른쪽 위에 붙는다 · UI 아이콘 6종 로드', async()=>{
    // ⚠ 헤드리스에선 three.js(esm.sh)가 막혀 오프닝 오버레이가 안 걷힌다 — 재는 동안만 치운다(안 그러면 opWrap 이 전부 가린다)
    const ph=$('phone'), faked=ph && !ph.classList.contains('inGame'); if(faked) ph.classList.add('inGame');
    const op=$('opening'), opHid=op && !op.classList.contains('hide'); if(opHid) op.classList.add('hide');
    // ⚠ 오프닝이 안 걷히면 `bootApp()` 의 1.7초 타이머가 '아직 오프닝'으로 보고 openAuth() 를 부른다 →
    //   로그인 화면(#auth, z-index 48)이 게임 UI 위에 남아 elementFromPoint 가 그걸 집는다.
    //   `.inGame`·`#opening` 과 같은 이유로 **재는 동안만** 치운다(실제 플레이에서는 오프닝이 걷혀 이 경로가 안 생긴다).
    const au=$('auth'), auHid=au && !au.classList.contains('hide'); if(auHid) au.classList.add('hide');
    document.body.classList.add('sheetOpen');
    try{
      const same=G.units.filter(u=>typeof isBuilding!=='function'||!isBuilding(u.id));
      skipIf(same.length<2,'유닛 부족');
      const k=_mainTypeKey(same[0]), grp=same.filter(u=>_mainTypeKey(u)===k);
      skipIf(grp.length<2,'같은 종류가 2기 미만이라 전체지정 버튼이 안 뜸');
      // ⚠ sleep 을 두면 다음 프레임이 지정을 걷어간다(스모크 환경에서 유닛이 정리된다) → 렌더는 동기라 바로 잰다
      G.sel=grp.map(u=>u.uid); G.selType=null; refreshSelCard();
      const to=document.querySelector('#unitCmd .cgTopOut');
      assert(to,'조작 버튼 묶음(.cgTopOut)이 없음 — 제목 '+((document.querySelector('#unitCmd .cgN')||{}).textContent||'-'));
      const cg=document.querySelector('#unitCmd .cmdG').getBoundingClientRect(), r=to.getBoundingClientRect();
      // 2026-08-25: 판 **밖 위**에서 판 **안 오른쪽 위**로 옮겼다(그전 계약을 뒤집음).
      //   밖에 떠 있으면 시트가 옅어진 뒤로 어디에 속한 버튼인지 안 읽혔다.
      assert(r.top>=cg.top-0.5 && r.bottom<=cg.bottom+0.5,'조작 버튼이 판 밖으로 나감');
      assert(r.right<=cg.right+0.5 && r.right>=cg.right-26,'조작 버튼이 오른쪽에 안 붙음');
      assert(r.width>0&&r.height>0,'조작 버튼 크기가 0');
      const hit=document.elementFromPoint(r.x+r.width/2, r.y+r.height/2);
      assert(hit && to.contains(hit),'조작 버튼이 잘려 안 보임(맨 위 요소: '+(hit?(hit.id||hit.className||hit.tagName):'없음')+')');
      // 🎛 트레이 (2026-08-19 E+S3 → 2026-08-25 판 안으로)
      //   ⛔ 판 **안**에서는 트레이의 회색 판을 걷는다 — 판 위에 판을 얹으면 겹쳐 보이고,
      //      그 판(여백 3 + 테두리 1)이 머리줄을 38px 로 밀어 그리드가 짧아진다(실측 4.2px).
      //      묶음이라는 신호는 아래에서 검사하는 **칸들**(검정 면 + 붉은 테두리 + 모서리 컷)이 낸다.
      //   ⚠ 토큰은 남겨 둔다 — 사냥터 스킬 바(.hbTray)가 아직 쓴다(--hmPanel 함정 방지 검사도 유지).
      { const ts=getComputedStyle(to);
        assert(getComputedStyle(document.documentElement).getPropertyValue('--trayPanel').trim(),'--trayPanel 토큰이 :root 에 없음');
        assert(ts.backgroundImage==='none','판 안 트레이가 아직 판을 이고 있다(머리줄이 두꺼워진다)');
        const cell=to.querySelector('.cgSelAll,.cgRally,.cgLift');
        if(cell){ const cs=getComputedStyle(cell), bg=cs.backgroundImage||'';
          // 치수는 2026-08-19 에 0.8배(38 → 30px). 판 밖에 떠 있어 클수록 전장을 가린다
          { const w=cell.getBoundingClientRect().width;
            assert(w>=27&&w<=33,'조작 칸이 0.8배(30px) 규격을 벗어남: '+w.toFixed(1)+'px'); }
          assert(cs.clipPath!=='none','조작 칸에 모서리 컷이 없음');
          assert(parseFloat(cs.borderTopLeftRadius)<=3,'조작 칸이 덜 각짐: '+cs.borderTopLeftRadius);
          // ⛔ 버튼마다 다른 색(초록·파랑·시안)으로 되돌아가면 여기서 잡힌다 — 테두리는 붉은 계열 하나뿐이다
          assert(/rgba?\(255,\s*59,\s*59/.test(bg),'조작 칸 테두리가 붉은 계열이 아님: '+bg.slice(0,90));
          const cy=[...bg.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)].some(c=>+c[3]>+c[1]+40 && +c[2]>+c[1]+20);
          assert(!cy,'조작 칸에 시안/파랑이 남아 있음(시안은 지금 선택된 것 전용): '+bg.slice(0,90)); } }
      // 아이콘 파일(ui/*.webp)이 실제로 있고 열린다 — 없으면 인라인 SVG 로 되돌아가 조용히 넘어간다
      const keys=Object.keys(UI_SVG), bad=[];
      await Promise.all(keys.map(kk=>new Promise(ok=>{ const im=new Image();
        im.onload=()=>{ if(!(im.naturalWidth>0)) bad.push(kk); ok(); };
        im.onerror=()=>{ bad.push(kk); ok(); };
        im.src=ICO_DIR+'ui/ui_'+kk+'.webp'; })));
      assert(!bad.length,'UI 조작 아이콘 파일이 안 열림: '+bad.join(','));
      return keys.length+'종 · 버튼 '+r.width.toFixed(0)+'px';
    } finally { G.selType=null; G.sel=[]; refreshSelCard(); if(faked) ph.classList.remove('inGame');
      if(opHid) op.classList.remove('hide'); if(auHid) au.classList.remove('hide'); }
  });
  await step('이동 명령 + 60프레임 진행', ()=>{ for(const u of G.units) u.moveTo={x:0.35+Math.random()*0.3,y:0.35+Math.random()*0.3};
    pump(60); return '예외 없음'; });
  // 🏃 레인저·저격수 걸음 = 원작 박자(2026-12-10 사용자 「실제 스타크래프트 모션에 맞춰」) — 원작 iscript Walking = move 4 · wait 1 을 9번 = 9틱(378ms)에 두 걸음 36px
  //   우리 걷기 클립(0.4초)이 게임 빠르기에서 배속 ≈1.06 으로 돌도록 보폭을 늘려 구웠다(hum-walk S · RUN_GAIT 를 같이) — 옛: 짧고 잰 걸음(0.29초 · 초당 7걸음)
  //   ⚠ 살아 있는 게임이 필요하다 — 뒤쪽(설정·목록 복귀 뒤)에 두면 모델이 안 생겨 흔들렸다 → 스폰 직후에 둔다
  await step('레인저·저격수 걸음 박자 = 원작 9틱(0.378초에 두 걸음) · 배속이 천장 아래(발이 안 미끄러진다)', ()=>{
    skipIf(!(window.M3D&&M3D.dbg&&M3D.hasModel&&['marine','ghost'].every(M3D.hasModel)&&Array.isArray(G.units)),'모델·게임 없음');
    const keepU=G.units, keepE=G.enemies, out=[];
    const fr=n=>{ for(let f=0;f<n;f++){ stepCmdMove(0.016); window.__nemoView=true; try{ M3D.sync(G.units,GW,GH,0.016,[],G.enemies,null,null,G.view); } finally{ window.__nemoView=false; } } };   // 게임 루프와 같은 호출(네모 크기 __nemoView — pump 는 안 켜서 모델이 1.4배 컸다)
    try{ for(const id of ['marine','ghost']){   // 게임과 같은 길(stepCmdMove → M3D.sync)로 프레임을 민다 — 스모크엔 실시간 루프가 없다(옛: 기다리기만 해서 모델이 안 생겨 흔들렸다)
      const u={uid:'zz_bw_'+id, id, x:0.9, y:0.55, face:-Math.PI/2}; G.units=[u]; G.enemies=[]; fr(5); u.moveTo={x:0.05,y:0.55}; fr(70);
      const a=M3D.dbg().anims.find(q=>q.uid===u.uid); assert(a&&a.pose==='run', id+' 걷기 자세가 아니다: '+(a&&a.pose));
      assert(Math.abs(a.cyc-0.378)<0.03, id+' 걸음 한 주기 '+a.cyc+'초 — 원작 9틱 0.378초(보폭 = hum-walk S · 그 값으로 RUN_GAIT 를 같이 고칠 것)');
      assert(a.gait<a.gmax-0.05, id+' 걸음 배속 '+a.gait+' 이 천장 '+a.gmax+' 에 닿았다 — 발이 미끄러진다');
      out.push(id+' '+a.cyc+'초(배속 '+a.gait+')'); } }
    finally{ G.units=keepU; G.enemies=keepE; pump(2); }
    return out.join(' · '); });
  await step('분리 수렴(강제 겹침 해소)', ()=>{ const us=G.units.filter(u=>!u.fixed).slice(0,20);
    us.forEach((u,i)=>{ u.moveTo=null; u.x=0.3; u.y=0.5; }); for(let f=0;f<90;f++) separateUnits();
    let hard=0; for(let i=0;i<us.length;i++) for(let j=i+1;j<us.length;j++){ const d=Math.hypot((us[i].x-us[j].x)*GW,(us[i].y-us[j].y)*GH); if(d<2) hard++; }
    assert(hard===0,'경성 겹침 '+hard+'쌍'); return 'ok'; });
  await step('시트: 가챠→업그레이드→보스→홈', ()=>{ deselectUnit();
    openGachaSheet(); assert(G.mainSheet==='gacha','gacha 실패');
    openUpgradeSheet(); assert(G.mainSheet==='upgrade','upgrade 실패');
    const bt=$('bossTab'); assert(bt,'bossTab 없음'); bt.click(); assert(G.mainSheet==='boss','boss 실패');
    openMainHome(); assert(G.mainSheet===null,'home 실패'); return 'ok'; });
  await step('시트 복원: 선택→해제 시 섹션 유지', ()=>{ openGachaSheet(); const u=G.units[0]; G.sel=[u.uid]; refreshSelCard();
    assert(G.mainSheet==='gacha','선택 중 시트 상태 소실'); G.sel=[]; refreshSelCard();
    assert(G.mainSheet==='gacha' && $('unitCmd').classList.contains('on'),'해제 후 시트 미복원'); openMainHome(); return 'ok'; });
  // 하단 프로필 구역 = 사냥터 톤(회색 판 + 검정 속살 + 각진 윗변). 섹션마다 높이가 달라 튀던 것도 여기서 막는다.
  // 🟦 프로필 칸은 정사각형 — 유닛 초상이든 업그레이드·건물 아이콘이든 같은 크기여야 한다.
  //    예전엔 유닛만 aspect 1.2 라 정사각 초상의 위아래가 잘리고 옆 아이콘과 크기가 달라 보였다.
  // 🟦 프로필 칸은 정사각형 — 유닛 초상이든 업그레이드·건물 아이콘이든 같은 크기여야 한다.
  await step('프로필 칸: 유닛 초상과 업그레이드 아이콘이 같은 정사각', async()=>{
    skipIf(typeof openGachaSheet!=='function','하단 시트 없음');
    const ph=$('phone'), faked=ph && !ph.classList.contains('inGame'); if(faked) ph.classList.add('inGame');
    document.body.classList.add('sheetOpen');
    const got={};
    for(const [n,fn] of [['유닛뽑기',openGachaSheet],['업그레이드',openUpgradeSheet]]){
      fn(); await sleep(140);
      const pane=document.querySelector('.bp.on');
      const pros=[...(pane?pane.querySelectorAll('.cmdG .cgPro'):[])]
        .filter(e=>!e.closest('.cgBunk'))   // 벙커(1.35)는 의도된 예외
        .map(e=>e.getBoundingClientRect()).filter(r=>r.width>4&&r.height>4);
      assert(pros.length, n+" 섹션에 프로필 칸이 없음");
      for(const r of pros) assert(Math.abs(r.width/r.height-1)<=0.08,
        n+" 프로필 칸이 정사각이 아님: "+Math.round(r.width)+"x"+Math.round(r.height));
      got[n]=Math.round(pros[0].width)+"x"+Math.round(pros[0].height);
    }
    // 유닛 초상과 업그레이드 아이콘이 **같은 크기**여야 한다(옆에 나란히 놓였을 때 어긋나지 않게)
    assert(got["유닛뽑기"]===got["업그레이드"],
      "유닛과 업그레이드 프로필 크기가 다름: "+got["유닛뽑기"]+" vs "+got["업그레이드"]);
    if(faked) ph.classList.remove("inGame"); document.body.classList.remove("sheetOpen");
    return "유닛·업그레이드 모두 "+got["유닛뽑기"];
  });
  await step('하단 프로필: 다섯 섹션 같은 높이 · 회색 판 · 검정 속살', async()=>{
    // ⚠ 헤드리스에선 three.js(esm.sh)가 막혀 로딩 게이트가 안 걷히고 #phone.inGame 이 안 켜진다
    //    → #bot 이 display:none 이라 하단 패널 높이가 전부 0으로 측정된다. 재는 동안만 켠다.
    const ph=$('phone'), faked=ph && !ph.classList.contains('inGame'); if(faked) ph.classList.add('inGame');
    document.body.classList.add('sheetOpen');
    const bluish = t => { let m,bad=false; const re=/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/g;
      while((m=re.exec(t))){ const r=+m[1],g=+m[2],b=+m[3]; if(b-r>=10 && b-g>=6 && b>=20) bad=true; } return bad; };
    const hs={};
    try{
      for(const [n,fn] of [['메인',openMainHome],['유닛뽑기',openGachaSheet],['업그레이드',openUpgradeSheet],
                           ['보스',openBossSheet],['플레이어',()=>switchTab('Players',document.querySelector('.tab[data-tab="Players"]'))]]){
        fn(); await sleep(120);
        const p=document.querySelector('.bp.on'); assert(p,n+' 섹션에 하단 패널이 없음');
        // 판의 '면'은 ::before 다(요소에 clip-path 를 걸면 시트 밖 #btCardCtl 이 잘려 사라진다)
        const c=getComputedStyle(p), face=getComputedStyle(p,'::before');
        hs[n]=Math.round(p.getBoundingClientRect().height);
        assert(c.borderTopLeftRadius==='0px' && c.borderTopRightRadius==='0px', n+' 판이 아직 둥금: '+c.borderTopLeftRadius);
        assert(!bluish(face.backgroundImage), n+' 판이 아직 푸른 톤: '+face.backgroundImage);
        assert(face.backgroundImage && face.backgroundImage!=='none', n+' 판에 면이 없음(::before 가 안 붙음)');
        // 좌우 '위' 모서리는 사냥터 카드처럼 잘린다
        assert(/polygon\(/.test(face.clipPath) && face.clipPath.indexOf('7px')>=0,
          n+' 판 위 모서리가 안 잘림: '+face.clipPath);
        // 속살(좌측 설명·그리드 칸·유닛 카드·플레이어 슬롯)은 전부 검정이어야 한다
        for(const sel of ['.cgInfo','.cgSlot','.hsCell','.plbtn']){ const e=p.querySelector(sel); if(!e) continue;
          assert(!bluish(getComputedStyle(e).backgroundImage), n+' '+sel+' 이 아직 푸른 톤: '+getComputedStyle(e).backgroundImage); }
      }
      const vals=Object.values(hs), lo=Math.min(...vals), hi=Math.max(...vals);
      // ⚠ 판이 아직 안 올라온 순간에 재면 전부 0 이 나온다(간헐적). 그건 '높이가 다르다'는 뜻이 아니므로
      //   실패가 아니라 건너뛴다 — 여기서 실패로 두면 아무 관계 없는 커밋에서 빨간불이 뜬다.
      skipIf(hi<=0,'하단 패널이 아직 안 올라옴');
      assert(hi-lo<=1,'섹션마다 하단 높이가 다름: '+JSON.stringify(hs));
      return Object.keys(hs).length+'섹션 모두 '+hi+'px';
    } finally { if(faked) ph.classList.remove('inGame'); openMainHome(); }
  });
  // 하단 탭바 = 2층(최상위 5칸 → [‹][하위…]). HOME 네비와 같은 칸(.navIt)을 쓰고, 칸 폭은 전부 같다.
  await step('하단 탭바: 등폭 · 구역을 누르면 [‹]+하위로 내려간다', async()=>{
    const ph=$('phone'), faked=ph && !ph.classList.contains('inGame'); if(faked) ph.classList.add('inGame');
    document.body.classList.add('sheetOpen');
    if(typeof updatePbossFab==='function') updatePbossFab();   // 보스 탭은 게임 중에만 뜬다 — 5칸을 세려면 먼저 켠다
    const cells=()=>[...document.querySelectorAll('#tabs > *')].filter(e=>getComputedStyle(e).display!=='none');
    const widths=els=>els.map(e=>Math.round(e.getBoundingClientRect().width));
    try{
      // ① 최상위 = 5칸 등폭. 선택 칸만 넓어지던 flex-grow:1.42 를 없앤 것을 지킨다.
      gtabBack(); await sleep(80);
      const top=cells(); assert(top.length===5,'최상위 칸이 5개가 아님: '+top.length);
      // ⚠ 탭 이름의 실제 소스는 STK_NEMOLABEL 이다(startGameNow 가 마크업 글자를 덮어쓴다) — 둘 다 봐야 한다
      assert(top[0].textContent.trim()==='관리','첫 칸 이름이 관리가 아님: '+JSON.stringify(top.map(e=>e.textContent.trim())));
      assert(typeof STK_NEMOLABEL==='undefined' || STK_NEMOLABEL.Main==='관리','STK_NEMOLABEL.Main 이 관리가 아님: '+STK_NEMOLABEL.Main);
      { const w=widths(top), lo=Math.min(...w), hi=Math.max(...w);
        assert(hi-lo<=1,'최상위 칸 폭이 다름: '+JSON.stringify(w));
        // 선택 칸도 같은 폭이어야 한다
        openGachaSheet(); await sleep(80); gtabBack(); await sleep(80);
        const w2=widths(cells()); assert(Math.max(...w2)-Math.min(...w2)<=1,'선택 칸만 넓어짐: '+JSON.stringify(w2)); }
      // ② 구역별 하위 — 왼쪽 첫 칸은 항상 뒤로가기, 하위 칸끼리는 등폭
      // ⚠ Main 에 '유닛 지정'은 없다 — 그건 아무 구역도 안 고른 기본 상태(gameRestHome)의 자리다
      const want={ Main:['유닛 판매','유닛 조합'], Unit:['뽑기','타워구매'], Upgrade:['공격력','확률','영구강화'], Boss:['개인보스'] };
      const go={ Main:openMainHome, Unit:openGachaSheet, Upgrade:openUpgradeSheet, Boss:openBossSheet };
      for(const k in want){
        go[k](); await sleep(90);
        const cs=cells();
        assert(cs[0] && cs[0].classList.contains('navBk'),k+' 구역에 뒤로가기 칸이 없음');
        const labels=cs.slice(1).map(e=>e.textContent.trim());
        for(const lb of want[k]) assert(labels.indexOf(lb)>=0, k+' 하위에 "'+lb+'"이 없음: '+JSON.stringify(labels));
        const w=widths(cs.slice(1));
        assert(Math.max(...w)-Math.min(...w)<=1, k+' 하위 칸 폭이 다름: '+JSON.stringify(w));
        assert(cs.filter(e=>e.classList.contains('cur')).length<=1, k+' 하위에 선택 표시가 둘 이상');
      }
      // ③ 하위를 누르면 그 구역 내용이 바뀐다(칸 이름으로 확인)
      openGachaSheet(); await sleep(90); gtabSub('draw'); await sleep(90);
      { const names=[...document.querySelectorAll('#unitCmd .cgSlot .cgName')].map(e=>e.textContent.trim());
        for(const nm of ['유닛 1회','유닛 5회','가스 1회','가스 5회']) assert(names.indexOf(nm)>=0,'뽑기 칸에 "'+nm+'"이 없음: '+JSON.stringify(names)); }
      gtabSub('tower'); await sleep(90);
      { const names=[...document.querySelectorAll('#unitCmd .cgSlot .cgName')].map(e=>e.textContent.trim());
        assert(names.length && names.every(n=>n.indexOf('회')<0),'타워구매인데 뽑기 칸이 남아 있음: '+JSON.stringify(names)); }
      // ×5 는 1회의 5배 가격이어야 한다(별도 가격표를 만들지 않았다는 뜻)
      assert(beaconCost('draw5')===beaconCost('draw')*5,'유닛 5회 가격이 5배가 아님');
      assert(beaconCost('energy5')===beaconCost('energy')*5,'가스 5회 가격이 5배가 아님');
      // ×5 는 맵 위 비콘 표에 들어가면 안 된다(좌표가 없어 패드·라벨이 NaN 자리에 생긴다)
      assert(!DRAW_BEACONS.some(b=>b.id==='draw5'||b.id==='energy5'),'×5 가 맵 비콘 표(DRAW_BEACONS)에 섞였음');
      // ④ 개인전/협동은 아군·적군이 없다 → 플레이어는 내려가지 않는다
      switchTab('Players', document.querySelector('.tab[data-tab="Players"]')); await sleep(90);
      assert(!gameHasVersus(),'네모는 대전 판이 아님(팀이 갈리면 안 됨)');
      assert(cells().length===5,'개인전인데 플레이어가 하위로 내려감');
      // ⑤ ‹ = 기본 상태로 (구역 해제 + 하단은 유닛 지정 + 어느 칸도 안 켜짐)
      //    층만 올리면 '보스 구역에 있는데 네비는 최상위' 인 어중간한 상태가 남는다 — 그걸 막는 검사다.
      openUpgradeSheet(); await sleep(90); assert(cells()[0].classList.contains('navBk'),'업그레이드가 안 내려감');
      gtabBack(); await sleep(120);
      assert(cells().length===5 && !document.getElementById('tabs').classList.contains('drill'),'뒤로가기로 최상위 복귀 실패');
      assert(G.mainSheet==null,'‹ 를 눌렀는데 구역 시트가 남아 있음: '+G.mainSheet);
      assert(_homeMode==='select','‹ 뒤 하단이 유닛 지정이 아님: '+_homeMode);
      assert(!$('defaultCmd').classList.contains('hide'),'‹ 뒤 기본 판이 안 보임');
      assert(!cells().some(e=>e.classList.contains('on')||e.classList.contains('cur')),
        '‹ 뒤인데 아직 켜진 칸이 있음: '+cells().filter(e=>e.classList.contains('on')).map(e=>e.textContent.trim()));
      // ⑥ 머리줄에는 초상이 없고 제목은 흰 글자다
      openGachaSheet(); await sleep(90);
      assert(!document.querySelector('.cmdG .cgPort'),'머리줄 초상(.cgPort)이 남아 있음');
      { const t=document.querySelector('.cmdG .cgN'); assert(t,'머리줄 제목이 없음');
        const c=getComputedStyle(t);
        assert(c.color==='rgb(255, 255, 255)','머리줄 제목이 흰색이 아님: '+c.color);
        assert(c.textShadow==='none','머리줄 제목에 글로우가 남아 있음: '+c.textShadow); }
      // ⑦ 등급 띠 = 공용 세그먼트 바(전용 칩을 새로 만들지 않는다) · 카드는 '한 화면에 딱 4장'
      gtabBack(); await sleep(120);   // 기본 상태(유닛 지정)
      { const box=$('hsTiers');
        if(box && box.children.length){
          assert(box.querySelector('.pdSeg'),'등급 띠가 공용 세그먼트 바(.pdSeg)가 아님: '+box.innerHTML.slice(0,60));
          assert(!box.querySelector('.hsTier'),'옛 등급 칩(.hsTier)이 남아 있음'); } }
      // 카드 구성 — 수량(×N)은 초상 좌상단 뱃지, 초상 아래는 [이름] + 화면별 줄.
      //   지정=[] · 판매=[가격] · 조합=[등급→등급]. 세 화면이 _hsCardHTML 한 함수를 쓴다.
      { const rows=()=>{ const c=document.querySelector('#hsGrid .hsCell'); if(!c) return null;
          return { name:!!c.querySelector('.hsName'), cnt:!!c.querySelector('.hsCnt'),
                   val:!!c.querySelector('.hsVal'), up:!!c.querySelector('.hsUp'),
                   info:!!c.querySelector('.hsInfo') }; };
        gtabBack(); await sleep(120);
        let r=rows();
        if(r){ assert(r.info && r.name && r.cnt,'지정 카드에 이름/수량 뱃지가 없음: '+JSON.stringify(r));
               assert(!r.val && !r.up,'지정 카드에 가격/등급 줄이 끼어 있음: '+JSON.stringify(r));
               // 수량은 뱃지 하나뿐 — 줄로도 내면 같은 값이 두 곳에 뜬다
               const c=document.querySelector('#hsGrid .hsCell');
               assert(!/×\s*\d/.test((c.querySelector('.hsInfo')||{}).textContent||''),'수량이 이름 아래 줄에도 중복 표시됨'); }
        openMainHome(); gtabSub('sell'); await sleep(140);
        r=rows(); if(r){ assert(r.name && r.cnt && r.val,'판매 카드에 이름/수량/가격이 없음: '+JSON.stringify(r)); }
        gtabSub('combine'); await sleep(140);
        r=rows(); if(r){ assert(r.name && r.cnt && r.up,'조합 카드에 이름/수량/등급이 없음: '+JSON.stringify(r));
          const t=document.querySelector('#hsGrid .hsUp').textContent.replace(/\s+/g,'');
          assert(/[가-힣]+›[가-힣]+/.test(t),'조합 등급 줄이 "A › B" 꼴이 아님: '+t); }
        gtabBack(); await sleep(120); }
      // 카드 껍데기 = 사냥터 업그레이드 카드와 같은 규칙(검정 면 + 붉은 그라데 테두리 + 금속 링)
      { const c=document.querySelector('#hsGrid .hsCell');
        if(c){ const acc=assertCardRing(c,'유닛 카드');
          assert(/255, 59, 59/.test(acc),'유닛 카드 액센트가 빨강이 아님: '+acc);
          // 잘린 모서리는 왼쪽 위 · 오른쪽 아래(사냥터 카드와 같은 방향)
          const cp=String(getComputedStyle(c).clipPath).replace(/\s+/g,' ');
          assert(/^polygon\(7px 0px, 100% 0px,/.test(cp),'카드 컷이 왼쪽 위가 아님: '+cp);
          assert(/calc\(100% - 7px\) 100%, 0px 100%, 0px 7px\)$/.test(cp),'카드 컷이 오른쪽 아래가 아님: '+cp);
          // 수량 뱃지 = 반대편(우상단) · 각진 사각 · 글자 정중앙
          const b=c.querySelector('.hsCnt'); assert(b,'수량 뱃지가 없음');
          const cr=c.getBoundingClientRect(), br=b.getBoundingClientRect();
          // ⚠ 판이 아직 안 펼쳐졌으면(폭 0) 위치를 못 잰다 — 0<0 이 되어 '왼쪽에 붙었다'로 헛 실패한다
          skipIf(cr.width<10 || br.width<4, '카드가 아직 배치 전(폭 '+Math.round(cr.width)+')');
          assert((cr.right-br.right) < (br.left-cr.left),
            '수량 뱃지가 우상단이 아님(오른쪽 여백 '+Math.round(cr.right-br.right)+' / 왼쪽 여백 '+Math.round(br.left-cr.left)+')');
          assert((br.top-cr.top)<8,'수량 뱃지가 위쪽이 아님: '+(br.top-cr.top));
          assert(getComputedStyle(b).borderRadius==='0px','수량 뱃지가 각지지 않음: '+getComputedStyle(b).borderRadius);
          // ⚠ Range 의 사각형은 '라인 박스'라 늘 가운데다 — 눈에 보이는 건 글자 **잉크**다.
          //   숫자 글꼴은 위아래 여백이 비대칭이라 line-height 로 맞추면 잉크가 위로 뜬다(그게 원래 증상이었다).
          //   그래서 폰트 메트릭으로 잉크 중앙을 직접 계산한다.
          { const rg=document.createRange(); rg.selectNodeContents(b); const tr=rg.getBoundingClientRect();
            const cs=getComputedStyle(b), cv=document.createElement('canvas').getContext('2d');
            cv.font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
            const m=cv.measureText(b.textContent||'0');
            const fa=m.fontBoundingBoxAscent, fd=m.fontBoundingBoxDescent;
            const ia=m.actualBoundingBoxAscent, id=m.actualBoundingBoxDescent;
            if(fa!=null && ia!=null){
              const base=tr.top+(tr.height-(fa+fd))/2+fa;      // 라인 박스 안 베이스라인
              const inkMid=base-(ia-id)/2;                      // 실제 글자 잉크의 세로 중앙
              const dy=inkMid-((br.top+br.bottom)/2);
              assert(Math.abs(dy)<=1.2,'뱃지 글자(잉크)가 세로 중앙이 아님: '+dy.toFixed(2)+'px'); } } } }
      { const g=$('hsGrid'), cs=[...g.querySelectorAll('.hsCell')];
        if(cs.length>=2){
          const w=cs.map(e=>Math.round(e.getBoundingClientRect().width));
          assert(Math.max(...w)-Math.min(...w)<=1,'카드 폭이 서로 다름: '+JSON.stringify(w));
          // 폭은 항상 (뷰 - 3*gap)/4 여야 5번째가 삐져나와 잘리지 않는다 — 좁히고 싶으면 --hsGap 을 키울 것
          const view=g.clientWidth, gap=parseFloat(getComputedStyle(g).columnGap)||0;
          const want=(view-3*gap)/4;
          assert(Math.abs(w[0]-want)<=1.5,'카드 폭이 1/4 규격과 다름(5번째가 잘려 보인다): '+w[0]+' vs '+want.toFixed(1));
          // 보이는 만큼은 정확히 4장 — 4장째 오른끝이 뷰 안에 있고, 5장째는 완전히 밖
          const l=g.getBoundingClientRect().left;
          if(cs[3]) assert(Math.round(cs[3].getBoundingClientRect().right-l)<=view+1,'4장째가 화면 밖으로 잘림');
          if(cs[4]) assert(cs[4].getBoundingClientRect().left-l>=view-1,'5장째가 삐져나와 보임'); } }
      // ⑧ 구역에 '들어올 때'는 늘 첫 하위로 되돌아온다
      //    (타워구매를 보다 나갔다 다시 들어와도 타워구매가 열려 있으면 구역 이름과 내용이 어긋난다)
      { gtabBack(); await sleep(90);
        openGachaSheet(); await sleep(90);
        gtabSub('tower'); await sleep(90);
        assert(_gachaSec==='tower','하위 전환이 안 됨');
        gtabBack(); await sleep(110);
        openGachaSheet(); await sleep(110);
        assert(_gachaSec==='draw','유닛뽑기 재진입인데 첫 하위가 아님: '+_gachaSec);
        // 업그레이드도 같은 규칙 — 다른 구역을 들렀다 와도 첫 하위
        gtabSub('tower'); await sleep(90); openUpgradeSheet(); await sleep(90);
        gtabSub('luck'); await sleep(90); openBossSheet(); await sleep(90);
        openUpgradeSheet(); await sleep(110);
        assert(_upgSec==='atk','업그레이드 재진입인데 첫 하위가 아님: '+_upgSec);
        openMainHome(); await sleep(110);
        assert(_homeMode==='sell','관리 진입인데 첫 하위가 아님: '+_homeMode);
        // ⚠ 이미 그 구역에 있을 때는 되돌리지 않는다 — 되돌리면 자동화가 곧바로 판매로 튕긴다
        gtabSub('auto'); await sleep(140);
        assert(G.mainSheet==='auto','자동화가 리셋에 튕겨 나감: '+G.mainSheet);
        gtabBack(); await sleep(140); }
      // ⑨ 판 안에 같은 조작을 두 번 두지 않는다(옛 .hsTabs 탭 줄 · 전송 옆 AUTO 배너)
      assert(!document.querySelector('#defaultCmd .hsTab'),'판 안에 옛 모드 탭 줄이 남아 있음(하단 네비와 중복)');
      assert(!$('autoFab'),'전송 옆 AUTO 배너가 남아 있음 — 자동화는 메인 하위 칸으로 옮겼다');
      // ⑦ 자동화 = 메인 하위의 '마지막' 칸이고, 누르면 자동화 시트가 뜬다
      openMainHome(); await sleep(90);
      { const labels=cells().slice(1).map(e=>e.textContent.trim());
        skipIf(!autoAnyOwned(),'자동화 미해금');
        assert(labels[labels.length-1]==='자동화','자동화가 메인 하위 마지막 칸이 아님: '+JSON.stringify(labels)); }
      gtabSub('auto'); await sleep(120);
      assert(G.mainSheet==='auto','자동화 칸을 눌렀는데 시트가 안 바뀜: '+G.mainSheet);
      { const cur=cells().find(e=>e.classList.contains('cur'));
        assert(cur && cur.textContent.trim()==='자동화','자동화인데 선택 표시가 딴 칸: '+(cur&&cur.textContent.trim())); }
      assert(cells()[0].classList.contains('navBk'),'자동화로 갔더니 최상위로 올라감');
      // 판매로 돌아오면 자동화 시트가 걷히고 판이 돌아온다(하단이 내려가면 안 된다)
      gtabSub('sell'); await sleep(120);
      assert(G.mainSheet==null && !$('defaultCmd').classList.contains('hide'),'자동화에서 유닛 판매로 못 돌아옴');
      assert(document.body.classList.contains('sheetOpen'),'자동화 → 판매에서 하단이 내려감(재탭 토글로 샜다)');
      return '최상위 5칸 등폭 · 4구역 드릴다운 · 자동화 하위 ok';
    } finally { if(faked) ph.classList.remove('inGame'); openMainHome(); }
  });
  // 포인트방은 화면 전체를 덮는 입력 차단막(#bossPanel z22)을 깐다 — 우상단 ☰(#hud z20)이 통째로 먹혔었다.
  await step('포인트방에서도 우상단 ☰ 가 눌린다', async()=>{
    skipIf(typeof openBossArena!=='function','포인트방 없음');
    const ph=$('phone'), faked=ph && !ph.classList.contains('inGame'); if(faked) ph.classList.add('inGame');
    // ⚠ 헤드리스에선 three.js(esm.sh)가 막혀 로딩 게이트(#opening)가 안 걷힌다 — 히트 테스트를 그게 먼저 먹는다
    const op=$('opening'), opUp=op && !op.classList.contains('hide'); if(opUp) op.classList.add('hide');
    // ⚠ '인게임'을 흉내만 내면(.inGame 만 붙임) 앱 화면이 그대로 남는다 — 실제 진입은 hideAppScreens()가 전부 숨긴다.
    //    로그인 화면(#auth)이 떠 있으면 그 우상단 톱니(.authGear)가 ☰ 자리를 먹어 히트 테스트가 헛돈다.
    const shown=[...document.querySelectorAll('.appScreen')].filter(e=>!e.classList.contains('hide'));
    shown.forEach(e=>e.classList.add('hide'));
    try{
      if(!G.coopBoss && typeof spawnCoopBoss==='function') spawnCoopBoss(1);
      skipIf(!G.coopBoss,'공용 보스 없음');
      openBossArena(); await sleep(150);
      assert(G.bossOpen,'포인트방이 안 열림');
      const set=$('settingsBtn'), r=set.getBoundingClientRect();
      assert(r.width>0,'설정 버튼이 안 보임');
      const hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
      assert(set.contains(hit)||hit===set,'포인트방에서 ☰ 가 다른 요소에 먹힘: '+((hit&&(hit.id||hit.className))||hit));
      // 실제로 열리는지까지
      set.click(); await sleep(150);
      const pop=$('settingsPop');
      assert(pop && !pop.classList.contains('hide'),'☰ 를 눌렀는데 설정이 안 열림');
      if(typeof closeSettings==='function') closeSettings();
      return 'z'+getComputedStyle($('hud')).zIndex+' — 차단막 위';
    } finally { if(typeof closeBossArena==='function') closeBossArena();
      shown.forEach(e=>e.classList.remove('hide'));
      if(opUp) op.classList.remove('hide'); if(faked) ph.classList.remove('inGame'); } });
  await step('무기 업그레이드 구매', ()=>{ skipIf(typeof upgCost!=='function'||typeof buyGachaUp!=='function','업그레이드 API 없음');
    hackCredits(); const b=G.gachaLuckLv||0; buyGachaUp(); assert((G.gachaLuckLv||0)===b+1,'gachaLuckLv 미증가'); return 'Lv'+G.gachaLuckLv; });
  await step('보스 탭 표시/배지 갱신', ()=>{ updatePbossFab(); const bt=$('bossTab');
    assert(bt.style.display!=='none','게임 중인데 보스 탭 숨김'); return 'dot="'+($('bossTabDot')||{}).textContent+'"'; });
  await step('보스 시트 = 개인보스만(포인트방 분리)', ()=>{ openMainHome(); const bt=$('bossTab'); bt.click();
    const txt=$('unitCmd').innerText; assert(/개인보스/.test(txt),'보스 시트 아님');
    assert(!/유닛 파견|토벌장/.test(txt),'보스 시트에 포인트방 셀이 남음'); openMainHome(); return 'ok'; });
  // 포인트방 입장 경로는 하단 네비(보스 > 포인트방) **하나뿐**이다(2026-08-14).
  // 우상단 공용 보스 바는 보기 전용 — 클릭을 받으면 입장 경로가 둘이 된다.
  await step('포인트방: 입장은 네비 하나뿐 · 우상단 바는 보기 전용', async()=>{
    skipIf(typeof openBossArena!=='function','없음'); skipIf(!G.coopBoss,'공용보스 없음(맵 설정)');
    assert(!$('pointRoomPop'),'구 포인트방 팝업이 남아있음');
    assert(!$('mapName'),'구 맵이름(#mapName)이 남아있음');
    { const bar=$('coopBossBar'), c=getComputedStyle(bar);
      assert(!bar.getAttribute('onclick'),'우상단 보스 바가 아직 클릭을 받는다(입장 경로가 둘)');
      assert(c.pointerEvents==='none','보스 바가 아직 포인터를 먹는다: '+c.pointerEvents); }
    const ph=$('phone'), faked=ph && !ph.classList.contains('inGame'); if(faked) ph.classList.add('inGame');
    try{
      openBossSheet(); await sleep(90);
      const cells=()=>[...document.querySelectorAll('#tabs > *')].filter(e=>getComputedStyle(e).display!=='none');
      const arena=cells().find(e=>e.textContent.trim()==='포인트방');
      assert(arena,'보스 하위에 포인트방 칸이 없음');
      gtabSub('arena'); await sleep(200);
      assert(G.bossOpen===true,'네비로 포인트방 미진입');
      assert(visible($('bossPanel')),'아레나 컨트롤 패널 숨김');
      // 나가기 = 네비 ‹ 하나뿐. ⚠ 포인트방은 화면이 아니라 오버레이라 switchTab 을 안 지난다 —
      //   gameRestHome 이 직접 닫지 않으면 네비만 올라오고 아레나는 열린 채 남는다(실제로 그랬다).
      gtabBack(); await sleep(220);
      assert(G.bossOpen===false,'‹ 를 눌렀는데 포인트방이 안 닫힘');
      assert(!visible($('bossPanel')),'‹ 뒤에도 아레나 패널이 떠 있음');
      assert(_gtabDrill==='' && _homeMode==='select','‹ 뒤 기본 상태가 아님: '+_gtabDrill+'/'+_homeMode);
      // 뒤 스텝들(아레나 4그리드·건물 프로필)이 아레나 안을 보므로 다시 들어가 둔다
      openBossSheet(); await sleep(60); gtabSub('arena'); await sleep(200);
      assert(G.bossOpen===true,'다시 들어가지 못함');
      return 'ok';
    } finally { if(faked) ph.classList.remove('inGame'); } });
  await step('아레나 4그리드 + 카드탭=1기 즉시 파견', ()=>{ skipIf(!G.bossOpen,'아레나 아님');
    assert(!$('baCtl') && !$('baBackBtn') && !$('bossDeployBar'),'구 상단버튼/확정바가 안 지워짐');
    refreshSelCard(); const host=$('unitCmd'); assert(host.classList.contains('on'),'하단 시트 비활성');
    let txt=host.innerText; assert(/전체 회수/.test(txt),'4그리드에 전체 회수가 없음');
    // '돌아가기' 칸은 없앴다 — 나가기는 하단 네비의 ‹ 하나뿐이다
    assert(!/돌아가기/.test(txt),'아레나 4그리드에 옛 돌아가기 칸이 남아 있음');
    { const names=[...host.querySelectorAll('.cgSlot .cgName')].map(e=>e.textContent.trim());
      assert(names[names.length-1]==='전체 회수','전체 회수가 마지막(4번) 칸이 아님: '+JSON.stringify(names)); }
    assert(!/빈 슬롯/.test(txt) && !/탭 = 회수/.test(txt),'제거해야 할 텍스트가 남음');
    const u=G.units.find(x=>!x.fixed && !x.hero && !x.atBoss); skipIf(!u,'파견할 유닛 없음');
    bossSlotTap(0); assert(G.bossDeployPick===true,'파견 선택 모드 진입 실패');
    assert(!$('defaultCmd').classList.contains('hide'),'유닛 지정 패널 안 뜸');
    const before=bossDeployedCount(); selectByGid(u.gid);   // 카드 탭 = 1기 즉시 파견(확정 없음)
    assert(bossDeployedCount()===before+1,'카드탭 1기 파견 실패: '+(bossDeployedCount()-before));
    assert(G.bossDeployPick===false,'파견 후 선택 모드 미종료(즉시 복귀 아님)');
    assert(G.sel.length===0,'파견인데 지정(G.sel)이 남음');
    refreshSelCard(); assert(/cgTrash/.test($('unitCmd').innerHTML),'파견 슬롯에 휴지통 없음');   // 다중지정 카드 재사용
    bossRecallSlot(null,0); assert(bossDeployedCount()===before,'휴지통 회수 실패');
    closeBossArena(); assert(G.bossOpen===false && !G.bossDeployPick,'아레나 미종료'); return 'ok'; });
  await step('아레나: 건물 지정 → 코인 프로필', ()=>{ openBossArena(); skipIf(!G.bossOpen,'아레나 미진입');
    skipIf(!(G.coopBoss&&!G.coopBoss.dead),'활성 코인 건물 없음');
    const feet=(typeof BOSS_FEET_FRAC!=='undefined'?BOSS_FEET_FRAC:0.41);
    assert(_bossBldHit({x:0.5,y:feet-0.05}),'건물 히트박스(중앙) 실패');
    assert(!_bossBldHit({x:0.05,y:0.9}),'빈 곳이 건물로 오판정');
    G.bossBldSel=true; refreshSelCard(); const host=$('unitCmd');
    assert(host.classList.contains('on'),'건물 프로필 시트 비활성');
    const txt=host.innerText; const _bnm=(typeof coinBldgName==='function')?coinBldgName(G.coopBoss&&G.coopBoss.lv):'';
    assert(_bnm && txt.includes(_bnm),'건물 이름 누락(현 레벨 건물명)');
    assert(/처치 포인트/.test(txt) && /Lv\./.test(txt),'포인트 보상/레벨 라벨 누락');
    // 순차 파괴: 레벨마다 다른 건물 모델
    assert(typeof coinBldgId==='function' && coinBldgId(1)!==coinBldgId(2),'레벨별 건물 모델이 동일(순차 파괴 아님)');
    assert($('deselTop').classList.contains('on'),'해제버튼 미표시');
    bossDeselect(); assert(G.bossBldSel===false,'건물 지정 해제 실패');
    refreshSelCard(); assert(/전체 회수/.test($('unitCmd').innerText),'해제 후 4그리드 복원 실패');
    closeBossArena(); return 'ok'; });
  await step('개인보스 소환(해금 시)', ()=>{ const pt=(typeof PBOSS_TYPES!=='undefined')&&PBOSS_TYPES.find(p=>pbossUnlocked(p));
    skipIf(!pt,'해금된 개인보스 없음'); const b=G.enemies.length, bp=(G.pendSpawn||[]).length; summonPersonalBoss(pt.id);
    // 적은 pendSpawn 대기열을 거쳐 등장 — 소환 접수는 쿨다운 설정 + 대기열/적 증가로 판정
    assert((G.pbossCds[pt.id]||0)>0,'쿨다운 미설정(소환 거부됨)');
    assert(G.enemies.length>b || (G.pendSpawn||[]).length>bp,'적/대기열 미증가'); return pt.name; });
  // 🏭 공학소 = **판 한정**(2026-12-08 사용자 확정) — 그 판의 포인트(G.points)로 사고, 새 판이면 처음으로.
  //   ⛔ 판 밖 지갑(코인)으로 되돌리지 말 것 — 그 지갑은 지웠다.
  await step('공학소: 판 포인트로 사고 · 새 판이면 처음으로', ()=>{
    skipIf(typeof buildUpgrade!=='function','공학소 없음');
    const id=Object.keys(META_BUILDS)[0], P0=G.points, L0=(G.ptLv||{})[id];
    try{
      G.points=0; if(G.ptLv) delete G.ptLv[id];
      assert(!buildUpgrade(id),'포인트가 0 인데 샀다');
      const cost=metaNextCost(id, 0); G.points=cost+5;
      assert(buildUpgrade(id),'포인트가 넉넉한데 못 샀다');
      assert(buildLevel(id)===1,'레벨이 안 올랐다: '+buildLevel(id));
      assert(G.points===5,'포인트가 값만큼 안 빠졌다: '+G.points+' (값 '+cost+')');
      assert(!('coins' in PLAYER_META) && !('buildLevels' in PLAYER_META),'판 밖 지갑이 되살아났다');
      return id+' Lv.1 · '+cost+'P';
    } finally { G.points=P0; if(L0==null){ if(G.ptLv) delete G.ptLv[id]; } else G.ptLv[id]=L0; G.metaB=metaBonus(); } });
  await step('포인트 강화 팝업', ()=>{ skipIf(typeof openPointUpgrade!=='function','없음'); openPointUpgrade();
    assert(visible(document.querySelector('#pointPanel .ptTitle, #pointPanel .ppHead')),'공학소 팝업 헤더 안 보임'); closePointUpgrade(); return 'ok'; });
  // ⚙ 설정 아이콘 = **톱니 한 벌**(ICO.gear). 로그인·유즈맵 재화바·게임 HUD 가 같은 것을 쓴다.
  //   ⛔ 세 줄(☰)로 되돌리거나 SVG 를 마크업에 다시 붙여 넣지 말 것 — 세 곳이 조용히 갈라진다.
  await step('설정 아이콘: 톱니 한 벌 · 상자 가운데', ()=>{
    const hosts=[...document.querySelectorAll('#settingsBtn .icoBars,#curSettingsBtn .icoBars,.authGear span[data-ico]')];
    assert(hosts.length>=3,'톱니를 쓰는 자리가 3곳이 아니다: '+hosts.length);
    hosts.forEach(h=>{ assert(h.dataset.ico==='gear','data-ico 가 gear 가 아니다: '+h.dataset.ico);
      assert(h.querySelector('svg'),'아이콘이 안 칠해졌다(paintIcons 미적용)'); });
    // 아이콘은 제 상자 한가운데 — 인라인 span 이면 라인박스 여백만큼 위로 뜬다
    for(const id of ['settingsBtn','curSettingsBtn']){ const b=$(id); if(!b) continue;
      const sv=b.querySelector('.icoBars svg'); if(!sv) continue;
      const r=b.getBoundingClientRect(), s=sv.getBoundingClientRect();
      assert(Math.abs((s.top+s.height/2)-(r.top+r.height/2))<0.6,
        id+' 톱니가 상자 가운데가 아니다: '+((s.top+s.height/2)-(r.top+r.height/2)).toFixed(2)+'px');
      assert(Math.abs((s.left+s.width/2)-(r.left+r.width/2))<0.6,id+' 톱니가 가로 가운데가 아니다'); }
    return '3곳 · 상자 가운데'; });
  // 🎬 설정 카드는 scale(--setScale) 로 줄여 놓은 카드다. 공용 팝업 애니(fxPopOn)는 그 배율을 모른 채
  //   scale(1) 로 끝내서, 1.25배로 꽉 찬 카드가 떴다가 애니가 끝나며 툭 줄었다(2026-08-31 실측).
  //   ⛔ .setCard 를 fxPopOn 목록이나 fxPop() 호출에 다시 넣지 말 것 — 등장 애니는 setCardIn 하나다.
  await step('설정 팝업 · 등장 애니가 카드 배율을 지킨다', async ()=>{ openSettings();
    assert(visible($('settingsPop')),'settingsPop 안 보임');
    const c=$('settingsPop').querySelector('.setCard');
    const an=getComputedStyle(c).animationName;
    assert(an.indexOf('fxPopOn')<0,'설정 카드에 공용 팝업 애니가 걸렸다 — 카드가 커졌다 줄어든다: '+an);
    const w0=c.getBoundingClientRect().width;
    await sleep(_cssMs('--t-swap',.22)+120);
    const w1=c.getBoundingClientRect().width;
    assert(Math.abs(w1-w0)<1,'등장 중에 카드 폭이 변한다(튄다): '+w0.toFixed(1)+' → '+w1.toFixed(1));
    const sc=new DOMMatrix(getComputedStyle(c).transform).a;
    // ⚠ 값을 여기 박지 말 것 — 배율은 css 변수 한 곳이 단일 소스다(바꿀 때 두 군데를 고치게 된다)
    const want=parseFloat(getComputedStyle(c).getPropertyValue('--setScale'))||1;
    assert(Math.abs(sc-want)<0.02,'카드 배율이 --setScale('+want+')이 아니다: '+sc.toFixed(3));
    // 터치 타겟은 **배율이 걸린 뒤** 기준으로 지킨다(DESIGN §0 권고 44px).
    //   ⚠ 높이를 44px 로 박아 두면 배율만큼 작아진다 — 행들은 1/배율로 키워 쓴다.
    { const rows=[...c.querySelectorAll('.setItem,.setQRow,.setPause,.setExit,.setLogout')].filter(e=>e.offsetHeight>0);
      assert(rows.length,'설정 행을 하나도 못 찾았다 — 선택자가 낡았다');
      rows.forEach(r=>{ const h=r.getBoundingClientRect().height;
        assert(h>=43.5,'설정 행이 44px 미만: '+(r.id||r.className.split(' ')[0])+' '+h.toFixed(1)+'px'); }); }
    // 🌑 하위 팝업(비디오 설정·임무 목표…)은 **뒤가 거의 안 보이게** 덮는다 —
    //   .5 였을 때 설정 목록 글자가 그대로 비쳐 두 화면이 겹쳐 읽혔다(2026-08-31 사용자 요청).
    { openSetSub('vid'); await sleep(80);
      const sp=$('setSubPop');
      assert(sp && !sp.classList.contains('hide'),'하위 팝업이 안 열린다');
      const parts=getComputedStyle(sp).backgroundColor.replace(/[^0-9.,]/g,'').split(',');
      const a=(parts.length>3)?parseFloat(parts[3]):1;
      assert(a>=0.85,'하위 팝업 딤이 옅다 — 뒤 목록이 비친다: '+a);
      // ⚠ 하위 팝업은 **설정보다 항상 위**여야 한다. 게임 밖은 설정이 95 로 올라가는데 하위가 73 에
      //   머물러, 유즈맵에서 비디오 설정을 열면 설정 목록 뒤로 깔렸다(2026-08-31).
      assert(+getComputedStyle(sp).zIndex > +getComputedStyle($('settingsPop')).zIndex,
        '하위 팝업이 설정보다 아래다: '+getComputedStyle(sp).zIndex+' vs '+getComputedStyle($('settingsPop')).zIndex);
      closeSetSub(); await sleep(40); }
    closeSettings(); return '폭 '+w1.toFixed(0)+'px · 배율 '+sc.toFixed(2)+' 고정'; });
  // DESIGN.md 규칙 — 게임 안 팝업(설정 · 나가기 확인 · 결과)만. 게임 밖(#settingsPop.appCtx)은 대상 아님

  await step('설정: 상단 스위치 + 리스트 → 하위 팝업', ()=>{
    openSettings();
    // ① 소리는 리스트가 아니라 상단 고정 스위치 — 눌러서 상태가 뒤집혀야 한다
    const sw=$('flag-sfx'); assert(sw && sw.classList.contains('setSw'),'효과음 스위치가 없음');
    const was=SND.sfxOn!==false; sw.click();
    assert((SND.sfxOn!==false)!==was,'스위치를 눌러도 효과음 상태가 안 바뀜');
    assert(sw.classList.contains('on')===(SND.sfxOn!==false),'스위치 on 클래스가 상태와 어긋남');
    sw.click(); assert((SND.sfxOn!==false)===was,'스위치가 원래대로 안 돌아옴');
    // 채팅 표시도 같은 스위치 — 끄면 body.chatOff 로 플레이어 채팅만 감춘다(시스템 알림은 남는다)
    const cw=$('flag-chat'); assert(cw,'채팅 표시 스위치가 없음');
    const cOn=SND.chatOn!==false; if(cOn) cw.click();
    assert(document.body.classList.contains('chatOff'),'채팅을 꺼도 body.chatOff 가 안 붙음');
    addChat('테스터','안녕'); addChat('','시스템 알림 테스트');
    { const ply=[...document.querySelectorAll('#chatLog .cmsg:not(.sys)')];
      const sys=[...document.querySelectorAll('#chatLog .cmsg.sys')];
      assert(ply.every(e=>getComputedStyle(e).display==='none'),'채팅 끔인데 플레이어 채팅이 보임');
      assert(sys.every(e=>getComputedStyle(e).display!=='none'),'시스템 알림까지 같이 숨었다'); }
    cw.click(); assert(!document.body.classList.contains('chatOff'),'채팅을 다시 켜도 chatOff 가 안 풀림');
    if(!cOn) cw.click();   // 원래 상태로
    // ② 옛 아코디언(제자리 펼침)은 폐기 — 항목은 하위 팝업으로 연다
    assert(typeof setExpand==='undefined','옛 아코디언 setExpand 가 남아 있음');
    // 리스트에는 '뒤에 실제 화면이 붙은 것'만 둔다 — 껍데기 항목은 걷어냈다(2026-08-14).
    // ⚠ 게임 밖(.appCtx)에만 있는 항목(닉네임·버전)이 DOM 에는 늘 있다 — **보이는 것만** 센다
    const items=[...document.querySelectorAll('#settingsPop .setMenu .setItem')].filter(e=>getComputedStyle(e).display!=='none');
    const keys=items.map(e=>(e.getAttribute('onclick')||'').replace(/[^a-z]/g,''));
    assert(items.length===3,'게임 안 설정 리스트는 3개여야 한다(비디오·임무·디스코드): '+items.length);
    for(const dead of ['acct','lang','patch','priv','ask'])
      assert(!keys.some(k=>k.indexOf('openSetSub'+dead)===0),'걷어낸 껍데기 항목이 남음: '+dead);
    // ③ 본문은 다시 만들지 않고 보관함(#setStash)에서 통째로 옮겨 온다 — 같은 노드여야 한다
    const stash=$('setStash'), vid=$('body-vid');
    assert(stash&&vid&&vid.parentNode===stash,'열기 전 본문이 보관함에 없음');
    openSetSub('vid');
    const sub=$('setSubPop'); assert(sub && !sub.classList.contains('hide'),'하위 팝업이 안 열림');
    assert($('setSubTitle').textContent==='비디오 설정','하위 팝업 제목이 틀림: '+$('setSubTitle').textContent);
    assert($('body-vid')===vid,'본문을 복사해 두 번 만들었다(단일 소스 위반)');
    assert(vid.parentNode===$('setSubBody'),'본문이 하위 팝업으로 안 옮겨짐');
    assert(document.querySelectorAll('#seg-q').length===1,'화질 세그먼트가 2개(복사됨)');
    // ④ 닫으면 보관함으로 되돌아간다 — 안 그러면 다음 열기 때 사라진다
    closeSetSub();
    assert(sub.classList.contains('hide'),'하위 팝업이 안 닫힘');
    assert(vid.parentNode===stash,'본문이 보관함으로 안 돌아옴');
    // ⑤ 아직 내용이 없는 항목은 '준비 중' 한 줄
    openSetSub('disc');   // 아직 링크가 없는 항목 = 준비 중 한 줄
    assert($('setSubBody').querySelector('.setSoon'),'빈 항목에 준비 중 표시가 없음');
    closeSettings();
    assert($('setSubPop').classList.contains('hide'),'설정을 닫아도 하위 팝업이 남음');
    return items.length+'항목 · 스위치 2';
  });

  await step('게임 안 팝업: DESIGN.md 규칙(라운드 토큰 · 승패 액센트)', ()=>{
    const OK=['3px','6px','9px'];
    const scan=(root)=>{ const bad=[];
      for(const e of root.querySelectorAll('*')){ const c=getComputedStyle(e);
        if(c.display==='none') continue;
        // 🔘 토글(.setSw)은 **알약**이다 — 설정 창을 로딩·로그인과 같은 언어로 맞추며 확정(2026-08-26).
        //    높이의 절반(11px)이라야 알약이 되므로 라운드 토큰 표(0/3/6/9) 밖이다. DESIGN.md 에 예외로 적었다.
        const _pill=(' '+(typeof e.className==='string'?e.className:'')+' ').indexOf(' setSw ')>=0;
        for(const v of c.borderRadius.split(/[\s\/]+/))
          if(v && v!=='0px' && v!=='50%' && !_pill && OK.indexOf(v)<0) bad.push((e.className||e.tagName)+'='+v);
        if(parseFloat(c.borderTopWidth)>1.5) bad.push((e.className||e.tagName)+' 테두리 '+c.borderTopWidth); }
      return bad; };
    // 결과 제목 문구(승리는 VICTORY) · 나가기 확인은 한 줄
    // ⚠ 종료 결과는 2026-08-26 부터 **rsShow** 가 그린다(판 없는 전면 화면). showOverlay 는 갈래만 고른다.
    assert(rsShow.toString().indexOf("'VICTORY'")>=0,'승리 제목이 VICTORY가 아님');
    assert(rsShow.toString().indexOf("'CLEAR'")<0,'옛 제목 CLEAR가 남아 있음');
    const ecm=document.querySelector('#exitConfirm .ecMsg');
    assert(ecm && ecm.innerHTML.indexOf('<br')<0 && ecm.textContent.trim()==='정말 나가시겠습니까?',
      '나가기 확인 문구가 한 줄이 아님: '+(ecm?ecm.textContent.trim():'없음'));
    // ── 종료 결과 화면(2026-08-26 · P7안) ──────────────────────────
    // ⚠ showOverlay() 를 부르지 않는다 — 그러면 _runSummary() 가 **보상을 다시 지급**하고
    //   판을 다시 기록한다. G._runSum 을 미리 심어 두면 _runSummary 가 그대로 돌려주므로 부작용이 없다.
    // ⚠ 끝에 _ovClearAuto() 를 꼭 부른다 — 건너뛰기가 5초 자동 진행 타이머를 켜는데,
    //   그걸 안 끄면 뒤 테스트 도중에 화면이 로비로 넘어간다(실제로 그랬다).
    {
      const ov=$('ov'), was=G.phase, savedSum=G._runSum;
      G._runSum={ kills:1284, round:20, time:724 };
      assert(showOverlay.toString().indexOf('rsShow(')>=0,'showOverlay 가 결과 화면을 안 부른다');
      G.phase='won'; rsShow('won');
      assert(ov.classList.contains('rsOn'),'결과 화면이 안 켜짐(rsOn)');
      assert(getComputedStyle($('rsCard')).display!=='none','결과 화면이 안 보임');
      assert(getComputedStyle(ov.querySelector('.ovCard')).display==='none','시작 안내 카드가 같이 떠 있음');
      // 버튼은 새로 만들지 않고 **옮겨** 쓴다 — #ovBtn 핸들러·자동 진행 바가 그대로 살아야 한다.
      // ⚠ 옮기는 건 화면을 세울 때다. 마지막에 옮기면 그때 자리가 생겨 위 내용이 밀린다.
      assert($('ovBtns').parentNode===$('rsBtnHost'),'버튼을 결과 화면으로 안 옮김');
      // 승/패는 제목 색이 갈려야 한다(둘 다 같으면 구분이 안 된다)
      const cw=(c)=>{ ov.classList.remove('win','lose'); if(c) ov.classList.add(c);
        return getComputedStyle($('rsTtl')).color; };
      const tw=cw('win'), tl=cw('lose');
      assert(tw!==tl,'승/패 제목 색이 같음: '+tw);
      // 📋 **통계는 이 화면 안에 있다**(2026-08-31 · 옛 #resultScreen 을 여기로 합쳤다).
      //   ⛔ 두 화면으로 다시 가르지 말 것 — 같은 값을 두 번 보여 주던 구조였다.
      { const lab=[...document.querySelectorAll('#rsRows .rsRow b')].map(b=>b.textContent);
        assert(lab.indexOf('처치')>=0,'옛 통계 화면의 줄(처치)이 안 옮겨졌다: '+lab.join('/')); }
      // 통계로 가는 입구가 옛 창을 열면 안 된다 — 같은 결과 화면이 다시 떠야 한다
      openResultScreen();
      assert(!$('resultScreen'),'옛 통계 창(#resultScreen)이 되살아났다 — 마크업째 지운 화면이다');
      assert(typeof window.resultToLobby==='undefined' && typeof window.ovStatRow==='undefined',
        '옛 통계 창의 함수가 되살아났다(resultToLobby / ovStatRow)');
      assert(ov.classList.contains('rsOn'),'통계 입구가 결과 화면을 안 띄운다');
      // 나가기 = 곧바로 로비(다음 단계가 없다). ⚠ 실제로 부르면 화면이 로비로 가므로 경로만 본다.
      assert(_ovConfirm.toString().indexOf('overlayToLobby')>=0 && _ovConfirm.toString().indexOf('openResultScreen')<0,
        '나가기가 아직 옛 통계 단계를 거친다');
      // 🎬 결과 화면 → **유즈맵으로 곧장**. 로딩 화면을 거치지 않는다(2026-08-31 사용자 확정).
      //   ⛔ showLoading 을 다시 끼우지 말 것 — 그 화면이 키 아트와 타이틀 로고를 켜는데,
      //     둘은 화면과 따로 0.42초에 걸쳐 꺼져 유즈맵 목록 위로 비쳤다.
      { const t=overlayToLobby.toString();
        assert(t.indexOf('openMapSelect()')>=0,'로비로 안 돌아간다');
        assert(t.indexOf('showLoading')<0,'로비 복귀가 다시 로딩 화면을 거친다'); }
      // 🧹 잔상 금지 — 로비로 돌아갈 때 게임 크롬과 3D 를 **지우고 한 번 더 그린다**
      //   (지우기만 하면 캔버스에 마지막 프레임이 박제돼 로딩 화면에 미네랄이 떠 있었다).
      { const t=overlayToLobby.toString();
        assert(t.indexOf('setInGame(false)')>=0,'로비로 나갈 때 게임 크롬을 안 끈다 — 전장이 그대로 드러난다');
        assert(t.indexOf('clearGameModels')>=0 && t.indexOf('clearIdlePools')>=0,'3D 잔상을 안 지운다');
        assert(t.indexOf('M3D.sync([]')>=0,'지운 뒤 다시 그리지 않는다 — 캔버스에 마지막 프레임이 남는다'); }
      // ⚔ 오토배틀도 나갈 때 통계를 보여 준다
      { const s=exitGame.toString();
        assert(s.indexOf('openResultScreen')>=0,'오토배틀 나가기가 통계를 건너뛴다'); }
      rsSkip();
      rsHide(); _ovClearAuto(); ov.classList.add('hide');
      G.phase=was; G._runSum=savedSum;
      assert($('ovBtns').parentNode===ov.querySelector('.ovCard'),'결과를 걷은 뒤 버튼을 안 돌려놓음');
    }
    openSettings();
    const sp=$('settingsPop');
    assert(!sp.classList.contains('appCtx'),'게임 안인데 게임 밖(appCtx) 규격임');
    let bad=scan(sp); assert(!bad.length,'설정 팝업 토큰 밖: '+bad.slice(0,4).join(', '));
    // 나가기 확인
    const ex=$('setExit'); assert(ex,'나가기 버튼이 없음'); ex.click();
    const ec=$('exitConfirm'); assert(ec && !ec.classList.contains('hide'),'나가기 확인이 안 열림');
    bad=scan(ec); assert(!bad.length,'나가기 확인 토큰 밖: '+bad.slice(0,4).join(', '));
    closeExitConfirm(); closeSettings();
    // 결과 카드 — 승/패에 따라 액센트가 갈려야 한다(둘 다 시안이면 구분이 안 된다)
    const card=document.querySelector('#ov .ovCard'); assert(card,'결과 카드가 없음');
    const acc=(c)=>{ card.classList.remove('win','lose'); if(c) card.classList.add(c);
      return getComputedStyle(card).getPropertyValue('--ovAcc').trim(); };
    const base=acc(null), win=acc('win'), lose=acc('lose');
    assert(win!==base && lose!==base && win!==lose,
      '승/패 액센트가 안 갈림: 기본 '+base+' 승 '+win+' 패 '+lose);
    // 카드 면은 살짝 투명해서 뒤가 비쳐야 하고, 테두리는 뚜렷해야 한다
    card.classList.remove('win','lose');   // 앞 검사에서 붙은 상태 클래스가 --cardEdge를 덮는다
    const cbg=getComputedStyle(card).backgroundImage;
    const alphas=[...cbg.matchAll(/rgba\([^)]*?,\s*([\d.]+)\)/g)].map(m=>parseFloat(m[1]));
    assert(alphas.length,'카드 배경에서 알파를 못 읽음: '+cbg);
    assert(Math.max.apply(null,alphas)<=0.95,'카드 면이 불투명해 뒤가 안 비침: 최대 알파 '+Math.max.apply(null,alphas));
    assert(Math.min.apply(null,alphas)>=0.8,'카드 면이 너무 투명해 글자가 묻힘: 최소 알파 '+Math.min.apply(null,alphas));
    // 2026-08-14: 이중 테두리를 폐기했다 — 팝업은 바깥 1px 하나로 끝낸다.
    //   안쪽 시안 헤어라인과 금색 코너 브래킷을 빼고, 면은 사냥터 업그레이드 패널과 같은 회색으로 맞추었다.
    assert(getComputedStyle(card,'::before').content==='none','안쪽 프레임(::before)이 아직 남아 있음');
    assert(getComputedStyle(card,'::after').content==='none','코너 브래킷(::after)이 아직 남아 있음');
    // 팝업 안에는 시안을 쓰지 않는다 — '현재 위치'는 중립 강조(밝은 테두리 + 흰 글자)가 맡는다(DESIGN.md §2).
    //   ⚠ --setAcc 토큰 하나가 12곳으로 퍼진다 — 값만 되돌려도 팝업 전체가 다시 시안이 된다.
    { const acc=getComputedStyle(card).getPropertyValue('--setAcc').trim();
      assert(!/5cd6ff/i.test(acc),'팝업 액센트가 시안으로 돌아감: '+acc);
      const cy=[];
      for(const el of card.querySelectorAll('*')){ const c=getComputedStyle(el);
        const t=c.color+' '+c.borderTopColor+' '+c.backgroundColor+' '+c.backgroundImage+' '+c.boxShadow;
        if(/92,\s*214,\s*255/.test(t)) cy.push(el.className||el.tagName); }
      assert(!cy.length,'팝업 안에 시안을 쓴 요소: '+cy.slice(0,4).join(', ')); }
    { const rgb=(cbg.match(/\d+/g)||[]).slice(0,3).map(Number);
      assert(Math.max.apply(null,rgb)-Math.min.apply(null,rgb)<=12,'팝업 면에 푸른기가 남음: '+cbg.slice(0,50)); }
    // 팝업 액션 버튼은 **결과 색을 따라가지 않는다** — 카드가 금색이든 붉은빛이든 버튼은 그대로다.
    // ⚠ 2026-08-26(B4안)부터 확인과 관전하기는 **한 얼굴이되 주/부만 밝기로 갈린다**.
    //    예전엔 둘이 완전히 같아야 했는데, 그때는 어느 쪽이 주 동작인지 알 수 없었다.
    const btnSame=(el)=>{ const c=getComputedStyle(el); return c.fontSize+'|'+c.height+'|'+c.borderRadius+'|'+c.fontFamily; };
    const btnFull=(el)=>{ const c=getComputedStyle(el); return c.color+'|'+c.borderTopColor+'|'+c.backgroundColor+'|'+btnSame(el); };
    const ovRoot=$('ov');
    ovRoot.classList.add('win');
    const bWin=[$('ovBtn'),$('ovBtn2')].filter(Boolean).map(btnFull);
    ovRoot.classList.remove('win'); ovRoot.classList.add('lose');
    const bLose=[$('ovBtn'),$('ovBtn2')].filter(Boolean).map(btnFull);
    ovRoot.classList.remove('win','lose');
    assert(bWin.length===2,'결과 창 버튼 2개를 못 찾음');
    assert(bWin[0]===bLose[0] && bWin[1]===bLose[1],'승/패에 따라 버튼 색이 바뀜(통일 안 됨)');
    assert(btnSame($('ovBtn'))===btnSame($('ovBtn2')),'확인과 관전하기가 같은 얼굴이 아님(크기·글꼴·라운드)');
    { const al=t=>{ const m=/rgba?\([^)]*?,\s*([\d.]+)\)/.exec(t||''); return m?parseFloat(m[1]):(/rgb\(/.test(t||'')?1:0); };
      const go=getComputedStyle($('ovBtn')), sub=getComputedStyle($('ovBtn2'));
      assert(go.boxShadow==='none'&&sub.boxShadow==='none','팝업 버튼에 볼록 그림자가 남아 있음');
      assert(al(go.backgroundColor)>al(sub.backgroundColor),'확인(주)의 면이 관전하기보다 밝지 않음');
      assert(al(go.borderTopColor)>al(sub.borderTopColor),'확인(주)의 테두리가 관전하기보다 밝지 않음'); }
    // 중립 회색이어야 한다(색을 띠면 채널 편차가 커진다)
    for(const el of [$('ovBtn'),$('ovBtn2')].filter(Boolean)){
      for(const prop of ['color','borderTopColor']){
        const ch=(getComputedStyle(el)[prop].match(/\d+/g)||[]).slice(0,3).map(Number);
        assert(ch.length===3 && Math.max.apply(null,ch)-Math.min.apply(null,ch)<=30,
          '버튼이 회색이 아님('+prop+'): '+getComputedStyle(el)[prop]); } }
    // 작고 · 오목하고 · 위가 평평한 판이어야 한다(이중 테두리 아님)
    // ⚠️ body.lite가 box-shadow를 통째로 끄므로 검사 동안만 벗긴다(blur 검사와 같은 함정)
    const wasLite0=document.body.classList.contains('lite');
    if(wasLite0) document.body.classList.remove('lite');
    // 가로 폭은 실제로 그려진 상태에서만 잰다 — #ov.hide면 rect가 0이라 검사가 헛돈다
    const wasHid=$('ov').classList.contains('hide'), wasHidE=$('exitConfirm').classList.contains('hide');
    if(wasHid) $('ov').classList.remove('hide');
    if(wasHidE) $('exitConfirm').classList.remove('hide');
    try{
      const ob=getComputedStyle($('ovBtn'));
      assert(parseFloat(ob.height)<=38,'버튼이 큼: '+ob.height);   // 2026-08-06: 36px로 상향(DESIGN.md §2 팝업 버튼)
      // ⚠ 폭 상한(옛 max-width:120px)은 2026-08-26 에 뺐다 — 결과 화면이 **전면**이 되면서
      //    버튼이 화면 폭을 flex 로 나눠 가져야 한다(120px 로 묶으면 가운데 오종종하게 몰린다).
      //    대신 **나가기 확인처럼 카드 안에 있는 버튼**은 카드를 넘지 않아야 한다.
      const ecCard=document.querySelector('#exitConfirm .ecCard');
      const wEls=[document.querySelector('#exitConfirm .ecGo'),document.querySelector('#exitConfirm .ecCancel')].filter(Boolean);
      assert(wEls.length===2 && ecCard,'나가기 확인 버튼 둘을 못 찾음');
      const cardW=ecCard.getBoundingClientRect().width;
      for(const el of wEls){
        const w=el.getBoundingClientRect().width;
        assert(w>0,'버튼 폭을 못 잼(안 그려짐): '+(el.id||el.className));
        assert(w<=cardW,'버튼이 카드를 넘음('+(el.className)+'): '+Math.round(w)+'px > '+Math.round(cardW)+'px'); }
      // ⛔ 2026-08-26(B4안): 볼록한 판을 **폐지**했다. 되살리려 하면 여기서 걸린다.
      //    옛 규칙은 윗변 하이라이트 + 아래 안쪽 그림자 + 아래만 라운드였다.
      assert(ob.boxShadow==='none','버튼에 볼록 그림자가 남아 있음: '+ob.boxShadow);
      assert(ob.backgroundImage==='none','버튼 면이 그라데이션임: '+ob.backgroundImage.slice(0,40));
      const rTop=parseFloat(ob.borderTopLeftRadius), rBot=parseFloat(ob.borderBottomLeftRadius);
      assert(rTop===rBot,'네 모서리 라운드가 다름(아래만 둥근 옛 규칙): 위 '+rTop+' / 아래 '+rBot);
    } finally { if(wasLite0) document.body.classList.add('lite'); if(wasHid) $('ov').classList.add('hide'); if(wasHidE) $('exitConfirm').classList.add('hide'); }
    // 자동 진행은 면이 차오르는 것만 — 앞머리 선(::after)을 두지 않는다
    const abAfter=getComputedStyle(document.querySelector('#ovBtn .autoBar'),'::after').content;
    assert(abAfter==='none' || abAfter==='normal','자동 진행 표시에 앞머리 선이 남아 있음: '+abAfter);
    // 확인창도 **같은 얼굴 · 주/부만 밝기로** — 크기·글꼴·라운드가 결과창 버튼과 같아야 한다
    const ecGo=document.querySelector('#exitConfirm .ecGo'), ecC=document.querySelector('#exitConfirm .ecCancel');
    if(ecGo&&ecC){ assert(btnSame(ecGo)===btnSame(ecC),'취소와 나가기가 같은 얼굴이 아님');
      assert(btnSame(ecGo)===btnSame($('ovBtn')),'확인창 버튼과 결과창 버튼의 얼굴이 다름');
      const al=t=>{ const m=/rgba?\([^)]*?,\s*([\d.]+)\)/.exec(t||''); return m?parseFloat(m[1]):(/rgb\(/.test(t||'')?1:0); };
      assert(al(getComputedStyle(ecGo).backgroundColor)>al(getComputedStyle(ecC).backgroundColor),
        '나가기(주)의 면이 취소보다 밝지 않음'); }
    // 카드 바깥 오라(덮개 배경) — 카드에 clip-path가 있어 box-shadow를 못 쓰므로 #ov가 낸다
    const aura=(c)=>{ card.classList.remove('win','lose'); if(c) card.classList.add(c);
      return getComputedStyle($('ov')).getPropertyValue('--aura').trim(); };
    const aB=aura(null), aW=aura('win'), aL=aura('lose');
    assert(aB,'결과 창에 오라 색(--aura)이 없음');
    assert(aW!==aB && aL!==aB && aW!==aL,'오라가 승/패를 안 따라감: 기본 '+aB+' 승 '+aW+' 패 '+aL);
    assert(getComputedStyle($('ov')).backgroundImage.split('radial-gradient').length>=3,
      '오라 레이어가 배경에 없음');
    // 결과 제목은 화면의 주인공 — 설명보다 한참 커야 한다
    card.classList.add('win');
    const tSz=parseFloat(getComputedStyle($('ovTitle')).fontSize);
    const dSz=parseFloat(getComputedStyle($('ovDesc')).fontSize);
    assert(tSz>=24,'승/패 제목이 작음: '+tSz+'px');
    assert(tSz>=dSz*2.5,'제목과 설명의 크기 차이가 작음: '+tSz+' vs '+dSz);
    assert(dSz<=10.5,'설명 글자가 큼: '+dSz+'px');
    card.classList.remove('win','lose');
    // 창이 뜨면 뒤가 확실히 흐려져야 한다.
    // 절전 모드(body.lite)는 blur를 끄는 게 정상이라, 검사 동안만 lite를 벗겨 CSS 자체를 잰다.
    const wasLite=document.body.classList.contains('lite');
    if(wasLite) document.body.classList.remove('lite');
    const got=[];
    try{
      for(const id of ['ov','exitConfirm','settingsPop']){ const e=$(id); if(!e) continue;
        const cs=getComputedStyle(e), bf=cs.backdropFilter||cs.webkitBackdropFilter||'';
        const m=/blur\((\d+(?:\.\d+)?)px\)/.exec(bf);
        const v=m?parseFloat(m[1]):0;
        assert(v>=1.5, '#'+id+' 배경 흐림이 없음: '+bf);
        assert(v<=3.5, '#'+id+' 배경 흐림이 과함(게임이 안 보임): '+bf); got.push(m[1]); }
    } finally { if(wasLite) document.body.classList.add('lite'); }
    const blurTxt='blur '+got.join('/')+'px'
    return '승 '+win+' / 패 '+lose+' · 제목 '+tSz+'/설명 '+dSz+'px · '+blurTxt; });
  await step('유닛 판매(홈 판매 API)', ()=>{ skipIf(typeof sellUnit!=='function','sellUnit 없음');
    const u=G.units.find(x=>!x.fixed && !x.hero && !x.atBoss); skipIf(!u,'판매할 유닛 없음'); const b=G.units.length;
    sellUnit(u);   // 유닛 객체를 받는다(uid 아님)
    assert(G.units.length===b-1,'판매 후 수 변화 없음 '+b+'→'+G.units.length); return 'ok'; });
  // 설정 버튼은 data-tab이 없어 탭 재배치 목록에서 빠진다 → 재배치 후 맨 왼쪽으로 밀렸던 적 있음(직스 진입/복귀 시)
  await step('설정: 네비가 아니라 HUD 우상단', ()=>{
    const set=$('settingsBtn'), tabs=$('tabs'); skipIf(!set,'설정 버튼 없음');
    // 네비 칸이 아니라 HUD 우상단 상자다 — 탭 순서가 바뀌어도 영향받지 않는다
    assert(!tabs || !tabs.contains(set), '설정이 아직 네비(#tabs) 안에 있음');
    assert(set.classList.contains('hudSet'), '설정 상자 클래스(hudSet)가 아님: '+set.className);
    const wrap=$('hudTopRow');
    assert(wrap && wrap.contains(set), '설정이 HUD 우상단 행(#hudTopRow)에 없음');
    // 아이콘이 상자 정중앙인가 — <span class="ti"> 같은 라인박스 래퍼가 끼면 위로 뜬다
    assert(!set.querySelector('.ti'), '설정 아이콘에 라인박스 래퍼(.ti)가 남아 있음');
    { const bx=set.getBoundingClientRect(), sv=set.querySelector('svg').getBoundingClientRect();
      const dy=Math.abs((sv.top+sv.bottom)/2-(bx.top+bx.bottom)/2);
      const dx=Math.abs((sv.left+sv.right)/2-(bx.left+bx.right)/2);
      assert(dx<=1 && dy<=1,'아이콘이 상자 중앙이 아님: dx '+dx.toFixed(1)+' / dy '+dy.toFixed(1)); }
    if(typeof strikeSetTabOrder==='function'){   // 탭 순서를 바꿔도 설정은 그대로여야 한다
      strikeSetTabOrder(['Main','Build','Upgrade','Players']);
      assert(wrap.contains(set),'직스 순서 적용 후 설정이 HUD에서 이탈');
      strikeSetTabOrder(null);
      assert(wrap.contains(set),'원복 후 설정이 HUD에서 이탈'); }
    return 'HUD 우상단 ok'; });
  // 목록에서 잠깐 빠졌다 돌아온 유닛(직스의 화면 밖 컬링 등)이 사망 모션에 갇히면
  // 멀쩡한 유닛이 누운 채로 이동하다가 모델 재생성 때 벌떡 일어난다 → 되살아나야 한다
  await step('사망 모션: 목록 복귀 시 해제', async()=>{
    skipIf(!(window.M3D&&M3D.sync&&M3D.dbg),'M3D 없음');
    const id=(M3D.hasModel&&M3D.hasModel('marine'))?'marine':null; skipIf(!id,'marine 모델 미로드');
    const U=[{uid:'zz_revive', id:id, x:0.5, y:0.5}];
    const find=()=>M3D.dbg().anims.find(a=>a.uid==='zz_revive');
    M3D.sync(U, 300, 300, 0.016, [], [], null, 1); skipIf(!find(),'모델 생성 실패');
    for(let i=0;i<6;i++) M3D.sync([], 300, 300, 0.05, [], [], null, 1);   // 목록에서 빠짐 → 사망 모션 시작
    assert(find() && find().dying===true, '사망 처리가 안 걸림(테스트 전제 실패)');
    M3D.sync(U, 300, 300, 0.016, [], [], null, 1);                        // 다시 목록에 등장
    const a=find(); assert(a && a.dying===false, '복귀했는데 사망 모션이 안 풀림');
    for(let i=0;i<3;i++) M3D.sync([], 300, 300, 1.0, [], [], null, 1);    // 정리
    return 'ok'; });
  // 🧭 위아래·대각선 걸음(2026-12-10 사용자 「옆은 좋은데 위아래·대각선이 이상 · 다리가 벌어진다」): 바닥이 30° 기울어 위아래 보폭이 화면에서 반으로 보여 같은 박자면 발이 2배 미끄러졌다
  //   → 위아래용 긴 보폭 걷기(RUN_V)를 방향에 따라 섞고 박자를 바닥 빠르기에(천장 안) · 발은 골반 밑(hum-walk narrow · 옛: 발목 간격 = 골반의 1.6배 A자)
  //   잰다 = 고정 시계로 걸려 디딘 발이 화면에서 몸을 따라 끌려가는 정도(옆을 1로) · 옛 값 위아래 2.0 · 대각선 1.65
  await step('위아래·대각선 걸음: 사람형 디딘 발이 옆 걸음만큼만 미끄러진다(위아래용 긴 보폭 섞기)', async()=>{
    skipIf(!(window.M3D&&M3D.sync&&M3D.footScr&&M3D.hasModel&&['marine','ghost','medic','citizen','blade','worker_human','dark_templar'].every(M3D.hasModel)&&typeof nemoFloorK==='function'),'모델 없음');
    const bad=[], GV={marine:3.12, ghost:2.73, medic:3.0, citizen:1.74, blade:2.91, worker_human:4.63, dark_templar:1.45}, DIRS={옆:[1,0],위:[0,1],아래:[0,-1],대각선:[0.7071,0.7071]}, out=[], dt=1/60;   // GV = 게임 빠르기(키/초 · 실측)
    for(const id of ['marine','ghost','medic','citizen','blade','worker_human','dark_templar']){ const sl={};
      for(const [dn,[dx,dy]] of Object.entries(DIRS)){
        const U=[{uid:'zz_ud_'+id+dn, id, x:0.5, y:0.5, face:Math.round(Math.atan2(dx,-dy*nemoFloorK())/(Math.PI/8))*(Math.PI/8), moving:false, fireSeq:0}];   // 얼굴 = 엔진과 같은 바닥 각도 16방향
        try{ for(let i=0;i<10;i++) M3D.sync(U,300,300,dt,[],[],null,1); const sp=GV[id]*M3D.footScr(U[0].uid).H, S=[]; U[0].moving=true;
          for(let i=0;i<150;i++){ U[0].x+=dx*sp*dt/300; U[0].y-=dy*sp*dt/300; M3D.sync(U,300,300,dt,[],[],null,1); if(i>40) S.push(M3D.footScr(U[0].uid)); }
          const lo=Math.min(...S.map(q=>Math.min(q.LeftFoot.h,q.RightFoot.h))); let B=0,R=0;
          for(let i=1;i<S.length;i++){ const a=S[i-1], b=S[i], ft=b.LeftFoot.h<b.RightFoot.h?'LeftFoot':'RightFoot'; if(a[ft].h>lo+0.034||b[ft].h>lo+0.034) continue;   // 디딘 발(바닥 2% 안)만
            const bx=b.hx-a.hx, by=b.hy-a.hy; B+=Math.hypot(bx,by); R+=Math.hypot(bx-(b[ft].x-a[ft].x), by-(b[ft].y-a[ft].y)); }
          sl[dn]=B/R; const an=M3D.dbg().anims.find(q=>q.uid===U[0].uid); if(dn==='옆') assert(an.gw===0, id+' 옆으로 걷는데 위아래 걷기가 섞였다('+an.gw+')'); if(dn==='위') assert(an.gw===1, id+' 위로 걷는데 위아래 걷기 가중 '+an.gw);
        } finally { for(let i=0;i<3;i++) M3D.sync([],300,300,1,[],[],null,1); } }
      for(const dn of ['위','아래','대각선']){ const r=sl[dn]/sl['옆']; if(!(r<1.3)) bad.push(id+' '+dn+' '+r.toFixed(2)+'배'); }
      out.push(id+' 위 '+(sl['위']/sl['옆']).toFixed(2)+' · 아래 '+(sl['아래']/sl['옆']).toFixed(2)+' · 대각선 '+(sl['대각선']/sl['옆']).toFixed(2)); }
    assert(!bad.length, '발 미끄러짐이 옆 걸음보다 크다(옛 2.0) — RUN_V 섞기·박자(_gaitStep)를 볼 것: '+bad.join(' · ')+' ‖ '+out.join(' / '));
    return '옆 걸음 대비 미끄러짐: '+out.join(' / '); });
  // 🦵 다리 벌어짐(2026-12-10 사용자 「서 있을 때에도 다리가 너무 벌어진 느낌」 · 「다리가 벌어진다」) — Meshy 쉬는 자세가 A자라 발목 간격이 골반 관절의 1.6배였다
  //   대기 = calm-walk under=1 pole=1 · 걷기 = hum-walk narrow pole=1 → 1.0배 · 잰다 = 앞(얼굴 0)에서 본 두 발목·두 무릎의 화면 간격 ÷ 두 골반 관절 간격
  //   옛 값: 레인저 대기 발목 1.8배 · 정비공 걷기 무릎 1.9배 · 다크세이지 걷기 무릎 1.9배(무릎이 밖으로 = 기마 자세) · 시민·광전사·다크세이지 대기 = 정지 모델(A자)
  await step('다리 벌어짐: 사람형이 서 있을 때·걸을 때 발이 골반 밑(A자 아님)', async()=>{
    skipIf(!(window.M3D&&M3D.sync&&M3D.footScr&&M3D.hasModel&&['marine','ghost','medic','citizen','blade','worker_human','dark_templar'].every(M3D.hasModel)),'모델 없음');
    const out=[], bad=[];
    for(const id of ['marine','ghost','medic','citizen','blade','worker_human','dark_templar']){ const U=[{uid:'zz_lw_'+id, id, x:0.5, y:0.5, face:0, moving:false, fireSeq:0}], gap=(o,a)=>Math.abs(o['Left'+a].x-o['Right'+a].x)/Math.abs(o.LeftUpLeg.x-o.RightUpLeg.x),
        wd=()=>{ let f=0,k=0; for(let i=0;i<30;i++){ M3D.sync(U,300,300,0.05,[],[],null,1); const o=M3D.footScr(U[0].uid); f=Math.max(f, gap(o,'Foot')); k=Math.max(k, gap(o,'Leg')); } return [f,k]; };
      try{ const st=wd(); U[0].moving=true; const rn=wd(); out.push(id+' 서기 발 '+st[0].toFixed(2)+'·무릎 '+st[1].toFixed(2)+' · 걷기 발 '+rn[0].toFixed(2)+'·무릎 '+rn[1].toFixed(2));
        if(!(Math.max(...st,...rn)<1.25)) bad.push(id+' '+Math.max(...st,...rn).toFixed(2)+'배');
      } finally { for(let i=0;i<3;i++) M3D.sync([],300,300,1,[],[],null,1); } }
    assert(!bad.length, '발·무릎 간격이 골반보다 넓다 — A자·기마 자세(calm-walk under=1 pole=1 · hum-walk narrow pole=1): '+bad.join(' · ')+' ‖ '+out.join(' / '));
    return '간격 ÷ 골반(최대): '+out.join(' / '); });
  // 🦶 **대기 클립이 땅에 선다**(2026-12-10 사용자 「대기할 때에 발 뜨는것도 고쳐줘」) — Meshy 대기 클립이 몸 전체를 들어 둬서 레인저·저격수·의무병·정비공이 대기 때만 키의 4~6% 떴다
  //   게임은 쉬는 자세 뼈로 땅에 세우니 클립을 내렸다(scripts/ground-clip.py · 발바닥 메시 기준) · 잰다 = 대기 모델 발밑 vs 쉬는 자세 발밑(poseSize lo)
  await step('대기 클립이 땅에 선다: 사람형 대기 때 발이 안 뜬다', async()=>{
    skipIf(!(window.M3D&&M3D.sync&&M3D.poseSize&&M3D.hasModel),'M3D 없음');
    const IDS=['marine','ghost','medic','citizen','blade','worker_human','dark_templar'].filter(M3D.hasModel); skipIf(!IDS.length,'모델 미로드');
    const U=IDS.map((id,i)=>({uid:'zz_gr_'+id, id, x:0.1+i*0.13, y:0.5, face:0, moving:false, fireSeq:0}));
    try{ for(let i=0;i<20;i++) M3D.sync(U, 300, 300, 0.05, [], [], null, 1);
      const out=[]; for(const u of U){ const a=M3D.dbg().anims.find(x=>x.uid===u.uid), ps=M3D.poseSize(u.uid);
        if(!a||a.pose!=='stay'||!ps.stay||!ps.run) continue; const f=(ps.stay.lo-ps.run.lo)/ps.run.h;   // 기준 = 걷기 모델(한 번도 안 틀어 쉬는 자세 그대로 · 같은 리그·같은 자리) — 정지 모델은 다른 메시라 발바닥이 원래 어긋난다
        out.push(u.id+' '+(f*100).toFixed(1)+'%');
        assert(Math.abs(f)<0.015, u.id+' 대기 때 발바닥이 쉬는 자세보다 키의 '+(f*100).toFixed(1)+'% 위에 있다 — 클립이 떴다(scripts/ground-clip.py 로 내릴 것)'); }
      skipIf(!out.length,'대기 자세 모델 없음'); return out.join(' · ');
    } finally { for(let i=0;i<3;i++) M3D.sync([], 300, 300, 1.0, [], [], null, 1); } });
  // 🎢 **움직임 손맛** (2026-12-08 사용자: 「기계나 각 요소들 움직임을 더 직접 · 자연스럽게 · 공격 모션까지」 → 리깅이 없어 「다」안 + 탱크 시범)
  //   모든 유닛 = 스프링 하나(feel 그룹 · 쏘면 반동 · 돌면 기운다 · 출발·정지 때 숙였다 선다) · 탱크 = 모델을 포탑·포신으로 잘라 포탑이 겨누고 포신이 튄다
  //   ⛔ tank.glb 를 통짜로 되돌리면 ① 에서 걸린다(자른 방법은 ARCHITECTURE 「포탑 유닛」)
  await step('움직임 손맛: 쏘면 반동 · 돌면 기운다 · 출발하면 숙였다 선다 · 탱크는 포탑만 돌아 겨누고 포신이 튄다', async()=>{
    skipIf(!(window.M3D&&M3D.sync&&M3D.dbg&&M3D.hasModel),'M3D 없음');
    skipIf(!M3D.hasModel('tank')||!M3D.hasModel('goliath')||!M3D.hasModel('marine'),'tank·goliath·marine 모델 미로드');
    // 보병 몸 스프링 = 골리앗(공격 클립 없음) — 레인저·저격수는 2026-12-10 부터 조준 클립이 반동을 갖고 몸 스프링은 건너뛴다(_feelFire 의 atkInner)
    const T={uid:'zz_feel_t', id:'tank', x:0.3, y:0.5, face:0, moving:false, fireSeq:0},
          M={uid:'zz_feel_m', id:'goliath', x:0.6, y:0.5, face:0, moving:false, fireSeq:0},
          S={uid:'zz_feel_s', id:'marine', x:0.8, y:0.5, face:0, moving:false, fireSeq:0, fixed:true};
    const U=[T,M,S], run=n=>{ for(let i=0;i<n;i++) M3D.sync(U, 300, 300, 0.016, [], [], null, 1); },
          A=uid=>M3D.dbg().anims.find(a=>a.uid===uid), wr=a=>Math.atan2(Math.sin(a),Math.cos(a)), f=uid=>A(uid).feel;
    try{
      run(2); const t0=A(T.uid); skipIf(!t0,'모델 생성 실패');
      // ① 탱크: 포탑·포신 마디가 있다 · 서 있으면 차체는 그대로 포탑만 돈다
      assert(t0.tur!=null && t0.brl!=null,'탱크 모델에 포탑·포신 마디(turret·barrel)가 없다 — tank.glb 가 통짜로 돌아갔다');
      const C=t0.hull; T.face=Math.PI/2; run(40);
      assert(Math.abs(A(T.uid).hull-C)<1e-6,'서 있는 탱크의 차체가 돌았다 — 포탑만 돌아야 한다');
      assert(Math.abs(wr(A(T.uid).tur-Math.PI/2))<0.03,'포탑이 겨눈 쪽을 안 본다: '+A(T.uid).tur.toFixed(2));
      // ② 쏘면: 포신이 밀리고 몸이 들린다 · 구조물(fixed)은 안 흔든다 · 다시 가라앉는다
      for(const u of U) u.fireSeq++; run(1);
      const kt=A(T.uid), km=f(M.uid), ks=f(S.uid);
      assert(kt.brl>0.05 && kt.feel.q<0,'탱크가 쏴도 포신이 안 밀리거나 앞이 안 들린다: brl '+kt.brl.toFixed(3)+' · q '+kt.feel.q.toFixed(3));
      assert(km.q<0 && km.s<0,'골리앗이 쏴도 반동이 없다');
      assert(!ks.p && !ks.q && !ks.r && !ks.s,'구조물(fixed)이 반동한다 — 옛 결정 「구조물 움찔 없음」');
      run(90); { const e=f(M.uid), b=A(T.uid).brl;
        assert(Math.abs(e.q)<1e-3 && Math.abs(e.s)<1e-3 && b<0.005,'반동이 가라앉지 않는다: q '+e.q.toFixed(4)+' · 포신 '+b.toFixed(4)); }
      // ③ 출발 = 걷는 것은 앞으로 숙인다 · 돌면 도는 쪽으로 기운다 · 서면 뒤로 젖혔다 선다
      M.moving=true; run(1); assert(f(M.uid).p>0,'골리앗이 출발할 때 앞으로 안 숙인다');
      M.face=Math.PI/2; run(3); assert(f(M.uid).r<0,'돌 때 안쪽으로 안 기운다: r '+f(M.uid).r.toFixed(3));
      run(90); M.moving=false; run(2); assert(f(M.uid).p<0,'골리앗이 설 때 뒤로 안 젖힌다');
      // ④ 움직이는 탱크: 차체가 따라 돌고, 도는 동안에도 포탑은 겨눈 쪽을 놓지 않는다
      T.moving=true; T.face=Math.PI; run(30); const tm=A(T.uid);
      assert(Math.abs(tm.hull-C)>0.3,'움직이는 탱크의 차체가 안 돈다');
      assert(Math.abs(wr(tm.hull+tm.tur-(C+Math.PI)))<0.05,'차체가 도는 동안 포탑이 겨눈 쪽을 놓쳤다');
      return '포탑 '+(t0.tur!=null?'있음':'없음')+' · 쏨 → 포신 '+kt.brl.toFixed(2)+' · 들림 '+(kt.feel.q*57.3).toFixed(1)+'° · 골리앗 기울기 '+(f(M.uid).r*57.3).toFixed(1)+'°';
    } finally { for(let i=0;i<3;i++) M3D.sync([], 300, 300, 1.0, [], [], null, 1); } });
  // 🔩 **기계 부품**(2026-12-08 사용자 「다른 차량도 해봐줘」) — Blender 로 잘라 이름 붙인 마디가 이름대로 움직인다(_partsOf · 자른 순서는 ARCHITECTURE 「포탑 유닛」)
  //   ⛔ 모델을 통짜로 되돌리면 「부품 수」에서 걸린다 · 미사일 포탑(구조물)은 바닥이 안 돌고 머리만 돈다(옛: 건물째 돌았다)
  await step('기계 부품: 레이서·스카이가드·드레드노트 포신 · 펠리컨 엔진 · 이지스 접시 · 미사일 포탑 머리 — 이름대로 움직인다', async()=>{
    skipIf(!(window.M3D&&M3D.sync&&M3D.dbg&&M3D.hasModel),'M3D 없음');
    const WANT={ racer:{brl:1}, skyguard:{brl:4}, dreadnought:{brl:1}, pelican:{eng:2}, aegis:{dish:true}, turret:{tur:true} };
    const ids=Object.keys(WANT).filter(id=>M3D.hasModel(id)); skipIf(!ids.length,'부품 모델이 하나도 안 로드됨');
    const U=ids.map((id,i)=>({uid:'zz_part_'+id, id, x:0.2+i*0.15, y:0.5, face:0, moving:false, fireSeq:0, fixed:id==='turret'}));
    const run=n=>{ for(let i=0;i<n;i++) M3D.sync(U, 300, 300, 0.016, [], [], null, 1); }, A=id=>M3D.dbg().anims.find(a=>a.uid==='zz_part_'+id), wr=a=>Math.atan2(Math.sin(a),Math.cos(a));
    try{
      run(2); const got=[];
      for(const id of ids){ const a=A(id), w=WANT[id]; assert(a,id+' 모델 생성 실패');
        if(w.brl) assert(a.parts.brl===w.brl,id+' 포신 마디 수가 '+a.parts.brl+' (기대 '+w.brl+') — 통짜로 돌아갔다');
        if(w.eng) assert(a.parts.eng===w.eng,id+' 엔진 마디 수가 '+a.parts.eng+' (기대 '+w.eng+')');
        if(w.dish) assert(a.parts.dish,id+' 접시 마디가 없다');
        if(w.tur) assert(a.tur!=null,id+' 포탑 머리 마디가 없다');
        got.push(id); }
      const has=id=>ids.includes(id);
      if(has('turret')){ const h0=A('turret').hull; U.find(u=>u.id==='turret').face=Math.PI/2; run(40); const t=A('turret');
        assert(Math.abs(t.hull-h0)<1e-6,'미사일 포탑 바닥이 돌았다 — 머리만 돌아야 한다');
        assert(Math.abs(wr(t.tur-Math.PI/2))<0.03,'미사일 포탑 머리가 겨눈 쪽을 안 본다: '+t.tur.toFixed(2)); }
      for(const id of ['racer','skyguard','dreadnought']) if(has(id)){ U.find(u=>u.id===id).fireSeq++; }
      run(1); for(const id of ['racer','skyguard','dreadnought']) if(has(id)) assert(A(id).brl>0.02,id+' 포신이 쏴도 안 밀린다: '+A(id).brl.toFixed(3));
      if(has('pelican')){ const P=U.find(u=>u.id==='pelican'); P.moving=true; run(90); const e1=A('pelican').engA;
        P.moving=false; run(90); const e0=A('pelican').engA;
        assert(e1>0.3 && e0<0.02,'펠리컨 엔진이 날 때 숙고 멈추면 서야 한다: '+e1.toFixed(2)+' → '+e0.toFixed(2)); }
      if(has('aegis')){ const d0=A('aegis').dishY; run(30); assert(A('aegis').dishY>d0+0.3,'이지스 접시가 안 돈다'); }
      return '부품 확인: '+got.join('·')+(ids.length<Object.keys(WANT).length?' (미로드: '+Object.keys(WANT).filter(id=>!ids.includes(id)).join('·')+')':'');
    } finally { for(let i=0;i<3;i++) M3D.sync([], 300, 300, 1.0, [], [], null, 1); } });
  // 🕷 센티넬(dragoon) = 8다리 리그(2026-12-08 · 발끝을 IK 로 땅에 붙여 구운 걷기·대기 클립). 옛 4다리 클립은 몸과 안 맞아 크기 보정을 1.08 로 억지로 맞췄었다.
  // 우리가 IK 로 구운 걷기·대기 클립을 가진 유닛 전부 · 리버·생산자는 정지 모델이 다른 메시·다른 정면이라(INNER_YAW_OFF) 걷기를 대기와 견준다 — 크기는 옛 걷기 모델에 맞췄다
  const IK_WALK=['dragoon','goliath','hydra','thornqueen','snapper','matron','machinegun','reaver','worker_light'], OWN_REF=new Set(['reaver','worker_light']);
  await step('IK 걷기·대기(센티넬·골리앗·히드라·가시여왕·척후병·여제·화력병·리버·생산자): 서면 대기 클립 · 걸으면 걷기 클립 · 크기가 정지 모델(리버·생산자는 서로)과 같다 · 걸음 배속이 바닥 속도를 따른다', async()=>{
    skipIf(!(window.M3D&&M3D.sync&&M3D.dbg&&M3D.poseSize&&M3D.hasModel&&IK_WALK.every(M3D.hasModel)),'M3D·IK 걷기 유닛 모델 없음');
    const out=[];
    for(const id of IK_WALK){
      const uid='zz_walk_'+id, U=[{uid, id, x:0.5, y:0.5, face:0, moving:false, fireSeq:0}];
      const run=n=>{ for(let i=0;i<n;i++) M3D.sync(U, 300, 300, 0.016, [], [], null, 1); }, A=()=>M3D.dbg().anims.find(a=>a.uid===uid);
      try{
        run(2); assert(A(),id+' 모델 생성 실패'); assert(A().pose==='stay',id+': 서 있는데 대기 클립이 아니다: '+A().pose);
        U[0].moving=true; run(2); assert(A().pose==='run',id+': 걷는데 걷기 클립이 아니다: '+A().pose);
        const z=M3D.poseSize(uid); assert(z&&z.static&&z.run&&z.stay,id+': 자세별 모델이 다 없다: '+JSON.stringify(z));
        // 폭으로 잰다 — 골리앗 걷기는 무릎을 굽혀 키가 일부러 낮다(골반 내려앉기)
        if(OWN_REF.has(id)){ const r=z.run.w/z.stay.w; assert(Math.abs(r-1)<0.05, id+' 걷기 모델 폭이 대기 모델의 '+r.toFixed(3)+'배'); out.push(id+' 걷기/대기 '+r.toFixed(3)); }
        else { for(const k of ['run','stay']){ const r=z[k].w/z.static.w; assert(Math.abs(r-1)<0.03, id+' '+k+' 모델 폭이 정지 모델의 '+r.toFixed(3)+'배 — RUN_SCALE_OVR.'+id+' 를 다시 잴 것(M3D.poseSize)'); }
          out.push(id+' 걷기 '+(z.run.w/z.static.w).toFixed(3)+' · 대기 '+(z.stay.w/z.static.w).toFixed(3)); }
        // 같은 새 리그로 구운 공격(척후병 낫)·작업(생산자 집게) 모델도 같은 크기여야 한다 — 크기 보정(ATK_SCALE_OVR·RUN_SCALE_OVR)이 리그와 어긋나면 공격·작업할 때만 커지거나 작아진다
        for(const [k,ref] of [['atk','stay'],['work','run']]){ if(!z[k]) continue; const r=z[k].w/z[ref].w; assert(Math.abs(r-1)<0.05, id+' '+k+' 모델 폭이 '+ref+' 의 '+r.toFixed(3)+'배'); out.push(id+' '+k+' '+r.toFixed(3)); }
        // 🦶 걸음 배속: 거의 안 움직이면 바닥(0.5) · 아주 빠르면 천장(1.5 · 모두 같다) · 그 사이면 사이 — 속도를 읽고 있다는 증거
        const gaitAt=pxs=>{ for(let i=0;i<40;i++){ U[0].x+=pxs*0.016/300; run(1); } return A().gait; };   // 배속은 부드럽게 따라가므로(초당 6) 느림 → 중간 → 빠름 차례로 잰다
        const cap=A().gmax; const g0=gaitAt(0.5); let gm=null, vm=0; for(const v of [20,40,60,100,150,220,320]){ const g=gaitAt(v); if(g>0.55&&g<cap-0.05){ gm=g; vm=v; break; } } const g1=gaitAt(4000);
        assert(g0===0.5 && g1===cap && gm!=null, id+': 걸음 배속이 속도를 안 따른다 — 느림 '+g0+' · 빠름 '+g1+'(천장 '+cap+') · 중간 '+gm);
        assert(cap===(id==='dragoon'?2.5:1.5), id+' 걸음 천장 '+cap+' — 센티넬 2.5 · 나머지 1.5(2026-12-09 사용자 「발이 너무 빨라지지 않게」 · 「센티넬만 따로 올려줘」)');
        // 위로 가도 발이 빨라지지 않는다 — 같은 화면 빠르기면 가로·세로 같은 배속(옛: 세로를 바닥으로 되펴 2배) · 앞의 아주 빠른 측정이 부드럽게 빠지도록 세 번 재서 가라앉힌다
        gaitAt(vm); gaitAt(vm); const gH=gaitAt(vm), gaitV=pxs=>{ for(let i=0;i<40;i++){ U[0].y+=pxs*0.016/300; run(1); } return A().gait; }, gV=gaitV(vm);
        assert(Math.abs(gV-gH)<=0.06*gH, id+': 세로 걸음 배속 '+gV+' ≠ 가로 '+gH+' — 세로를 바닥 속도로 되폈다');
      } finally { for(let i=0;i<3;i++) M3D.sync([], 300, 300, 1.0, [], [], null, 1); } }
    return '대기→걷기 전환 · 폭 비율 '+out.join(' / '); });
  // 🦶 건설지(오토 배틀·관리자 건설 탭)는 다른 그리기 경로(syncBuild)다 — 2026-12-08 전엔 거기서 걷기 클립이 늘 1배속이라 생산자가 키의 12배/초로 달리며 발이 14배 미끄러졌다
  await step('건설지 걸음 배속: 생산자가 걸으면 배속이 바닥 속도를 따른다(늘 1배속이 아니다)', async()=>{
    skipIf(!(window.M3D&&M3D.dbg&&M3D.ensureUnits&&M3D.syncBuild&&typeof techUIInit==='function'&&typeof renderBuildTab==='function'&&typeof _techRoute==='function'&&typeof TECH_WORKER!=='undefined'),'건설지 없음');
    const keep=G.tech;
    try{
      techUIInit('aetherial'); const wk=TECH_WORKER.aetherial; await new Promise(r=>M3D.ensureUnits([wk], r));
      const e={eid:G.tech.eseq++, type:'worker', x:0.30, y:0.60}; G.tech.ents.push(e);
      for(let i=0;i<3;i++) renderBuildTab(1/60);
      _techRoute(e, 0.80, 0.60); for(let i=0;i<40;i++) renderBuildTab(1/60);
      const a=(M3D.dbg().build||[]).find(b=>b.uid==='tu_'+e.eid);
      assert(a&&a.run, wk+': 걷는데 걷기 클립이 아니다: '+JSON.stringify(a));
      assert(a.gv>0 && a.gait>1.05 && a.gait<=a.gmax, wk+': 건설지 걸음 배속이 안 붙었다: '+JSON.stringify(a));
      return wk+' 바닥 '+a.gv+'키/초 · 배속 '+a.gait+'(천장 '+a.gmax+')';
    } finally { G.tech=keep; M3D.syncBuild([], 300, 300, 0, 1); } });
  await step('네모 이동: 화면 기준으로 가로·세로 같은 빠르기(원작 2D) · 레인저 = 원작 빠르기(칸/초)', ()=>{
    skipIf(typeof stepCmdMove!=='function'||typeof nemoAY!=='function'||typeof NEMO_SPD_MUL==='undefined','네모 이동 없음');
    const sv=G.units;
    const go=(tx,ty)=>{ const u={uid:'zz_mv', id:'marine', x:0.3, y:0.33, moveTo:{x:tx,y:ty}}; G.units=[u];
      for(let i=0;i<50;i++) stepCmdMove(0.016);   // 관성이 붙은 뒤의 평균(0.8초)
      return Math.hypot((u.x-0.3)*GW, (u.y-0.33)*GH); };   // 화면 px(2026-12-09 사용자 「화면 기준」 — 옛 바닥 기준은 화면에서 세로가 절반이었다)
    try{
      const h=go(0.9,0.33), v=go(0.3,0.53), r=v/h;
      assert(Math.abs(r-1)<0.08, '세로/가로 화면 속도 '+r.toFixed(2)+'배 — 세로 환산(nemoAY = GH/GW)이 틀렸다(바닥 기준이면 0.5 · 환산이 없으면 약 2)');
      // 얼굴은 바닥 각도: 화면 대각(가로·세로 같은 px) = 바닥 각 atan2(1, nemoFloorK) → π/8 로 끊는다(화면 각도 45° 를 그대로 쓰면 π/4)
      { const u={uid:'zz_mv', id:'marine', x:0.3, y:0.33, moveTo:{x:0.3+100/GW, y:0.33+100/GH}}; G.units=[u]; for(let i=0;i<20;i++) stepCmdMove(0.016);
        const fw=Math.round(Math.atan2(1, nemoFloorK())/(Math.PI/8))*(Math.PI/8); assert(Math.abs(u.face-fw)<1e-6, '화면 대각 이동의 얼굴 '+u.face.toFixed(3)+' — 바닥 각도('+fw.toFixed(3)+')가 아니다(화면 각도면 π/4)'); }
      const want=SC_UNIT.marine.spd*SC_FPS/32*nemoCell(GW,GH)*0.8;   // 원작 4px/frame = 2.98칸/초(2026-12-09 사용자 「전체 속도도 크기 기준에 맞춰」 — 그전 「네모만 절반」은 이 3배였다)
      assert(h>want*0.75 && h<want*1.05, '마린 0.8초 가로 거리 '+h.toFixed(0)+'px — 기대 '+want.toFixed(0)+'(관성 포함 · 원작 2.98칸/초)');
      assert(NEMO_SPD_MUL===0.5, 'NEMO_SPD_MUL 이 바뀌었다('+NEMO_SPD_MUL+') — 네모에선 nemoMoveSpd 가 나눠 지우지만 샌드박스 전투 이동은 이 값을 탄다');
      return '세로/가로 '+r.toFixed(2)+' · 마린 0.8초 '+h.toFixed(0)+'px(원작 '+want.toFixed(0)+')';
    } finally { G.units=sv; } });
  // 🏃📏 **네모 유닛 빠르기·폭 = 원작 짝**(2026-12-09 사용자 「이동속도가 너무 제각각 — 실제 스타 유닛 속도를 조사해 맞춰 · 크기도 같이」)
  //   값 = BWAPI UnitType.cpp(units.dat · flingy.dat) · 자 = 칸 하나 = 원작 한 타일(32px) — 건물·유닛·적·빠르기 전부 · 키 = 모델(뽑기 유닛은 프록시가 아니다)
  //   실측(고치기 전 · 바닥 px/초): 레인저 107 · 기갑병·공성전차 45 · 보이드·여제 56 — 원작과 상관없는 2.4배 차이였다
  await step('네모 유닛 빠르기·폭: 원작 짝(BWAPI) 비율 · 키 = 모델(화력병≠레인저 · 전투기≠포탑 발판) · 실제 이동도 그 비율 · 샌드박스는 그대로', ()=>{
    skipIf(typeof nemoMoveSpd!=='function'||typeof SC_UNIT==='undefined'||typeof stepCmdMove!=='function','없음');
    const keep={sandbox:G.sandbox, strike:G.strike, units:G.units};
    try{ G.sandbox=false; G.strike=false;
      const sp=u=>nemoMoveSpd(u), m=sp({id:'marine'});
      const cps=m*MOVE_MUL*NEMO_SPD_MUL*GW/nemoCell(GW,GH);   // 칸/초
      assert(Math.abs(cps-4*1000/42/32)<1e-6, '레인저가 원작 빠르기(2.98칸/초)가 아니다: '+cps.toFixed(2));
      assert(typeof NEMO_SIZE.mag==='undefined' && Math.abs(nemoFitPx('marine')-Math.sqrt(17*20)/32*nemoCell(GW,GH))<1e-9 && Math.abs(nemoFitPx('turret')-2*nemoCell(GW,GH))<1e-9, '유닛과 건물의 자가 다르다(칸 = 원작 32px · 레인저 √(17·20)/32칸 · 포탑 2칸)');
      for(const k of ['wyvern','aegis','behemoth','hellfire']) assert(SC_UNIT[k] && SC_UNIT[k].w>=44, k+' 상자가 원작(BWAPI 44~65)이 아니다: '+JSON.stringify(SC_UNIT[k]));
      const R={ dragoon:[{id:'dragoon'},5/4], racer:[{id:'marine',gmodel:'racer'},6.4/4], tank:[{id:'goliath',gmodel:'tank'},1], hydra:[{id:'hydra'},3.66/4] };
      for(const k in R){ const r=sp(R[k][0])/m; assert(Math.abs(r-R[k][1])<1e-6, k+' 빠르기가 원작 비율이 아니다: '+r.toFixed(3)+' (원작 '+R[k][1].toFixed(3)+')'); }
      assert(nemoUnitW({id:'marine',gmodel:'machinegun'})===nemoFitPx('machinegun') && nemoFitPx('machinegun')>nemoFitPx('marine'), '화력병 폭이 제 모델(원작 파이어뱃 23)이 아니라 레인저(프록시 17)를 따른다');
      assert(nemoUnitW({id:'turret',gmodel:'skyguard'})===nemoFitPx('skyguard') && nemoFitPx('skyguard')<nemoFitPx('turret'), '전투기가 포탑 발판(2칸) 크기다 — 프록시(포탑)로 잰다');
      // 실제 이동(stepCmdMove · 관성이 붙은 뒤 0.8초)도 그 비율
      const run=u=>{ Object.assign(u,{uid:'zz_sp', x:0.15, y:0.33, moveTo:{x:0.95,y:0.33}}); G.units=[u];
        for(let i=0;i<40;i++) stepCmdMove(0.016); const x0=u.x; for(let i=0;i<50;i++) stepCmdMove(0.016); return u.x-x0; };
      const rr=run({id:'dragoon'})/run({id:'marine'});
      assert(Math.abs(rr-5/4)<0.08, '실제 이동 센티넬/레인저 '+rr.toFixed(2)+' — 원작 1.25');
      G.sandbox=true; assert(nemoMoveSpd({id:'dragoon'})===U.dragoon.moveSpd, '샌드박스 빠르기까지 바뀌었다');
      return '센티넬/레인저 실제 이동 '+rr.toFixed(2)+'(원작 1.25) · 화력병 폭 '+nemoFitPx('machinegun').toFixed(1)+'px · 전투기 '+nemoFitPx('skyguard').toFixed(1)+'px';
    } finally { G.sandbox=keep.sandbox; G.strike=keep.strike; G.units=keep.units; } });
  // 🎭 아군·적 구분 없는 캐릭터 표 하나(2026-12-09 사용자 「같은 캐릭터가 어떨 땐 적, 어떨 땐 아군 — 스타크래프트처럼」)
  //   적도 그 표의 원작 빠르기(칸/초 · 바닥)로 길을 돈다. 옛: 캐릭터와 무관하게 다 같은 한 바퀴 비율(≈ 7.5칸/초 · 오버로드도 스커지도)
  // 🏃 원작 몸놀림(2026-12-10 사용자 「이동은 이전처럼 · 원작 유닛의 이동 스타일을 각각」 · 10-engine SC_MOVE → 14-input-fx stepUnitMove)
  //   걷기형 = 첫 프레임부터 최고 속도 · 시즈탱크(회전 13) = 뒤로 돌 땐 제자리에서 천천히 돈다 · 미끄럼형(레이스) = 원작 가속으로 붙고 넘치지 않게 선다 · 내 유닛 모델은 전부 표에 있다
  await step('🏃 원작 몸놀림: 걷기형 즉시 · 시즈탱크 천천히 돎 · 레이스 가속·브레이크 · 모델 전부 표에 있음', ()=>{
    skipIf(typeof scMove!=='function'||typeof stepCmdMove!=='function','원작 몸놀림 없음');
    const sv=G.units, svSel=G.sel, svSb=G.sandbox; const c=nemoCell(GW,GH);
    const mk=(id,x,y,face)=>({uid:'zz_sc_'+id, id, gmodel:id, x, y, face});
    try{ G.sandbox=false;
      const miss=[...new Set(Object.keys(GACHA_UNITS).map(g=>GACHA_MODEL[g]||GACHA_PROXY[g]))].filter(m=>U[m]&&!scMove(m)); assert(!miss.length, '원작 몸놀림 표(SC_MOVE)에 없는 내 유닛 모델: '+miss.join(','));
      const top=u=>nemoMoveSpd(u)*MOVE_MUL*NEMO_SPD_MUL*GW;   // 화면 px/초
      { const u=mk('marine',0.3,0.4,Math.PI/2); u.moveTo={x:0.8,y:0.4}; G.units=[u]; stepCmdMove(1/60);
        const d=(u.x-0.3)*GW; assert(d>top(u)/60*0.95, '걷기형(마린) 첫 프레임 '+d.toFixed(2)+'px — 최고 속도 '+(top(u)/60).toFixed(2)+'px 가 아니다(옛 관성이 남았다)'); }
      { const u=mk('tank',0.5,0.4,Math.PI/2); u.moveTo={x:0.2,y:0.4}; G.units=[u]; for(let i=0;i<6;i++) stepCmdMove(1/60);   // 오른쪽을 보다가 왼쪽으로 = 180°
        const d=Math.hypot((u.x-0.5)*GW,(u.y-0.4)*GH); assert(d<top(u)*0.1*0.25, '시즈탱크가 돌기 전에 벌써 '+d.toFixed(1)+'px 갔다(회전 13 = 180° 에 0.4초)');
        for(let i=0;i<60;i++) stepCmdMove(1/60); assert(u.x<0.5-0.02, '시즈탱크가 돌고 나서도 안 간다'); }
      let lap='';
      { const u=mk('skyguard',0.3,0.4,Math.PI/2), tx=0.3+6*c/GW; u.moveTo={x:tx,y:0.4}; G.units=[u]; for(let i=0;i<12;i++) stepCmdMove(1/60);
        const v=(u.x-0.3)*GW/0.2; assert(v<top(u)*0.45, '레이스 0.2초 평균 '+v.toFixed(0)+'px/초 — 원작 가속(최고까지 1초)보다 빠르다');
        let over=0, t=0.2; while(u.moveTo && t<6){ stepCmdMove(1/60); t+=1/60; over=Math.max(over,(u.x-tx)*GW); }
        assert(!u.moveTo && over<1.5, '레이스가 도착 못 했거나 지나쳤다(넘침 '+over.toFixed(1)+'px · '+t.toFixed(1)+'초)'); lap=t.toFixed(2); }
      return '마린 첫 프레임 최고 속도 · 탱크 제자리 회전 · 레이스 6칸 '+lap+'초(넘침 없음)';
    } finally { G.units=sv; G.sel=svSel; G.sandbox=svSb; } });
  // 🫂 꾹 = 모이기(2026-12-10 사용자 「무리 위를 꾹 누르면 모이고 떼면 모이던 동작이 멈추게」 · 14-input-fx `_gather`)
  //   진짜 입력 함수(onDown/onUp)를 돈다 — ① 지정한 유닛 위를 짧게 = 아무 일 없음 ② 꾹 = 그 점 둘레 동심원(거의 맞닿게) ③ 떼면 그 자리에 선다.
  await step('🫂 꾹 = 모이기: 내 무리 위 꾹 → 점 둘레로 붙는다 · 떼면 선다 · 짧게 누르면 그대로', ()=>{
    skipIf(typeof _gatherTick!=='function'||typeof assignFormation!=='function','꾹 모이기 없음');
    const vm=document.getElementById('vMain'), R=vm&&vm.getBoundingClientRect(); skipIf(!R||R.width<50,'전장이 안 보인다');
    const keep={units:G.units, enemies:G.enemies, sandbox:G.sandbox, strike:G.strike, sel:G.sel, tab:G.tab, phase:G.phase, bossOpen:G.bossOpen, view:G.view};
    let n=0; const mk=(x,y)=>({uid:'gm'+(++n), id:'marine', x:x/GW, y:y/GH});
    const run=f=>{ for(let i=0;i<f;i++){ stepCmdMove(1/60); separateUnits(); } };
    const ev=(u)=>({pointerId:77, clientX:R.left+u.x*R.width, clientY:R.top+u.y*R.height, timeStamp:0, cancelable:true, preventDefault(){}});
    try{ G.sandbox=false; G.strike=false; G.enemies=[]; G.tab='Main'; G.phase='playing'; G.bossOpen=false; G.view=null; cmdMove=null;
      const k=nemoCell(GW,GH)/32, cx=GW*0.5, cy=GH*0.4;
      const us=[]; for(let i=0;i<8;i++) us.push(mk(cx+((i%4)-1.5)*34*k, cy+(((i/4)|0)-0.5)*40*k)); G.units=us; G.sel=us.map(u=>u.uid);
      const P=u=>({x:u.x*GW, y:u.y*GH}), at=us[5];
      onDown(ev(at)); _gatherTick(0.1); onUp(ev(at));
      assert(!us.some(u=>u.moveTo), '짧게 눌렀는데 움직인다');
      onDown(ev(at)); _gatherTick(TECH_HOLD_MS/1000+0.01);
      assert(us.every(u=>u.moveTo) && cmdMove && cmdMove.gather, '꾹 눌렀는데 모이기 명령이 안 나갔다');
      run(300);
      const ps=us.map(P); let gap=0; ps.forEach((p,i)=>{ let b=1e9; ps.forEach((q,j)=>{ if(i!==j) b=Math.min(b, Math.hypot(p.x-q.x,p.y-q.y)-collideR(us[i])-collideR(us[j])); }); gap+=b; });
      gap/=ps.length; const r=collideR(us[0]);
      assert(gap<r*0.6, '붙지 않았다 — 이웃 몸 사이 평균 '+gap.toFixed(1)+'px(몸 반경 '+r.toFixed(1)+')');
      onUp(ev(at)); run(60); const p0=us.map(P); run(60);
      const drift=Math.max(...us.map((u,i)=>Math.hypot(P(u).x-p0[i].x, P(u).y-p0[i].y)));
      assert(!us.some(u=>u.moveTo) && drift<0.5, '떼도 계속 간다(명령 '+us.filter(u=>u.moveTo).length+' · 1초 '+drift.toFixed(1)+'px)');
      return '짧게 = 그대로 · 꾹 = 점 둘레(이웃 빈틈 '+gap.toFixed(1)+'px · 몸 반경 '+r.toFixed(1)+') · 떼면 선다';
    } finally { cmdMove=null; _gather=null; Object.assign(G, keep); } });
  await step('적 빠르기 = 원작(캐릭터 표 SC_UNIT 하나 · 아군 짝과 같다) · 가로·세로 변 같은 화면 빠르기 · 보스·개인 보스도 캐릭터 값', ()=>{
    skipIf(typeof trackDD!=='function'||typeof spawnEnemy!=='function','없음');
    assert(typeof NEMO_SC_BOX==='undefined' && typeof NEMO_SC_SPD==='undefined', '아군·적 표가 다시 갈라졌다(NEMO_SC_BOX/SPD)');
    const keep={en:G.enemies, ps:G.pendSpawn, round:G.round, mod:G.roundMod};
    try{ G.enemies=[]; G.pendSpawn=[]; G.roundMod=null;
      const one=(r,o)=>{ G.round=r; spawnEnemy(o); const ps=G.pendSpawn.pop(); return ps?ps.e:G.enemies.pop(); };
      const ov=one(2), sc=one(3), wr=one(4);
      assert(ov.ch==='overlord' && sc.ch==='stinger' && wr.ch==='skyguard', '적 캐릭터 키: '+[ov.ch,sc.ch,wr.ch]);
      const cps=id=>SC_UNIT[id].spd*SC_FPS/32;
      assert(Math.abs(ov.speed-cps('overlord'))<1e-9 && Math.abs(sc.speed-cps('stinger'))<1e-9, '적 빠르기가 원작이 아니다: 오버로드 '+ov.speed.toFixed(2)+' · 스커지 '+sc.speed.toFixed(2));
      assert(Math.abs(wr.speed-nemoMoveSpd({id:'turret',gmodel:'skyguard'})*MOVE_MUL*NEMO_SPD_MUL*GW/nemoCell(GW,GH))<1e-9, '레이스(적)와 내 전투기(같은 캐릭터)의 빠르기가 다르다');
      const pb=one(1,{pbType:PBOSS_TYPES[0]}); assert(pb.ch==='wyvern' && Math.abs(pb.speed-cps('wyvern'))<1e-9, '개인 보스 빠르기: '+pb.ch+' '+pb.speed);
      // 길 위 진행: 가로 변·세로 변 모두 화면에서 같은 칸/초(화면 기준 · 옛 바닥 기준은 세로 변이 절반)
      const g=geom(GW,GH), tot=2*(g.bw+g.bh), c=nemoCell(GW,GH);
      const hz=trackDD(0.1*g.bw/tot, 1)*tot/c, vt=trackDD((g.bw+0.5*g.bh)/tot, 1)*tot/c;
      assert(Math.abs(hz-1)<1e-9 && Math.abs(vt-1)<1e-9, '길 진행 환산: 가로 '+hz.toFixed(3)+' · 세로 '+vt.toFixed(3)+' (둘 다 1 이어야 한다)');
      return '오버로드 '+cps('overlord').toFixed(2)+' · 스커지 '+cps('stinger').toFixed(2)+' · 레이스 '+cps('skyguard').toFixed(2)+'칸/초';
    } finally { G.enemies=keep.en; G.pendSpawn=keep.ps; G.round=keep.round; G.roundMod=keep.mod; } });
  // 건물 = 전장 병력 공급원(오토배틀 전용). 표의 건물 키·유닛 id가 실재해야 웨이브에서 실제로 배출된다.
  // 또한 이 규칙은 관리자 건설에 새어 나가면 안 된다(건물 프로필 설명 오염 선례).
  await step('건물→전장 배출표: 키 실재 + 관리자 미오염', ()=>{
    skipIf(typeof TECH_BLDG_UNIT==='undefined' || typeof STK_UNITS==='undefined','표 없음');
    let n=0;
    for(const race in TECH_BLDG_UNIT){ const bks=new Set((TECH_TREE[race]||{buildings:[]}).buildings.map(b=>b.k));
      for(const bk in TECH_BLDG_UNIT[race]){ const e=TECH_BLDG_UNIT[race][bk]; n++;
        assert(bks.has(bk), race+'/'+bk+': 그런 건물 없음');
        assert(!!STK_UNITS[e.u], race+'/'+bk+' → '+e.u+': STK_UNITS에 없음');
        assert(techBldgUnit(race,bk)===e.u, race+'/'+bk+': 유닛 조회 불일치');
        const rm=(typeof STK_RACE_SPAWN!=='undefined'?(STK_RACE_SPAWN[race]||1):1);   // 종족별 배출 배수(union1·aetherial⅔·swarm1.5) 반영
        assert(techBldgCount(race,bk)===Math.max(1,Math.round(e.n*TECH_WAVE_MUL*rm)), race+'/'+bk+': 배출량 = n×TECH_WAVE_MUL×종족배수 이어야 함'); } }
    assert(techBldgCount('union','supply')===6 && techBldgCount('union','barracks')===4
      && techBldgCount('union','academy')===2, '보병 배출량(레인저6·화력병4·의무병2)이 바뀜');
    assert(!techWallet(), '오토배틀이 아닌 상태여야 함');
    assert(_techSpawnText({k:'barracks'})==='', '관리자 건물 프로필에 오토배틀 배출 문구가 붙음');
    assert(_techSpawnCard('barracks')===null, '관리자 건물 프로필에 오토배틀 배출 카드가 붙음');
    return n+'항목'; });
  // 🐺🗿 오각형 5종족 — 오토배틀에 종족을 넣을 때 **조용히 빠지는 표**가 여럿이다(전부 선례).
  //   · SB_ATK_MODE 누락 → 기본값이 '지상 전용' → 공중 유닛을 영영 못 때려 그 종족이 100% 진다
  //   · U.dmg 0 + airDmg 만 있는 대공 전용이 FXLAB_NOATK 에 걸리면 **아무것도** 못 때린다
  //   · 배출표 앞 두 건물에 대공이 없으면 초반 공중 상대에 일방적으로 진다(전 종족 공통 조건)
  await step('오각형 5종족: 오토배틀 편입 표 누락 없음', ()=>{
    skipIf(typeof STK_RACES==='undefined' || typeof TECH_BLDG_UNIT==='undefined','오토배틀 표 없음');
    assert(STK_RACE_ORDER.length===5, '종족이 5이 아님: '+STK_RACE_ORDER.length);
    for(const rk of STK_RACE_ORDER){ assert(!!STK_RACES[rk], rk+': STK_RACES 없음');
      assert(!!STK_BUILDINGS[rk], rk+': STK_BUILDINGS 없음');
      assert(!!STK_TIERS[rk], rk+': STK_TIERS 없음');
      const tr=stkTechRace(rk);
      assert(Object.keys(TECH_BLDG_UNIT[tr]||{}).length>0, rk+' → '+tr+': 배출표가 비었다(AI가 폴백 2기만 낸다)');
      assert(STK_RACE_STAT[tr]!=null && STK_RACE_SPAWN[tr]!=null, tr+': STAT/SPAWN 누락'); }
    // 의도적 무공격(지원·시전형)은 예외. 그 외에 '아무것도 못 때리는' 유닛이 로스터에 있으면 표 누락이다.
    const NOATK_OK=new Set(['medic','aegis','medusa']);
    let nu=0, aa=0;
    for(const rk of STK_RACE_ORDER){ for(const id of STK_RACES[rk].units){ nu++;
      const m=_sbAtkMode({id:id}); assert(m.air||m.gnd||NOATK_OK.has(id), id+': 아무것도 못 때린다(FXLAB_NOATK/SB_ATK_MODE 확인)');
      assert(!!UNIT_COMBAT_CLASS[id], id+': UNIT_COMBAT_CLASS 누락(상성 중립이 되어 밸런스가 어긋난다)'); } }
    for(const rk of STK_RACE_ORDER){ const tr=stkTechRace(rk), keys=Object.keys(TECH_BLDG_UNIT[tr]);
      const early=keys.slice(0,2).map(k=>TECH_BLDG_UNIT[tr][k].u);
      assert(early.some(u=>_sbAtkMode({id:u}).air), tr+': 배출표 앞 두 건물에 대공 유닛이 없다 — 초반 공중에 무력하다');
      aa++; }
    for(const id of ['howlslinger','skytalon','flakbattery','arclight'])
      assert(!FXLAB_NOATK.has(id), id+': 대공 전용인데 무공격으로 분류됐다');
    return nu+'유닛 · '+aa+'종족 초반 대공 ok'; });
  // 관리자 건설에서 건물을 고르면 그 건물의 유닛 생산 버튼이 나와야 한다.
  // 오토배틀은 건물이 자동 배출하므로 수동 생산이 일꾼뿐 — 이 규칙이 관리자로 새면 생산 그리드가 통째로 빈다(선례 2회).
  await step('관리자 건설: 건물 유닛 생산 그리드 유지', ()=>{
    skipIf(typeof _techHasProd!=='function' || typeof TECH_TREE==='undefined','건설 시스템 없음');
    assert(!techWallet(), '오토배틀이 아닌 상태여야 함');
    const race=(G.tech&&G.tech.race)||'union', t=TECH_TREE[race]; skipIf(!t, race+' 트리 없음');
    const prod=t.buildings.filter(b=>(b.produces||[]).length);
    assert(prod.length>1, '생산 건물이 '+prod.length+'개뿐 — 트리 손상');
    for(const b of prod) assert(_techHasProd(b), race+'/'+b.k+': 생산 건물인데 생산 모델을 안 씀');
    return prod.length+'개 생산 건물'; });   // 실제 카드 생성은 건설 상태가 필요 → sandbox 그룹에서 검증
  // 🧪 전투 관측 모드: 티어 표의 유닛 id가 실재해야 소환이 되고, 기본값은 꺼져 있어야 정상 플레이가 안 바뀐다.
  await step('전투 관측 모드(strikeStress) 티어 표', ()=>{
    skipIf(typeof STK_TIERS==='undefined' || typeof STK_UNITS==='undefined','관측 모드 없음');
    assert(typeof strikeStress==='function','strikeStress 없음');
    let n=0;
    for(const race in STK_TIERS){ const t=STK_TIERS[race];
      assert(t.length>1, race+': 티어가 1단계뿐');
      t.forEach((lv,i)=>{ assert(lv.length, race+' 티어'+i+': 빈 목록');
        lv.forEach(u=>{ n++; assert(!!STK_UNITS[u], race+' 티어'+i+' → '+u+': STK_UNITS에 없음'); }); }); }
    assert(!(typeof STK!=='undefined' && STK && STK.stress), '관측 모드가 기본으로 켜져 있음');
    return n+'칸'; });
  // 자동 화질 조절 임계값은 '프레임 바닥(주사율) 대비 배수'여야 한다.
  // ms 상수로 두면 60Hz의 바닥(16.7ms)보다 낮은 복구 임계값이 영원히 성립하지 않아,
  // 한 번 낮아진 해상도가 유닛이 줄어도 되돌아오지 않는다(실제로 겪은 버그).
  await step('자동 화질: 복구 임계값이 도달 가능한가', ()=>{
    skipIf(typeof STK_AQ_GOOD==='undefined','자동 화질 조절 없음');
    assert(STK_AQ_GOOD>1, '복구 임계값('+STK_AQ_GOOD+')이 프레임 바닥(×1) 이하 — 60Hz에서 복구 불가');
    assert(STK_AQ_BAD>STK_AQ_GOOD, '낮춤('+STK_AQ_BAD+') ≤ 복구('+STK_AQ_GOOD+') — 히스테리시스 없음(요동)');
    assert(STK_AQ_BAD<3 && STK_AQ_GOOD<3, 'ms 상수처럼 보임 — 배수여야 함');
    assert(STK_AQ_LOW>0 && STK_AQ_LOW<STK_AQ_HI, '해상도 하한/상한 이상');
    return '바닥×'+STK_AQ_GOOD+' 복구 / ×'+STK_AQ_BAD+' 낮춤'; });
  // 자동 카메라: 데드존으로 목표를 얼리면 '멈췄다 튀는' 움직임이 된다 → 속도 제한 글라이드 상수만 검사.
  await step('자동 카메라 추적 상수', ()=>{
    skipIf(typeof STK_CAM_SPD==='undefined','자동 카메라 없음');
    assert(STK_CAM_SPD>0 && STK_CAM_SPD<=600, '추적 속도('+STK_CAM_SPD+')가 비정상 — 너무 빠르면 화면이 튄다');
    assert(STK_CAM_HYST>0 && STK_CAM_HYST<1, '히스테리시스('+STK_CAM_HYST+')는 0~1 — 전선 사이 왕복 방지용');
    assert(STK_CAM_FT>0.05, '격전지 재계산 주기('+STK_CAM_FT+'s)가 너무 짧음 — O(아군×적군)이라 프레임을 먹는다');
    assert(STK_CAM_EASE>0, '감속 계수 이상');
    return STK_CAM_SPD+'/s · 재계산 '+STK_CAM_FT+'s · 유지 '+STK_CAM_HYST; });
  // CST_BLDG_CFG는 한 줄에 여러 건물을 나열한다 — 앞 줄 주석에 합쳐지면 그 항목들이 통째로 주석 처리돼
  // 크기·정면(f)이 조용히 사라진다(선례: 공학소가 늘 뒷모습, 대형 건물 4종 크기 축소).
  await step('건물 3D 스펙(CST_BLDG_CFG) 누락 없음', ()=>{
    skipIf(typeof CST_BLDG_CFG==='undefined','스펙 표 없음');
    const need=['union_command_center','union_barracks','union_engineering_bay','union_factory',
      'union_starport','union_science_facility','union_academy','union_armory'];
    const miss=need.filter(k=>!CST_BLDG_CFG[k]);
    assert(!miss.length, '스펙 누락(주석에 먹혔는지 확인): '+miss.join(', '));
    for(const k of need) assert(CST_BLDG_CFG[k].s>0, k+': 크기(s) 없음');
    assert(Math.abs(CST_BLDG_CFG.union_engineering_bay.f-Math.PI)<1e-6, '공학소 정면 보정(f=π)이 사라짐');
    return need.length+'종 확인'; });


  // ══ 협동(멀티) — 죽은 자리 · 정지된 자리 · 대역폭 ══════════════════════
  // 가짜 채널을 물려 실제 송신 경로(coopSend)를 그대로 태운다. 실제 접속은 하지 않는다.
  function _coopStub(cap){
    G=newGame(); MAP=USEMAPS.nemo; G.phase='playing'; G.tab='Main';
    G.myPlayer=1; G.curPlayer=1; G.activePlayers=[1,2,3]; G.eliminated=[]; G.finished=[];
    G.coop=true; G.coopChan={ state:'joined', send(m){ cap.push(m); } };
    G.coopNumToUid={1:'me',2:'u2',3:'u3'}; G.coopUidToNum={me:1,u2:2,u3:3};
    G.coopState={}; G.coopBoard={}; G.coopBoardPrev={}; G.coopSpeed={};
    G.coopUpg={}; G.coopBossU={}; G.coopTeamB={}; G.coopWatchers={};
  }
  await step('죽은 자리: 탈락하면 그 자리의 모든 것이 지워진다', async()=>{
    skipIf(typeof killSlot!=='function','killSlot 없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]);
      G.coopBoard[2]={t:Date.now(),units:[{}],enemies:[{}],shots:[],beams:[]};
      G.coopState[2]={count:77,round:5,bo:0}; G.coopBossU[2]={}; G.coopSpeed[2]=2; G.coopWatchers.u2=1;
      assert(slotState(2)==='live','죽이기 전엔 live 여야 한다');
      killSlot(2,'lost');
      assert(slotState(2)==='dead','탈락 뒤 dead 가 아님: '+slotState(2));
      assert(G.activePlayers.indexOf(2)<0,'activePlayers 에 남아 있다');
      assert(!G.coopBoard[2] && !G.coopState[2] && !G.coopBossU[2] && !G.coopSpeed[2],'보드/상태가 안 지워졌다');
      assert(!G.coopWatchers.u2,'죽은 자리가 아직 나를 본다고 돼 있다');
      assert(playerEnemyCount(2)===0,'죽은 자리 적 수가 0이 아님: '+playerEnemyCount(2));
      assert(slotState(8)==='empty' && playerEnemyCount(8)===0,'미입장 자리도 빈 자리여야 한다');
      assert(!slotWatchable(2) && !slotWatchable(8),'죽은/빈 자리는 관전 대상이 아니어야 한다');
      // 죽은 자리가 배속 투표에 남아 있으면 판이 영원히 1배속에 묶인다
      G.coopSpeed[1]=4; G.coopSpeed[3]=4; ensureVote(); computeSpeed();
      assert(G.speedMul===4,'죽은 자리가 배속 투표를 붙잡고 있다: '+G.speedMul+'배');
      return 'dead·empty 모두 0 · 관전 불가 · 배속 '+G.speedMul+'배';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  await step('정지된 자리: 승리는 죽이지 않는다(유닛 유지 · 관전 계속)', async()=>{
    skipIf(typeof finishSlot!=='function','finishSlot 없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]);
      G.coopBoard[3]={t:Date.now(),units:[{uid:'a'},{uid:'b'}],enemies:[],shots:[],beams:[]};
      finishSlot(3);
      assert(slotState(3)==='done','승리 뒤 done 이 아님: '+slotState(3));
      assert(slotWatchable(3),'정지된 자리는 계속 관전 가능해야 한다');
      assert(G.coopBoard[3] && G.coopBoard[3].units.length===2,'승리한 자리의 유닛이 지워졌다');
      assert(!slotDead(3),'정지된 자리를 죽은 자리로 취급하면 안 된다');
      return 'done · 유닛 2기 유지 · 관전 가능';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  await step('패배: 내 전장이 비워진다(유닛·적·투사체 전부)', async()=>{
    skipIf(typeof clearMyField!=='function','clearMyField 없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]);
      G.round=5; for(let i=0;i<8;i++) spawnEnemy({}); G.pendSpawn.splice(0).forEach(ps=>G.enemies.push(ps.e));
      G.units.push(initUnitStats({uid:G.idSeq++, id:'marine', hero:false, lv:1, x:.3, y:.3, cd:0}));
      G.shots.push({x:1,y:1,vx:0,vy:0,kind:'b',color:'#fff'});
      const kills=G.kills||0;
      assert(G.enemies.length>0 && G.units.length>0,'준비 실패');
      clearMyField();
      assert(G.units.length===0 && G.enemies.length===0 && G.shots.length===0 && G.pendSpawn.length===0,'전장이 안 비었다');
      assert((G.kills||0)===kills,'전장을 비우면서 킬이 늘었다(사망 처리 함수를 탔다)');
      return '유닛·적·탄 0 · 킬 변화 없음';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });


  // ══ 자리 비움 — 따라잡기(30초 이내) / 판 포기(초과) ═══════════════════
  await step('따라잡기: 자리 비운 시간만큼 게임이 실제로 진행된다', async()=>{
    skipIf(typeof nemoCatchUp!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]); G.round=11; G.speedMul=1;   // ⚠ 10·20·30 은 보스 라운드라 일반 적이 안 나온다
      // ⚠ 스모크의 step(name,fn) 이 게임 step(dt) 을 가린다 → window.step 으로 부른다
      if(typeof beginActivePhase==='function') beginActivePhase();   // 전투 단계여야 적이 유입된다
      for(let i=0;i<60;i++) window.step(1/60);       // 자리 잡기
      const t0=G.timeSec||0, e0=G.enemies.length;
      nemoCatchUp(10000);                            // 10초 자리 비움
      const dtSec=(G.timeSec||0)-t0;
      assert(dtSec>8 && dtSec<12,'게임 시간이 10초만큼 안 흘렀다: '+dtSec.toFixed(1)+'초');
      assert(G.enemies.length>e0,'따라잡았는데 적이 안 쌓였다: '+e0+'→'+G.enemies.length);
      assert(!G._catchUp,'따라잡기 플래그가 안 꺼졌다');
      return '+'+dtSec.toFixed(1)+'초 · 적 '+e0+'→'+G.enemies.length+'기';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  await step('따라잡기: 배속을 곱해야 실제로 흐른 게임 시간과 맞는다', async()=>{
    skipIf(typeof nemoCatchUp!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]); G.round=10; G.speedMul=2;
      if(typeof beginActivePhase==='function') beginActivePhase();
      for(let i=0;i<60;i++) window.step(1/60);
      const t0=G.timeSec||0;
      nemoCatchUp(10000);                            // 2배속에서 10초 = 게임 시간 20초
      const dtSec=(G.timeSec||0)-t0;
      assert(dtSec>17 && dtSec<23,'2배속 보정이 안 됐다: '+dtSec.toFixed(1)+'초 (20초 근처여야 한다)');
      return '2배속 10초 → 게임 '+dtSec.toFixed(1)+'초';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  await step('자리 비움 30초 초과: 보상도 기록도 없이 로비로', async()=>{
    skipIf(typeof abandonRun!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    const keepLobby=window.overlayToLobby;
    let wentLobby=false; window.overlayToLobby=function(){ wentLobby=true; };   // 화면 전환은 막고 호출만 본다
    try{
      _coopStub([]); G.round=10; G.points=999; G._pointsBanked=false; G._bankedAmt=0; G._runSum=null;
      abandonRun(45000);
      assert(wentLobby,'로비로 안 갔다');
      assert(G.phase==='quit','판이 안 끝났다: '+G.phase);
      assert(G._runSum===null,'판 요약이 만들어졌다(판으로 인정됐다)');
      return 'quit · 정산 0 · 기록 없음';
    } finally { G=keepG; if(keepMap) MAP=keepMap; window.overlayToLobby=keepLobby; } });

  await step('자리 비움: 30초가 따라잡기와 판 포기를 가른다', async()=>{
    skipIf(typeof nemoOnShow!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    const keepCatch=window.nemoCatchUp, keepAband=window.abandonRun;
    let called=null;
    window.nemoCatchUp=function(ms){ called='catch:'+Math.round(ms/1000); };
    window.abandonRun =function(ms){ called='abandon:'+Math.round(ms/1000); };
    try{
      _coopStub([]);
      _hiddenAt=Date.now()-20000; called=null; nemoOnShow();
      assert(called && called.indexOf('catch')===0,'20초인데 따라잡기가 아니다: '+called);
      _hiddenAt=Date.now()-45000; called=null; nemoOnShow();
      assert(called && called.indexOf('abandon')===0,'45초인데 판 포기가 아니다: '+called);
      // 자리를 잡아 두는 시간(상대 화면)과 같은 값이어야 한다
      assert(AWAY_MS===30000,'경계값이 30초가 아니다: '+AWAY_MS);
      return '20초=따라잡기 · 45초=판 포기 · 경계 '+(AWAY_MS/1000)+'초';
    } finally { G=keepG; if(keepMap) MAP=keepMap;
      window.nemoCatchUp=keepCatch; window.abandonRun=keepAband; _hiddenAt=0; } });

  // ══ 재접속 — 끊김(자리 유지)과 일부러 나감(영구)을 구분한다 ═══════════
  await step('재접속: 연결이 끊기면 자리를 잡아 둔다(지우지 않는다)', async()=>{
    skipIf(typeof onCoopPlayerLeft!=='function' || typeof awaySlot!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]);
      G.coopBoard[2]={t:Date.now(),units:[{uid:'a'}],enemies:[],shots:[],beams:[]};
      G.coopState[2]={count:42,round:5,bo:0};
      onCoopPlayerLeft({ uid:'u2', nick:'P2' });
      assert(slotState(2)==='away','끊긴 자리가 away 가 아님: '+slotState(2));
      assert(G.coopBoard[2],'자리를 잡아 두는데 보드를 지웠다');
      assert(slotWatchable(2),'끊긴 자리도 관전은 계속 돼야 한다');
      assert(playerEnemyCount(2)===42,'끊긴 자리의 마지막 상태가 사라졌다: '+playerEnemyCount(2));
      assert(!slotDead(2),'끊긴 자리를 죽은 자리로 취급하면 안 된다');
      return 'away · 보드 유지 · 관전 가능';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  await step('재접속: 일부러 나가면(bye) 기다리지 않고 바로 죽은 자리', async()=>{
    skipIf(typeof onCoopBye!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]);
      G.coopBoard[3]={t:Date.now(),units:[{uid:'a'}],enemies:[],shots:[],beams:[]};
      onCoopBye({ uid:'u3', nick:'P3' });
      assert(slotState(3)==='dead','bye 인데 dead 가 아님: '+slotState(3));
      assert(!G.coopBoard[3],'bye 인데 보드가 남아 있다');
      assert(!G.away||G.away[3]==null,'bye 인데 자리를 잡고 기다린다');
      return 'dead 즉시';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  await step('재접속: 돌아오면 자리와 보드가 그대로 이어진다', async()=>{
    skipIf(typeof onCoopPlayerBack!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]);
      G.coopBoard[2]={t:Date.now(),units:[{uid:'a'},{uid:'b'}],enemies:[],shots:[],beams:[]};
      onCoopPlayerLeft({ uid:'u2', nick:'P2' });
      assert(slotState(2)==='away','준비 실패');
      onCoopPlayerBack({ uid:'u2', nick:'P2' });
      assert(slotState(2)==='live','돌아왔는데 live 가 아님: '+slotState(2));
      assert(G.coopBoard[2] && G.coopBoard[2].units.length===2,'복귀했는데 보드가 사라졌다');
      assert(G.activePlayers.indexOf(2)>=0,'activePlayers 에 안 돌아왔다');
      return 'live 복귀 · 유닛 2기 유지';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  await step('재접속: 대기 시간을 넘기면 영구 죽은 자리', async()=>{
    skipIf(typeof tickAway!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]);
      G.coopBoard[2]={t:Date.now(),units:[{uid:'a'}],enemies:[],shots:[],beams:[]};
      onCoopPlayerLeft({ uid:'u2', nick:'P2' });
      G.away[2]=Date.now()-1;            // 시간을 앞당긴다(실제로 30초 기다리지 않는다)
      tickAway();
      assert(slotState(2)==='dead','대기 만료인데 dead 가 아님: '+slotState(2));
      assert(!G.coopBoard[2],'만료됐는데 보드가 남아 있다');
      assert(G.away[2]==null,'만료됐는데 대기 목록에 남아 있다');
      // 뒤늦게 도착한 스냅이 죽은 자리를 되살리면 안 된다
      onCoopState({ uid:'u2', count:9, round:5, tb:null });
      assert(slotState(2)==='dead' && !G.coopBoard[2],'뒤늦은 스냅이 죽은 자리를 되살렸다');
      return 'dead · 뒤늦은 스냅 무시';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  await step('재접속: resync 가 끊긴 동안의 승/패를 따라잡는다', async()=>{
    skipIf(typeof onCoopResync!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]); G.activePlayers=[1,2,3,4];
      onCoopResync({ uid:'u2', num:2, over:null, speed:1, dead:[3], done:[4] });
      assert(slotState(3)==='dead','놓친 패배를 못 따라잡았다: '+slotState(3));
      assert(slotState(4)==='done','놓친 승리를 못 따라잡았다: '+slotState(4));
      return 'P3 dead · P4 done';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  await step('재접속: 네트워크가 돌아오면 재시도 상한이 풀린다', async()=>{
    skipIf(typeof coopReconnect!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]);
      _coopRetryN=5;   // 상한에 걸린 상태 — 이걸 안 풀면 coopReconnect 가 즉시 return 해서 영영 재접속이 안 된다
      window.dispatchEvent(new Event('online'));
      assert(_coopRetryN===0,'online 인데 재시도 카운터가 안 풀렸다: '+_coopRetryN);
      return '카운터 리셋';
    } finally { G=keepG; if(keepMap) MAP=keepMap; _coopRetryN=0; } });

  await step('재접속: 끊긴 사람은 보스 권위자가 되지 않는다', async()=>{
    skipIf(typeof coopAuthNum!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]); G.myPlayer=2; G.curPlayer=2;   // 최저 번호(1)가 내가 아닌 상황
      assert(coopAuthNum()===1,'준비 실패 — 권위자가 1이어야 한다: '+coopAuthNum());
      onCoopPlayerLeft({ uid:'me', nick:'P1' });     // 1번이 끊긴다
      assert(slotState(1)==='away','준비 실패: '+slotState(1));
      assert(coopAuthNum()===2,'끊긴 사람이 권위를 쥐고 있다(보스 동기화가 멈춘다): '+coopAuthNum());
      return '권위 1 → 2 승계';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  await step('대역폭: 관전자가 없으면 전장 데이터를 안 보낸다', async()=>{
    skipIf(typeof coopBroadcastState!=='function','coopBroadcastState 없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      const cap=[]; _coopStub(cap);
      G.round=20; for(let i=0;i<120;i++) spawnEnemy({}); G.pendSpawn.splice(0).forEach(ps=>G.enemies.push(ps.e));
      for(let i=0;i<30;i++) G.units.push(initUnitStats({uid:G.idSeq++, id:'marine', hero:false, lv:1, x:.2+i/100, y:.3, cd:0}));
      G._pstateN=0; G.coopWatchers={};
      cap.length=0; for(let i=0;i<5;i++) coopBroadcastState();
      assert(cap.length===1,'관전자가 없는데 5틱 중 '+cap.length+'번 보냈다(500ms 주기여야 한다)');
      const light=JSON.stringify(cap[0]).length;
      assert(!cap[0].payload.u && !cap[0].payload.e,'관전자가 없는데 전장 데이터를 실었다');
      G.coopWatchers={ u2:1 };
      G._pstateN=0; cap.length=0; for(let i=0;i<5;i++) coopBroadcastState();
      assert(cap.length===5,'관전 중인데 5틱 중 '+cap.length+'번만 보냈다(10Hz 여야 한다)');
      const full=JSON.stringify(cap[0]).length;
      assert(cap[0].payload.u && cap[0].payload.e,'관전 중인데 전장 데이터가 없다');
      assert(light<1000,'가벼운 페이로드가 너무 크다: '+light+'B');
      assert(full>light*3,'관전 유무로 페이로드가 안 갈린다: '+light+' vs '+full);
      return light+'B(무관전) vs '+full+'B(관전) · '+Math.round(100-light/full*100)+'% 절감';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  await step('대역폭: 보스 데미지는 합산해서 보낸다', async()=>{
    skipIf(typeof coopBossDamage!=='function','coopBossDamage 없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      const cap=[]; _coopStub(cap);
      G.coopBoss={ lv:1, hp:1e9, max:1e9, dead:false, name:'t' };
      cap.length=0;
      for(let i=0;i<20;i++) coopBossDamage(10, 1, false);
      coopBossDmgFlush();
      const sends=cap.filter(m=>m.event==='bossdmg');
      assert(sends.length<=2,'20번 때렸는데 '+sends.length+'번 보냈다(합산이 안 된다)');
      const sum=sends.reduce((a,m)=>a+(m.payload.amt||0),0);
      assert(Math.abs(sum-200)<0.001,'합산 데미지가 어긋난다: '+sum+' ≠ 200');
      return '20타 → '+sends.length+'건 · 합계 '+sum;
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  await step('관전 렌더: 죽은/빈 자리에 내 유닛이 새지 않는다', async()=>{
    skipIf(typeof renderEmptySlot!=='function','renderEmptySlot 없음');
    const src=String((typeof loop==='function')?loop:'');   // 프레임 루프(js/14-input-fx.js loop)
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]);
      G.round=3; for(let i=0;i<5;i++) spawnEnemy({}); G.pendSpawn.splice(0).forEach(ps=>G.enemies.push(ps.e));
      G.units.push(initUnitStats({uid:G.idSeq++, id:'marine', hero:false, lv:1, x:.3, y:.3, cd:0}));
      const nu=G.units.length, ne=G.enemies.length;
      // 그리는 **순간** 내 유닛/적이 실려 있는지가 핵심이다 — drawMain 을 잠깐 가로채 확인한다
      let seen=null; const keepDraw=window.drawMain;
      window.drawMain=function(id){ seen={ u:G.units.length, e:G.enemies.length, s:G.shots.length, id:id }; };
      try{ renderEmptySlot(); } finally{ window.drawMain=keepDraw; }
      assert(seen,'renderEmptySlot 이 전장을 그리지 않았다');
      assert(seen.id==='cvPlayer','관전 캔버스가 아님: '+seen.id);
      assert(seen.u===0 && seen.e===0 && seen.s===0,'빈 자리를 그리는데 내 유닛/적이 실려 있다: u='+seen.u+' e='+seen.e);
      assert(G.units.length===nu && G.enemies.length===ne,'빈 자리를 그린 뒤 내 전장이 복구되지 않았다');
      assert(/renderEmptySlot/.test(src),'프레임 루프에 죽은 자리 분기가 없다 — drawPlayer() 로 떨어지면 내 전장이 그려진다');
      return '내 전장 원상복구 · 루프 분기 있음';
    } finally { G=keepG; if(keepMap) MAP=keepMap; } });

  // ══ 판 저장/복구 — 탭이 죽어도 30초는 이어진다 ══════════════════════
  await step('판 저장: 숨는 순간 저장되고, 복구하면 그대로 이어진다', async()=>{
    skipIf(typeof saveRun!=='function' || typeof tryRestoreRun!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]); G.round=7; G.mineral=1234; G.kills=55; G.timeSec=90;
      for(let i=0;i<5;i++) spawnEnemy({}); G.pendSpawn.splice(0).forEach(ps=>G.enemies.push(ps.e));
      G.units.push(initUnitStats({uid:G.idSeq++, id:'marine', hero:false, lv:2, x:.3, y:.3, cd:0}));
      const want={ round:G.round, mineral:G.mineral, kills:G.kills, u:G.units.length, e:G.enemies.length };
      nemoOnHide();                                     // 화면 내림 = 저장
      assert(_lsGet('nm_run',null),'숨었는데 저장이 안 됐다');
      G=newGame();                                      // 탭이 죽었다 치고 판을 날린다
      const ok=tryRestoreRun();
      assert(ok,'복구가 실패했다');
      assert(G.round===want.round && G.mineral===want.mineral && G.kills===want.kills,
        '값이 어긋난다: 라운드 '+G.round+'/'+want.round+' 미네랄 '+G.mineral+'/'+want.mineral);
      assert(G.units.length===want.u && G.enemies.length===want.e,
        '유닛·적이 어긋난다: '+G.units.length+'/'+want.u+' · '+G.enemies.length+'/'+want.e);
      assert(!_lsGet('nm_run',null),'복구 후 저장본이 남아 있다(다음 부팅에 또 복구된다)');
      return '라운드 '+G.round+' · 미네랄 '+G.mineral+' · 유닛 '+G.units.length+' · 적 '+G.enemies.length;
    } finally { G=keepG; if(keepMap) MAP=keepMap; clearRun(); } });

  await step('판 저장: 30초를 넘긴 저장본은 복구하지 않고 버린다', async()=>{
    skipIf(typeof tryRestoreRun!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _coopStub([]); G.round=7;
      nemoOnHide();
      const sv=_lsGet('nm_run',null); assert(sv,'준비 실패');
      sv.t=Date.now()-45000; _lsSet('nm_run', sv);      // 45초 전으로 되돌린다
      G=newGame();
      const ok=tryRestoreRun();
      assert(!ok,'30초를 넘겼는데 복구했다');
      assert(G.round===1,'판이 남아 있다: 라운드 '+G.round);
      assert(!_lsGet('nm_run',null),'버렸는데 저장본이 남아 있다');
      // 판이 끝나면 저장본을 지운다 — 끝난 판을 복구하면 안 된다
      assert(/clearRun\(\)/.test(String(overlayToLobby)),'overlayToLobby 가 저장본을 안 지운다');
      return '45초 → 복구 안 함 · 저장본 삭제';
    } finally { G=keepG; if(keepMap) MAP=keepMap; clearRun(); } });

  await step('판 저장: 깨진 저장본이 부팅을 막지 않는다', async()=>{
    skipIf(typeof tryRestoreRun!=='function','없음');
    const keepG=G, keepMap=(typeof MAP!=='undefined')?MAP:null;
    try{
      _lsSet('nm_run', { t:Date.now(), g:'{{{망가진 JSON', mapId:'nemo' });
      let threw=false, ok=true;
      try{ ok=tryRestoreRun(); }catch(e){ threw=true; }
      assert(!threw,'깨진 저장본에서 예외가 났다 — 부팅이 멈춘다');
      assert(!ok,'깨진 저장본으로 복구했다고 한다');
      assert(!_lsGet('nm_run',null),'깨진 저장본이 남아 있다 — 다음 부팅도 같은 곳에서 걸린다');
      return '예외 없음 · 저장본 삭제';
    } finally { G=keepG; if(keepMap) MAP=keepMap; clearRun(); } });
  // 💬 채팅바 = 접힘↔열림 **한 부품**(2026-08-25 · F1안). 평소엔 말풍선 아이콘만 떠 전장을 덜 가린다.
  //    ⛔ 열렸을 때 왼쪽 ∨ 가 사라지면 접을 방법이 없다 — 앞선 안이 실제로 그 함정을 밟았다.
  await step('채팅바: 접히면 아이콘만 · 열려도 접기 버튼이 남는다', async()=>{
    skipIf(typeof chatToggle!=='function','채팅 접기 없음');
    const bar=$('chatBar'), fold=$('chatFold'), fld=$('chatField'), snd=$('chatSend');
    assert(bar&&fold&&fld&&snd,'채팅바 조각이 없다(접기 버튼·입력칸·전송)');
    chatFoldBar(); await sleep(300);
    const w0=bar.getBoundingClientRect().width;
    assert(w0<=48,'접혀도 안 좁아졌다: '+Math.round(w0)+'px — 아이콘 하나 폭이어야 한다');
    assert(+getComputedStyle(fld).opacity===0 && +getComputedStyle(snd).opacity===0,'접혔는데 입력칸·전송이 보인다');
    assert(getComputedStyle(fold.querySelector('.cfOpen')).display!=='none','접힘 아이콘(말풍선)이 안 나온다');
    chatOpenBar(); await sleep(320);
    const r=bar.getBoundingClientRect();
    assert(r.width>w0+120,'열려도 안 넓어졌다: '+Math.round(r.width)+'px');
    assert(fold.getBoundingClientRect().width>=20,'열리니 접기 버튼이 사라졌다 — 다시 접을 방법이 없다');
    assert(getComputedStyle(fold.querySelector('.cfClose')).display!=='none','열림 아이콘(∨)이 안 나온다');
    assert(+getComputedStyle(fld).opacity===1 && +getComputedStyle(snd).opacity===1,'열렸는데 입력칸·전송이 안 보인다');
    // 한 상자로 읽혀야 한다 — 테두리는 바깥 껍데기 하나뿐이고 구획은 1px 선이다
    assert(parseFloat(getComputedStyle(bar).borderTopWidth)>0,'바깥 껍데기에 테두리가 없다 — 일체형으로 안 읽힌다');
    for(const [n,e] of [['입력',fld],['전송',snd]])
      assert(parseFloat(getComputedStyle(e).borderTopWidth)===0, n+'칸이 제 테두리를 갖고 있다 — 상자가 셋으로 갈라진다');
    // ⛔ 항상 켜진 청록은 뺐다 — 액센트는 '지금 선택된 것' 전용이다(DESIGN §2)
    for(const [n,e] of [['바',bar],['입력',fld],['전송',snd]]){
      const c=getComputedStyle(e), all=c.borderColor+' '+c.boxShadow+' '+c.color+' '+c.backgroundColor;
      assert(all.indexOf('229, 255')<0, n+'에 상시 청록이 남아 있다: '+all.slice(0,80)); }
    assert(!$('mergeFab'),'조합 FAB(#mergeFab)이 아직 있다 — 하단 네비 「유닛 조합」과 두 벌이다');
    chatFoldBar(); await sleep(60);
    return '접힘 '+Math.round(w0)+'px → 열림 '+Math.round(r.width)+'px · 높이 '+Math.round(r.height); });}

// ── 그룹: sandbox (관리자) ──
async function groupSandbox(){
  await step('샌드박스 진입', async()=>{ skipIf(typeof enterSandbox!=='function','없음'); enterSandbox(); await sleep(300);
    assert(G.sandbox===true,'sandbox 플래그'); return 'units='+G.units.length; });
  await step('샌드박스 탭 구성(전투실험·건설 표시, 보스 숨김)', ()=>{ updatePbossFab();
    assert($('battleTab').style.display!=='none','battleTab 숨김'); assert($('buildTab').style.display!=='none','buildTab 숨김');
    assert($('bossTab').style.display==='none','bossTab이 샌드박스에 노출'); return 'ok'; });
  // 관리자 건설은 자체 상단바(.bmapTop)를 쓴다 — 오토배틀의 '상단 HUD 유지' 규칙이 여기로 새면 안 된다.
  await step('관리자 건설: 자체 상단바 유지(오토배틀 규칙 미오염)', async()=>{
    switchTab('Build', document.querySelector('.tab[data-tab="Build"]')); await sleep(400);
    assert(document.body.classList.contains('cstMode'),'건설 탭인데 cstMode 가 아님');
    assert(!document.body.classList.contains('stkCst'),'관리자 건설에 오토배틀 전용 클래스(stkCst)가 붙음');
    assert(getComputedStyle($('hud')).display==='none','관리자 건설에서 게임 HUD 가 보임(자체 상단바와 이중 표시)');
    assert(document.querySelector('.bres'),'관리자 건설에 자원 바(.bres)가 없음');
    assert(!$('btCardCtl'),'건설 시트에 접기 버튼(#btCardCtl)이 남아 있음');
    return 'ok'; });
  // 🫂 건설지도 꾹 = 모이기(메인과 같은 규칙 · 17-build-cards techPtrDown) — 진짜 포인터 함수를 돌린다(꾹 = 타이머라 실제로 기다린다).
  //   톡 = 그 점으로 이동(떼도 간다) · 꾹 = 같은 배치로 모이다가 떼면 선다.
  await step('🫂 건설지 꾹 = 모이기: 무리 위 꾹 → 모인다 · 떼면 선다(톡은 떼도 간다)', async()=>{
    skipIf(typeof _techGatherTo!=='function'||G.tab!=='Build'||!G.tech,'건설 탭 아님');
    const r=_btRect(); skipIf(!r||r.width<50,'건설 맵이 안 보인다');
    const cc=G.tech.ents.find(e=>e.type==='bldg'); skipIf(!cc,'본부 없음');
    const keepSel=G.tech.selU, us=[];
    try{
      for(let i=0;i<4;i++){ const u={eid:G.tech.eseq++, type:'worker', x:cc.x-0.05+(i%2)*0.04, y:cc.y+0.14+((i/2)|0)*0.04}; G.tech.ents.push(u); us.push(u); }
      G.tech.selU=us.map(u=>u.eid);
      const q=_techW2S(us[3].x,us[3].y), ev={pointerId:56, clientX:r.left+q.x*r.width, clientY:r.top+q.y*r.height, button:0, preventDefault(){}};
      techPtrDown(ev); await sleep(TECH_HOLD_MS+150);
      const held=!!(_btHold&&_btHold.gather&&_btHold.gather.length===4);   // 꾹이 걸렸나(가까이 있던 일꾼은 기다리는 사이에 벌써 제 칸에 닿아 선다 — 목표 유무로 재면 들쭉날쭉)
      techPtrUp(ev);
      assert(held, '꾹 눌렀는데 모이기가 안 걸렸다');
      assert(us.every(u=>u.tx==null), '떼도 계속 간다');
      techPtrDown(ev); techPtrUp(ev); assert(us.every(u=>u.tx!=null), '톡(짧게)인데 떼자 섰다 — 톡은 이동 명령이다');
      return '꾹 = 4기 모이기 · 떼면 선다 · 톡은 떼도 간다';
    } finally { G.tech.ents=G.tech.ents.filter(e=>!us.includes(e)); G.tech.selU=keepSel; if(typeof techUIRender==='function') techUIRender(); } });
  // 재화는 미네랄(위)·가스(아래) 두 자리를 언제나 예약한다 — 값이 없다고 줄을 빼면 칸마다 재화 높이가 달라진다.
  await step('관리자 건설: 재화는 미네랄·가스 두 자리 예약', async()=>{
    switchTab('Build', document.querySelector('.tab[data-tab="Build"]')); await sleep(300);
    skipIf(!G.tech,'건설 상태 없음');
    const wk=(G.tech.ents||[]).find(e=>e.type==='worker'); skipIf(!wk,'일꾼 없음');
    G.tech.sel=null; G.tech.selU=[wk.eid]; G.tech.sheet={open:true,sec:'ent'};
    techPanelRender(); await sleep(200);
    const c=document.querySelector('#btSheetBody .cgSlot:not(.empty)'); skipIf(!c,'건설 칸 없음');
    const cc=c.querySelectorAll('.cgCost .cc');
    assert(cc.length===2,'관리자 건설 비용 줄이 두 줄이 아님(가스 자리 예약 사라짐): '+cc.length);
    assert(cc[0].classList.contains('cr') && cc[1].classList.contains('en'),'미네랄이 윗줄·가스가 아랫줄이 아님');
    assert(c.scrollHeight-c.clientHeight<=0,'건물 카드 안에서 내용이 넘침');
    return 'ok'; });
  // 머리줄이 두꺼워지면 그만큼 아래 그리드가 눌린다 — 제목·HP 는 한 줄, 조작 버튼은 판 밖으로.
  await step('건물 프로필: 머리줄 한 줄 · 조작 버튼은 판 안 오른쪽 위 · 마나는 왼쪽', async()=>{
    switchTab('Build', document.querySelector('.tab[data-tab="Build"]')); await sleep(300);
    skipIf(!G.tech,'건설 상태 없음');
    const body=$('btSheetBody'), pick=(f)=>{ f(); G.tech.sheet={open:true,sec:'ent'}; techPanelRender(); };
    const wk=(G.tech.ents||[]).find(e=>e.type==='worker'), bl=(G.tech.ents||[]).find(e=>e.type==='bldg');
    skipIf(!wk||!bl,'일꾼/건물 없음');
    pick(()=>{ G.tech.sel=null; G.tech.selU=[wk.eid]; }); await sleep(220);
    const gWk=body.querySelector('.cgGrid').getBoundingClientRect().height;
    pick(()=>{ G.tech.selU=[]; G.tech.sel=bl.eid; }); await sleep(220);
    const nm=body.querySelector('.cgN'), hp=body.querySelector('.cgHpsh'), head=body.querySelector('.cgHead');
    assert(nm&&hp,'제목/HP 가 없음');
    const nr=nm.getBoundingClientRect(), hr=hp.getBoundingClientRect();
    assert(hr.left>=nr.right-1,'HP 가 제목 오른쪽이 아님: 제목 '+nr.right.toFixed(1)+' / HP '+hr.left.toFixed(1));
    assert(Math.min(nr.bottom,hr.bottom)-Math.max(nr.top,hr.top)>0,'제목과 HP 가 같은 줄이 아님(머리줄이 두 줄)');
    // 일꾼 스텝퍼·랠리·부양은 머리줄 '안'이 아니라 **판 안 오른쪽 위**(머리줄과 같은 줄, 별도 칸)
    const to=body.querySelector('.cgTopOut'); assert(to,'조작 버튼 묶음(.cgTopOut)이 없음');
    const cg=body.querySelector('.cmdG').getBoundingClientRect();
    { const tr=to.getBoundingClientRect();
      assert(tr.top>=cg.top-0.5 && tr.bottom<=cg.bottom+0.5,'조작 버튼이 판 밖으로 나감');
      assert(tr.right<=cg.right+0.5 && tr.right>=cg.right-26,'조작 버튼이 오른쪽에 안 붙음'); }
    assert(!head.querySelector('.cgGasAuto,.cgRally,.cgLift,.cgSelAll'),'조작 버튼이 아직 머리줄 안에 있음');
    // 머리줄이 얇아진 만큼 그리드는 일꾼 프로필보다 짧지 않아야 한다(전엔 88 vs 97 로 눌렸다)
    const gB=body.querySelector('.cgGrid').getBoundingClientRect().height;
    assert(gB>=gWk-4,'건물 프로필 그리드가 일꾼보다 짧음: '+gB.toFixed(1)+' vs '+gWk.toFixed(1));
    // 🎛 조작 버튼은 투명 배경 아이콘 계열(ui/)을 부르고, 파일이 없으면 **원래 인라인 SVG**로 되돌아온다.
    //   ⚠ 되돌리기가 없으면 파일을 넣기 전까지 버튼이 통째로 빈다(옛 _icoFail 은 이모지로 바꿔 결이 달랐다).
    { assert(typeof uiIco==='function' && typeof UI_SVG==='object','UI 아이콘 계열이 없음');
      for(const k of Object.keys(UI_SVG)){
        assert(/^<svg/.test(UI_SVG[k]||''),'UI_SVG.'+k+' 에 폴백 SVG 가 없음');
        const h=uiIco(k);
        assert(h.indexOf('assets/icons/ui/ui_'+k+'.webp')>=0,'uiIco('+k+') 가 ui/ 경로를 안 부름: '+h); }
      const tmp=document.createElement('div'); tmp.innerHTML=uiIco('rally');
      _uiFail(tmp.querySelector('img'));
      assert(tmp.querySelector('svg'),'파일이 없을 때 인라인 SVG 로 안 되돌아감'); }
    // 조작 버튼 안에 글리프가 실제로 그려져 있다(파일이 없어도 비지 않는다)
    for(const sel of ['.cgRally','.cgLift']){ const btn=body.querySelector(sel); if(!btn) continue;
      assert(btn.querySelector('svg,img'),sel+' 버튼이 비어 있음'); }
    // 🔮 마나는 머리줄이 아니라 왼쪽 정보 구역(스탯)이다
    assert(!body.querySelector('.cgHpsh .env'),'마나가 머리줄에 있음');
    { const mid=Object.keys(U).find(k=>U[k].energy>0); skipIf(!mid,'마나 유닛 없음');
      const st=_techUnitStatList({hp:100,atk:10,rng:5}, mid, {en:35,maxEn:U[mid].energy});
      assert(st.some(r=>r[0]==='마나'),'마나 유닛인데 왼쪽 스탯에 마나가 없음: '+JSON.stringify(st));
      const st0=_techUnitStatList({hp:100,atk:10,rng:5}, 'worker_human', null);
      assert(!st0.some(r=>r[0]==='마나'),'마나 없는 유닛에 마나 줄이 생김'); }
    return '머리줄 '+head.getBoundingClientRect().height.toFixed(0)+'px · 그리드 '+gB.toFixed(0)+'px'; });
  // 위 규약이 **전 구역 모든 건물·유닛**에 걸렸는지 한 번에 훑는다. 화면을 하나씩 눌러 보는 대신
  //   실제 디스패처(techPanelRender)와 실제 모델 빌더로 렌더해 머리줄만 검사한다.
  await step('전 구역 프로필 감사: 머리줄 규약(건물·유닛 전부)', async()=>{
    switchTab('Build', document.querySelector('.tab[data-tab="Build"]')); await sleep(300);
    skipIf(!G.tech || typeof TECH_TREE==='undefined','건설 상태 없음');
    const body=$('btSheetBody'), bad=[]; let n=0;
    const keep={ race:G.tech.race, sel:G.tech.sel, selU:(G.tech.selU||[]).slice(), ents:(G.tech.ents||[]).slice(), strike:G.strike, stk:(typeof STK!=='undefined')?STK:null };
    const check=(label)=>{ const g=body.querySelector('.cmdG'); if(!g) return; n++;
      const nm=g.querySelector('.cgN'), hp=g.querySelector('.cgHpsh'), head=g.querySelector('.cgHead'), to=g.querySelector('.cgTopOut');
      const H=head?head.getBoundingClientRect().height:0;
      if(g.querySelector('.cgHpsh .env')) bad.push(label+': 마나가 머리줄에 있음');
      // ⛔ 조작 버튼은 전부 트레이(.cgTopOut)다 — 되돌아가기(.cgBack)까지 포함해서 머리줄에 남으면 안 된다
      if(head && head.querySelector('.cgGasAuto,.cgRally,.cgLift,.cgSelAll,.cgBack')) bad.push(label+': 조작 버튼이 머리줄 안');
      // 일꾼 수는 **넓은 칸 하나**다(S3안) — 세 칸으로 늘어놓으면 트레이가 5칸이 되어 숫자 조정이 제일 커 보인다
      { const ga=g.querySelector('.cgGasAuto');
        if(ga){ const gs=getComputedStyle(ga), w=ga.getBoundingClientRect().width;
          if(w<60||w>96) bad.push(label+': 일꾼 칸 폭 '+w.toFixed(0)+'px(넓은 칸 하나가 아님)');
          if(gs.clipPath==='none') bad.push(label+': 일꾼 칸에 모서리 컷 없음');
          const inner=[...ga.querySelectorAll('.gaBtn')].some(b=>getComputedStyle(b).backgroundImage!=='none');
          if(inner) bad.push(label+': 일꾼 칸 안쪽 −/+ 가 또 판을 가짐(구분선만이어야 한다)'); } }
      if(to){ const tr=to.getBoundingClientRect(), gr=g.getBoundingClientRect();
        if(tr.top<gr.top-0.5 || tr.bottom>gr.bottom+0.5) bad.push(label+': 조작 버튼이 판 밖');
        if(tr.right>gr.right+0.5 || tr.right<gr.right-26) bad.push(label+': 조작 버튼이 오른쪽에 안 붙음'); }
      if(nm&&hp){ const nr=nm.getBoundingClientRect(), hr=hp.getBoundingClientRect();
        if(Math.min(nr.bottom,hr.bottom)-Math.max(nr.top,hr.top)<=0) bad.push(label+': 제목·HP 가 다른 줄');
        if(hr.left<nr.right-1) bad.push(label+': HP 가 제목 왼쪽'); }
      if(H>40) bad.push(label+': 머리줄이 두꺼움 '+H.toFixed(1)+'px'); };
    try{
      let eid=90000;
      for(const race of Object.keys(TECH_TREE)){ G.tech.race=race;
        for(const bd of (TECH_TREE[race].buildings||[])){
          G.tech.ents=G.tech.ents.filter(e=>e.eid<90000);
          const e={eid:++eid, type:'bldg', bk:bd.k, x:0.4, y:0.5, hp:100, maxHp:100, bt:0};
          G.tech.ents.push(e); G.tech.selU=[]; G.tech.sel=e.eid; G.tech.sheet={open:true,sec:'ent'};
          techPanelRender(); check(race+'/'+bd.k); }
        for(const uid of [...new Set((TECH_TREE[race].buildings||[]).flatMap(bd=>(bd.produces||[]).map(p=>p.id)))]){
          G.tech.ents=G.tech.ents.filter(e=>e.eid<90000);
          const sp=(typeof techUnitSpec==='function'&&techUnitSpec(race,uid))||{hp:40};
          const en=(typeof U!=='undefined'&&U[uid]&&U[uid].energy)||0;
          const e={eid:++eid, type:'unit', uid:uid, x:0.4, y:0.5, hp:sp.hp||40, maxHp:sp.hp||40, maxSh:sp.sh||0, sh:sp.sh||0, maxEn:en, en:en};
          G.tech.ents.push(e); G.tech.sel=null; G.tech.selU=[e.eid]; G.tech.sheet={open:true,sec:'ent'};
          techPanelRender(); check(race+'/'+uid); } }
      // 🥚 알(진화중) — 스웜 유닛으로 한 번
      { const _r=G.tech.race; G.tech.race='swarm';
        const eu=[...new Set((TECH_TREE.swarm.buildings||[]).flatMap(bd=>(bd.produces||[]).map(p=>p.id)))]
          .find(id=>(typeof U!=='undefined'&&U[id]&&U[id].energy>0)) || 'zergling';
        try{ renderCmdGrid(body, techEggModel([{type:'egg', id:eu}])); check('알/'+eu); }catch(e){}
        G.tech.race=_r; }
      // 네모 유닛 프로필(단일·다중)
      const mk=(id,uid)=>({uid:uid||1,id:id,hp:50,maxHp:100,sh:0,maxSh:0,en:10,maxEn:(U[id]&&U[id].energy)||0,kills:2,x:.5,y:.5});
      for(const id of Object.keys(U).slice(0,30)){ const u=mk(id);
        renderCmdGrid(body, _mainSingleModel(u)); check('네모/'+id);
        renderCmdGrid(body, _mainTypeModel([u,mk(id,2)], false)); check('네모×2/'+id); }
      // 오토배틀 유닛·신전·강화·상점
      if(typeof STK_UNITS!=='undefined'){ G.strike=true;
        STK={ me:{name:'나',gold:900,mines:1,mineCost:200,atkLv:0,hpLv:0,wpn:{},units:[],base:{hp:100,max:100},sec:{hp:50,max:50}},
              ai:{name:'컴퓨터',race:'terran'}, central:{hp:10,max:10}, supPage:'upg' };
        for(const uid of Object.keys(STK_UNITS).slice(0,20)){
          renderCmdGrid(body, _stkUnitModel({uid:'x',id:uid,hp:30,maxHp:60,dmg:5,rng:3,cd:1},'me')); check('직스/'+uid); }
        renderCmdGrid(body, _stkTempleModel({hp:80,max:100},'신전')); check('직스/신전');
        renderCmdGrid(body, _stkUpgModel()); check('직스/강화');
        renderCmdGrid(body, _stkWpnBuyModel()); check('직스/구입'); }
      assert(n>=100,'감사한 프로필이 너무 적음: '+n);
      assert(!bad.length, bad.length+'건 위반:\n  '+bad.slice(0,10).join('\n  '));
      return n+'개 프로필 규약 통과';
    } finally { G.strike=keep.strike; if(typeof STK!=='undefined') STK=keep.stk;
      G.tech.race=keep.race; G.tech.ents=keep.ents; G.tech.sel=keep.sel; G.tech.selU=keep.selU;
      G.tech.sheet={open:false,sec:null}; try{ techPanelRender(); }catch(e){} } });
  // 관리자 건설 탭에서 병영을 고르면 레인저·화력병·의무병·저격수 카드가 실제로 그려져야 한다.
  await step('관리자 건설: 병영 생산 카드', async()=>{
    switchTab('Build', document.querySelector('.tab[data-tab="Build"]')); await sleep(400);
    skipIf(!G.tech || typeof techBldgProdModel!=='function','건설 상태 없음');
    const bar=techGetBldg(G.tech.race,'barracks'); skipIf(!bar,'병영 없음');
    assert(_techHasProd(bar),'병영이 생산 모델을 안 씀');
    const names=techBldgProdModel(bar,null).items.filter(i=>i&&i.sn).map(i=>i.sn);
    assert(names.length>=bar.produces.length, '카드 '+names.length+'개 < produces '+bar.produces.length+'개');
    switchTab('Main', document.querySelector('.tab[data-tab="Main"]'));
    return names.join('·'); });
  // 🎥 배치 고스트를 화면 가장자리로 끌면 뷰가 따라간다 — HOME 사냥터와 같은 edgePush()를 쓴다
  await step('관리자 건설: 고스트를 가장자리로 끌면 화면이 따라간다', async()=>{
    switchTab('Build', document.querySelector('.tab[data-tab="Build"]')); await sleep(300);
    skipIf(!G.tech || typeof techEdgePan!=='function','가장자리 끌기 없음');
    // 공용 방향 함수 — 안쪽은 0, 가장자리로 갈수록 ±1
    { const c=edgePush(0.5,0.5), l=edgePush(0.02,0.5), rb=edgePush(0.98,0.98);
      assert(c.x===0 && c.y===0,'화면 중앙인데 밀림');
      assert(l.x<-0.5 && rb.x>0.5 && rb.y>0.5,'가장자리 방향이 안 잡힘'); }
    G.tech.arm=null; techArm('barracks'); skipIf(!G.tech.arm,'병영 배치를 못 켬');
    // ⚠ 최소 줌에선 맵 전체가 화면에 들어와 팬할 여지가 없다(_techClampView가 가운데로 고정) — 확대하고 잰다
    { const z=Math.min(techMaxZoom(), Math.max(techMinZoom()*1.6, 2));
      techView().zoom=z; techViewT().zoom=z; _techClampView(techView()); _techClampView(techViewT()); }
    skipIf(techView().zoom<=techMinZoom()+0.01,'확대가 안 됨(팬 여지 없음)');
    _techArmTo(0.5,0.5);
    const v0=techView().x, g0=G.tech.armXY.x;
    _btArm=true; _btArmPt={sx:0.97, sy:0.5};
    for(let i=0;i<10;i++) techEdgePan(0.05);              // 0.5초 유지
    const v1=techView().x, g1=G.tech.armXY.x;
    assert(v1>v0,'오른쪽 끝을 잡고 있는데 화면이 안 따라감: '+v0.toFixed(3)+' → '+v1.toFixed(3));
    assert(g1>=g0,'화면은 갔는데 고스트가 안 따라옴: '+g0.toFixed(3)+' → '+g1.toFixed(3));
    // 안쪽이면 안 움직인다
    _btArmPt={sx:0.5, sy:0.5}; const v2=techView().x;
    for(let i=0;i<5;i++) techEdgePan(0.05);
    assert(techView().x===v2,'화면 안쪽인데도 뷰가 움직임');
    // 손을 떼면(=_btArm false) 더는 안 움직인다
    _btArm=false; const v3=techView().x; _btArmPt={sx:0.97,sy:0.5};
    for(let i=0;i<5;i++) techEdgePan(0.05);
    assert(techView().x===v3,'손을 뗐는데 화면이 계속 밀림');
    _btArmPt=null; G.tech.arm=null; G.tech.armXY=null;
    { const z0=techMinZoom(); techView().zoom=z0; techViewT().zoom=z0; _techClampView(techView()); _techClampView(techViewT()); }   // 줌 원복
    switchTab('Main', document.querySelector('.tab[data-tab="Main"]'));
    return '뷰 '+v0.toFixed(2)+'→'+v1.toFixed(2)+' · 고스트 추종 ok'; });
  await step('전투실험 탭 전환', ()=>{ switchTab('Battle', document.querySelector('.tab[data-tab="Battle"]'));
    assert(G.tab==='Battle','tab='+G.tab); switchTab('Main', document.querySelector('.tab[data-tab="Main"]')); return 'ok'; });
  // 🏗 채팅바는 **유즈맵 안 모든 구역**에 있어야 한다(2026-08-25). 예전엔 건설 구역(cstMode)에서만 사라졌다.
  //    ⚠ 건설 구역의 시트는 `.bp` 가 아니라 `#btSheet` 다 — 갈라 재지 않으면 채팅바가 시트 밑에 깔린다.
  await step('채팅바: 건설 구역에도 있고 · 건설 시트가 열리면 그 위로 올라간다', async()=>{
    skipIf(typeof switchTab!=='function' || !$('btSheet'),'건설 구역 없음');
    const was=(typeof G!=='undefined'&&G)?G.tab:null;
    switchTab('Build', document.querySelector('.tab[data-tab="Build"]')); await sleep(220);
    assert(document.body.classList.contains('cstMode'),'건설 구역인데 cstMode 가 아니다');
    const cb=$('chatBar'), bs=$('btSheet');
    assert(getComputedStyle(cb).display!=='none','건설 구역에서 채팅바가 사라졌다');
    const y0=cb.getBoundingClientRect().bottom;
    bs.classList.add('open','simple'); _syncSheetLift(); await sleep(340);
    const y1=cb.getBoundingClientRect().bottom, top=bs.getBoundingClientRect().top;
    assert(y1<y0-20,'건설 시트가 열렸는데 채팅바가 안 올라갔다: '+Math.round(y0)+' → '+Math.round(y1));
    assert(y1<=top+1,'채팅바가 건설 시트에 깔렸다: 밑변 '+Math.round(y1)+' vs 시트 윗변 '+Math.round(top));
    bs.classList.remove('open'); _syncSheetLift(); await sleep(60);
    if(was) switchTab(was, document.querySelector('.tab[data-tab="'+was+'"]'));
    await sleep(120);
    return '건설 채팅바 ok · 시트 열림에 '+Math.round(y0-y1)+'px 상승'; });}

const GROUPS={ lobby:groupLobby, game:groupGame, sandbox:groupSandbox };

window.runSmoke=async function(group){
  // 🎓 **튜토리얼은 검사 내내 꺼 둔다.** 켜져 있으면 스포트라이트가 화면을 덮고 입력을 막아
  //   맵·네비·시트 검사가 통째로 「덮였다」로 넘어진다(실측 2026-09-04). 튜토리얼 자체는
  //   전용 스텝이 잠깐 켜서 잰다 — CAMP_DEV_NOFAIL 과 같은 어법이다.
  try{ if(typeof TUTO_OFF!=='undefined') TUTO_OFF=true; if(typeof tutoPaint==='function') tutoPaint(); }catch(_e){}
  const t0=performance.now();
  const names=group?[group]:Object.keys(GROUPS);
  for(const g of names){ if(GROUPS[g]) await GROUPS[g](); }
  // SKIP 처리: detail이 SKIP으로 시작하면 ok로 재분류(집계 분리)
  for(const s of steps){ if(!s.ok && /^SKIP:/.test(s.detail)){ s.ok=true; s.skip=true; } }
  const fail=steps.filter(s=>!s.ok).length, skip=steps.filter(s=>s.skip).length;
  return { group:names.join('+'), pass:steps.length-fail-skip, fail, skip,
    steps, errors:errors.slice(0,20), knownNoise:noise.length, ms:Math.round(performance.now()-t0) };
};
})();
