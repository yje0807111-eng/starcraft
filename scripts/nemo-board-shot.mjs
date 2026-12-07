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
await pg.waitForFunction('typeof openHome==="function" && typeof campState==="function"',{timeout:30000});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await sleep(2600);   // ⚠ 부팅이 끝나기를 기다린다 — 먼저 감추면 로그인 화면이 다시 선다
await pg.evaluate(()=>{ try{ TUTO_OFF=true; }catch(e){} if(typeof CHAR==='function' && !CHAR()) profCreateChar('ranger','네모'); });
await sleep(300);
await pg.evaluate(()=>{ _selMap=USEMAPS.nemo; _startSoloNow(); });
await sleep(2400);
await pg.evaluate(()=>{ const b=[...document.querySelectorAll('button,.actBtn')].find(e=>/전투\s*시작|시작/.test((e.textContent||'').trim()) && e.offsetParent); if(b) b.click(); });
await sleep(3400);
const info=await pg.evaluate(()=>{ const cv=document.getElementById('cvMain'), r=cv.getBoundingClientRect(), B=nemoBoardGeo(GW,GH), R=nemoBoardBake(B);
  return { x:r.left, y:r.top, W:GW, H:GH, ox:B.ox, oy:B.oy, bw:B.bw, bh:B.bh, E:+B.E.toFixed(1), T:+B.T.toFixed(1), cells:R.cells, roads:R.roads, plates:R.n,
    tile:drawNemoBoard(document.createElement('canvas').getContext('2d'),GW,GH), slab:!!SLAB_IMG.src }; });
console.log('판:', JSON.stringify(info));
const pad=46, clip={ x:Math.max(0,info.x+info.ox-pad), y:info.y+info.oy-pad-40, width:Math.min(390,info.bw+2*pad), height:info.bh+2*pad+60 };
await pg.screenshot({path:path.join(OUT,'nemo-board.png'), clip});
await pg.screenshot({path:path.join(OUT,'nemo-board-zoom.png'), clip:{ x:Math.max(0,info.x+info.ox-20), y:info.y+info.oy-20, width:150, height:120 }});
if(errs.length) console.log('errs', errs.slice(0,3));
console.log('찍었다 → docs/mock/nemo-board*.png');
await b.close(); server.close();
