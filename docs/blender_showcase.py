import bpy, math, os, random
from mathutils import Vector
OUT=os.path.expanduser('~/workspace/proactivity/blender-showcase-v115/renders')
os.makedirs(OUT,exist_ok=True); random.seed(7)

def clear():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for d in (bpy.data.meshes,bpy.data.curves,bpy.data.cameras,bpy.data.lights):
        pass
def mat(name,color,metal=0,rough=.45,alpha=1,emit=None,emit_str=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*color,1)
    b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    if alpha<1:
        b.inputs['Alpha'].default_value=alpha
        try: m.surface_render_method='DITHERED'
        except: pass
    if emit:
        b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=emit_str
    return m
def glass_mat():
    m=bpy.data.materials.new('glass'); m.use_nodes=True
    nt=m.node_tree; nt.nodes.clear()
    out=nt.nodes.new('ShaderNodeOutputMaterial'); mix=nt.nodes.new('ShaderNodeMixShader')
    trans=nt.nodes.new('ShaderNodeBsdfTransparent'); glossy=nt.nodes.new('ShaderNodeBsdfGlossy')
    glossy.inputs['Color'].default_value=(.75,.95,.95,1); glossy.inputs['Roughness'].default_value=.05
    mix.inputs[0].default_value=.18
    nt.links.new(trans.outputs[0],mix.inputs[1]); nt.links.new(glossy.outputs[0],mix.inputs[2])
    nt.links.new(mix.outputs[0],out.inputs[0]); return m
def setup(w=1000,h=1000,cam=(0,-11,1.4),rot=(88,0,0),lens=42,transparent=True,samples=40):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=samples
    sc.cycles.use_denoising=True; sc.cycles.device='CPU'
    sc.render.film_transparent=transparent; sc.render.resolution_x=w; sc.render.resolution_y=h
    sc.render.image_settings.file_format='PNG'; sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Punchy'
    cd=bpy.data.cameras.new('cam'); cd.lens=lens
    co=bpy.data.objects.new('cam',cd); sc.collection.objects.link(co)
    co.location=cam; co.rotation_euler=tuple(math.radians(a) for a in rot); sc.camera=co
    world=bpy.data.worlds.new('w'); sc.world=world; world.use_nodes=True
    world.node_tree.nodes['Background'].inputs[0].default_value=(.05,.09,.10,1)
    world.node_tree.nodes['Background'].inputs[1].default_value=.55
    for loc,e,size,col in [((-5,-6,6),1100,5,(1,.85,.65)),((5,-5,3),650,4,(.7,.85,1)),((0,-3,8),500,6,(1,1,1))]:
        ld=bpy.data.lights.new('l','AREA'); ld.energy=e; ld.shape='DISK'; ld.size=size; ld.color=col
        lo=bpy.data.objects.new('l',ld); sc.collection.objects.link(lo); lo.location=loc
        lo.rotation_euler=(math.radians(65),0,math.radians(15))
def render(name):
    bpy.context.scene.render.filepath=os.path.join(OUT,name+'.png')
    bpy.ops.render.render(write_still=True); print('RENDERED',name)
def box(name,loc,scale,material,rot=(0,0,0),bevel=.02):
    bpy.ops.mesh.primitive_cube_add(location=loc,rotation=tuple(math.radians(a) for a in rot))
    o=bpy.context.object; o.name=name; o.scale=scale
    if material:o.data.materials.append(material)
    if bevel:
        mod=o.modifiers.new('bev','BEVEL'); mod.width=bevel; mod.segments=2
    return o
def cyl(name,loc,radius,depth,material,rot=(0,0,0),verts=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=radius,depth=depth,location=loc,
        rotation=tuple(math.radians(a) for a in rot))
    o=bpy.context.object; o.name=name
    if material:o.data.materials.append(material)
    bpy.ops.object.shade_smooth(); return o
def sphere(name,loc,scale,material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,location=loc)
    o=bpy.context.object; o.name=name; o.scale=scale
    if material:o.data.materials.append(material)
    bpy.ops.object.shade_smooth(); return o
def torus(name,loc,major,minor,material,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major,minor_radius=minor,location=loc,
        rotation=tuple(math.radians(a) for a in rot),major_segments=48,minor_segments=14)
    o=bpy.context.object; o.name=name
    if material:o.data.materials.append(material)
    bpy.ops.object.shade_smooth(); return o
