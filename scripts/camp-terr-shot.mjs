/* ============================================================================
 * camp-terr-shot.mjs — 🗺 지형층(벽·언덕·램프)을 눈으로 본다 (2026-09-10)
 *
 * ⭐ **왜 필요한가** — 이 프로젝트는 움직임·그림을 숫자로만 좇다가 여러 번 헛짚었다.
 *   지형은 「칸이 맞물리나 / 절벽이 높이로 읽히나」가 전부라 **찍어서 봐야 한다.**
 *
 * 사용: CHROME_PATH=/opt/pw-browsers/chromium node scripts/camp-terr-shot.mjs
 *   → docs/mock/camp-terr-*.png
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
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,160)));
await pg.goto(`http://127.0.0.1:${server.address().port}/sc-ums-web.html`,{waitUntil:'load'});
await pg.waitForFunction('typeof openHome==="function" && typeof campState==="function"',{timeout:30000});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await sleep(2600);   // ⚠ 부팅이 끝나기를 기다린다 — 먼저 감추면 로그인 화면이 다시 선다
await pg.evaluate(()=>{ try{ TUTO_OFF=true; }catch(e){}   // 🎓 튜토리얼은 화면을 덮고 던전 진입을 되돌린다 — 검사에서는 끈다
  try{ const S=guideState(); if(S){ S.zt=S.zt||{}; for(const t of ZONE_TIPS) S.zt[t.id]=1; } }catch(e){}   // 🗺 구역 안내도 「이미 봤다」로
  if(typeof CHAR==='function' && !CHAR()) profCreateChar('ranger','지형');
  try{ const C=campState(); if(C && !C.race) C.race='terran'; }catch(e){}
  try{ showAppScreen('homeScreen'); campOpen(); }catch(e){} });
await sleep(2000);
{ const ok=await pg.evaluate(()=>!!document.querySelector('#phone.campMode #cstMain .bmapFloor'));
  if(!ok){ console.error('⛔ 캠프가 안 열렸다'); await b.close(); server.close(); process.exit(1); } }

// 🏕 집(캠프) — 바닥 타일의 주 무대다
await pg.screenshot({path:path.join(OUT,'camp-terr-home.png')});
// 🏰 던전 1 로 들어간다 — 지형은 던전에서만 켜진다(집은 평지다)
//   ⚠ 병력이 0 이면 **한 프레임 만에 전멸 판정**이 나 캠프로 되돌아간다(19-camp _wiped).
//     지형을 보는 것이 목적이므로, 전장이 열린 뒤 **전투 단계만 멈춘다**(게임 코드는 안 고친다).
//   🎲 씨앗을 못박아 네 장이 **같은 지형**을 보게 한다.
await pg.evaluate(()=>{ try{ campEnterDungeon(1); campState().foeSeed=20260910; }catch(e){} });
await sleep(600);
await pg.evaluate(()=>{ try{ window.campCombatStep=function(){}; }catch(e){} });
await sleep(1200);
{ const dg=await pg.evaluate(()=>campDgN());
  if(dg!==1){ console.error('⛔ 던전에 안 들어갔다(dg='+dg+') — 지형은 던전에서만 켜진다'); await b.close(); server.close(); process.exit(1); } }

const info=await pg.evaluate(()=>{
  if(typeof CAMPT==='undefined'||!CAMPT) return {err:'CAMPT 가 없다'};
  const T=CAMPT; let hi=0,wall=0,ramp=0;
  for(let i=0;i<T.h.length;i++){ if(T.h[i])hi++; if(T.w[i])wall++; if(T.r[i])ramp++; }
  const cv=document.querySelector('#cstMain .bmapTerr');
  return { cols:T.cols, rows:T.rows, wy0:+T.wy0.toFixed(3), hi, wall, ramp,
           baked:!!T.bake, paths:T.bake?T.bake.paths.length:0, ramps:T.ramps.length, blobs:T.blobs.length,
           canvas:!!cv, cw:cv?cv.width:0, ch:cv?cv.height:0,
           conn:(typeof campTerrConnected==='function')?campTerrConnected():null,
           fogHi:(function(){ const f=G.tech&&G.tech.fog; if(!f) return -1; let n=0; for(const v of f.height) if(v) n++; return n; })() };
});
console.log('지형:', JSON.stringify(info));

// ① 들어갔을 때 보이는 화면
await pg.screenshot({path:path.join(OUT,'camp-terr-enter.png')});
// ② 안개를 걷고 **끝까지 축소**해 본다 — 지형 전체가 한 화면에 들어와야 판단이 된다
await pg.evaluate(()=>{ try{ if(G.tech&&G.tech.fog) G.tech.fog.on=false;
  const v=techView(), t=techViewT(); t.zoom=1.0; t.x=0.5; t.y=0.16; }catch(e){} });
await sleep(900);
await pg.screenshot({path:path.join(OUT,'camp-terr-nofog.png')});
// ③ 고원 밑변으로 당겨 본다 — 절벽·램프가 높이로 읽히나
await pg.evaluate(()=>{ try{ const v=techView(), t=techViewT();
  t.zoom=2.6; t.x=0.5; t.y=-0.13; }catch(e){} });
await sleep(900);
await pg.screenshot({path:path.join(OUT,'camp-terr-cliff.png')});
// ④ 벽 구역
await pg.evaluate(()=>{ try{ const v=techView(), t=techViewT();
  t.zoom=2.2; t.x=0.5; t.y=0.02; }catch(e){} });
await sleep(900);
await pg.screenshot({path:path.join(OUT,'camp-terr-wall.png')});
// ④-B 🚪 **오르막(램프) 확대** — 「여기로 올라간다」가 그림으로 읽히나
await pg.evaluate(()=>{ try{
  const T=CAMPT;
  let ri=-1; for(let i=0;i<T.r.length;i++) if(T.r[i]){ ri=i; break; }
  if(ri<0) return;
  const gx=T.cx[ri], gy=T.cy[ri];   // 🔷 칸이 마름모라 중심은 지형이 들고 있다
  const v=techView(), t=techViewT(); t.zoom=3.2; t.x=gx; t.y=gy+0.02;
}catch(e){ console.log('ramp '+e.message); } });
await sleep(900);
await pg.screenshot({path:path.join(OUT,'camp-terr-ramp.png')});

// ⑤ 👁 시야 차단 — 절벽 **아래**에 병력을 세우고 안개를 켠 채로 본다
//   (고원 위가 안 열리면 성공 · 램프는 낮은 쪽이라 보인다)
await pg.evaluate(()=>{ try{
  const f=G.tech.fog; f.on=true;
  // 고원 밑변에서 세 칸 아래 — 가운데 열
  const C=f.cols, tx=Math.floor(C/2); let last=-1;
  for(let ty=0;ty<f.rows;ty++) if(f.height[ty*C+tx]) last=ty;
  const sp0=(f.wy0==null?0:f.wy0), span=(f.wy1==null?1:f.wy1)-sp0;
  const wy=sp0+((last+4+0.5)/f.rows)*span, W=CAMPB.world;
  campWithStk(()=>{ for(let i=0;i<5;i++) strikeSpawnUnit('me','marine'); });
  CAMPB.ai.units.forEach(u=>{u.dead=true;});
  const t=(wy-(-0.26))/(1-(-0.26));                        // 격자 → 레인 t
  const sy=(t*0.72+0.14)*W;
  CAMPB.me.units.forEach((u,i)=>{ u.x=W*(0.5+(i-2)*0.02); u.y=sy; });
  techFogCompute(); techFogDraw();
  const v=techView(), vt=techViewT(); vt.zoom=1.0; vt.x=0.5; vt.y=0.16;
}catch(e){ console.log('shot5 '+e.message); } });
await sleep(1000);
await pg.screenshot({path:path.join(OUT,'camp-terr-fog.png')});
{ const r=await pg.evaluate(()=>{ const f=G.tech.fog, C=f.cols, tx=Math.floor(C/2);
    let last=-1; for(let ty=0;ty<f.rows;ty++) if(f.height[ty*C+tx]) last=ty;
    return { hi:f.state[last*C+tx], low:f.state[(last+4)*C+tx], last:last }; });
  console.log('시야: 선 자리 '+r.low+'(2=열림) · 고원 위 '+r.hi+'(2 아니면 차단됨)'); }

// ⑥ 구운 그림 원본 — 🔷 이제 **벡터 경로**라 여기서 한 장에 칠해 꺼낸다(지형 범위 전체 · 바닥 없이)
const bake=await pg.evaluate(()=>{ try{
  if(typeof CAMPT==='undefined'||!CAMPT) return 'ERR:CAMPT 없음';
  if(!CAMPT.bake) return 'ERR:bake 없음';
  const T=CAMPT, W=900, H=Math.round(W*(T.wy1-T.wy0)*(_techCW()/_techCH())/2), cv=document.createElement('canvas');
  cv.width=W; cv.height=H; const x=cv.getContext('2d'); x.fillStyle='#4a5160'; x.fillRect(0,0,W,H);
  x.setTransform(W,0,0,H/(T.wy1-T.wy0),0,-T.wy0*H/(T.wy1-T.wy0));
  for(const q of T.bake.paths){ x.fillStyle=q[1]; x.fill(q[0]); }
  return cv.toDataURL('image/png'); }catch(e){ return 'ERR:'+e.message; } });
if(bake.indexOf('ERR:')===0) console.error('⛔ 구운 그림을 못 꺼냈다 — '+bake);
else { fs.writeFileSync(path.join(OUT,'camp-terr-bake.png'), Buffer.from(bake.split(',')[1],'base64'));
  console.log('구운 그림: '+(bake.length/1024|0)+'KB'); }

if(errs.length) console.log('⚠ 페이지 오류:', errs.slice(0,5).join(' | '));
console.log('찍었다 → docs/mock/camp-terr-*.png');
await b.close(); server.close();
