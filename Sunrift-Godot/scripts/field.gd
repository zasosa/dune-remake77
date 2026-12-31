extends Node2D
## World paint and registered atlas poses. All animation follows match time.
const B=preload("res://scripts/battle.gd")
const ARMOR={6:[0,5],7:[1,6],18:[3,7],19:[4,8]}
const INTAKES=[[[46,306,139],[38,376,155],[34,446,163],[32,515,168]],[[545,184,145],[541,254,155],[537,325,84],[533,394,20]],[[523,517,147],[518,572,159],[511,625,173],[506,677,183],[501,726,191]]]
var frames=B.read_data("frames")
var textures={}
var sim
var land
var fog
var old_fog=-1
var cam=Vector2.ZERO
var zoom=1.0
var rect=Rect2()
var yard=[]
var plan=-1
var selected=[]
var pointer=Vector2.ZERO
var mode=""
var tactical=false
var last_zoom=1.0

func texture(path):
	if not textures.has(path):
		textures[path]=load("res://"+path)
	return textures[path]

func art(name):
	return texture("art/"+name+".webp")

func setup(battle,area):
	sim=battle
	rect=area
	land=load("res://maps/%d.webp"%sim.opt.map)
	plan=-1
	old_fog=-1
	tactical=false
	home()
	refresh_fog()
	queue_redraw()

func refresh_fog():
	if sim.opt.fog and old_fog!=sim.fog_frame:
		# Expand the compact simulation mask to transparent cartographic ink.
		var raw=sim.fog_image.get_data()
		var pixels=PackedByteArray()
		pixels.resize(raw.size()*4)
		for i in raw.size():
			if raw[i]<255:
				pixels[i*4]=17
				pixels[i*4+1]=13
				pixels[i*4+2]=17
				pixels[i*4+3]=255 if raw[i]==0 else 150
		var img=Image.create_from_data(256,192,false,Image.FORMAT_RGBA8,pixels)
		if not fog:
			fog=ImageTexture.create_from_image(img)
		else:
			fog.update(img)
		old_fog=sim.fog_frame

func limit():
	return maxf(rect.size.x/B.SIZE.x,rect.size.y/B.SIZE.y)*sim.opt.zoom

func bounds():
	zoom=clampf(zoom,limit(),maxf(3.6,limit()*2))
	var half=rect.size/(2*zoom)
	cam=cam.clamp(half,B.SIZE-half)

func home():
	cam=sim.sides[0].home
	zoom=minf(rect.size.x/820,rect.size.y/706)
	tactical=false
	bounds()

func world(p):
	return cam+(p-rect.get_center())/zoom

func screen(p):
	return rect.get_center()+(p-cam)*zoom

func magnify(at,factor):
	var before=world(at)
	zoom*=factor
	tactical=false
	bounds()
	cam+=before-world(at)
	bounds()

func overview():
	if tactical:
		zoom=last_zoom
	else:
		last_zoom=zoom
		zoom=limit()
	tactical=not tactical
	bounds()

func transform_world():
	draw_set_transform(rect.get_center()-cam*zoom,0,Vector2.ONE*zoom)

func build_yard():
	yard.clear()
	plan=sim.revision
	for t in 4:
		var h=sim.house(t)
		if h==3:
			continue
		var core={}
		var links={}
		for b in sim.pads:
			if b.team!=t:
				continue
			var corner=Vector2i(b.pad.position/48)
			var n=int(b.pad.size.x/48)
			for x in range(-3,n+3):
				for y in range(-3,n+3):
					var grid=corner+Vector2i(x,y)
					var dx=maxi(0,maxi(-x,x-n+1))
					var dy=maxi(0,maxi(-y,y-n+1))
					if dx+dy==0:
						core[grid]=true
						continue
					if not sim.rock(Vector2(grid)*48+Vector2.ONE*24):
						continue
					var strength=1.25-.295*Vector2(dx,dy).length()
					links[grid]=links.get(grid,0.0)+(2.0 if b.door and y==n and dx==0 else strength)
		var included=core.duplicate()
		for grid in links:
			if links[grid]>1.18:
				included[grid]=true
		for grid in included:
			if core.has(grid):
				continue
			var mask=0
			for off in [Vector2i.DOWN,Vector2i.UP,Vector2i.RIGHT,Vector2i.LEFT]:
				mask=mask*2+int(not included.has(grid+off))
			var index=mask+16*posmod(grid.x+grid.y*7,4)
			yard.append([Vector2(grid)*48,h,Rect2((index%12)*96,576+index/12*96,96,96)])

