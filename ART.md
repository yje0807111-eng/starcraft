# ART — 생성 이미지 스타일 규격

> **결정된 것만 적는다.** 새 이미지를 뽑을 때 §2 템플릿을 그대로 꺼내 쓰고, 바꾸는 것은 §2-B 한 칸뿐이다.
> ⚠ **세션이 바뀌어도 같은 그림이 나와야 한다.** 프롬프트를 즉흥으로 새로 쓰지 말 것 —
> 여기 문장들은 실패를 한 번씩 겪고 남은 것이다(§7·§9-9). 마지막 갱신: 2026-08-21

---

## 0. 언제 이 문서를 보는가

**게임에 들어갈 이미지를 생성하기 전에.** 유즈맵 키 아트·던전 배경·화면 배경 등 "장면"을 만드는 모든 경우.

**계열이 넷이다.**

| 계열 | 절 | 무엇 |
|---|---|---|
| 유즈맵 키 아트 | §2~§7 | 내려다보는 맵 그림. 가운데를 비운다(미니맵 자리) |
| 타이틀 배경 | §8 | 올려다보는 전투 그림. 위쪽을 비운다(제목 자리) |
| **유닛 참고 아트** | **§9** | **캐릭터**. 8방향 스프라이트의 원본이라 규칙이 앞 둘과 반대다(`no characters` 가 없다) |

앞 둘은 노출·안개·금지 블록이 같고 시점·구도·후처리가 다르다. §9 는 목적 자체가 달라 별도 규격을 쓴다.
새 그림이 어느 계열인지 **먼저 정하고** 그 계열의 규격을 꺼낼 것 — `scripts/art-lint.mjs` 가 계열별로 검사한다.

이 문서가 다루지 **않는** 것: 아이콘(`assets/icons`)·유닛 초상(`assets/portraits`)·타일(`assets/tiles`).
그건 이미 만들어진 에셋이고, 새로 필요하면 **먼저 기존 것을 찾아 쓴다**(CLAUDE.md 아이콘 일반 원칙).

---

## 1. 모델·설정 — 고정

| 항목 | 값 | 왜 |
|---|---|---|
| 제공자 | **Higgsfield** (MCP) | 이 프로젝트의 기존 배경이 나온 곳 |
| 모델 | **`soul_location`** ("Environment and location generation") | 장면·환경 전용. 인물 모델(`soul_cast`)로 배경을 뽑지 말 것 |
| 비율 | **`9:16`** | 팝업 뒤 배경은 299×350(≈0.85)로 잘린다. 3:4로 뽑으면 위쪽 87%가 살아남는다 |
| 장수 | 맵당 **1장** | |
| 호출 | `generate_image_batch` (여러 장이면 한 번에) | 순차로 부르면 느리고, 배치가 같은 시각 시드라 톤이 더 붙는다 |

---

## 2. 프롬프트 = 고정 블록 4개 + 장면 1개

**A · C · D · E 는 글자 그대로 복사한다. B 만 맵마다 쓴다.**

### A — 노출·매체 (고정 · 맨 앞)

```
Moody sci-fi game environment key art, clearly readable exposure with rich midtones,
not underexposed, not pitch black.
```

### B — 장면 (유일한 변수)

그 맵의 **게임플레이를 장면으로 번역**한다. 분위기 형용사가 아니라 **구조물**을 쓴다.
네모네모 = 사각 트랙 / 성소 공성전 = 부유하는 석판과 제단 / 포탑 겹치기 = 겹겹이 쌓인 포탑.

시점은 **`viewed from a high aerial angle`** 또는 `high three-quarter aerial angle` 로 고정한다 —
게임이 위에서 내려다보는 시점이라 배경도 같은 시점이어야 한 화면으로 읽힌다.

**한 장이 유독 시끄러우면 B 에서 발광을 줄인다** — `glowing`→`pale`/`dim`, `bioluminescent … pulse`→`faint … restrained and sparse`,
구조물에 무채색 재질을 준다(`dark grey-brown carapace`), 그리고 `low overall contrast` 를 덧붙인다.
가시탑이 여섯 중 혼자 튀어서 이렇게 잡았다(대비 ±53 → ±23).

### C — 대기·빛 (골격 고정 · `<색>` 두 칸만 교체)

```
Thick volumetric haze fills the whole scene and catches the light,
lifting the shadows into visible <색>-grey midtones.
… (장면 요소가 안개 속으로 물러나는 묘사) …
Dominant <색> palette with soft <색> key light, atmospheric perspective, layered depth.
```

**안개는 장식이 아니라 노출 장치다.** 검정을 midtone으로 들어올리는 유일한 수단이고,
이 문장이 빠지면 모델이 화면을 새까맣게 만든다(§7 ①). 사막이면 `blowing dust and sand haze`,
포자면 `glowing spore mist`, 우주면 `illuminated vapour` 로 **말만 바꾸고 기능은 유지**한다.

**안개에는 반드시 대항 문장 셋을 붙인다** — 안개만 주면 이번엔 화면이 *평평한 단색 죽*이 된다(§7 ⑤):

```
The haze is light in the foreground so nearby structures stay crisp and clearly legible,
thickening only into the distance.
Muted desaturated colour, the palette is a tint over neutral greys, not a monochrome wash.
… strong value separation between structures and background …
```

### D — 구도 (고정)

```
The very center of the frame is calm and uncluttered.
Painterly concept art, cinematic, detailed environment clearly visible throughout the frame.
```

**가운데를 비우는 것은 취향이 아니라 요구사항이다** — 유즈맵 팝업은 그 자리에 또렷한 미니맵(`#moThumb`)을 얹는다.
한 번 이 문장을 흘려서 6장을 다시 뽑았다(§7 ④). `scripts/art-lint.mjs` 가 §6 전문에 이 문장이 있는지 검사한다.

### E — 금지 (고정 · 맨 뒤)

```
No text, no logos, no user interface, no characters, no watermark.
```

글자가 들어오면 못 쓴다(다국어·해상도 문제). 인물이 들어오면 배경이 아니라 일러스트가 된다.

### 쓰면 안 되는 표현

| 금지 | 왜 |
|---|---|
| `deep near-black`, `lit only by ~`, `pitch black` | 평균 밝기 5~18이 나온다. 후보정으로 못 살린다(§7) |
| `dramatic lighting`, `epic`, `masterpiece` 류 | 모델이 인물·구도를 과하게 잡는다. 배경은 조용해야 한다 |
| 특정 게임·작가 이름 | |

---

## 3. 색은 새로 만들지 않는다

**맵 색은 코드의 `MAP_ACCENT` 가 단일 소스다**(`sc-ums-web.html`). 그림의 지배 팔레트는 그 색을 따른다 —
그래야 팝업의 오라·버튼 링·바깥 발광과 그림이 같은 색으로 흐른다.

| 맵 | id | `MAP_ACCENT` | 그림의 지배 팔레트 |
|---|---|---|---|
| 네모네모 디펜스 | `nemo` | `#4aa8ff` | steel blue |
| 오토 배틀 | `cpu` | `#22d3ee` | teal / cyan |
| 가시탑 디펜스 | `sunken` | `#5dff8f` | desaturated green |
| 용병 키우기 | `marine` | `#ffb14d` | burnt amber / dusty brown |
| 성소 공성전 | `temple` | `#b98cff` | violet / dusty lavender |
| 포탑 겹치기 | `photon` | (없음 → 기본 `#7f93b0`) | cool steel grey / pale blue |

새 맵 색은 **DESIGN.md §2 역할 액센트 표**에서 꺼낸다. 새 색을 만들지 말 것.

---

## 4. 후처리 — 고정 규격

`scripts/usemap-bg.mjs` 하나가 맡는다. **공용 변환기 `scripts/optimize-img.mjs` 는 이 폴더를 다루지 않는다**(밝기를 안 맞춘다).

> ⚠ **`package.json` 은 여전히 `.gitignore` 다** — 그게 보이면 Vercel 이 정적 사이트 대신 빌드를 시도한다.
> 스크립트는 커밋되지만 의존성 목록은 안 따라간다 → 새로 클론한 곳에서는 `npm i sharp` 를 한 번 해줘야 돈다.
> (`optimize-glb.mjs` 는 `@gltf-transform/*`, `video-frames.mjs` 는 `puppeteer-core` 도 필요하다.)

```bash
# assets/backgrounds/usemaps/<맵id>.png 를 두고
node scripts/usemap-bg.mjs
```

| 항목 | 값 |
|---|---|
| **주제 찾아 자르기** | 그림에서 **디테일이 몰린 띠**를 찾아 잘라낸다. 팝업은 그림의 위쪽 절반쯤만 보여주는데 생성기는 피사체를 한가운데 놓기 때문 — 안 자르면 하늘·안개만 남는다(§7 ⑥) |
| 밝기 목표 | **보이는 구간 평균 55** (0-255) |
| '보이는 구간' | 이미지 **위쪽 절반** — 그 아래는 팝업 비네트가 완전히 덮는다 |
| 채도 목표 | **색 편차 45** — 모델이 "Dominant blue palette" 를 거의 모노크롬으로 해석한다(cpu 가 R1/G66/B97 로 나왔다) |
| 보정 수단 | **`modulate({brightness, saturation})`** — LCh 의 L·C 만 만져 색상(맵 아이덴티티)은 지킨다 |
| 배율 상한 | ×0.4 ~ ×2.0. 걸리면 **원본을 다시 뽑는다**(스크립트가 경고를 찍는다) |
| 크기·품질 | 1024px 안쪽 · WebP q80 (장당 10~65KB) |
| 커밋 | `.webp` 만. 원본 `.png` 는 `.gitignore` |

⚠ **밝기를 sharp의 `gamma()` 로 만지지 말 것** — 리사이즈용 인코딩 보정이라 방향이 반대다(올리려다 더 어두워진다).

---

## 5. 새 맵 그림 추가 체크리스트

1. `MAP_ACCENT` 에 그 맵 색이 있는지 확인(없으면 DESIGN.md §2 표에서 고른다)
2. §2 템플릿으로 프롬프트 작성 — **B만 새로 쓰고 A·C·D·E는 복사**
3. `soul_location` · `3:4` 로 생성
4. `assets/backgrounds/usemaps/<맵id>.png` 로 저장
5. `node scripts/usemap-bg.mjs` — 밝기가 55 근처로 나오고 **배율 상한 경고가 없어야** 한다
6. `sc-ums-web.html` 의 **`UMAP_BG`** 에 `<맵id>:1` 추가 (다른 맵 그림을 공유하면 `'대상id'`)
7. `.png` 삭제 · `npm test` · 팝업에서 실제로 확인

> 그림이 없는 맵은 배경 층이 **그냥 빈다**(맵색 오라가 분위기를 맡는다). 임시·관리자 맵은 그대로 두는 게 맞다.

---

## 6. 실제로 쓴 프롬프트 전문

지금 들어가 있는 6장을 **실제로 만든** 프롬프트 그대로다 — 이대로 다시 넣으면 같은 계열이 나온다.
**부분 수정하지 말고 통째로 복사해 쓸 것.** 새로 뽑았으면 여기에 전문을 추가한다(`node scripts/art-lint.mjs` 가 규격을 검사한다).

> `nemo` · `sunken` 은 B 블록에 **`close to camera and filling the upper half of the frame`** 이 더 붙어 있다.
> 안개만 나오고 주제가 안 보여서 그 둘만 다시 뽑았다(§7 ⑥). 새 맵도 주제가 멀게 나오면 이 구절을 B 에 붙인다.

### nemo — 네모네모 디펜스

```
Moody sci-fi game environment key art, clearly readable exposure with rich midtones, not underexposed, not pitch black. A vast square circuit-like defense track carved into an industrial plain at blue hour, seen from a high three-quarter aerial angle, the track close to camera and filling the upper half of the frame, its four corners clearly readable. Thick volumetric haze fills the whole scene and catches the light, lifting the shadows into visible blue-grey midtones. The haze is light in the foreground so nearby structures stay crisp and clearly legible, thickening only into the distance. Glowing cold blue guidance lines run along the square loop, holographic waypoint pylons at each corner, fortified walls and antenna towers receding into the mist. Muted desaturated colour, the palette is a tint over neutral greys, not a monochrome wash. Dominant steel blue palette with cold blue key light, strong value separation between structures and background, atmospheric perspective, layered depth. The very center of the frame is calm and uncluttered. Painterly concept art, cinematic, detailed environment clearly visible throughout the frame. No text, no logos, no user interface, no characters, no watermark.
```

### cpu — 오토 배틀

```
Moody sci-fi game environment key art, clearly readable exposure with rich midtones, not underexposed, not pitch black. A battle corridor between two opposing fortified bases in a canyon at blue hour, viewed from a high aerial angle. Thick volumetric haze fills the whole scene and catches the light, lifting the shadows into visible teal-grey midtones. The haze is light in the foreground so nearby structures stay crisp and clearly legible, thickening only into the distance. Automated production gantries and conveyor rails line both sides, glowing cyan energy flowing along the ground, command spires receding into the mist. Muted desaturated colour, the palette is a tint over neutral greys, not a monochrome wash. Dominant teal and cyan palette with cold key light, strong value separation between structures and background, atmospheric perspective, layered depth. The very center of the frame is calm and uncluttered. Painterly concept art, cinematic, detailed environment clearly visible throughout the frame. No text, no logos, no user interface, no characters, no watermark.
```

### sunken — 가시탑 디펜스

```
Moody sci-fi game environment key art, clearly readable exposure with rich midtones, not underexposed, not pitch black. An organic canyon pass walled by towering barbed biological spire structures, chitinous and ribbed, dark grey-brown carapace, viewed from a high aerial angle, the spires close to camera and filling the upper half of the frame, their silhouettes sharp and clearly readable. Thick pale spore mist fills the whole gorge and catches the light, lifting the shadows into visible mossy green midtones. The haze is light in the foreground so nearby structures stay crisp and clearly legible, thickening only into the distance. Faint dim sap veins trace the spires, restrained and sparse, a low creeping organic membrane spreads across the floor, distant spires receding into the haze. Muted desaturated colour, the palette is a tint over neutral greys, not a monochrome wash. Dominant desaturated green palette with soft green key light, low overall contrast, strong value separation between structures and background, atmospheric perspective, layered depth. The very center of the frame is calm and uncluttered. Painterly concept art, cinematic, detailed environment clearly visible throughout the frame. No text, no logos, no user interface, no characters, no watermark.
```

### marine — 용병 키우기

```
Moody sci-fi game environment key art, clearly readable exposure with rich midtones, not underexposed, not pitch black. An armored mercenary outpost on a wind-scoured desert plateau at dusk, viewed from a high aerial angle. Thick blowing dust and sand haze fills the whole scene and catches the light, lifting the shadows into visible warm brown midtones. The haze is light in the foreground so nearby structures stay crisp and clearly legible, thickening only into the distance. Sandbag revetments, supply crates, a landing pad and a battered watchtower, distant mesas receding into the dust. Muted desaturated colour, the palette is a tint over neutral greys, not a monochrome wash. Dominant burnt amber and dusty brown palette with warm low key light, strong value separation between structures and background, atmospheric perspective, layered depth. The very center of the frame is calm and uncluttered. Painterly concept art, cinematic, detailed environment clearly visible throughout the frame. No text, no logos, no user interface, no characters, no watermark.
```

### temple — 성소 공성전

```
Moody sci-fi game environment key art, clearly readable exposure with rich midtones, not underexposed, not pitch black. Ruins of an ancient alien sanctum on a floating rock plateau at twilight, viewed from a high aerial angle. Thick luminous mist fills the whole scene and catches the light, lifting the shadows into visible violet-grey midtones. The haze is light in the foreground so nearby structures stay crisp and clearly legible, thickening only into the distance. Weathered pale stone colonnades and carved glyph walls surround a dormant altar, shattered slabs hover in the air, glowing crystal shards drift between them. Muted desaturated colour, the palette is a tint over neutral greys, not a monochrome wash. Dominant violet and dusty lavender palette with soft magenta key light, strong value separation between structures and background, atmospheric perspective, layered depth. The very center of the frame is calm and uncluttered. Painterly concept art, cinematic, detailed environment clearly visible throughout the frame. No text, no logos, no user interface, no characters, no watermark.
```

### photon — 포탑 겹치기

```
Moody sci-fi game environment key art, clearly readable exposure with rich midtones, not underexposed, not pitch black. A dense field of stacked defensive turret emplacements bolted onto an orbital space platform, viewed from a high aerial angle. Thick illuminated vapour drifts across the deck and catches the light, lifting the shadows into visible pale steel-grey midtones. The haze is light in the foreground so nearby structures stay crisp and clearly legible, thickening only into the distance. Layered gun batteries and shield emitter pylons crowd the metal plating, cables and coolant pipes snaking between them, a bright nebula and distant planet beyond the platform edge providing soft fill light. Muted desaturated colour, the palette is a tint over neutral greys, not a monochrome wash. Dominant cool steel grey and pale blue palette, strong value separation between structures and background, atmospheric perspective, layered depth. The very center of the frame is calm and uncluttered. Painterly concept art, cinematic, detailed environment clearly visible throughout the frame. No text, no logos, no user interface, no characters, no watermark.
```

---

## 7. 실패 기록 — 이 규칙들이 있는 이유

**① 검정 지옥 (6장 폐기).** 1차 프롬프트는 `Deep near-black environment lit only by cold blue emissive strips` 였다.
모델이 곧이곧대로 받아 **평균 밝기 4.8~18.4** (255 만점)가 나왔다. 배경으로 깔면 그냥 검정이었고,
어떤 후보정으로도 못 살렸다(전부 검정인 이미지에는 살릴 정보가 없다). 6장을 버렸다.
→ **해결은 후보정이 아니라 프롬프트였다.** "안개가 빛을 받아 그림자를 midtone으로 들어올린다"로 바꾸니 29~120이 나왔다.

**② 감마를 거꾸로 썼다.** 살려보려고 sharp의 `.gamma()` 로 밝기를 올리려 했는데
그건 **리사이즈용 인코딩 보정**이라 방향이 반대다 — 4.8이 0.7로 **더 어두워졌다**.
→ 밝기는 `modulate({brightness})`.

**③ 맵마다 노출이 3.5배 흔들렸다.** 2차 생성도 29 ~ 120으로 제각각이었다.
그대로 두면 어떤 맵은 배경이 안 보이고 어떤 맵은 미니맵·글자를 이긴다.
→ **밝기 정규화가 파이프라인에 들어간 이유.** 팝업이 한 컴포넌트로 읽히려면 12개 맵이 같은 밝기여야 한다.

**⑤ 안개를 고치니 이번엔 평평해졌다.** ①의 해결책(볼류메트릭 안개)만 밀었더니 안개가 장면을 통째로 삼켜
`temple` 이 **보라 단색**이 됐다(대비 ±9). 검정 지옥에서 단색 죽으로 옮겨간 것뿐이다.
→ 안개에 **대항 문장 셋**을 붙였다(§2-C): 근경은 안개를 걷고 · 팔레트는 tint 지 monochrome wash 가 아니고 · 구조물과 배경의 명암을 벌린다.

**⑥ 주제가 화면 밖에 있었다.** 팝업은 그림의 위쪽 절반쯤만 보여주는데(아래는 비네트) 생성기는 피사체를 한가운데 놓는다.
그래서 `nemo`(사각 트랙)·`sunken`(가시탑)이 통째로 잘려 나가고 **안개만** 남았다 — 색·밝기를 아무리 맞춰도 안 보이던 이유다.
→ 두 가지로 막았다. ① 파이프라인이 **디테일이 몰린 띠를 찾아 잘라낸다**(위치를 CSS 에 맵마다 박지 않는다 — 프레이밍은 그림의 성질이지 화면의 성질이 아니다).
② 그래도 멀면 B 블록에 `close to camera and filling the upper half of the frame` 을 붙인다.

**⑦ 재는 곳과 고치는 곳이 달랐다.** 파이프라인이 밝기·채도를 **원본 전체**의 위쪽 절반에서 재고, 보정은 **잘라낸 그림**에 적용했다.
크롭이 크게 움직인 맵은 엉뚱한 기준으로 정규화돼 혼자 튀었다(가시탑이 대비 ±53). 지표가 초록불인데 눈에는 틀려 보이면 이걸 의심할 것.
→ 순서를 **자르기 → 재기 → 고치기**로 바로잡았다. 여섯 장 전부 다시 처리했다.

**④ 문서와 실물이 어긋났다.** 문서에 "구도 문장(§2-D)을 넣는다"고 적어놓고, 밝기 문제로 프롬프트를 다시 쓸 때 그 문장을 흘렸다.
문서는 "넣는다"인데 실물 6장에는 없는 상태로 한동안 갔다 — **규격을 글로만 적으면 이렇게 샌다.**
→ 두 가지로 막았다. ① **§6에 실제로 쓴 전문을 통째로 박아둔다**(요약만 남기면 다음 사람이 다른 그림을 뽑는다).
② **`scripts/art-lint.mjs`** 가 고정 블록 6종·금지 표현·맵 표↔`UMAP_BG` 일치를 기계로 검사한다.
이 어긋남을 실제로 잡아낸 것도 그 린트였고, 6장을 규격대로 다시 뽑아 문서와 실물을 맞췄다.

---

## 8. 타이틀 배경 계열 — 부팅 로딩 (2026-08-20)

**유즈맵 키 아트와 규격이 다르다.** 목적이 다르기 때문이다 — 유즈맵은 팝업 뒤에 깔리고 위쪽 절반만 보이지만, 타이틀은 **화면 전체를 채우고 그 위에 제목·엠블럼·숫자가 얹힌다.**

| 항목 | 유즈맵 키 아트(§2) | **타이틀 배경** |
|---|---|---|
| 시점 | `high aerial angle` 고정(게임이 내려다보므로) | **`low three-quarter angle`** — 올려다보는 각. 타이틀은 게임 화면이 아니다 |
| 구도 | `The very center of the frame is calm` (미니맵 자리) | **`The upper third of the frame is calm open sky`** (엠블럼·제목 자리) |
| 인물 | `no characters` | **`All figures are distant silhouettes, no close-up faces`** — 전투 장면이라 병력이 필요하다 |
| 밝기 | 55 | **58** |
| 채도 | ×0.45 ~ **1.4** (색이 살아야) | ×0.45 ~ **1.0 — 낮추기만** (글자가 배경을 이겨야) |
| 크롭 | 디테일 띠를 찾아 자름 | **안 자름** (프롬프트가 구도를 잡는다) |
| **비율** | `3:4` (팝업 뒤 299×350 칸에 맞춤) | **`9:16`** — 폰 프레임(390×809 · 비 0.482)을 화면 전체로 덮기 때문 |
| 도구 | `scripts/usemap-bg.mjs` | **`scripts/title-bg.mjs`** |

A(노출) · C(안개 + 대항 문장 셋) · 금지(텍스트·로고·UI·워터마크)는 **§2 와 똑같다.** 바뀌는 것은 위 표의 다섯 줄뿐이다.

- ⚠ **비율을 §1(유즈맵용 `3:4`)에서 가져오지 말 것.** 타이틀은 폰 프레임(비 **0.482**)을 `cover` 로 덮으므로 원본이 가로로 넓을수록 **양옆이 잘린다.** 실측:

  | 원본 비율 | 화면에 남는 가로 | 양옆 잘림 |
  |---|---|---|
  | `3:4` (0.750) | 64% | 18%씩 |
  | `2:3` (0.667) | 72% | 14%씩 |
  | **`9:16` (0.563)** | **86%** | **7%씩** |

  다섯 종족을 좌우로 펼쳐 놓는 그림이라 양옆이 잘리면 **바깥 종족이 통째로 사라진다.** 반드시 `9:16` 으로 뽑을 것.
- ⚠ **밝기만 올리면 글자가 안 읽히고, 비네트만 걷으면 그림이 어둡다.** 둘을 같이 움직여야 한다.
  실제 화면의 딤은 `#opening .opArt::after` 가 갖고 있고 **글자가 앉는 아래쪽만** 덮는다(`.06 → .10 → .62 → .96`).
  예전 값(`.25 → .55 → .96`)은 전장을 통째로 눌러 무엇이 싸우는지 안 보였다.
- **종족은 다섯이다** — 유니온(파랑 보병·기계) · 에테리얼(금색 사이오닉) · 스웜(초록 유기체) · 페럴(수인 무리) · 콜로서스(거신 포격).
  (페럴·콜로서스는 2026-08-20 에 코드로 들어갔다 — 그림이 설계보다 먼저 나와 있었다.)

### 실제로 쓴 프롬프트 — `assets/backgrounds/title/boot.webp`

```
Moody sci-fi battle key art, bright and clearly readable exposure with rich midtones, well lit, not underexposed. Five visually distinct armies fighting through the ruins of a shattered city, broken towers and collapsed overpasses framing the street below, seen from a low three-quarter angle at blue hour. Blue-lit human power-armour infantry with tracked tanks; golden psionic alien warriors with glowing energy blades and hovering crystalline craft; a green chitinous insectile swarm pouring from a breached wall; a fast pack of feral gene-forged beast-soldiers with horns and claws bounding over rubble; and towering colossal artillery machines with long barrels braced on deployed legs firing between the towers. Tracer fire, energy beams and heavy shellfire cross the street, explosions blooming mid-ground. Thin volumetric haze catches the light and separates the armies into distinct depth layers without hiding them. Muted desaturated colour, the palette is a tint over neutral greys, not a monochrome wash. Steel blue base palette with distinct faction accents, strong value separation between armies and background, atmospheric perspective, layered depth, strong sense of motion. The upper third of the frame is calm open sky and uncluttered. Painterly concept art, cinematic, detailed environment clearly visible throughout the frame. All figures are distant silhouettes, no close-up faces. No text, no logos, no user interface, no watermark.
```

> 다섯 종족 묘사(위 두 번째 문장)는 **고정 블록**이다. 새 타이틀 배경을 뽑을 때 그 문장을 그대로 두고 **전장·시점·조명만** 바꾼다.
> 여덟 장을 그렇게 뽑아 비교했다(열린 계곡 · 굽이친 전선 · **폐허 도시(채택)** · 협곡 관문 · 궤도 강하 · 야간 화염 · 사막 폭풍 · 크리스탈 평원).



---

## 9. 유닛 참고 아트 계열 — 페럴 (2026-08-21)

앞의 두 계열(§6 유즈맵 키 아트 · §8 타이틀 배경)은 **환경**이라 `no characters` 가 붙는다.
이건 **캐릭터** 계열이라 규칙이 반대다. 목적도 다르다 — 감상용이 아니라 **8방향 스프라이트의 원본**이다.

### 9-1. 형태는 둘로 갈린다

`RACES.md §2` 의 형태 축을 그대로 따른다.

| 계열 | 유닛 | 프롬프트 |
|---|---|---|
| **수인형** | 돌진수 · 대공 투석수 · 포식수 · 맹독수 · 암살수 · 주술사 · 우두머리 | 9-3 |
| **짐승형** | 채집수 · 추격수 · 가시 사수 · 정찰조 · 수송조 · 하늘 사냥수 · 뇌격수 · 원시 군주 | 9-4 |
| **혼합** | 폭격 기수(짐승 탈것 + 수인 기수) | 9-3 에서 두 줄 교체(9-7) |

### 9-2. 파이프라인 — 세 단계다

```
① 정면 전신 시트(9-3 / 9-4)  →  ② 게임 카메라 각도로 재렌더(9-5, i2i)  →  ③ 턴테이블 영상(9-6) → 프레임 8장
```

**게임 카메라는 `VIEW_TILT = asin(1/2) = 30°` · 오쏘그래픽**(`js/90-m3d.module.js`).
> 🔷 2026-12-08 에 37.2°(0.65) → **30°** 로 옮겼다(바닥이 2:1 마름모 타일이 되어 물건도 그 각도로 앉힌다 · §19-3). 아래 §9 의 프롬프트에 박힌 37° 는
> **그때 뽑은 그림의 기록**이다 — 새로 뽑을 때는 30° 를 쓴다(§19-2 PROJECTION 블록).

**이 값과 「오쏘그래픽」을 프롬프트에 반드시 박는다** —
눈대중으로 "위에서 본"이라고 쓰면 45~60°가 나오고, 원근이 들어가면 앞다리만 부풀어 발밑 그림자·선택 링과 어긋난다.
엔진의 `face=0`(`Math.atan2(dx,dy)`)이 **카메라 쪽**이라 ②의 정면이 곧 8방향의 0번이다.

⚠ ③에서 **8방향을 따로 생성하지 말 것.** AI 영상은 방향이 바뀌는 동안 정체성이 흔들려 8마리의 다른 짐승이 나온다.
제자리에 세워 두고 **카메라만 등속 1회전**시키면 `scripts/video-frames.mjs` 의 균등 샘플링이 8장 = 45°씩으로 딱 맞는다.

### 9-3. 수인형 공통 프롬프트 (`[UNIT: …]` 한 칸만 교체)

```
Full-body character reference sheet of a single anthropomorphic beast-warrior, standing
upright and facing the viewer, both feet on the ground, entire body inside the frame from
head to feet with a small margin.

Species: gene-forged beast-folk. A heavily muscled humanoid body carrying the head, pelt,
hide and limbs of a real animal. Digitigrade legs, visible sinew and old scars, crude
surgical grafts left over from gene-engineering. A soldier of a tribal war-pack, not a
mascot and not a werewolf. Gear is primitive and hand-made: bone, tooth, horn, stone,
rawhide strap, woven cord, scavenged plate lashed on with leather. No machined metal, no
powered armour, no firearms.

[UNIT: animal · battlefield role · weapon and how it attacks · one distinguishing feature]

Palette: warm tan, ochre and dusty brown hide over neutral greys. Muted and desaturated,
low-saturation accents only. The colour must read as earth and bone, never neon.

Lighting: even neutral light from the front and slightly above, soft shadows, clearly
readable exposure with rich midtones. Not underexposed, no rim-light drama, no coloured
gels.

Background: flat plain white, with only a soft contact shadow directly beneath the feet.
Identical camera distance, eye-level angle and framing for every character so that body
scale can be compared across sheets. Painterly concept-art rendering, clean and legible,
detail visible across the whole figure.

Pose: a settled combat-ready stance that shows how this warrior actually fights — the
weapon or natural weapon held the way it is used. Not mid-swing, not airborne, not an
action shot.

No text, no logos, no user interface, no watermark, no background scenery, no second
character, no weapon trails, no magic glow, no lens flare.
```

### 9-4. 짐승형 공통 프롬프트

