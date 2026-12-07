# 🧱 마름모로 깔리는 바닥 타일(블렌더) — ART.md §18-7
#
#   ⭐ 왜 — 건물·유닛은 모서리에서 비스듬히 내려다보는데 바닥만 「정확히 위에서 본 정사각 무늬」라
#     시점이 어긋나 보였다(2026-12-07 사용자). 그래서 바닥 무늬를 건물과 같은 시점으로 눕힌다:
#     **직교 · 수평선 위 30° · 요 45°** → 정사각 판이 2:1 마름모가 된다(ART.md §19 와 같은 각도).
#   ⛔ **게임 격자는 그대로 정사각이다.** 눕히는 것은 무늬뿐이다 — 맵을 45° 돌리는 안은 세로 폰에서
#     위아래가 비어 접었다(PROGRESS 「이미 해 보고 접은 것」 2). 깔개도 그대로다(CAMP_TILE · 정사각 반복).
#
#   🔧 방법 — 높이·색을 **계산으로** 만든다(FFT 잡음·난수표가 주기적이라 이음매가 저절로 맞는다).
#     블렌더는 그 지면을 30° 에서 찍는 카메라와 조명만 맡는다. 이미지 모델을 안 쓰므로 각도가 새지 않는다.
#   📐 화면 타일 한 장(정사각) = 마름모 가로 M 개 · 세로 2M 개. 지면에서는 가로 M√2 m · 깊이 2M√2 m.
#     판 격자 좌표 (a,b) 는 화면에서 45° 돌아 있고, 타일 주기는 (a,b)+(M,M) 과 (a,b)+(2M,−2M) 이다.
#
# 실행: blender -b --factory-startup -P scripts/floor-iso.py -- <out.png> <metal|stone|dirt> [seed]
#   (보통은 scripts/floor-iso.mjs 가 부른다 — 축소·밝기 맞춤·이음매 측정까지 한다)
import bpy, sys, math, warnings
warnings.simplefilter('ignore', DeprecationWarning)   # use_nodes — 6.0 에서 없어져도 try 로 감싸 두었다
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:]
OUT, KIND = argv[0], argv[1]
SEED = int(argv[2]) if len(argv) > 2 else 3
M = 4
rng = np.random.default_rng(SEED)
R2 = math.sqrt(2)
LX, LY = M * R2, 2 * M * R2          # 화면정렬 지면 주기(m) — 판 한 변 = 1m
NX, NY = 1024, 2048                  # 계산 격자(등방 텍셀 ≈5.5mm)

def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
FX, FY = np.meshgrid(np.fft.fftfreq(NX) * NX, np.fft.fftfreq(NY) * NY / 2)   # 가로 주기당 사이클(등방)
FR = np.hypot(FX, FY); FR[0, 0] = 1
def norm(a): a = a - a.mean(); return np.clip(a / (a.std() + 1e-9), -3, 3) / 2   # 대략 −1..1
def fbm(beta, lo, hi):
    amp = FR ** (-beta / 2.0); amp[(FR < lo) | (FR > hi)] = 0
    return norm(np.fft.ifft2(amp * np.exp(1j * rng.uniform(0, 2 * np.pi, (NY, NX)))).real)
def scratches(theta, frac):          # 한 방향으로 길게 늘어난 잡음의 봉우리만 = 긁힌 줄
    par, perp = FX * math.cos(theta) + FY * math.sin(theta), -FX * math.sin(theta) + FY * math.cos(theta)
    amp = ((np.abs(par) < 7) & (np.abs(perp) > 50) & (np.abs(perp) < 330)).astype(float)
    a = norm(np.fft.ifft2(amp * np.exp(1j * rng.uniform(0, 2 * np.pi, (NY, NX)))).real)
    return sstep(np.quantile(a, 1 - frac), np.quantile(a, 1 - frac * 0.3), a)

XI, ETA = np.meshgrid((np.arange(NX) + 0.5) / NX * LX, (np.arange(NY) + 0.5) / NY * LY)
a, b = (XI + ETA) / R2, (XI - ETA) / R2          # 판 격자 좌표
i, j = np.floor(a).astype(int), np.floor(b).astype(int)
n_lo, n_mid, n_hi, n_fine = fbm(3.0, 1, 10), fbm(2.2, 6, 60), fbm(1.2, 30, 180), fbm(0.8, 60, 400)
n_cloud = fbm(2.6, 3, 30)
# 낱장 난수표 — 주기 (M,M)·(2M,−2M) 에 맞춰 꺼내므로 타일 가장자리에서도 같은 판이 이어진다
tb_pan = rng.uniform(0, 1, (4, 2 * M, 4 * M))
rp = tb_pan[:, (i + j) % (2 * M), (i - j) % (4 * M)]

