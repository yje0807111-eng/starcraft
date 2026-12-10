# 벌레·짐승 리그(Meshy 자동 리그 · Bone_000…) 걷기·대기 굽기 — 발끝(또는 발목)에 보조 뼈(EFF_*)를 붙여 빈 객체로 끌고 IK 로 다리를 풀어 굽는다
#   쓰는 법: blender -b -P scripts/crawl-walk.py -- <kind> 리그.glb 출력.glb walk|idle|work|atk [k=v…]
#   kind: tq 가시여왕 · sn 척후병 · mt 여제 · mg 화력병 · rv 리버 · pb 생산자(프로 일꾼) · ul 돌격괴수 · ws 스웜 일꾼(딱정벌레) · br 스웜링 — ul·ws·br 은 walk 만
#   끝에 REACH(발이 목표에서 벗어난 최대 거리)와 GAIT(디딘 발 빠르기 ÷ 메시 키 = RUN_GAIT 후보)를 찍는다
#   지금 값: 돌격괴수 기본값 · 스웜 일꾼 기본값(fps=60) · 스웜링 기본값(fps=60)
#   보조 뼈는 lock_ik 라 IK 가 안 돌린다 = 부모(다리 끝 뼈)에 붙은 「발끝 점」 · 가중치 없음
import bpy, sys, math, mathutils
argv=sys.argv[sys.argv.index('--')+1:]; kind,src,out,mode=argv[0],argv[1],argv[2],argv[3]
P={k:float(v) for k,v in (a.split('=') for a in argv[4:])}
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
sc=bpy.context.scene
for o in list(sc.objects):
  if o.type=='MESH' and o.name.startswith('Icosphere'): bpy.data.objects.remove(o, do_unlink=True)
arm=[o for o in sc.objects if o.type=='ARMATURE'][0]; mesh=[o for o in sc.objects if o.type=='MESH'][0]; HGT=mesh.dimensions.z   # 쉬는 자세 메시 키
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
V=mathutils.Vector; Q=mathutils.Quaternion
X=V((1,0,0)); Y=V((0,1,0)); Z=V((0,0,1)); FWD=V((0,-1,0))
# 다리 = (끝 뼈, IK 마디 수(보조 뼈 빼고), 발끝 점(월드), 위상, 회전을 붙들 발 뼈 또는 None, 보폭 배율, 보폭 가운데 옮김(+ = 뒤))
if kind=='tq':
  LEGS=[('Bone_004',2,(-0.789,-0.816,0.035),0.0,None,1.0,P.get('fc',0.0)), ('Bone_007',2,(0.777,-0.816,0.035),0.5,None,1.0,P.get('fc',0.0)),
        ('Bone_010',1,(-0.761,0.828,0.001),0.5,None,P.get('rear',0.8),P.get('rc',0.0)), ('Bone_012',1,(0.760,0.834,0.0),0.0,None,P.get('rear',0.8),P.get('rc',0.0))]
elif kind=='sn':
  LEGS=[('Bone_005',3,None,0.0,('Bone_004',),1.0,P.get('rc',0.0)), ('Bone_009',3,None,0.5,('Bone_008',),1.0,P.get('rc',0.0)),
        ('Bone_041',3,(1.194,-1.460,0.001),0.5,None,P.get('claw',0.8),P.get('fc',0.0)), ('Bone_043',3,(-1.199,-1.462,0.0),0.0,None,P.get('claw',0.8),P.get('fc',0.0))]
elif kind=='mt':
  LEGS=[('Bone_014',2,(0.059,0.111,0.238),0.0,('Bone_036',),1.0,0.0), ('Bone_017',2,(-0.052,0.111,0.238),0.5,('Bone_039',),1.0,0.0)]
elif kind=='mg':   # 화력병 — 발목 = 발 뼈 머리(정강이 꼬리와 떨어져 있다) · 발 + 뒤꿈치 가시(정강이 자식)를 함께 붙든다
  LEGS=[('Bone_010',2,(0.289,0.275,0.111),0.0,('Bone_023','Bone_024'),1.0,0.0), ('Bone_013',2,(-0.289,0.275,0.111),0.5,('Bone_027','Bone_028'),1.0,0.0)]