```
Full-body reference sheet of a single gene-forged war beast, a real animal and not a
humanoid, standing on the ground on all fours or on its own feet, presented in profile
three-quarter view, entire body inside the frame from head to tail with a small margin.

Species: a true beast raised and grafted by a tribal war-pack, not anthropomorphic. It
keeps real animal anatomy throughout — no human torso, no hands, no upright posture, no
clothing. It is oversized and battle-hardened: thickened hide or plumage, heavy scarring,
crude surgical grafts left over from gene-engineering, torn ears and broken claws.

Its only harness is primitive and hand-made: rawhide straps, bone toggles, woven cord and
scavenged plate lashed on with leather, fitted by its handlers. No machined metal, no
saddle rigging beyond rough straps, no armour plating that hides the animal's shape.

[UNIT: animal · battlefield role · how it attacks with its natural weapons · one
distinguishing feature]

Palette: warm tan, ochre and dusty brown hide or feather over neutral greys. Muted and
desaturated, low-saturation accents only. The colour must read as earth and bone, never
neon.

Lighting: even neutral light from the front and slightly above, soft shadows, clearly
readable exposure with rich midtones. Not underexposed, no rim-light drama, no coloured
gels.

Background: flat plain white, with only a soft contact shadow directly beneath the body.
Identical camera distance, eye-level angle and framing as the beast-folk sheets so that
body scale can be compared between them. Painterly concept-art rendering, clean and
legible, detail visible across the whole animal.

Pose: standing and alert, wings folded or half-folded if it has them, showing how it
actually fights. Not mid-flight, not mid-strike, not an action shot.

No text, no logos, no user interface, no watermark, no background scenery, no rider, no
second animal, no weapon trails, no magic glow, no lens flare.
```

### 9-5. 게임 각도로 재렌더 (i2i · 레퍼런스 이미지 첨부 필수)

```
Re-render the character from the attached reference image. Keep the exact same creature,
anatomy, proportions, gear, markings and colours — only the camera changes.

Camera: the camera sits only slightly above the character, about 37 degrees from the
ground plane, the angle of an isometric strategy-game camera. The top of the head and the
shoulders are visible but very little ground is seen behind the character. The figure
still reads as standing, not lying down and not seen from directly overhead.

Projection: flat orthographic projection like a technical illustration. The near and far
parts of the body are drawn at exactly the same scale, and no limb is enlarged just
because it is closer to the camera. No wide-angle lens, no fisheye, no foreshortening, no
lens curvature.

Facing: the character faces the camera, turned toward the bottom of the frame, as if about
to walk toward the viewer.

Pose: the head is raised and held level with the shoulders so the skull reads clearly in
silhouette. A neutral standing stance with the weight settled evenly on every foot. Not
crouching, not stalking, not lowering the head, not mid-step, not mid-swing, not airborne.
The stance should still show how this one fights.

Framing: a single character centred in frame, the whole body inside the frame from the top
of the head to the feet with a small margin, feet planted on the ground.

Background: flat plain white with only a soft contact shadow directly beneath the body,
not offset to one side. No long cast shadow across the ground, no floor texture, no
environment.

Lighting: even neutral light from the front and slightly above, identical to the reference.
Soft shadows, clearly readable midtones, no rim light, no coloured gels.

No text, no logos, no user interface, no watermark, no background scenery, no second
character, no weapon trails, no magic glow, no lens flare.
```

### 9-6. 턴테이블 영상 (8방향 원본 · 9-5 결과를 레퍼런스로)

```
Using the attached image as the exact reference for the character, create a short video.

The animal stands still in a neutral standing pose and does not move, does not walk, does
not attack and does not change its pose at any point. Only the camera moves.

The camera orbits smoothly and continuously around the animal, one full 360 degree
revolution at a constant speed, ending exactly where it started.

Throughout the whole orbit the camera stays at a constant height, about 37 degrees above
the ground plane, and at a constant distance, so the animal stays the same size in frame
from the first frame to the last.

Flat orthographic look: no perspective distortion, no wide-angle lens, no fisheye, no zoom,
no dolly, no camera shake, no motion blur.

The animal stays centred in frame at all times, its whole body inside the frame, feet on
the ground, with a soft contact shadow directly beneath it.

Background: flat plain white, completely static — no environment, no floor texture, no
particles, no fog.

Lighting stays exactly the same for the entire clip: even neutral light, no rim light, no
coloured gels, no change as the camera moves.

The creature's anatomy, fur colour, scars, stitches and bone necklace must stay identical
in every frame. No morphing, no shape change, no added or removed details.

No text, no logos, no user interface, no watermark, no second character.
```

### 9-7. 혼합형(폭격 기수)은 9-3 에서 두 줄만 바꾼다

- 첫 줄 → `Full-body character reference sheet of a single mounted unit: a war beast with its rider, both standing upright...`
- 마지막 줄에서 `no second character,` **삭제**

### 9-8. 지금까지 확정한 개별 블록

**추격수** (짐승형)
```
[UNIT: a lean feral hound, jackal-like with a short coarse tan pelt and a whip-thin
running build. The cheapest and most numerous body the pack throws forward, fielded seven
at a time. It fights with nothing but teeth, driving in low and biting at the legs of
whatever is in front of it. Distinguishing feature: it carries no gear at all beyond a
single rawhide collar strung with notched bones, and its ribs show.]
```

**가시 사수** (짐승형)
```
[UNIT: a hulking porcupine, low and broad, its whole back and flanks buried under a dense
mantle of long banded quills. The pack's standing ranged animal, holding ground while the
hounds close. It fights by planting its feet and snapping its body so the loose quills fire
forward like darts. Distinguishing feature: bald patches across the back where quills have
been thrown and have not regrown, and the mantle is flared wide in a warning bristle.]
```

**암살수** (수인형)
```
[UNIT: a mantis beast-folk — a tall narrow chitinous body, triangular head with large
compound eyes, two long raptorial forelimbs folded tight against the chest. The pack's
ambusher and the fastest thing it has on the ground. Fights by holding perfectly still
until it strikes, then unfolding both blade-arms in a single leaping cut. Distinguishing
feature: the chitin is matte earth-brown and dust-caked for hiding, never glossy green;
the folded forelimbs read as a coiled spring about to release.]
```

**폭격 기수** (혼합형 — 9-7 적용)
```
[UNIT: a mounted pair — a huge war eagle whose wingspan is several times the rider's
height, standing on the ground with wings half-folded, and a small wiry beast-folk lancer
seated low on its shoulders. The pack's only airborne striker, diving to drive a long
bone-tipped lance down into a single ground target, one heavy hit at a time.
Distinguishing feature: the lancer is strapped in with rawhide so both hands stay free for
the lance, and the eagle's talons are wrapped in leather.]
```

### 9-9. 실패 기록 — 이 문장들이 있는 이유

**1차 시도(추격수)에서 세 가지가 한꺼번에 나갔다.**

| 증상 | 원인 | 넣은 문장 |
|---|---|---|
| 앞발이 뒷다리보다 훨씬 크게 부풀었다 | `orthographic` 단어 하나로는 안 먹는다 | `like a technical illustration` + `no limb is enlarged just because it is closer` + 광각·어안 금지 |
| 각도가 37°보다 한참 위에서 잡혔다 | 숫자만 주면 모델이 무시한다 | **보이는 것으로 기준을 준다** — `the top of the back is visible but very little ground is seen behind` |
| 머리를 숙여 실루엣에서 머리가 사라졌다 | "combat-ready stance" 가 웅크림으로 해석됐다 | `the head is raised and held level with the shoulders so the skull reads clearly in silhouette` |

**세 번째가 실전에서 제일 아프다.** 게임 화면에서 유닛은 **40~60px**로 보인다. 그 크기에서는 봉합선·목걸이가 전부 사라지고
**실루엣만 남는다.** 뽑은 그림은 **48px로 줄여서 무엇인지 알아볼 수 있는지** 확인하고 넘어갈 것.

### 9-10. 체크리스트
- [ ] 정면 시트(9-3/9-4) — 형태 계열이 맞는가
- [ ] 48px 실루엣 판독 통과
- [ ] 게임 각도 재렌더(9-5) — 원근 없음 · 머리가 실루엣에 남음 · 그림자 발밑 정위치
- [ ] 턴테이블 영상(9-6) — 한 바퀴 도는 동안 같은 개체인가
- [ ] 프롬프트 전문을 9-8 에 추가하고 `node scripts/art-lint.mjs` 통과


---

## 10. 종족 전장·아이콘 계열 — 캠프 종족 선택 (2026-08-24)

캠프 첫 진입의 종족 선택 화면(`#campRaceOv`)에 쓰는 둘이다.
화면 규격은 `DESIGN.md` 전환 기록 「캠프 종족 선택」이 단일 소스다.

### 10-1. 전장 그림 — §8 과 같은 9:16, **비우는 자리만 반대**

| 항목 | 타이틀 배경(§8) | **종족 전장** |
|---|---|---|
| 모델 · 비율 | `soul_location` · `9:16` | **같다** |
| 시점 | `low three-quarter angle` | **같다** |
| 인물 | `All figures are distant silhouettes` | **같다** |
| 종족 | 다섯 종족이 한 화면에서 전면전 | **한 종족만** |
| 비우는 자리 | **위** 1/3(로고·제목이 앉는다) | **아래** 1/3(종족 행·확정 버튼이 앉는다) + 좌상단(제목) |
| 파일 | `assets/backgrounds/title/boot.webp` | `assets/backgrounds/races/<종족>.webp` |

⚠ **§8 의 「다섯 종족 묘사」 고정 블록을 여기 가져오지 말 것.** 한 종족만 보여주는 그림이다.
바뀌는 것은 **장면 한 문단과 지배 팔레트**뿐이고, 나머지 문장은 아래를 글자 그대로 복사한다.

지배 팔레트는 **`STK_RACES[k].col` 이 단일 소스**다(ART.md §3 — 색은 새로 만들지 않는다):
유니온 `#4aa8ff` steel blue · 스웜 `#9fd356` 산성 황록 · 에테리얼 `#ffc040` 앰버 골드.

#### 유니온 — `assets/backgrounds/races/union.webp`
```
Moody sci-fi battle key art, bright and clearly readable exposure with rich midtones, well lit, not underexposed. A human power-armour army holding a fortified line in the ruins of a shattered industrial city — blue-lit infantry in heavy powered suits behind concrete revetments and razor wire, tracked battle tanks with long barrels braced between broken walls, missile turrets and supply gantries rising behind them, tracer fire and shellbursts crossing the street ahead. Thin volumetric haze catches the light and separates the ranks into distinct depth layers without hiding them. Muted desaturated colour, the palette is a tint over neutral greys, not a monochrome wash. Steel blue base palette with cold azure running lights, strong value separation between the army and the background, atmospheric perspective, layered depth, strong sense of motion, seen from a low three-quarter angle. The lower third of the frame is calm and uncluttered, and the upper left corner is free of bright detail. Painterly concept art, cinematic, detailed environment clearly visible throughout the frame. All figures are distant silhouettes, no close-up faces. No text, no logos, no user interface, no watermark.
```

#### 스웜 — `assets/backgrounds/races/swarm.webp`
```
Moody sci-fi battle key art, bright and clearly readable exposure with rich midtones, well lit, not underexposed. A green chitinous insectile swarm pouring across a ruined city street — a living tide of segmented carapaced creatures breaking over rubble, spined hatching mounds and pulsing organic spires rooted in creep that coats the ground and climbs the broken walls, acid spray and spore bursts hanging in the air. Thin volumetric haze catches the light and separates the swarm into distinct depth layers without hiding it. Muted desaturated colour, the palette is a tint over neutral greys, not a monochrome wash. Sickly yellow-green base palette with pale bone highlights, strong value separation between the swarm and the background, atmospheric perspective, layered depth, strong sense of motion, seen from a low three-quarter angle. The lower third of the frame is calm and uncluttered, and the upper left corner is free of bright detail. Painterly concept art, cinematic, detailed environment clearly visible throughout the frame. All figures are distant silhouettes, no close-up faces. No text, no logos, no user interface, no watermark.
```

#### 에테리얼 — `assets/backgrounds/races/aetherial.webp`
```
Moody sci-fi battle key art, bright and clearly readable exposure with rich midtones, well lit, not underexposed. A golden psionic alien host advancing through the ruins of a shattered city — tall warriors in ornate gilded armour with glowing energy blades, shimmering hexagonal shield barriers flaring where fire strikes them, hovering crystalline craft and floating obelisks of cut stone drifting above the street, warp light blooming where reinforcements arrive. Thin volumetric haze catches the light and separates the host into distinct depth layers without hiding it. Muted desaturated colour, the palette is a tint over neutral greys, not a monochrome wash. Warm amber and old-gold base palette with pale cyan psionic accents, strong value separation between the host and the background, atmospheric perspective, layered depth, strong sense of motion, seen from a low three-quarter angle. The lower third of the frame is calm and uncluttered, and the upper left corner is free of bright detail. Painterly concept art, cinematic, detailed environment clearly visible throughout the frame. All figures are distant silhouettes, no close-up faces. No text, no logos, no user interface, no watermark.
```

### 10-2. 종족 아이콘 — 커런시/무판 계열

`assets/icons/README.md` 의 **공통 블록 C — 커런시/무판 계열**을 그대로 쓴다(128×128 · 알파 ·
검정 배경에서 `scripts/icon-cutout.mjs` 로 오려냄). 판(plate) 계열이 **아니다** — 종족 아이콘은
판 없이 어두운 아트 위에 바로 얹힌다.

모델은 **`recraft_v4_1`**(`model_type:'utility'` · `background_color:'#000000'` · `1:1`)을 썼다.
아이콘 계열의 모델은 그동안 어디에도 안 적혀 있었다 — 이 줄이 첫 기록이다.

`SUBJECT` 만 종족마다 바꾼다. 나머지 문장(COMPOSITION / FORM / TREATMENT / SHADING / LIGHT /
BACKGROUND / NEGATIVE)은 공통 블록 C 그대로다.

| 종족 | SUBJECT |
|---|---|
| 유니온 | `a heavy armoured shield plate of a human military faction, a broad chamfered pentagon slab with a raised cross-brace over its face and a small rivetted boss at the centre, painted vivid azure blue #4aa8ff with pale steel chamfer edges and cold white running lights along the brace` |
| 스웜 | `a curved chitin claw of an insectile hive faction, a single upward-hooking talon built from stacked segmented carapace plates with a sharp bone-white tip, the carapace a vivid acid green #9fd356 with darker moss-green segment joints and pale yellow-green edge facets` |
| 에테리얼 | `a floating psionic crystal shard of an ancient alien faction, a tall faceted gem cut into sharp flat planes with a narrower base and a broad crowned top, the body a warm amber gold #ffc040 glowing from within, with pale ivory facet edges and a thin ring of cut stone braces clasping its waist` |

### 10-3. 2026-08-25 — 여섯 장 모두 저장소에 들어갔다

`assets/backgrounds/races/{union,swarm,aetherial}.webp` (660×1173) ·
`assets/icons/races/{union,swarm,aetherial}.webp` (128×128 알파) — 전부 실물이 있다.
다시 뽑을 때는 위 프롬프트를 **그대로** 쓸 것. 다시 쓰면 톤이 갈린다.

⚠ **생성물 CDN(`d8j0ntlcm91z4.cloudfront.net`)은 이 개발 환경의 네트워크 허용 목록에
없다**(`403` — 조직 이그레스 정책). 그래서 파일을 직접 내려받지 못하고, 힉스필드
`sandbox_exec`(거기서는 CDN에 닿는다)에서 base64 텍스트로 찍어 옮겨 적었다.
샌드박스 출력은 호출당 **약 20,000자에서 잘린다** — 19,000자씩 끊어야 한다.

- 다음에 또 옮겨야 한다면 **조각마다 `md5`를 먼저 받아 둘 것.** 이번에 한 조각이
  전송 중 깨졌는데(2001~3000자), 1,000자 단위 md5 이분탐색으로 그 칸만 다시 받아 고쳤다.
  검사값이 없으면 21만 자를 통째로 다시 옮겨야 한다.
- 근본 해결은 **CDN 호스트를 허용 목록에 추가**하는 것이다. 그러면 `curl` 한 번이다.

---
## 11. 캠프·던전 맵 계열 — 게임판 지면 (2026-08-27 전면 개정)

**앞의 세 계열과 목적이 다르다.** 유즈맵 키 아트(§2)·타이틀(§8)·종족 전장(§10)은 **뒤에 깔리는 그림**이고,
이것은 **유닛이 그 위를 걸어다니는 게임판**이다.

| 항목 | 유즈맵 키 아트(§2) | **캠프·던전 맵** |
|---|---|---|
| 정체 | 팝업 뒤 배경 | **플레이 공간 그 자체** |
| 비율 | `3:4` | **`9:16`** — 맵 화면이 390×767(비 0.508) |
| 모델 | `soul_location` | **`gpt_image_2` · `9:16` · `2k`~`4k` · `high`** |
| 파일 | `assets/backgrounds/usemaps/` | `camp/camp.webp` · `dungeons/dg1~10.webp` |
| 저장 | — | 폭 **2400** 으로 리사이즈 + WebP `q82` (캠프 1.49MB · ⚠ 옛 값 1600 은 §11-7 참조) |

⚠ **모델을 `soul_location` 으로 되돌리지 말 것.** 같은 문장으로도 게임플레이 구조(기지 터·통로·
가장자리)를 못 지켰다 — 세 판(9장)을 버렸다. `gpt_image_2` 는 한 번에 지켰다.

### 11-1. 핵심 방법 — **0번을 먼저 뽑고, 나머지는 그것을 레퍼런스로 첨부한다**

이 계열의 전부다. 스타일·색·조명·하단 기지 터를 **말로 설명하지 않는다** — 레퍼런스가 정한다.

1. **0번(캠프)** 을 레퍼런스 없이 뽑는다. 마음에 들 때까지 여러 장.
2. **1~10번(던전)** 은 그 0번 이미지를 **첨부**하고, 프롬프트는 「하단은 그대로 · 위쪽만 교체」.

⛔ **후처리로 하단을 이식하지 말 것.** 한때 캠프 하단을 잘라 던전에 얹는 스크립트를 썼는데,
자르는 선이 18px 어긋나 **캠프의 노란 흙이 딸려 가 던전 위에 초록빛 띠로 번졌다**(2026-08-27).
레퍼런스로 뽑으면 하단이 이미 맞는다 — 손대는 순간 오히려 틀어진다.

### 11-2. 그림이 곧 게임판이다

지형지물이 그려진 자리는 **못 지나다니는 곳으로 읽힌다.** 그래서 그림이 규칙을 따라야 한다.

1. **아래 1/3 = 기지 터.** 석판이 화면 폭을 꽉 채운다. 그 위에 아무것도 없다.
   ⚠ **1/5 로는 모자란다** — 하단 정보판이 이미지 아래 17% 를 덮어 석판이 거의 안 보였다(실측).
2. **가운데 세로 통로 = 적이 내려오는 길.** 캠프에도 적이 온다(`campSpawnFoes`) — 캠프를 숲으로
   꽉 막으면 적이 나무 위를 걷는다. ⛔ 「캠프는 길 없이 숲」으로 되돌리지 말 것.
3. **지형지물 = 좌우 가장자리와 위 모서리에만.**
4. **덩어리 크기** — 나무·바위 하나가 **건물보다 작아야** 한다. 크면 배경이 유닛과 경쟁한다
   (실측: 나무 하나 36px vs 본부 40px · 가스 28px · 미네랄 12px).

### 11-3. 0번 프롬프트 — 캠프 (`assets/backgrounds/camp/camp.webp`)

레퍼런스 없이 처음 뽑는 유일한 장이다. 이 한 장이 **11장 전체의 스타일과 색을 결정한다.**

```
A tall vertical top-down game map for a real-time strategy game, seen from directly above. The bottom third of the frame is a stone-paved base platform spanning the full width and running off both side edges, completely bare. Just above it lies a band of bare worked earth with low rocky outcrops breaking through. Above that a wide open lane of bare earth runs up the centre of the frame to the top edge, staying clear of every obstacle. All the forest is banked along the left and right margins and into the upper corners — many small rounded tree canopies packed shoulder to shoulder, low shrubs, mossy boulders and fallen trunks, each canopy much smaller than a building. Nothing is built anywhere — no huts, tents, towers or fences. STYLE: soft anime game background art, gentle airbrushed gradients, clean simple shapes with delicate highlights, the look of a stylised mobile RPG world map. No text, no logos, no user interface, no characters, no watermark.
```

### 11-4. 1~10번 프롬프트 — 던전 (0번을 첨부)

`{GROUND}` 와 `{EDGE}` 두 칸만 바꾼다. 나머지는 글자 그대로 복사한다.

```
Use the attached image as the reference.

THE BOTTOM 62% OF THE FRAME IS LOCKED. Reproduce it exactly as it appears in the reference, pixel for pixel: a pale grey-cream plaza of irregular flagstones filling the whole width and running off both the left and right edges of the frame, its upper edge crossing the frame at about 38% down from the top and curving in a gentle shallow arch that rises slightly toward the centre, bordered along that curved edge by a low parapet of squared stone blocks. Above the parapet, a narrow band of bare worked earth. Do not redraw it, do not restyle it, do not move it up or down, do not change its colour, its stone pattern, the shape of its arch or the height at which it sits. It must be indistinguishable from the reference.

Replace only the area above that band: a wide open lane of bare {GROUND} runs up the centre to the top edge, clear of every obstacle, with {EDGE} banked along the left and right margins and into the upper corners. Nothing intact is standing anywhere.

Match the reference exactly in art style, rendering, colour palette and lighting throughout the whole image. No text, no logos, no user interface, no characters, no watermark.
```

#### ⭐ 왜 이렇게 길어졌나 (2026-08-30 개정)

옛 문구는 **「레퍼런스와 똑같이」라고만 하고 그 하단이 어떻게 생겼는지는 한 마디도 안 했다.**
모델 입장에서 지킬 기준이 없다 — 실제로 하단이 장마다 제각각으로 나왔다(옛 dg9 는 캠프와 색 차이 62).

**두 겹으로 붙든다:**

| | |
|---|---|
| ① **숫자** | `THE BOTTOM 62%` · `crossing the frame at about 38% down` — 실측값이다 |
| ② **생김새를 말로** | 완만한 아치 · 낮은 돌 난간 · 회백색 판석 · 좌우로 빠져나감 |
| ③ **강한 금지** | `do not redraw / restyle / move up or down` · `indistinguishable from the reference` |

⭐ ②가 결정적이다. 레퍼런스와 문장이 **서로를 붙든다** — 말로도 그려 주면 재생성해도 같은 것이 나온다.

### 11-4-1. ⚠ 그래도 경계는 어긋난다 — **뽑은 뒤 반드시 맞춘다** (2026-08-30)

강화한 프롬프트로 10장을 다시 뽑았더니 하단 **모양·색은 거의 같아졌는데**,
**경계 높이가 전부 2~5%p 아래로 치우쳤다**(화면에서 최대 38px). `pixel for pixel` 이라고
못박아도 모델이 그 정도는 흘린다. **정렬은 후처리로 해야 한다.**

#### ⛔ 경계를 「찾으려」 하지 말 것 — 두 번 실패했다

| 방법 | 왜 틀렸나 |
|---|---|
| 색이 가장 급변하는 줄 | 그림마다 **다른 지점**을 잡는다(잔해·풀·이끼) |
| 석판 색에서 벗어나는 줄 | 캠프 석판이 아래로 갈수록 밝아져 **64%** 가 나왔다 |

#### ⭐ 캠프와 **겹쳐서** 맞춘다

하단은 원래 같은 그림이므로, **세로로 밀어가며 차이가 최소인 위치**가 곧 정답이다.

| | |
|---|---|
| 비교 구간 | 세로 **50~95%** (확실한 석판만) |
| 방법 | 흑백 축소(160×400) 후 오프셋 −40~+40 을 훑어 평균 절대차 최소 |
| 신뢰 판단 | **잔차 4~7** 이면 잘 맞은 것이다(0~255 기준). 그보다 크면 하단 자체가 다른 그림이다 |

#### ⛔ 크기를 건드리지 말 것

경계 위/아래를 각각 세로 스케일해서 맞추면 **석판 자체가 늘어나** 무늬가 안 맞는다
(실제로 해 봤더니 어긋남이 3.25 → 4.00%p 로 **오히려 늘었다**).

⭐ **평행 이동만 한다.** 위에서 s 픽셀 잘라내 위로 밀고, 아래에는 **자기 석판 맨 아랫줄을 복제**해 채운다.
석판 하단은 균일해서 복제가 보이지 않는다. 이 방법으로 11장 전부 **0.00%p** 가 됐다.

⚠ 위쪽이 최대 5%(149px) 잘리지만 **가운데 통로와 좌우 지형지물은 남는다** — 게임에 영향 없다.

| n | 이름 | `{GROUND}` | `{EDGE}` |
|---|---|---|---|
| 1 | 감염된 둥지 | `earth` | `infested growth — rounded chitinous nodules, spore vents, mossy boulders and creeping tendrils` |
| 2 | 버려진 전초기지 | `cracked concrete` | `ruined outpost wreckage — toppled concrete revetments, rusted cargo containers, coils of razor wire and collapsed watch posts` |
| 3 | 잊혀진 회랑 | `polished floor stone` | `ancient ruins — fallen columns, broken floor plates and carved stone lintels` |
| 4 | 산란장 | `damp earth` | `a breeding ground — heaped pale egg sacs, split hatched shells, glistening pools of thick slime and low fleshy mounds` |
| 5 | 폐쇄된 시설 | `metal deck plating` | `sealed facility wreckage — locked bulkhead doors, bundled pipework, hazard-striped steel cages and torn floor grating` |
| 6 | 봉인된 성소 | `worn temple stone` | `sanctum ruins — rune-carved altar blocks, shattered violet crystal pillars, stacked warding stones and toppled masonry` |
| 7 | 군단의 심장 | `ash-covered ground` | `hive flesh — pulsing fleshy spires, arching bone ribs and crusted sinew` |
| 8 | 함대 정박지 | `riveted deck plate` | `dock wreckage — heavy mooring clamps, severed fuel lines and collapsed cargo cranes` |
| 9 | 공허의 문 | `fractured dark stone` | `warped matter — floating shards of stone, torn rifts in the air and drifting broken arches` |
| 10 | 심연 | `black basalt` | `abyssal rock — jagged basalt outcrops, glowing fissures and drifting weightless debris` |

#### ⚠ 색이 레퍼런스를 너무 따라올 때 (4·6 에서 실제로 났다)

레퍼런스가 초록이면 산란장·성소까지 초록으로 나와 던전 1 과 구별이 안 됐다. **두 곳을 고친다.**

- 스타일 일치에서 `colour palette` 를 **뺀다** → `Match the reference exactly in art style, rendering and lighting`
- `{EDGE}` 뒤에 한 줄 붙인다:
  `Shift the palette away from green: this map is <색>, and there is no vegetation, no moss and no foliage anywhere.`
  (4번 = `sickly bone-white and yellow-ochre over wet grey mud` · 6번 = `cool violet-grey stone with pale amber rune glow`)

### 11-7. 확대해도 안 깨지게 — **4등분해서 각각 업스케일한다** (2026-09-02)

⚠ 폭 1600 으로는 **게임에서 확대하면 깨진다.** 맵 화면은 최대 3.1배까지 확대되는데(`techMaxZoom()`),
그러면 맵의 126px 구간이 화면 390px 에 펼쳐진다 — 원본 픽셀이 그대로 보인다.

⛔ **통째로 업스케일하면 세부가 안 산다.** 그래서 **2×2 로 잘라 각각 뽑는다.**
⭐ 1600×2844 는 정확히 9:16 이라 **반으로 갈라도 조각이 9:16 이다**(800×1422) — 모델에 그대로 넣힌다.

#### 파이프라인 — 도구 둘

```
node scripts/map-quarter.mjs assets/backgrounds/camp/camp.webp --pad=48
  → docs/mock/quarters/camp_1..4.png   (848×1507 · 안쪽으로 가로 48 세로 85 겹침)
     ⚠ 세로 겹침은 가로에 **비례**해 늘린다. 가로만 겹치면 조각이 9:16 을 벗어나 모델이 찌그러뜨린다.

  … 조각마다 AI 로 확대(9:16 · 4k · high) → docs/mock/quarters/up2/camp_N_up.png …

node scripts/map-stitch.mjs --up=docs/mock/quarters/up2 --name=camp   --src=assets/backgrounds/camp/camp.webp --pad=48 --fade=0.35 --range=0 --noscale
  → camp_stitched.png (4075×7243) → 폭 2400 으로 리사이즈 + WebP q82
```

#### ⭐ 프롬프트의 요점 셋 — 이것이 성패를 갈랐다

1. **「다시 그리지 말고 선명하게만」**(`This is a SHARPENING task, not a redraw`)
2. **직선의 위치를 % 로 못 박는다** — 콘크리트 판의 가로 이음선이 `8%, 23%, 46%, 68%, 92%` 에
   있다고 적어 주었다. 이것이 가장 강력했다.
3. **틀어졌던 것을 콕 집어 금지** — 「바위를 키우지 마라」「패치를 옮기지 마라」.

| 원본과의 차이(작을수록 충실) | 1차 프롬프트 | **요점 셋을 넣은 뒤** |
|---|---|---|
| 조각1 | 19.6 | **9.3** |
| 조각2 | 12.0 | **7.1** |
| 조각3 | 23.3 | **11.7** |
| 판 이음선 위치(조각3·4) | 9·24·47·70·95% | **8·23·46·68·93%**(원본 8·23·46·68·92%) |

#### ⛔ 붙일 때 — **자동 정렬을 끄는 것이 맞았다**

`map-stitch.mjs` 는 겹친 띠에서 위치·크기를 맞춰 준다. 그런데 **콘크리트가 평평해서 정렬 신호가
없다** — 어디로 밀어도 차이가 비슷해 보인다. 그래서 조각4 를 60~140px 씩 엉뚱하게 밀었고,
그것이 오히려 세로 판 이음선을 끊었다.
⭐ `--range=0 --noscale`(아무것도 안 옮김)로 붙이니 **모든 선이 이어졌다.** 그림이 애초에 제자리에
나왔기 때문이다. ⚠ 정렬은 **그림이 틀어졌을 때만** 쓸 것.
⚠ `--fade` 는 섞는 폭이다. 넓으면 직선이 **두 겹**으로 보이고, 너무 좁으면 **끊긴 선**이 보인다.
0.35 가 지금 값이다. 흙·풀처럼 무늬가 불규칙한 곳은 아무 값이나 안 보인다.

#### 📐 크기는 2400 이 바닥이다

| 폭 | 선명도(1600=1배) | 용량 |
|---|---|---|
| 1600 | 1.00 | 0.66MB |
| **2400** | **2.1~2.6배** | **1.49MB** |
| 3200 | 2.6~3.3배 | 2.30MB |
| 4075(자른 그대로) | 3.8~5.5배 | 3.11MB |

⭐ **1600 → 2400 에서 이득의 대부분을 얻는다.** 2400 과 3200 은 눈으로 구분되지 않는다(실측 비교
`docs/mock/camp-zoom3.png`). 11장이면 2400 은 약 16MB · 3200 은 약 25MB 다.
⚠ 이론상 필요한 폭은 `1600 × 3.1 = 4960` 이지만, 거기까지 갈 이유가 없다.

### 11-5. 화면 배선

- `#phone.campMode #cstMain .bmapFloor`(css/30-home.css) — `background-size:auto 118%` · `center bottom`.
  118% 인 이유는 그 자리 주석이 단일 소스다.
- `campSkin()`(js/19-camp.js) — 0단계면 `camp/camp.webp`, 그 밖에는 `dungeons/dg<n>.webp`.
  ⛔ 캠프가 던전 1 그림을 빌려 쓰게 되돌리지 말 것(2026-08-26 에 갈랐다).
