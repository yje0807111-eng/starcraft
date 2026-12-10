# 🔫 레인저·저격수 「조준·사격」 클립을 IK 로 굽는다 — 총을 손에 쥐고 겨눈다 · 쏠 때 상체가 짧게 튄다 · 저격수는 노리쇠를 당긴다
#   (2026-12-10 사용자 「레인저나 저격수의 공격 모션이 정말 별로」 — 공격 클립이 없어 대기 모션 + 손과 따로 노는 총이었다)
#   쓰기: blender -b -P scripts/gun-attack.py -- marine|ghost 걷기.glb 총.glb 출력.glb [k=v …]
#     입력 = 지금 걷기 GLB(메시·뼈를 그대로 쓰고 클립만 새로) + 손에 들 총 GLB(90-m3d GUN_FOR 와 같은 파일)
#   만드는 것: 뼈 GUN(가슴 Spine 아래 · 변형 없음)을 더하고 총 메시(GUN_MESH)를 그 뼈에 단다 → 게임이 GUN_MESH 앞 끝을 총구 점으로 쓴다
#     GUN 의 쉬는 자리 = 다른 뼈들의 가로 무게중심(게임은 뼈 위치 평균으로 모델을 세운다 — 앞에 두면 공격 때 몸이 뒤로 밀린다)
#   손 = IK(손목 → 총의 손잡이 자리 · 빗장뼈까지 3마디 — 팔이 짧아 두 마디로는 레인저 왼손이 0.34 모자랐다) · 다리 = IK(디딘 자리 고정) · 몸통을 비틀어 왼어깨를 앞으로
#   총 크기 = 게임의 떠 있는 총과 같다(공격 때 총이 커지거나 작아지지 않게) · 그래서 레인저 왼손은 총 앞 손잡이가 아니라 탄창 뒤(fx=0.38)를 받친다
#   기본값 = 2026-12-10 넣은 값(인자 없이 돌리면 같은 클립) · REACH 는 손·발 모두 0
#   클립 첫 프레임 = 겨눈 자세, 끝 = 같은 자세 → 쏠 때마다 처음부터 다시 틀어도 이음매가 없다(90-m3d 가 겨눈 자세를 다음 발사까지 붙든다)
#   끝에 REACH(손·발이 목표에서 벗어난 최대 거리)를 찍는다 — 0.02 넘으면 팔이 닿지 않는 자리다
# 🤲 hold=1 = 걷기·대기 클립에 총을 쥐어 준다(2026-12-10 사용자 「걷기, 대기 때에도 총 손에 쥐게」)
#   blender -b -P scripts/gun-attack.py -- marine marine_run.glb marine_gun.glb 출력.glb hold=1   (대기 = marine_stay.glb)
#   몸·다리·머리 = 원래 클립 그대로 · 총 = 가슴(Spine)에 묶여 몸을 따라 흔들린다(낮춰 든 자세 · 총구 앞아래) · 팔 = 원래 팔 키를 지우고 IK 로 총에 붙인다
#   ⚠ 걷기 클립은 hum-walk → calm-walk 다음에 이것(차례) · 다리 꼬리는 안 고친다(꼬리를 바꾸면 원래 다리 키가 다른 자세가 된다 — 팔은 키를 지우니 괜찮다)
#   입력에 이미 총(GUN_MESH·GUN 뼈)이 있으면 지우고 새로 단다 → 총 든 걷기 파일을 공격 굽기 입력으로 써도 된다
import bpy, sys, math, mathutils, json, struct
V=mathutils.Vector; Q=mathutils.Quaternion; Mx=mathutils.Matrix
argv=sys.argv[sys.argv.index('--')+1:]; kind,src,gsrc,out=argv[:4]
P={k:float(v) for k,v in (a.split('=') for a in argv[4:])}; HOLD=P.get('hold',0)>0
# 총 메시 안의 자리(가져온 그대로 · 길이 = X · 총구 = −X · 위 = +Z) — 손잡이(오른손) · 앞 손(왼손) · 노리쇠
GUNPT=dict(marine=dict(grip=V((0.50,0,-0.14)), fore=V((P.get('fx',0.38),0,-0.10)), bolt=V((0.25,-0.10,0.12))),
           ghost =dict(grip=V((0.42,0,-0.10)), fore=V((P.get('fx',0.0),0,-0.05)), bolt=V((0.22,-0.07,0.10))))