elif kind=='rv':   # 리버 — 여덟 다리 · 한쪽은 뒤 → 가운데2 → 가운데1 → 앞 차례로 물결(0.25씩) · 반대쪽은 반 주기 어긋남
  MID=[]   # 가운데 다리(리그에 뼈가 없다 — 몸통 뼈에 묶여 있었다): 낮은 정점으로 기둥 중심을 잡고 2마디 뼈를 새로 단다
  if P.get('mid',1):
    MW=mesh.matrix_world; PV=[(MW@v.co) for v in mesh.data.vertices]
    for sd,tag in ((-1,'L'),(1,'R')):
      for nm,(y0,y1),ph in (('1',(-0.2,0.25),0.5),('2',(0.25,0.62),0.25)):
        low=[p for p in PV if p.z<0.2 and sd*p.x>0 and y0<=p.y<y1]; cx=sum(p.x for p in low)/len(low); cy=sum(p.y for p in low)/len(low)
        MID.append(dict(n=tag+nm, sd=sd, c=(cx,cy), ph=(ph+(0.5 if sd>0 else 0.0))%1.0))
  LEGS=[('Bone_006',3,None,0.0,('Bone_005',),1.0,0.0), ('Bone_020',3,None,(0.75 if MID else 0.25),('Bone_019',),1.0,0.0),
        ('Bone_010',3,None,0.5,('Bone_009',),1.0,0.0), ('Bone_024',3,None,(0.25 if MID else 0.75),('Bone_023',),1.0,0.0)]
  for m in MID: LEGS.append(('MIDb_'+m['n'],2,(m['c'][0],m['c'][1],0.13),m['ph'],None,1.0,0.0))
elif kind=='ul':   # 돌격괴수 — 네 다리 트롯(앞오+뒤왼 / 앞왼+뒤오) · 발목에 보조 뼈(어깨/엉덩이까지 3마디) · 발(+발가락)은 월드 회전 복사
  cf,cr=P.get('fc',0.12),P.get('rc',-0.18)
  fn,rn=int(P.get('fcc',2)),int(P.get('rcc',2))   # 앞은 어깨(022/027)·뒤는 허벅지를 몸에 두고 두 마디만 — 세 마디면 뒷무릎이 걸음마다 옆으로 0.17(키의 9%) 벌어졌다 닫히고 어깨 혹이 흔들렸다(뒤뚱)
  LEGS=[('Bone_020',fn,(0.661,-0.472,0.257),0.0,('Bone_019',),1.0,cf), ('Bone_025',fn,(-0.661,-0.472,0.257),0.5,('Bone_024',),1.0,cf),
        ('Bone_011',rn,(0.472,1.039,0.352),0.5,('Bone_010',),1.0,cr), ('Bone_006',rn,(-0.483,1.039,0.352),0.0,('Bone_005',),1.0,cr)]
elif kind=='ws':   # 스웜 일꾼(딱정벌레) — 여섯 다리 세발 걸음(앞왼·가운데오·뒤왼 / 앞오·가운데왼·뒤오) · 발끝 보조 뼈
  fc,mc=P.get('fc',0.1),P.get('mc',0.05)
  LEGS=[('Bone_016',3,(-0.55,-1.02,0.023),0.0,None,1.0,fc), ('Bone_019',3,(0.535,-1.026,0.026),0.5,None,1.0,fc),
        ('Bone_006',3,(-0.933,-0.792,0.0),0.5,None,P.get('mid',1.0),mc), ('Bone_010',3,(0.929,-0.813,0.007),0.0,None,P.get('mid',1.0),mc),
        ('Bone_022',3,(-0.604,1.034,0.02),0.0,None,1.0,0.0), ('Bone_025',3,(0.607,1.022,0.003),0.5,None,1.0,0.0)]
elif kind=='br':   # 스웜링 — 옆으로 벌린 네 다리 트롯 · 발목(발가락들이 퍼지는 점)에 보조 뼈(어깨/엉덩이까지 3마디) · 발가락은 월드 회전 복사
  cf,cr=P.get('fc',0.25),P.get('rc',-0.05)   # 앞다리는 쉴 때 거의 다 뻗어 있어 보폭 가운데를 뒤로 옮긴다
  LEGS=[('Bone_012',3,(1.564,-0.557,0.164),0.0,('Bone_025','Bone_026','Bone_027','Bone_028'),1.0,cf), ('Bone_015',3,(-1.564,-0.557,0.164),0.5,('Bone_029','Bone_030','Bone_031','Bone_032'),1.0,cf),
        ('Bone_004',3,(1.4535,0.711,0.176),0.5,('Bone_021','Bone_022'),1.0,cr), ('Bone_007',3,(-1.4535,0.711,0.176),0.0,('Bone_023','Bone_024'),1.0,cr)]
else:              # 생산자(프로 일꾼) — 두 팔 끝 집게로 땅을 짚는다 · 손목 IK + 손(집게 넷의 부모) 회전 붙들기
  LEGS=[('Bone_002',2,None,0.0,('Bone_001',),1.0,0.0), ('Bone_005',2,None,0.5,('Bone_004',),1.0,0.0)]