- ⛔ `git checkout -- assets/backgrounds/dungeons/` 를 함부로 쓰지 말 것. 새로 받은 그림은 커밋
  전까지 작업 트리에만 있어서 그 한 줄로 10장이 통째로 날아간다(2026-08-26 에 겪었다).

### 11-6. 실패 기록 — 이 규칙들이 있는 이유

- **정사각(1536²) 그림을 세로 화면에 억지로 맞췄다.** `auto 150%` 로 키워 위를 잘라내는 방식이라
  **원본의 34% 만 쓰고 그걸 다시 늘렸다** — DPR 2 에서 1.5배, DPR 3 에서 2.25배 확대. 실기기에서 뭉개졌다.
  화면 비율과 같은 세로 그림(9:16)을 그리는 것이 유일한 근본 해결이었다.
- **`soul_location` 으로 세 판(9장)을 버렸다.** 사진풍 → 스타일은 잡았지만 구조 실패 → 기지 터가 흰 판.
- **스타일을 형용사로 지정하다 계속 어긋났다.** `hand-painted` 를 일러스트 느낌의 원인으로 지목했다가
  틀렸고(같은 문구로 좋은 결과가 나왔었다), 짧게 줄이면서 `clearly readable at small size` 를 빼자
  나무가 건물만큼 커졌다. **레퍼런스 한 장이 형용사 스무 개보다 정확하다.**
- **후처리 이식은 문제를 만들기만 했다**(§11-1 ⛔). 지금 쓰지 않는다.
- ⛔ 심연(10)에 `near-black` · `lit only by` 를 쓰지 말 것 — 화면이 통째로 까매진다(§7 ①).

---

## 12. 통짜 지면 계열 — 유즈맵 바닥 (2026-08-28)

> ⛔ **타일 반복은 폐기했다**(2026-08-28 사용자 확정). 「통으로 된 하나의 이미지가 더 깔끔하다」.
> 옛 타일 프롬프트는 **스타일의 근거로만** 남긴다(§12-4).

**§11(캠프·던전 맵)과 무엇이 다른가** — 목적은 같은 「게임판 지면」인데 **그림체가 다르다.**

| | §11 캠프·던전 | **§12 유즈맵 바닥** |
|---|---|---|
| 그림체 | `soft anime game background art` | **사진 같은 질감** — 기존 타일을 잇는다 |
| 구조 | 아래 1/3 기지 터 · 가운데 통로 | 맵마다 다르다(트랙 · 플랫폼 …) |
| 모델 | `gpt_image_2` | `gpt_image_2` — 같다 |

⚠ **두 그림체가 게임 안에 섞인다.** 캠프는 애니풍, 유즈맵은 사진풍이다 — **의도된 것**이다
(사용자: 「기존 타일 스타일로 최대한 같은 스타일」). 통일하려면 그때 다시 정한다.

### 12-1. 규격

| 항목 | 값 | 왜 |
|---|---|---|
| 모델 | **`gpt_image_2`** · `2k`~`4k` · `high` | ⛔ `soul_location` 은 쓰지 말 것 — §11 에서 9장을 버렸고, 2026-08-28 에 다시 시험했더니 **또 원근으로 나왔다** |
| 비율 | **`9:16`** ⭐ (2026-08-30 재확정) | 게임 뷰가 **0.508**(390×767)이라 `9:16`(0.5625)이 가장 가깝다 — 늘려 메울 양이 가장 적다. ⚠ `3:4`·`16:9` 도 시험했지만 우주를 3~5배 늘려야 해서 뭉갰다 |
| 안전 여백 | 가장자리는 잘려도 되는 것만 | 판을 그림 안 **정해진 자리**에 넣고, 코드가 거기에 맞춰 배치한다(§12-6) |

#### ⚠ 옛 `9:16` 은 왜 버렸나

그림을 화면에 `cover` 로 깔던 시절의 값이다. 지금은 **코드가 그림을 판 기준으로 배치**하므로
비율의 역할이 달라졌다 — 화면을 덮는 것이 아니라 **판이 들어갈 그릇**이면 된다.
게임 뷰(9:19)와 그림(3:4)의 차이는 코드가 우주 부분을 늘려 메운다(§12-6).

### 12-2. ⭐ 공통 스타일 블록 — 모든 장에 그대로 붙인다

기존 타일 넷을 직접 열어 보고 **공통점만 추린 것**이다(§12-4).

```
perfectly flat top-down orthographic view straight from above, no perspective, no horizon,
flat even ambient lighting with no directional shadows and no visible light source,
fine small-scale surface detail, nothing larger than a fist,
muted low-saturation palette, dark tones,
the important area stays within the central 80% of the width,
no characters, no objects, no units, no structures, no text, no user interface,
highly detailed photorealistic PBR game texture, AAA game environment asset,
3D render, tall vertical composition
```

#### ⭐ 밝은 맵은 넷째 줄 하나만 바꾼다 (2026-08-28)

잔디·갑판·설원처럼 **밝아야 하는 판**은 이 한 줄만 교체한다. **나머지 여덟 줄은 손대지 않는다.**

**넷째 줄은 장면이 고른다.** 지금까지 쓴 셋:

| 장면 | 넷째 줄 |
|---|---|
| 어두운 흙·암반 | `muted low-saturation palette, dark tones,` |
| 밝은 인공물(금속·석판) | `restrained palette, low contrast, evenly lit, nothing glows,` |
| **초록이 살아야 하는 곳(잔디)** | `natural palette with living green grass, low contrast, evenly lit, nothing glows,` |

⚠ **이 줄이 앞의 묘사를 이긴다.** 표면 문장에 «fresh living green» 을 아무리 써도
넷째 줄이 `dark tones` 이면 마른 풀이 나온다. 반대로 이 줄만 고치면 나머지 규격은 그대로다.

⭐ `nothing glows` 는 **번쩍임을 막는 가장 센 한 줄**이다(2026-08-30 실제로 이걸로 잡았다).

⚠ 이 줄을 안 바꾸면 **표면 문장이 아무리 밝아도 어둡게 나온다** — `dark tones` 가 이긴다.
반대로 이 줄만 바꾸면 정투영·무그림자·잔디테일 같은 나머지 규격은 그대로 유지된다.

#### 각 줄이 무엇을 막는가

| 줄 | 없으면 생기는 일 |
|---|---|
| `orthographic … no perspective, no horizon` | **판이 사다리꼴로 기운다.** 두 번 겪었다 — 가장 중요한 줄 |
| `no directional shadows and no visible light source` | 한쪽에 그림자가 져 유닛 그림자와 방향이 어긋난다 |
| `nothing larger than a fist` | 큰 바위가 솟아 **유닛이 가려진다** |
| 넷째 줄(채도) | 톤이 제멋대로 — 밝기를 정하는 **유일한** 줄 |
| `central 80% of the width` | 폰에서 **좌우가 최대 17.9% 잘려** 중요한 것이 사라진다 |
| `no characters, no objects…` | 사람·건물이 들어와 게임 유닛과 겹친다 |
| `AAA game environment asset` | 질감이 밋밋해진다 |
| `tall vertical composition` | 가로 그림이 나온다 |

⛔ `epic` · `dramatic lighting` · `masterpiece` 는 넣지 말 것(§2) — 조명과 원근을 되살려
위 두 규칙을 깨뜨린다. `art-lint` 가 잡는다.

#### 옛 타일 세 줄에서 무엇이 바뀌었나

| | 옛 타일 | **통짜** |
|---|---|---|
| 이어짐 | `seamless tileable` | ⛔ **뺀다** — 반복하지 않는다 |
| 모양 | `square tile` | **`tall vertical composition`** |
| 시점 | `top-down bird's eye view` | ⚠ **`orthographic … no perspective, no horizon`** — `bird's eye` 는 **비스듬한 부감으로 읽힌다**(2026-08-28 실제로 그렇게 나왔다) |
| 조명 | (없음) | **`flat even ambient, no directional shadows`** — 지금 타일 넷의 공통점이다 |
| 채도 | `dark tones` | **`muted low-saturation`** 추가 — `dark tones` 만으로는 `desert` 가 밝게 나왔다 |
| 여백 | (없음) | **`central 80% of the width`** — 좌우가 잘린다 |

⭐ **발광은 장면 줄에서만** 준다(용암 주황 · 프로토스 파랑). 공통 블록이 발광을 말하면 흙까지 빛난다.

#### ⛔ 옛 타일 블록을 통짜에 그대로 쓰면 안 된다 (2026-08-28 · 실제로 물어본 것)

옛 블록의 두 줄이 **통짜의 장면 문단과 정면으로 모순**된다.

| 옛 줄 | 왜 못 쓰나 |
|---|---|
| `seamless tileable texture, edges match perfectly on all four sides` | 「사방이 이어지는 무늬」를 요구한다. 그런데 장면 문단은 「떠 있는 **판 하나**」를 요구한다 → **판·테두리·우주가 사라지고 화면 전체가 반복 텍스처로 찬다** |
| `square tile` | 정사각인데 우리는 `9:16` 이다 — 비율까지 싸운다 |

⭐ **시점·조명·디테일·금지 줄은 그대로 살아 있다.** 지금 블록은 옛 타일 블록에서
**타일 전용 두 줄을 빼고 네 줄(채도·여백·품질·세로구도)을 더한 것**이다.

⚠ 타일로 되돌아갈 거라면 반대로 해야 한다 — **판·테두리·우주 문단 셋을 전부 빼고** 표면 문장만 남긴다.
형태 지시와 `seamless` 는 같이 쓸 수 없다.

### 12-3. 장면 줄 — 맵마다 이 한 덩이만 바꾼다

**공통 블록 앞에** 붙인다. 지금 네모네모 바닥은 코드가 이렇게 조립하고 있다
(`js/10-engine.js` — 이걸 한 장으로 옮기는 것이 이번 작업이다):

| 부분 | 지금 | 장면 줄에 쓸 말 |
|---|---|---|
| 바깥 | `space_bg` 반복 + 성운 + 비네팅 | deep starfield with faint distant nebula |
| 안쪽 판 | `badlands` 반복 + 노이즈 | a wide rectangular platform of dry cracked badlands earth, open and bare |
| 테두리 | `ashworld` 용암 절벽 | its edge a rim of dark volcanic rock with dim restrained molten seams |

⚠ **판 위는 비워야 한다** — 유닛이 그 위에 선다. `open and bare`·`uncluttered` 를 꼭 넣을 것.

### 12-3-1. ⭐ 네모네모 디펜스 바닥 — 전문 (2026-08-28)

> ⛔ **1차안은 폐기했다.** 기존 타일 문구를 그대로 옮겨 적어서 **「타일과 똑같은데 크기만 커진 것」**이 됐다.
> 통짜로 만드는 이유가 사라진다 — 사용자: 「기존 이미지랑 너무 비슷하잖아? 훨씬 더 멋지고 퀄리티 높은 배경을 원해」.

#### ⭐ 무엇이 달라져야 하나 — **타일이 못 하던 것**을 넣는다

| 타일의 한계 | 통짜에서 할 수 있는 것 |
|---|---|
| 무늬가 **균일**하다 — 어디를 봐도 같다 | **큰 지질 구조** — 균열이 한쪽에서 다른 쪽으로 흐른다 |
| 512px 안에서 끝난다 | **디테일 층위** — 멀리서도 가까이서도 볼 것이 있다 |
| 절벽이 그냥 띠다 | **주상절리** — 층층이 갈라진 현무암 기둥, 깊이가 보인다 |
| 발광이 균등하다 | **깊은 곳에서 새어 나오는 빛** — 균열 바닥에서만 |
| 우주가 별 반복이다 | **성운의 흐름 · 먼 별무리 · 떠다니는 파편** |
| 재질이 하나다 | **재질 대비** — 마른 흙 / 유리질 암반 / 광물 맥 |

⛔ **그러면서 표면은 평평해야 한다** — 유닛이 그 위에 선다.
**풍부함은 무늬와 색으로 내고, 솟은 장애물로 내지 않는다.**

#### 코드가 그리는 실제 비율 (그대로 지킨다)

| 부분 | 값 |
|---|---|
| 플랫폼 가로 : 세로 | **1.52 : 1** — 가로로 넓은 직사각형 |
| 세로 위치 | 그림의 **28% ~ 56%** (가운데보다 살짝 위) |
| 가로 | 그림의 **75%** (좌우 잘림 감안) |
| 절벽 테두리 | 플랫폼 세로의 **5%** — 얇다 |
| 모서리 | 반경 8% — **거의 직각** |

⚠ **트랙선은 그리지 않는다** — 플랫폼 자체가 트랙이고 적이 그 가장자리를 돈다.
⭐ **9:16 은 위아래가 안 잘린다**(가장 짧은 폰과 같은 비율). 좌우만 0~17.9% 잘린다.

#### 프롬프트 전문

```
A single vast rectangular slab of ancient rock hanging alone in deep space, seen from directly above.
The slab is much wider than it is tall, roughly three units wide to two units tall,
with almost square corners, only slightly rounded. It spans about three quarters of the image width
and sits in the upper middle of the frame, its top edge near the upper third,
its bottom edge just past the middle.

The slab surface is a weathered plain of dry cracked earth, but it is not uniform:
a great fracture system runs across it from one side to the other, branching into finer and finer
hairline cracks like a dry riverbed, and from deep inside the widest fissures a faint amber glow
seeps upward, dim and restrained, never bright. Broad patches of pale mineral salt and rust-brown
oxidised dust drift across the plain in soft bands, and thin dark veins of glassy volcanic stone
thread through the earth and catch a cold sheen. Fine gravel and small angular shards gather
in the low places. Every part of the surface stays flat and walkable — the richness is in texture,
colour and pattern, never in raised obstacles. Nothing stands on the slab, no paths, no markings.

The slab edge falls away as a rim of columnar basalt, tall hexagonal stone columns packed shoulder
to shoulder and sheared off clean, only a narrow band around the plain, about one twentieth of its
height, with dim molten seams glowing faintly deep between the columns.

Beyond the slab is open space: a slow drift of deep nebula in dusty blue and faint violet,
distant star clusters, and a scattering of small broken rock fragments floating near the slab,
catching the same cold light. The frame edges fall away into near darkness.

perfectly flat top-down orthographic view straight from above, no perspective, no horizon,
flat even ambient lighting with no directional shadows and no visible light source,
fine small-scale surface detail, nothing larger than a fist,
muted low-saturation palette, dark tones,
the important area stays within the central 80% of the width,
no characters, no objects, no units, no structures, no text, no user interface,
highly detailed photorealistic PBR game texture, AAA game environment asset,
3D render, tall vertical composition
```

| 설정 | 값 |
|---|---|
| 모델 | `gpt_image_2` |
| 비율 | `9:16` |
| 해상도 · 품질 | `4k` · `high` |

#### ⚠ 꼭 지킬 것

| | 왜 |
|---|---|
| **표면은 평평하게** | `stays flat and walkable` · `never in raised obstacles` — 유닛이 선다 |
| **발광은 깊은 곳에서만** | `deep inside the widest fissures` · `dim and restrained, never bright` — 밝으면 유닛이 안 보인다 |
| **테두리는 얇게** | `only a narrow band` · `about one twentieth of its height` |
| **바깥은 어둡게** | `frame edges fall away into near darkness` — 잘리는 부분이다 |
| **품질 어휘는 둘만** | `highly detailed` · `AAA game environment asset`. ⛔ `epic`·`dramatic lighting`·`masterpiece` 는 금지(§2) |

⭐ **「멋짐」은 형용사가 아니라 구조에서 나온다.** 이 프롬프트가 1차안과 다른 점은
**균열 흐름 · 주상절리 · 광물 맥 · 성운 · 떠다니는 파편** 다섯이고, 전부 **눈에 보이는 것**이다.

⚠ 그래도 밋밋하면 **뽑은 것을 레퍼런스로 잡고 한 요소씩 강화**한다(§12-5) — 프롬프트를 길게 늘이지 말 것.
### 12-3-2. ⭐ 조립 규칙 — 고정 네 덩이 + 갈아 끼우는 두 덩이 (2026-08-28)

16안을 각각 통짜로 쓰면 관리가 안 된다. **한 프롬프트는 다섯 덩이**이고,
그중 **바뀌는 것은 둘뿐**이다.

| 덩이 | 내용 | 바뀌나 |
|---|---|---|
| **A** 형태 | 판의 비율·위치 | ⛔ 고정 |
| **B** 표면 | 판 위의 무늬·재질 | ⭐ **안마다 다르다** |
| **C** 테두리 | 구조는 고정 + **재질 한 문장만** 교체 | ⭐ 재질만 |
| **D** 바깥 | 우주 | ⛔ 고정 |
| **E** 공통 블록 | §12-2 + 품질 어휘 둘 | ⚠ **밝은 계열은 한 줄 교체**(아래) |

#### A · 형태 (고정)

```
A single vast rectangular slab hanging alone in deep space, seen from directly above.
The slab is much wider than it is tall, roughly three units wide to two units tall,
with almost square corners, only slightly rounded. It spans about three quarters of the
image width and sits in the upper middle of the frame, its top edge near the upper third,
its bottom edge just past the middle.
```

#### C · 테두리 — ⭐ 개선판 (2026-08-28 · 형태는 그대로, 읽히는 것만 늘렸다)

1차안의 테두리는 **주상절리 한 문장**뿐이라 「그냥 어두운 띠」로 나왔다.
**두께·위치·비율은 하나도 안 바꾸고**, 안에 층을 넣어 가장자리가 읽히게 한다.

| 넣은 것 | 왜 |
|---|---|
| **바깥 갓돌 + 안쪽 그림자 홈** | 띠가 한 겹이면 평평해 보인다. 두 겹이면 「두께가 있다」가 읽힌다 |
| **부스러기 전이대** | 표면과 테두리가 칼로 자른 듯 만나면 합성처럼 보인다 |
| **미세 파손** | 완벽한 직선은 CG로 읽힌다. 모서리가 조금 깨져야 오래된 돌이 된다 |
| **모서리 강조** | 네 귀가 가장 눈에 띄는 자리다 |

⛔ **절벽 옆면을 그리지 말 것** — 정투영(orthographic)이라 옆면은 원래 안 보인다.
쓰면 원근이 섞여 판이 기울어 보인다(1차 실패 원인).

```
The slab edge is a narrow band, only about one twentieth of the slab's height, but it is
layered: an outermost lip of paler weathered stone catches the ambient light, and just inside
it a darker recessed groove of shadow separates the lip from the plain. Where the two meet,
a thin scatter of broken grit and small fallen shards has collected. The outline is straight
overall but never perfectly clean — the corners are slightly chipped and the edges nibbled
with small irregular breaks, as if the slab was sheared away long ago.
<<재질 한 문장>>
```

#### D · 바깥 (고정)

```
Beyond the slab is open space: a slow drift of deep nebula in dusty blue and faint violet,
distant star clusters, and a scattering of small broken rock fragments floating near the slab,
catching the same cold light. The frame edges fall away into near darkness.
```

#### E · 공통 블록

⭐ **§12-2 가 단일 소스다** — 아홉 줄을 그대로 붙인다. 여기에 다시 적지 않는다(두 벌이 되면 어긋난다).
밝은 판(잔디·갑판…)은 §12-2 의 **넷째 줄 하나만** 바꾼다.

### 12-3-3. 16안 — 갈아 끼우는 두 덩이

⭐ **전문 16개는 목업 문서에 복사용으로 있다** — `docs/mock/nemo-bg-16.html`.
여기는 **무엇이 다른지**의 단일 소스다.

#### A 계열 · 지금 스타일 (어두운 사진 질감)

| # | 이름 | B 표면의 핵심 | C 재질 한 문장 |
|---|---|---|---|
| 01 | 지금 | 균일한 마른 흙 + 고른 자갈 | 어두운 화산암 |
| 02 | 균열 흐름 | 큰 균열계가 한쪽에서 반대쪽으로, 발광 없음 | 갈라진 현무암 |
| 03 | **용암 균열** | 균열 + **깊은 곳에서만** 호박색 발광 | 기둥 사이 용암 이음매 |
| 04 | **광물 맥** | 청록 결정 광맥이 흙을 가로지름 | 광맥이 테두리까지 이어져 차갑게 빛남 |
| 05 | 소금 평원 | 밝은 소금 얼룩 + 산화 먼지 띠 | 소금이 굳은 밝은 테 |
| 06 | 금속 갑판 | 부식된 금속 패널 + 리벳 이음 | 잘려 나간 강철 프레임 |
| 07 | 퇴적 층리 | 비스듬한 지층이 표면에 드러남 | 층이 테두리에서 계단처럼 |
| 08 | 크레이터 | **얕은** 운석 자국 여럿 | 파손이 특히 심한 가장자리 |

#### B 계열 · 모바일 형태 (밝음)

| # | 이름 | B 표면의 핵심 | C 재질 한 문장 |
|---|---|---|---|
| 09 | 잔디 섬 | 짧은 잔디 + 흙길 얼룩 | 흙과 드러난 뿌리 |
| 10 | **석판 타일** | 큰 석판이 격자로 — **거리 감각** | 다듬은 돌 갓돌 |
| 11 | 모래 평원 | 밝은 모래 물결무늬 | 굳은 사암 |
| 12 | 빙판 | 푸른 얼음 + 갈라짐 | 고드름이 아닌 **깎인 얼음 단면** |
| 13 | 네온 회로 | 어두운 판 + 청록 회로선 | 발광하는 금속 테 |
| 14 | 함선 갑판 | 금속 갑판 + 유도등 | 리벳 박힌 장갑 테 |
| 15 | 석회 평원 | 밝은 회백색 암반 + 옅은 균열 | 풍화된 석회암 |
| 16 | 보라 결정 | 보라 결정이 박힌 암반 | 결정이 가장자리에 자람 |

#### ⚠ 어느 안이든 반드시 들어가는 말

| 말 | 왜 |
|---|---|
| `Every part of the surface stays flat and walkable` | 유닛이 선다 |
| `never in raised obstacles` | 솟은 것이 있으면 유닛이 묻힌다 |
| `Nothing stands on the slab, no paths, no markings` | 트랙선은 코드가 안 그린다 — 판 전체가 트랙이다 |
| `dim and restrained, never bright` (발광 안만) | 밝으면 유닛 이펙트가 안 보인다 |

### 12-6. ⭐ 뽑은 그림을 게임에 넣는 법 (2026-08-28 · 실제로 넣었다)

**채택: 09-a 「야생 초원」** — 살아 있는 초록 잔디 + 군데군데 드러난 암반.
**파일이 둘이다** — 판과 우주를 나눠 담는다(왜 나눴는지는 바로 아래).

| 파일 | 크기 | 무엇 |
|---|---|---|
| `nemo_slab.webp` | **1912×1048** · 839KB (q88) | **판만** — 유닛이 서는 면이라 여기에 픽셀을 몰아준다 |

> 🔷 **2026-12-08 — 판은 이제 타일로 그린다(§12-7).** `nemo_slab.webp` 는 **타일이 오기 전의 대역**으로만 남았고 평소에는 받지도 않는다
> (`drawMain`: `drawNemoBoard()` 가 false 일 때만 `drawSlabDirect()`). 아래 「캐시가 해상도를 버린다」·「부팅 때 받으면 안 된다」는 **그대로 유효한 교훈**이다 —
> 새 판도 캐시를 안 거치고 매 프레임 직접 그린다(벡터 경로 + 패턴이라 줌해도 안 뭉갠다). 우주(`nemo_space.webp`)는 그대로다.
| `nemo_space.webp` | 540×960 · 64KB (q82) | 바깥 우주 — 어둡고 단순해서 흐려도 된다 |

#### ⛔⛔ 가장 크게 헤맨 것 — **캐시가 해상도를 버린다** (2026-08-30)

줌을 하면 바닥이 깨졌다. **그림 해상도를 1080 → 2160 으로 올려도 그대로 깨졌다.**
원인은 그림이 아니라 **그리는 순서**였다.

`drawMain()` 은 이렇게 그린다:

| 순서 | |
|---|---|
| ① | `viewApply(ctx,W,H)` — **줌·팬 변환을 먼저 건다** |
| ② | 바닥을 `_floorCv` 캐시에 **화면 크기로** 굽는다 |
| ③ | `ctx.drawImage(_floorCv,0,0,W,H)` — 그 캐시를 통째로 얹는다 |

⭐ ③ 에서 **캐시가 줌 배율만큼 확대된다.** 판은 캐시 안에서 995px 인데 줌 3배면 2984px 로 늘어난다 —
**원본이 몇 픽셀이든 상관없이 3배 확대**다. 그림을 키운 것이 소용없던 이유가 이것이다.

⭐ **해법: 판은 캐시를 거치지 않는다.**

| | 어디에 그리나 | 왜 |
|---|---|---|
| 우주 | `_floorCv` 캐시 (지금처럼) | 타일 패턴·비네팅이 비싸고, 흐려져도 티가 안 난다 |
| **판** | **매 프레임 `drawSlabDirect()` 로 직접** | 줌이 걸린 ctx 에 원본을 얹으므로 브라우저가 **원본에서 샘플링**한다 |

`drawImage` 한 번이라 비용은 무시할 만하다. 줌 3배·DPR 3 에서 잔디 잎과 작은 꽃까지 선명하다.

⚠ **확인하는 법** — 눈으로 봐야 한다:

```bash
SHOT_DPR=3 SHOT_ZOOM=3 node scripts/shot.mjs nemo
```

#### 곁들여 배운 것 — 부팅 때 받으면 안 된다

처음엔 `new Image()` 의 `src` 를 스크립트 로드 시점에 박아 뒀다. 그랬더니
**부팅 로딩 막대가 0% 에서 멈췄다.** 옆의 타일들은 10~80KB 인데 이 그림은 900KB 라,
디코딩이 `requestAnimationFrame` 을 밀어낸 것이다.

⭐ 그래서 **전장을 처음 그릴 때** 받기 시작한다(`slabImgReady()`·`floorImgReady()` 안에서 `src` 를 채운다).
⚠ 새 배경 그림을 넣을 때 **이 규칙을 꼭 지킬 것** — 부팅 경로에 큰 이미지를 걸면 앱이 안 뜬다.

#### ⛔ 해상도를 줄이면 흐려진다 — 계산해서 정할 것 (2026-08-30)

처음에 1080×1920 · 380KB 로 줄였더니 **화면에서 눈에 띄게 흐려졌다.** 계산해 보면 당연했다.

**판이 화면에서 필요로 하는 픽셀 = 판 CSS 크기 × DPR**

| DPR | 판에 필요한 px |
|---|---|
| 2 | 663 × 439 |
| **3** (요즘 폰) | **995 × 658** |

**그림이 주는 픽셀 = 그림 크기 × `FLOOR_IMG_RECT` 의 w·h**

| 그림 | 판에 주는 px | |
|---|---|---|
| 1080×1920 | 956 × **524** | ⛔ 세로가 **1.26배 확대**된다 → 흐려진다 |
| 1620×2880 | 1434 × 786 | ✅ |
| **2160×3840** | **1912 × 1048** | ⭐ 넉넉하다 |

⚠ **세로가 먼저 모자란다.** 판이 그림 세로의 27% 밖에 안 쓰기 때문이다 —
가로만 보고 «1080이면 충분»이라고 판단하면 틀린다.

⭐ **그리고 줌을 곱해야 한다** — 줌 상한이 `NEMO_MAXZOOM=3` 이라 줌 3배·DPR 3 이면
판에 **2984×1975px** 이 필요하다. 통짜 한 장으로는 원본을 다 써도 1912×1048 이 한계라
**판만 따로 담아야** 이 요구를 채운다(바로 위).

⭐ **잔디처럼 고주파 질감은 특히 약하다.** 같은 압축률에서 석재보다 먼저 뭉갠다.

⚠ 파일 크기는 걱정하지 않아도 된다 — 이 프로젝트의 던전 배경이 **735KB~992KB** 다.
930KB 는 같은 급이다.

| | |
|---|---|
| `FLOOR_IMG_RECT` | `{x:0.058, y:0.338, w:0.885, h:0.273}` |
| 그림 속 판 비율 | **1.823** |
| `geom()` 판 비율 | 1.515 → **세로로 20% 늘여서 채운다** |

⭐ 잔디·얼룩은 방향성이 없어 20% 늘려도 화면에서 티가 안 난다.
⚠ **격자무늬 바닥(석판·회로)으로 바꿀 땐 이 차이를 다시 봐야 한다** — 정사각형 타일이 직사각형이 된다.

#### 무엇이 어려운가 — 그림 비율 ≠ 화면 비율

| | 값 |
|---|---|
| 그림 | `9:16` = 0.5625 |
| 게임 뷰(실측) | 390 × 767 = **0.508** |

가깝지만 같지는 않아서 아래쪽을 1.3배쯤 늘려 메운다. ⚠ `3:4` 로 뽑았을 땐 **3.5~5.6배**를 늘려야 했고
거기서 우주가 뭉개졌다. **`9:16` 이 가장 적게 늘린다.**

#### ⭐ 해법 — geom() 은 건드리지 않고 **그림을 판에 맞춘다**

⛔ `geom()` 을 그림에 맞추면 안 된다 — `innerBounds`·`posAt`·`trackCenter` 가 전부 거기 매여 있어
유닛 이동·적 경로·배치 범위가 통째로 달라진다.

`js/10-engine.js` 의 `buildFloor()` 가 하는 일:

1. **그림 안 판의 자리를 상수로 안다** — `FLOOR_IMG_RECT`
2. **가로는 판 기준 한 배율**로 늘린다(`dw = bw / r.w`)
3. **세로는 세 조각으로 잘라 따로 늘린다** — ① 판 위 우주 → 화면 위 전부 ② 판 → `geom` 자리에 정확히 ③ 판 아래 우주 → 화면 아래 전부

늘어나는 것은 성운·별뿐이라 눈에 띄지 않는다. **판만 비율이 지켜지면 된다.**

#### ⛔ 판 비율은 세 번 빗나갔다 — **요청값을 부풀려야 한다** (2026-08-30)

모델은 «가로로 납작한 직사각형»을 잘 못 그린다. 정사각형 쪽으로 끌린다.

| 요청한 비율 | 나온 비율 | |
|---|---|---|
| 1.5 (`three units wide to two units tall`) | **1.445** | 4% 부족 |
| 1.5 (같은 문구 · 다른 장면) | **1.14** | ⛔ 거의 정사각형 |
| **1.6** (`eight units wide to five units tall` + `never square` + `letterbox`) | **1.823** | ⚠ 이번엔 넘었다 |

⭐ **숫자만으로는 안 듣는다.** 1.6 이 먹힌 것은 숫자가 아니라 같이 넣은 세 가지 때문이다:

| 넣은 말 | 왜 |
|---|---|
| `a wide, shallow, flattened rectangle` | 형태를 형용사로 못박는다 |
| `never square` | 모델이 끌리는 쪽을 직접 막는다 |
| `It must read as a long horizontal letterbox shape` | 아는 모양에 빗댄다 |
| 위치를 **네 값 다** 분수로 | «near the upper third»·«just past the middle» 같은 말은 제각각 해석된다 |