DEF=dict(   # 길이 = 게임의 떠 있는 총(GUN_CFG.len)과 같은 크기 ÷ 걷기 모델 배율(1.032) × gs
  marine=dict(len=1.453, gs=1.0, dec=0.06, T=0.5, gx=-0.02, gy=-0.12, gz=1.12, pitch=0.0, yaw=0.25, crouch=0.06, kb=0.05, kp=0.10, ksp=0.07, tau=0.07),
  ghost =dict(len=1.599, gs=1.0, dec=1.0, T=1.0, gx=-0.10, gy=-0.10, gz=1.22, pitch=0.0, yaw=0.80, lwy=0.08, lwz=0.02, crouch=0.08, kb=0.08, kp=0.16, ksp=0.10, tau=0.10))[kind]
DEFH=dict(  # 낮춰 든 자세: 손잡이 자리(쉬는 몸 기준 · −x = 오른쪽 · −y = 앞) · pitch − = 총구 아래 · gyaw + = 총구를 몸 가운데(왼쪽)로
  marine=dict(gx=-0.12, gy=-0.16, gz=0.95, pitch=-0.45, gyaw=0.35, hk=1.0),
  ghost =dict(gx=-0.12, gy=-0.14, gz=1.05, pitch=-0.50, gyaw=0.35, hk=1.0))[kind]
if HOLD:
  if '_run' in src.replace('\\','/').split('/')[-1]: P.setdefault('pitch', dict(marine=-0.15, ghost=-0.30)[kind])   # 걷기는 몸통을 앞으로 숙여 뛴다(hum-walk lean) — 총이 가슴을 따라 더 숙으니 덜 내린다
  for k,v in DEFH.items(): P.setdefault(k,v)
for k,v in DEF.items(): P.setdefault(k,v)
def clip_fps(path):   # calm-walk.py 와 같다 — 가져오기 전에 장면 fps 를 파일에 맞춰야 키가 정수 프레임에 놓인다
  b=open(path,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); a=max((j['accessors'][sm['input']] for sm in j['animations'][0]['samplers']), key=lambda x:x['count'])
  return round((a['count']-1)/a['max'][0])
FPS=clip_fps(src) if HOLD else 30; N=round(P['T']*FPS)

bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.fps=FPS
bpy.ops.import_scene.gltf(filepath=src)
for o in list(sc.objects):
  if o.type=='MESH' and o.name.startswith('Icosphere'): bpy.data.objects.remove(o, do_unlink=True)
for o in [o for o in sc.objects if o.name.startswith('GUN_MESH')]: bpy.data.objects.remove(o, do_unlink=True)   # 이미 총을 든 입력
arm=[o for o in sc.objects if o.type=='ARMATURE'][0]; body=[o for o in sc.objects if o.type=='MESH'][0]
ARMB={sd+b for sd in ('Left','Right') for b in ('Shoulder','Arm','ForeArm','Hand')}
if HOLD:   # 원래 클립을 두고 팔(IK 가 다시 푼다)·총 뼈 키만 지운다
  act0=arm.animation_data.action
  cb=act0.layers[0].strips[0].channelbag(arm.animation_data.action_slot)   # Blender 5 = 슬롯 액션(action.fcurves 가 없다)
  for fc in list(cb.fcurves):
    bn=fc.data_path.split('"')[1] if '"' in fc.data_path else ''
    if bn in ARMB or bn.startswith('GUN'): cb.fcurves.remove(fc)
  F0,F1=(round(x) for x in act0.frame_range); N=F1
else:
  for a in list(bpy.data.actions): bpy.data.actions.remove(a)
old=set(sc.objects); bpy.ops.import_scene.gltf(filepath=gsrc)
gun=[o for o in sc.objects if o not in old and o.type=='MESH'][0]; gun.name='GUN_MESH'
for o in [o for o in sc.objects if o not in old and o is not gun]: bpy.data.objects.remove(o, do_unlink=True)
gun.parent=None
if P['dec']<1:   # 레인저 총은 정점 15만(7.7MB) — 공격 파일에 그대로 넣으면 11.7MB · 화면에서 25px 라 줄여도 안 보인다
  for o in sc.objects: o.select_set(o==gun)
  bpy.context.view_layer.objects.active=gun; md=gun.modifiers.new('dec','DECIMATE'); md.ratio=P['dec']; bpy.ops.object.modifier_apply(modifier='dec')
AW=arm.matrix_world.copy(); AWi=AW.inverted()
# 뼈 손질: 다리·팔 사슬 꼬리 = 아래 뼈 머리(가져오기 추정 꼬리로는 IK 가 안 풀린다) + 총 뼈
bpy.context.view_layer.objects.active=arm
for o in sc.objects: o.select_set(o==arm)
bpy.ops.object.mode_set(mode='EDIT'); eb=arm.data.edit_bones
for n in ('GUN_TIP','GUN'):
  if n in eb: eb.remove(eb[n])