# 땅 표시 뼈(GND_*) — 게임은 「가장 낮은 뼈 머리」를 땅에 둔다(90-m3d 가 스킨 bbox 대신 뼈로 잰다). 발이 뼈 머리보다 한참 아래인 리그엔
#   발바닥 점에 가중치 없는 뼈를 달아 그 높이를 알려 준다(생산자 집게 끝 · 리버 발바닥)
GND={'pb':[('Bone_014',(-0.845,-0.372,0.005)),('Bone_020',(0.888,-0.035,0.0))], 'rv':[('Bone_005',(-0.306,0.942,0.131)),('Bone_023',(0.541,-0.460,0.128))],
     'ul':[('Bone_018',(0.672,-0.724,0.0)),('Bone_023',(-0.672,-0.724,0.0))], 'ws':[('Bone_006',(-0.933,-0.792,0.0)),('Bone_010',(0.933,-0.792,0.0))], 'br':[('Bone_025',(2.015,-0.445,0.0)),('Bone_029',(-2.015,-0.445,0.0))]}.get(kind,[])
# 보조 뼈 만들기(편집 모드)
bpy.context.view_layer.objects.active=arm
for o in sc.objects: o.select_set(o==arm)
bpy.ops.object.mode_set(mode='EDIT'); inv=arm.matrix_world.inverted(); EB=arm.data.edit_bones
for m in (MID if kind=='rv' else []):   # 엉덩이(몸통 아래 0.50) → 무릎(바깥으로 0.05 · 0.31) → 발(0.13)
  cx,cy=m['c']; a=EB.new('MIDa_'+m['n']); a.head=inv@V((cx,cy,P.get('mh',0.50))); a.tail=inv@V((cx+m['sd']*P.get('mk',0.05),cy,P.get('mkz',0.31))); a.parent=EB['Bone_004']; a.use_deform=True
  b=EB.new('MIDb_'+m['n']); b.head=a.tail; b.tail=inv@V((cx,cy,0.13)); b.parent=a; b.use_connect=True; b.use_deform=True
for n,cc,tip,ph,foot,sm,cs in LEGS:
  if tip is None: continue
  eb=EB.new('EFF_'+n); t=V(tip); eb.head=inv@(t+V((0,0,0.04))); eb.tail=inv@t; eb.parent=EB[n]; eb.use_deform=False; eb.use_connect=False
for n,pt in GND:
  eb=EB.new('GND_'+n); t=V(pt); eb.head=inv@t; eb.tail=inv@(t+V((0,0,0.04))); eb.parent=EB[n]; eb.use_deform=False; eb.use_connect=False
bpy.ops.object.mode_set(mode='OBJECT')
if kind=='rv' and MID:   # 가중치: 기둥 반경 R0 안 · z ≤ ZF 는 다리 뼈가 전부 · 반경 R1 · z ZT 로 가며 원래 주인에게 돌려준다(아래 마디/윗 마디는 무릎 높이로 가른다)
  R0,R1,ZF,ZT=P.get('r0',0.16),P.get('r1',0.22),P.get('zf',0.30),P.get('zt',0.48)
  def sm(e0,e1,x): u=max(0.0,min(1.0,(x-e0)/(e1-e0))); return u*u*(3-2*u)
  MW=mesh.matrix_world; G={m['n']:(mesh.vertex_groups.new(name='MIDa_'+m['n']), mesh.vertex_groups.new(name='MIDb_'+m['n'])) for m in MID}
  nv=0
  for v in mesh.data.vertices:
    p=MW@v.co
    for m in MID:
      d=math.hypot(p.x-m['c'][0], p.y-m['c'][1]); w=(1-sm(R0,R1,d))*(1-sm(ZF,ZT,p.z))
      if w<=0.001: continue
      for g in v.groups: g.weight*=(1-w)
      wb=w*(1-sm(0.26,0.36,p.z)); ga,gb=G[m['n']]
      if w-wb>0.001: ga.add([v.index], w-wb, 'REPLACE')
      if wb>0.001: gb.add([v.index], wb, 'REPLACE')
      nv+=1; break
  print('MID verts', nv, [(m['n'],round(m['c'][0],3),round(m['c'][1],3),m['ph']) for m in MID])