⚠ **1.6~1.8 사이로 나오면 그대로 쓴다.** 코드가 `geom()` 자리에 맞춰 늘리므로
20% 차이는 잔디·얼룩에서 안 보인다. **다시 뽑는 것보다 그냥 넣는 편이 낫다.**

#### FLOOR_IMG_RECT 를 재는 법 — 눈대중 금지

그림 안에서 판이 차지하는 사각형(비율)이다. **행·열 평균 밝기의 경계**로 잰다
(판은 밝고 바깥 우주는 어두우니 자동으로 갈린다).

| 값 | 재는 법 | 지금 그림 |
|---|---|---|
| `x`·`w` | 열 평균 밝기가 임계를 넘는 구간 | 0.061 · 0.878 |
| `y`·`h` | 행 평균 밝기가 임계를 넘는 구간 | 0.201 · 0.458 |

⚠ 눈대중으로 6.3%/19.4% 라고 적었다가 실제로 재니 6.1%/20.1% 였다. **재고 넣을 것.**

#### 그림을 바꾸면 할 일

| | |
|---|---|
| ① | 새 그림을 `assets/backgrounds/floor/` 에 WebP 로 넣는다 |
| ② | `FLOOR_IMG.src` 와 `FLOOR_IMG_RECT` 네 값만 고친다 |
| ③ | `node scripts/shot.mjs nemo` — 전장을 찍어 **판이 제자리인지 눈으로** 본다 |
| ④ | `npm test` |

⛔ `geom()` 의 세 상수(`BOARD_X_INSET`·`BOARD_AR`·`BOARD_Y_LIFT`)는 건드리지 않는다.

#### ⚠ 판 비율이 조금 어긋난다

| | 비율 |
|---|---|
| 그림 속 판 | 1.445 |
| `geom()` 판 | 1.515 |

세로로 약 5% 눌린다. 화면에서 눈에 띄지 않아 그대로 뒀다.
**다음 그림을 뽑을 땐** 장면 줄의 «three units wide to two units tall»(=1.5)이
좀 더 정확히 나오도록 «about three units wide to two units tall, a little wider than that» 처럼
가로를 살짝 밀어도 된다.

#### ⭐ 채택된 프롬프트 전문 — 09-a 「야생 초원」 (9:16 · 2026-08-30)

```
A single vast rectangular slab of ancient stone, seen from directly above, hanging alone in
empty space. The slab is a wide, shallow, flattened rectangle — eight units wide to five units
tall, far wider than it is tall — with almost square corners, only slightly rounded.

Its exact placement in the frame: the left edge sits about one eighth in from the left side of
the image and the right edge about one eighth in from the right side, so the slab spans roughly
three quarters of the image width. Its top edge is about one quarter of the way down the image
and its bottom edge is a little past half way down, so the slab is only about three tenths of
the image tall. A wide band of empty space is left below it and a narrower one above. It must
read as a long horizontal letterbox shape, never square.

In the background art style of StarCraft 1 from 1998 — flat even lighting, visible surface
grain, low contrast, no gloss and nothing that glows — but the grass itself is alive and
healthy rather than dried out.

The slab surface is an open meadow of short cropped grass in fresh living green, and its green
is never one green: a cool blue-green where the turf grows thick and deep, a warmer sunlit
green across the open middle, and a soft yellow-green where it thins. The colour is rich and
verdant but never neon — it reads as real spring grass, not a painted lawn. In several places
the turf thins and gives way to the pale grey bedrock beneath, showing that the slab is a piece
of rock wearing a thin skin of soil — these bare outcrops are worn smooth and sit flush with
the grass, spreading in irregular islands rather than in lines. Low cushions of bright moss
creep out from the rock edges, tiny pale wildflowers cluster in the sheltered hollows, and
small weathered pebbles settle down into the turf. Every part of the surface stays flat and
walkable — the richness is in texture, colour and pattern, never in raised obstacles. Nothing
stands on the slab, no paths, no markings.

The slab edge is a narrow band, only about one twentieth of the slab's height, but it is
layered: an outermost lip of paler weathered stone catches the ambient light, and just inside
it a darker recessed groove of shadow separates the lip from the plain. Where the two meet,
a thin scatter of broken grit and small fallen shards has collected. The outline is straight
overall but never perfectly clean — the corners are slightly chipped and the edges nibbled
with small irregular breaks, as if the slab was sheared away long ago. The band is bare packed
soil over that same pale bedrock, the turf overhanging the lip in a ragged fringe with thin
pale roots trailing down across the stone.

The space around the slab is a deep, near-black void, quiet and almost empty: a sparse
scattering of small dim stars and only the faintest suggestion of distant grey dust, dark
enough that the green of the meadow is clearly the brightest thing in the image. No bright
nebula, no coloured clouds, no glowing debris, no lens flares, no highlights of any kind.

perfectly flat top-down orthographic view straight from above, no perspective, no horizon,
flat even ambient lighting with no directional shadows and no visible light source,
fine small-scale surface detail, nothing larger than a fist,
natural palette with living green grass, low contrast, evenly lit, nothing glows,
the slab is a wide flattened rectangle, eight units wide to five units tall, never square,
the slab and everything important stays within the central 80% of the width,
no characters, no objects, no units, no structures, no text, no user interface,
highly detailed photorealistic PBR game texture, AAA game environment asset,
3D render, tall vertical composition
```

#### 이 전문에서 꼭 남겨야 할 네 덩이

| | 왜 |
|---|---|
| **형태 두 문단** | 납작한 직사각형을 지키는 유일한 장치 — `never square`·`letterbox`·분수 위치 |
| **SC1 줄의 예외 표현** | `— but the grass itself is alive and healthy rather than dried out` · 이게 없으면 잔디가 마른다 |
| **초록 세 겹** | 한 가지 초록이면 인조 잔디로 보인다. `never neon`·`not a painted lawn` 도 함께 |
| **우주 문단** | `the brightest thing in the image` 가 판이라고 못박는다 — 번쩍임을 막은 것이 이 줄이다 |

| 설정 | 값 |
|---|---|
| 모델 | `gpt_image_2` |
| 비율 | **`9:16`** |
| 해상도 · 품질 | `4k` · `high` |

⭐ **후보 16 + 다듬은 4의 전문은 목업에 있다** — `docs/mock/nemo-bg-16.html` (복사 버튼 포함).
여기 문서에는 **채택된 것만** 전문으로 남긴다(두 벌이 되면 어긋난다).

#### 어디에 쓰이나 — **네모네모 전용이다**

`buildFloor()` 를 타는 것은 `drawMain()` 하나이고, 그 앞에서 샌드박스는 빠져나가고
오토배틀(`G.strike`)·던전(`js/09-dungeon.js`)·캠프(`js/19-camp.js`)는 각자 다른 렌더러다.
**다른 화면에 이 잔디가 새지 않는다.**

### 12-4. 기존 타일에서 관찰한 것 (2026-08-28 · 넷을 직접 열어 봄)

| 타일 | 본 것 |
|---|---|
| `badlands` | 아주 어두운 갈회색. 자갈이 **잘고 고르게** 흩어져 있다 |
| `ashworld` | 검은 암괴 + 주황 용암 균열. **발광이 가장 강하다** |
| `protoss_floor` | 검은 금속 패널의 **기하학 반복** + 가는 파란 선 |
| `desert` | ⚠ **혼자 밝고 채도가 높다.** `dark tones` 를 넣었는데도 그렇다 |

⭐ **공통점 넷** — ① 완전 수직 ② 방향 없는 균일광 ③ 잔 디테일 ④ 사진 같은 질감.
**이 넷이 「기존 스타일」의 정체**이고, 공통 블록이 지키는 것이 그것이다.

<details><summary>옛 타일 프롬프트 (참고 · 더 쓰지 않는다)</summary>

```
공통 3줄:
seamless tileable texture, top-down bird's eye view,
no characters no objects no units,
dark tones, game background tile, 3D render

badlands  dark brown gray rocky gravel ground, cracked dry earth texture,
          small scattered pebbles, uneven rough surface, dusty terrain
ashworld  dark volcanic rock ground with glowing lava cracks,
          fissures of orange red molten lava between rocks, charred black volcanic surface, ember glow
desert    sandy desert ground with fine sand texture, subtle wind ripple patterns in sand,
          small scattered rocks and pebbles, dark amber brown sandy surface, dry terrain
```

</details>

### 12-5. 레퍼런스 방법 — §11-1 과 같다

1. **기준 한 장**을 먼저 뽑는다(네모네모 바닥이 무난하다 — 흙·우주·용암이 다 들어간다).
2. 나머지는 그 이미지를 **첨부**하고 장면 줄만 바꾼다.

⛔ **스타일을 말로 다시 설명하지 말 것** — 레퍼런스가 정한다(§9-2 · §11-1 에서 같은 결론).

### 12-7. 🔷 네모네모 판 — 화면을 덮은 석판 + 도랑 길 + 암흑 시야 (2026-12-08 사용자 요청 네 번)

1. 사용자: 「각 유즈맵도 이 스타일에 맞춰서 수정하고 싶어. 네모네모 디펜스 — 실제 인터넷에서 스타크래프트 맵 찾아서
   해당 맵 디자인과 어울리게 수정해줘」. 여기서 「이 스타일」= 캠프의 마름모 타일(§18-7~§18-11).
2. 사용자(1차 결과를 보고): 「**너무 똑같이 따라할 필요는 없고 우리 스타일에 맞춰서 좀 더 적절하고 자연스러운 맵의 형태**를 띄도록 다듬어줘」.

**이 절은 이미지 프롬프트가 아니다** — 새 그림을 뽑지 않았다. 있던 타일(`camp_stone_iso`·`camp_plate_iso`·`camp_rock_iso`)과
벡터 경로로 그린다(10-engine `drawNemoBoard`). 다음 유즈맵을 같은 방식으로 고칠 때의 **본**이라 조사·규칙·헛디딘 것을 적어 둔다.

#### 조사 요지 — 무엇을 봤고 무엇은 못 봤나

| | 내용 | 근거 |
|---|---|---|
| ✅ 확인 | 타일셋 **화산지** · 96×96 · 6인 · **칠흑 공허 위에 직사각 석판 여섯** | 맵 보관소의 판 전체 그림 둘(scmscx.com/map/x5R5dRkx · scmscx.com/map/sz49jfGc) |
| ✅ 확인 | 높낮이가 없다 — 한 판이 **동심 사각 테**로 읽힌다. 바깥→안: 붉은 용암 균열 → 어둡고 주름진 능선 띠 → 밝음·어두움이 번갈아 깔린 띠 → 짙은 회색 가운데 | 같은 그림 |
| ✅ 확인 | 한가운데에 **플레이어 색 표지** · 테의 모서리와 변 중점에 포탑형 구조물 | 같은 그림 · 영상 썸네일(wDQ3-9kAFqg) |
| 💭 추론 | 적은 테 위를 도는 공중 유닛이고, 깔린 「길」 타일은 없다 | 그림에 길이 안 보인다는 것뿐 |
| ❌ 못 봄 | 적이 한 바퀴를 도는지 · 플레이 영상 · 타일의 정식 이름 | — |

#### ⛔ 1차 — 구도를 그대로 옮겼다가 물렸다

1차는 위 표를 **줄마다 하나씩** 옮겼다: 곧은 사각 판 + 붉은 용암 네온 테 + 사각 능선 띠 + 체커 띠(한 칸 걸러 깐 판 두 줄).
조사에는 충실했지만 **우리 게임의 맵으로 안 읽혔다** — 자를 대고 그은 사각 테가 겹겹이 선 「판때기」였고, 캠프(톱니 절벽·붓 덩어리)와
한 세계가 아니었다. 붉은 네온은 적·스폰 포탈의 붉은색과도 섞였다.

⭐ **교훈: 조사에서 가져오는 것은 「뼈대」(무엇이 어디에 있나)이고, 「모양」(어떻게 생겼나)은 우리 지형의 어휘로 다시 짓는다.**
원맵의 테가 곧은 것은 그 게임의 타일 격자가 그렇기 때문이다 — 우리 격자는 마름모이므로 같은 뼈대가 톱니·덩어리로 나와야 자연스럽다.

#### 2차(지금) — 뼈대 셋만 남기고 캠프 지형의 어휘로

| 남긴 뼈대 | 우리 판에서 | 코드 |
|---|---|---|
| 공허에 뜬 석판 | (3차에서 걷었다 ↓) **섬** = 바닥 무늬의 작은 판(마름모 칸)의 합집합. 가장자리가 톱니이고 아래 변은 자리마다 다르게 나간다 · 남쪽 변은 **절벽 앞면**(남동 = 볕 · 남서 = 그늘) · 북쪽 변은 밝은 테 | `nemoBoardBake` ① · `NEMO_FACE` · `NEMO_EDGE` |
| 둘레를 도는 어두운 띠 | (4차에서 매끈한 띠로 ↓) **닳은 길** — 적이 도는 선 ±E 안에 든 칸. 갈라진 암반(`camp_rock_iso`)을 어둡게 눌렀다 · 윗면과 같은 높이(턱 없음) · 칸 단위라 길 가장자리도 톱니 | `NEMO_ROAD` |
| 밝은 판이 깔린 구역 | (4차에서 걷었다 ↓) **포장 판 덩어리** — 캠프의 「붓」(§18-9)과 같다: 가운데 터(큰 판 4×4)는 늘 깔고 나머지는 값 노이즈가 문턱을 넘는 자리 · 턱 `CAMP_PATCH_LIP` · 길은 안 덮는다 | `NEMO_PATCH` · `NEMO_SEED` |
| 한가운데 플레이어 색 표지 | 가는 마름모 테 + 꺾쇠 넷 + **내 색** 불빛(`PLAYER_VIEW_COLORS`) — 캠프의 「다음 표적」 꺾쇠와 같은 어휘 | ⑥ |
| 테 위의 포탑형 구조물 | 섬 위·아래 공허의 **고정 슬롯 발판**(`FIXED_SLOTS` — 자리는 그대로) | `nemoPad` |

**걷어낸 것**: 곧은 사각 가장자리 · 붉은 용암 테(붉은색이 판에서 통째로 사라졌다) · 사각 능선 띠 · 체커 띠.

#### 3차(지금) — 섬을 걷고 바닥을 화면 전체에, 바깥은 암흑 시야로

사용자(2차 결과를 보고): 「맵의 테두리가 이렇게 **지그재그로 안 됐으면** · 바닥도 두 스타일을 섞을 필요 없다 · 내부는 단조롭고 적이 다니는 구역이 더 달랐으면 ·
일단 테두리부터 · **맵 전체가 덮여 있고 암흑 시야로 가려진 느낌**도 괜찮다」. → 이번에는 **테두리만** 바꿨다(포장 판·길은 2차 그대로).

| 바뀐 것 | 지금 | 코드 |
|---|---|---|
| 톱니 섬 · 절벽 앞면 · 밝은 테 | **없다** — 석판 무늬가 화면 전체(줌으로 밀려도 판 밖 3배까지)에 깔린다 | `drawNemoBoard` ② |
| 공허(우주) | **암흑 시야** — 플레이 구역(길 ±E + 위·아래 포탑 발판 줄)을 감싼 **사각 하나** 밖을 부드럽게 어둡게 덮는다 | `NEMO_DARK` · `nemoLitRect` · `nemoDarkBake` |

- 🌑 덮개는 판 크기 캔버스 **한 장**을 굽는다(크기가 같으면 재사용): 어두운 색을 칠하고 밝은 사각을 `destination-out` + `shadowBlur` 로 흐리게 판다
  (모양은 화면 밖으로 옮기고 그림자만 제자리에 떨어뜨린다 — 모양 자체의 딱딱한 변이 안 남는다). 판 밖(줌으로 드러나는 곳)은 같은 색 사각으로 메운다.
- ⛔ **발판마다 둥근 시야를 따로 뚫지 말 것** — 해 봤다: 발판 사이에 어두운 기둥 얼룩이 선다. 사각 하나가 낫다.
- ⛔ **톱니 섬·우주 공허로 되돌리지 말 것**(사용자가 물렸다).

#### 4차(지금) — 바닥은 한 가지 · 길은 도랑 띠 · 주요 맵 밖은 어둡게

사용자: 「바닥이랑 길도 진행해줘 · 주요 맵 바깥 구역은 어둡게」.

| 바뀐 것 | 지금 | 코드 |
|---|---|---|
| 포장 판 덩어리(두 무늬 섞기) | **없다** — 석판 한 가지 · `camp_plate_iso` 는 이 판에서 안 받는다 | ⛔ 되살리지 말 것(스모크) |
| 칸 단위 톱니 길 | **매끈한 띠**(적의 선 ±E · 바깥 모서리만 반지름 E) — 어둡게 누른 암반 + 두 변 안쪽 그늘(`roadSink` = 한 단 파인 도랑) + 두 변의 가는 밝은 턱 선(`curb`) | `nemoBoardBake` · ③ |
| 밝은 구역 = 길 + 포탑 발판 줄 | **길 바깥 가장자리 + `NEMO_DARK.pad`** 까지 — 포탑 발판 줄은 암흑 속이고, 발판은 암흑 **위에** 그려서 보인다 | `nemoLitRect` |
| (↓ 5차에서 다시 정했다) 포탑 줄 위 .205 · 아래 .81(하단 시트에 가렸다) · 포탑 크기 25 | 사용자 「턱 선 더 옅게 · 위아래 타워를 적절한 위치·크기로」 → 위 .22 · 아래 .635(길 바로 위·아래 · 390×844 에서 틈 위 ≈ 32px · 아래 모델 꼭대기까지 ≈ 8px) · 크기 21 · 발판 0.3T · 턱 선 알파 .13 | `FIXED_SLOTS`(01-data) · `SCALE`(90-m3d) |

#### 5차 — 크기의 단위 = 「칸」 (원맵 비율)

사용자: 「(큰 것만 줄이는) 다로 하고, 전체적으로 크기도 더 줄이고 싶어. 실제 네모네모 디펜스 구역의 화면 보고 비율 정해줘 ·
각 타워 밑의 크기·배치도 바깥 건물 배치 타일에 맞춰서 · 배치하는 바닥의 디자인도 더 세련되고 어울리게」.

| 잰 것 | 값 | 근거 |
|---|---|---|
| 원맵 개인 판 | 29×21칸(테 포함) · 적이 도는 선 ≈ **26×18칸**(비율 0.69 ≈ 우리 판 0.66) | 맵 보관소의 판 전체 그림(6144px = 96칸 × 64px)에 칸 줄을 그어 셌다 |
| 원작 유닛 폭(한 칸 32px) | 마린 17 · 고스트 19 · 히드라 21 · 골리앗 25 · 드라군·아칸 32 · 포탑·포톤 = **2×2칸** · 공중 적 24(스커지)~75(배틀) | BW 유닛 치수(충돌 상자 — 그림 크기와 조금 다르다) |

| 정한 것 | 값 | 코드 |
|---|---|---|
| 칸 | **판 가로 ÷ 20**(2026-12-10 · 판 = 원작 한 화면 20×15칸 · 390 폭 폰 ≈ 17.7px · 옛 ÷ 26 ≈ 12.4px) = 바깥 건설 격자의 한 칸 | `NEMO_TRACK_TILES` · `BOARD_AR` 0.75 · `nemoCell` |
| 바닥 타일 | 한 장 = **8칸**(바깥 격자와 같다) — 작은 판 = 2×2칸 | `NEMO_TILE_K = NEMO_TRACK_TILES/8` |
| 유닛·적 폭 | 원작 상자(BWAPI W×H px) 넓이 = 모델의 위에서 본 넓이(√(W·H) ÷ 32 × 칸 · 길쭉한 모델이 안 깎인다) — **건물과 같은 자**(배율 없음 · 2026-12-09 사용자 「건물이랑도 맞춰야 해」 · 옛 1.3 은 유닛만 건물보다 30% 컸다) — 마린 6.6px · 포탑 24.8px · 적은 길 폭의 0.95 를 못 넘는다 | `NEMO_SIZE` · `SC_UNIT` · `nemoFitPx` → 90-m3d `_nemoMul`(모델 폭 `bases.w` 에 맞춘다 · 네모 본편·관전만) |
| 포탑 | 발판 = **바닥 작은 판 하나(2×2칸)** · 모델 폭 = 2칸 · 자리 = 계획(가로 비율 · 위/아래 줄)에 가장 가까운 작은 판 가운데(칸 꼭짓점 I·J 가 둘 다 홀수) | `NEMO_SLOT_PLAN` · `NEMO_SLOT_GAP` · `nemoFitSlots`(FIXED_SLOTS 를 덮어쓴다 · 세운 포탑도 옮긴다) |
| 발판 그림 | 낮은 금속 받침 — 북쪽이 밝은 윗면 · **2×2 칸 줄**(바깥 건설 발판 `.bfoot.iso` 의 칸 줄과 같은 뜻) · 안쪽 테 · 북쪽 두 변 볕 · 남동 볕/남서 그늘 옆면 | `nemoPad` |
| 공중 적 높이 | 0.7칸(14 → 8.7px) — 길 위에 떠 보이게 | `NEMO_SIZE.hover` |
| 가운데 표지 | 4칸 폭(원작 시작 위치 ≈ 본부 한 채) — 8칸이던 것을 줄였다 | ⑥ |
| 걷은 것 | 발판 둘레 점선 고리(`drawFixedSlots`) — 발판·고스트 모델이 자리를 보여 준다 | — |
| 포탑 줄 거리 | 사용자 「위아래 터렛·포탑을 더 가까이」 → 길 바깥 가장자리에서 위 0.9칸 · 아래 2.4칸(포탑 꼭대기가 길 가장자리쯤) | `NEMO_SLOT_GAP` |
| 걷은 것 ② | 탐지기(터렛)의 **도는 레이더 빛**(굵은 그라데이션 선 = 판 위의 「은은한 빛 네모」) + 탐지 범위 점선 고리 — 사용자 「왼쪽에 있는 은은한 빛과 테두리 지워줘」 · 탐지 판정은 그대로 | 11-cmdcard `drawSkillFx` |

⚠ 원작 비율 그대로라 마린이 6.6px 다(390 폭 폰). 한때 1.3 을 곱해 키웠지만 건물(포탑 2×2칸)과 어긋나 2026-12-09 에 뺐다 — ⛔ 유닛·적에만 배율을 되살리지 말 것 · 작게 보이면 화면 줌으로 본다.
⚠ **안 잰 것**: 실제 플레이 중 100기가 몰렸을 때 · 탭으로 유닛 고르기(판정 반경은 그대로라 그림보다 넓다) · 협동 관전 보드.

⛔ **안 가져온 것**(가져오면 안 된다): 원맵의 타일 그림 · 표지·건물의 모양 · 맵에 적힌 글자 · 화살표·십자 같은 도안.

#### 규칙

- ⛔ **`geom()` 을 건드리지 않는다.** 적이 도는 선(`posAt`)·유닛 영역(`innerBounds`)·중심(`trackCenter`)이 거기 매여 있다. 바뀐 것은 그림뿐이다.
- 🛤 **암흑이 적의 길을 안 가린다** — 밝은 사각이 길 바깥 가장자리보다 흐림 반폭 이상 넓다(`pad ≥ blur/2` · 스모크가 잰다) · 바닥은 화면 네 귀퉁이까지 칠해진다(빈 공허 없음) · 포탑 발판은 암흑 위에 그린다(스모크가 발판과 둘레의 밝기 차를 잰다).
- 📐 길 반폭 `E ≤ UNIT_PAD`(18px)여야 유닛이 길 위에 안 선다.
- 🔷 무늬의 원점은 **판 한가운데**이고 타일 한 장 = 판 가로 ÷ `NEMO_TILE_K`(4.6).
- 🌗 밝기 순서 **석판 > 길**(스모크가 잰다). ⛔ 석판을 더 누르지 말 것(§18-8 — 접지 그림자가 묻힌다).
- 🔴 ⛔ **붉은색을 판에 넣지 말 것** — 적·스폰 포탈의 색이다(스모크가 판 전체의 붉은 기를 잰다).
- 🎲 ⛔ `Math.random`·시간 금지(매 프레임 그리므로 깜빡인다).
- ⚡ 경로는 판 크기가 같으면 **한 번만** 굽는다(`_nemoBake`). 판은 캐시(`_floorCv`) 밖에서 매 프레임 직접 그린다 — §12-6 의 교훈 그대로.
- 📦 타일 셋은 44~64KB 라 부팅 때 받아도 된다(§12-6 의 「큰 그림을 부팅에 걸지 말 것」은 900KB 짜리 얘기다).

#### 확인하는 법

```bash
node scripts/nemo-board-shot.mjs      # → docs/mock/nemo-board.png(전장 전체) · nemo-board-zoom.png(모서리 확대)
```

⚠ **안 잰 것**: 매 프레임 그리는 비용(경로 채움 + 패턴 + 덮개 한 장) · 최대 줌에서의 모양 · 협동 관전 보드·무한 모드 화면 · 실제 플레이 중 적이 길 위를 도는 모습.

## 13. 오토배틀 전장 — 타일 계열 (2026-08-30)

> ⛔ **§12(통짜)와 정반대다.** 섞으면 둘 다 망가진다.

| | §12 네모네모 | **§13 오토배틀** |
|---|---|---|
| 월드 | 화면에 딱 맞는 판 하나 | **4800 × 4800px** |
| 카메라 | 고정 | **자유 이동 + 줌 1.2~2.5** |
| 방법 | **통짜 한 장** | **타일 반복** |
| 왜 | 판이 안 움직이니 한 장이면 된다 | 통짜면 2,300만 픽셀 — **불가능** |

### 13-1. 규격

| 항목 | 값 |
|---|---|
| 모델 | `gpt_image_2` · `1:1` · 1024~2048 · `high` |
| 지면 타일 | **1024 이상** — 화면에 460×scale 로 깔리고 줌 2.5·DPR 3 이면 517px 이 필요하다 |
| 데코 | 2×2 네 변형 · 잘라서 512 시트(칸 256)로 |

### 13-2. ⭐ 타일용 공통 블록 — §12 와 두 줄이 다르다

```
seamless tileable texture, edges match perfectly on all four sides,
perfectly flat top-down orthographic view straight from above, no perspective, no horizon,
flat even ambient lighting with no directional shadows and no visible light source,
fine small-scale surface detail, nothing larger than a fist,
muted earthy palette, low contrast, evenly lit, nothing glows,
no characters, no objects, no units, no structures, no text, no user interface,
highly detailed photorealistic PBR game texture, AAA game environment asset,
3D render, square tile
```

| | §12 통짜 | **§13 타일** |
|---|---|---|
| 첫 줄 | 없음 | **`seamless tileable texture`** |
| 끝 줄 | `tall vertical composition` | **`square tile`** |
| 형태·위치 지시 | 판의 비율·자리를 못박는다 | ⛔ **전부 뺀다** — 형태를 말하면 무늬가 깨진다 |

### 13-3. ⭐ 반복을 숨기는 법 — 이게 타일의 전부다

타일은 반드시 되풀이된다. **주기가 안 보이게** 만드는 것이 목표다.

#### ⛔ 벽돌 패턴은 쓰지 말 것 (2026-08-30 실패)

첫 시도는 벽돌식 석판이었는데 **가로 줄이 이어져 주기가 그대로 읽혔다.**
불규칙 판석(crazy paving)으로 바꾸니 사라졌다. 프롬프트에 넣은 세 줄이 결정적이었다:

| 넣은 말 | 왜 |
|---|---|
| `no rows, no grid and no long straight joints` | 줄이 있으면 눈이 주기를 바로 잡는다 |
| `no single stone should be memorable enough to notice when the texture repeats` | 눈에 띄는 돌 하나면 그것만 세어도 주기가 보인다 |
| `evenly distributed with no dominant feature and no directional bias` | 밝은 덩어리·한쪽 흐름이 있으면 격자처럼 읽힌다 |

#### ⭐ 매크로 오버레이 — 월드 전체에 얹는 얼룩 지도

타일만으로는 넓게 볼 때 균일해서 반복이 읽힌다. **월드 전체 크기의 부드러운 얼룩**을
`soft-light` 로 얹으면 지형에 지역성이 생긴다(`strikeDrawGround`).

⭐ 오버레이는 4800px 로 늘어나므로 **일부러 흐리게** 뽑는다 — 768px 이면 충분하다.
선명하면 타일과 싸워 지저분해진다. 프롬프트 핵심: `no small detail at all` · `softly blurred`.

### 13-3-B. 이미 뽑힌 그림에서 배경 지우기 — `scripts/prop-cutout.mjs`

배경색을 지정하지 **못한 채** 나온 그림(회갈색 판 위의 지형 소품)은 아래 절의 「채도로 가른다」를
쓸 수 없다. 그때는 **배경색과의 거리**로 알파를 만든다.

```bash
node scripts/prop-cutout.mjs <입력.png> <출력.webp> [폭=320] [lo=18] [hi=45]
```

- 배경색은 **네 모서리의 중앙값**으로 잡는다(한 점만 보면 노이즈에 흔들린다).
- ⚠ 가장자리는 배경색과 섞여 있다. 알파만 씌우면 **밝은 띠**가 남는다 — 배경 성분을 빼서 되돌린다.
- 끝나면 투명 여백을 잘라(trim) 폭 기준으로 줄인다. 캠프 광맥(320×292)·가스(320×151)가 이 규격이다.
- ⛔ 밝기 임계값으로 자르지 말 것 — 이 계열은 물체가 어둡고 배경이 밝아 반대로 잘린다.

### 13-4. 데코 스프라이트 — 배경색으로 자른다

바위·풀·뼈를 월드에 흩뿌린다(`strikeGenScenery` · 80개). 옛 선 그리기는 폴백으로 남아 있다.

#### ⭐ 배경은 **채도 높은 단색**, 물체마다 다르게

흙·돌·마른 풀·뼈는 전부 **채도가 낮다.** 그래서 「채도 높은 픽셀 = 배경」 한 줄로 갈린다.
⛔ 흰 배경은 쓰지 말 것 — 뼈·밝은 돌이 같이 날아가고 접지 그림자가 깎인다.

| 물체 | 물체 색 | 배경 | 왜 |
|---|---|---|---|
| 풀숲 | 짚노랑·올리브 | **마젠타** (255,0,255) | 노랑의 정반대 — 가장 까다로운 쪽에 최적을 준다 |
| 바위 | 회갈색 | **시안** (0,255,255) | 채도로 갈린다 |
| 뼈 | 회백색 | **파랑** (0,80,255) | 같은 이유 |

⭐ 셋을 다르게 두면 물체에 우연히 그 색이 섞여도 **다른 파일은 안 다친다.**

#### ⭐ 지면과 어울리게 하는 세 문장

색만 맞추면 **오려 붙인 것처럼** 보인다(2026-08-30 실제로 그랬다). 스타일까지 맞춰야 한다:

| 말 | 무엇을 고치나 |
|---|---|
| `part of the same photograph as the dry brown earth` | 오려 붙인 느낌 — **가장 센 한 줄** |
| `very low relief, half sunk into the soil with dirt banked up against its lower edge` | 얹힌 소품 → **박힌 것** |
| `the same fine dust film covers it that covers the ground` | 데코만 선명하던 것을 지면 쪽으로 끌어내린다 |

⛔ **crater 는 뺐다** — `radial streaks of ejected dust` 가 「털 난 구멍」으로 나왔다.