def metal(plate=False):
    """금속 갑판 — 모서리를 깎은 판 · 큰 판/작은 판 · 돌기판 · 볼트 · 벗겨진 가장자리.
    plate=True → **포장 판**(밝다 · 전부 큰 판 · 돌기 없음): 바탕 갑판 위에 붓으로 칠하는 두 번째 지형이다(19-camp.js 「지형 붓」)."""
    tb_blk = rng.uniform(0, 1, (4, M, 2 * M))                # 2×2 묶음용
    I, J = i // 2, j // 2
    rb = tb_blk[:, (I + J) % M, (I - J) % (2 * M)]
    big = rb[0] < (2.0 if plate else 0.78)                   # 바탕은 78% 가 큰 판(잔 격자는 바둑판으로 읽힌다) · 포장은 전부 큰 판(붓이 2×2 묶음 단위라 어디서 잘려도 판이 온전하다)
    sz = np.where(big, 2.0, 1.0)
    la, lb = np.where(big, (a - 2 * I) / 2, a - i), np.where(big, (b - 2 * J) / 2, b - j)
    r = np.where(big, rb, rp)                                # r[1]=톤 r[2]=종류 r[3]=높이
    dx, dy = np.minimum(la, 1 - la) * sz, np.minimum(lb, 1 - lb) * sz
    d = np.minimum(np.minimum(dx, dy), (dx + dy - 0.11) / R2)   # 모서리 컷(건물의 「깎인 코」)
    top = sstep(0.014, 0.030, d)                              # 0=홈 바닥 · 1=판 윗면
    # ⛔ 철망·해치 같은 **고대비 요소를 넣지 말 것** — 타일이 반복될 때마다 같은 자리에 찍혀 무늬가 드러난다(화면에서 확인)
    tread = (r[2] < 0.22) & ~big & (not plate)
    ridge = sstep(0.45, 0.80, np.cos(2 * np.pi * (la + lb) * 7)) * sstep(0.45, 0.80, np.cos(2 * np.pi * (la - lb) * 3.5 + 1.0))
    ridge = np.where(tread, ridge * sstep(0.07, 0.10, d), 0)  # 미끄럼 방지 돌기
    groove = np.where(big, np.exp(-((d - 0.17) / 0.009) ** 2), 0)   # 큰 판의 안쪽 눌림선
    rb_ = np.hypot(dx - 0.15, dy - 0.15)
    bolt, bolt_ring = 1 - sstep(0.034, 0.044, rb_), np.exp(-((rb_ - 0.052) / 0.008) ** 2)
    scr = np.clip(scratches(0.5, 0.005) + scratches(2.1, 0.004), 0, 1) * top   # 긁힘은 드물게 — 흰 줄이 깔리면 바닥이 건물보다 시끄럽다
    wear = (1 - sstep(0.030, 0.075, d)) * top * np.clip(0.55 + n_mid * 1.2, 0, 1)   # 벗겨진 가장자리
    oil = sstep(0.35, 1.25, n_cloud + n_lo * 0.6) * top
    H = top * (0.010 + (r[3] - 0.5) * 0.004) + top * n_lo * 0.0012
    HB = ridge * 0.0030 + bolt * 0.0035 - bolt_ring * 0.0010 - groove * 0.0022 - scr * 0.0005
    HB += (n_hi * 0.00035 + n_fine * 0.00030) * top
    A = 0.115 * (0.91 + r[1] * 0.18)                          # 판마다 톤 차는 작게(크면 바둑판)
    A *= np.clip(1 + n_cloud * 0.16 + n_lo * 0.14 + n_mid * 0.12, 0.4, 2)
    A *= np.clip(1 + n_fine * 0.30 + n_hi * 0.20, 0.5, 1.8)
    A *= 1 - 0.55 * (1 - top)                                 # 홈에 낀 때
    A *= 1 + 0.45 * wear + 0.7 * scr + 0.35 * bolt            # 벗겨진 금속은 밝다
    A *= 1 - 0.30 * oil - 0.30 * groove - 0.25 * bolt_ring
    A *= np.where(tread, 0.90, 1.0)
    RG = 0.62 + n_mid * 0.10 - 0.22 * wear - 0.25 * scr - 0.18 * oil + 0.25 * (1 - top)
    MT = 0.55 + 0.40 * wear + 0.40 * scr - 0.45 * (1 - top)
    return H, HB, A[..., None] * np.array([0.90, 0.96, 1.0]), RG, MT

