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
    sc.view_settings.look='AgX - Very High Contrast'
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
    nt.links.new(vc.outputs['Color'],bsdf.inputs['Base Color'])
    # scale bump via voronoi
    tex=nt.nodes.new('ShaderNodeTexCoord'); vor=nt.nodes.new('ShaderNodeTexVoronoi')
    vor.inputs['Scale'].default_value=26; bump=nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.22; bump.inputs['Distance'].default_value=.03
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
    flat_shape('tail',[(2.5,0,.14),(3.35,0,.78),(3.12,0,.08),(3.35,0,-.72),(2.5,0,-.14)],fin)
    # dorsal, adipose, anal
    flat_shape('dorsal',[(-.35,0,.88*deep),(.25,0,1.32*deep),(.85,0,.80*deep)],fin)
    flat_shape('adipose',[(1.65,0,.48*deep),(1.95,0,.72*deep),(2.2,0,.36*deep)],fin)
    flat_shape('anal',[(1.15,0,-.68*deep),(1.75,0,-1.02*deep),(2.05,0,-.42*deep)],fin)
    # pectoral + pelvic (camera side)
    flat_shape('pect',[(-1.55,-.30,-.42),(-.85,-.62,-.95),(-.72,-.34,-.30)],fin)
    flat_shape('pelvic',[(.05,-.22,-.88*deep),(.62,-.5,-1.28*deep),(.78,-.2,-.72*deep)],fin)
    # gill plate curve, eye, jaw, cutthroat slash
    curve_obj('gill',[(-1.62,-.335,.55),(-1.86,-.36,0),(-1.62,-.335,-.55)],.016,mat('gill',(.25,.16,.10),0,.5))
    sphere('eye',(-2.12,-.27,.20),(.115,.07,.115),mat('eye',(.015,.015,.015),0,.12))
    sphere('eyehi',(-2.16,-.325,.26),(.035,.02,.035),mat('hi',(1,1,1),0,.1,emit=(1,1,1),emit_str=.6))
    curve_obj('jaw',[(-2.56,-.10,-.10),(-2.30,-.24,-.30),(-1.95,-.30,-.34)],.018,mat('jaw',(.30,.18,.12),0,.5))
    return o

FISH={
 'lahontan':dict(body=(.55,.38,.16),belly=(.92,.80,.58),mark='spots',fin_col=(.78,.38,.14),stripe_col=(.80,.30,.16)),
 'rainbow':dict(body=(.32,.46,.30),belly=(.92,.88,.78),mark='spots',fin_col=(.65,.42,.25),stripe_col=(.85,.30,.34),spots_n=170),
 'brown':dict(body=(.48,.34,.15),belly=(.90,.78,.52),mark='spots',fin_col=(.62,.40,.18)),
 'steelhead':dict(body=(.42,.55,.60),belly=(.93,.95,.95),mark='spots',fin_col=(.45,.52,.55),stripe_col=(.80,.42,.42),spots_n=120),
 'bass':dict(body=(.30,.42,.20),belly=(.88,.87,.70),mark='bars',fin_col=(.35,.45,.22),deep=1.18),
 'bonefish':dict(body=(.62,.72,.72),belly=(.95,.97,.96),mark='none',fin_col=(.55,.65,.65)),
 'permit':dict(body=(.55,.66,.70),belly=(.94,.96,.96),mark='none',fin_col=(.30,.36,.38),deep=1.35),
 'tarpon':dict(body=(.45,.60,.66),belly=(.94,.96,.96),mark='none',fin_col=(.35,.48,.52),deep=.92),
}
# ---------- TANK: B modern glass, C big, LED, plants/rocks/gravel, fish inside ----------
def plant(x,y,h,col):
    m=mat('plant',col,0,.55)
    for k in range(7):
        lean=random.uniform(-.35,.35)
        pts=[(x+random.uniform(-.12,.12),y,-1.55),(x+lean*.4,y,-1.55+h*.55),(x+lean,y,-1.55+h)]
        curve_obj('blade',pts,.028,m)
def rock(x,y,s,col=(.28,.27,.25)):
    o=sphere('rock',(x,y,-1.55+s*.45),(s,s*.75,s*.62),mat('rock',col,0,.85))
    # displace verts
    for v in o.data.vertices:
        n=1+random.uniform(-.16,.16); v.co.x*=n; v.co.y*=n; v.co.z*=1+random.uniform(-.12,.12)
    return o