A3=arm.matrix_world.to_3x3(); B=arm.data.bones; pb=arm.pose.bones
def bone_axis(n, a): return ((A3 @ B[n].matrix_local.to_3x3()).inverted() @ a).normalized()
def rot(n, a, ang): return Q(bone_axis(n,a), ang)
def loc(n, w): return (A3@B[n].matrix_local.to_3x3()).inverted()@w
FPS=int(P.get('fps',60 if kind in ('ws','br') else 30)); sc.render.fps=FPS
T=P.get('T', {'tq':0.5,'sn':0.42,'mt':0.62,'mg':0.62,'rv':1.0,'pb':0.5,'ul':0.48,'ws':0.24,'br':0.3}[kind] if mode=='walk' else 1.0 if mode in ('work','atk') else {'tq':2.4,'sn':2.2,'mt':3.0,'mg':2.8,'rv':3.2,'pb':2.4}[kind]); N=round(T*FPS)
sc.frame_start=0; sc.frame_end=N
for b in pb: b.rotation_mode='QUATERNION'; b.rotation_quaternion=Q(); b.location=V()
legs=[]
for n,cc,tip,ph,foot,sm,cs in (LEGS if mode!='atk' else []):   # 공격 = 손으로 돌리는 FK(발 붙들기 없음 · 뿌리 뼈는 게임이 버리니 안 움직인다)
  if tip is None: ikb=n; p0=arm.matrix_world@B[n].tail_local; chain=cc
  else: ikb='EFF_'+n; p0=arm.matrix_world@B[ikb].tail_local; chain=cc+1; pb[ikb].lock_ik_x=pb[ikb].lock_ik_y=pb[ikb].lock_ik_z=True
  e=bpy.data.objects.new('T_'+n, None); sc.collection.objects.link(e); e.location=p0
  k=pb[ikb].constraints.new('IK'); k.target=e; k.chain_count=chain; k.use_tail=True; k.use_stretch=False
  L=dict(e=e, p0=p0.copy(), ph=ph, sm=sm, cs=cs, ikb=ikb, tg=[])
  L['fs']=[]
  for fb in (foot or ()):   # 발(들)은 쉴 때의 월드 회전을 붙든다 — 발목 빈 객체의 자식이라 같이 옮겨 간다
    f=bpy.data.objects.new('F_'+fb, None); sc.collection.objects.link(f); f.parent=e; f.rotation_mode='QUATERNION'
    q0=(arm.matrix_world@B[fb].matrix_local).to_quaternion(); c=pb[fb].constraints.new('COPY_ROTATION'); c.target=f; L['fs'].append((f,q0))
  legs.append(L)
