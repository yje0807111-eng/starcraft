# 사람 뼈(Meshy 24) 걷기·대기를 IK 로 굽는다(골리앗 틀) · 디딘 발은 땅에 붙는다 · 끝에 RUN_GAIT(디딘 발 속도 ÷ 키 1.7)를 찍는다
# 쓰기: blender -b -P scripts/hum-walk.py -- 입력.glb 출력.glb walk [S=0.62 duty=0.40 T=0.4 crouch=0.05 …]
#   입력 = git 의 옛 걷기 GLB(메시·뼈를 그대로 쓰고 클립만 바꾼다) · 다리 뼈만 꼬리를 자식 머리로 고친다(손 뼈 축은 그대로 → 칼·총이 안 돈다)
#   지금 값: 레인저 S=0.795 crouch=0.02 lean=-0.4 back=0.06 H=0.10 narrow=0.13 · 저격수 S=0.693 crouch=0.02 fup=-0.25 fsw=0.3 out=0.25 lean=-0.2 back=0.06 H=0.10 narrow=0.105
#     위아래용(_runv · 90-m3d RUN_V) = 같은 값에 S 1.25배(1.0 · 0.87) + crouch=0.05(긴 보폭에 다리가 닿게 — 0.02 면 디딘 발이 키의 2% 들린다)
#     🦵 narrow = 발을 골반 밑으로(2026-12-10 사용자 「다리가 벌어진다」 — Meshy 쉬는 자세가 A자라 발목 간격이 골반의 1.6배였다 → 1.0배 · 옆에서는 깊이라 안 보이고 위아래로 걸을 때 보인다) · 광전사 S=0.66 duty=0.38 lean=0.2 arm=0.6 out=0.3 fup=-0.6 fsw=0.4 crouch=0.07 H=0.15
#     의무병 S=0.62 crouch=0.05 out=0.2 fup=-1.5 fsw=0.8 arm=0.45 lean=0.08 · 시민 같은 값 lean=0.1 · 정비공 S=0.6 T=0.3 crouch=0.1 H=0.12 out=0.45 fup=-2.0 fsw=0.6 arm=0.3 lean=0.06
#     다크세이지 center=1 fw=0.2 S=0.8 duty=0.42 T=0.42 crouch=0.1 H=0.12 lean=0.25 bob=0.012 yaw=0.05 arm=0.15 out=0.6 aback=0.5 fy=0.8 fup=-0.8 fsw=0 · 하이세이지 mode=float(기본값)
#     👥 2026-12-11 사람형 다섯에 narrow(의무병 0.084 · 시민 0.077 · 광전사 0.109 · 정비공 0.078 · 다크세이지 0(center 가 모은다)) + pole=1(무릎 앞으로 — 정비공·다크세이지가 기마 자세였다)
#       위아래용 = S 1.25배(광전사 0.825 crouch 0.10 · 시민 0.775 crouch 0.08 · 다크세이지 1.0 crouch 0.13) · 의무병 S=0.85 crouch=0.09 · 정비공 S=0.95 crouch=0.17(둘은 빨라 천장 1.5 에 닿아 더 길게)
#       대기(idle) = narrow pole=1 + out·fup·aback·fy(걷기와 같은 팔 값 · fsw=0) — 값을 줄 때만 팔을 몸 옆으로(쉬는 자세 팔 = A자) · 시민·광전사·다크세이지 → anim-only.py → *_stay.glb
#   ⚠ lean 은 + 가 **뒤로** 젖힌다(이름과 반대 · Spine02 를 세상 X 로 −lean) — 레인저·저격수가 0.10·0.13 으로 몸통이 13°·4° 뒤로 누워
#     무릎은 앞에 있어 「투명 의자에 앉아 걷는」 모양이었다(2026-12-10 사용자) → lean − 로 앞 7~10° · 디딘 발을 뒤로(back) · 골반을 덜 낮춤(crouch) · 발을 덜 듦(H)
#     ⭐ 재는 법: 몸통 기울기(골반→목) · 디딘 발이 골반보다 앞/뒤 · 무릎 각 — 쉬는 자세 무릎이 이미 142°(모델이 굽은 자세로 생겼다)라 그보다 덜 굽게
#   🏃 레인저·저격수 보폭 = 원작 박자(2026-12-10): 원작 iscript Walking = move 4 · wait 1 × 9 = 9틱(378ms)에 두 걸음 36px
#     → 게임 빠르기(키/초)에서 0.4초 클립이 배속 0.4/0.378 = 1.06 으로 돌도록 S 를 늘렸다(옛 S 0.62·0.58 = 0.29·0.32초에 두 걸음 · 잰 걸음)
#     ⭐ S 를 바꾸면 끝에 찍히는 「/ 키 = 」 값으로 90-m3d RUN_GAIT 를 같이 고칠 것 · 스모크 「걸음 박자」가 주기를 잰다
#   🔫 레인저·저격수 걷기 차례 = 이것(git 의 옛 걷기 GLB 를 입력) → calm-walk k=0.4 → gun-attack hold=1(총 쥐기) · 위아래용은 끝에 anim-only.py(메시를 빼고 클립만 · 30KB)
# argv: src out mode(walk|idle) k=v ...
import bpy, sys, math, mathutils
argv=sys.argv[sys.argv.index('--')+1:]; src,out,mode=argv[0],argv[1],argv[2]
P={k:float(v) for k,v in (a.split('=') for a in argv[3:])}
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src, **({'bone_heuristic':'TEMPERANCE'} if P.get('temper',0) else {}))   # temper=1: 뼈 꼬리를 자식으로(레인저는 이걸로 구웠다 · 뼈 축이 바뀌어 손에 붙는 칼이 돌아간다 → 기본값 + 발 IK)
sc=bpy.context.scene
for o in list(sc.objects):
  if o.type=='MESH' and o.name.startswith('Icosphere'): bpy.data.objects.remove(o, do_unlink=True)
