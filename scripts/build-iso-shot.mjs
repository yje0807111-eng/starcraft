/* ============================================================================
 * build-iso-shot.mjs — 🔷 캠프 밖 건설지(관리자 건설 탭 · 오토 배틀 건설지·전장)를 눈으로 본다 (2026-12-08)
 *
 *   건설 격자가 어디서나 마름모가 됐다(19-camp campPatchIso). 칸·바닥 무늬·건물 각도·발판 그림이
 *   **한 격자로 맞물리는지**는 숫자로 못 본다 — 찍어서 본다.
 *
 * 사용: CHROME_PATH=<chrome> node scripts/build-iso-shot.mjs
 *   → docs/mock/build-iso-{admin,admin-arm,stk,field}.png + 콘솔에 배치 결과(칸·겹침)
 * ========================================================================== */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import url from 'node:url'; import puppeteer from 'puppeteer-core';
const ROOT=path.resolve(path.dirname(url.fileURLToPath(import.meta.url)),'..');
const OUT=path.join(ROOT,'docs/mock'); fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((q,s)=>{try{const p=decodeURIComponent(new URL(q.url,'http://x').pathname);
 let f=path.join(ROOT,p==='/'?'sc-ums-web.html':p); if(!f.startsWith(ROOT)){s.writeHead(403);return s.end();}
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end('nf');}
 s.writeHead(200,{'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(s);
}catch(e){s.writeHead(500);s.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const CHROME=process.env.CHROME_PATH;
if(!CHROME||!fs.existsSync(CHROME)){ console.error('CHROME_PATH 를 지정하세요'); process.exit(2); }
const b=await puppeteer.launch({executablePath:CHROME,headless:'new',protocolTimeout:300000,
  args:['--mute-audio','--no-sandbox','--disable-gpu-sandbox']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,200)));
await pg.goto(`http://127.0.0.1:${server.address().port}/sc-ums-web.html`,{waitUntil:'load'});
await pg.waitForFunction('typeof enterSandbox==="function" && typeof campIsoOn==="function"',{timeout:30000});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await sleep(2600);
await pg.evaluate(()=>{ try{ TUTO_OFF=true; }catch(e){} });
await pg.addStyleTag({content:'#opening,#titleBg,#titleBlack,#titleMark,#auth{display:none !important}'});   // 타이틀·로그인 화면은 게임 위에 떠 있다 — 찍는 동안만 걷는다

// 건물을 놓는다 — 사람이 하는 것과 같은 길(techArm → armXY → techConfirmPlace). 돌려주는 값 = 놓였나 + 칸
const place=`(function(bk,x,y){ techArm(bk); if(!G.tech.arm) return {bk:bk, ok:false, why:'arm 안 됨'};
  const f=_techFoot(G.tech.race,bk), s=_techSnap(x,y,f.w,f.h); G.tech.armXY={x:s.cx,y:s.cy};
  const ok=techArmValid(s.cx,s.cy); if(ok) techConfirmPlace(); else techCancelArm();
  return {bk:bk, ok:ok, c0:s.c0, r0:s.r0, n:s.w}; })`;

// ① 관리자 건설 탭
await pg.evaluate(()=>{ enterSandbox(); });
await sleep(500);
await pg.evaluate(()=>{ switchTab('Build', document.querySelector('.tab[data-tab="Build"]')); });
await sleep(900);
const admin=await pg.evaluate((place)=>{ const P=eval(place);
  G.tech.inf=true; G.tech.nocool=true;
  const T=TECH_TREE[G.tech.race], keys=T.buildings.map(b=>b.k), out=[];
  const hq=G.tech.ents.find(e=>e.type==='bldg');
  const pick=(...c)=>c.find(k=>keys.indexOf(k)>=0);
  const sup=pick('depot','supply'), bar=pick('barracks'), eng=pick('ebay','engineering','academy');
  // 본부 옆으로 병영 둘을 **맞대어** 놓고(심시티 틈), 보급소·공학소를 흩어 놓는다
  if(bar){ out.push(P(bar,0.40,0.45)); out.push(P(bar,0.40,0.45)); out.push(P(bar,0.62,0.50)); }
  if(sup){ out.push(P(sup,0.30,0.62)); out.push(P(sup,0.70,0.66)); }
  if(eng) out.push(P(eng,0.50,0.72));
  const addon=T.buildings.find(b=>b.addonTo===bar);
  if(addon){ techArm(addon.k); out.push({bk:addon.k, addon:true, ok:G.tech.ents.some(e=>e.bk===addon.k)}); }
  return { race:G.tech.race, iso:campIsoOn(), cols:techCols(), keys:keys.slice(0,14), hq:hq&&hq.bk, placed:out,
    ents:G.tech.ents.filter(e=>e.type==='bldg').map(e=>{ const s=_techEntFoot(e); return e.bk+'@'+s.c0+','+s.r0+'/'+s.w; }) };
}, place);
console.log('관리자:', JSON.stringify(admin));
await sleep(1500);
await pg.screenshot({path:path.join(OUT,'build-iso-admin.png')});
// 배치 중 발판 — 마름모 칸으로 그려지나
await pg.evaluate(()=>{ const T=TECH_TREE[G.tech.race], k=(T.buildings.find(b=>b.k==='barracks')||T.buildings[1]).k;
  techArm(k); const s=_techSnap(0.62,0.34,4,4); G.tech.armXY={x:s.cx,y:s.cy}; techMapRender(); });
await sleep(700);
await pg.screenshot({path:path.join(OUT,'build-iso-admin-arm.png')});
const foot=await pg.evaluate(()=>{ const f=document.querySelector('#cstMain .bfoot, #cstLabels .bfoot');
  const fl=document.querySelector('#cstMain .bmapFloor'), cs=fl?getComputedStyle(fl):null;
  const r={ foot:f?f.className:null, svg:!!(f&&f.querySelector('svg')), floor:cs?cs.backgroundImage.slice(-40):null, size:cs?cs.backgroundSize:null, pos:cs?cs.backgroundPosition:null };
  techCancelArm(); return r; });
console.log('발판·바닥:', JSON.stringify(foot));

// ② 오토 배틀 — 건설지 · 전장
await pg.evaluate(()=>{ switchTab('Battle', document.querySelector('.tab[data-tab="Battle"]')); });
await sleep(900);
await pg.screenshot({path:path.join(OUT,'build-iso-sandbox.png')});
await pg.reload({waitUntil:'load'});
await pg.waitForFunction('typeof strikeStart==="function" && typeof campIsoOn==="function"',{timeout:30000});
await sleep(2600);
await pg.evaluate(()=>{ try{ TUTO_OFF=true; }catch(e){} });
await pg.addStyleTag({content:'#opening,#titleBg,#titleBlack,#titleMark,#auth{display:none !important}'});
await pg.evaluate(()=>{ try{ const ph=document.getElementById('phone'); if(ph) ph.classList.add('inGame'); strikeStart(); G.loading=false; }catch(e){ console.log('stk '+e.message); } });
await sleep(1200);
await pg.evaluate(()=>{ try{ strikeSwitchTab('Build'); }catch(e){ console.log('tab '+e.message); } });
await sleep(900);
const stk=await pg.evaluate((place)=>{ const P=eval(place);
  const T=TECH_TREE[G.tech.race], keys=T.buildings.map(b=>b.k), out=[];
  try{ if(STK&&STK.me) STK.me.gold=99999; techSyncWallet(); }catch(e){}
  const v=techView(), cx=v.x, cy=v.y;
  const bar=keys.indexOf('barracks')>=0?'barracks':keys[2];
  out.push(P(bar,cx,cy)); out.push(P(bar,cx+0.09,cy+0.03)); out.push(P(keys[1],cx-0.06,cy+0.07));
  const fl=document.querySelector('#cstMain .bmapFloor'), cs=fl?getComputedStyle(fl):null;
  return { race:G.tech.race, cols:techCols(), wallet:!!techWallet(), view:{x:+v.x.toFixed(3),y:+v.y.toFixed(3),z:+v.zoom.toFixed(2)}, placed:out,
    floor:cs?cs.backgroundImage.slice(-40):null, size:cs?cs.backgroundSize:null,
    ents:G.tech.ents.filter(e=>e.type==='bldg').map(e=>{ const s=_techEntFoot(e); return e.bk+'@'+s.c0+','+s.r0+'/'+s.w; }) };
}, place);
console.log('오토 배틀 건설지:', JSON.stringify(stk));
await sleep(1500);
await pg.screenshot({path:path.join(OUT,'build-iso-stk.png')});
await pg.evaluate(()=>{ try{ strikeRestHome(); }catch(e){ console.log('home '+e.message); } });
await sleep(1800);
await pg.screenshot({path:path.join(OUT,'build-iso-field.png')});

// ③ 📏 **같은 땅에 몇 채 들어가나** — 마름모 칸 ↔ 옛 네모 칸(`_campIsoOff` 로 원본 격자를 잠깐 켠다).
//   발판이 4×3 → 4×4칸으로 바뀌었지만 마름모 한 칸은 네모 한 칸의 1/4 넓이다 — 건설지 용량(= 확장의 값)이 달라진다.
//   ⚠ 건설지 구역을 촘촘히 훑어 「놓을 수 있으면 놓는다」로 채운 수다(사람이 공들여 채운 최대치가 아니다 · 두 격자를 같은 방법으로 잰다).
await pg.evaluate(()=>{ try{ strikeSwitchTab('Build'); }catch(e){} });
await sleep(600);
const cap=await pg.evaluate(()=>{
  const fill=(bk, iso)=>{ const T=G.tech, keep=T.ents; T.ents=keep.filter(e=>e.type==='bldg' && e.bt<=0).map(e=>Object.assign({},e));
    const base=T.ents.length, arm0=T.arm; let n=0; _campIsoOff=!iso;
    try{ T.arm=bk; const cw=_techCW(), ch=_techCH();
      for(let y=techY0(); y<=techY1(); y+=ch/4) for(let x=TECH_GRID.x0; x<=TECH_GRID.x1; x+=cw/4){
        if(!techArmValid(x,y)) continue; const f=_techFoot(T.race,bk), s=_techSnap(x,y,f.w,f.h);
        T.ents.push({eid:900000+n, type:'bldg', bk:bk, x:s.cx, y:s.cy, bt:0}); n++; }
    } finally { _campIsoOff=false; T.arm=arm0; T.ents=keep; }
    return n; };
  const out={ cols:techCols(), rows:_techRows() };
  for(const bk of ['barracks','supply']) out[bk]={ 마름모:fill(bk,true), 네모:fill(bk,false) };
  return out; });
console.log('용량(건설지에 가득 채운 수):', JSON.stringify(cap));

if(errs.length) console.log('⚠ 페이지 오류:', errs.slice(0,6).join(' | '));
console.log('찍었다 → docs/mock/build-iso-*.png');
await b.close(); server.close();