func surface(area):
	if plan!=sim.revision:
		build_yard()
	draw_texture_rect(land,Rect2(Vector2.ZERO,B.SIZE),false)
	for i in sim.ore.size():
		var o=sim.ore[i]
		if area.has_point(o.pos):
			var r=Vector2.ONE*o.radius*1.12
			draw_texture_rect(texture("art/ore%d.png"%(i%3)),Rect2(o.pos-r,r*2),false)
	for a in yard:
		if area.has_point(a[0]):
			draw_texture_rect_region(texture("art/deck%d.png"%a[1]),Rect2(a[0],Vector2.ONE*48.25),a[2])
	for b in sim.pads:
		var h=sim.house(b.team)
		if area.has_point(b.pos) and h!=3:
			slab(b.pad,h)
	for a in sim.tracks:
		if area.has_point(a[0]):
			var v=Vector2.UP.rotated(a[1])
			for side in [-1,1]:
				var q=a[0]+v.orthogonal()*side*a[2]
				draw_line(q,q+v*6,Color(.26,.13,.04,.24*(1-(sim.elapsed-a[3])/25)),a[2]*.54)
	for q in sim.crates:
		if area.has_point(q):
			draw_texture_rect_region(art("shared"),Rect2(q-Vector2.ONE*22,Vector2.ONE*44),Rect2(384,0,384,384))

func slab(pad,h):
	var n=int(pad.size.x/48)
	draw_texture_rect_region(texture("art/deck%d.png"%h),pad,Rect2([0,0,192,576][n],0,n*192,n*192))

func stamp(g,sheet,source,pos,size,tint=Color.WHITE):
	g.draw_texture_rect_region(sheet,Rect2(pos-size*.5,size),source,tint)

func sprite(g,h,k,pos,box,tint=Color.WHITE):
	var f=frames["%d:%d"%[h,k]]
	var s=Vector2(f[3],f[4])
	var size=s*minf(box.x/s.x,box.y/s.y)
	stamp(g,texture(f[0]),Rect2(f[1],f[2],f[3],f[4]),pos,size,tint)
	return size

func heading(angle,factor,count=32):
	return posmod(roundi(atan2(sin(angle)*factor,cos(angle))*count/TAU),count)

func rig(g,h,k,pos,span,angle,aim,row=0,tint=Color.WHITE,kick=0.0):
	var size=Vector2.ONE*span
	if k==8:
		stamp(g,art("crawler-"+B.HOUSES[h].to_lower()),Rect2(heading(angle,.618)*128,row*128,128,128),pos,size,tint)
	else:
		var a=ARMOR[k]
		for i in 2:
			var dir=heading(aim if i else angle,.819)
			stamp(g,art("armor"),Rect2(dir*128,(9*h+a[i])*128,128,128),pos+Vector2.DOWN.rotated(aim)*kick*i,size,tint)

func portrait(g,h,k,r):
	if k in ARMOR or k==8:
		rig(g,h,k,r.get_center(),minf(r.size.x,r.size.y*1.24),PI*1.25,PI*1.25)
	else:
		sprite(g,h,k,r.get_center(),r.size)
		if h==3 and k==3:
			var scale0=minf(r.size.x/300,r.size.y/450)
			var hub=r.get_center()+Vector2(1,-98)*scale0
			var s=Vector2.ONE*276*scale0
			g.draw_texture_rect(texture("art/rotor.png"),Rect2(hub-s*.5,s),false)
			g.draw_circle(hub,s.x*.055,Color("ce975a"))