def curve_obj(name,pts,bevel,material,taper=None):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'
    cu.bevel_depth=bevel; cu.bevel_resolution=5; cu.resolution_u=24
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
    for bp,p in zip(sp.bezier_points,pts):
        bp.co=p; bp.handle_left_type='AUTO'; bp.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,cu); bpy.context.collection.objects.link(o)
    if material:o.data.materials.append(material)
    return o
def flat_shape(name,pts,material,thick=.018):
    me=bpy.data.meshes.new(name); me.from_pydata(pts,[],[tuple(range(len(pts)))]); me.update()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    sol=o.modifiers.new('sol','SOLIDIFY'); sol.thickness=thick
    return o

# ---------- FISH: profiled lathe body, vertex-color markings, shaped fins ----------
def make_fish(body,belly,mark,fin_col,stripe_col=None,deep=1.0,spots_n=260):
    # rings head(-x) to tail(+x)
    prof=[(-2.55,.02,.05),(-2.42,.16,.30),(-2.15,.27,.55),(-1.7,.34,.78),(-1.1,.38,.95),
          (-.3,.39,1.0),(.5,.36,.92),(1.2,.30,.76),(1.8,.22,.55),(2.25,.15,.36),(2.55,.10,.22)]
    seg=28; verts=[]; cols=[]
    bc=Vector(body); bl=Vector(belly); sc=Vector(stripe_col) if stripe_col else bc
    for x,ry,rz in prof:
        for j in range(seg):
            a=j/seg*2*math.pi
            y=math.cos(a)*ry; z=math.sin(a)*rz*deep
            verts.append((x,y,z))
            t=(math.sin(a)+1)/2  # 0 belly 1 back
            c=bl.lerp(bc,min(1,max(0,(t-.28)*1.9)))
            if stripe_col and abs(t-.48)<.10: c=c.lerp(sc,.75)
            if mark=='bars' and int((x+2.6)*2.2)%2==0 and t>.35: c=c.lerp(Vector((.12,.18,.10)),.45)
            cols.append((*c,1))
    faces=[]
    for i in range(len(prof)-1):
        for j in range(seg):
            a=i*seg+j; b=i*seg+(j+1)%seg; c2=(i+1)*seg+(j+1)%seg; d=(i+1)*seg+j
            faces.append((a,b,c2,d))
    me=bpy.data.meshes.new('fish'); me.from_pydata(verts,[],faces); me.update()
    o=bpy.data.objects.new('fish',me); bpy.context.collection.objects.link(o)
    m=bpy.data.materials.new('fishmat'); m.use_nodes=True
    nt=m.node_tree; bsdf=nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value=.32; bsdf.inputs['Metallic'].default_value=.18
    vc=nt.nodes.new('ShaderNodeVertexColor')
    if mark=='spots':
        tc=nt.nodes.new('ShaderNodeTexCoord'); vor2=nt.nodes.new('ShaderNodeTexVoronoi')
        vor2.inputs['Scale'].default_value=5.2
        ramp2=nt.nodes.new('ShaderNodeValToRGB')
        ramp2.color_ramp.elements[0].position=.0; ramp2.color_ramp.elements[0].color=(1,1,1,1)
        ramp2.color_ramp.elements[1].position=.30; ramp2.color_ramp.elements[1].color=(0,0,0,1)
        mixc=nt.nodes.new('ShaderNodeMix'); mixc.data_type='RGBA'
        mixc.inputs[7].default_value=(.13,.08,.04,1)
        nt.links.new(tc.outputs['Object'],vor2.inputs['Vector'])
        nt.links.new(vor2.outputs['Distance'],ramp2.inputs['Fac'])
        nt.links.new(ramp2.outputs['Color'],mixc.inputs[0])
        nt.links.new(vc.outputs['Color'],mixc.inputs[6])
        nt.links.new(mixc.outputs[2],bsdf.inputs['Base Color'])
    else:
        nt.links.new(vc.outputs['Color'],bsdf.inputs['Base Color'])
    # scale bump via voronoi
    tex=nt.nodes.new('ShaderNodeTexCoord'); vor=nt.nodes.new('ShaderNodeTexVoronoi')
    vor.inputs['Scale'].default_value=40; bump=nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.10; bump.inputs['Distance'].default_value=.03
    nt.links.new(tex.outputs['Object'],vor.inputs['Vector'])
    nt.links.new(vor.outputs['Distance'],bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
    o.data.materials.append(m)
    attr=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
    for i,c in enumerate(cols): attr.data[i].color=c
    if mark=='spots':
        # darken random verts = spots (dense toward tail/back)
        for i,v in enumerate(verts):
            p=.10+.16*max(0,(v[0]+1)/3.6)
            if v[2]>-.25 and random.random()<p:
                attr.data[i].color=(.16,.11,.06,1)
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.shade_smooth(); o.select_set(False)
    fin=mat('fin',fin_col,0,.4,alpha=.92)
    # tail fork
    flat_shape('tail',[(2.5,0,.16),(2.95,0,.55),(3.38,0,.82),(3.22,0,.30),(3.08,0,0),(3.22,0,-.32),(3.38,0,-.78),(2.95,0,-.52),(2.5,0,-.16)],fin)
    # dorsal, adipose, anal
    flat_shape('dorsal',[(-.45,0,.82*deep),(-.05,0,1.18*deep),(.38,0,1.28*deep),(.85,0,.78*deep),(.2,0,.88*deep)],fin)
    flat_shape('adipose',[(1.65,0,.48*deep),(1.95,0,.72*deep),(2.2,0,.36*deep)],fin)
    flat_shape('anal',[(1.1,0,-.64*deep),(1.55,0,-1.0*deep),(1.95,0,-.92*deep),(2.08,0,-.40*deep)],fin)
    # pectoral + pelvic (camera side)
    flat_shape('pect',[(-1.55,-.30,-.40),(-1.15,-.55,-.88),(-.78,-.60,-.92),(-.80,-.34,-.28)],fin)
    flat_shape('pelvic',[(.0,-.22,-.85*deep),(.35,-.48,-1.24*deep),(.72,-.45,-1.18*deep),(.80,-.2,-.70*deep)],fin)

    # gill plate curve, eye, jaw, cutthroat slash
    curve_obj('gill',[(-1.62,-.335,.55),(-1.86,-.36,0),(-1.62,-.335,-.55)],.016,mat('gill',(.25,.16,.10),0,.5))
    sphere('eye',(-2.12,-.27,.20),(.115,.07,.115),mat('eye',(.015,.015,.015),0,.12))
    sphere('eyehi',(-2.16,-.325,.26),(.035,.02,.035),mat('hi',(1,1,1),0,.1,emit=(1,1,1),emit_str=.6))
    curve_obj('jaw',[(-2.56,-.10,-.10),(-2.30,-.24,-.30),(-1.95,-.30,-.34)],.018,mat('jaw',(.30,.18,.12),0,.5))
    return o


FISH={
 'lahontan':dict(body=(.38,.24,.08),belly=(.85,.68,.42),mark='spots',fin_col=(.62,.26,.08),stripe_col=(.72,.22,.10)),
 'rainbow':dict(body=(.18,.34,.20),belly=(.86,.80,.66),mark='spots',fin_col=(.50,.30,.16),stripe_col=(.78,.20,.26)),
 'brown':dict(body=(.34,.22,.08),belly=(.84,.68,.40),mark='spots',fin_col=(.48,.28,.10)),
 'steelhead':dict(body=(.28,.42,.48),belly=(.88,.90,.90),mark='spots',fin_col=(.32,.40,.44),stripe_col=(.72,.32,.32)),
 'bass':dict(body=(.18,.32,.12),belly=(.82,.80,.58),mark='bars',fin_col=(.24,.36,.14),deep=1.18),
 'bonefish':dict(body=(.48,.60,.60),belly=(.92,.94,.93),mark='none',fin_col=(.42,.54,.54)),
 'permit':dict(body=(.42,.54,.58),belly=(.90,.92,.92),mark='none',fin_col=(.20,.26,.28),deep=1.35),
 'tarpon':dict(body=(.32,.48,.54),belly=(.90,.92,.92),mark='none',fin_col=(.24,.38,.42),deep=.92),
}
for name,kw in FISH.items():
    clear(); setup(1100,560,cam=(.25,-10.5,.15),rot=(90,0,0),lens=46,samples=32)
    make_fish(**kw); render('fish-'+name)

def make_rod2(bend):
    blank=mat('blank',(.02,.07,.05),.55,.20); wrap=mat('wrap',(.42,.06,.05),.2,.35)
    chrome=mat('chrome',(.78,.83,.85),.95,.15); cork=mat('cork',(.66,.47,.27),0,.8)
    nt=cork.node_tree; tex=nt.nodes.new('ShaderNodeTexCoord'); noi=nt.nodes.new('ShaderNodeTexNoise')
    noi.inputs['Scale'].default_value=22; noi.inputs['Detail'].default_value=6
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color=(.48,.32,.16,1); ramp.color_ramp.elements[1].color=(.82,.62,.38,1)
    nt.links.new(tex.outputs['Object'],noi.inputs['Vector']); nt.links.new(noi.outputs['Fac'],ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'],nt.nodes['Principled BSDF'].inputs['Base Color'])
    # blank from grip top z=-2.3 to tip z=4.6, bend arc to +x
    pts=[]
    for i in range(13):
        u=i/12; x=.18*u+bend*3.6*u**2.6; z=-2.3+6.9*u-bend*1.25*u**3; pts.append((x,0,z))
    for i in range(len(pts)-1):
        u=i/(len(pts)-1); r=.085*(1-u)+.016
        p0,p1=Vector(pts[i]),Vector(pts[i+1]); mid=(p0+p1)/2; d=p1-p0
        o=cyl('seg',tuple(mid),r,d.length*1.05,blank,verts=20)
        o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized())
    for gu in [.16,.30,.43,.55,.66,.76,.85,.92,.97]:
        idx=gu*(len(pts)-1); i0=int(idx); fr=idx-i0
        p=Vector(pts[i0]).lerp(Vector(pts[min(i0+1,12)]),fr)
        gr=.17*(1-gu)+.06
        torus('guide',(p.x,-.15,p.z-.04),gr,.016,chrome,rot=(0,90,0))
        cyl('foot',(p.x,-.07,p.z),.018,.17,chrome,rot=(90,0,0),verts=10)
        w=cyl('wrap',(p.x,0,p.z),.088*(1-gu)+.022,.085,wrap,verts=18)
        d=Vector(pts[min(i0+1,12)])-Vector(pts[i0])
        w.rotation_mode='QUATERNION'; w.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized())
    # grip ABOVE reel seat, fighting butt below (real fly rod layout)
    cyl('grip',(0.02,0,-3.05),.155,1.55,cork,rot=(0,-3,0))
    torus('grip-ring1',(0.0,0,-2.32),.15,.028,mat('gr',(.25,.16,.09),0,.6))
    torus('grip-ring2',(0.05,0,-3.78),.15,.028,mat('gr2',(.25,.16,.09),0,.6))
    cyl('seat',(0.06,0,-4.12),.115,.52,mat('seat',(.14,.15,.17),.9,.25),rot=(0,-3,0))
    cyl('fightbutt',(0.08,0,-4.62),.13,.48,cork,rot=(0,-3,0))
    cyl('buttcap',(0.09,0,-4.90),.14,.14,mat('rubber',(.07,.07,.07),0,.6),rot=(0,-3,0))
    # reel below seat, spool facing camera
    rc=(.10,-.48,-4.18)
    cyl('reelfoot',(.07,-.20,-4.14),.06,.5,chrome,rot=(90,0,0),verts=12)
    cyl('reelback',(rc[0],rc[1]+.15,rc[2]),.58,.08,mat('rb',(.09,.10,.12),.9,.28),rot=(90,0,0),verts=48)
    cyl('linepack',(rc[0],rc[1],rc[2]),.46,.18,mat('flyline',(.88,.42,.08),0,.42),rot=(90,0,0),verts=48)
    torus('rim',(rc[0],rc[1]-.12,rc[2]),.57,.05,chrome)
    for k in range(5):
        a=k/5*2*math.pi+.4
        box('spoke',(rc[0]+math.cos(a)*.29,rc[1]-.13,rc[2]+math.sin(a)*.29),(.29,.03,.07),
            mat('sp',(.12,.13,.15),.9,.3),rot=(0,0,math.degrees(a)),bevel=.01)
    cyl('hub',(rc[0],rc[1]-.16,rc[2]),.15,.09,mat('hub',(.05,.05,.06),.8,.3),rot=(90,0,0),verts=32)
    cyl('drag',(rc[0],rc[1]-.24,rc[2]),.095,.08,mat('drag',(.40,.70,.08),.4,.35),rot=(90,0,0),verts=24)
    box('handle',(rc[0]+.48,rc[1]-.18,rc[2]-.28),(.28,.035,.055),chrome,rot=(0,0,-30),bevel=.012)
    cyl('hknob',(rc[0]+.70,rc[1]-.28,rc[2]-.43),.08,.19,cork,rot=(90,0,0),verts=20)
for name,bend in [('rod-idle',.05),('rod-load',.55),('rod-max',1.0)]:
    clear(); setup(760,1200,cam=(1.15,-14,.0),rot=(90,0,0),lens=44,samples=36)
    make_rod2(bend); render(name)
print('V2 DONE')