clear(); setup(1100,700,cam=(0,-13.5,.9),rot=(87,0,0),lens=40,transparent=False,samples=12)
# room: dark modern gallery wall + floor
box('wall',(0,2.6,1.2),(8,.25,4.6),mat('wall',(.045,.07,.075),0,.9),bevel=0)
box('floor',(0,-1.5,-2.62),(8,4.5,.12),mat('floor',(.10,.09,.08),.1,.5),bevel=0)
# stand cabinet
box('stand',(0,0,-2.05),(3.85,1.05,.52),mat('stand',(.07,.09,.10),.3,.4))
box('standtop',(0,0,-1.50),(3.95,1.12,.06),mat('standtop',(.13,.15,.16),.4,.3))
for dx in (-1.9,1.9):
    box('door',(dx,-1.06,-2.05),(1.78,.03,.44),mat('door',(.09,.11,.12),.3,.35))
    cyl('handle',(dx*.35,-1.12,-1.85),.025,.5,mat('h',(.7,.72,.72),.9,.25),rot=(0,90,0),verts=10)
# water volume + glass shell (front/back/sides/bottom edges)
box('water',(0,0,.18),(3.72,.92,1.62),mat('water',(.10,.38,.42),0,.15,alpha=.30),bevel=0)
gm=glass_mat()
box('glassF',(0,-.95,.18),(3.78,.025,1.68),gm,bevel=0)
box('glassB',(0,.95,.18),(3.78,.025,1.68),gm,bevel=0)
box('glassL',(-3.78,0,.18),(.025,.95,1.68),gm,bevel=0)
box('glassR',(3.78,0,.18),(.025,.95,1.68),gm,bevel=0)
# silicone seams + rimless LED bar glowing
for dx in (-3.78,3.78):
    box('seam',(dx,-.95,.18),(.035,.035,1.68),mat('seam',(.75,.9,.9),0,.3,alpha=.7),bevel=0)
box('ledbar',(0,0,2.02),(3.3,.30,.07),mat('led',(.9,.95,.95),.6,.3,emit=(.75,.95,1),emit_str=3.2))
for dx in (-3.1,3.1):
    cyl('ledleg',(dx,.55,1.94),.035,.28,mat('leg',(.6,.65,.65),.9,.3),verts=10)
# gravel bed: base + instanced pebbles
box('gravel',(0,0,-1.42),(3.70,.90,.14),mat('gravel',(.42,.38,.30),0,.95),bevel=0)
for i in range(110):
    s=random.uniform(.035,.085)
    sphere('pebble',(random.uniform(-3.6,3.6),random.uniform(-.85,.85),-1.30+random.uniform(0,.05)),
           (s,s*.8,s*.55),mat('p',random.choice([(.55,.50,.42),(.38,.36,.32),(.68,.62,.52),(.30,.32,.30)]),0,.9))
# hardscape + plants
rock(-2.7,.25,.62); rock(-2.05,-.15,.42); rock(2.55,.3,.55); rock(3.15,-.25,.38); rock(.4,.55,.34)
# driftwood
curve_obj('wood',[(-1.4,.35,-1.35),(-.5,.15,-.95),(.6,.35,-1.15),(1.5,.2,-.80)],.11,mat('wood',(.30,.20,.12),0,.85))
curve_obj('wood2',[(-.2,.2,-1.05),(.35,.1,-.55),(.9,.25,-.30)],.06,mat('wood2',(.34,.23,.14),0,.85))
for x,y,h,c in [(-3.25,.45,2.7,(.10,.42,.20)),(-2.85,.55,2.2,(.14,.50,.24)),(3.3,.5,2.6,(.10,.44,.22)),
                (2.9,.6,1.9,(.16,.52,.26)),(-.9,.65,1.5,(.12,.46,.22)),(1.15,.65,1.35,(.18,.55,.28)),
                (-3.45,-.1,1.7,(.13,.48,.24)),(3.5,-.05,1.6,(.11,.45,.21))]:
    plant(x,y,h,c)
# fish inside, proportionally small vs big tank
def place_fish(kw,loc,scale,flip=False):
    before=set(bpy.data.objects)
    make_fish(**kw)
    for o in bpy.data.objects:
        if o not in before:
            o.location=Vector(loc)+Vector(o.location)*scale if o.location.length else Vector(loc)
            # scale around loc: simpler set scale + offset baked verts for body handled by location math above approx
            o.scale=(o.scale.x*scale*(-1 if flip else 1),o.scale.y*scale,o.scale.z*scale)
            if flip: o.location.x=loc[0]-(o.location.x-loc[0])