def stone():
    """석판 — 가는 줄눈 · 이 빠진 모서리 · 금 · 얼룩"""
    la, lb = a - i, b - j
    d = np.minimum(np.minimum(la, 1 - la), np.minimum(lb, 1 - lb)) + n_hi * 0.004 + n_mid * 0.005
    top = sstep(0.020, 0.044, d)
    chip = sstep(0.35, 0.62, n_mid) * (1 - sstep(0.03, 0.075, d))
    # 금 — 주기적 보로노이의 경계(F2−F1). 크게는 곧고 잘게는 떨린다
    K = 70
    pts = rng.uniform(0, 1, (K, 2)) * (LX, LY)
    pts = np.concatenate([pts + (ox * LX, oy * LY) for ox in (-1, 0, 1) for oy in (-1, 0, 1)])
    wu, wv = fbm(3.2, 1, 8), fbm(3.2, 1, 8)
    WX, WY = XI + wu * 0.20 + fbm(1.5, 30, 120) * 0.012, ETA + wv * 0.20 + fbm(1.5, 30, 120) * 0.012
    edge = np.empty((NY, NX))
    for y in range(NY):
        dd = np.hypot(WX[y][:, None] - pts[:, 0][None], WY[y][:, None] - pts[:, 1][None])
        dd.partition(1, axis=1); edge[y] = dd[:, 1] - dd[:, 0]
    cmask = sstep(-0.45, -0.05, fbm(3.0, 1, 6))               # 군데군데 끊긴다
    cw = 0.011 + 0.008 * np.clip(n_mid + 0.5, 0, 1)
    crack = np.exp(-(edge / cw) ** 2) * cmask * top
    crack_soft = np.exp(-(edge / (cw * 4)) ** 2) * cmask * top
    pit = sstep(0.62, 0.80, n_fine + n_hi * 0.5)
    H = top * (0.016 + (rp[3] - 0.5) * 0.004) + top * (n_lo * 0.0030 + n_mid * 0.0012)
    H -= chip * 0.004 * top + crack_soft * 0.0016
    rough_edge = 1 + 1.6 * (1 - sstep(0.012, 0.045, d))
    HB = (n_hi * 0.0016 + n_fine * 0.0014) * rough_edge - crack * 0.010 - pit * 0.0014
    A = 0.050 * (0.76 + rp[1] * 0.48)
    A *= np.clip(1 + n_cloud * 0.34 + n_lo * 0.22 + n_mid * 0.16, 0.35, 2.2)
    A *= np.clip(1 + n_fine * 0.70 + n_hi * 0.40, 0.3, 2.2)
    A *= 1 - 0.45 * pit
    A *= 1 - 0.70 * (1 - top)
    A *= 1 - 0.92 * crack - 0.10 * crack_soft
    A *= 1 - 0.15 * chip
    RG = 0.88 + n_mid * 0.06 - 0.10 * (1 - top)
    return H, HB, A[..., None] * np.ones(3), RG, np.zeros_like(A)