arm=[o for o in sc.objects if o.type=='ARMATURE'][0]; mesh=[o for o in sc.objects if o.type=='MESH'][0]
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
if not P.get('temper',0):   # 다리 뼈만 꼬리를 자식 머리로(IK 끝점 = 발목) — 손·몸 뼈 축은 그대로라 손에 붙는 칼·총이 안 돈다
  bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT'); eb=arm.data.edit_bones
  for sd in ('Left','Right'): eb[sd+'UpLeg'].tail=eb[sd+'Leg'].head.copy(); eb[sd+'Leg'].tail=eb[sd+'Foot'].head.copy()
  bpy.ops.object.mode_set(mode='OBJECT')
V=mathutils.Vector; Q=mathutils.Quaternion; A3=arm.matrix_world.to_3x3(); B=arm.data.bones; pb=arm.pose.bones
def bone_axis(n, a): return ((A3 @ B[n].matrix_local.to_3x3()).inverted() @ a).normalized()
def rot(n, a, ang): return Q(bone_axis(n,a), ang)
def wloc(n, v): return (A3 @ B[n].matrix_local.to_3x3()).inverted() @ v
X=V((1,0,0)); Y=V((0,1,0)); Z=V((0,0,1)); FWD=V((0,-1,0))
FPS=30; sc.render.fps=FPS; T=P.get('T', {'walk':0.4,'float':1.2}.get(mode,3.0)); N=round(T*FPS)
sc.frame_start=0; sc.frame_end=N
for b in pb: b.rotation_mode='QUATERNION'; b.rotation_quaternion=Q(); b.location=V()
legs=[]; HP=arm.matrix_world@B['Hips'].head_local
for side,ph in (('Left',0.0),('Right',0.5)):
  shin=side+'Leg'; foot=side+'Foot'
  ank=arm.matrix_world@B[foot].head_local
  if P.get('center',0):   # 쉬는 자세가 한 발을 뒤로 뺀 자세(다크세이지)면 두 발을 골반 밑 좌우 대칭으로 모은다
    ank=V((HP.x+(1 if side=='Left' else -1)*P.get('fw',0.16), HP.y, ank.z))
  e=bpy.data.objects.new('A_'+side, None); sc.collection.objects.link(e); e.location=ank
  k=pb[shin].constraints.new('IK'); k.target=e; k.chain_count=2; k.use_tail=True; k.use_stretch=False
  f=bpy.data.objects.new('F_'+side, None); sc.collection.objects.link(f); f.parent=e
  q0=(arm.matrix_world@B[foot].matrix_local).to_quaternion(); f.rotation_mode='QUATERNION'
  c=pb[foot].constraints.new('COPY_ROTATION'); c.target=f
  po=None
  if P.get('pole',0):   # 🦵 무릎을 앞으로 — 극 대상(pole)을 무릎 앞 1u · 골반↔발목 가운데 줄에(쉬는 자세 무릎이 밖으로 굽은 모델은 IK 가 무릎을 바깥으로 벌린다 = 기마 자세)
    kn=arm.matrix_world@B[shin].head_local; hp=arm.matrix_world@B[side+'UpLeg'].head_local
    po=bpy.data.objects.new('P_'+side, None); sc.collection.objects.link(po); po.location=V(((hp.x+ank.x)/2, kn.y-1.0, kn.z)); k.pole_target=po
  legs.append(dict(e=e, f=f, q0=q0, p0=ank.copy(), ph=ph, side=side, k=k, po=po))