# bubbles
for i in range(24):
    s=random.uniform(.018,.05)
    sphere('bub',(random.uniform(-3.5,3.5),random.uniform(-.7,.7),random.uniform(-1.2,1.7)),
           (s,s,s),mat('bub',(.85,.95,.97),0,.1,alpha=.45))
render('tank-scene')

# ---------- SHOP: real interior, shelves, rod rack, fly bins, counter, window ----------
clear(); setup(1100,760,cam=(0,-14.5,1.6),rot=(86,0,0),lens=38,transparent=False,samples=12)
wood=mat('wood',(.36,.23,.13),0,.72); wood2=mat('wood2',(.48,.32,.18),0,.68)
dark=mat('dark',(.10,.12,.12),.2,.6)
box('backwall',(0,3.2,1.6),(8,.25,4.4),mat('wall',(.16,.20,.19),0,.9),bevel=0)
box('floor',(0,-1,-2.75),(8,5,.12),mat('floor',(.30,.21,.13),0,.55),bevel=0)
for i in range(9):  # floor planks
    box('plank',(-7.2+i*1.8,-1,-2.62),(.86,5,.015),mat('plank',(.34+i*.012,.24,.15),0,.6),bevel=0)
box('leftwall',(-7.6,.5,1.6),(.25,4,4.4),mat('lw',(.13,.17,.16),0,.9),bevel=0)
box('rightwall',(7.6,.5,1.6),(.25,4,4.4),mat('rw',(.13,.17,.16),0,.9),bevel=0)
# window right with daylight
box('window',(5.9,3.05,2.1),(1.55,.06,1.7),mat('win',(.75,.88,.92),0,.15,emit=(.75,.88,.95),emit_str=1.4),bevel=0)
for dx in (-.78,0,.78): box('mull',(5.9+dx,2.97,2.1),(.05,.05,1.7),dark,bevel=0)
box('mullh',(5.9,2.97,2.1),(1.55,.05,.05),dark,bevel=0)
# sign board
box('sign',(-1.2,2.92,4.15),(3.4,.08,.52),mat('sign',(.06,.14,.10),.2,.5))
bpy.ops.object.text_add(location=(-2.3,2.80,4.15),rotation=(1.5708,0,0))
_tx=bpy.context.object;_tx.data.body='STILLWATER FLY SHOP';_tx.data.align_x='CENTER';_tx.data.align_y='CENTER';_tx.data.size=.42;_tx.data.extrude=.02
_tx.data.materials.append(mat('signtext',(.85,.95,.55),0,.4,emit=(.6,.9,.3),emit_str=.7))
# pendant lights
for dx in (-4.2,-.6,3.0):
    cyl('cord',(dx,.4,4.9),.02,1.5,dark,verts=8)
    bpy.ops.mesh.primitive_cone_add(vertices=32,radius1=.52,radius2=.14,depth=.55,location=(dx,.4,4.05))
    sh=bpy.context.object; sh.data.materials.append(mat('shade',(.08,.16,.12),.6,.35))
    sphere('bulb',(dx,.4,3.82),(.13,.13,.13),mat('bulb',(1,.85,.6),0,.2,emit=(1,.8,.55),emit_str=4))
# back shelves with boxes/jars/reels
for sz in (.2,1.35,2.5):
    box('shelf',(-2.6,2.55,sz),(4.3,.42,.07),wood)
    for i in range(11):
        x=-6.5+i*.78+random.uniform(-.06,.06)
        kind=i%3
        if kind==0:
            box('prod',(x,2.5,sz+.34),(.30,.30,.30),mat('prod',random.choice(
                [(.55,.16,.12),(.12,.30,.42),(.16,.42,.24),(.72,.52,.16),(.30,.20,.42)]),0,.55))
        elif kind==1:
            cyl('jar',(x,2.5,sz+.30),.20,.52,mat('jar',random.choice(
                [(.75,.65,.45),(.45,.60,.55),(.65,.45,.35)]),0,.35),verts=20)
            cyl('lid',(x,2.5,sz+.60),.21,.07,dark,verts=20)
        else:
            torus('reel',(x,2.42,sz+.32),.24,.07,mat('reel',(.14,.15,.17),.85,.3))
            cyl('spool',(x,2.42,sz+.32),.15,.10,mat('spool',(.9,.5,.12),0,.45),rot=(90,0,0),verts=24)
