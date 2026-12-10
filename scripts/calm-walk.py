# 걷기 클립 「뒤뚱거림」 줄이기 — 이미 구운 걷기 GLB 를 읽어 **몸의 좌우 흔들림만** k 배로 줄이고 다리는 IK 로 다시 푼다
#   (2026-12-10 사용자 「움직일 때 약간 뒤뚱뒤뚱 — 부자연스럽다」)
#   쓰는 법: blender -b -P scripts/calm-walk.py -- 입력폴더 출력폴더 k=0.4 [check=1] 파일이름.glb …
#   ① 다리가 아닌 뼈(몸통·머리·팔·꼬리)는 세상 기준 회전을 주기 평균에서 벗어난 만큼 나눠 **옆 기울기(앞뒤 축)·비틀기(세로 축)만 k 배** —
#      앞뒤 숙임(좌우 축)·위아래 출렁임·팔 앞뒤 흔들기는 그대로 · 뿌리 뼈의 옆 밀림(세상 X)도 k 배
#   ② 다리 = 표 LEGS 의 끝 뼈(머리를 원래 자리에 붙들고 세상 회전도 붙든다) + 그 위 cc 마디를 IK 로 다시 푼다 → 디딘 발은 원래 자리 그대로
#      끝 뼈 = 발(발목) 또는 굽는 스크립트가 단 발끝 보조 뼈 EFF_* · 붙들 뼈(lock) = 그 다리의 발·발가락(원래 굽기에서 회전을 복사하던 뼈)
#   ③ k=1 로 돌리면 원래 클립과 같아야 한다(check=1 이 뼈 위치 차이의 최대를 찍는다 — 틀 검사)
#   끝에 REACH(발이 원래 자리에서 벗어난 최대 거리)를 찍는다 · 쉬는 자세·크기·걸음 빠르기는 안 바뀐다(RUN_SCALE_OVR·RUN_GAIT 그대로 ·
#      three 가 재는 뼈 머리 범위가 전후 같다 — 실측)
#   ⚠ 함정 셋(k=1 검사로 잡았다): ① mathutils 4D Vector.normalize() 는 앞 세 성분만 나눈다 → 사원수 평균은 float 로
#      ② glTF 가져오기는 장면 fps(24)로 키를 놓는다 → 파일의 fps 를 먼저 읽어 맞춘다(30·60)
#      ③ 가져온 사람 리그의 다리 뼈 꼬리는 엉뚱한 곳(수십 m)이라 IK 가 안 풀린다 → 꼬리 = 아래 뼈 머리로 고치고 자세를 그만큼 되돌려 준다
#   🦵 under=1 — 발을 골반 관절 밑으로 모은다(2026-12-10 사용자 「그냥 서 있을 때에도 다리가 너무 벌어진 느낌」 · Meshy 쉬는 자세가 A자라 발목 간격이 골반의 1.6배)
#      발마다 「발목 − 허벅지 뿌리」 옆 간격의 클립 평균만큼 **클립 내내 같게** 안으로(디딘 발이 안 미끄러진다) · 대기 클립에 k=1 under=1 로 쓴다(몸은 그대로)
#   🦵 pole=1 — 무릎을 앞으로(쉬는 자세 무릎이 밖으로 굽은 모델은 발만 모으면 무릎이 벌어진 마름모 다리가 된다) · 극 대상 = 매 프레임 허벅지 뿌리와 발 사이 가운데의 앞 1u · 극 각도는 10° 마다 재서 무릎이 가운데 줄에 가장 가깝게
#   2026-12-10 적용: k=0.4 · 하이세이지(떠 있음) 뺀 걷기 19종 · 돌격괴수는 먼저 짧은 사슬로 다시 구웠다(crawl-walk ul 기본값)
import bpy, sys, math, mathutils, json, struct
argv=sys.argv[sys.argv.index('--')+1:]; src_dir,out_dir=argv[0],argv[1]
P={k:float(v) for k,v in (a.split('=') for a in argv[2:] if '=' in a)}; FILES=[a for a in argv[2:] if '=' not in a]
K=P.get('k',0.4)
V=mathutils.Vector; Q=mathutils.Quaternion; Mx=mathutils.Matrix
HUM=[('LeftFoot',2,()),('RightFoot',2,())]
LEGS={   # 파일 → [(끝 뼈, IK 마디 수(끝 뼈 위로), 붙들 뼈들)]
  'marine_run.glb':HUM, 'ghost_run.glb':HUM, 'marine_stay.glb':HUM, 'ghost_stay.glb':HUM, 'marine_runv.glb':HUM, 'ghost_runv.glb':HUM, 'blade_runv.glb':HUM, 'mender_runv.glb':HUM, 'civilian_runv.glb':HUM, 'worker_human_runv.glb':HUM, 'dark_templar_runv.glb':HUM, 'mender_stay.glb':HUM, 'worker_human_stay.glb':HUM, 'blade_run.glb':HUM, 'mender_run.glb':HUM, 'civilian_run.glb':HUM, 'worker_human_run.glb':HUM, 'dark_templar_run.glb':HUM, 'high_templar_run.glb':HUM,
  'goliath_run.glb':[('Bone_005',2,()),('Bone_009',2,())],
  'hydralisk_run.glb':[('Bone_013',3,()),('Bone_018',3,())],
  'dragoon_run.glb':[(b,4,()) for b in ('Bone_001','Bone_009','Bone_017','Bone_026','Bone_035','Bone_042','Bone_049','Bone_056')],
  'thornqueen_run.glb':[('EFF_Bone_004',2,()),('EFF_Bone_007',2,()),('EFF_Bone_010',1,()),('EFF_Bone_012',1,())],
  'snapper_run.glb':[('Bone_004',3,()),('Bone_008',3,()),('EFF_Bone_041',3,()),('EFF_Bone_043',3,())],
  'matron_run.glb':[('EFF_Bone_014',2,('Bone_036',)),('EFF_Bone_017',2,('Bone_039',))],
  'machinegun_run.glb':[('EFF_Bone_010',2,('Bone_023','Bone_024')),('EFF_Bone_013',2,('Bone_027','Bone_028'))],
  'aetherial_reaver_run.glb':[('Bone_005',3,()),('Bone_019',3,()),('Bone_009',3,()),('Bone_023',3,())]+[('EFF_MIDb_'+m,2,()) for m in ('L1','L2','R1','R2')],
  'worker_light_run.glb':[('Bone_001',2,()),('Bone_004',2,())],
  'ultralisk_run.glb':[('EFF_Bone_020',2,('Bone_019',)),('EFF_Bone_025',2,('Bone_024',)),('EFF_Bone_011',2,('Bone_010',)),('EFF_Bone_006',2,('Bone_005',))],
  'worker_swarm_run.glb':[('EFF_Bone_0%s'%n,3,()) for n in ('16','19','06','10','22','25')],
  'broodling_run.glb':[('EFF_Bone_012',3,('Bone_025','Bone_026','Bone_027','Bone_028')),('EFF_Bone_015',3,('Bone_029','Bone_030','Bone_031','Bone_032')),
                       ('EFF_Bone_004',3,('Bone_021','Bone_022')),('EFF_Bone_007',3,('Bone_023','Bone_024'))],
}
def qmean(qs):
  s=[0.0]*4; q0=qs[0]
  for q in qs:
    g=1 if q.dot(q0)>=0 else -1
    for i,c in enumerate((q.w,q.x,q.y,q.z)): s[i]+=g*c
  n=math.sqrt(sum(c*c for c in s)); return Q([c/n for c in s])   # ⚠ mathutils 4D Vector.normalize() 는 앞 세 성분만 나눈다(Blender 5.3 · 실측)
