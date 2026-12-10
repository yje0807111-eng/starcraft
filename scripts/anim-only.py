# 걷기 클립만 남긴 GLB(메시 없이 뼈 + 동작) — 엔진이 다른 GLB 의 뼈에 이름으로 붙여 섞어 쓴다(90-m3d RUN_V · 위아래용 긴 보폭 걷기)
#   쓰기: blender -b -P scripts/anim-only.py -- 입력.glb 출력.glb
import bpy, sys, json, struct
a=sys.argv[sys.argv.index('--')+1:]; src,out=a[0],a[1]
b=open(src,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); s=max((j['accessors'][x['input']] for x in j['animations'][0]['samplers']), key=lambda x:x['count'])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.render.fps=round((s['count']-1)/s['max'][0])   # 키가 정수 프레임에 놓이게(calm-walk 와 같다)
bpy.ops.import_scene.gltf(filepath=src)
for o in list(bpy.context.scene.objects):
  if o.type!='ARMATURE': bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_force_sampling=True)
print('ANIM-ONLY', out)