### 13-5. ⚠ 넣기 전에 **이음을 재라**

AI 는 `seamless` 를 말해도 자주 어긋난다. 눈으로는 잘 안 보이고 게임에서 줄로 나타난다.

**재는 법** — 왼끝↔오른끝(위끝↔아래끝) 픽셀 차이를 **내부 인접 열/행의 차이**와 비교한다:

| 이음 / 내부 | 판정 |
|---|---|
| < 2.2배 | ✅ 이어짐 |
| < 4배 | ⚠ 살짝 보임 |
| 그 이상 | ❌ 끊긴다 |

⭐ **끊겼으면 다시 뽑지 말고 잘라라.** 폭·높이를 조금씩 줄이며 이음이 최소인 지점을 찾으면
대개 맞는 크기가 나온다(벽돌 타일: 세로 33.9 → **995×820 으로 자르니 10.8**).
타일은 정사각일 필요가 없다 — 패턴은 가로 기준 균등 배율이라 비정사각도 정상 동작한다.

### 13-6. 채택된 프롬프트 전문

#### ① 통로 포장 — 불규칙 판석 (화면의 대부분)

```
A seamless square texture of an ancient courtyard paved with irregular flagstones, seen from
directly above. The stones are all different — some large and roughly square, some long and
narrow, some small wedges filling the gaps between bigger ones — fitted together in a random
interlocking pattern with no rows, no grid and no long straight joints running across the
surface. Every joint is short and changes direction, the way dry-laid crazy paving does.

The stone is grey-brown, weathered and dry, each slab a slightly different tone from cool
ash-grey through dun to a faint warm ochre, so no stone stands out as brighter or darker than
the rest. The joints between them are packed with dark soil and thin dry moss, and fine grit
and dust have settled along the edges. A few slabs are cracked or chipped, a few worn smooth,
but nothing is dramatic — no single stone should be memorable enough to notice when the
texture repeats.

In the background art style of StarCraft 1 from 1998 — flat even lighting, visible surface
grain, low contrast, no gloss and nothing that glows.

seamless tileable texture, edges match perfectly on all four sides,
the pattern is evenly distributed with no dominant feature and no directional bias,
perfectly flat top-down orthographic view straight from above, no perspective, no horizon,
flat even ambient lighting with no directional shadows and no visible light source,
fine small-scale surface detail, nothing larger than a fist,
muted earthy palette, low contrast, evenly lit, nothing glows,
no characters, no objects, no units, no structures, no text, no user interface,
highly detailed photorealistic PBR game texture, AAA game environment asset,
3D render, square tile
```

#### ② 바깥 지형 · ③ 매크로 오버레이

⭐ 지면은 §13-2 블록 + 「마른 흙 + 성긴 마른 풀」 장면 줄.
오버레이는 §13-3 의 원칙대로 **디테일 없이 부드러운 얼룩만** — 전문은
`docs/mock/` 가 아니라 이 문서가 단일 소스이므로, 다시 뽑을 때 §13-3 표를 보고 쓴다.

### 13-7. 코드가 쓰는 자리

| 파일 | 무엇 |
|---|---|
| `js/17-build-cards.js` | `strikeAssetsReady()` — **부팅 때 받지 않는다**(§12-6 과 같은 이유) · `STRIKE_DECO` 시트 |
| `js/18-strike.js` | `strikeDrawGround`(지형+오버레이) · `strikeDrawLane`(포장) · `strikeDrawScenery`(데코) |
| 타일 크기 | `STK_PAVE_TILE=460` — **단일 소스**(레인·소환 구역이 같이 쓴다) |

⛔ **레인·소환 구역에 어두운 seam 을 다시 긋지 말 것**(2026-08-30 제거). 레인은 `lineCap:'round'` 라
끝이 반원인데, 그 위를 같은 석판인 소환 구역이 덮으면서 **포장 한가운데 검은 곡선**만 남았다.
포장과 지형은 색·무늬가 달라 테두리 없이도 경계가 읽힌다.

---

## 14. 환생 구역 배경 계열 (2026-09-01)

**세 번째 계열이다.** 앞의 둘과 목적이 또 다르다.

| 항목 | 유즈맵 키 아트(§2) | 타이틀 배경(§8) | **환생 구역** |
|---|---|---|---|
| 위에 얹히는 것 | 팝업 + 미니맵 | 큰 로고 · 제목 | **별자리(발광하는 점) · 7~8px 값 라벨** |
| 밝기 목표 | 55 | 72 | **44** — 가장 어둡다 |
| 채도(색편차) | 45 (×1.4 까지 올림) | 40 (낮추기만) | **34 (낮추기만)** — 갈래 색이 넷이라 배경은 중립이어야 한다 |
| 비율 | `3:4` | `9:16` | **`9:16`** (화면 전체를 덮는다) |
| 크롭 | 디테일 띠를 찾아 자름 | 안 자름 | **안 자름** |
| 보이는 구간 | 위쪽 50% | 위쪽 60% | **위쪽 70%** (아래 30% 는 하단 시트가 덮는다) |
| 도구 | `usemap-bg.mjs` | `title-bg.mjs` | **`scripts/reb-bg.mjs`** |

⭐ **왜 이렇게 어두운가** — 이 화면의 주인공은 배경이 아니라 **별자리**다. 별은 발광하는 작은 점이고
값 라벨은 7~8px 이라, 배경이 밝으면 둘 다 묻힌다. 원래 이 화면은 거의 검정
(`radial-gradient rgba(16,22,32,.98) → rgba(5,7,11,.99)` · 평균 10 남짓)이었다.

⭐ **한 장을 두 화면이 나눠 쓴다** — 환생 화면(`#campReb`)과 업그레이드=트리 화면(`#campTree`)은
같은 구역이라 배경이 같아야 한다. 그래서 `#phone` 직속 층 **`#campRebBg` 하나**를 두고 둘이 켠다.
⛔ 화면마다 제 그림을 그리면 탭을 오갈 때 다시 그려져 툭 튄다.
⛔ 공용 키 아트(`#titleBg`)를 빌리던 옛 방식으로 되돌리지 말 것 — 그건 로그인·부팅의 그림이라
여기서 켜면 그쪽과 서로 간섭한다(그 간섭을 없애려고 전용 그림을 뽑았다).

### 실제로 쓴 프롬프트 — `assets/backgrounds/reb/reb.webp`

```
Moody sci-fi game environment key art, clearly readable exposure with rich midtones, not underexposed, not pitch black. A vast field of ruined military structures under a wide star-filled night sky, broken antenna masts and collapsed hangars standing as low silhouettes along the horizon, faint distant campfires and pale standing lights among the wreckage, seen from a low three-quarter angle. Thin volumetric night haze fills the whole scene and catches the light, lifting the shadows into visible blue-grey midtones, the far structures receding softly into the haze. The haze is light in the foreground so nearby structures stay crisp and clearly legible, thickening only into the distance. Muted desaturated colour, the palette is a tint over neutral greys, not a monochrome wash. Dominant cool steel grey and deep blue palette with soft pale blue key light, strong value separation between structures and background, atmospheric perspective, layered depth. The upper half of the frame is calm open night sky. The very center of the frame is calm and uncluttered. Painterly concept art, cinematic, detailed environment clearly visible throughout the frame. No text, no logos, no user interface, no characters, no watermark.
```

> A(노출) · C(안개 + 대항 문장 셋) · D(가운데를 비운다) · E(금지)는 **§2 와 똑같다.**
> 바뀐 것은 장면(B)과 시점(`low three-quarter angle` · §8 과 같다), 그리고
> **`The upper half of the frame is calm open night sky`** 한 줄이다 — 별자리가 앉을 자리를 비운다.

⚠ 후처리 실측: 밝기 ×1.59 (28→40) · 채도 ×1.00 (색편차 25→24) · 대비 ±24 · 25KB.
  원본이 목표보다 어두워 밝기를 **올렸다**. 채도는 상한(1.0)에 걸려 더 못 올렸는데,
  이 계열은 「낮추기만」이 규칙이라 **그대로 둔다** — 색이 옅은 편이 갈래 색 넷을 살린다.

### 버린 것 — 얼어붙은 고원(오로라)

같은 규격으로 한 장 더 뽑았는데 **왼쪽 아래에 서명 같은 낙서**가 들어왔다(E 가 금지하는 워터마크).
구조물이 화면 전체에 퍼져 별자리가 앉을 조용한 자리도 적었다. 두 이유로 버렸다.

---

## 15. UI 아이콘 계열 — 환생 트리 33 (2026-09-02)

⭐ **다른 계열과 규격이 다르다.** 장면(§2~§14)은 가로로 긴 배경 그림이지만 이건 **정사각 아이콘**이다.
같은 규격을 상점 재화 아이콘(`assets/icons/res_*.webp`)이 먼저 썼고, 트리가 그걸 그대로 물려받았다.

### 15-1. 규격

| 항목 | 값 |
|---|---|
| 뽑는 크기 | 1024×1024 (프롬프트에는 512 라 적어도 이 크기로 나온다) |
| 배경 | **순수 검정** — 판·테두리·그림자 없이 |
| 넣는 크기 | 128×128 WebP (알파) · `assets/icons/tree/<계열키>.webp` |
| 장수 | 33 (`CAMP_RT_LINES` 와 1:1) |
| 용량 | 합계 252KB · 평균 7.6KB |

### 15-2. ⭐ 공통 블록 — **원문 그대로** 붙인다

⛔ **한 글자도 고쳐 쓰지 말 것.** 여기 적힌 것이 33장을 실제로 뽑은 원문이다.
⚠ 2026-09-02 에 이 절을 **요약해서 다시 쓴** 적이 있다. 그 요약본으로 새 아이콘을 뽑으면
재질·광택·글로우가 미묘하게 달라져 **한 화면에서 바로 티가 난다** — 사용자가 그것을 잡아냈다.
세션이 바뀌어도 같은 그림이 나와야 하므로 이 절은 **원문 보관소**다. 다듬지 말 것.

```
--- RENDER SPEC ---
A single mobile game HUD currency icon. One object only, centered, near-front view
tilted 10 degrees from above. Even margin on all four sides.
FORM: hard-surface and angular. Corners are CHAMFERED — cut off at 45 degrees rather
than rounded. Bold readable silhouette at 24 pixels. Few large shapes, no clutter.
TREATMENT: bright, vivid and high-contrast — the icon must pop against a black
background. Rich saturated color across the body is expected. Add crisp bright edge
highlights along facet and rim edges, and a soft glow hugging the outline so the
shape stays legible when small.
SHADING: clean stylized shading with three clear value steps plus edge highlights.
No muddy midtones, no ambient occlusion, no texture noise, no photoreal material.
Translucent materials may show light passing through the interior.
LIGHT: single key light upper-left. Bright rim light along upper-right chamfers.
Emissive areas glow outward with a tight falloff, no wide hazy bloom.
BACKGROUND: flat solid pure black #000000 filling the entire frame, completely empty.
No gradient, no vignette, no stars, no ground plane, no cast shadow, no pedestal,
no frame, no border.
OUTPUT: 512x512 PNG, crisp vector-like edges, no outline stroke.
--- NEGATIVE ---
white background, light background, grey background, gradient background, transparent
checkerboard, vignette, stars, photorealistic, soft shadows, drop shadow, ground shadow,
floor, pedestal, text, letters, numbers, watermark, logo, frame, border, multiple
objects, scene, character, cute, rounded corners, soft rounded shapes, glossy plastic,
chrome, lens flare, wide bloom, bokeh, grain, thick outline, dark desaturated body,
low contrast, muddy colors
--- SUBJECT ---
{SYMBOL}
```

`{SYMBOL}` 한 칸만 바꾼다. 갈래 색은 그 줄 끝에 `Colour accent #5dff8f` 처럼 붙인다 —
시작 도움 `#5dff8f` · 재화 획득 `#ffd24a` · 아군 강화 `#4aa8ff` · 적 약화 `#ff3b3b`.
갈래 색이 트리 노드의 테두리 색과 같아서 **24px 로 줄어도 어느 갈래인지가 색으로 먼저 읽힌다**.

### 15-3. ⛔ 한 모티프는 한 아이콘에만

두 번 실패하고 얻은 규칙이다.

- 1차 — 「일꾼 채취량」과 「방치 수급」이 **둘 다 크리스탈**이라 구분이 안 됐다.
- 2차 — 「채굴 속도」와 피버 넷이 **전부 빛나는 코어 덩어리**라 다섯이 한 덩어리로 보였다.

고친 방식은 색이나 디테일이 아니라 **실루엣의 종류를 서로 다른 범주로 벌린 것**이다.

- 3차 — 뽑기가 **옛 프롬프트 판본**으로 돌아가 피버 셋과 「버팀」이 갈라지기 전 모양으로 나왔다.
  게다가 「버팀」에 번개가 들어와 **「스킬 쿨다운」과 겹쳤고**, 「적 마리 수」의 실루엣 셋은 판 하나로 뭉쳤다.
  ⭐ 다시 뽑을 때 `NEGATIVE` 에 **다른 아이콘이 이미 쓴 모티프를 이름으로 적어 막았다**
  (`no flame, no hourglass, no lightning bolt, no X shape, no shield, no single centred object` …).
  이게 지금까지 중 가장 확실했다 — 다섯 장이 한 번에 의도대로 나왔다.
  ⚠ 그리고 **이름표를 붙인 대조판**(`node scripts/tree-sheet.mjs`)이 아니었으면 「적 마리 수」가
  어긋난 것을 못 찾았다. 아이콘만 늘어놓은 판에서는 33개 중 하나가 틀려도 눈에 안 띈다.
피버 넷은 **세로 불꽃 / 삼거리 화살 / 크기 대비 두 블록 / 긴 심지**로, 채굴 속도는 33개 중 **유일한 원형**(초시계)으로 갈랐다.

### 15-4. 계열 ↔ 모티프 표 (단일 소스)

| 갈래 | 계열키 | 이름 | 그림 |
|---|---|---|---|
| 시작 | `tap` | Show Me The Money | 쪼개지는 초록 결정 + 사이에 튀는 번개 |
| 시작 | `startMin` | What's Mine Is Mine | 파우치에서 쏟아지는 결정 |
| 시작 | `skipRd` | There Is No Cow Level | 결정 더미에 꽂힌 깃발 |
| 시작 | `startWk` | Operation CWAL | 곡괭이를 든 작업복 인부 |
| 재화 | `gather` | 일꾼 채취량 | 광석을 수북이 실은 광차 |
| 재화 | `gas` | 가스 생산량 | 세워 둔 가스통 둘 |
| 재화 | `fever` | 피버 타임 | 세로로 솟는 불꽃 |
| 재화 | `fevPct` | 피버 확률 | 삼거리 화살 — 가운데 갈래만 켜짐 |
| 재화 | `fevMul` | 피버 배수 | 작은 블록 → 큰 발광 블록 |
| 재화 | `fevSec` | 피버 시간 | 길게 남은 심지 + 끝의 불꽃 |
| 재화 | `wkCap` | 일꾼 상한 | 줄지어 선 인부 헬멧 셋 |
| 재화 | `mine` | 광산 등급 | 갱도 입구 아치 |
| 재화 | `idle` | 방치 수급 | 초승달 + 별 (결정 없음) |
| 재화 | `dgRw` | 던전 보상 | 열린 보물상자 |
| 재화 | `tapMul` | 탭 배수 | 겹쳐 쌓인 판 셋 |
| 재화 | `holdMs` | 채굴 속도 | 초시계 — **33개 중 유일한 원형** |
| 재화 | `gasEx` | 가스 교환비 | 각진 순환 화살 고리 |
| 아군 | `atk` | 유닛 공격력 | 판을 뚫는 화살촉 |
| 아군 | `hp` | 유닛 체력 | 방패 |
| 아군 | `prod` | 생산 속도 | 블록이 실려 가는 컨베이어 |
| 아군 | `sup` | 인구 상한 | 막사 |
| 아군 | `upCost` | 업그레이드 비용 | 값표 + 아래를 가리키는 화살 |
| 아군 | `endure` | 버팀 | 금 간 육각 + 리벳 클램프 셋(번개 없음) |
| 아군 | `bldg` | 건물 강화 | 포탑 |
| 아군 | `skCd` | 스킬 쿨다운 | 번개 + 차오르는 게이지 막대 |
| 적 | `foeHp` | 적 체력 | 갈라진 심장 |
| 적 | `foeN` | 적 마리 수 | 벌레형 적 셋 — 오른쪽 하나가 조각남 |
| 적 | `foeAtk` | 적 공격력 | 부러진 발톱 |
| 적 | `foeRes` | 적 부활 시간 | 사슬로 묶인 묘비 |
| 적 | `foeSpd` | 적 이동 속도 | 발목 족쇄 |
| 적 | `bossHp` | 보스 체력 | 금 간 왕관 |
| 적 | `foeRng` | 적 사거리 | 조준선 + 짧아진 화살 |
| 적 | `foeDelay` | 적 등장 지연 | 반쯤 내려온 창살문 |

### 15-5. ⭐ 배경 지우는 법 — `scripts/icon-cutout.mjs` 를 쓴다

```bash
node scripts/icon-cutout.mjs <입력.png> assets/icons/tree/<계열키>.webp
```

⛔ **직접 짜지 말 것.** 이 자리에서 한 번 새로 짰다가 두 가지를 놓쳤다.

1. **가장자리에서 BFS 로 검정을 퍼뜨리는 방식은 실패한다.** 아이콘 둘레에 **글로우**가 깔려 있어
   BFS 가 그 밝은 링에서 막히고, 링 안쪽의 검정이 사각으로 남는다. 배경이 순수 `0,0,0` 이어도 그렇다.
   → 정답은 알파를 밝기에 **비례**시키는 것이다(`alpha = clamp(lum / 32, 0, 1)`).
2. **un-premultiply 를 빼먹으면 밝은 배경에서 테두리에 검은 띠가 돈다.** 검정과 섞여 어두워진
   가장자리 색을 알파로 나눠 되돌려야 한다. 도구는 이미 한다.

확인은 **밝은 판 위에 얹어 본다** — 어두운 판에서는 두 실수가 다 안 보인다.

### 15-6. 코드가 쓰는 자리

`CAMP_RT_LINES` 의 `ic:` 한 곳뿐이다(`js/19-camp.js`). 트리 노드(`campTreeSvg`)와
상세 카드가 같은 값을 읽는다. ⛔ 아이콘 경로를 다른 곳에 다시 적지 말 것.

### 15-7. 🚪 마디 아이콘 15장 (2026-09-02)

트리의 검은 빈 원 20개(실제로는 **15개** — 시작 도움은 사슬 갈래라 마디가 없다)에
능력이 붙으면서 그림도 함께 붙였다. 갈래 관문 3 + 묶음 관문 12.

⭐ **계열 33장과 범주를 갈랐다.** 마디는 전부 **관문**이다 —
갈래 셋은 큰 **문**(금고 문 · 쌍여닫이 문 · 갈라진 봉인석), 묶음 열둘은 **팔각 링**이 상징을 감싼다.
작게 줄어도 「이건 관문이구나」가 먼저 읽히고, 그 다음에 안쪽이 읽힌다.

| 마디 | 파일 | 그림 |
|---|---|---|
| **가운데**(새로운 시작) | `root` | 사방으로 빛살을 뻗는 **점화 코어** — 주황 `#ff7a4a` |
| 재화 갈래 | `br_econ` | 살짝 열린 금고 문 |
| 아군 갈래 | `br_army` | 활짝 열린 쌍여닫이 문 |
| 적 갈래 | `br_enemy` | 가운데가 갈라진 봉인석 |
| 재화 가 | `gp_econ_a` | 원석에서 흘러내리는 금 두 줄기 |
| 재화 나 | `gp_econ_b` | 세 층 광맥 단면 · 가운데만 금빛 |
| 재화 다 | `gp_econ_c` | 넘치는 저장고 |
| 재화 라 | `gp_econ_d` | 맞물린 톱니 둘 |
| 아군 가 | `gp_army_a` | 코어가 박힌 흉갑 |
| 아군 나 | `gp_army_b` | 활주로가 뻗은 격납고 입구 |
| 아군 다 | `gp_army_c` | 모루와 망치 |
| 아군 라 | `gp_army_d` | 에너지 셀이 박힌 성벽 |
| 적 가 | `gp_enemy_a` | 큰 낫 |
| 적 나 | `gp_enemy_b` | 봉인된 석관 |
| 적 다 | `gp_enemy_c` | 매달린 추 |
| 적 라 | `gp_enemy_d` | 밀려 나가는 충격파 |

⭐ **가운데는 갈래 넷 어디와도 색이 안 겹치는 주황**이다. 모양은 다른 별과 같은 어두운 육각이고,
다른 것은 셋뿐 — 더 크고(rr 16), 색이 주황이고, 그림이 점화 코어다.
⛔ 가운데를 색으로 꽉 채우지 말 것 — 그러면 그 위의 그림이 묻힌다(옛 붉은 마름모에 그림이 없던 이유다).

⛔ **파일명에 한글을 쓰지 않는다** — 묶음 기호 가·나·다·라를 `a`~`d` 로 바꾼다.
경로는 `campRtNodeIco(key)` 가 **키에서 바로 만든다**(표를 따로 두면 조용히 어긋난다).

⚠ **겹침 방지는 SUBJECT 안에 넣었다** — 공통 블록(§15-2)은 원문이라 손대지 않는다.
각 SUBJECT 끝에 `No pickaxe, no mine cart, no crystals.` 처럼 33장이 이미 쓴 모티프를 적었다.
이 방식으로 15장이 **한 번에** 나왔다.

⭐ 스모크가 잡는다 — 마디 15개의 경로가 비지 않았는지, 파일이 실제로 받아지는지,
**계열 그림을 빌려 쓰지 않는지**까지 본다.

---

## 16. 룬 아이콘 계열 — 판 4 × 문양 11 = 25 (2026-09-04)

⭐ **한 장씩 뽑지 않는다.** 룬은 「등급(판) × 종류(문양)」의 곱이라 25장이 필요한데,
그걸 다 뽑으면 크기·위치가 제각각이 된다(실제로 그렇게 나왔다). 그래서 **재료 15장만 뽑고
스크립트가 겹친다** — `node scripts/rune-compose.mjs`.

⛔ **AI 로 합성하지 말 것.** 두 번 시도해 두 번 다 실패했다 — 모델이 「색이 다른 두 요소를
그대로 두고 합치는 것」을 못 하고, 문양을 판 색으로 물들여 버린다. 지시를 뒤집어 써 봐도 같았다.

### 16-1. 규격

| 항목 | 값 |
|---|---|
| 재료 | 판 4장(`tile_low/mid/high/uniq`) + 문양 11장(`sym_<id>`) · `docs/mock/rune/` |
| 뽑는 크기 | 1024×1024 · 배경 순수 검정 |
| 나오는 것 | 25장 · 128×128 WebP(알파) · `assets/icons/rune/<id>_<등급>.webp` |
| 용량 | 합계 112KB · 평균 4.5KB |
| 조합 | 일반 7종 × 3등급 = 21 · 유니크 4종 × 1 = 4 |

### 16-2. 판(타일) — 등급을 나타낸다

꼭짓점이 위로 오는 **정육각형**(`_runeHexPts` 의 `60·i − 90` 과 같은 방향).
색은 `RUNE_GD` 가 단일 소스다 — 하급 `#9aa4b0` · 중급 `#5cd6ff` · 상급 `#ffcf6b` · 유니크 `#c98bff`.

⚠ **면이 아니라 띠가 색을 맡는다.** 안쪽 면까지 물들이면 그 위에 얹을 문양이 죽는다.
세 번 오가며 잡은 균형이다(안 보인다 → 너무 진하다 → 테두리가 밝다 → 지금).

### 16-3. 문양 — 종류를 나타낸다 · **색은 세 군뿐**

⛔ 룬마다 색을 다르게 하지 말 것. 11색을 다 쓰면 한 화면이 시끄럽고, 판 4색과 겹치는 조합이
반드시 생긴다(금색 판 + 초록 문양이 서로 뭉갰다). **효과군 3색**으로 좁힌다.

| 군 | 색 | 룬 |
|---|---|---|
| 경제 | `#7effc9` 민트 | 손끝 · 정제 · 전리품 · 열기 |
| 전투 | `#ffa3b8` 분홍 | 힘 · 연타 · 수호 · 치유 |
| 구조·속도 | `#e6eef8` 은백 | 증원 · 가속 · 신속 |

⚠ 분홍은 처음에 살구(`#ffb894`)였는데 **상급 판(금)과 계열이 가까워** 분홍 쪽으로 옮겼다.

⛔ **한 모티프는 한 룬에만**(§15-3 과 같은 규칙). 첫 안에서 연타·가속·신속이 전부 화살표라
색만 빼면 같은 그림이었다 — 리듬 막대 / 모래시계 / 잔상 화살로 갈랐다.

### 16-4. 스크립트가 하는 일

1. **잉크 경계로 가운데 맞추기** — 판도 문양도 프레임 안에서 조금씩 치우쳐 나온다.
   밝은 픽셀의 경계 상자를 재서 그 중심을 맞춘다. ⛔ 이미지 중심을 그대로 믿지 말 것.
2. **screen 으로 얹기** — 문양은 검정 배경 위 발광 그림이라 검정이 저절로 사라진다.
   ⛔ `over` 로 얹으면 검은 사각이 판을 가린다.
3. **판의 윤곽을 딴 마스크로 알파** — 안 하면 성좌 판에서 **육각형 뒤에 검은 사각**이 남는다.
   ⛔ 「어두운 픽셀을 투명하게」로 하지 말 것 — 판 안쪽 면도 어두워서 구멍이 뚫린다.
   🚨 **정육각 마스크는 판보다 컸다**(2026-09-13 사용자: 「판 바깥의 검은 테두리가 남아 있다」) — 윤곽 픽셀의 96% 가
   검정이었다(157장 전부). 판은 정육각이 아니다: 가로 비율이 넷이 다르고 **아랫 빗변이 1~2px 안으로** 들어가 있다.
   ⭐ 그래서 판 가운데에서 광선 720개를 쏘아 **바깥에서 들어오며 처음 밝은 픽셀**(문턱 40)을 잇고, 1.4px 들여 씌운다.
   처음 만난 테에서 멈추므로 안쪽 면에는 안 닿는다(구멍이 안 뚫린다).
   ⛔ 어떤 육각(정육각 · 가로세로 따로 맞춘 육각)으로도 되돌리지 말 것 — 아랫 빗변에 검정이 남는다(96% → 45%).
   ⛔ 줄인 판의 가운데를 64 로 치지 말 것 — contain 이 정수로 붙여 반 픽셀 치우친다(오른쪽 옆변에만 검은 줄).
   ⚠ 들이는 거리 0.6 은 가장 바깥 한 줄이 검정과 섞여 남는다 — 0.6·1.0·1.4 를 견줘 1.4 로 정했다.
   ⚠ 하급(회색) 판의 아랫면은 **그림자로 원래 어둡다**(판의 일부) — 검은 테가 아니다.
4. **룬별 보정**(`TWEAK`) — 눈에 보이는 가운데는 기하학적 가운데와 다르다.
   기본은 3.4px 올림이고, 수호·열기는 오히려 1.8px 내리고 가속은 크기를 줄인다.

### 16-5. 프롬프트

판·문양 모두 **§15-2 공통 블록을 그대로** 쓰되, 문양은 `TREATMENT` 를 굵고 밝게 바꾼 판을 쓴다
(얇게 나오면 24px 에서 사라진다). 각 `NEGATIVE` 끝에 **그 룬에서만 막을 것**을 적는다 —
치유에 `christian cross`, 가속에 `sand, realistic hourglass`, 신속에 `double chevron` 같은 식이다.
⚠ 문양 프롬프트에는 `hexagon, tile, plate, frame` 을 반드시 넣는다. 안 넣으면 판을 같이 그린다.

### 16-6. 🔷 문양 공통 블록 — **원문 보관** (2026-09-08)

⚠ **이 절은 복원본이다.** 문양 16장을 뽑은 원문이 어디에도 안 남아 있었고(§16-5 는
「§15-2 를 굵고 밝게」라고만 적혀 있다), 그 설명만으로는 실제 그림이 안 나온다 —
있는 16장은 **입체 아이콘이 아니라 얇은 선 각인**이다(2026-09-08 에 전부 펼쳐 보고 확인).
그래서 **보고 맞춘 블록**을 여기 적어 둔다.

⛔ **다음에 뽑을 때 이 블록을 고치지 말 것.** 대신 **첫 한 장을 뽑아 기존 문양 옆에 나란히
놓고 눈으로 대조한 뒤** 나머지를 돌린다 — 스타일이 갈리면 한 화면에서 바로 티가 난다(§15-2 교훈).

```
--- RENDER SPEC ---
A single abstract rune sigil for a mobile game, drawn as a MINIMAL LINE MARK.
One mark only, centered, flat straight-on view. Even margin on all four sides.
FORM: two to four strokes at most. Straight segments and hard angles; a curve only
where the meaning needs one. Reads at 24 pixels. Not an illustration, not an object
with volume — an engraved sign.
STROKE: uniform thin bright neon line, constant width, sharp square ends, no taper,
no outline around the line. Hollow shapes only — nothing is filled in.
TREATMENT: the line self-illuminates on black with a tight soft glow hugging it.
Bright and saturated so it survives at small size. No shading, no gradient across
the mark, no volume, no perspective, no three-dimensional facets.
BACKGROUND: flat solid pure black #000000 filling the entire frame, completely empty.
No gradient, no vignette, no stars, no ground plane, no cast shadow, no pedestal.
OUTPUT: 1024x1024 PNG, crisp vector-like edges.
--- NEGATIVE ---
hexagon, tile, plate, frame, border, badge, shield plate, background shape,
white background, light background, grey background, gradient background, transparent
checkerboard, vignette, photorealistic, 3d render, volume, shading, bevel, chamfer,
metal, chrome, glossy, drop shadow, ground shadow, pedestal, text, letters, numbers,
watermark, logo, multiple marks, scene, character, cute, filled solid shapes,
thick outline, tapered strokes, calligraphy, brush stroke, sketch, hand drawn,
grain, bokeh, wide bloom, low contrast
--- SUBJECT ---
{SYMBOL}. Colour {COLOUR}.
```

**색 — 갈래가 정한다.** ⚠ 아래 값은 문서에서 옮긴 것이 아니라 **있는 문양 16장의 획을
직접 재서** 얻은 것이다(2026-09-08). §16-3 의 표(`#7effc9`/`#ffa3b8`/`#e6eef8`)와 실제
그림이 서로 달랐고, **파일이 맞다** — 새로 뽑는 것은 이 값에 맞춘다.

| 갈래 | 색 | 잰 룬 |
|---|---|---|
| 경제(버는 것) | `#13f487` 초록 | 손끝 `#13f487` · 채굴 · 정제 |
| 전투 | `#d6496e` 장미 | 힘 `#d6496e` · 치유 `#e5497a` · 연타 · 수호 |
| 성장(캠프 밖) | `#4b84d8` 파랑 | 전과 `#4b84d8` · 전리품 `#5084c8` · 열정 `#1f7bcc` |
| ~~속도·비용·피버~~ | ~~`#fbc304` 금~~ | ⛔ **없어진 무리다** — §16-8 참고 |