if P.get('pole',0):   # 극 각도는 뼈 축마다 다르다 → 넷 중 무릎이 가운데 줄에 가장 가깝고 앞으로 굽는 것을 고른다(골반을 내려 무릎을 굽혀 잰다)
  for L in legs: L['e'].location=L['p0']+V((0,0,0.12))
  for L in legs:
    sd=L['side']; best=None
    for ang in [math.radians(a) for a in range(-180,180,10)]:   # 10° 마다(정비공·다크세이지는 뼈 축이 비스듬해 넷으로는 무릎이 0.1 벌어졌다)
      L['k'].pole_angle=ang; bpy.context.view_layer.update(); W_=arm.matrix_world
      kn=W_@pb[sd+'Leg'].head; hp=W_@pb[sd+'UpLeg'].head; an=W_@pb[sd+'Foot'].head
      sc_=abs(kn.x-(hp.x+an.x)/2)+(0 if kn.y<(hp.y+an.y)/2 else 10)
      if best is None or sc_<best[0]: best=(sc_,ang)
    L['k'].pole_angle=best[1]; print('POLE', sd, 'angle %.0f°'%math.degrees(best[1]), 'off %.3f'%best[0])
  for L in legs: L['e'].location=L['p0']
def ease(u): return 0.5-0.5*math.cos(math.pi*u)
DUTY=P.get('duty',0.40); S=P.get('S',0.62); H=P.get('H',0.13)
act=bpy.data.actions.new(mode); arm.animation_data_create(); arm.animation_data.action=act
hips=pb['Hips']; sp=pb['Spine02']; sp1=pb.get('Spine01') or pb['Spine1']; head=pb['Head'];   # 하이세이지는 Spine01 대신 Spine1
ARMS={'LeftArm':1,'RightArm':-1}; FORE=('LeftForeArm','RightForeArm')
def arm_down(n, f, amp):   # 위팔을 몸 옆으로 내리고 팔꿈치를 굽힌다 · f = 앞으로 나온 정도(-1..1) · amp = 흔드는 각
  side=1 if n.startswith('Left') else -1; fo=n.replace('Arm','ForeArm'); ha=n.replace('Arm','Hand')
  ud=(A3@(B[fo].head_local-B[n].head_local)).normalized(); fd=(A3@(B[ha].head_local-B[fo].head_local)).normalized()
  sw=Q(X, -amp*f)
  q1=sw@ud.rotation_difference(V((side*P.get('out',0.35),P.get('aback',0.05),-1)).normalized())
  pb[n].rotation_quaternion=Q(bone_axis(n,q1.axis), q1.angle)
  fd_t=sw@V((side*0.05,P.get('fy',-1),P.get('fup',0.25)+P.get('fsw',0.25)*max(0,f))).normalized()   # fy>0 = 아래팔이 뒤로(칼을 뒤로 끈다)
  q2=(q1@fd).rotation_difference(fd_t)
  pb[fo].rotation_quaternion=Q(bone_axis(fo,q1.inverted()@q2.axis), q2.angle)
