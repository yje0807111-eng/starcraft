/* ============================================================================
 * floor-iso.mjs — 🧱 마름모로 깔리는 바닥 타일을 블렌더로 굽고 게임 에셋으로 들인다 (ART.md §18-7)
 *
 *   블렌더(scripts/floor-iso.py)가 1024² 로 찍는다 → 512 로 줄이고 → 채널 평균을 **TONE 표**에 맞춘다
 *   → assets/tiles/camp_<종류>_iso.webp. 이음매 수치를 같이 찍는다.
 *   ⚠ 「이음매」는 '내부줄눈'과 비교할 것 — 타일 가장자리가 줄눈 위라 내부 평균보다는 원래 크다.
 *
 * 사용: node scripts/floor-iso.mjs <metal|plate|stone|dirt|rock|all> [seed] [--preview]
 *   BLENDER=<blender.exe 경로> 로 블렌더 위치를 바꾼다. --preview = docs/mock/floor-iso-<종류>.png (2×2 이어 붙임)
 * ========================================================================== */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import url from 'node:url';
import { execFileSync } from 'node:child_process'; import sharp from 'sharp';
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
// 🌗 채널 평균 — **중간 톤**이다(2026-12-07 · 옛 타일의 약 1.7배). 옛 값(49·43·53)은 거의 검정이라
//   발밑의 검은 접지 그림자가 바닥에 묻혀 건물·광맥이 떠 보였다. ⛔ 50 언저리로 되돌리지 말 것.
//   금속은 건물(청색 금속)과 어울리게 살짝 푸른 회색이다.
const TONE = { metal:[76, 82, 93], plate:[122, 128, 136], stone:[76, 76, 79], dirt:[74, 62, 54], rock:[100, 98, 96] };
const argv = process.argv.slice(2);
const kinds = argv[0] === 'all' ? Object.keys(TONE) : [argv[0]];
if(!kinds.every(k => TONE[k])){ console.error('사용: node scripts/floor-iso.mjs <metal|plate|stone|dirt|rock|all> [seed] [--preview]'); process.exit(2); }
const SEED = /^\d+$/.test(argv[1] || '') ? argv[1] : '3';
const BL = process.env.BLENDER || (() => { const d = 'C:/Program Files/Blender Foundation';
  const v = fs.existsSync(d) ? fs.readdirSync(d).sort().pop() : null; return v ? `${d}/${v}/blender.exe` : 'blender'; })();

const stat = async buf => { const { data, info } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject:true });
  const W = info.width, H = info.height, L = new Float32Array(W * H);
  for(let i = 0; i < W * H; i++) L[i] = data[i*3]*.299 + data[i*3+1]*.587 + data[i*3+2]*.114;
  const rd = (a, b) => { let s = 0; for(let x = 0; x < W; x++) s += Math.abs(L[a*W+x] - L[b*W+x]); return s / W; };
  const cd = (a, b) => { let s = 0; for(let y = 0; y < H; y++) s += Math.abs(L[y*W+a] - L[y*W+b]); return s / H; };
  const band = (a, b) => { let s = 0; for(let i = a * W; i < b * W; i++) s += L[i]; return s / ((b - a) * W); };
  let inner = 0; for(let y = 1; y < H - 1; y++) inner = Math.max(inner, rd(y, y + 1));
  return { 위:+band(0, H*.12|0).toFixed(1), 아래:+band(H*.88|0, H).toFixed(1),
    이음매_세로:+rd(H-1, 0).toFixed(2), 이음매_가로:+cd(W-1, 0).toFixed(2), 내부줄눈_최대:+inner.toFixed(2) }; };

for(const k of kinds){
  const raw = path.join(os.tmpdir(), `floor-iso-${k}.png`);
  execFileSync(BL, ['-b', '--factory-startup', '-P', path.join(ROOT, 'scripts/floor-iso.py'), '--', raw, k, SEED], { stdio:['ignore', 'ignore', 'inherit'] });
  const small = await sharp(raw).removeAlpha().resize(512, 512, { kernel:'lanczos3' }).png().toBuffer();
  const mean = (await sharp(small).stats()).channels.map(c => c.mean);
  const tile = await sharp(small).linear(TONE[k].map((t, i) => t / mean[i]), [0, 0, 0]).png().toBuffer();
  const out = path.join(ROOT, `assets/tiles/camp_${k}_iso.webp`);
  await sharp(tile).webp({ quality:88 }).toFile(out);
  console.log(k, JSON.stringify(await stat(tile)), '→', path.relative(ROOT, out), (fs.statSync(out).size / 1024 | 0) + 'KB');
  if(argv.includes('--preview')){ const p = path.join(ROOT, `docs/mock/floor-iso-${k}.png`);
    await sharp({ create:{ width:1024, height:1024, channels:3, background:'#000' } })
      .composite([0, 1, 2, 3].map(n => ({ input:tile, left:(n % 2) * 512, top:(n >> 1) * 512 }))).png().toFile(p); }
}
