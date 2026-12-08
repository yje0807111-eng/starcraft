/* ============================================================================
 * nemo-board-shot.mjs — 🔷 네모네모 디펜스 판(마름모 타일 + 동심 사각 테)을 눈으로 본다 (2026-12-08)
 *
 * 판은 캔버스에 매 프레임 직접 그린다(10-engine `drawNemoBoard`) — 띠의 굵기·체커 판의 줄 수·붉은 테의 세기는
 * 숫자로 안 보인다. 값을 만졌으면 찍어서 볼 것.
 *
 * 사용: CHROME_PATH=... node scripts/nemo-board-shot.mjs
 *   → docs/mock/nemo-board.png(기본 배율 · 화면 3배 해상도) · nemo-board-zoom.png(판 왼쪽 위 모서리 확대)
 * ========================================================================== */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import url from 'node:url'; import puppeteer from 'puppeteer-core';
const ROOT=path.resolve(path.dirname(url.fileURLToPath(import.meta.url)),'..');
const OUT=path.join(ROOT,'docs/mock'); fs.mkdirSync(OUT,{recursive:true});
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
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:3});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,160)));
await pg.goto(`http://127.0.0.1:${server.address().port}/sc-ums-web.html`,{waitUntil:'load'});
await pg.waitForFunction('typeof openHome==="function" && typeof drawNemoBoard==="function"',{timeout:30000});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await sleep(2600);   // ⚠ 부팅이 끝나기를 기다린다 — 먼저 감추면 로그인 화면이 다시 선다
await pg.evaluate(()=>{ _selMap=USEMAPS.nemo; _startSoloNow(); });
await sleep(2400);
await pg.evaluate(()=>{ const b=[...document.querySelectorAll('button,.actBtn')].find(e=>/전투\s*시작|시작/.test((e.textContent||'').trim()) && e.offsetParent); if(b) b.click(); });
await sleep(3400);
const info=await pg.evaluate(()=>{ const cv=document.getElementById('cvMain'), r=cv.getBoundingClientRect(), B=nemoBoardGeo(GW,GH), R=nemoBoardBake(B);
  return { x:r.left, y:r.top, W:GW, H:GH, ox:B.ox, oy:B.oy, bw:B.bw, bh:B.bh, E:+B.E.toFixed(1), T:+B.T.toFixed(1),
    tile:drawNemoBoard(document.createElement('canvas').getContext('2d'),GW,GH), slab:!!SLAB_IMG.src }; });
console.log('판:', JSON.stringify(info));
const clip={ x:info.x, y:info.y, width:Math.min(390,info.W), height:info.H };   // 🌑 2026-12-08 — 암흑 시야까지 보이게 전장 전체를 찍는다
await pg.screenshot({path:path.join(OUT,'nemo-board.png'), clip});
await pg.screenshot({path:path.join(OUT,'nemo-board-zoom.png'), clip:{ x:Math.max(0,info.x+info.ox-20), y:info.y+info.oy-20, width:150, height:120 }});
// 🧭 FIELD=1 — 전장의 **유닛·포탑·신전 각도**를 본다(부감이 바닥 마름모와 맞는가). TAG 로 파일 이름을 가른다(전/후 비교).
//   네모 전장에 유닛·포탑을 사서 세우고 찍은 뒤, 같은 페이지에서 오토 배틀 전장을 열어 한 장 더 찍는다.
if(process.env.FIELD){ const tag=process.env.TAG||'now';
  await pg.evaluate(()=>{ G.mineral=99999; for(const id of ['marine','goliath','dragoon','ghost','hydra','archon','marine','goliath','archon','dragoon','turret','turret','photon']) buyUnit(id); });
  await sleep(3000);
  await pg.screenshot({path:path.join(OUT,'field-nemo-'+tag+'.png'), clip});
  // 🎨 FIELD=colors — 플레이어 색 여덟 가지를 한 판씩 찍는다(톤 표가 색마다 살아 있나 · field-nemo-TAG-p1~p8.png)
  if(process.env.FIELD==='colors'){ for(let n=1;n<=8;n++){ await pg.evaluate(k=>{ G.myPlayer=k; },n); await sleep(500);
      await pg.screenshot({path:path.join(OUT,'field-nemo-'+tag+'-p'+n+'.png'), clip}); }
    console.log('찍었다 → docs/mock/field-nemo-'+tag+'-p1~p8.png'); await b.close(); server.close(); process.exit(0); }
  if(process.env.FIELD==='nemo'){ if(errs.length) console.log('errs', errs.slice(0,3)); await b.close(); server.close(); process.exit(0); }
  await pg.evaluate(()=>{ strikeStart([1,2],1,{}); });
  await sleep(+(process.env.FIELD_MS||9000));
  await pg.screenshot({path:path.join(OUT,'field-strike-'+tag+'.png')});
  console.log('찍었다 → docs/mock/field-{nemo,strike}-'+tag+'.png'); }
if(errs.length) console.log('errs', errs.slice(0,3));
console.log('찍었다 → docs/mock/nemo-board*.png');
await b.close(); server.close();