def ease(u): return 0.5-0.5*math.cos(math.pi*u)
DUTY=P.get('duty',{'tq':0.55,'sn':0.5,'mt':0.6,'mg':0.6,'rv':0.75,'pb':0.55,'ul':0.5,'ws':0.5,'br':0.45}[kind]); S=P.get('S',{'tq':0.44,'sn':0.62,'mt':0.56,'mg':0.52,'rv':0.36,'pb':0.42,'ul':0.84,'ws':0.5,'br':1.6}[kind]); H=P.get('H',{'tq':0.13,'sn':0.15,'mt':0.15,'mg':0.15,'rv':0.10,'pb':0.13,'ul':0.16,'ws':0.12,'br':0.2}[kind])
act=bpy.data.actions.new(mode); arm.animation_data_create(); arm.animation_data.action=act
KEYR=set(); KEYL=set()
def setr(n,q): pb[n].rotation_quaternion=q; KEYR.add(n)
def setl(n,w): pb[n].location=loc(n,w); KEYL.add(n)
for fr in range(N+1):
  t=(fr%N)/N; s2=math.sin(2*math.pi*t); c2=math.cos(2*math.pi*t); s4=math.sin(4*math.pi*t)
  for L in legs:
    p=L['p0'].copy(); pitch=0.0
    if mode=='walk':
      s=(t+L['ph'])%1.0; SS=S*L['sm']
      p.y+=L['cs']
      if s<DUTY: u=s/DUTY; p.y+=-SS/2+SS*u                                       # 디딤: 몸이 앞(−Y)으로 가니 발은 뒤로
      else:
        u=(s-DUTY)/(1-DUTY); p.y+=SS/2-SS*ease(u); p.z+=H*math.sin(math.pi*u)**0.8   # 들고 앞으로 내딛기
        pitch=-P.get('toe',0.25)*math.sin(math.pi*u)
    elif mode=='work' and legs.index(L)==(0 if t<0.5 else 1):   # 생산자 작업 — 반 주기마다 한 팔씩: 들어 올려 앞으로 → 내려찍기 → 잠깐 박고 → 돌아오기
      u=(t%0.5)/0.5; FY,UP=P.get('fy',0.13),P.get('up',0.22)
      if u<0.45: a=ease(u/0.45); p.y-=FY*a; p.z+=UP*a; pitch=-0.6*a
      elif u<0.58: b=(u-0.45)/0.13; b=b*b; p.y-=FY; p.z+=UP*(1-b); pitch=-0.6+1.0*b
      elif u<0.75: p.y-=FY; pitch=0.4
      else: c=ease((u-0.75)/0.25); p.y-=FY*(1-c); p.z+=0.05*math.sin(math.pi*c); pitch=0.4*(1-c)
    L['e'].location=p; L['e'].keyframe_insert('location', frame=fr); L['tg'].append(p.copy())
    for f,q0 in L['fs']: f.rotation_quaternion=q0 if pitch==0 else (Q(X,pitch)@q0); f.keyframe_insert('rotation_quaternion', frame=fr)
  if kind=='tq':
    if mode=='walk':
      dip=0.5+0.5*math.cos(4*math.pi*(t-P.get('lag',0.05)))                      # 대각 두 다리가 디딜 때마다 내려앉는다(한 주기 두 번)
      setl('Bone_000', V((P.get('sway',0.02)*s2, 0, -P.get('crouch',0.03)-P.get('bob',0.035)*dip)))
      setr('Bone_000', rot('Bone_000',FWD,P.get('roll',0.05)*s2) @ rot('Bone_000',Z,P.get('yaw',0.06)*c2) @ rot('Bone_000',X,P.get('pitch',0.03)*s4))
      setr('Bone_002', rot('Bone_002',Z,-P.get('yaw',0.06)*0.7*c2))
      for n,sg in (('Bone_016',1),('Bone_019',-1)): setr(n, rot(n,Z,sg*0.12*s4))   # 앞 집게가 걸음마다 오므렸다 편다
      setr('Bone_013', rot('Bone_013',Z,0.15*s2))
    else:
      setl('Bone_000', V((P.get('sway',0.012)*s2, 0, -P.get('crouch',0.01)-P.get('breath',0.02)*(0.5-0.5*math.cos(4*math.pi*t)))))
      setr('Bone_000', rot('Bone_000',FWD,0.02*s2) @ rot('Bone_000',Z,P.get('look',0.08)*math.sin(2*math.pi*t+0.4)))
      setr('Bone_002', rot('Bone_002',X,0.03*s4) @ rot('Bone_002',Z,P.get('look',0.08)*0.8*s2))
      for n,sg in (('Bone_016',1),('Bone_019',-1)): setr(n, rot(n,Z,sg*0.18*max(0,math.sin(6*math.pi*t))**2))   # 집게 딸깍
      setr('Bone_013', rot('Bone_013',Z,0.12*math.sin(2*math.pi*t+1.0)))
  elif kind=='sn' and mode=='atk':   # 척후병 낫 내려치기 — 몸을 젖히며 두 낫을 치켜들고(0~38%) → 몸을 숙이며 내려친다(38~50%) → 돌아온다
    if t<0.38: k=-ease(t/0.38)
    elif t<0.5: v=(t-0.38)/0.12; k=-1+1.35*(v*v*(3-2*v))
    else: k=0.35*(1-ease((t-0.5)/0.5))
    ka=k if k<0 else k*P.get('over',0.5)
    setr('Bone_003', rot('Bone_003',X,P.get('sp',0.22)*ka)); setr('Bone_002', rot('Bone_002',X,P.get('sp',0.22)*0.5*ka))
    setr('Bone_014', rot('Bone_014',X,0.12*ka))
    for n in ('Bone_035','Bone_038'): setr(n, rot(n,X,P.get('arm',0.9)*ka))
    for n in ('Bone_034','Bone_037'): setr(n, rot(n,X,P.get('arm',0.9)*0.5*ka))
    for n in ('Bone_033','Bone_036'): setr(n, rot(n,X,P.get('arm',0.9)*0.3*ka))
    setr('Bone_040', rot('Bone_040',X,0.25*abs(k)))
    setr('Bone_012', rot('Bone_012',X,-0.15*k))
  elif kind=='sn':
    if mode=='walk':
      dip=0.5+0.5*math.cos(4*math.pi*(t-P.get('lag',0.05)))
      setl('Bone_000', V((P.get('sway',0.025)*s2, 0, -P.get('crouch',0.04)-P.get('bob',0.05)*dip)))
      setr('Bone_000', rot('Bone_000',FWD,P.get('roll',0.04)*s2) @ rot('Bone_000',Z,P.get('yaw',0.05)*c2) @ rot('Bone_000',X,-P.get('pitch',0.025)*s4))
      setr('Bone_003', rot('Bone_003',Z,-P.get('yaw',0.05)*0.8*c2))
      setr('Bone_014', rot('Bone_014',X,P.get('nod',0.05)*s4))
      setr('Bone_040', rot('Bone_040',X,0.08*max(0,s4)))
      setr('Bone_012', rot('Bone_012',Z,0.1*s2))
    else:
      setl('Bone_000', V((0.012*s2, 0, -0.01-P.get('breath',0.022)*(0.5-0.5*math.cos(4*math.pi*t)))))
      setr('Bone_000', rot('Bone_000',FWD,0.02*s2))
      setr('Bone_003', rot('Bone_003',Z,P.get('look',0.1)*s2) @ rot('Bone_003',X,0.02*s4))
      setr('Bone_014', rot('Bone_014',Z,P.get('look',0.1)*0.7*math.sin(2*math.pi*t-0.6)))
      setr('Bone_040', rot('Bone_040',X,0.14*max(0,math.sin(4*math.pi*t+0.5))**3))   # 입을 딸깍
      setr('Bone_012', rot('Bone_012',Z,0.08*math.sin(2*math.pi*t+1.2)))
  elif kind=='mt':
    if mode=='walk':
      w=math.sin(2*math.pi*(t-P.get('lag',0.04)))
      setl('Bone_000', V((-P.get('sway',0.03)*s2, 0, -P.get('crouch',0.05)-P.get('bob',0.035)*(1-abs(w))**2)))
      setr('Bone_000', rot('Bone_000',FWD,P.get('roll',0.03)*s2) @ rot('Bone_000',Z,P.get('yaw',0.06)*s2) @ rot('Bone_000',X,P.get('lean',0.06)))
      setr('Bone_001', rot('Bone_001',Z,-P.get('yaw',0.06)*0.8*s2))
      setr('Bone_013', rot('Bone_013',X,-P.get('lean',0.06)*0.6))
      for n,sg in (('Bone_028',-1),('Bone_031',1)): setr(n, rot(n,X,P.get('arm',0.22)*math.sin(2*math.pi*t+(0 if sg>0 else math.pi)-0.5)))
      for n,sg in (('Bone_022',1),('Bone_023',-1)): setr(n, rot(n,X,0.08*math.sin(2*math.pi*t+(0 if sg>0 else math.pi))))   # 옆 자락이 다리를 따라 흔들린다
      setr('Bone_025', rot('Bone_025',X,0.06+0.04*s4))
    else:
      setl('Bone_000', V((P.get('sway',0.012)*s2, 0, -0.015-P.get('breath',0.015)*(0.5-0.5*math.cos(4*math.pi*t)))))
      setr('Bone_000', rot('Bone_000',FWD,0.012*s2))
      setr('Bone_001', rot('Bone_001',Z,P.get('look',0.1)*s2) @ rot('Bone_001',X,0.015*s4))
      setr('Bone_013', rot('Bone_013',Z,P.get('look',0.1)*0.7*math.sin(2*math.pi*t-0.6)))
      for n,sg in (('Bone_028',-1),('Bone_031',1)): setr(n, rot(n,X,0.05*math.sin(4*math.pi*t+(0 if sg>0 else 0.9))))
      for n in ('Bone_022','Bone_023'): setr(n, rot(n,X,0.03*math.sin(2*math.pi*t+0.8)))
      setr('Bone_025', rot('Bone_025',X,0.03*math.sin(2*math.pi*t+1.3)))
  elif kind=='mg':
    if mode=='walk':
      w=math.sin(2*math.pi*(t-P.get('lag',0.04)))
      setl('Bone_000', V((-P.get('sway',0.03)*s2, 0, -P.get('crouch',0.05)-P.get('bob',0.04)*(1-abs(w))**2)))
      setr('Bone_000', rot('Bone_000',FWD,P.get('roll',0.03)*s2) @ rot('Bone_000',Z,P.get('yaw',0.06)*s2) @ rot('Bone_000',X,P.get('lean',0.05)))
      setr('Bone_002', rot('Bone_002',Z,-P.get('yaw',0.06)*0.9*s2) @ rot('Bone_002',X,0.02*(1-abs(w))**2))
      setr('Bone_021', rot('Bone_021',X,-P.get('lean',0.05)*0.8))
      for n in ('Bone_017','Bone_019'): setr(n, rot(n,X,0.03*s4))            # 총을 든 두 팔 — 걸음마다 살짝 출렁
      for n in ('Bone_008','Bone_009'): setr(n, rot(n,X,0.05*math.sin(4*math.pi*t-0.8)))   # 등 연료통
    else:
      setl('Bone_000', V((P.get('sway',0.012)*s2, 0, -0.02-P.get('breath',0.012)*(0.5-0.5*math.cos(4*math.pi*t)))))
      setr('Bone_000', rot('Bone_000',FWD,0.012*s2))
      setr('Bone_002', rot('Bone_002',X,0.02*s4) @ rot('Bone_002',Z,P.get('look',0.08)*s2))
      setr('Bone_021', rot('Bone_021',Z,P.get('look',0.08)*1.2*math.sin(2*math.pi*t-0.6)))
      for n in ('Bone_017','Bone_019'): setr(n, rot(n,X,0.02*math.sin(4*math.pi*t+0.7)))
  elif kind=='rv':
    seg=('Bone_001','Bone_004','Bone_003','Bone_002','Bone_018')   # 꼬리 쪽 → 머리 쪽
    if mode=='walk':
      setl('Bone_000', V((0.012*s2, 0, -P.get('bob',0.02)*(0.5+0.5*math.cos(4*math.pi*t)))))
      for i,n in enumerate(seg):   # 몸통 물결 — 혹이 앞에서 뒤로 흐른다
        setr(n, rot(n,X,P.get('wave',0.035)*math.sin(2*math.pi*t+i*0.9)) @ rot(n,Z,P.get('wag',0.025)*math.sin(2*math.pi*t+i*0.7)))
      setr('Bone_014', rot('Bone_014',X,P.get('tail',0.25)) @ rot('Bone_014',Z,0.12*math.sin(2*math.pi*t-1.0)))   # 꼬리 끝을 발바닥 높이까지 든다
      setr('Bone_016', rot('Bone_016',X,0.05*s4))
    else:
      setl('Bone_000', V((0, 0, -P.get('breath',0.015)*(0.5-0.5*math.cos(2*math.pi*t)))))
      for i,n in enumerate(seg): setr(n, rot(n,X,0.02*math.sin(2*math.pi*t+i*0.6)))
      setr('Bone_014', rot('Bone_014',X,P.get('tail',0.25)) @ rot('Bone_014',Z,0.08*math.sin(2*math.pi*t+0.5)))
      setr('Bone_016', rot('Bone_016',Z,P.get('look',0.12)*math.sin(2*math.pi*t-0.4)))
  elif kind=='ul':   # 돌격괴수 — 대각 두 다리가 디딜 때마다 몸이 쿵 내려앉고(한 주기 두 번) 목·칼날·꼬리가 늦게 따라 출렁인다
    dip=0.5+0.5*math.cos(4*math.pi*(t-P.get('lag',0.06)))
    setl('Bone_000', V((P.get('sway',0.03)*s2, 0, -P.get('crouch',0.1)-P.get('bob',0.05)*dip)))
    setr('Bone_000', rot('Bone_000',FWD,P.get('roll',0.04)*s2) @ rot('Bone_000',Z,P.get('yaw',0.04)*c2))
    for n,k in (('Bone_003',0.4),('Bone_002',0.4),('Bone_001',0.3)): setr(n, rot(n,Z,-P.get('yaw',0.04)*k*c2) @ rot(n,FWD,-P.get('roll',0.04)*0.3*s2))
    setr('Bone_017', rot('Bone_017',X,P.get('nod',0.06)*math.cos(4*math.pi*(t-0.14))))
    setr('Bone_031', rot('Bone_031',X,P.get('blade',0.07)*math.cos(4*math.pi*(t-0.2))) @ rot('Bone_031',Z,0.04*s2))
    setr('Bone_030', rot('Bone_030',X,0.05*s4))
    setr('Bone_015', rot('Bone_015',Z,P.get('tail',0.15)*math.sin(2*math.pi*t-0.8)) @ rot('Bone_015',X,0.04*s4))
    setr('Bone_014', rot('Bone_014',Z,P.get('tail',0.15)*0.8*math.sin(2*math.pi*t-1.6)))
  elif kind=='ws':   # 스웜 일꾼 — 종종걸음 · 몸이 좌우로 비틀고 배가 반대로 흔들리며 턱이 딸깍인다
    setl('Bone_000', V((P.get('sway',0.015)*s2, 0, -P.get('crouch',0.1)-P.get('bob',0.025)*(0.5+0.5*math.cos(4*math.pi*(t-P.get('lag',0.05)))))))
    setr('Bone_000', rot('Bone_000',Z,P.get('yaw',0.06)*s2) @ rot('Bone_000',FWD,P.get('roll',0.03)*s2))
    setr('Bone_002', rot('Bone_002',Z,-P.get('yaw',0.06)*0.6*s2) @ rot('Bone_002',X,0.03*s4))
    setr('Bone_005', rot('Bone_005',Z,-P.get('yaw',0.06)*0.8*s2) @ rot('Bone_005',X,-0.03*s4))
    setr('Bone_004', rot('Bone_004',Z,-P.get('yaw',0.06)*0.5*math.sin(2*math.pi*t-0.7)))
    setr('Bone_015', rot('Bone_015',X,0.12*max(0,math.sin(4*math.pi*t))**2))
  elif kind=='br':   # 스웜링 — 몸을 낮게 깐 도마뱀식 종종걸음 · 몸통이 S 자로 좌우로 휘고 머리는 앞을 붙들며 꼬리가 반대로 흔들린다
    setl('Bone_000', V((P.get('sway',0.03)*s2, 0, -P.get('crouch',0.12)-P.get('bob',0.04)*(0.5+0.5*math.cos(4*math.pi*(t-P.get('lag',0.05)))))))
    setr('Bone_000', rot('Bone_000',Z,P.get('yaw',0.1)*s2) @ rot('Bone_000',FWD,P.get('roll',0.04)*s2))
    for n,k,ph in (('Bone_003',-0.3,0.3),('Bone_002',-0.4,0.6),('Bone_001',-0.3,0.9)): setr(n, rot(n,Z,P.get('yaw',0.1)*k*math.sin(2*math.pi*t-ph)))
    setr('Bone_020', rot('Bone_020',Z,-P.get('yaw',0.1)*0.5*s2) @ rot('Bone_020',X,0.04*s4))
    setr('Bone_011', rot('Bone_011',Z,-P.get('tail',0.25)*math.sin(2*math.pi*t-0.6)))
    setr('Bone_010', rot('Bone_010',Z,-P.get('tail',0.25)*0.8*math.sin(2*math.pi*t-1.3)))
  elif mode=='work':   # 생산자 작업 — 몸을 앞으로 숙이고 찍는 팔 쪽으로 기운다(위치 트랙은 게임이 버리니 회전만)
    hit=max(0.0,math.sin(math.pi*min(1.0,max(0.0,((t%0.5)/0.5-0.45)/0.3))))
    setr('Bone_000', rot('Bone_000',X,P.get('lean',0.12)+0.06*hit) @ rot('Bone_000',FWD,P.get('roll',0.07)*s2))
    setr('Bone_007', rot('Bone_007',X,-0.12*hit))
  else:
    if mode=='walk':
      w=math.sin(2*math.pi*(t-P.get('lag',0.04)))
      setl('Bone_000', V((-P.get('sway',0.04)*s2, 0, -P.get('crouch',0.02)-P.get('bob',0.04)*(1-abs(w))**2)))
      setr('Bone_000', rot('Bone_000',FWD,P.get('roll',0.08)*s2) @ rot('Bone_000',Z,P.get('yaw',0.06)*s2) @ rot('Bone_000',X,P.get('lean',0.06)))
      setr('Bone_007', rot('Bone_007',X,-0.1*s4))
    else:
      setl('Bone_000', V((0.01*s2, 0, -0.01-P.get('breath',0.025)*(0.5-0.5*math.cos(4*math.pi*t)))))
      setr('Bone_000', rot('Bone_000',Z,P.get('look',0.12)*s2) @ rot('Bone_000',FWD,0.03*math.sin(2*math.pi*t+0.9)))
      setr('Bone_007', rot('Bone_007',X,0.06*math.sin(2*math.pi*t+1.5)))
  for n in KEYR: pb[n].keyframe_insert('rotation_quaternion', frame=fr)
  for n in KEYL: pb[n].keyframe_insert('location', frame=fr)