func glow(q,r,color,alpha):
	for j in [1.0,.63,.32,.15]:
		draw_circle(q,r*j,Color(color,alpha*(1.1-j)))

func building(b,h,ghost=false):
	var k=b.kind
	var scale0=sim.roster[k].profiles[h]
	var span=b.pad.size.x
	var box=Vector2(scale0.visualScale,scale0.maxHeight)*span
	var q=b.pos-Vector2(0,span*.04 if b.door else 0)
	var clock=sim.elapsed
	var tint=Color(1,1,1,.64) if ghost else (Color(1.7,1.55,1.3) if b.hit>clock else Color.WHITE)
	sprite(self,h,k,q+span*Vector2(.13,.07),box,Color(.12,.055,.025,.36))
	sprite(self,h,k,q+span*Vector2(.025,.029),box,Color(.08,.04,.01,.6))
	var size=sprite(self,h,k,q,box,tint)
	var top=q-size*.5
	if h==3 and k==3:
		var hub=q+Vector2(1,-98)*(size.y/450)
		var s=size.y*.6133
		var a=q.x*.013+q.y*.017+clock*.47+.24*sin(.62*clock+q.x*.001)+.075*sin(1.13*clock)
		for shadow in [true,false]:
			var at=hub+Vector2(.33,.39)*size.y if shadow else hub
			var basis=Transform2D(Vector2(1,0),Vector2(-.47,.53),Vector2.ZERO) if shadow else Transform2D.IDENTITY
			draw_set_transform_matrix(Transform2D(0,Vector2.ONE*zoom,0,screen(at))*basis*Transform2D(a,Vector2.ZERO))
			draw_texture_rect(texture("art/rotor.png"),Rect2(-s*.5,-s*.5,s,s),false,Color(.18,.08,.02,.32) if shadow else Color.WHITE)
		transform_world()
		draw_circle(hub,s*.062,Color("332114"))
		draw_circle(hub,s*.047,Color("d59e58"))
		draw_circle(hub,s*.031,Color("835136"))
		draw_circle(hub-Vector2.ONE*s*.014,s*.012,Color("ffe1ac"))
	if ghost:
		return
	var phase=clock*3+q.x*.05
	if k==3 and h==2:
		for i in INTAKES.size():
			var j=0
			for line in INTAKES[i]:
				var start=top+Vector2(line[0],line[1])*size.x/1114
				var end=start+Vector2(1,.431)*line[2]*size.x/1114
				draw_line(start,end,Color(.62,1,1,.43+.35*cos(phase+i*1.12-j*1.72)),size.x*.009,true)
				j+=1
	if k==5 or k in [0,15]:
		glow(top+size*Vector2(.5,.12),5,B.COLORS[h],.52+.4*sin(phase))
	var work=0.0
	if not b.team:
		if k in [0,15] and sim.site:
			work=1-sim.site.left/sim.site.duration
		elif sim.training and sim.producer(sim.training[0].kind)==k:
			work=1-sim.training[0].left/sim.training[0].duration
	machinery(b,h,top,size,work)
	if k==1 and (b.active>clock or b.claim):
		var bay=b.door.lip-Vector2(0,span*.17)
		var color=[Color("c1adff"),Color("ff932b"),Color("b9fc68"),Color("ffcf71")][h]
		glow(bay,22,color,.55+.2*sin(phase*4))
		for i in 9:
			var u=fposmod(clock*1.7+i*.17,1.0)
			draw_line(bay+Vector2(sin(i*13.1)*14,-19)*u,bay+Vector2(sin(i*13.1)*14,-19)*u*1.15,Color(color,1-u),1.65)
	if b.hp<b.maximum*.5 or k in [1,2] and h!=3:
		var chimney=top+size*(Vector2(.42,.14) if k==2 else [Vector2(.12,.13),Vector2(.22,.12),Vector2(.62,.08),Vector2(.8,.12)][h])
		for i in 7:
			var u=fposmod(clock*.55+i/7.0,1.0)
			draw_circle(chimney+Vector2(u*21,-u*30),2+u*7,Color(.17,.13,.12,(1-u)*(.38 if b.hp<b.maximum*.5 else .19)))
	if b.repair:
		draw_line(q-Vector2(7,0),q+Vector2(7,0),Color.GREEN,4)
		draw_line(q-Vector2(0,7),q+Vector2(0,7),Color.GREEN,4)
	return size