def calm_q(q, mean):   # 세상 기준: 평균에서 벗어난 회전의 앞뒤 축(Y)·세로 축(Z) 성분만 K 배
  d=q@mean.inverted(); ax,an=d.to_axis_angle(); v=V(ax)*an
  if an>math.pi: v=V(ax)*(an-2*math.pi)
  v.y*=K; v.z*=K; a=v.length
  return (Q(v/a,a) if a>1e-9 else Q())@mean
def clip_fps(path):   # 클립의 키 간격 → 초당 키 수(가져오기 전에 장면 fps 를 맞춰야 키가 정수 프레임에 놓인다 · 기본 24 면 소수 프레임)
  b=open(path,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); a=max((j['accessors'][sm['input']] for sm in j['animations'][0]['samplers']), key=lambda x:x['count'])   # 변하지 않는 뼈는 키가 둘뿐이라 가장 촘촘한 것으로
  return round((a['count']-1)/a['max'][0])
for fn in FILES:
  bpy.ops.wm.read_factory_settings(use_empty=True); FPS=clip_fps(src_dir+'/'+fn); bpy.context.scene.render.fps=FPS
  bpy.ops.import_scene.gltf(filepath=src_dir+'/'+fn)
  sc=bpy.context.scene; arm=[o for o in sc.objects if o.type=='ARMATURE'][0]; meshes=[o for o in sc.objects if o.type=='MESH']
  act=arm.animation_data.action; f0,f1=[int(round(x)) for x in act.frame_range]
  pb=arm.pose.bones; B=arm.data.bones; AW=arm.matrix_world.copy(); AWi=AW.inverted()
  for b in pb: b.rotation_mode='QUATERNION'
  ORD=sorted([b.name for b in B], key=lambda n: len(B[n].parent_recursive))   # 부모가 먼저
  legs=LEGS[fn]; legset=set(); chains=[]
  for end,cc,locks in legs:
    ch=[]; b=B[end].parent
    for _ in range(cc): ch.append(b.name); b=b.parent
    top=B[ch[-1]]; legset|={top.name}|{c.name for c in top.children_recursive}; chains.append((end,ch,locks))
  nonleg=[n for n in ORD if n not in legset]
  # ① 원래 자세를 전부 적는다(세상 기준) + 쉬는 자세
  W={}
  for fr in range(f0,f1+1):
    sc.frame_set(fr); W[fr]={b.name:AW@b.matrix for b in pb}
  R0={b.name:b.matrix_local.copy() for b in B}
  # ⓪ 다리 사슬 뼈의 꼬리 = 아래 뼈 머리(가져오기 추정 꼬리는 엉뚱해서 IK 가 안 풀린다 — 레인저 0.46 어긋남)
  #    쉬는 자세 방향이 바뀌어도 메시 휨은 같게: 새 자세 = 옛 자세 × 옛 쉬는⁻¹ × 새 쉬는
  bpy.context.view_layer.objects.active=arm
  for o in sc.objects: o.select_set(o==arm)
  bpy.ops.object.mode_set(mode='EDIT'); EB=arm.data.edit_bones
  for end,ch,locks in chains:
    path=[end]+ch
    for i,c in enumerate(ch):
      h=EB[path[i]].head.copy()
      if (EB[c].head-h).length>1e-6: EB[c].tail=h
  bpy.ops.object.mode_set(mode='OBJECT')
  R1={b.name:b.matrix_local.copy() for b in B}
  frs=list(range(f0,f1))
  mean={n:qmean([W[f][n].to_quaternion() for f in frs]) for n in nonleg}
  roots=[n for n in nonleg if B[n].parent is None]
  mx0={n:sum(W[f][n].translation.x for f in frs)/len(frs) for n in roots}
  # ② 새 자세(뼈대 기준): 다리 아닌 뼈 = 좌우만 K 배 · 다리 뼈 = 원래(IK 의 출발점) → 국소 기본 행렬로 키
  for fr in range(f0,f1+1):
    NW={}; T={}; Pa={n:AWi@W[fr][n]@R0[n].inverted()@R1[n] for n in ORD}   # 원래 자세(새 쉬는 자세 기준)
    for n in ORD:
      w=W[fr][n]; bb=B[n]
      if n in legset:   # 다리 뼈는 부모에 대한 원래 관계 그대로(다리 뿌리가 몸을 따라간다) → IK 가 발을 원래 자리로 다시 푼다
        T[n]=T[bb.parent.name]@Pa[bb.parent.name].inverted()@Pa[n] if bb.parent else Pa[n]; continue
      r=calm_q(w.to_quaternion(), mean[n])
      if bb.parent is None: t=w.translation.copy(); t.x=mx0[n]+(t.x-mx0[n])*K
      else: t=(NW[bb.parent.name]@(W[fr][bb.parent.name].inverted()@w)).translation
      NW[n]=Mx.LocRotScale(t, r, w.to_scale()); T[n]=AWi@NW[n]
    for n in ORD:
      bb=B[n]
      if bb.parent is None: L=R1[n].inverted()@T[n]
      else: L=(R1[bb.parent.name].inverted()@R1[n]).inverted()@T[bb.parent.name].inverted()@T[n]
      pb[n].matrix_basis=L; pb[n].keyframe_insert('rotation_quaternion',frame=fr); pb[n].keyframe_insert('location',frame=fr)
  # ③ 다리: 끝 뼈 머리 = 원래 자리(IK · use_tail 끔) · 끝 뼈·붙들 뼈 세상 회전 = 원래 그대로
  tmp=[]
  for end,ch,locks in chains:
    e=bpy.data.objects.new('T_'+end,None); sc.collection.objects.link(e); tmp.append(e)
    k=pb[end].constraints.new('IK'); k.target=e; k.use_tail=False; k.chain_count=len(ch); k.use_stretch=False
    sh=V()
    if P.get('under',0):   # 🦵 발을 골반 관절 밑으로 — 클립 평균 옆 간격(발목 − 허벅지 뿌리)만큼 안으로 · 클립 내내 같다
      hx=[W[f]['Hips'].translation.x for f in frs]; s_=1 if sum(W[f][end].translation.x-hx[i] for i,f in enumerate(frs))>0 else -1
      sh=V((-s_*sum(abs(W[f][end].translation.x-hx[i])-abs(W[f][ch[-1]].translation.x-hx[i]) for i,f in enumerate(frs))/len(frs),0,0))
    for fr in range(f0,f1+1): e.location=W[fr][end].translation+sh; e.keyframe_insert('location',frame=fr)
    if P.get('pole',0):
      po=bpy.data.objects.new('P_'+end,None); sc.collection.objects.link(po); tmp.append(po); k.pole_target=po
      for fr in range(f0,f1+1): po.location=(W[fr][ch[-1]].translation+W[fr][end].translation+sh)/2+V((0,-1,0)); po.keyframe_insert('location',frame=fr)
      sc.frame_set(f0); e.location=e.location+V((0,0,0.12)); best=None   # 발을 들어 무릎을 굽혀 잰다
      for a_ in range(-180,180,10):
        k.pole_angle=math.radians(a_); bpy.context.view_layer.update()
        kn=AW@pb[ch[0]].head; hp=AW@pb[ch[-1]].head; an=AW@pb[end].head
        sc_=abs(kn.x-(hp.x+an.x)/2)+(0 if kn.y<(hp.y+an.y)/2 else 10)
        if best is None or sc_<best[0]: best=(sc_,a_)
      k.pole_angle=math.radians(best[1]); sc.frame_set(f0); print('POLE', end, best[1], '%.3f'%best[0])
    for n in (end,)+tuple(locks):
      r=bpy.data.objects.new('R_'+n,None); sc.collection.objects.link(r); r.rotation_mode='QUATERNION'; tmp.append(r)
      c=pb[n].constraints.new('COPY_ROTATION'); c.target=r
      for fr in range(f0,f1+1): r.rotation_quaternion=W[fr][n].to_quaternion(); r.keyframe_insert('rotation_quaternion',frame=fr)
  # ④ 굽기 = 프레임마다 제약이 푼 자세(뼈대 기준)를 그대로 키로 — ⛔ nla.bake 로 되돌리지 말 것: 몇 프레임을 IK 없이 구웠다
  #    (실측 2026-12-11: 의무병 대기 31 · 레인저·저격수·정비공 대기 241·243·245 — 굽기 전엔 발이 다 맞는데 구운 뒤 그 프레임만 발이 원래 자리로 튀었다 · 원인은 못 찾았다)
  PM={}
  for fr in range(f0,f1+1): sc.frame_set(fr); PM[fr]={b.name:b.matrix.copy() for b in pb}
  for b in pb:
    for c in list(b.constraints): b.constraints.remove(c)
  for fr in range(f0,f1+1):
    for n in ORD:
      bb=B[n]; L=R1[n].inverted()@PM[fr][n] if bb.parent is None else (R1[bb.parent.name].inverted()@R1[n]).inverted()@PM[fr][bb.parent.name].inverted()@PM[fr][n]
      pb[n].matrix_basis=L; pb[n].keyframe_insert('rotation_quaternion',frame=fr); pb[n].keyframe_insert('location',frame=fr)
  for o in tmp: bpy.data.objects.remove(o, do_unlink=True)
  err=0.0; dmax=0.0; worst=None
  for fr in frs:
    sc.frame_set(fr)
    for end,ch,locks in chains: err=max(err,((AW@pb[end].matrix).translation-W[fr][end].translation).length)
    if P.get('check'):
      for b in pb:
        d=((AW@b.matrix).translation-W[fr][b.name].translation).length
        if d>dmax: dmax=d; worst=(b.name,fr)
  print('CALM %-26s k=%.2f 다리 %d · 다리 아닌 뼈 %d · REACH %.4f%s' % (fn,K,len(chains),len(nonleg),err,(' · 원본과 차 %.4f (%s)'%(dmax,worst)) if P.get('check') else ''))
  for o in sc.objects: o.select_set(o in [arm]+meshes)
  bpy.ops.export_scene.gltf(filepath=out_dir+'/'+fn, export_format='GLB', export_yup=True, use_selection=True, export_animations=True, export_image_format='WEBP', export_image_quality=90)
