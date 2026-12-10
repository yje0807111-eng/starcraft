/* walk-shot.mjs — 🏃 네모 전장에서 걷는 유닛을 6배 확대로 찍는다(2026-12-10 · 레인저·저격수·광전사 걷기 확인)
 *   사용: CHROME_PATH=... node scripts/walk-shot.mjs 출력폴더   → 출력폴더/w_<id>_00~09.png(유닛 하나씩 좌우로 오가며)
 *   IDS=medic,worker_human 로 유닛을 고른다(기본 레인저·저격수·광전사 · 네모에 안 그려지는 유닛(다크·하이세이지·시민)은 안 찍힌다) · 클립 걷기는 Blender 그림만으로는 칼·총 붙은 모습을 못 본다 — 이걸로 본다 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import url from 'node:url'; import puppeteer from 'puppeteer-core';
const ROOT=path.resolve(path.dirname(url.fileURLToPath(import.meta.url)),'..');
const OUT=process.argv[2]; fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((q,s)=>{try{const p=decodeURIComponent(new URL(q.url,'http://x').pathname);
 let f=path.join(ROOT,p==='/'?'sc-ums-web.html':p); if(!f.startsWith(ROOT)){s.writeHead(403);return s.end();}
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end('nf');}
 // 🧪 M3D_SUB=파일.json([[찾을 글, 바꿀 글], …]) — 3D 모듈의 값을 **코드를 안 고치고** 바꿔 끼워 찍는다(조명·노출·림 같은 값의 안 비교용)
 if(process.env.M3D_SUB && p.endsWith('90-m3d.module.js')){ let t=fs.readFileSync(f,'utf8');
   for(const [x,y] of JSON.parse(fs.readFileSync(process.env.M3D_SUB,'utf8'))){ if(!t.includes(x)) throw new Error('M3D_SUB: 못 찾음 — '+x); t=t.split(x).join(y); }
   s.writeHead(200,{'Content-Type':'text/javascript'}); return s.end(t); }
 s.writeHead(200,{'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(s);
}catch(e){s.writeHead(500);s.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const CHROME=process.env.CHROME_PATH;
if(!CHROME||!fs.existsSync(CHROME)){ console.error('CHROME_PATH 를 지정하세요'); process.exit(2); }
const b=await puppeteer.launch({executablePath:CHROME,headless:'new',protocolTimeout:300000,
  args:['--mute-audio','--no-sandbox','--disable-gpu-sandbox']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:6});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,160)));
await pg.goto(`http://127.0.0.1:${server.address().port}/sc-ums-web.html`,{waitUntil:'domcontentloaded',timeout:90000});   // 바깥 CDN 이 느리면 load 가 30초를 넘는다
await pg.waitForFunction('typeof openHome==="function" && typeof drawNemoBoard==="function"',{timeout:30000});
await pg.waitForFunction('window.M3D && M3D.dbg && M3D.dbg().ready',{timeout:90000});   // 3D 가 늦게 오면 2D 아이콘만 찍힌다
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await sleep(2600);   // ⚠ 부팅이 끝나기를 기다린다 — 먼저 감추면 로그인 화면이 다시 선다

await pg.evaluate(()=>{ _selMap=USEMAPS.nemo; _startSoloNow(); });
await sleep(2400);
await pg.evaluate(()=>{ const b=[...document.querySelectorAll('button,.actBtn')].find(e=>/전투\s*시작|시작/.test((e.textContent||'').trim()) && e.offsetParent); if(b) b.click(); });
await sleep(3400);
for(const id of (process.env.IDS||'marine,ghost,blade').split(',')){
 await pg.evaluate((id)=>{ clearInterval(window.__pat); G.units=[{uid:'ws_'+id, id, x:0.15, y:0.45}]; G.enemies=[];
  window.__pat=setInterval(()=>{ for(const u of G.units){ if(!u.moveTo){ const tx=u.x<0.5?0.85:0.15; u.moveTo={x:tx,y:u.y}; cmdMove={x:tx,y:u.y,issued:true}; } } },30); }, id);
 await sleep(1400);
 for(let k=0;k<10;k++){
  const p=await pg.evaluate(()=>{ const r=document.getElementById('cvMain').getBoundingClientRect(), u=G.units[0]; return {x:r.left+u.x*GW, y:r.top+u.y*GH}; });
  await pg.screenshot({path:path.join(OUT,`w_${id}_${String(k).padStart(2,'0')}.png`), clip:{x:p.x-30,y:p.y-30,width:60,height:40}});
  await sleep(60);
 }
}
if(errs.length) console.log('errs', errs.slice(0,3));
await b.close(); server.close(); process.exit(0);