# rod rack left: leaning rods with cork + reels
box('rackbase',(-6.2,.9,-2.35),(.9,1.5,.35),wood)
box('racktop',(-6.2,1.55,.75),(.9,.10,.10),wood)
for i in range(6):
    x=-6.85+i*.27; lean=random.uniform(-.12,.12)
    curve_obj('shoprod',[(x,.35,-2.55),(x+lean,.95,-.6),(x+lean*2,1.55,1.55)],.028,
              mat('sr',random.choice([(.05,.12,.09),(.10,.08,.16),(.16,.10,.06)]),.5,.3))
    cyl('shopgrip',(x,.42,-2.25),.055,.62,mat('sg',(.72,.53,.32),0,.78),rot=(18,0,0),verts=14)
    torus('shopreel',(x+.12,.62,-1.85),.17,.045,mat('sreel',(.13,.14,.16),.85,.3))
# fly bin wall center-right: grid of colorful bins
box('binframe',(3.1,2.6,.55),(2.15,.30,1.75),wood2)
flycols=[(.85,.25,.18),(.95,.65,.15),(.25,.55,.30),(.20,.40,.75),(.75,.30,.55),(.92,.88,.75),(.15,.15,.15),(.55,.75,.25)]
for r in range(5):
    for cix in range(6):
        box('bin',(1.35+cix*.70,2.28,-.75+r*.66),(.31,.16,.28),
            mat('bin',flycols[(r*6+cix)%len(flycols)],0,.5))
        box('binlip',(1.35+cix*.70,2.10,-.98+r*.66),(.31,.05,.05),dark,bevel=0)
# counter foreground with glass case, vise, flies, register
box('counter',(.4,-2.6,-1.55),(4.6,1.05,1.05),wood)
box('countertop',(.4,-2.6,-.45),(4.75,1.15,.09),mat('ctop',(.55,.40,.24),0,.4))
box('caseglass',(-1.6,-2.6,-.02),(1.9,.85,.42),glass_mat(),bevel=0)
for i in range(8):
    sphere('casefly',(-3.1+i*.42,-2.75,-.28),(.11,.07,.07),
           mat('cf',flycols[i%len(flycols)],0,.5))
box('register',(3.55,-2.75,-.02),(.55,.45,.42),dark)
box('screen',(3.55,-2.95,.48),(.52,.05,.36),mat('scr',(.35,.75,.55),0,.25,emit=(.3,.8,.5),emit_str=.8),rot=(-12,0,0))
# tying vise + lamp on counter
cyl('vise-post',(1.55,-2.45,-.12),.05,.55,mat('vise',(.6,.65,.68),.9,.25),verts=12)
box('vise-jaw',(1.55,-2.45,.22),(.20,.09,.10),mat('jaw',(.35,.38,.42),.9,.25))
sphere('vise-fly',(1.72,-2.45,.24),(.10,.05,.06),mat('vf',(.85,.3,.2),0,.5))
curve_obj('lamp',[(2.35,-2.9,-.4),(2.3,-2.8,.35),(1.95,-2.6,.55)],.035,dark)
bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=.26,radius2=.09,depth=.32,location=(1.88,-2.58,.55),rotation=(math.radians(55),0,math.radians(30)))
bpy.context.object.data.materials.append(mat('lampshade',(.08,.16,.12),.6,.35))
# waders/vests on right wall hooks + net
for i,dx in enumerate((6.55,7.15)):
    box('vest',(dx,2.75,.35),(.34,.10,.85),mat('vest',[(.42,.46,.34),(.30,.38,.42)][i],0,.8))
    box('vestpocket',(dx,2.62,-.05),(.26,.06,.30),mat('vp',(.25,.28,.22),0,.8))
torus('net',(6.85,2.8,2.15),.52,.045,mat('net',(.45,.32,.18),0,.6),rot=(0,0,0))
cyl('nethandle',(6.85,2.8,1.35),.04,.75,mat('nh',(.45,.32,.18),0,.6),verts=12)
# rug + plant
box('rug',(-2.8,-3.4,-2.60),(2.6,1.6,.02),mat('rug',(.42,.16,.14),0,.9),bevel=0)
cyl('pot',(-6.7,-2.9,-2.25),.42,.75,mat('pot',(.55,.30,.18),0,.7),verts=24)
for k in range(9):
    a=k/9*2*math.pi
    curve_obj('leaf',[(-6.7,-2.9,-1.9),(-6.7+math.cos(a)*.5,-2.9+math.sin(a)*.5,-1.1),
                      (-6.7+math.cos(a)*.85,-2.9+math.sin(a)*.85,-.55)],.035,mat('leaf',(.14,.42,.22),0,.6))
render('shop-scene')
print('ALL DONE')