def dirt():
    """마른 황무지 흙 — 판이 없다. 저채도 회갈색 · 거친 입자 · 어두운 얼룩 · 납작한 돌 부스러기를 30° 에서 본다.
    ⛔ **붉은 점토로 되돌리지 말 것**(고채도 주황 · 매끈한 면 · 볼록한 돌) — 암반·건물과 색이 따로 놀았다(2026-12-07 사용자:
       「완전 점토 말고 … 톤도 너무 달라」). 지형은 저채도이고 색은 유닛·자원이 갖는다(ART.md §18-8)."""
    clod = fbm(1.8, 14, 70)
    H = n_lo * 0.022 + n_mid * 0.012 + clod * 0.008
    S = np.zeros((NY, NX)); tone = np.zeros((NY, NX))
    tx, ty = LX / NX, LY / NY                                 # 텍셀(m)
    for _ in range(90):                                       # 돌 부스러기 — 납작하게(볼록하면 점토에 찍힌 혹으로 읽힌다)
        rad = 0.035 + 0.120 * rng.uniform() ** 3
        cx, cy, th, asp = rng.uniform(0, LX), rng.uniform(0, LY), rng.uniform(0, np.pi), rng.uniform(0.6, 1.0)
        w = int(rad * 1.5 / tx) + 2
        ix, iy = np.arange(-w, w + 1), np.arange(-w, w + 1)
        px, py = np.meshgrid(ix * tx, iy * ty)
        u, v = px * math.cos(th) + py * math.sin(th), (-px * math.sin(th) + py * math.cos(th)) / asp
        q = 1 - (u * u + v * v) / (rad * rad)
        dome = np.sqrt(np.clip(q, 0, 1))
        yy, xx = np.ix_((int(cy / ty) + iy) % NY, (int(cx / tx) + ix) % NX)
        H[yy, xx] += rad * 0.30 * dome
        m = sstep(0.0, 0.25, q)
        S[yy, xx] = np.maximum(S[yy, xx], m)
        tone[yy, xx] = np.where(m > 0.5, rng.uniform(0.85, 1.55), tone[yy, xx])
    grit = sstep(0.50, 0.80, n_fine + n_hi * 0.6)             # 잔자갈
    stain = sstep(0.10, 0.95, n_cloud + n_lo * 0.5)           # 어두운 얼룩 — 황무지는 한 색이 아니다
    HB = n_hi * 0.0042 + n_fine * 0.0034 + grit * 0.0036 + S * (n_hi * 0.0020)   # 입자가 거칠다(매끈하면 점토다)
    A = 0.050 * np.clip(1 + n_lo * 0.16 + n_mid * 0.20 + clod * 0.22, 0.4, 2)
    A *= np.clip(1 + n_fine * 0.60 + n_hi * 0.40, 0.35, 2)
    A *= (1 - 0.32 * stain) * (1 + 0.30 * grit)
    A = A * (1 - S) + A * S * np.where(tone > 0, tone, 1) * 1.15
    col = np.array([1.0, 0.84, 0.72]) * (1 - stain[..., None]) + np.array([0.92, 0.85, 0.80]) * stain[..., None]
    col = col * (1 - S[..., None]) + np.array([0.95, 0.93, 0.90]) * S[..., None]   # 돌은 잿빛
    RG = 0.95 - 0.10 * S
    return H, HB, A[..., None] * col, RG, np.zeros_like(A)