func moving(p,h):
	var t=sim.elapsed
	var q=p.pos
	var s=p.size
	var tint=Color(1.7,1.6,1.35) if p.hit>t else (Color(.55,.78,1) if p.jam>t else Color.WHITE)
	var shade=Color(.12,.07,.04,.45)
	var k=p.kind
	if p.foot:
		var frame=16+roundi(1.5+1.49*sin(t*2.6+p.id))
		if t-p.fired<.2:
			frame=21+mini(3,int((t-p.fired)/.045))
		elif t-p.walk<.09:
			frame=posmod(roundi(p.odometer*16/(s*1.47)),16)
		var strip=art("commandos" if k==24 else "patrol")
		var cell=Rect2(frame*92,(h*16+heading(p.angle,.683,16))*92,92,92)
		stamp(self,strip,cell,q+Vector2(3,3),Vector2.ONE*s*1.65,shade)
		stamp(self,strip,cell,q,Vector2.ONE*s*1.65,tint)
		if k==24:
			var peak=q-Vector2(0,s*.76)
			var points=PackedVector2Array()
			for i in 10:
				points.append(peak+Vector2.UP.rotated(PI*i/5)*(3 if i%2 else 7))
			draw_colored_polygon(points,Color("ffdb62"))
			points.append(points[0])
			draw_polyline(points,Color("432911"),1,true)
	elif p.air:
		var dragon=h==3
		for shadow in [true,false]:
			var center=q+Vector2(.46,.34)*(q.y-sim.projected(p).y) if shadow else sim.projected(p)
			var angle=atan2(.72*sin(p.angle),cos(p.angle))
			var tilt=0.0 if shadow else p.bank
			var basis=Transform2D(Vector2(cos(angle)*cos(tilt),sin(angle)*cos(tilt)+.62*sin(tilt)),Vector2(-sin(angle),cos(angle)),Vector2.ZERO)
			draw_set_transform_matrix(Transform2D(0,Vector2.ONE*zoom,0,screen(center))*basis)
			if dragon:
				var f=int(p.beat*32/TAU)%32
				stamp(self,texture("art/dragon.png"),Rect2(f%8*192,f/8*192,192,192),Vector2.ZERO,Vector2.ONE*112,shade if shadow else tint)
			else:
				sprite(self,h,k,Vector2.ZERO,Vector2(88,90),shade if shadow else tint)
		transform_world()
	else:
		var span=s*(1.55 if k==19 else (1.36 if k==8 else 1.39))
		var row=0
		if k==8:
			q-=Vector2(0,span*.107)
			row=posmod(floori(p.odometer*4/(span*.233/7.72)),4)
			if p.phase=="tip":
				row=[0,8,9,10,11,11,11,10,9,8,0][clampi(int((t-p.wait)*10/.85),0,10)]
			elif t-p.cut<.12:
				row=4+int(t*12)%4
				for i in 9:
					var v=fposmod(t*3+i*.19,1)
					draw_circle(q+Vector2(sin(i*13)*s*.28,-s*(.57-v*.2)).rotated(p.angle),1+v*1.8,Color("ffb844"))
		rig(self,h,k,q+Vector2(4,4),span,p.angle,p.aim,row,shade)
		rig(self,h,k,q,span,p.angle,p.aim,row,tint,maxf(0,1-(t-p.fired)/.15)*s*.051)