for fr in range(N+1):
  t=(fr%N)/N
  for L in legs:
    p=L['p0'].copy(); pitch=0.0
    if mode=='float': p.z+=P.get('lift',0.03)+P.get('bob',0.02)*math.sin(2*math.pi*t)   # 🕊 뜬다 — 발은 걷지 않고 몸과 함께 오르내린다
    if mode=='walk':
      s=(t+L['ph'])%1.0
      if s<DUTY: u=s/DUTY; p.y+=-S/2+S*u + P.get('back',0.0)                    # 디딤: 발은 뒤로(몸이 앞 −Y 로 간다)
      else:
        u=(s-DUTY)/(1-DUTY); p.y+=S/2-S*ease(u) + P.get('back',0.0); p.z+=H*math.sin(math.pi*u)**0.8
        pitch=-P.get('toe',0.35)*math.sin(math.pi*u)
      p.x+=(-1 if L['side']=='Left' else 1)*P.get('narrow',0.03)               # 뛸 때 발을 몸 밑으로 모은다
    elif 'narrow' in P: p.x+=(-1 if L['side']=='Left' else 1)*P['narrow']      # 🦵 서 있을 때도(idle) — 값을 줄 때만
    L['e'].location=p; L['e'].keyframe_insert('location', frame=fr)
    L['f'].rotation_quaternion=L['q0'] if pitch==0 else (Q(X,pitch)@L['q0']); L['f'].keyframe_insert('rotation_quaternion', frame=fr)
  if mode=='walk':
    # 한 주기에 두 번 디딘다 — 디딜 때 내려앉고 공중에서 뜬다(뛰는 걸음)
    w=math.cos(4*math.pi*(t-P.get('lag',0.06)))
    hips.location=wloc('Hips', V((-P.get('sway',0.012)*math.sin(2*math.pi*t), 0, -P.get('crouch',0.07)+P.get('bob',0.025)*w)))
    hips.rotation_quaternion=rot('Hips',Z, P.get('yaw',0.09)*math.sin(2*math.pi*t)) @ rot('Hips',FWD, P.get('roll',0.03)*math.sin(2*math.pi*t))
    sp.rotation_quaternion=rot('Spine02',X, -P.get('lean',0.10)) @ rot('Spine02',Z, -P.get('yaw',0.09)*0.7*math.sin(2*math.pi*t))
    sp1.rotation_quaternion=rot(sp1.name,Z, -P.get('yaw',0.09)*0.5*math.sin(2*math.pi*t))
    head.rotation_quaternion=rot('Head',X, P.get('lean',0.10)*0.8)               # 머리는 앞을 본다
    for n,sg in ARMS.items():   # 뛰는 팔: 위팔은 몸 옆으로 내리고 팔꿈치를 굽혀 다리와 반대로 흔든다(총은 뛸 때 숨는다 — 90-m3d m.gun)
      arm_down(n, (-math.cos(2*math.pi*t))*(1 if n.startswith('Left') else -1), P.get('arm',0.40))
  elif mode=='float':   # 🕊 원작 하이템플러처럼 떠서 미끄러진다 — 다리는 걷지 않고 몸이 천천히 오르내리며 앞으로 숙인다
    hips.location=wloc('Hips', V((0, 0, P.get('lift',0.03)+P.get('bob',0.02)*math.sin(2*math.pi*t))))
    hips.rotation_quaternion=rot('Hips',Z, P.get('yaw',0.03)*math.sin(2*math.pi*t)) @ rot('Hips',X, -P.get('tilt',0.04))
    sp.rotation_quaternion=rot('Spine02',X, -P.get('lean',0.06)-0.015*math.sin(2*math.pi*t-0.6)); sp1.rotation_quaternion=rot(sp1.name,Z, -P.get('yaw',0.03)*0.6*math.sin(2*math.pi*t))
    head.rotation_quaternion=rot('Head',X, P.get('lean',0.06)*0.8)
    for n,sg in ARMS.items(): pb[n].rotation_quaternion=rot(n,X, P.get('arm',0.03)*math.sin(2*math.pi*t+(0 if sg>0 else 1.2)))
  else:
    hips.location=wloc('Hips', V((P.get('sway',0.008)*math.sin(2*math.pi*t), 0, -P.get('crouch',0.015)-P.get('breath',0.008)*(0.5-0.5*math.cos(4*math.pi*t)))))
    hips.rotation_quaternion=rot('Hips',FWD, P.get('roll',0.01)*math.sin(2*math.pi*t))
    sp.rotation_quaternion=rot('Spine02',X, 0.012*math.sin(4*math.pi*t)); sp1.rotation_quaternion=rot(sp1.name,Z, P.get('look',0.08)*math.sin(2*math.pi*t))
    head.rotation_quaternion=rot('Head',Z, P.get('look',0.08)*0.8*math.sin(2*math.pi*t-0.5))
    for n,sg in ARMS.items():
      if 'out' in P: arm_down(n, math.sin(2*math.pi*t+(0 if sg>0 else 0.8)), 0.03)   # 🦾 서 있을 때도 팔을 몸 옆으로(쉬는 자세 팔 = A자로 벌어졌다) · 값을 줄 때만
      else: pb[n].rotation_quaternion=rot(n,X, 0.025*math.sin(4*math.pi*t+(0 if sg>0 else 0.8)))
  for b in (hips,sp,sp1,head,pb['LeftArm'],pb['RightArm'],pb['LeftForeArm'],pb['RightForeArm']): b.keyframe_insert('rotation_quaternion', frame=fr)
  hips.keyframe_insert('location', frame=fr)