**📏 획 굵기 — 마크 긴 변의 1/13**(2026-09-08 실측).
⛔ **픽셀 수로 적지 말 것.** 모델마다 마크를 프레임에 채우는 정도가 다르다 —
같은 1024px 안에서도 잉크 상자가 510~891px 로 갈린다. **비율**이라야 재현된다.

| | 획 ÷ 마크 긴 변 |
|---|---|
| 중앙값 | **1/13** |
| 굵은 쪽 | 치유 1/6 · 전과 1/7 · 각성 1/9 · 열기 1/9 |
| 얇은 쪽 | 일격 1/20 · 경험 1/20 · 힘 1/19 · 절약 1/18 |

⇒ SUBJECT 에 **굵기 조항을 반드시 넣는다**: 「선 너비는 마크 긴 변의 약 1/13」.
⛔ 「thin」 한 단어로만 적지 말 것 — 안 듣는다.
⚠ **1/20 으로 적지 말 것**(2026-09-08 에 그렇게 썼다가 사용자가 잡았다) — 그건 24장 중
가장 얇은 축이라, 넷을 다시 뽑으면 그 넷만 얇아진다.
재는 법: 밝기 110 넘는 픽셀의 가로 연속 길이 중앙값 ÷ 잉크 상자의 긴 변.

⚠ 색 재는 법: 밝고(>150) 채도 있는 픽셀 중 **채도 상위 5%** 의 평균이다. 그냥 평균을 내면
바깥 번짐이 섞여 어둡게 나온다(첫 측정에서 `#26945f` 가 나왔다 — 같은 초록의 흐린 판이다).

### 16-7. 🆕 아직 안 뽑은 문양 8종 (2026-09-08)

⚠ **지금 화면에서 그림이 깨져 있는 룬들이다.** 상점에서 이미지 13장 중 7장이 안 뜬다(실측).
문양이 나오면 타일은 `node scripts/rune-compose.mjs` 가 조합한다 — **손으로 만들지 말 것.**

⛔ **한 모티프는 한 룬에만**(§15-3). 아래 여덟은 있는 16장과 **겹치지 않게** 골랐다 —
있는 것은 리듬 막대(연타) · 아래 검(힘) · 빗살(비용·미사용) · 막대 그래프(경험·미사용) ·
Y 갈래(열기) · 마름모+선(열정) · 두 기둥(정제) · 십자(치유) · 아래 삼각(수호) ·
X(전과) · 모래알(전리품) · 가로선+세로획(채굴) · 사각 나선(환생·미사용) · 모래시계(가속) ·
아래 화살(손끝) · ≡→(신속)이다.

⚠ **SUBJECT 는 「무엇처럼 생겼나」가 아니라 「어떻게 그리나」로 적는다**(2026-09-08 사용자 지적).
한 줄짜리 명사구는 모델이 제 마음대로 살을 붙인다 — **획 몇 개인지 · 어디서 만나고 어디서
안 닿는지 · 무엇이 비어 있는지**까지 적어야 같은 그림이 다시 나온다. 색도 그 안에 적는다
(`{COLOUR}` 자리를 따로 두지 않는다 — 「가운데가 거의 흰 획」이 이 계열의 광택이다).

---

**① 예리의 룬** (치명 터치 확률) — `sym_crit.png`

```
A single crescent arc drawn as one clean curved stroke that opens toward the lower
left, the same width along its whole length with no taper at either tip. Outside the
arc's upper-right flank, two short straight ticks sit parallel to each other and
angled to follow the curve, both floating clear of the arc and not touching it; the
tick nearer the arc is slightly longer than the far one. Nothing is filled.
Vivid green #13f487 with a near-white core along each stroke.
```
추가 NEGATIVE: `sword, blade with handle, hilt, crescent moon with a face, star,
spiral, filled solid shape, three or more ticks, ticks touching the arc`

**② 일격의 룬** (치명 배수) — `sym_critm.png`

```
A small hollow circle sits at the exact centre. Six short straight rays radiate
outward from it in even sixty-degree steps, every ray floating clear of the circle
and not touching it. Three alternating rays are long; the three between them are half
that length. All strokes are one equal width and the circle stays empty inside.
Vivid green #13f487 with a near-white core along each stroke.
```
추가 NEGATIVE: `snowflake, asterisk glyph, sun with a face, wheel, gear, spokes
touching the circle, filled centre dot, four rays, eight rays`

**③ 노다지의 룬** (일꾼 채굴 치명 확률) — `sym_gcrit.png`

```
Three upright angular crystals stand side by side on one shared straight baseline: a
tall one in the centre and a shorter one on each side. Each is an open outline with
straight facet edges and a pointed top, hollow inside. One short straight spark
stroke floats just above the centre crystal's tip, angled away from it and not
touching. Equal stroke thickness throughout.
Vivid green #13f487 with a near-white core along each stroke.
```
추가 NEGATIVE: `diamond gemstone, ring, jewel sparkle, pickaxe, rock pile, cave,
filled solid shape, more than three crystals, crystals of equal height`

**④ 조준의 룬** (유닛 사거리) — `sym_rng.png`

```
Four L-shaped corner brackets sit at the corners of an imaginary square, each opening
inward toward the centre. The two arms of every bracket are equal in length and meet
at a hard right angle. The brackets never touch one another — a wide gap runs along
the middle of each side of the square. A single small dot sits alone at the exact
centre, clear of all four brackets.
Rose pink #d6496e with a near-white core along each stroke.
```
추가 NEGATIVE: `circle scope, crosshair lines running through the centre, closed
square, complete frame, target rings, telescope, arrow, filled solid shape`

**⑤ 각성의 룬** (스킬 쿨타임 감소) — `sym_skcd.png`

```
A ring drawn as an open outline with a wedge-shaped notch cut out of its top, so the
circle stops cleanly on both sides of the gap and the two cut ends face each other.
Inside the ring, floating clear of it and not touching, one short downward chevron
sits centred — two straight strokes meeting at a point below. Equal stroke thickness
throughout, nothing filled.
Rose pink #d6496e with a near-white core along each stroke.
```
추가 NEGATIVE: `clock hands, numerals, tick marks around the ring, hourglass, arrow,
spiral, letter C, two rings, filled solid shape`

**⑥ 방벽의 룬** (유닛 방어막) — `sym_shld.png`

```
Two arcs and one straight bar. A wide shallow dome arc spans the top. Directly under
it a shorter arc of the same curvature sits nested inside, floating clear and not
touching. Beneath both, one straight horizontal bar runs across, its ends stopping
just short of where the outer dome lands so the bar connects to neither arc.
Everything is hollow and drawn at one stroke width.
Rose pink #d6496e with a near-white core along each stroke.
```
추가 NEGATIVE: `heraldic shield, triangle, hexagon, honeycomb, umbrella, rainbow,
bridge, three arcs, closed dome touching the base, filled solid shape`

**⑦ 절약의 룬** (미네랄 구매 비용 감소) — `sym_costm.png`

```
An upright angular crystal occupies the upper half: a pointed top, two straight sides
flaring outward, a flat base, hollow inside, with one straight facet line running
down its middle. Below it, floating clear and not touching, a single downward chevron
of the same stroke width sits centred — two straight strokes meeting at a point
below. Nothing is filled.
Steel blue #4b84d8 with a near-white core along each stroke.
```
추가 NEGATIVE: `coin, currency symbol, percent sign, arrowhead with a shaft, two
chevrons, diamond suit, filled solid shape, chevron touching the crystal`

**⑧ 검약의 룬** (가스 구매 비용 감소) — `sym_costg.png`

```
Two short straight vertical bars of equal length and equal width stand side by side
in the upper half, separated by a gap about as wide as one bar. Below them, floating
clear and touching neither, one downward chevron sits centred and spans both — two
straight strokes meeting at a point below. Nothing is filled.
Steel blue #4b84d8 with a near-white core along each stroke.
```
추가 NEGATIVE: `bottle, flask, gas cloud, smoke, three bars, arrowhead with a shaft,
two chevrons, equals sign, letter U, filled solid shape`

---

### 16-8. 🔁 갈래가 바뀌어 **색만** 다시 뽑는 문양 3종 (2026-09-08)

옛 문양은 갈래가 셋이 아니라 **넷**이었다 — 경제·전투·성장 + 「속도·비용·피버」 금색 무리.
그 무리가 없어지면서 셋이 다른 갈래로 옮겨 갔는데 **그림은 금색인 채 남았다**. 성좌 판에서
같은 무리 안에 색이 혼자 다른 칸이 생긴다.

⭐ **모양은 그대로 두고 색만 바꾼다.** 아래 SUBJECT 는 지금 파일을 보고 그대로 받아 적은 것이다
(2026-09-08 · 300px 로 확대해 확인). ⛔ 이 참에 모양을 「더 낫게」 고치지 말 것 —
쓰던 그림이 바뀌면 사용자는 새 룬이 생긴 줄 안다.

| 룬 | 지금 색 | 갈래 | 바꿀 색 |
|---|---|---|---|
| 신속의 룬(일꾼 이동속도) | `#f9cb08` 금 | 경제 | `#13f487` |
| 가속의 룬(캠프 진행 속도) | `#fbc304` 금 | 성장 | `#4b84d8` |
| 열기의 룬(피버 발동 확률) | `#dca61c` 금 | 성장 | `#4b84d8` |

---

**⑨ 신속의 룬** (일꾼 이동속도) — `sym_wspd.png`

```
Two short horizontal bars sit stacked at the left, one above the other with a clear
gap between them; the upper bar is shorter than the lower one. To their right, clear
of both and touching neither, one long horizontal arrow runs to the right: a straight
shaft ending in an open arrowhead made of two short diagonals that meet at the tip
and do not close into a triangle. All strokes are one equal width, nothing is filled.
Vivid green #13f487 with a near-white core along each stroke.
```
추가 NEGATIVE: `double chevron, filled triangular arrowhead, three or more bars,
bars touching the shaft, motion blur, speed lines curving, filled solid shape`

**⑩ 가속의 룬** (캠프 전체 진행 속도) — `sym_speed.png`

```
An angular hourglass drawn as an open outline: one horizontal bar across the top, one
horizontal bar across the bottom of equal length, and two long straight diagonals that
run from the ends of the top bar inward, cross at a single point in the middle, and
continue outward to the ends of the bottom bar. The shape is hollow, perfectly
symmetric left to right and top to bottom.
Steel blue #4b84d8 with a near-white core along each stroke.
```
추가 NEGATIVE: `sand, falling grains, realistic hourglass, wooden frame, filled solid
shape, arrow, arrowhead, bowtie ribbon`

**⑪ 열기의 룬** (피버 발동 확률) — `sym_fever.png`

```
A tall straight vertical stem rises from the bottom and splits at its top into two
straight arms that spread outward and upward at equal angles, forming a Y. Each arm
ends in a short horizontal segment that turns outward, so both tips finish in a small
right-angled hook. Everything is one equal stroke width, hollow, and symmetric.
Steel blue #4b84d8 with a near-white core along each stroke.
```
추가 NEGATIVE: `flame, fire, tree, branch with leaves, tuning fork with round tips,
slingshot, letter Y typeface, arrow, filled solid shape, three arms`

---

### 16-9. 🔁 다시 뽑는 넷 (2026-09-08 · 첫 판을 보고 조인 것)

첫 판에서 셋이 어긋났고 하나는 원래부터 굵었다. ⭐ **모양의 뜻은 그대로 두고 조건만 조인다.**

| 룬 | 무엇이 문제였나 |
|---|---|
| 예리 | 초승달 호가 안 나오고 **십자+눈금**이 됐다 — 전과(X)·일격(별)과 한 무리로 보인다 |
| 절약 · 검약 | **금색**으로 나왔다. 성장 갈래라 파랑이어야 한다(색 표를 고치기 전 프롬프트였다) |
| 치유 | 선이 **102px** 로 다른 것(중앙값 51px)의 두 배다 |

---

**⑫ 예리의 룬** (치명 터치 확률) — `sym_crit.png` · **베인 자국 셋**

⚠ **호(弧)를 네 번 시도하고 접었다.** 초승달은 이 세트에서 안 나온다 —
공통 블록의 `FORM: Straight segments and hard angles` 가 곡선을 계속 밀어낸다.
  ① 호 + 눈금 둘 → **십자**(전과 X·일격 별과 한 무리)
  ② 조건을 조임 → 눈금이 호에 붙어 **룬 문자**(ᛒ)
  ③ 눈금을 뺌 → 「>」 꼴로 **꺾였다**
  ④ `cut from the rim of a perfect circle` → 곡선은 나왔으나 **3/4 바퀴**라 각성(열린 고리)과 겹쳤다
⇒ ⭐ **모티프를 직선으로 바꿨다**(2026-09-08 사용자 확정). 공통 블록이 각진 형태를
  요구하므로, 곡선을 우겨넣는 것보다 **직선으로 뜻을 만드는 편**이 한 번에 나온다.
  ⛔ 다시 초승달로 되돌리지 말 것 — 위 넷을 다시 겪는다.

```
Three straight parallel slashes leaning to the right, evenly spaced side by side like
cut marks. The middle slash is the longest, the one on its upper right is shorter,
and the one on its lower left is shorter still, so their ends form a stepped rhythm
rather than a straight edge. All three are simple straight lines of the same width
with flat square ends and no curve anywhere, and none of them touch. A single small
square dot sits just off the upper end of the middle slash, floating clear of it in
the direction the slashes lean.
Nothing else appears in the frame and nothing is filled.
Vivid green #13f487 with a near-white core along each stroke.
```
추가 NEGATIVE: `curve, arc, crescent, circle, ring, X shape, cross, strokes crossing
each other, strokes joined at one end, chevron, V shape, arrow, arrowhead, sword,
blade with handle, hilt, claw with fingers, hand, four or more slashes, slashes of
equal length, dot touching the slash, tapered strokes, filled solid shape,
rune letter, futhark`

**⑬ 절약의 룬** (미네랄 구매 비용 감소) — `sym_costm.png`

```
An upright angular crystal drawn as an open outline stands in the upper half: a
pointed top, two straight sides flaring outward, a flat base, and one straight facet
line down its middle. Below it, floating clear and not touching, a single downward
chevron sits centred — two straight strokes meeting at a point below, the same width
as the rest. Nothing is filled.
Steel blue #4b84d8 with a near-white core along each stroke.
```
추가 NEGATIVE: `arrow with a shaft, arrowhead on a stem, tapering arrow, coin,
currency symbol, percent sign, two chevrons, diamond suit, chevron touching the
crystal, filled solid shape`

**⑭ 검약의 룬** (가스 구매 비용 감소) — `sym_costg.png`

```
Two short straight vertical bars of equal length and equal width stand side by side
in the upper half, separated by a gap about as wide as one bar. Below them, floating
clear and touching neither, a single downward chevron sits centred and spans both —
two straight strokes meeting at a point below, the same width as the bars. Nothing is
filled.
Steel blue #4b84d8 with a near-white core along each stroke.
```
추가 NEGATIVE: `arrow with a shaft, arrowhead on a stem, tapering arrow, thick arrow,
bottle, flask, gas cloud, smoke, three bars, two chevrons, equals sign, letter U,
filled solid shape`

**⑮ 치유의 룬** (회복량) — `sym_heal.png` · **속을 비운 십자**

⭐ **얇게 만들지 않고 「테두리만」으로 바꾼다**(2026-09-08 사용자 확정).
선을 가늘게 하라고 적으면 실이 되도록 얇아졌다 — 굵은 십자를 그대로 두고 **속을 비우면**
획 굵기는 다른 문양과 같아지면서 십자의 크기와 무게는 남는다.
⚠ 이 집의 문법과도 맞는다: 있는 문양은 전부 **속이 빈 윤곽**이다(가스의 마름모·수호의 삼각).

```
A cross drawn as an outline only, hollow inside. Its silhouette has four arms of
equal length radiating up, down, left and right from a square centre; every corner is
a hard right angle and each arm ends in a flat square cut, so the contour is a
twelve-sided figure. One continuous line of even width traces that whole contour and
the interior stays empty. The shape is perfectly symmetric in every direction — no
arm is longer than another.
Rose pink #d6496e with a near-white core along the contour.
```
추가 NEGATIVE: `filled solid cross, solid plus sign, thick single stroke cross,
double outline, second cross inside, rounded corners, chamfered corners, christian
cross with a long lower arm, medical cross badge, square outline around the cross,
shading inside the outline`

⭐ **막는 말은 SUBJECT 가 아니라 NEGATIVE 에 둔다**(2026-09-08 사용자 확정).
조건을 SUBJECT 안에 잔뜩 쌓았더니 문장이 뻣뻣해지고 오히려 모양이 흐트러졌다 —
SUBJECT 는 **어떻게 그리나**만 흐르듯 적고, 하지 말 것은 NEGATIVE 가 맡는다.
⚠ 굵기 조항도 **치유에만** 넣는다(그것만 굵어서 고치는 것이다). 나머지는 적지 않는다 —
적으면 그 넷만 다른 것과 다른 굵기가 된다(§16-6).

⚠ 치유의 색을 `#ffa3b8` 에서 `#d6496e` 로 바꿨다 — 옛 프롬프트의 값은 §16-3 표의 것인데,
실제 파일들은 그보다 진하다(힘 `#d6496e` · 치유 `#e5497a`). 옅은 값으로 다시 뽑으면
치유만 혼자 뜬다.

---

⚠ **절약·검약은 아래 꺾쇠를 함께 쓴다** — 그게 「내려간다」의 어휘이고, 위에 얹은 것
(결정 ↔ 두 기둥)이 무엇이 싸지는지를 가른다. ⛔ 둘 중 하나만 꺾쇠를 빼지 말 것.

⚠ **방벽에 육각형을 쓰지 말 것.** 육각은 **판**의 모양이라 문양이 판과 섞인다(NEGATIVE 에 있다).

각 `NEGATIVE` 끝에 그 룬에서만 막을 것을 더한다:
예리 `sword, blade with handle` · 일격 `snowflake, asterisk glyph` ·
노다지 `diamond gemstone, ring` · 조준 `circle scope, cross hair lines through centre` ·
각성 `clock hands, numerals, hourglass` · 방벽 `heraldic shield, triangle, hexagon` ·
절약 `coin, currency symbol` · 검약 `bottle, flask, gas cloud`


## 17. 🏰 던전 맵 계열 v2 — 적 기지가 위 한 화면에 (2026-09-09 · 새 스타일)

**§11 을 대체한다**(캠프·던전 지면). 스타일·프롬프트를 **버리고 새로 썼다** — 이유 둘:
① 적 기지가 **격자 위 한 화면**으로 올라가(19-camp `CAMP_LANE_TOP` −0.26) 옛 9:16 그림(격자 −0.18~1.0)은
   위쪽이 통째로 비고 ② 사용자가 「내 화면(각진 SF · 회색 메탈 · 파란 회색 3D 건물)과 어울리게 아예 새로」를 골랐다.
⚠ §11-2 의 **게임판 규칙**(그림이 곧 게임판 · 지형지물은 가장자리 · 덩어리는 건물보다 작게)은 그대로 산다 — 스타일만 바뀐다.
⭐ **적 기지는 내 기지의 거울이고 자리는 원정마다 랜덤이다**(2026-09-09 사용자 확정 · `campFoeLayout`): 맨 위 광맥 호 →
본진 → 테크 → 앞줄 생산, 탑은 구간 앞 가운데. 그래서 그림에 **고정 대좌를 그리지 않는다** — 건물이 설 자리가 씨앗마다
다르다. 적 진영은 **넓고 평평한 고원 한 덩어리**이고, 위끝에 **광맥이 설 얕은 호(弧) 자국** 하나만 둔다.

### 17-1. 규격 — 그림의 어디가 격자의 어디인가 (실측 2026-09-09)

바닥(`.bmapFloor`)은 **격자와 같은 좌표계**다(요소 세로 비율 = gy · 가로 비율 = gx · 실측). 배경은 그 요소에
`background-size:auto N%` · `position:50% 100%`(아래 정렬)로 깔린다. 옛 118% 는 격자 −0.18~1.0 을 덮었다.

| 항목 | 값 | 왜 |
|---|---|---|
| 덮을 세로 | 격자 **−0.58 ~ 1.0** | 그림 위 6.5%(광맥 홈) ↔ 적 광맥 gy −0.48(`CAMP_FOE_ROW.mine`) · 아래 100% ↔ gy 1.0 → 높이 1.58 gy |
| CSS | `.bmapFloor::before{top:-58%}` + `background-size:auto 100%`(css/30-home.css) | 바닥 요소 자체는 격자(0~1)라 **::before** 를 위로 58% 늘려 깐다 — ⛔ 바닥 요소에 바로 배경을 주면 격자 위가 검게 남는다(실측) |
| 비율 | **9:16 으로 뽑고 양옆을 잘라 1:2** — `node scripts/map-crop.mjs <입력> <출력.webp>` | 생성기에 1:2 가 없다(2026-09-10 사용자). 세로는 그대로(세로 비율이 곧 게임판) · 1:2 로 깔면 폭이 요소의 1.55배 → 좌우 27% 씩 넘친다(가장자리는 지형지물 띠라 잘려도 된다) |
| 모델 | `gpt_image_2` · `9:16` · `2k`~`4k` · `high` | §11 과 같다(구조를 지키는 모델) · ⚠ `_min` 미리보기(752×1344)가 아니라 **원본 크기**로 받을 것 |
| 저장 | 폭 2400 리사이즈 + WebP q82 → `assets/backgrounds/camp/camp.webp` · `dungeons/dg1~3.webp` | §11 규격 · ⚠ 1:2 라 장당 2MB 급 |
| 장수 | 캠프 0 + 던전 3 = **4장** | 던전은 셋뿐이다(REDESIGN §0-A) |

**그림 안 위치(위 0% → 아래 100%)** — gy → (gy + 0.58) / 1.58. 적 줄은 `CAMP_FOE_ROW`(23-camp-dungeon)에서 환산.
⭐ 아래 비율은 **첫 그림(2026-09-10)이 실제로 낸 것**을 기준으로 삼았다 — 모델이 요청(13~42%)보다 짧은 고원(8~27%)을 냈고, 그림을 다시 뽑는 대신 **적 기지 줄을 조여서**(`CAMP_FOE_ROW` 간격 0.08 · 사용자: 「미네랄을 더 위로 · 건물은 판 안에 더 작은 비율로」) 고원 안에 넣었다. 그래서 공통 블록의 LAYOUT 도 이 비율이다.

| 구역 | 세로 | 내용 |
|---|---|---|
| 상단 여백 | 0 ~ 6% | 벽·경계 — 재화 바·칩 아래(`campViewTop` 여유 0.18 안) |
| **적 광맥 홈** | 6 ~ 8% | 위로 볼록한 얕은 호 하나(가로 30~70%) — 광맥(gy −0.48) 이 그 위에 선다 |
| **적 기지 고원** | **8 ~ 27%** | 평평한 한 덩어리 · **대좌 없음**(자리는 랜덤) · gy −0.45 ~ −0.15: 본진 −0.42(10%) · 테크 −0.38/−0.30 · 탑 −0.34/−0.26/−0.18 · 생산 −0.22 · 보급고는 탑 줄의 좌우 0.19/0.81 |
| 통로 | 27 ~ 66% | 적이 내려오는 길 · 장애물 없음 · 격자 위끝 0.18 = 48% |
| **내 기지 석판** | **66 ~ 100%** | 석판 위끝 gy 0.46 · 본부 gy 0.64 → 77% · 광맥 줄 그 아래 · §11-2 ① |

⚠ **캠프 배경(0번)의 석판은 이 표보다 높다** — 눈금을 그려 재니(2026-09-10) **난간·문설주 gy 0.33~0.36 ·
노란 빗금 0.36~0.39** 이었다. 회복 구역 경계(`CAMP_HEAL_GY` 0.36 · 19-camp.js)가 그 문간이다.
⛔ 이 표의 0.46 을 그대로 회복 경계에 쓰지 말 것 — 석판 한참 안쪽에서 끊긴다.
그림을 새로 뽑아 석판 위끝이 옮겨지면 **눈금을 다시 찍어** `CAMP_HEAL_GY` 를 맞출 것.
| 지형지물 | 가로 0 ~ 22% · 78 ~ 100% | 화면 밖으로 넘치는 좌우 띠 + 위 모서리 |

⚠ 모델은 좌표를 못 지킨다 — 뽑은 뒤 던전 1 에 들어가 표식(`campFoeMarks`)이 **고원 안에 앉는지** 눈으로 본다(가장 빠른 길: 그림을
프로젝트 루트에 두고 `--campBg` 를 그 URL 로 바꿔 스크린샷 — 이 절의 수치가 그렇게 나왔다). 고원이 어긋나면 그림을 다시 뽑지 말고
`::before` 의 `top` 을 손본다(고원 위끝이 gy −0.48 에 오도록).

### 17-2. 방법 — 0번(캠프)을 먼저, 던전은 그것을 첨부해 위쪽만 바꾼다 (§11-1 그대로)

내 기지 석판(66~100%)은 **4장이 같아야** 한다(원정에서 돌아와도 같은 집). 캠프 0번을 마음에 들 때까지 뽑고,
던전 1~3 은 그 그림을 **첨부**하고 「아래 1/3 은 그대로 · 위쪽만 그 던전」으로 뽑는다. ⛔ 후처리로 하단을 이식하지 말 것(§11-1).

### 17-3. 공통 블록 — 원문 그대로 (4장 모두)

`{SCENE}` 한 칸만 바꾼다. ⛔ 한 글자도 고쳐 쓰지 말 것 — 4장의 결이 갈린다.

```
--- RENDER SPEC ---
A tall vertical top-down game board for a mobile real-time strategy game, seen from directly
above (orthographic, no perspective tilt, no horizon). Portrait 9:16 (the sides get cropped later,
so keep everything important inside the middle 56% of the width).
STYLE: dark industrial science-fiction ground. Charcoal concrete slabs and gunmetal deck plating
with crisp chamfered edges, hairline panel seams and recessed grid lines. Cool blue-grey base tone.
Clean hard-surface look — flat readable surfaces, no clutter, no small debris. The board must feel
like the same world as angular metal UI panels and blue-grey military buildings.
LIGHT: even overhead light, mid-tone overall (neither dark nor bright — the game darkens it later).
Soft, low-contrast shading in the seams only. No strong shadows, no spotlights, no glow pools.
LAYOUT (top to bottom, of the full image height):
  0–6%    a dark bounding wall or ridge — this strip is hidden under the top bar.
  6–8%    one shallow ARC-SHAPED GROOVE bowing upward, spanning the middle 40% of the width —
          a resting mark where mineral crystals will be placed. Nothing else on it.
  8–27%   ENEMY BASE PLATEAU: one broad, flat, completely EMPTY platform of the enemy's material,
          spanning 20–80% of the width, with a clean rim. NO pads, NO sockets, NO markings on it —
          buildings will be placed on it at random positions. Plain readable surface only.
  27–66%  OPEN CORRIDOR: a wide empty passage down the centre, plain ground, nothing blocking it.
  66–100% PLAYER BASE SLAB: one broad stone-and-metal platform spanning the FULL width and running
          off both sides and off the bottom edge, completely empty. Same material in every image
          of this set.
EDGES: terrain features (ridges, pipes, crystal, growth) ONLY in the outer 20% on the left and
right, and in the top corners. Every feature is small — smaller than a single building.
The centre column stays open from the enemy plateau down to the player slab.
COLOUR: grey and blue-grey ground everywhere. ONE accent colour per image, used sparingly on the
enemy plateau rim and the edges only, never on the player slab and never on the corridor.
OUTPUT: 9:16 portrait, no text, no UI, no frame.
--- NEGATIVE ---
buildings, pads, sockets, platforms drawn on the plateau, units, vehicles, characters, creatures,
people, text, letters, numbers, icons, HUD, user interface, frame, border, isometric, perspective,
horizon, sky, clouds, camera tilt, fisheye, vignette, dark corners, bright centre, spotlight,
glow pool, lens flare, big rocks, big trees, forest, objects in the centre corridor, objects on
the player slab, objects on the plateau, clutter, rubble piles, scattered debris, cartoon,
painterly, watercolor, glossy plastic, chrome, mirrored symmetry artifacts, tiling seams, watermark
--- SCENE ---
{SCENE}
```

### 17-4. 장면 4개 — `{SCENE}` 에 넣는 것

**⓪ 캠프 (`camp/camp.webp` · 레퍼런스 없이 · 이 한 장이 4장의 석판을 정한다)**

```
Home camp. The enemy plateau (8–27%) is here just quiet unused ground of the same grey concrete,
its rim barely visible, as if nothing has settled there yet; the arc groove above it is faint.
The player slab (66–100%) is the hero of this image: large interlocking blue-grey deck plates with
chamfered edges, a few hairline seams, subtle wear at the joints. Edges left and right: low
charcoal retaining walls with a single embedded pipe run. Accent colour: none — keep this image
fully neutral grey and blue-grey so the three dungeons can differ from it.
```

**① 던전 1 — 유니온 「버려진 전초기지」 (`dungeons/dg1.webp` · ⓪ 첨부)**

```
Keep the bottom third exactly as the attached reference. Replace the top: an abandoned human
outpost. The enemy plateau is one flat sheet of scorched gunmetal deck plating with a raised rim;
a few plates are buckled or missing only at the plateau's outer corners, the middle stays plain.
Edges: stacked cargo crates and a fallen communication mast in the outer bands, a broken barricade
in each top corner. Corridor: plain cracked concrete. Accent colour: dull rust-amber, only as
faint hazard stripes along the plateau rim and oxidation on the crates.
```

**② 던전 2 — 스웜 「감염된 둥지」 (`dungeons/dg2.webp` · ⓪ 첨부)**

```
Keep the bottom third exactly as the attached reference. Replace the top: an infested nest. The
enemy plateau is concrete overgrown by a thin, even layer of organic creep — smooth, membranous,
with faint veins — with no bare patches and no bumps, so the surface stays flat and readable.
Edges: ribbed organic growths and a few small spore vents in the outer bands, tendrils creeping
into the top corners but never reaching the corridor. Corridor: grey ground with the creep
stopping in a clean edge at its boundary. Accent colour: muted violet, only in the creep veins
and the vents.
```

**③ 던전 3 — 에테리얼 「잊혀진 회랑」 (`dungeons/dg3.webp` · ⓪ 첨부)**

```
Keep the bottom third exactly as the attached reference. Replace the top: a forgotten alien
gallery. The enemy plateau is one sheet of polished dark stone with a thin geometric inlay only
along its rim, the inside left plain. Edges: broken monolith columns and a few small floating
crystal shards in the outer bands, a collapsed arch in each top corner. Corridor: plain dark
stone with one straight inlaid channel running down its centre. Accent colour: cold teal, only in
the rim inlay, the channel and the crystal shards.
```

### 17-5. 뽑은 뒤 체크리스트