func badge(p):
	var sel=p.id in selected
	var q=sim.projected(p)
	var size=p.size if p.mobile else p.pad.size.x
	var r=Vector2.ONE*size*.55
	if sel:
		var rim=Rect2(q-r,r*2) if p.mobile else p.pad
		for dir in [Vector2(1,1),Vector2(-1,1),Vector2(-1,-1),Vector2(1,-1)]:
			var a=rim.get_center()+rim.size*.5*dir
			var elbow=PackedVector2Array([a-Vector2(dir.x*size*.18,0),a,a-Vector2(0,dir.y*size*.18)])
			draw_polyline(elbow,Color("201723"),3.5/zoom)
			draw_polyline(elbow,Color("edffc2"),1.75/zoom)
	elif p.hp==p.maximum and (p.mobile or not p.kind in [0,15]) and not p.team:
		return
	var width=minf(66,maxf(24,size*.68))
	var top=q-Vector2(width*.5,size*(.85 if p.kind==24 else .63)+4)
	draw_rect(Rect2(top-Vector2.ONE,Vector2(width+2,5)),Color("241a1d"))
	draw_rect(Rect2(top,Vector2(width*p.hp/p.maximum,3)),(B.COLORS[sim.house(p.team)] if p.team else Color("a4ee7a")) if p.hp>p.maximum*.33 else Color("ff6550"))
	if p.kind==8 and p.cargo>0:
		draw_rect(Rect2(top+Vector2(0,4),Vector2(width*p.cargo/350,2)),Color("ffbb4a"))

func breach(g,q,t):
	var f=clampi(roundi(t/.03)+3,0,79)
	if t>=-.09 and t<2.25:
		g.draw_texture_rect_region(art("breach"),Rect2(q-Vector2(164,268)/1.52,Vector2(320,352)/1.52),Rect2((f%8)*320,(f/8)*352,320,352))
	for i in 32:
		var u=clampf((t+.14-i*.01)/1.6,0,1)
		var a=Vector2.from_angle(i*2.4)*Vector2(1,.62)*(20+u*100)
		g.draw_circle(q+a-Vector2(0,50*sin(PI*u)),3+13*u,Color(.95,.71,.4,sin(PI*u)*.58))

func overlay():
	var t=sim.elapsed
	for z in sim.zones:
		if not sim.seen(z.pos):
			continue
		var age=t-z.start
		if z.type==4:
			var dt=age-z.warning
			if dt<0:
				for j in 16:
					var k=dt-j*.055
					var q=z.pos+Vector2(28*sin(k*2.4),-80*k)
					draw_circle(q,25+j,Color(.95,.65,.27,(16-j)*.007))
				draw_arc(z.pos,z.area,0,TAU,64,Color("ffc670"),2,true)
				draw_string(ThemeDB.fallback_font,z.pos-Vector2(50,z.area+10),"WORM   %d"%ceili(-dt),HORIZONTAL_ALIGNMENT_CENTER,100,14,Color.WHITE)
			else:
				breach(self,z.pos,dt)
		else:
			var color=B.COLORS[sim.house(z.team)]
			draw_circle(z.pos,z.area,Color(color,.17))
			draw_arc(z.pos,z.area*fposmod(age*1.2,1.0),0,TAU,52,color,2,true)
	for shot in sim.shots:
		if sim.seen(shot.pos):
			draw_line(shot.pos-shot.dir*14,shot.pos,Color("ffdc7e"),3 if shot.rocket else 1.6,true)
			draw_circle(shot.pos,2,Color.WHITE)
	for e in sim.effects:
		var v=(t-e.start)/e.duration
		if e.key=="move" or e.key=="attack":
			var color=Color("c8ff8a") if e.key=="move" else Color("ff552d")
			draw_arc(e.pos,e.r*(1.2-.8*v),0,TAU,32,Color(color,1-v),3,true)
		elif e.key=="blast" and sim.seen(e.pos):
			glow(e.pos,e.r*(.45+v),Color("ff8216"),1-v)
			draw_circle(e.pos,e.r*(1-v)*.45,Color("ffe295"))
		elif e.key.begins_with("+"):
			draw_string(ThemeDB.fallback_font,e.pos-Vector2(15,v*24),e.key,HORIZONTAL_ALIGNMENT_LEFT,-1,17,Color("ffe583"))