bpy.context.view_layer.objects.active=arm
for o in sc.objects: o.select_set(o==arm)
bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT')
bpy.ops.nla.bake(frame_start=0, frame_end=N, only_selected=True, visual_keying=True, clear_constraints=True, use_current_action=True, bake_types={'POSE'})
bpy.ops.object.mode_set(mode='OBJECT')
for L in legs:
  bpy.data.objects.remove(L['f'], do_unlink=True); bpy.data.objects.remove(L['e'], do_unlink=True)
  if L['po']: bpy.data.objects.remove(L['po'], do_unlink=True)
if mode=='walk':
  vs=[]; zs=[]
  for fr in range(N):
    sc.frame_set(fr); a0=(arm.matrix_world@pb['LeftFoot'].head).copy(); h0=(arm.matrix_world@pb['Hips'].head).copy(); sc.frame_set(fr+1); a1=arm.matrix_world@pb['LeftFoot'].head; h1=arm.matrix_world@pb['Hips'].head
    s=(fr/N)%1.0
    if 0.05<s<DUTY-0.05: vs.append(((a1-h1)-(a0-h0)).length*FPS); zs.append(a0.z)
  zz=[(mesh.matrix_world@v.co).z for v in mesh.data.vertices]; MH=max(zz)-min(zz)   # 키 = 메시 높이(다크세이지 1.98 · 나머지 1.7)
  vs.sort(); print('GAIT %.2f u/s  / 키 %.2f = %.2f  stance z %.3f..%.3f'%(vs[len(vs)//2], MH, vs[len(vs)//2]/MH, min(zs), max(zs)))
for img in bpy.data.images:
  if img.size[0]>512: img.scale(512,512)
for o in sc.objects: o.select_set(o in (arm,mesh))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, use_selection=True, export_animations=True, export_image_format='WEBP', export_image_quality=90)
print('DONE', mode, N, 'frames')
