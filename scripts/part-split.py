# 🔩 기계 부품 자르기 — 통짜 GLB 에서 부품을 떼어 이름 붙인 마디로(코드가 이름으로 찾아 움직인다 · js/90-m3d `_partsOf`)
#   쓰는 법: blender -b --python scripts/part-split.py -- <모델 키> <원본.glb> <결과.glb> [dry]
#     모델 키 = scripts/part-split.json 의 키 · 원본은 **자르기 전 통짜**여야 한다(이미 자른 assets 파일이 아니라 git 이력의 것:
#       git show 6586739:assets/models/racer.glb > racer_orig.glb) · dry = 내보내지 않고 조각마다 섬(떨어진 덩어리) 목록만 찍는다
#   조각 = 평면의 + 쪽(plane=[점, 바깥 방향]) ∩ (있으면) 상자 안의 면 · from = 어느 조각에서 뗄지(기본 hull) · parent = 붙일 부모
#   origin = ring(단면 가운데 — 돌 축) / center(조각 가운데) / [x,y,z] · 좌표는 Blender(Z 위 · 모델 정면은 MODEL_YAW_OFF 가 π/2 면 −X)
#   ⚠ dry 의 섬 목록을 먼저 볼 것 — 엉뚱한 덩어리가 끼면 상자를 좁힌다(스카이가드 코 포는 동체 모서리가 끼었다)
#   이름 약속: turret(겨눈다) · barrel*(쏘면 들어간다) · engine*(날면 숙인다) · dish(돈다)
import bpy, bmesh, sys, json, mathutils
import os
argv=sys.argv[sys.argv.index('--')+1:]
spec=dict(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'part-split.json'),encoding='utf8'))[argv[0]], src=argv[1], out=argv[2]); DRY=len(argv)>3 and argv[3]=='dry'
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=spec['src'])
o=[x for x in bpy.context.scene.objects if x.type=='MESH'][0]
for x in bpy.context.scene.objects: x.select_set(x==o)
bpy.context.view_layer.objects.active=o
if o.parent:
  mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bm=bmesh.new(); bm.from_mesh(o.data); n=len(bm.verts); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5); print('WELD',n,'->',len(bm.verts)); bm.to_mesh(o.data); bm.free()
o.name='hull'; o.data.name='hull'; OB={'hull':o}
V=mathutils.Vector
def inreg(p, P):
  co,no=V(P['plane'][0]),V(P['plane'][1])
  if (p-co).dot(no)<=0: return False
  b=P.get('box')
  return (not b) or all(b[0][i]<=p[i]<=b[1][i] for i in range(3))
def onplane(v, P): return abs((v.co-V(P['plane'][0])).dot(V(P['plane'][1]).normalized()))<1e-4
def bisect(obj, P):
  bm=bmesh.new(); bm.from_mesh(obj.data)
  bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=V(P['plane'][0]), plane_no=V(P['plane'][1]))
  bm.to_mesh(obj.data); bm.free()
def keep(obj, P, want):   # want=True → 영역만 남김 · False → 영역을 지움. 지운 자리(평면 위 경계)는 메운다
  bm=bmesh.new(); bm.from_mesh(obj.data); uv=bm.loops.layers.uv.active
  dead=[f for f in bm.faces if inreg(f.calc_center_median(),P)!=want]
  bmesh.ops.delete(bm, geom=dead, context='FACES')
  bnd=[e for e in bm.edges if e.is_boundary and onplane(e.verts[0],P) and onplane(e.verts[1],P)]
  old=set(bm.faces); nf=0
  if bnd:
    r=bmesh.ops.holes_fill(bm, edges=bnd, sides=0); nf=len(r['faces'])
    new=[f for f in bm.faces if f not in old]
    if uv:
      for f in new:
        for l in f.loops:
          for l2 in l.vert.link_loops:
            if l2.face in old: l[uv].uv=l2[uv].uv.copy(); break
    bmesh.ops.recalc_face_normals(bm, faces=new)
  ring=[v.co.copy() for e in bnd for v in e.verts]
  bm.to_mesh(obj.data); bm.free(); return len(bnd), nf, ring
def islands(obj):
  bm=bmesh.new(); bm.from_mesh(obj.data); bm.verts.ensure_lookup_table(); seen=set(); out=[]
  for v0 in bm.verts:
    if v0.index in seen: continue
    st=[v0]; seen.add(v0.index); pts=[]
    while st:
      v=st.pop(); pts.append(v.co.copy())
      for e in v.link_edges:
        w=e.other_vert(v)
        if w.index not in seen: seen.add(w.index); st.append(w)
    out.append((len(pts),[round(min(p[i] for p in pts),2) for i in range(3)],[round(max(p[i] for p in pts),2) for i in range(3)]))
  bm.free(); return sorted(out,reverse=True)
ORG={}
for P in spec['pieces']:
  src=OB[P.get('from','hull')]; bisect(src,P)
  pc=src.copy(); pc.data=src.data.copy(); pc.name=P['name']; pc.data.name=P['name']; bpy.context.scene.collection.objects.link(pc); OB[P['name']]=pc
  e1,f1,ring=keep(pc,P,True); e2,f2,_=keep(src,P,False)
  isl=islands(pc)
  print('PIECE',P['name'],'verts',len(pc.data.vertices),'cap edges',e1,'faces',f1,'| hole in',src.name,'edges',e2,'faces',f2)
  for i in isl[:8]: print('   island',i)
  org=P.get('origin','ring')
  if org=='ring' and ring: p=sum(ring,V())/len(ring)
  elif org=='ring' or org=='center':
    vs=[v.co for v in pc.data.vertices]; p=V([(min(v[i] for v in vs)+max(v[i] for v in vs))/2 for i in range(3)])
  else: p=V(org)
  for k,ov in enumerate(P.get('originOv',[None,None,None])):
    if ov is not None: p[k]=ov
  ORG[P['name']]=p; print('   origin',[round(c,3) for c in p])
for nm,p in ORG.items():   # 원점은 다 자른 뒤에 옮긴다 — 먼저 옮기면 그 조각에서 다시 뗄 때(포탑 → 포신) 평면 좌표가 어긋난다
  ob=OB[nm]; ob.data.transform(mathutils.Matrix.Translation(-p)); ob.location=p
bpy.context.view_layer.update()
for P in spec['pieces']:
  if P.get('parent'):
    c=OB[P['name']]; par=OB[P['parent']]; mw=c.matrix_world.copy(); c.parent=par; c.matrix_world=mw
if DRY: sys.exit(0)
for x in bpy.context.scene.objects: x.select_set(x.type=='MESH')
kw=dict(filepath=spec['out'], export_format='GLB', export_yup=True, use_selection=True, export_animations=False)
bpy.ops.export_scene.gltf(export_image_format='WEBP', **kw)
print('DONE')