func preview():
	var point=world(pointer)
	if mode=="place" and sim.site:
		var k=sim.site.kind
		var pos=sim.snap(k,point)
		var pad=sim.foundation(k,pos)
		var gate=sim.gate(k,pos,sim.opt.house)
		var color=Color("baff75") if sim.buildable(k,pos) else Color("ff5f40")
		if sim.opt.house!=3:
			slab(pad,sim.opt.house)
		building({"pos":pos,"kind":k,"pad":pad,"door":gate},sim.opt.house,true)
		draw_rect(pad,Color(color,.22))
		draw_rect(pad,color,false,2)
		if gate:
			draw_line(gate.lip,gate.approach,color,2)
			draw_circle(gate.stop,6,color)
	elif mode=="cast":
		draw_arc(point,sim.ability().area,0,TAU,64,B.COLORS[sim.opt.house],2,true)

func _draw():
	if not sim or not visible:
		return
	transform_world()
	var area=Rect2(world(rect.position),rect.size/zoom).grow(220)
	surface(area)
	var units=sim.actors.values().filter(func(u):return area.has_point(u.pos) and sim.can_see(u))
	units.sort_custom(func(a,b):return not a.air if a.air!=b.air else a.pos.y+a.radius<b.pos.y+b.radius)
	for p in units:
		if p.mobile:
			moving(p,sim.house(p.team))
		else:
			building(p,sim.house(p.team))
		badge(p)
	overlay()
	if sim.opt.fog and fog:
		draw_texture_rect(fog,Rect2(Vector2.ZERO,B.SIZE),false)
	if rect.has_point(pointer):
		preview()
	draw_set_transform(Vector2.ZERO)