bpy.context.view_layer.objects.active=arm
for o in sc.objects: o.select_set(o==arm)
bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT')
bpy.ops.nla.bake(frame_start=0, frame_end=N, only_selected=True, visual_keying=True, clear_constraints=True, use_current_action=True, bake_types={'POSE'})
bpy.ops.object.mode_set(mode='OBJECT')
if mode=='walk':   # 발이 목표를 따라갔나(IK 가 못 닿으면 디딜 때 끌린다) · 디딘 발 빠르기 ÷ 메시 키 = RUN_GAIT 후보
  err=[0.0]*len(legs)
  for fr in range(N):
    sc.frame_set(fr)
    for i,L in enumerate(legs): err[i]=max(err[i], (arm.matrix_world@pb[L['ikb']].tail - L['tg'][fr]).length)
  hgt=HGT
  print('REACH', ' '.join('%s:%.3f'%(L['ikb'],e) for L,e in zip(legs,err)))
  print('GAIT %.2f u/s / 키 %.2f = %.2f'%(S/(DUTY*T), hgt, S/(DUTY*T)/hgt))
for L in legs:
  for f,q0 in L['fs']: bpy.data.objects.remove(f, do_unlink=True)
  bpy.data.objects.remove(L['e'], do_unlink=True)
for img in bpy.data.images:
  if img.size[0]>512: img.scale(512,512)
for o in sc.objects: o.select_set(o in (arm,mesh))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, use_selection=True, export_animations=True, export_image_format='WEBP', export_image_quality=90)
print('DONE', kind, mode, N, 'frames')