for sd in ('Left','Right'):
  if not HOLD: eb[sd+'UpLeg'].tail=eb[sd+'Leg'].head.copy(); eb[sd+'Leg'].tail=eb[sd+'Foot'].head.copy()
  eb[sd+'Shoulder'].tail=eb[sd+'Arm'].head.copy(); eb[sd+'Arm'].tail=eb[sd+'ForeArm'].head.copy(); eb[sd+'ForeArm'].tail=eb[sd+'Hand'].head.copy()
hs=[b.head for b in eb]; C=V((sum(h.x for h in hs)/len(hs), sum(h.y for h in hs)/len(hs), sum(h.z for h in hs)/len(hs)))   # 뼈대 좌표
# 총: 겨눈 자세의 세상 행렬 = 손잡이 자리 · (−X → 앞 −Y) · 크기
GP=GUNPT[kind]; GV=[v.co.copy() for v in gun.data.vertices]; L0=max(gun.dimensions); SC=P['len']*P['gs']/L0
mx0=min(v.x for v in GV); tipv=[v for v in GV if v.x<mx0+0.04*L0]; GP['tip']=V((mx0, 0, sum(v.z for v in tipv)/len(tipv)))   # 총구 = 앞 끝 단면 가운데
RA=Mx.Rotation(math.pi/2,4,'Z')                                   # 총 +X → 세상 +Y(뒤) · 총구 −X → 앞
def gunM(grip, pitch, yaw=0.0): return Mx.Translation(grip) @ Mx.Rotation(yaw,4,'Z') @ Mx.Rotation(-pitch,4,'X') @ RA @ Mx.Scale(SC,4) @ Mx.Translation(-GP['grip'])
mv=gunM(V((0,0,0)),0.0)@GP['tip']                                 # 손잡이 → 총구(세상)
Cw=AW@C; FW=AWi.to_3x3()@V((0,-0.2,0))
# 뼈 GUN(손잡이) · GUN_TIP(총구) — 쉬는 자리는 무게중심을 사이에 두고 앞뒤 반반(게임은 뼈 위치 평균으로 모델을 세운다 → 공격 때 몸이 안 밀린다)
g=eb.new('GUN'); g.head=AWi@(Cw-mv/2); g.tail=g.head+FW; g.roll=0; g.parent=eb['Spine']; g.use_deform=True
t=eb.new('GUN_TIP'); t.head=AWi@(Cw+mv/2); t.tail=t.head+FW*0.25; t.roll=0; t.parent=g; t.use_deform=False
bpy.ops.object.mode_set(mode='OBJECT')
pb=arm.pose.bones; B=arm.data.bones
for b in pb: b.rotation_mode='QUATERNION'
if not HOLD:
  for b in pb: b.rotation_quaternion=Q(); b.location=V()
bpy.context.view_layer.update()
X=V((1,0,0)); Y=V((0,1,0)); Z=V((0,0,1))
A3=AW.to_3x3()
def bone_axis(n, a): return ((A3 @ B[n].matrix_local.to_3x3()).inverted() @ a).normalized()
def rot(n, a, ang): return Q(bone_axis(n,a), ang)
def wloc(n, v): return (A3 @ B[n].matrix_local.to_3x3()).inverted() @ v
Bw=AW @ B['GUN'].matrix_local; GR=V(Bw.to_translation())        # 총 뼈 쉬는 자세(세상)
# 총 메시 = 뼈 GUN 에 통째로 묶인 스킨(뼈에 단 물체는 내보내기에서 5 m 어긋났다) — 쉬는 자세에서 손잡이가 GUN 머리에
gun.matrix_world=gunM(GR, 0.0)
for o in sc.objects: o.select_set(o==gun)
bpy.context.view_layer.objects.active=gun; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
vg=gun.vertex_groups.new(name='GUN'); vg.add(range(len(gun.data.vertices)), 1.0, 'REPLACE')
gun.parent=arm; gun.matrix_parent_inverse=AW.inverted(); md=gun.modifiers.new('arm','ARMATURE'); md.object=arm
bpy.context.view_layer.update()
# 조종 상자: 총(GC) — 총 뼈가 세상 행렬을 그대로 따른다(뼈대 배율 0.01 까지 담는다 · 그래서 손 목표를 GC 자식으로 두지 않는다)
GC=bpy.data.objects.new('GC', None); sc.collection.objects.link(GC); GC.rotation_mode='QUATERNION'
c=pb['GUN'].constraints.new('COPY_TRANSFORMS'); c.target=GC
WOFF={'Right':V((0,P.get('rwy',0.06),P.get('rwz',-0.04))), 'Left':V((P.get('lwx',0.03),P.get('lwy',0.05),P.get('lwz',-0.05)))}   # 손 쥔 자리 → 손목(뒤·아래)
hands={}
for sd in ('Right','Left'):
  e=bpy.data.objects.new('H_'+sd, None); sc.collection.objects.link(e)
  k=pb[sd+'Hand'].constraints.new('IK'); k.target=e; k.chain_count=3; k.use_tail=False; k.use_stretch=False   # 빗장뼈까지 — 어깨를 앞으로 내밀어 짧은 팔을 보탠다
  sh=pb[sd+'Shoulder']; sh.ik_stiffness_x=sh.ik_stiffness_y=sh.ik_stiffness_z=P.get('stiff',0.6)
  r=bpy.data.objects.new('R_'+sd, None); sc.collection.objects.link(r); r.rotation_mode='QUATERNION'
  cr=pb[sd+'Hand'].constraints.new('COPY_ROTATION'); cr.target=r
  hands[sd]=dict(e=e, r=r, q0=(AW@B[sd+'Hand'].matrix_local).to_quaternion())