# Anchor machinery and lights to the cropped art, independent of grid size.
var lights=B.read_data("lights")
func machinery(b,h,top,size,work):
	var k=0 if b.kind==15 else b.kind
	var t=sim.elapsed
	var phase=t+b.pos.x*.03+b.pos.y*.05
	var unit=size/200.
	var hue=[Color("bc92ff"),Color("ff711f"),Color("95ff54"),Color("ffc06a")][h]
	var live=b.team!=0 or sim.online or k==0
	if str(k) in lights and live:
		var i=0
		for a in lights[str(k)][h]:
			var start=top+unit*Vector2(a[0],a[1])
			var end=start+unit*Vector2(a[2],a[3])
			var alpha=(.67 if work else .34)+.14*cos(phase*1.92-i*.63)
			glow((start+end)*.5,start.distance_to(end)*.54+unit.x*6,hue,alpha)
			draw_line(start,end,Color(hue.lightened(.42),alpha),unit.x*1.8,true)
			i+=1
	if k==3 and h<2:
		var i=0
		for a in [[7,57,29,13,13.4],[99,36,26,11,11.9],[90,100,30,14,13.2]]:
			for j in (3 if i==1 else 4):
				var p=top+unit*Vector2(a[0],a[1]+a[4]*j)
				var color=Color("ffa04e") if h else Color("87ccff")
				draw_line(p,p+unit*Vector2(a[2],a[3]),Color(color,.32+.28*sin(phase*3+j*1.9+i*2.4)),unit.y*3.1,true)
			i+=1
	if k==5 and sim.online:
		var dish=[[155,69,30],[86,33,34],[135,45,28],[131,34,36]][h]
		var q=top+unit*Vector2(dish[0],dish[1])
		for j in 7:
			draw_line(q,q+Vector2.from_angle(phase*2-j*.095)*unit*dish[2],Color(hue,.55-.073*j),1.0,true)
	if k==23 and not b.team:
		for i in 5:
			draw_circle(top+unit*Vector2(86+i*7,120),2.5*unit.x,Color("ffc95f") if sim.sides[0].bank>i*sim.capacity/5 else Color("50392b"))
	if work and k!=1:
		draw_rect(Rect2(b.pos+Vector2(-26,size.y*.46),Vector2(52,4)),Color("151316"))
		draw_rect(Rect2(b.pos+Vector2(-25,size.y*.46+1),Vector2(50*work,2)),B.COLORS[h])
	if k==0 and work:
		sparks(top+unit*Vector2(65+48*sin(work*9),95+12*cos(work*13)),unit,phase)
	if b.active<=t and not work:
		return
	if k==17:
		var p=top+unit*[Vector2(58,152),Vector2(56,141),Vector2(56,147),Vector2(83,145)][h]
		glow(p,unit.x*(17+7*cos(t*6)),hue,.65)
		for i in 3:
			draw_circle(p+unit*Vector2(i*7-7,-14),unit.x*2,Color("bcff8b") if work>(i+1)*.26 or not work else Color("21191a"))
	if k!=2:
		return
	var cave=h==3
	var corner=top+unit*(Vector2(52,92) if cave else Vector2(66,128))
	var edge=unit*(Vector2(31,-13) if cave else Vector2(25,13))
	var depth=Vector2(0,unit.y*(55 if cave else 39))
	var open=smoothstep(0,.25,work)*(.68+.29*smoothstep(.72,.92,work)) if work else smoothstep(0,.5,b.active-t)
	draw_colored_polygon(PackedVector2Array([corner,corner+edge,corner+edge+depth,corner+depth]),Color("241c19"))
	glow(corner+edge*.5+depth*.86,edge.length()*.76,hue,.55)
	for j in ceili(9*(1-open)):
		var p=corner+depth*(j+.5)/9.
		draw_line(p,p+edge,Color("875638") if cave else Color("676463"),depth.y/10,true)
	var lip=corner+depth*(1-open)
	draw_line(lip,lip+edge,Color("eaca93"),unit.x*2,true)
	for p in [corner,corner+edge]:
		glow(p,unit.x*(8+4*sin(phase*9)),Color("ffc458") if work else Color("93ff84"),.7)
	if work and open>.38 and work<.92 and sin(work*89)>-.62:
		sparks(corner+edge*(.52+.37*sin(work*33))+depth*.78,unit,phase)
	var jib=Vector2(147,91) if cave else Vector2(179,116)
	var hook=top+unit*(jib-Vector2(1,.5)*(22 if cave else 26)*(.44+.41*cos(work*10.34)))
	var end=hook+Vector2(0,unit.y*(10+7*sin(work*22))*open)
	draw_line(hook,end,Color("321d17"),1.15,true)
	draw_circle(hook,2*unit.x,Color("deab59"))
	draw_arc(end,2.6*unit.x,0,PI,7,Color("36241f"),1.3,true)

func sparks(q,unit,phase):
	glow(q,unit.x*(17+6*sin(phase*39)),Color("ffa03c"),.95)
	draw_circle(q,unit.x*2,Color("fff8d9"))
	for i in 10:
		var u=fposmod(phase*2.7+i*.618,1)
		var d=unit*Vector2(22*sin(i*17),-20*absf(cos(i*12.73))+36*u)
		draw_line(q+u*d,q+(u+.1)*d,Color(1,.8,.42,1-u),1.1,true)