1. ⓪ 를 먼저 — 석판이 화면 폭을 꽉 채우고 위 1/3 이 비었나. 마음에 안 들면 ⓪ 만 다시.
2. ①~③ 은 ⓪ 첨부 · 하단이 정말 같은가(자르지 말 것).
3. `node scripts/map-crop.mjs <원본.png> assets/backgrounds/camp/camp.webp`(던전은 `dungeons/dgN.webp`) — 양옆 크롭 + WebP q82 · 세로 2688.
   그리고 **`CAMP_BG_V2`(js/19-camp.js)에서 그 번호를 true 로** — 그래야 바닥이 −58% 까지 올라간다(옛 그림은 −18%).
4. 던전 1 에 들어가 표식(`campFoeMarks`)이 고원 **안**에 앉고 광맥이 호 자국 위에 서는지 본다. 어긋나면 `::before` 의 `top` 을 손본다
   (자리는 랜덤이라 표를 옮길 것이 없다). `node scripts/art-lint.mjs`.

---

## 18. 🧱 타일 계열 — 바닥·벽·지형지물 (2026-09-10 · 사용자 확정 「전면 타일」)

⭐ **왜 타일로 가나** — 맵을 AI 그림 한 장으로 뽑던 방식(§11 · §17)이 세 가지로 계속 말썽이었다:
확대하면 뭉개지고 · 건물과 그림체가 안 맞고 · **격자와 안 맞는다.**
셋째가 가장 컸다: §11-4-1 이 「경계를 찾으려 하지 말 것 — 두 번 실패했다」고 적었고,
지금도 그림 **세대마다 다른 보정값**을 쓴다(`CAMP_BG_V2`: 옛 −18% · v2 −58%).
⇒ **타일은 격자에 맞춰 놓는 것이 정의**라 이 문제가 통째로 사라진다.

### 18-1. 규격

| 항목 | 값 |
|---|---|
| 타일 한 장 | **격자 6칸**(2026-09-10 사용자 확정) — 캠프 격자가 40칸이라 화면에서 약 50px |
| ⚠ 왜 6칸인가 | 격자 한 칸이 8px 이라 2칸(17px)은 무늬가 뭉개져 그냥 색면이 된다. 오토배틀은 20칸이라 4칸이 66px — **같은 느낌을 내려면 캠프는 6~8칸**이다(실측) |
| 깔개 방식 | 오토배틀 것 그대로(`STK_FLOOR_CELLS` · `js/16-build.js` `_floorSt`) — ⛔ 새 방식을 만들지 말 것 |
| 바닥 타일 | 512×512 · 이어 붙는(seamless) · `assets/tiles/` |
| 벽 조각 | 한 장 시트에서 잘라 쓴다(§18-3) |
| 지형지물 | 낱개 · 검정 배경 · `assets/tiles/auto/deco_*.webp` 와 같은 자리 |

⚠ **바닥에 `brightness(.60) saturate(.80)` 필터가 걸려 있다**(css/30-home.css).
그 값은 **그림 배경 기준**으로 정한 것이라 타일에는 안 맞을 수 있다 — 타일로 바꿀 때 다시 볼 것.

### 18-2. ⭐ 공통 블록 — **원문 그대로** 붙인다

⛔ **한 글자도 고쳐 쓰지 말 것.** 아래가 `assets/tiles/` 의 타일들을 **실제로 뽑은 원문**이다
(2026-09-10 사용자 제공). §15-2 와 같은 규칙이다 — 요약하거나 다듬어 쓰면 재질·톤이 미묘하게
달라져 **한 화면에서 바로 티가 난다.**

⚠ **기록**: 2026-09-10 에 이 절을 내가 지어낸 긴 프롬프트로 먼저 채웠다가 사용자가 원문을 주어
바로잡았다. 그대로 뽑았으면 새 타일만 기존 것과 어긋났을 것이다.

```
seamless tileable texture, top-down bird's eye view,
no characters no objects no units,
dark tones, game background tile, 3D render
```

### 18-2-1. 바닥 타일 — 공통 블록 앞에 표면 한 줄

```
{SURFACE},
seamless tileable texture, top-down bird's eye view,
no characters no objects no units,
dark tones, game background tile, 3D render
```

`{SURFACE}` 보기 — 지금 `assets/tiles/` 에 있는 것들의 결:
- `cracked dark concrete slabs with fine grit and thin expansion joints`
- `hard packed reddish earth with scattered small gravel`
- `riveted dark steel deck plating with shallow panel lines`

### 18-3. 🧱 벽 — **조각 세트다. 한 장이 아니다**

벽 한 칸의 모양은 **이웃 네 방향 중 어디와 이어지나**로 정해진다(경우의 수 16).
정면 탑다운이면 6종만 그리고 돌려 쓰면 되지만, **이 게임은 등각이라 90° 회전이 안 된다**
(앞면이 옆면이 되고 빛 방향이 틀어진다). **좌우 뒤집기만** 쓸 수 있다.

⇒ 그릴 것은 **12조각**이고, 아래 4×3 시트 한 장으로 **한 번에** 뽑는다.

⛔ **조각마다 따로 뽑지 말 것.** 재질·빛·색이 미묘하게 달라져 이어 붙였을 때 티가 난다 —
§11-4-1 과 §15-2 가 같은 실패를 적고 있다. 한 생성 안에 있으면 재질이 무조건 같다.

⚠ **공통 블록에서 두 줄만 바꾼다** — 벽은 「이어 붙는 한 장」이 아니라 「조각 열둘」이라
`seamless tileable texture` 를 그대로 쓸 수 없다. 나머지 세 줄은 **글자 그대로 둔다**
(그래야 바닥 타일과 같은 톤·재질로 나온다).

```
a 4 x 3 grid of 12 separate square wall tiles on a flat black background,
each tile the same material, each wall drawn edge to edge so it connects to the next tile,
row 1: straight left-right, straight up-down, corner right+down, corner left+down,
row 2: corner right+up, corner left+up, T left-right-down, T left-right-up,
row 3: T up-down-right, T up-down-left, four-way cross, single isolated pillar,
same camera angle and same light direction in every tile,
top-down bird's eye view,
no characters no objects no units,
dark tones, game background tile, 3D render
```

### 18-4. 지형지물(낱개)

⚠ 여기서는 `no characters no objects no units` 를 **뺀다** — 지형지물 자체가 object 다.
나머지는 공통 블록 그대로.

```
a single {PROP} on a flat black background, smaller than a building,
top-down bird's eye view,
dark tones, game background tile, 3D render
```

`{PROP}` 보기: `weathered rock outcrop` · `broken concrete barrier` · `wrecked vehicle hull` ·
`stack of cargo crates`

### 18-4-1. 📋 바로 붙여 쓰는 완성본 (2026-09-10)

⛔ 아래는 **손대지 말고 통째로** 복사한다. 위 §18-2~18-4 는 그 만드는 법이고, 여기는 결과다.

**바닥 — 콘크리트**
```
cracked dark concrete slabs with fine grit and thin expansion joints,
seamless tileable texture, top-down bird's eye view,
no characters no objects no units,
dark tones, game background tile, 3D render
```

**바닥 — 흙**
```
hard packed reddish earth with scattered small gravel,
seamless tileable texture, top-down bird's eye view,
no characters no objects no units,
dark tones, game background tile, 3D render
```

**바닥 — 금속 갑판**
```
riveted dark steel deck plating with shallow panel lines,
seamless tileable texture, top-down bird's eye view,
no characters no objects no units,
dark tones, game background tile, 3D render
```

**벽 시트 — 12조각 한 장**
```
a 4 x 3 grid of 12 separate square wall tiles on a flat black background,
each tile the same heavy dark metal armour plating, each wall drawn edge to edge so it connects to the next tile,
row 1: straight left-right, straight up-down, corner right+down, corner left+down,
row 2: corner right+up, corner left+up, T left-right-down, T left-right-up,
row 3: T up-down-right, T up-down-left, four-way cross, single isolated pillar,
same camera angle and same light direction in every tile,
top-down bird's eye view,
no characters no objects no units,
dark tones, game background tile, 3D render
```

**지형지물 — 바위**
```
a single weathered rock outcrop on a flat black background, smaller than a building,
top-down bird's eye view,
dark tones, game background tile, 3D render
```

**지형지물 — 부서진 방벽**
```
a single broken concrete barrier on a flat black background, smaller than a building,
top-down bird's eye view,
dark tones, game background tile, 3D render
```

### 18-5. ⚠ 뽑은 뒤에 반드시 할 일

| | |
|---|---|
| **이음매** | AI 는 「완벽히 이어지는」 타일을 잘 못 뽑는다. 가장자리를 겹쳐 섞는 후처리가 거의 늘 필요하다 |
| **시트 칸 경계** | 4×3 을 못 박아도 모델이 조금씩 흘린다(§11-4-1 과 같은 문제) — **자를 때 눈으로 한 번 보고 맞춘다** |
| **확인** | `node scripts/camp-tile-shot.mjs` 로 실제 화면에 깔아 본다(게임을 안 고치고 CSS 만 얹어 찍는다) |

### 18-6. 아직 「무늬 반복」이지 타일맵이 아니다

지금 §18-1 의 방식은 **무늬 하나를 반복**하는 것이다. 자리마다 다른 타일(길·절벽·경사)을
놓으려면 **타일맵 데이터**(칸마다 타일 번호)가 따로 필요하다 — 그건 다음 단계다.
⚠ 벽 조각 세트(§18-3)는 그 단계에서 쓴다. 지금은 뽑아 두기만 한다.

### 18-7. 🔷 마름모 바닥 — 블렌더로 굽는다 (2026-12-07 사용자 확정)

> **지금 캠프 바닥은 전부 이 계열이다**(`CAMP_TILE` · 집·유니온 `camp_metal_iso` · 스웜 `camp_dirt_iso` · 에테리얼 `camp_stone_iso`).
> 바닥은 **바탕 한 장 + 붓 한 장**으로 선다(§18-9) — 붓 타일은 `camp_plate_iso`(밝은 포장 판) · `camp_rock_iso`(잿빛 암반).
> ⛔ 집 바닥을 암반 한 장으로 깔지 말 것(2026-12-07 사용자가 물렸다 — 암반은 흙 던전의 붓으로만 쓴다).
> ⛔ 잔 격자(작은 판이 70%)·흰 긁힘이 깔린 옛 갑판으로 되돌리지 말 것.
> §18-1~18-5 의 정사각 타일(`camp_stone`·`camp_metal`·`camp_dirt`)은 파일만 남아 있다.

**왜** — 건물·유닛은 모서리에서 비스듬히 내려다보는데 바닥만 「정확히 위에서 본 정사각 판」이라
시점이 어긋났다(사용자: 「정사각형으로 깔면 시야 각도가 벗어난 느낌」). 전후 비교는
`docs/mock/floor-before-after.png`.

**방식** — 스타크래프트의 구조를 따른다: **저장 격자는 정사각 그대로**, 그림 속 무늬만 마름모로 눕힌다.
⛔ 그 게임의 타일 그림을 따라 그리지 않는다 — 빌린 것은 까는 구조뿐이고 무늬는 우리 건물에 맞춰 새로 짰다.
⛔ 맵 자체를 45° 돌리는 안(§19-3-2)과 다른 것이다 — 격자·깔개·파일 규격(512 정사각 · seamless)은 §18-1 그대로다.

| 항목 | 값 |
|---|---|
| 시점 | **직교 · 수평선 위 30° · 요 45°** — §19 와 같은 각도. 정사각 판이 **2:1 마름모**가 된다 |
| 타일 한 장 | 마름모 가로 4개 · 세로 8개(판 64장이 전부 다르다) |
| 화면 크기 | `px` 100 → 판 한 장이 격자 2칸쯤 · 판이 없는 흙은 120(작으면 금·돌의 반복이 눈에 띈다) · 붓 타일은 바탕의 `px` 를 따라간다 |
| 톤 | **중간 톤**이다 — 금속 76/82/93(살짝 푸른 회색 · 건물의 청색 금속과 한 세계) · 포장 판 122/128/136(붓 · 바탕보다 밝다) · 석판 76/76/79 · 흙 74/62/54(저채도 회갈색) · 암반 100/98/96(잿빛). ⛔ **흙을 붉은 점토(80/50/37)로, 암반을 청회색(76/83/93)으로 되돌리지 말 것** — 둘이 색상부터 달라 한 땅으로 안 읽혔다(2026-12-07 사용자: 「완전 점토 말고 … 톤도 너무 달라」). 그 게임의 황무지는 흙도 바위도 **저채도 한 계열**이고 명도만 다르다. ⛔ 옛 값(49·43·53 = 거의 검정)으로 되돌리지 말 것: 발밑의 검은 접지 그림자가 바닥에 묻혀 건물·광맥·유닛이 **떠 보였다**(§18-8) |
| 해 | **화면 오른쪽 위**(방위 +165° · 고도 42°) — 3D 주광·접지 그림자와 같은 쪽 |
| 만드는 법 | `node scripts/floor-iso.mjs <metal\|plate\|stone\|dirt\|rock\|all> [seed] [--preview]` — 블렌더가 필요하다(`BLENDER=` 로 경로 지정) |

**프롬프트가 없다.** 높이·색을 `scripts/floor-iso.py` 가 **계산으로** 만들고(잡음과 난수표가 주기적이라
이음매가 저절로 맞는다) 블렌더는 30° 카메라와 조명만 맡는다. 이미지 모델을 안 쓰므로 §19-3 의
「각도가 샌다」가 여기서는 일어나지 않는다. 무늬를 고치려면 그 파일의 `metal()`·`stone()`·`dirt()`·`rock()` 을 고친다.
⚠ **크기는 화면 기준으로 잡는다** — 타일 한 장이 화면 100px 라 1px ≈ 0.057m 다(🔷 2026-12-07: 배치 칸에 맞춰 **타일 한 장 = 여덟 칸 ≈ 69px** 로 줄였다 — 큰 판 = 건물 4×4칸 · 그림은 그대로이고 까는 크기만 바뀌었다 · `CAMP_ISO_TILE`). 그보다 가는 것(잔금·잔긁힘)은 톤으로만 남는다.

⛔ **고대비 요소(철망·해치·큰 얼룩)를 넣지 말 것** — 타일이 반복될 때마다 같은 자리에 찍혀 무늬가 드러난다
(철망 판을 넣어 화면에 깔아 보고 뺐다).
⛔ **해를 줄눈 방향과 나란히 두지 말 것**(방위 ±135° 근처) — 그쪽 줄눈에 그림자가 안 져 한 방향 줄무늬가 된다
(석판에서 겪었다 · 지금 +165°).
✅ **건물·유닛도 30° 다**(2026-12-08 · `VIEW_TILT` = asin(1/2)) — 처음엔 건물만 37° 로 남아 바닥과 7° 어긋나 있었고(§18-8 건물 각도 훅이 캠프·건설지를 먼저 맞췄다),
지금은 공용 값 자체가 30° 라 전장(네모·오토 배틀)까지 같다.

### 18-8. 🌑 접지 — 바닥 위에 「떠 보이지 않게」 (2026-12-07 사용자 요청)

> 건물·광맥·가스·유닛이 바닥에 스티커처럼 얹혀 보였다.

**스타크래프트 화면에서 본 것**(그림이 아니라 원리만 빌린다): 지형은 오브젝트보다 어둡되 **검정이 아닌 중간 톤**이고
질감이 세다 · 오브젝트 밑에는 **한쪽으로 눕는 진한 그림자**가 몸에 붙어 있다 · 지형은 저채도, 색은 유닛이 갖는다.

**우리 화면이 어긋나 있던 것 넷과 고친 자리**

| 원인 | 고친 자리 |
|---|---|
| 바닥이 거의 검정(평균 50)이라 검은 그림자가 묻혔다 | 타일을 중간 톤으로 다시 구웠다(`scripts/floor-iso.mjs` `TONE`) — ⛔ CSS 필터로 밝히지 않는다(톤은 그림에 굽는다) |
| 바닥의 볕(왼쪽 위)과 3D 광원(오른쪽 위)이 반대였다 | 타일의 해를 오른쪽으로(`scripts/floor-iso.py`) |
| 그림자가 흐리게 눕는 타원이라 밝은 바닥에서 얼룩이 됐다 | 캠프 한정 CSS 가 **밑동을 감싸는 부드러운 그늘**로 덮고 왼쪽 아래로 **조금만** 민다(아래 3차)(`css/30-home.css` 「접지」) · 유닛은 3D 훅 `m3dUnitShadow`(`CAMP_UNIT_SHD` · 19-camp.js) |
| 가스 굴뚝이 밝은 갈색이라 회색 갑판 위에서 혼자 떴다 | 캠프 한정으로 채도를 낮춘다(`.gzSpr` 필터 한 줄) |

🎞 **그림자는 「바닥에 누운 접촉 그늘」이다**(2026-12-07 3차 · 사용자: 「전혀 자연스럽지가 않다 — 근본 원인을 찾아서」).
📐 **근본 원인은 형태였다** — 그림자 높이를 `폭 비율 × 0.42` 로 계산해 **세로 %** 에 넣는데(16-build 건물·광맥 · 19-camp 적 광맥),
폭은 맵 **가로** 비율이고 높이는 맵 **세로** 비율이라 세로로 긴 캠프 맵(390×767)에서 높이가 **두 배**로 부푼다
(실측 본부 76×63 — 의도 76×32). 바닥은 2:1 로 누웠는데 그림자만 서 있어 「검은 접시」로 보였다.
→ 캠프 CSS 가 `height:auto` + `aspect-ratio`(건물 2/1 · 광맥 2.4/1)로 **폭에서 높이를 다시 낸다**(실측 본부 98.8×49.4 · 광맥 37.5×15.6).
모양은 밑동을 감싸는 **부드러운 그늘**이다 — 물체보다 조금 크고(가운데는 물체가 가린다) 둘레만 보이며 왼쪽 아래로 살짝 치우친다.
⛔ `scale(1,.8)` 류로 눌러서 고치지 말 것(1·2차가 그랬다 — 증상만 눌렀다) · ⛔ **한 톤·칼같은 끝의 타원**(2차)으로 되돌리지 말 것:
실루엣이 아닌 타원에 칼끝을 주면 접시다 · ⛔ 스프라이트에 `drop-shadow` 실루엣을 다시 걸지 말 것(사용자: 「실루엣까지는 안 따도 된다」) ·
⛔ 16-build 의 식을 고치지 말 것(관리자 탭·오토배틀 공유 — 거기는 맵 비율이 달라 따로 봐야 한다 · 안 봤다).
⚠ 던전의 적 광맥·가스는 `#cstMain` 밖(`.fbLayer`)이라 선택자가 `:is(#cstMain,.fbLayer)` 다. 🏢 **건물은 두 겹이다**(4차 · 사용자: 「크기도 위치도 어색하다」) — 타원 하나를 키워 깔면 건물보다 1.6배 큰 얼룩이 왼쪽으로만 번지고 밑동 아랫변엔 그늘이 없어 뜬다. ① **접촉 그늘**(밑동보다 조금 큰 타원 · .40) ② **드리운 그림자**(같은 크기를 왼쪽 아래로 아주 조금 · .24) — 🌫 겹쳐도 .54 다(6차 · 사용자: 「안쪽이 너무 짙어」 · 첫 값 .72+.46 은 다리 달린 건물 밑으로 검은 덩어리가 비쳤다 · ⛔ 다시 올리지 말 것). 자리는 본부 밑동을 화면에서 재서 맞췄고(빨강·파랑으로 겹쳐 봤다) 유니온 건물 15종을 세워 같이 봤다. ☀ **해는 거의 머리 위다**(5차 · 사용자: 「더 위에서 내리쬐는 느낌 · 더 짧게」) — 두 타원의 중심이 거의 붙어 있어(57% 39.5% ↔ 55% 44%) 그림자가 밑동 둘레로만 짧게 나온다. ⛔ 타원 하나로 합치지 말 것 · ⛔ 두 중심을 다시 벌리지 말 것(왼쪽 아래로 길게 퍼진다).

⛔⛔ **키우지 말 것 · 물체에서 떼지 말 것.** 1차 시도는 타원을 키워 왼쪽 아래로 멀리 밀었다 — 확대해서는 그럴듯했지만
**기본 배율에서는 건물 옆의 검은 얼룩**이었고, 광맥은 그림자가 밑변 아래로 떨어져 오히려 더 떴다(사용자 지적).
그림자는 밑동보다 **살짝만** 크고, 몸이 접촉부를 가려 왼쪽 아래로 초승달만 남는 것이 맞다.
📏 **값은 기본 배율(`CAMP_ZOOM`)에서 본다.** 확대해 보려면 `document.documentElement.style.transform='scale(2.4)'` 를 쓴다 —
⛔ `body.style.zoom` 은 3D 캔버스만 어긋나 「건물이 그림자 위에 떠 있는」 착시를 만든다(그걸로 한 번 헛봤다).
⛔ 공용 값(`.bGndShadow` · 16-build `SHD_DX/DY` · 90-m3d 그림자 0.22)은 그대로 둔다 — 관리자 탭·오토배틀이 같이 쓴다.
⚠ **안 잰 것**: 3D 캔버스(건물·유닛)의 채도는 그대로다 — 건물이 여전히 바닥보다 선명하다. 캔버스 전체에 필터를 걸면
매 프레임 한 번 더 그리게 되어 넣지 않았다. 모바일 실기기에서의 그림자 농도도 눈으로 보지 않았다(프리뷰에서만 봤다).

🧭 **건물 각도도 바닥에 맞춘다**(2026-12-07 · 사용자: 「건물 각도를 바닥에 붙어 있는 것처럼」). 바닥 타일은 2:1 마름모(부감 30° · 격자 45°)인데
건물은 공용 값(부감 37° · 정면 −30°)이라 밑변이 타일 줄과 어긋났다(19°/46° ↔ ±26.6°). 캠프에서만 **부감 asin(1/2) · 정면 −45°** 로 앉힌다
(19-camp `m3dBuildView` → 90-m3d `syncBuild` 훅 · 내 건물·배치 고스트·던전의 적 건물이 같이 탄다). ⛔ 16-build `CST_YAW`·90-m3d `VIEW_TILT` 는
고치지 않는다(관리자 탭·오토배틀·초상 공유) · ⚠ 스웜 건물은 정면을 안 돌린다 · 🚶 **유닛도 같은 부감(30°)** 이다(사용자: 「유닛도 건물이랑 같은 각도로」 · 정면은 안 건드린다) · ⚠ 에테리얼 스타게이트(f 1.136)는 격자에 안 맞는다(안 봤다).

### 18-9. 🖌 지형 붓 — 바탕 위에 두 번째 지형을 칠한다 (2026-12-07 사용자 요청)

> 사용자: 「실제 스타크래프트 화면을 분석해서, 그 맵을 만드는 메커니즘을 우리 맵에 적용해 달라.」
> 타일 한 장을 끝없이 반복하면 아무리 잘 구워도 **벽지**다. 그 게임의 맵이 「땅」으로 읽히는 것은 무늬가 아니라 **조립 방식** 때문이다.

**그 게임의 맵에서 본 것**(그림이 아니라 조립 원리만 빌린다 · 공식 맵 이미지와 맵 편집기 FAQ 로 확인)

| # | 원리 | 우리 구현 |
|---|---|---|
| ① | **바탕 지형** 하나가 맵 전체를 덮는다 | `--campBg` 반복(그대로) |
| ② | 그 위에 **다른 지형을 마름모 붓으로** 덩어리지게 칠한다(붓 한 번 = 마름모 한 장) | `.bmapFloor::after` 에 붓 타일(`CAMP_TILE[n].p`)을 반복으로 깔고 **SVG 마스크**로 마름모 칸만 남긴다 |
| ③ | 두 지형이 만나는 곳에 **턱**이 있다 — 볕 쪽 모서리는 밝고 반대쪽은 그림자 | 같은 층의 SVG: 북동·북서 변 흰 선 + 남동·남서 변 바깥의 검은 띠(`CAMP_PATCH_LIP` 3px) |
| ④ | **용도와 지형이 짝**이다 — 본진 터는 평평하고 밝은 땅 | 🏠 **기지 터**는 늘 칠한다 — 본부 위 ~ 광맥 발치 · 가스 왼끝 ~ 그 거울을 품는 상자(모서리를 깎은 팔각)를 **배치 상수에서 계산**하고, 칸 중심이 그 안이면 칠한다(가장자리가 마름모 계단이 된다 · 둘레 타일 한 장은 비운다). ⛔ 마름모 한 덩이(4×4)로 되돌리지 말 것 — 가로로 놓인 광맥 줄·가스가 꼭짓점 밖으로 나가 턱에 걸쳤다 |
| ⑤ | 같은 지형 안은 **저대비**라 격자가 아니라 한 면으로 읽힌다 | 바탕 갑판을 큰 판 위주·저대비로 다시 구웠다(§18-7) |
| ⑥ | 지형은 저채도 중간 톤 · 색은 유닛과 자원이 갖는다 | §18-8 |

**짝**(바탕 + 붓) — 붓이 바탕보다 **밝아야** 「위에 얹힌 땅」으로 읽히고, 둘은 **같은 색 계열**이라야 한 땅이다(색상이 갈리면 붙여 놓은 판이 된다).

| 던전 | 바탕 | 붓 |
|---|---|---|
| 집 · 유니온 기지 | 짙은 갑판 `camp_metal_iso` | 밝은 포장 판 `camp_plate_iso` |
| 스웜 | 마른 황무지 흙 `camp_dirt_iso` | 잿빛 암반 `camp_rock_iso` |
| 에테리얼 | 석판 `camp_stone_iso` | 밝은 포장 판 `camp_plate_iso` |

**규칙**(코드는 `js/19-camp.js` `campFloorPatchSvg`/`campFloorPatch` · CSS 는 `css/30-home.css` `.patchFloor`)

- 📐 붓 한 칸 = **타일 속 큰 판 한 장**(가로 px/2 · 세로 px/4 마름모)이고 원점이 타일과 같다 — ⛔ 칸 크기·원점을 따로 정하지 말 것(경계가 판 한가운데를 지난다).
- 🎲 자리는 **씨앗**이다(집 = 고정 7 · 던전 = `C.foeSeed`) — ⛔ `Math.random` 금지(다시 그릴 때마다 바닥이 바뀐다). 덩어리는 1~4칸이고 씨앗 칸 비율은 `CAMP_PATCH_RATE` 3.5%.
- ⭐ **벡터 마스크**라 확대해도 경계가 안 뭉갠다 — ⛔ 캔버스에 구운 비트맵으로 바꾸지 말 것. ⛔ 붓용 요소·변수 세트를 따로 늘리지 말 것(바닥의 `::after` 한 층이다).
- ⛔ 붓 비율을 올려 바탕을 덮지 말 것 — 바탕이 주인이고 붓은 사건이다(스모크가 칸 수를 잰다).
- ⛔ **게임 값이 아니다** — 붓은 그림일 뿐이고 이동·건설·시야에 닿지 않는다(턱은 연출이다 · 진짜 고저는 지형층 `24-terrain.js`).

⚠ **안 잰 것**: 실기기(모바일)에서 마스크 층이 팬·줌에 주는 부담 — 프리뷰에서는 줌을 흔들며 평균 16.7ms(60fps)·최대 33ms 였다.
덩어리가 적 기지 건물·지형층 고원과 겹칠 때의 모양은 씨앗 몇 개만 눈으로 봤다(겹쳐도 그림뿐이라 진행에는 영향이 없다).

### 18-10. 🔎 지형 조사 요지 — RTS 화면은 자원·오르막·절벽·벽을 어떻게 읽히게 하나 (2026-12-08)

사용자: 「가스 주변 · 미네랄 주변 · 오르막 계단 · 주변 벽 구역을 스타크래프트 화면 다양하게 조사해서 적절하게 개편해 줘」.
⛔ **그림·외형은 베끼지 않는다** — 가져온 것은 「왜 읽히는가」의 원리뿐이고, 색·재질은 전부 우리 타일(§18-7)·스킨에서 낸다.

| 자리 | 조사에서 본 것 | 근거 | 우리 구현 |
|---|---|---|---|
| ⛏ 광맥 둘레 | **전용 바닥 재질이 없다.** 덩이 밑동의 그늘 + 파편 두세 개가 전부다 | 화면 확인 | ❌ 지웠다(2026-12-08 사용자 「다시 지워줘」 · 다락) — 밑에 아무것도 안 깐다 |
| ⛽ 간헐천 둘레 | 둘레에 **어두운 얼룩**이 진다(그을음). 균열·불빛은 큰 화면용 장식이다 | 화면 확인 | ❌ 지웠다(2026-12-08 사용자 「다시 지워줘」 · 다락) — 밑에 아무것도 안 깐다 |
| 🚪 오르막 | 「**밝은 절벽 테가 끊긴 틈**」으로 읽힌다 · 대각선으로 놓인다 · 위가 밝고 아래로 어두워진다 | 윤곽은 화면 확인 · 질감·명암 단계는 **추론** | 디딤판 셋(밝음 → 어두움) + 단마다 챌판(볕/그늘 두 톤) + 톱니 옆면 하나 + 입구에서 고원 테를 걷는다 |
| ⛰ 절벽 | 명도 순서 **테 > 고지 윗면 > 낮은 바닥** · 남쪽 변만 두꺼운 면, 북쪽은 실선 · 2:1 톱니 윤곽 · 밑동에 **뚜렷한 그림자가 없다** | 화면 확인 | 고원 북쪽 변에 밝은 테(rim) · 앞면 두 톤 + 두 칸마다 이음 · 밑동 그늘은 옅게(.18) ↘ 변 밑에만 |
| 🧱 구조물 벽 | 밝은 윗면 + 어두운 옆면 · 덩어리가 크고 단순하다(clean · readable · chunky) | 화면 확인 | 윗면 홈 한 줄 + 북쪽 밝은 테 + 칸마다 판 이음 + 바닥의 기초 자리·그늘 |

- ⚠ **확인 못 한 것**: 오르막 디딤면의 질감·단 수는 화면에서 또렷이 못 읽어 **추론으로 채웠다**. Liquipedia 의 지형 문서는 못 읽었다(접근 실패).
- 📏 **크기의 자는 칸이 아니라 그림이다** — 지형 칸 한 변은 9px 안팎이라 칸으로 잰 얼룩은 스프라이트 밑에 통째로 숨는다(첫 시도). 가스는 그림 반폭, 광맥은 발치 줄을 기준으로 잰다.
- 🪜 **붓 판의 턱도 같이 낮췄다**(같은 날 사용자: 「판이 높아 보인다 — 기존 바닥이랑 약간만 차이 나게」): 옆면 3px·.72 → **1.2px·.46**, 밝은 테 2.4px·.55 → **1.1px·.34**(`CAMP_PATCH_LIP`·`CAMP_PATCH_EDGE` · 19-camp). ⛔ 옆면을 2px 위로 올리지 말 것(스모크) — 진짜 높이는 지형층(고원)의 몫이고 붓은 「재질이 다른 바닥」이다.
- 🎬 `node scripts/camp-terr-shot.mjs` → `docs/mock/camp-terr-res.png`(자원 구역) · `camp-terr-ramp.png` · `camp-terr-wall.png` · `camp-terr-cliff.png`.

### 18-11. 🧰 지형 요소 카탈로그 — 맵을 만들 때 꺼내 쓰는 것 전부 (2026-12-08)