legs=[]
for sd,fy in [] if HOLD else (('Left',-P.get('fl',0.10)),('Right',P.get('fr',0.10))):
  ank=AW@B[sd+'Foot'].head_local; ank=V((ank.x*P.get('wide',1.15), ank.y+fy, ank.z))
  e=bpy.data.objects.new('A_'+sd, None); sc.collection.objects.link(e); e.location=ank
  k=pb[sd+'Leg'].constraints.new('IK'); k.target=e; k.chain_count=2; k.use_tail=True; k.use_stretch=False
  f=bpy.data.objects.new('F_'+sd, None); sc.collection.objects.link(f); f.rotation_mode='QUATERNION'
  f.rotation_quaternion=Q(Z,-P['yaw']*0.4)@(AW@B[sd+'Foot'].matrix_local).to_quaternion()
  c=pb[sd+'Foot'].constraints.new('COPY_ROTATION'); c.target=f
  legs.append(dict(e=e, p=ank))
def kick(t): a=1.0/FPS; return t/a if t<a else math.exp(-(t-a)/P['tau'])
if HOLD:   # 가슴의 움직임(쉬는 자세 대비) — 총·손 목표가 이것을 탄다(다른 제약이 Spine 을 안 건드려 지금 재도 같다)
  SW0=AW@B['Spine'].matrix_local; SWi=SW0.inverted(); DS={}
  for fr in range(F0,F1+1): sc.frame_set(fr); DS[fr]=(AW@pb['Spine'].matrix)@SWi
  G0=V((P['gx'],P['gy'],P['gz'])); GY=P['gyaw']; PT=P['pitch']; Rg=Mx.Rotation(GY,3,'Z')@Mx.Rotation(-PT,3,'X')
  for fr in range(F0,F1+1):
    D=DS[fr]; Dq=D.to_quaternion(); D3=Dq.to_matrix()
    GC.matrix_world=D @ Mx.Translation(G0) @ Mx.Rotation(GY,4,'Z') @ Mx.Rotation(-PT,4,'X') @ Mx.Translation(-GR) @ Bw
    for ch in ('location','rotation_quaternion','scale'): GC.keyframe_insert(ch, frame=fr)
    Mg=D@gunM(G0, PT, GY)
    for sd,H in hands.items():
      H['e'].location=Mg@GP['grip' if sd=='Right' else 'fore'] + D3@Rg@WOFF[sd]; H['e'].keyframe_insert('location', frame=fr)
      H['r'].rotation_quaternion=Dq@Q(Z,GY*P['hk'])@Q(X,-PT)@H['q0']; H['r'].keyframe_insert('rotation_quaternion', frame=fr)
  act=act0; sc.frame_start=F0; sc.frame_end=F1
