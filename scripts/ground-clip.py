# 🦶 대기 클립이 떠 있으면 땅에 내린다 — 클립 내내 가장 낮은 **발바닥(메시 정점)** 이 쉬는 자세의 발바닥보다 높으면 그만큼 뿌리 뼈(Hips) 위치 키를 내린다
#   (2026-12-10 사용자 「대기할 때에 발 뜨는것도 고쳐줘」 — Meshy 대기 클립(Long_Breathe…)이 몸 전체를 들어 올려 두었다)
#   게임은 모델을 **쉬는 자세의 뼈**로 땅에 세운다(90-m3d 로더 off.y) → 클립이 몸을 들면 대기 때만 발이 뜬다
#   ⚠ 뼈로 재면 틀린다 — 처음에 가장 낮은 뼈 머리로 맞췄더니 발 각도가 쉬는 자세와 달라 발바닥이 키의 1~2% 땅에 박혔다 → 변형된 메시의 최저 정점으로 잰다
#   잰 값(발바닥 · 2026-12-10): 레인저 +0.071(키의 4.2%) · 저격수 +0.086(약 5%) · 의무병 +0.073(약 4%) · 정비공 +0.037(2.2%) — 아래 GROUND 줄이 찍는다 · 걷기(IK)·조준 클립은 0 근처라 안 건드린다
#     ⛔ 아칸(2.1%)·하이세이지(0.5%)는 일부러 뜬다(아칸 부유 · 하이세이지 float 클립) — 넣지 말 것
#   쓰기: blender -b -P scripts/ground-clip.py -- 입력폴더 출력폴더 파일.glb …   (1cm 안 뜬 파일은 건너뛴다 · 총 든 클립(GUN 뼈·GUN_MESH)도 그대로 내보낸다)
import bpy, sys, json, struct, mathutils
argv=sys.argv[sys.argv.index('--')+1:]; ind, outd, files = argv[0], argv[1], argv[2:]
V=mathutils.Vector
def clip_fps(path):   # calm-walk.py 와 같다 — 가져오기 전에 장면 fps 를 파일에 맞춰야 키가 정수 프레임에 놓인다
  b=open(path,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); a=max((j['accessors'][sm['input']] for sm in j['animations'][0]['samplers']), key=lambda x:x['count'])
  return round((a['count']-1)/a['max'][0])
for fn in files:
  src=ind+'/'+fn
  bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.fps=clip_fps(src)
  bpy.ops.import_scene.gltf(filepath=src)
  for o in list(sc.objects):
    if o.type=='MESH' and o.name.startswith('Icosphere'): bpy.data.objects.remove(o, do_unlink=True)
  arm=[o for o in sc.objects if o.type=='ARMATURE'][0]; pb=arm.pose.bones; B=arm.data.bones; AW=arm.matrix_world
  act=arm.animation_data.action; F0,F1=(round(x) for x in act.frame_range)
  body=[o for o in sc.objects if o.type=='MESH' and not o.name.startswith('GUN')]   # 손에 든 총은 빼고(낮춰 든 총구가 발보다 낮다)
  def mlow():   # 지금 자세의 가장 낮은 정점(변형 반영)
    dg=bpy.context.evaluated_depsgraph_get(); lo=1e9
    for o in body:
      e=o.evaluated_get(dg); me=e.to_mesh(); lo=min(lo, min((e.matrix_world@v.co).z for v in me.vertices)); e.to_mesh_clear()
    return lo
  def low():   # 클립 전체의 최저(프레임 20곳 정도)
    lo=1e9
    for f in range(F0,F1+1,max(1,(F1-F0)//20)): sc.frame_set(f); lo=min(lo, mlow())
    return lo
  arm.animation_data.action=None
  for p in pb: p.location=(0,0,0); p.rotation_quaternion=(1,0,0,0); p.scale=(1,1,1)
  bpy.context.view_layer.update(); rest=mlow(); arm.animation_data.action=act; d=low()-rest
  if d<0.01: print('SKIP %s 뜸 %+.3f'%(fn,d)); continue
  root=[b for b in B if b.parent is None][0].name
  dl=(AW.to_3x3()@B[root].matrix_local.to_3x3()).inverted()@V((0,0,-d))   # 세상 아래 d → 뿌리 뼈 쉬는 축(뼈대 배율 0.01 까지)
  cb=act.layers[0].strips[0].channelbag(arm.animation_data.action_slot)   # Blender 5 = 슬롯 액션
  for i in range(3):
    fc=cb.fcurves.find('pose.bones["%s"].location'%root, index=i)
    if fc is None: fc=cb.fcurves.new('pose.bones["%s"].location'%root, index=i, group_name=root); fc.keyframe_points.insert(F0, 0.0)
    for kp in fc.keyframe_points: kp.co[1]+=dl[i]; kp.handle_left[1]+=dl[i]; kp.handle_right[1]+=dl[i]
  print('GROUND %s 뜸 %+.3f → %+.3f'%(fn, d, low()-rest))
  for img in bpy.data.images:
    if img.size[0]>512: img.scale(512,512)
  for o in sc.objects: o.select_set(o.type in ('ARMATURE','MESH'))
  bpy.ops.export_scene.gltf(filepath=outd+'/'+fn, export_format='GLB', export_yup=True, use_selection=True, export_animations=True, export_image_format='WEBP', export_image_quality=90)