def rock():
    """잿빛 암반 — 판이 없다(흙 위에 붓으로 칠하는 두 번째 지형 · 흙과 **같은 저채도 계열**이라야 한 땅으로 읽힌다). 갈라진 암반 조각 · 낮은 곳에 고인 먼지 · 돌멩이. 결정과 가스 굴뚝이 **솟는 땅**이다.
    ⚠ 크기는 화면 기준으로 잡는다: 타일 한 장(LX)이 화면 100px 라 1px ≈ 0.057m — 그보다 가는 것은 톤으로만 남는다."""
    K = 46
    pts = rng.uniform(0, 1, (K, 2)) * (LX, LY)
    P = np.concatenate([pts + (ox * LX, oy * LY) for ox in (-1, 0, 1) for oy in (-1, 0, 1)])
    Hk, Tk = np.tile(rng.uniform(-1, 1, K), 9), np.tile(rng.uniform(0.90, 1.10, K), 9)
    WX = XI + fbm(3.0, 1, 10) * 0.34 + fbm(1.5, 30, 120) * 0.02
    WY = ETA + fbm(3.0, 1, 10) * 0.34 + fbm(1.5, 30, 120) * 0.02
    edge, ch, ct = np.empty((NY, NX)), np.empty((NY, NX)), np.empty((NY, NX))
    for y in range(NY):
        dd = np.hypot(WX[y][:, None] - P[:, 0][None], WY[y][:, None] - P[:, 1][None])
        k = np.argpartition(dd, 1, axis=1)[:, :2]
        d0, d1 = np.take_along_axis(dd, k[:, :1], 1)[:, 0], np.take_along_axis(dd, k[:, 1:2], 1)[:, 0]
        edge[y], ch[y], ct[y] = d1 - d0, Hk[k[:, 0]], Tk[k[:, 0]]
    dust = sstep(-0.05, 0.55, -n_lo - n_cloud * 0.35)        # 낮은 곳에 고인 먼지 — 금을 덮는다(금이 군데군데 끊긴다)
    bare = 1 - dust
    cw = 0.045 + 0.030 * np.clip(n_mid + 0.5, 0, 1)
    crack = np.exp(-(edge / cw) ** 2) * bare
    lip = np.exp(-(edge / (cw * 4.5)) ** 2) * bare           # 금 둘레가 닳아 꺼진다
    S = np.zeros((NY, NX)); tone = np.zeros((NY, NX))
    tx, ty = LX / NX, LY / NY
    for _ in range(34):                                      # 돌멩이 — 드물게(많으면 화면에서 점박이가 된다)
        rad = 0.05 + 0.16 * rng.uniform() ** 3
        cx, cy, th, asp = rng.uniform(0, LX), rng.uniform(0, LY), rng.uniform(0, np.pi), rng.uniform(0.6, 1.0)
        w = int(rad * 1.5 / tx) + 2
        ix, iy = np.arange(-w, w + 1), np.arange(-w, w + 1)
        px, py = np.meshgrid(ix * tx, iy * ty)
        u, v = px * math.cos(th) + py * math.sin(th), (-px * math.sin(th) + py * math.cos(th)) / asp
        q = 1 - (u * u + v * v) / (rad * rad)
        yy, xx = np.ix_((int(cy / ty) + iy) % NY, (int(cx / tx) + ix) % NX)
        H_add = rad * 0.5 * np.sqrt(np.clip(q, 0, 1)); m = sstep(0.0, 0.25, q)
        S[yy, xx] = np.maximum(S[yy, xx], m); tone[yy, xx] = np.where(m > 0.5, rng.uniform(0.85, 1.25), tone[yy, xx])
        if '_st' not in locals(): _st = np.zeros((NY, NX))
        _st[yy, xx] = np.maximum(_st[yy, xx], H_add)
    grit = sstep(0.55, 0.85, n_fine + n_hi * 0.6)
    H = n_lo * 0.022 + n_mid * 0.006 + bare * (ch * 0.012 + n_mid * 0.006) - lip * 0.010 - crack * 0.020 + _st
    HB = (n_hi * 0.0022 + n_fine * 0.0016) * (0.35 + 0.65 * bare) + grit * 0.0020 * bare
    A = 0.085 * np.clip(1 + n_cloud * 0.14 + n_lo * 0.10 + n_mid * 0.12, 0.4, 2)
    A *= 1 + bare * (ct - 1)                                  # 조각마다 톤이 조금 다르다
    A *= np.clip(1 + (n_fine * 0.34 + n_hi * 0.22) * (0.4 + 0.6 * bare), 0.4, 2)
    A *= 1 - 0.62 * crack - 0.14 * lip
    A *= 1 + 0.20 * dust                                      # 먼지는 밝고 매끈하다
    A = A * (1 - S) + A * S * np.where(tone > 0, tone, 1) * 1.10
    cool = np.clip(0.5 + n_cloud * 0.7, 0, 1)[..., None]       # 찬 잿빛 ↔ 따뜻한 잿빛(⛔ 푸른색으로 되돌리지 말 것 — 흙과 따로 논다)
    col = np.array([0.95, 0.97, 1.0]) * cool + np.array([0.99, 0.97, 0.95]) * (1 - cool)
    col = col * (1 - dust[..., None] * 0.6) + np.array([1.0, 0.97, 0.93]) * dust[..., None] * 0.6
    RG = 0.90 - 0.08 * S - 0.06 * dust
    return H, HB, A[..., None] * col, RG, np.zeros_like(A)

H, HB, A, RG, MT = {'metal': metal, 'plate': lambda: metal(True), 'stone': stone, 'dirt': dirt, 'rock': rock}[KIND]()
A, RG, MT = np.clip(A, 0.003, 1), np.clip(RG, 0.25, 1), np.clip(MT, 0, 1)

# ── 씬 ────────────────────────────────────────────────────────────────────
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)

def img(name, arr):                                           # 행 0 = η 0 = 그림 아래
    im = bpy.data.images.new(name, NX, NY, alpha=False, float_buffer=True)
    im.colorspace_settings.name = 'Non-Color'
    px = np.ones((NY, NX, 4), dtype=np.float32)
    px[..., :3] = arr if arr.ndim == 3 else arr[..., None]
    im.pixels.foreach_set(px.ravel()); return im