else:
  act=bpy.data.actions.new('attack'); arm.animation_data_create(); arm.animation_data.action=act
  hips=pb['Hips']; s2=pb['Spine02']; s1=pb['Spine01']; s0=pb['Spine']; head=pb['Head']
  sc.frame_start=0; sc.frame_end=N
  YW=P['yaw']; G0=V((P['gx'],P['gy'],P['gz']))
  for fr in range(N+1):
    t=fr/FPS; k=kick(t) if fr<N else 0.0
    hips.location=wloc('Hips', V((0,0,-P['crouch'])))
    hips.rotation_quaternion=rot('Hips',Z,-YW*0.45)
    s2.rotation_quaternion=rot('Spine02',Z,-YW*0.25)@rot('Spine02',X,-P.get('lean',0.10)+P['ksp']*k)
    s1.rotation_quaternion=rot('Spine01',Z,-YW*0.30)@rot('Spine01',X,P['ksp']*0.5*k)
    s0.rotation_quaternion=rot('Spine',X,0)
    head.rotation_quaternion=rot('Head',Z,YW*0.9)@rot('Head',X,P.get('nod',0.12)-P['ksp']*0.5*k)   # 머리는 겨눈 쪽을 본다
    for b in (hips,s2,s1,s0,head): b.keyframe_insert('rotation_quaternion', frame=fr)
    hips.keyframe_insert('location', frame=fr)
    grip=G0+V((0, P['kb']*k, P['kb']*0.25*k)); pit=P['pitch']+P['kp']*k
    GC.matrix_world=Mx.Translation(grip) @ Mx.Rotation(-pit,4,'X') @ Mx.Translation(-GR) @ Bw   # 총 뼈 = 손잡이를 grip 에, 총구를 앞으로(기울기 pit)
    for ch in ('location','rotation_quaternion','scale'): GC.keyframe_insert(ch, frame=fr)
    Mg=gunM(grip, pit); Rp=Mx.Rotation(-pit,3,'X')
    for sd,H in hands.items():
      tgt=Mg@GP['grip' if sd=='Right' else 'fore'] + Rp@WOFF[sd]
      if kind=='ghost' and sd=='Right':   # 노리쇠: 반동이 가라앉으면 오른손이 손잡이를 놓고 노리쇠를 당겼다 밀고 돌아온다
        u=(t-P.get('b0',0.30))/(P.get('b1',0.75)-P.get('b0',0.30))
        if 0<u<1:
          bolt=Mg@GP['bolt']+Rp@V((0,0.04,-0.02)); back=Mg@(GP['bolt']+V((P.get('pull',0.14),0,0)))+Rp@V((0,0.04,-0.02))
          sm=lambda x: 0.5-0.5*math.cos(math.pi*x)
          tgt = tgt.lerp(bolt, sm(u/0.25)) if u<0.25 else bolt.lerp(back, sm((u-0.25)/0.25)) if u<0.5 else back.lerp(bolt, sm((u-0.5)/0.25)) if u<0.75 else bolt.lerp(tgt, sm((u-0.75)/0.25))
      H['e'].location=tgt; H['e'].keyframe_insert('location', frame=fr)
      H['r'].rotation_quaternion=Q(Z,-YW*P.get('hy',0.6))@Q(X,-pit)@H['q0']; H['r'].keyframe_insert('rotation_quaternion', frame=fr)
    for Lg in legs: Lg['e'].location=Lg['p']; Lg['e'].keyframe_insert('location', frame=fr)
bpy.context.view_layer.objects.active=arm
for o in sc.objects: o.select_set(o==arm)
# 손·발이 목표에 닿는가(굽기 전에 잰다 — 굽고 나면 상자가 없다)
err={}
for fr in (range(F0,F1+1) if HOLD else range(N+1)):
  sc.frame_set(fr)
  for sd,H in hands.items(): err['hand'+sd]=max(err.get('hand'+sd,0), ((AW@pb[sd+'Hand'].head)-H['e'].matrix_world.to_translation()).length)
  for i,Lg in enumerate(legs): err['foot%d'%i]=max(err.get('foot%d'%i,0), ((AW@pb[('Left','Right')[i]+'Foot'].head)-Lg['e'].matrix_world.to_translation()).length)
bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT')
bpy.ops.nla.bake(frame_start=F0 if HOLD else 0, frame_end=N, only_selected=True, visual_keying=True, clear_constraints=True, use_current_action=True, bake_types={'POSE'})
bpy.ops.object.mode_set(mode='OBJECT')
for o in [o for o in sc.objects if o.type=='EMPTY']: bpy.data.objects.remove(o, do_unlink=True)
print('REACH', ' · '.join('%s %.3f'%(k,v) for k,v in err.items()), '· 총 길이 %.3f'%(P['len']*P['gs']), '· 프레임', N)
for img in bpy.data.images:
  if img.size[0]>512: img.scale(512,512)
for o in sc.objects: o.select_set(o in (arm,body,gun))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, use_selection=True, export_animations=True, export_image_format='WEBP', export_image_quality=90)
print('DONE', kind, out)