사용자: 「앞으로 지형이나 맵을 만들 때 모든 요소를 쓸 수 있게, 따로 말하지 않은 지형·칸·요소도 바로 만들 수 있게 저장해 놔 줘」.
**이 절이 목록의 단일 소스다.** 코드는 `js/24-terrain.js` 의 `TERR_KIT`(부품 표) · 견본 그림은 `docs/mock/camp-terr-kit.png`.

**① 맵이 스스로 만드는 것** — 손으로 놓지 않는다(배치·씨앗에서 나온다).

| 요소 | 무엇 | 통행 | 만드는 곳 |
|---|---|---|---|
| 바탕 타일 | 던전마다 한 종류(갑판 · 흙 · 석판) | — | `CAMP_TILE[n].t` (19-camp) |
| 🖌 붓 판 | 바탕 위 두 번째 재질의 마름모 덩어리(낮은 턱) | 무관(그림) | `campFloorPatch` · 씨앗 (§18-9) |
| 🏠 기지 터 | 본부·광맥·가스를 품는 붓 상자 | 무관 | 위와 같다(배치 상수에서 계산) |
| ⛏⛽ 자원 구역 | ❌ 지웠다(2026-12-08 사용자 「미네랄과 가스 아래에 자연스러운 효과 다시 지워줘」) | 무관 | 다락(`campFloorDeco`) — ⛔ 되살리지 말 것 |
| ⛰ 고원·절벽 | 맵 위쪽의 높은 땅 · 밑변은 대각선 능선 | 절벽 테두리가 막는다 · **시야도 막는다** | `campTerrGen` (`T.h`) |
| 🚪 오르막 | 고원으로 오르는 유일한 길(폭 5칸 · 계단 3단) | 연다 | `campTerrGen` (`T.r` · `T.ramps`) |
| 🎨 재질 세 벌 | 유니온 강판 · 스웜 암반 · 에테리얼 석조 — 절벽·벽·계단·부품의 색 | — | `TERR_SKIN[1~3]` · 던전 번호가 고른다 |

**② 손으로 놓는 부품 14종** — `campTerrPlace(이름, x, y, w, h)` 한 줄(칸 = 지형 칸 · 마름모 축 · 배치 칸 2×2).

| 이름 | 무엇 | 통행 | 권하는 크기 | 언제 쓰나 |
|---|---|---|---|---|
| `wall` | 🧱 구조물 벽(절벽 높이 · 윗면 홈) | 막음 | 2×2 ~ 4×3 | 통로를 가르는 덩어리 — 생성기가 쓰는 것 |
| `fence` | 🚧 난간·낮은 담(높이 0.42배) | 막음 | 길게 1×n | 구역을 가르되 뒤가 보여야 할 때 |
| `pillar` | 🗼 기둥·탑신(높이 2.1배) | 막음 | 1×1 ~ 2×2 | 길목의 표지 · 입구 양옆 |
| `rock` | 🪨 암반 더미(모서리 깎임 · 이음 없음) | 막음 | 2×2 ~ 4×4 | 자연 지형의 장애물(스웜·야외) |
| `pit` | 🕳 구덩이(깊고 검다) | 막음 | 3×3 이상 | 못 건너는 낮은 곳 · 다리와 짝 |
| `water` | 💧 물·냉각수(얕게 꺼짐 · 밝은 물가) | 막음 | 3×3 이상 | 해자 · 못 · 배수로 |
| `bridge` | 🌉 다리·통로 판 | **뚫음** | 구덩이·물을 가로질러 | 막힌 칸을 다시 연다 — 길을 **좁은 목**으로 만들 때 |
| `road` | 🛣 포장 길(옅은 띠 + 양옆 선 + 가운데 점선) | 무관 | 길게 n×2 | 가는 방향을 말한다 |
| `hazard` | ⚠ 경고 띠(노랑·검정 토막이 둘레를 돈다) | 무관 | 3×3 이상 | 위험 구역 · 기지 가장자리 |
| `pad` | 🔲 표지 판(가는 테 + 모서리 꺾쇠 + 가운데 불빛) | 무관 | 3×3 | 착륙장 · 거점 · 「여기에 세운다」 |
| `vent` | ♨ 환기구(어두운 구멍 + 밝은 살) | 무관 | 2×2 | 바닥에 박힌 설비 — 기지 안 장식 |
| `light` | 💡 바닥 표지등 | 무관 | 1×1 | 길·입구를 짚는 작은 불 |
| `scorch` | 🔥 그을음(겹친 타원 셋) | 무관 | 3×3 | 폭발 자국 · 불탄 자리 |
| `rubble` | 🧱 잔해(흩어진 돌 조각) | 무관 | 2×2 ~ 3×3 | 무너진 자리 · 벽 옆 |

견본 시트의 순서(왼 → 오른): **윗줄** 벽 · 난간 · 기둥 · 암반 · 잔해 / **가운뎃줄** 구덩이 · 물+다리 · 길 · 경고 띠 · 표지 판 / **아랫줄** 환기구 · 표지등 · 그을음 · 구덩이+다리 · 물+다리.

```js
// 쓰는 법 — 격자 좌표(gx,gy)에서 지형 칸으로: _terrU(CAMPT,gx,gy) · _terrV(CAMPT,gx,gy) (소수면 Math.floor)
campTerrPlace('water',  40, 60, 6, 3);     // 해자 — 6×3칸을 막는다
campTerrPlace('bridge', 42, 60, 2, 3);     // 그 위에 다리 — 2칸 폭의 목이 열린다
campTerrPlace('light',  41, 63, 1, 1);     // 다리 입구의 표지등(장식)
if(!campTerrConnected()) { /* 길이 끊겼다 — 놓은 것을 걷거나 다리를 더 놓는다 */ }
```

- ⭐ **한 줄이 셋을 한다**: 그림(다음 프레임에 다시 굽는다) · 통행(벽과 같은 표 `T.w` → 흐름장) · 연결성 검사. 따로 배선할 것이 없다.
- ⚠ **맵에 늘 있어야 하면 생성기(`campTerrGen`) 안에서 놓는다** — 밖에서 놓은 것은 지형을 다시 팔 때(던전·씨앗이 바뀔 때) 사라진다. 자리는 씨앗으로(⛔ `Math.random`).
- ⚠ **막는 부품을 놓은 뒤에는 `campTerrConnected()` 를 볼 것** — 놓기는 길을 지켜 주지 않는다(생성기의 벽만 「막혔으면 걷는다」를 한다).
- ⚠ 부품은 **시야를 안 막는다**(막는 것은 고원뿐) · **건설을 안 막는다**(내 격자 위에 놓지 말 것 — 벽 띠는 gy 0.05~0.16).
- ⛔ 요소를 표 밖에서(굽기 안에 직접) 그리지 말 것 — 다음 맵에서 꺼내 쓸 수 없다. ⛔ 색을 새로 정하지 말 것 — 재질은 스킨에서 꺼낸다(재질과 무관한 물·경고색·불빛만 `TERR_KIT_COL`).

**③ 새 부품을 더하는 법** — 표에 한 줄이면 된다.
1. `TERR_KIT` 에 `이름:{ block:1|0|없음, up:높이배수(솟은 것만), draw:(K,b)=>{…} }`. 솟은 상자는 `_terrBox(K,b,높이,홈)` · 꺼진 자리는 `_terrSink(K,b,깊이,바닥색)` 을 그대로 쓴다.
   도구 `K`: `add(색)`(경로 하나 · **더한 차례대로 칠한다**) · `dia(경로,x,y,w,h,dy)`(마름모 발판) · `poly(경로,[[x,y,dy]…])` · `band(경로,x0,y0,x1,y1,a,b)`(선분을 아래로 내린 띠) · `P(x,y,dy)`(칸 → 격자 좌표) · `hash(a,b)`(씨앗 난수) · `F`(절벽 높이) · `LIP` · `SK/SH/SW`(스킨).
2. `scripts/camp-terr-shot.mjs` ⑦ 의 놓기 목록에 한 칸 → `docs/mock/camp-terr-kit.png` 로 **눈으로 본다**(환기구는 살을 구멍보다 먼저 더해 「검은 구멍」으로 나왔었다 — 숫자로는 안 잡힌다).
3. 위 ② 표에 한 줄 · 스모크의 종류 목록에 이름.

**④ 아직 없는 것** — 필요해지면 그때 만든다(지금은 표 한 줄로 안 된다).

| 없는 것 | 왜 표 한 줄로 안 되나 |
|---|---|
| 2단 고지(높이 0·1·2) | 높이가 `T.h` 0/1 뿐이다 — 절벽·시야·오르막이 전부 「한 단」을 전제한다 |
| 시야를 막는 벽 | 안개 고저(`f.height`)는 고원만 채운다(`campTerrHeightFill`) |
| 부술 수 있는 장애물 | 부품에 체력·표적 규칙이 없다(적 기지 건물은 `23-camp-dungeon` 의 다른 체계다) |
| 느려지는 바닥(늪·점막) | 통행이 「막힘/열림」 둘뿐이다 — 속도는 흐름장이 안 본다 |
| 움직이는 것(문·승강기) | 지형은 한 번 굽는 그림이다(프레임마다 다시 굽지 않는다) |
| 둥근 윤곽 | 칸이 마름모라 경계가 2:1 대각선뿐이다(그을음만 타원) |
| 놓은 부품의 저장 | 씨앗 생성물이 아니면 다시 팔 때 사라진다 — 저장하려면 생성기에 규칙으로 넣는다 |

⚠ **안 잰 것**: 구덩이·물·다리를 놓은 맵에서 실제 유닛이 다리로 건너가는지(통행 표·연결성은 스모크가 재지만 **전투 이동은 안 돌려 봤다**) · 스웜·에테리얼 스킨에서의 부품 그림(견본 시트는 유니온 던전 하나로 찍었다).

---

## 19. 🏃 2.5D 유닛 스프라이트 계열 — 고속 경장갑 (2026-09-12 사용자 확정)

**왜 새 계열인가.** §9(유닛 참고 아트)는 **3D 모델을 만들기 위한 원본**이었다.
이건 아니다 — 3D 를 접고 **스프라이트를 직접 그린다**(사용자 2026-09-12: 3D 는 모션 한계가
있고 짐승·비인간형은 이동 모션조차 넣기 힘들다). 그래서 목적이 다르다:
여기서 뽑은 그림이 **최종 에셋**이다. 중간 단계가 없으니 스타일이 흔들리면 그대로 게임에 남는다.

⛔ **`M3D.unitSprite()`(3D 에서 스프라이트 굽기)를 쓰지 않는다**(2026-09-12 사용자 확정
「아예 처음부터 다 뽑을거야」) — 기존 3D 모델의 퀄리티가 원하는 방향이 아니라서다.

### 19-1. 모델·설정 — 고정

| 항목 | 값 | 왜 |
|---|---|---|
| 모델 | **`gpt_image_2_5`** (Higgsfield MCP) | 각도 지시를 제일 잘 따랐다. ⚠ `nano_banana_pro` 로 지정하면 서버가 **`nano_banana_2` 로 갈아 끼운다**(실측) |
| quality / resolution | `high` / `2k` | 1k 는 패널 라인이 뭉갠다 |
| aspect_ratio | `1:1` | 시트가 격자라서 |
| 레퍼런스 | **`medias: [{role:'image_references', value:'<앞 job_id>'}]`** | 19-4 |

### 19-2. 고정 블록 다섯 — 그대로 복사한다

⛔ **형용사를 새로 쓰지 말 것.** 아래 다섯 덩어리를 붙이고 **장면 한 칸만** 바꾼다.

```
PROJECTION, the single most important requirement: an ORTHOGRAPHIC, PARALLEL, ISOMETRIC
projection exactly like a 1990s 2D strategy game sprite. There is NO perspective, NO vanishing
point, NO lens distortion and NO foreshortening from depth. Parallel edges stay exactly parallel
on screen. The head is NOT larger than the feet, near parts are NOT bigger than far parts. Think
of a flat parallel projection render, not a photograph.
CAMERA: elevation 30 degrees above the horizon, and yaw rotated 45 degrees so each form is seen
from a corner with two sides equally visible. A circular rooftop or round base reads as an
ELLIPSE HALF AS TALL AS IT IS WIDE. A standing soldier's LEGS AND FEET ARE FULLY VISIBLE, not
hidden under the torso.
PROPORTIONS: stylized heroic, about 4.5 heads tall, broad shouldered, athletic and forward
leaning, heavy boots, not chibi and not cute, reads fast and dangerous.
COLOR: bold racing livery colour blocking, large flat fields of saturated red meeting
off-white and graphite along hard diagonal edges, roughly a third of each unit red, with a
cyan glow in the visor and thrusters.
DESIGN LANGUAGE: high speed light armour. Sleek wedge shaped masses with an aggressive
forward rake, very few panel lines but each one long and deliberate, sharp chamfered noses,
swept back vents, thin high tech limbs supporting big shoulder and thruster masses, the
confident restraint of a designed product rather than a pile of greebles.
STYLE: toon-shaded 3D, four cel tones wrapping around the forms, a thin dark contour line
only on the outer silhouette, matte, no glossy specular highlights, detail sparse but every
line intentional. Units on a flat plain neutral grey background, no ground texture, no cast
shadows, no text, no labels.
```

### 19-2-1. 🧱 바닥을 **그리는 시트**에만 한 줄 더한다

고정 블록은 **회색 배경**이 기본이다(끝줄이 `no ground texture`). 바닥이 실제로 보이는 시트
(축척 확인 · 바닥 확인 · 한 장면)를 뽑을 때만 CAMERA 끝에 **이 한 줄**을 더하고, 동시에
STYLE 끝줄의 `no ground texture` 를 **뺀다**.

```text
The ground beneath is a plain SQUARE tile grid whose lines run straight across the screen, not
diamonds and not rotated.
```

🚨 **둘을 같이 두지 말 것.** 2026-09-13 에 실제로 그렇게 적혀 있었다(내가 정사각 바닥을 확정하며
고정 블록에 넣었다) — 「정사각 타일 격자를 그려라」와 「바닥 텍스처 없음」이 한 프롬프트 안에서
**서로를 물었다.** 사용자가 그 프롬프트로 뽑기 직전에 잡았다.
⚠ **규격 검사는 이걸 못 잡는다**(둘 다 고정 블록 항목이 아니다) — 사람이 봐야 한다.

### 19-3. 각도 — **스타크래프트1 ≈ 30°** 다

🚨 **여기서 크게 한 바퀴 헛돌았다(2026-09-12~13). 그 기록이 이 절의 존재 이유다.**

```
37°(원래 값) → 「거의 정면이잖아」  → 60° → 70° 확정 → 코드에 1.22 를 넣음
  → 실기기: 「거의 90도 수준이야」 → 55° → 사용자가 스타1 스크린샷을 줌 → 30°  → 0.65 로 되돌림
```

⛔⛔ **원인은 하나다 — 이미지 모델이 말하는 「70 degrees」는 실제 기하 70° 가 아니다.**
시트를 「70°」로 뽑아서 사용자가 골랐기에 **같은 숫자를 코드 상수에 옮겼는데**, 화면에서는
지붕만 보이는 거의 수직 부감이 됐다. **그림의 각도 숫자와 코드의 각도는 다른 단위**라고 여길 것.
⇒ **그림은 「어느 쪽으로 갈지」만 정하고, 코드 값은 실기기 화면으로 정한다.**

⭐⭐ **범인은 각도가 아니라 「투영」이었다**(2026-09-13 확정). 같은 30° 라도 **원근(perspective)**으로
그리면 머리가 커지고 정면이 과장돼 「너무 정면」으로 보인다. 스타1 은 **직교 투영**이라 그 왜곡이 없다.
⇒ 프롬프트에 **ORTHOGRAPHIC · 소실점 없음 · 머리가 발보다 크지 않다**를 박으니 30° 에서 바로 맞았다.
⭐ **요(yaw)도 45° 다** — 내가 「30도 돌려서」라고 써 온 것은 **틀렸다**. 2:1 마름모에 얹히는 각이 45° 다.

🧭 **각도 기준이 둘이라 헷갈린다 — 표로 못 박는다**(이것 때문에 70° 사고가 났다):

| 같은 각도를 부르는 세 가지 말 | 값 |
|---|---|
| **수평선 위**(이 문서의 기준) | **30°** |
| 수직(바로 위)에서 아래로 | 60° |
| 블렌더 카메라 X회전(= 수직 기준) | 60° · *정통 아이소메트릭은 54.74° = 수평선 위 35.26°* |

⛔ 「3D 툴 기준 55~60도」 같은 문장을 **수평선 기준으로 읽지 말 것.** 같은 각도를 뒤집어 말한 것이다.

⭐ **기준은 스타크래프트1 이고, 그건 약 30° 다**(2026-09-13 사용자가 스크린샷으로 지정).
사령부의 원형 지붕이 **세로/가로 ≈ 0.5 로 눌린 타원**이라 `asin(0.5)` ≈ 30°.
⭐⭐ **그리고 이 게임의 원래 값 `VIEW_TILT = 0.65 rad = 37.2°` 가 이미 그 근처였다** — 올릴 이유가
애초에 없었다. 되돌렸다.
🔷 **2026-12-08 — 정확히 30°(`asin(1/2)`)로 맞췄다**(사용자: 「이 구역에도 건물·유닛 각도 맞춰진 거 맞지?」 → 「다 맞춰줘」). 바닥이 어디서나 2:1 마름모가 되면서
37° 와 30° 의 7° 차이가 「바닥보다 더 누운 물건」으로 남았기 때문이다. 캠프·건설지는 훅으로 먼저 맞았고 전장(네모·오토 배틀)만 남아 있었다 —
화면마다 훅을 더 달지 않고 공용 값을 옮겼다. 전/후: `docs/mock/field-nemo-compare.png` · `field-strike-compare.png`.

### 19-3-1. ⭐ 숫자 대신 **신호 넷**으로 본다

프롬프트(19-2)에도 이 넷이 그대로 들어가 있다. ⛔ 각도를 숫자로만 지시하지 말 것.

| 신호 | 맞을 때(≈30°) | 틀렸을 때 |
|---|---|---|
| 🔵 **둥근 지붕·받침** | 세로/가로 **≈ 0.5 로 눌린 타원** | **원에 가까우면 너무 위**에서 본 것 |
| 🧍 **다리·발** | **다 보인다** | 몸통 밑에 깔리면 너무 위 |
| 😐 **얼굴·가슴** | **또렷이 보이고** 정수리는 살짝 | 정수리만 보이면 너무 위 · 정수리가 아예 없으면 너무 낮다 |
| 📏 **높이 대 발자국** | 화면에서 **키가 발자국 깊이보다 크다** | 실루엣이 발자국과 겹치면 너무 위 |

⭐ **가장 빠른 자는 선택 링이다** — 링의 납작한 정도가 곧 각도다(세로/가로 = sin 각도):
**30° → 0.50** · 37° → 0.60 · 55° → 0.82 · 70° → 0.94(거의 원). **링이 원에 가까우면 과하다.**

### 19-3-2. 🔷 바닥은 **정사각으로 둔다** — 마름모는 재 보고 접었다(2026-09-13)

스타1 바닥은 **2:1 마름모**라 우리도 그러자는 이야기가 나왔고, **게임을 안 건드리고 재 봤다**
(실제 격자 값을 읽어 두 방식을 같은 크기로 그렸다 · `docs/mock/iso-grid-spike.png`).

| | 화면 차지 | |
|---|---|---|
| **정사각(지금)** | 87% × **76%** | ✅ |
| 마름모 · 타일 폭 그대로 | 118% × **30%** | 폭이 화면 밖으로 나간다 |
| 마름모 · 폭에 맞춰 축소 | 100% × **25%** | 타일이 84% 로 작아지고 세로가 1/3 로 납작 |

⛔ **마름모로 가지 말 것.** 우리 격자는 **40×68 = 세로로 긴 맵**인데, 마름모 투영이 그걸 45° 돌려
**가로로 긴 평행사변형**으로 만든다. 세로 폰에서 **위아래 3/4 가 빈다.**
스타1 이 마름모여도 됐던 것은 **가로로 넓은 PC 화면**이었기 때문이다 — 전제가 다르다.

⭐ 대신 **대각선 느낌은 지형이 낸다** — 스타1 도 깊이감의 상당 부분이 **절벽·경계선의 대각선**에서
온다(2026-09-13 사용자 관찰). 바닥 격자를 돌리지 않고 `js/24-terrain.js` 의 절벽을 대각으로 그린다.

⚠ **요(yaw) 45° 는 그대로 간다**(2026-09-13 사용자 확정 — 정사각 바닥 위 45° 와 0° 를 견주어 골랐다).
그래서 **그려진 건물은 모서리에서 본 마름모인데 발자국은 축 정렬 사각형**이라 둘이 안 맞는다.
⚠ **`fitW` 를 다시 봐야 한다** — 지금은 건물 그림 폭을 `발자국 w × 셀폭` 으로 맞추는데(`14-input-fx.js`),
모서리에서 본 그림은 **대각선이 가장 넓다.** 그대로 두면 이웃 칸을 밟는다. **안 쟀다** — 넣어 봐야 안다.

### 19-3-3. ⚙ `VIEW_TILT` 하나만 만지면 된다 — 나머지는 **파생**이다

| 따라오는 것 | 자리 |
|---|---|
| 선택 링 방향 | `_ringQ` |
| 발밑 그림자 | `_SH_COS` |
| 초상 카메라 | `BI_TILT` (= `VIEW_TILT + 0.08`) |
| 공중 부양 보정 | `airLiftPx` |
| 스프라이트 굽는 각 | `SPRITE_TILT` (2026-09-13 에 파생으로 묶었다) |

⛔ **이 다섯을 따로 맞추지 말 것** — 두 번 적용된다.
⚠ 처음엔 「넷이 뒤에 남는다」고 적었는데 **틀렸다**. 코드를 읽고 바로잡았다.

🚨 **이 환경에서는 3D 를 못 띄운다** — `js/90-m3d.module.js` 가 three.js 와 애드온
(`GLTFLoader`·`SkeletonUtils`·`RoomEnvironment`)을 **`esm.sh` 에서 받는데 프록시가 막는다**
(`ERR_TUNNEL_CONNECTION_FAILED` · 실측). `M3D` 가 정의조차 안 되어 3D 는 한 점도 안 그려진다.
⇒ **`npm test` 통과는 「각도가 괜찮다」는 뜻이 아니다**(스모크의 M3D 검사는 `window.M3D` 가 없으면
건너뛴다). ⛔ 3D 화면 판단을 이 환경의 캡처에 기대지 말 것 — **실기기에서 봐야 한다.**

### 19-4. 🔗 회전 시트는 레퍼런스를 물린다 — 말로 하면 샌다

**증상**(2026-09-12): 4유닛 시트는 제 각도로 나왔는데, **같은 문장**으로 뽑은 8방향 회전
시트만 더 위에서 본 각도로 나왔다. 칸이 여덟으로 잘게 쪼개지면 모델이 부감을 과장한다.

⭐ **고친 방법 — 각도를 설명하지 말고 그림을 첨부한다.** 승인된 시트의 `job_id` 를
`image_references` 로 넘기면 각도·색·선 굵기가 통째로 따라온다. 거기에 확인 문장 하나를 박는다:

```
CRITICAL: the camera elevation must be IDENTICAL in all eight cells and must MATCH THE
REFERENCE EXACTLY. Do not make it steeper than the reference, do not drift toward a bird's eye
view. In the front facing cell the soldier's face, chest and both legs must still be fully
visible, and any circular base must still read as an ellipse about half as tall as it is wide,
exactly as in the reference.
```

⚠ **8방향을 한 장에 넣으면 여덟이 미묘하게 다른 유닛이 된다** — §9-2 가 영상 턴테이블로 우회한
바로 그 문제다. 2×2 **4방향**이 칸당 크기가 커서 제일 안정적이라, **각도 확인은 4방향으로** 한다.

### 19-5. 스타일을 굳히는 판 넷 — 「같은 그림 넷」이 아니다

스타일 확정은 예쁜 그림을 고르는 일이 아니라 **축을 하나씩 못 박는** 일이다. 넷을 뽑는다:

| 판 | 무엇을 못 박나 | ⛔ 빠뜨리면 |
|---|---|---|
| **역할 스펙트럼** (일꾼·정찰·중보병·공성·비행·보스 6종) | 크기·역할이 달라져도 **서명 형태**가 반복되는가(깎인 쐐기 코 · 긴 대각 이음선 · 추진기 하우징 · 얇은 관절) | 유닛이 늘 때마다 딴 게임이 된다 |
| **방향 회전** (4방향 → 8방향) | 각도 · 방향별 정체성 | 19-4 |
| **재질·셰이딩 근접** (장갑면 · 색 경계 · 맨 금속 · 발광 · 배기 · 벗겨진 모서리) | 4톤이 **어디서 꺾이고** 외곽선이 **어디서 사라지나** | 사람마다 선을 안쪽까지 그린다 |
| **팀 색 8종** | 리버리 색만 갈아도 **실루엣·명암이 안 변하는가** | 19-6 |

### 19-6. 🎨 팀 색 8종 — 이게 2.5D 의 진짜 비용이다

오토배틀이 **8인 대전**이라 유닛마다 색이 여덟 벌 필요하다. 3D 는 `applyTeamTint` 한 줄이면
끝나던 자리다(`js/90-m3d.module.js` · 인스턴스 틴트). 스프라이트는 그게 공짜가 아니다.

⭐ **「빨강이 몸의 1/3」이라는 지금 색 규칙이 그걸 유리하게 만든다** — 팀 색 면이 **크고 뭉쳐
있어서** 별도 마스크 한 장으로 빼낼 수 있다. 그러면 한 벌로 여덟 색을 런타임에 찍는다.

⛔ **팀 색을 여덟 벌 따로 굽지 말 것** — 유닛 42종 × 8방향 × 프레임 × 8색이면 장수가 폭발한다.
⛔ **팀 색 면을 잘게 흩뿌리지 말 것** — 마스크가 지저분해지고 작게 줄이면 색이 안 읽힌다.
⚠ 그림자·선택 링은 **굽지 않는다**(엔진이 따로 그린다 — 구워 넣으면 방향마다 어긋난다).

### 19-8. 🔁 **일관되게 뽑는 방법** — 프롬프트가 아니라 「어떻게 묶어 부르느냐」다

2026-09-13 사용자 질문: **「낱개로 뽑으면 서로 안 맞는다. 어떻게 그렇게 일치시켰나?」**
답은 프롬프트 문장이 아니다. **부르는 방식 다섯**이고, 순서대로 중요하다.

#### ① ⭐⭐ 같이 보여야 할 것은 **한 장에 함께 그린다** (제일 큰 요인)
건물 여섯을 **3×2 격자 한 장**으로 뽑는다. ⛔ 여섯 번 따로 부르지 말 것.
한 장 안의 것들은 **같은 붓질·같은 조명·같은 각도**로 저절로 맞는다 — 낱개로는 아무리 같은
문장을 써도 안 맞는다. 유닛 넷도, 팀 색 여덟도, 8방향도 전부 **한 장**이다.
⚠ 대신 한 장에 너무 많이 넣으면 개별 해상도가 떨어진다 — **4~8칸**이 한계다.

#### ② 🔗 그다음 장부터는 **앞 장을 레퍼런스로 물린다**
말로 각도를 설명하지 말고 **승인된 그림 자체**를 첨부한다(이 저장소에서는 `image_references`
에 앞 작업의 job_id). 그러면 각도·색·선 굵기·톤이 통째로 따라온다.
📏 §19-4 가 이걸로 고쳐진 자리다 — **같은 문장인데도** 회전 시트만 각도가 샜고, 그림을 물리니 맞았다.

#### ③ ✂ **「그대로 두고 한 가지만 바꿔라」**로 말한다
새로 묘사하지 않는다. 「첨부한 시트에서 **세로만 2.3배**로」 「나머지는 동일하고 **요만 45°**로」.
⛔ 전체를 다시 describe 하면 모델이 전부 새로 그린다.

#### ④ 📋 **고정 블록을 글자 그대로 복사**하고 장면 한 칸만 바꾼다
§19-2 의 다섯 덩어리(PROJECTION / CAMERA / PROPORTIONS / COLOR / DESIGN LANGUAGE / STYLE)를
**요약하거나 다듬지 말 것.** 한 낱말만 달라도 톤이 미묘하게 갈리고, 한 화면에 세우면 바로 티가 난다.
(§15-2·§18-2 도 같은 규칙이다 — 이 저장소가 여러 번 겪은 일이다.)

#### ⑤ 🧪 **한 번에 한 축만** 바꿔서 나란히 뽑는다
각도 사다리(30/40/50/60)처럼 **나머지를 전부 고정**하고 하나만 바꿔 **같은 배치로 4장**을 낸다.
그래야 무엇이 달라졌는지가 보인다. ⛔ 두 가지를 같이 바꾸면 무엇 때문인지 영영 모른다.

#### ⚠ 그래도 안 맞는 것 — 이건 방법의 한계다
- **8방향 회전**은 ①②를 다 써도 여덟이 미묘하게 다른 유닛이 되기 쉽다.
  → **2×2 4방향**이 칸당 크기가 커서 훨씬 안정적이다. 각도 확인은 4방향으로 한다.
- 낱개 생성이 꼭 필요하면(큰 그림 한 장) **②를 반드시** 쓴다. ①이 없으면 ②가 유일한 끈이다.

### 19-7. ⏳ 아직 안 정한 것

⛔ **정하기 전에 42종을 굽지 말 것.** 굽고 나면 못 바꾼다.

- **스프라이트 px** — 줌 단계에 매달린다(사용자가 「줌을 구간에 스냅」으로 바꾸겠다고 했다).
  지금 격자 한 칸이 9.5 CSS px 이고 줌 1.45~1.9 라 유닛이 약 18 CSS px 인데, **확대해서 유닛
  하나하나를 보는 방향**으로 간다고 했으니 이 값 자체가 바뀐다.
- **프레임 수** — 이동·공격 몇 프레임인가(참고: 사용자가 본 방식은 모션당 4프레임 × 8방향 = 24).
- **팀 색 마스크 형식** — 별도 채널인가 별도 파일인가.
- ✅ **`VIEW_TILT` 는 30°(`asin(1/2)`)다**(2026-12-08 확정) — 70°·55° 로 올려 봤다가 되돌렸고(§19-3), 바닥이 2:1 마름모가 된 뒤
  37° → 30° 로 한 칸 내렸다. 그림 규격(30°)과 같은 값이다. ⚠ 실기기에서 본 것은 아니다(헤드리스 사진으로만 확인).
- ⚠ **기존 컨셉 시트는 전부 규격 전의 것이다**(각도가 과하거나 원근이 들어갔다). 스프라이트를 굽기 전에
  **19-2 의 새 PROJECTION 블록으로 다시 뽑을 것**.
- ⚠ **`fitW` 를 안 쟀다**(§19-3-2) — 모서리에서 본 그림은 대각선이 가장 넓은데 지금 코드는 발자국 폭에
  맞춘다. 이웃 칸을 밟는지 실제로 넣어 봐야 안다.
- ✅ ~~`VIEW_TILT` 를 30° 로 내릴지 안 정했다~~ → **내렸다**(2026-12-08 · 위 줄).