# 메시: 주기 영역을 사방 1/4 씩 더 깔아 가장자리 그림자도 이웃이 드리운다
bpy.ops.mesh.primitive_grid_add(x_subdivisions=767, y_subdivisions=1535, size=2)
ob = bpy.context.active_object; me = ob.data
co = np.empty(len(me.vertices) * 3, dtype=np.float32); me.vertices.foreach_get('co', co)
co = co.reshape(-1, 3)
co[:, 0] = (co[:, 0] * 0.75 + 0.5) * LX
co[:, 1] = (co[:, 1] * 0.75 + 0.5) * LY
co[:, 2] = H[(co[:, 1] / LY % 1 * NY).astype(int) % NY, (co[:, 0] / LX % 1 * NX).astype(int) % NX]
me.vertices.foreach_set('co', co.ravel()); me.update()
for p in me.polygons: p.use_smooth = True

mat = bpy.data.materials.new('floor')
try: mat.use_nodes = True
except Exception: pass
nt = mat.node_tree; nd = nt.nodes; lk = nt.links
bsdf = next(n for n in nd if n.type == 'BSDF_PRINCIPLED')
tc = nd.new('ShaderNodeTexCoord'); mp = nd.new('ShaderNodeMapping')
mp.inputs['Scale'].default_value = (1 / LX, 1 / LY, 1)
lk.new(tc.outputs['Object'], mp.inputs['Vector'])
def tex(name, arr):
    t = nd.new('ShaderNodeTexImage'); t.image = img(name, arr); t.extension = 'REPEAT'
    lk.new(mp.outputs['Vector'], t.inputs['Vector']); return t
lk.new(tex('alb', A).outputs['Color'], bsdf.inputs['Base Color'])
lk.new(tex('rough', RG).outputs['Color'], bsdf.inputs['Roughness'])
lk.new(tex('metal', MT).outputs['Color'], bsdf.inputs['Metallic'])
bp = nd.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 1.0
bp.inputs['Distance'].default_value = 1.0                    # 높이를 미터로 넣었다
lk.new(tex('bump', HB).outputs['Color'], bp.inputs['Height']); lk.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
me.materials.append(mat)

sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.4; sun.angle = math.radians(8)
so = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(so)
so.rotation_euler = (math.radians(48), 0, math.radians(165))    # 화면 **오른쪽 위**에서 — 3D 주광(90-m3d addGameLights)·접지 그림자(SHD_DX<0)와 같은 쪽. ⛔ 왼쪽으로 되돌리지 말 것: 바닥의 볕과 건물 그림자가 서로 반대라 건물이 떠 보였다. ⛔ ±135° 근처 금지 — 줄눈 한 방향과 나란해져 그쪽 그림자가 사라진다

sc = bpy.context.scene
w = bpy.data.worlds.new('w'); sc.world = w
try: w.use_nodes = True
except Exception: pass
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs['Color'].default_value = (0.9, 0.95, 1, 1); bg.inputs['Strength'].default_value = 0.45

TILT = math.radians(30)        # 수평선 위 30° → 세로가 정확히 절반으로 눌린다(2:1). ⚠ 수직 기준으로는 60° 다(ART §19)
cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = LX
cam.clip_start = 0.1; cam.clip_end = 200
cob = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(cob)
cob.rotation_euler = (math.pi / 2 - TILT, 0, 0)              # 요 45° 는 판 격자를 돌려서 이미 넣었다
D = 40
cob.location = (LX / 2, LY / 2 - D * math.cos(TILT), D * math.sin(TILT)); sc.camera = cob

sc.render.engine = 'CYCLES'
sc.cycles.samples = 512; sc.cycles.use_denoising = False     # 디노이즈는 잔 입자를 뭉갠다
sc.render.resolution_x = sc.render.resolution_y = 1024; sc.render.resolution_percentage = 100
sc.render.filter_size = 1.0
sc.view_settings.view_transform = 'Standard'
try: sc.view_settings.look = 'None'
except Exception: pass
try:
    pr = bpy.context.preferences.addons['cycles'].preferences
    for kd in ('OPTIX', 'CUDA'):
        try:
            pr.compute_device_type = kd; pr.get_devices()
            if any(dv.type == kd for dv in pr.devices):
                for dv in pr.devices: dv.use = (dv.type == kd)
                sc.cycles.device = 'GPU'; print('GPU:', kd); break
        except Exception as e: print('gpu', kd, e)
except Exception as e: print('gpu pref', e)                  # GPU 가 없으면 CPU 로 그냥 돈다(느릴 뿐)
sc.render.image_settings.file_format = 'PNG'
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('DONE', OUT)
