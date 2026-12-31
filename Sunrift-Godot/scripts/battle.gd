extends RefCounted
## Standalone, fixed-step skirmish. No rendering, input or audio dependencies.
signal report(message, phrase)
signal sound(key, where)
signal ready_to_place(kind)
const SIZE = Vector2(6144,4608)
const TILE = 48
const NAV = 24
const GRID = Vector2i(256,192)
const HOUSES = ["Atreides","Harkonnen","Ordos","Fremen"]
const COLORS = [Color("dc97ff"),Color("ff7059"),Color("b0ee6a"),Color("51e4cf")]
const CORNERS = ["Southeast","Northwest","Northeast","Southwest"]
const TABS = [[3,1,2,17,5,23],[4,16],[9,24],[7,6,8,18,19,20]]
const DEFAULTS = {"house":3,"map":1,"spawn":0,"difficulty":1,"credits":2100,"fog":true,"worms":true,"zoom":4}
const TEAMS = [0,1,2,3]
const INFANTRY = [9,22,24]
const MAX_LOAD = 350.0
const INVALID = Vector2(-999,-999)
const TREND = [[6,18,6,19],[6,19,6,18],[7,7,6,18,7],[22,22,22,22]]
var roster = read_data("roster")
var maps = read_data("maps")
var officers = read_data("officers")
var opt = DEFAULTS.duplicate()
var terrain:PackedByteArray
var solid:PackedByteArray
var visible_cells:PackedByteArray
var explored:PackedByteArray
var fog_image:Image
var fog_frame = 0
var nav = AStarGrid2D.new()
var pads = []
var actors = {}
var sides = []
var ore = []
var crates = []
var effects = []
var shots = []
var zones = []
var tracks = []
var training = []
var site = {}
var revision = 0
var serial = 0
var elapsed = 0.0
var next_sight = 0.0
var next_ai = 0.0
var next_worm = 46.0
var alarm = 0.0
var ended = false
var kills = 0
var income = 0
var power = 0
var usage = 0
var capacity = 2500
var radar = false
var online = true
var pace = 1.0
var paths_dirty = false

static func read_data(key):
	return JSON.parse_string(FileAccess.get_file_as_string("res://data/"+key+".json"))

func init(options):
	opt = options.duplicate()
	pace = [1.55,1.0,0.72][opt.difficulty]
	var chart = maps[opt.map]
	terrain = Marshalls.base64_to_raw(FileAccess.get_file_as_string("res://data/terrain%d.txt"%opt.map))
	assert(terrain.size() == GRID.x*GRID.y)
	for a in chart.fields:
		ore.append({"pos":Vector2(a[0],a[1]),"radius":a[2]})
	for a in chart.caches:
		crates.append(Vector2(a[0],a[1]))
	visible_cells.resize(terrain.size())
	explored.resize(terrain.size())
	fog_image = Image.create(GRID.x,GRID.y,false,Image.FORMAT_RGBA8)
	solid.resize(terrain.size())
	nav.region = Rect2i(Vector2i.ZERO,GRID)
	nav.cell_size = Vector2.ONE*NAV
	nav.offset = Vector2.ONE*NAV/2
	nav.default_compute_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	nav.default_estimate_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	nav.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	nav.update()
	for i in terrain.size():
		var x = i%GRID.x
		var y = i/GRID.x
		if x==0 or y==0 or x==255 or y==191:
			solid[i]=1
		if terrain[i]==2:
			for dy in range(-1,2):
				for dx in range(-1,2):
					if nav.is_in_bounds(x+dx,y+dy):
						solid[i+dy*256+dx]=1
		if terrain[i]==3:
			nav.set_point_weight_scale(Vector2i(x,y),1.4)
	for i in solid.size():
		if solid[i]:
			nav.set_point_solid(Vector2i(i%256,i/256))
	for t in TEAMS:
		setup_side(t)
	rebuild()
	energy()
	survey()

func house(t):
	return opt.house if t==0 else (0 if t==opt.house else t)

func label(k,t=0):
	return roster[k].labels[house(t)]

func ability(t=0):
	return officers[4 if house(t)==3 and not opt.worms else house(t)]

func owned(t,k=-1):
	var result=[]
	for p in actors.values():
		if p.team==t and p.hp>0 and (k<0 or p.kind==k):
			result.append(p)
	return result

func first(t,k):
	for p in actors.values():
		if p.team==t and p.kind==k and p.hp>0:
			return p
	return null

func nearest(pos,choices):
	var best=null
	var distance=INF
	for p in choices:
		var d=pos.distance_squared_to(p.pos)
		if d<distance:
			best=p
			distance=d
	return best

func cell(pos):
	return Vector2i(pos/NAV).clamp(Vector2i.ZERO,GRID-Vector2i.ONE)

func idx(pos):
	var v=cell(pos)
	return v.y*256+v.x

func seen(pos):
	return not opt.fog or visible_cells[idx(pos)]>0

func known(pos):
	return not opt.fog or explored[idx(pos)]>0

func rock(pos):
	return terrain[idx(pos)]==1

func can_see(p):
	return p.team==0 or seen(p.pos)

func foundation(k,pos):
	var pad=roster[k].pad
	var side=Vector2.ONE*pad.n*TILE
	return Rect2(pos-side/2,side)

func snap(k,pos):
	var half=Vector2.ONE*roster[k].pad.n*TILE/2
	return (pos-half).snapped(Vector2(TILE,TILE))+half

func gate(k,pos,h):
	var pad=roster[k].pad
	if not pad.has("exit") and not pad.has("exits"):
		return {}
	var e=pad.exits[h] if pad.has("exits") else pad.exit
	var lip=pos+Vector2(e[0],.5)*pad.n*TILE
	var v=Vector2(e[1],1)
	return {"lip":lip,"stop":lip+v*e[2],"approach":lip+v*(e[2]+e[3]),"facing":v.angle()+PI/2}

func spawn(k,pos,t=0,angle=3.62):
	var s=roster[k]
	serial+=1
	var mobile=s.speed>0
	var foot=k in INFANTRY
	var air=k==20
	var rad=s.size*(.34 if foot else .44)
	var rect=Rect2()
	var door={}
	if not mobile:
		rect=foundation(k,pos)
		door=gate(k,pos,house(t))
		rad=min(s.size*.43,rect.size.x/2)
	var p={"id":serial,"team":t,"kind":k,"pos":pos,"home":pos,"hp":s.health,"maximum":s.health,
		"speed":s.speed,"mobile":mobile,"foot":foot,"air":air,"radius":rad,"reach":s.reach,"damage":s.damage,
		"power":s.power,"size":s.size,"angle":angle,"aim":angle,"order":"mine" if k==8 else "idle",
		"target":0,"last":INVALID,"dest":INVALID,"path":PackedVector2Array(),"goal":INVALID,"way":0,
		"rev":-1,"repath":0.0,"walk":-2.0,"fired":-3.0,"odometer":0.0,"track":0.0,"hit":0.0,"cd":0.0,
		"lift":0.0,"bank":0.0,"beat":0.0,"jam":0.0,"slow":0.0,"volley":false,"repair":false,"timer":0.0,"upgrade":false,"door":door,
		"pad":rect,"body":rect if mobile else rect.grow_side(SIDE_TOP,s.pad.rear),"claim":0,"active":0.0,
		"cargo":0.0,"field":null,"phase":"out","dock":0,"wait":0.0,"cut":-1.0,"raider":false}
	actors[serial]=p
	if not mobile:
		pads.append(p)
		paths_dirty=true
	return p

func place_at(origin,t,k,x,y):
	return spawn(k,origin+(Vector2(x,y)+Vector2.ONE*roster[k].pad.n/2)*TILE,t)

func setup_side(t):
	var h=house(t)
	var desert=h==3
	var c=t^opt.spawn
	var o=Vector2(TILE if c in [1,3] else SIZE.x-16*TILE,2*TILE if c in [1,2] else SIZE.y-12*TILE)
	var base=place_at(o,t,15 if desert else 0,6 if desert else 7,0)
	place_at(o,t,2,10,4)
	var ref=place_at(o,t,1,3,4)
	place_at(o,t,17,12,8)
	place_at(o,t,5,1 if desert else 2,0)
	place_at(o,t,23,4 if desert else 5,1)
	if desert:
		place_at(o,t,23,10,1)
	place_at(o,t,3,12 if desert else 11,1 if desert else 0)
	place_at(o,t,4,0,6)
	place_at(o,t,4,7,10)
	if t==0 and h!=2:
		place_at(o,t,3,0,3)
		place_at(o,t,16,1 if desert else 10,8 if desert else 1)
	sides.append({"hq":base.id,"home":o+Vector2(336,262),"live":true,"bank":opt.credits if t==0 else [420,650,1020][opt.difficulty],
		"raid":[56,72,64,42][h]*pace,"train":(18+t*3)*pace,"count":0,"waves":0,"ready":0.0,"origin":o})
	var m=spawn(8,ref.door.stop,t,ref.door.facing)
	m.phase="depart"
	m.dock=ref.id
	ref.claim=m.id
	m.wait=1.7
	if desert:
		spawn(24,o+Vector2(384,206),t)
		for y in [184,228]:
			for x in [-60,-24,24,60]:
				spawn(22,o+Vector2(384+x,y),t)
		if t==0:
			spawn(8,o+Vector2(268,428),t)
			for x in [-60,60]:
				spawn(7,o+Vector2(384+x,274),t)
			spawn(18,o+Vector2(384,274),t)
			for x in [-60,0,60]:
				spawn(6,o+Vector2(384+x,334),t)
		return
	spawn(24,o+Vector2(533,486),t)
	if h==2:
		for j in 3:
			spawn(7,o+Vector2(92+j*56,416+j*6),t,2.14)
		for y in [466,519]:
			spawn(7,o+Vector2(477,y),t,2.14)
		for x in [432,551]:
			spawn(6,o+Vector2(x,375),t,3.96)
	elif t==0:
		for u in [[8,94,285],[7,81,414],[7,161,435],[6,366,361],[6,423,361],[6,422,425],[18,443,497]]:
			spawn(u[0],o+Vector2(u[1],u[2]),t)
	else:
		spawn(19 if h==1 else 6,o+Vector2(426,392),t)
		spawn(6 if h==1 else 18,o+Vector2(445,465),t)
	for j in 5:
		spawn(9,o+Vector2(340+32*(j%3)+(16 if j>=3 else 0),226+j/3*38),t)

func energy():
	power=0
	usage=0
	capacity=2500
	radar=false
	for b in pads:
		if b.team or b.hp<=0:
			continue
		power+=max(0,-b.power)
		usage+=max(0,b.power)
		if b.kind==23:
			capacity+=1500 if b.upgrade else 1000
		if b.kind==5:
			radar=true
	if usage>power and online:
		report.emit("Low power   /   Production slowed",10)
	online=usage<=power
	radar=radar and online

func survey():
	if not opt.fog:
		return
	visible_cells.fill(0)
	for p in owned(0):
		var radius=805 if p.kind==5 and online else (615 if p.kind in [7,20] else (535 if p.kind in [0,15] else max(p.reach+128,330 if p.mobile else 365)))
		var center=p.pos/NAV-Vector2.ONE*.5
		var r=radius/float(NAV)
		for y in range(maxi(0,ceili(center.y-r)),mini(192,floori(center.y+r)+1)):
			var dx=sqrt(maxf(0,r*r-(y-center.y)*(y-center.y)))
			for x in range(maxi(0,ceili(center.x-dx)),mini(256,floori(center.x+dx)+1)):
				var i=y*256+x
				visible_cells[i]=1
				explored[i]=1
	var pixels=explored.duplicate()
	for i in pixels.size():
		pixels[i]=255 if visible_cells[i] else (105 if explored[i] else 0)
	fog_image.set_data(256,192,false,Image.FORMAT_L8,pixels)
	fog_frame+=1
	next_sight=elapsed+.14

func touches(rect,pos,r):
	return pos.distance_squared_to(pos.clamp(rect.position,rect.end))<=r*r

func rebuild():
	# Only reset cells near the previous foundations. Keep terrain costs.
	for id in occupied:
		nav.set_point_solid(id,solid[id.y*256+id.x]!=0)
	occupied.clear()
	for b in pads:
		var start=cell(b.body.position-Vector2.ONE*36)
		var end=cell(b.body.end+Vector2.ONE*36)
		for y in range(start.y,end.y+1):
			for x in range(start.x,end.x+1):
				var id=Vector2i(x,y)
				if touches(b.body,nav.get_point_position(id),31.1):
					occupied[id]=true
					nav.set_point_solid(id)
	paths_dirty=false
	revision+=1

var occupied={}

func safe_cell(pos):
	var c=cell(pos)
	if not nav.is_point_solid(c):
		return c
	var best=c
	var d=INF
	for ring in range(1,25):
		for i in range(-ring,ring+1):
			for off in [Vector2i(i,ring),Vector2i(i,-ring),Vector2i(ring,i),Vector2i(-ring,i)]:
				var n=c+off
				if nav.is_in_boundsv(n) and not nav.is_point_solid(n):
					var gap=nav.get_point_position(n).distance_squared_to(pos)
					if gap<d:
						d=gap
						best=n
		if d<INF:
			break
	return best

func lane_clear(door,rect):
	if door.is_empty():
		return true
	for i in 6:
		if touches(rect,door.lip.lerp(door.approach,i*.2),31):
			return false
	return true

func buildable(k,pos):
	if not seen(pos) or not pos.is_equal_approx(snap(k,pos)):
		return false
	var f=foundation(k,pos)
	var body=f.grow_side(SIDE_TOP,roster[k].pad.rear)
	if not Rect2(Vector2.ONE*NAV,SIZE-Vector2.ONE*NAV*2).encloses(body):
		return false
	for y in int(f.size.y/NAV):
		for x in int(f.size.x/NAV):
			var i=idx(f.position+Vector2(x,y)*NAV+Vector2.ONE*12)
			if solid[i] or terrain[i]!=1:
				return false
	var near=false
	var door=gate(k,pos,opt.house)
	if not door.is_empty():
		for i in 6:
			var q=door.lip.lerp(door.approach,i*.2)
			if solid[idx(q)] or q!=q.clamp(Vector2.ONE*30,SIZE-Vector2.ONE*30):
				return false
	for p in actors.values():
		if p.air:
			continue
		if p.mobile:
			if touches(body,p.pos,p.radius+4):
				return false
		else:
			near=near or (p.team==0 and p.pos.distance_to(pos)<265)
			if p.body.intersects(body) or not lane_clear(p.door,body) or not lane_clear(door,p.body):
				return false
	for field in ore:
		if touches(body,field.pos,field.radius*.8):
			return false
	return near

func independent(p,q):
	if p.air:
		return true
	if solid[idx(q)]:
		return false
	for b in pads:
		if absf(q.x-b.pos.x)<115 and touches(b.body,q,p.radius):
			return false
	return true

func straight(p,dest):
	var n=ceili(p.pos.distance_to(dest)/9)
	for j in range(1,n+1):
		var q=p.pos.lerp(dest,float(j)/n)
		if nav.is_point_solid(cell(q)) or not independent(p,q):
			return false
	return true

func travel(p,goal,dt,stop=3.0):
	if p.pos.distance_to(goal)<=stop:
		return true
	var dest=goal.clamp(Vector2.ONE*26,SIZE-Vector2.ONE*26)
	var point=dest
	if not p.air:
		if p.rev!=revision or goal.distance_to(p.goal)>38 or (p.way>=p.path.size() and elapsed>p.repath):
			var a=safe_cell(p.pos)
			var z=safe_cell(dest)
			p.path=nav.get_point_path(a,z,true)
			p.goal=goal
			p.rev=revision
			p.way=0
			p.repath=elapsed+1.3
			if not p.path.is_empty() and p.path[-1].distance_to(dest)<50 and independent(p,dest):
				p.path.append(dest)
		while p.way<p.path.size() and p.pos.distance_to(p.path[p.way])<(10.0 if p.way<p.path.size()-1 else stop):
			p.way+=1
		if p.way>=p.path.size():
			return p.order in ["move","march"] or p.pos.distance_to(dest)<stop+2
		if elapsed>=p.get("lookahead",0.0):
			p.lookahead=elapsed+.18
			for j in range(mini(p.way+5,p.path.size()-1),p.way,-1):
				if straight(p,p.path[j]):
					p.way=j
					break
		point=p.path[p.way]
		if p.pos.distance_to(dest)<30 and independent(p,dest) and independent(p,p.pos.lerp(dest,.5)):
			point=dest
	var heading=(point-p.pos).angle()+PI/2
	p.angle=rotate_toward(p.angle,heading,dt*(11 if p.foot else (3.35 if p.kind==8 else 5.2)))
	var alignment=cos(heading-p.angle)
	if alignment<.84 and not p.foot:
		return false
	var speed=p.speed*(.7 if not p.air and terrain[idx(p.pos)]==3 else 1.0)*(.38 if p.slow>elapsed else 1.0)
	var next=p.pos.move_toward(point,speed*dt)
	if independent(p,next):
		advance(p,next)
	else:
		var fallback=nav.get_point_position(safe_cell(p.pos))
		var shift=p.pos.move_toward(fallback,dt*speed)
		if independent(p,shift):
			advance(p,shift)
		p.rev=-1
	return p.pos.distance_to(goal)<=stop

func advance(p,q,reverse=false):
	var d=p.pos.distance_to(q)
	if p.foot:
		var delta=q-p.pos
		d=Vector2(delta.x,delta.y/.683).length()
	p.odometer+=d*(-1 if reverse else 1)
	p.track+=d
	if not p.air and not p.foot and p.track>=6:
		p.track=0
		tracks.push_back([p.pos,p.angle,p.size*.21,elapsed])
	p.pos=q
	p.walk=elapsed

func direct(p,order,where=INVALID,target=0):
	if p.dock and actors.has(p.dock) and actors[p.dock].claim==p.id:
		actors[p.dock].claim=0
	p.dock=0
	p.phase="out"
	p.order=order
	p.target=target
	p.dest=where
	p.last=where
	p.rev=-1
	p.wait=elapsed+24

func issue(units,q,hit=null,mode=""):
	var field=nearest(q,ore)
	if not known(field.pos) or q.distance_to(field.pos)>field.radius:
		field=null
	var enemy=hit!=null and hit.team!=0 and mode!="move"
	var n=ceili(sqrt(units.size()))
	var gap=29 if units.all(func(u):return u.foot) else 57
	var index=0
	for p in units:
		if not p.mobile or p.team or p.hp<=0:
			continue
		var dest=q+Vector2(index%n-(n-1)*.5,index/n-(ceili(float(units.size())/n)-1)*.5)*gap
		index+=1
		if p.kind==8 and hit!=null and hit.kind==1 and hit.team==0:
			direct(p,"mine")
			p.dock=hit.id
			if p.cargo>0:
				p.phase="return"
		elif p.kind==8 and field!=null:
			direct(p,"mine")
			p.field=field
		elif enemy and p.damage:
			direct(p,"attack",hit.pos,hit.id)
		else:
			direct(p,"march" if mode=="attack" else "move",dest)
	if index:
		effect("attack" if enemy or mode=="attack" else "move",q,22,.7)
		report.emit("",3 if enemy or mode=="attack" else 2)

func mine(p,dt):
	var ref=actors.get(p.dock)
	if not ref:
		ref=nearest(p.pos,owned(p.team,1))
		if not ref:
			return
		p.dock=ref.id
		p.phase="return" if p.cargo>=MAX_LOAD else "out"
	var g=ref.door
	if p.phase=="depart":
		if elapsed<p.wait:
			return
		if p.pos.distance_to(g.approach)<2:
			p.rev=-1
			if ref.claim==p.id:
				ref.claim=0
			p.dock=0
			p.phase="out"
		else:
			p.angle=g.facing
			advance(p,p.pos.move_toward(g.approach,dt*p.speed))
		return
	if p.phase=="out" and p.cargo<MAX_LOAD:
		if not p.field:
			p.field=nearest(p.pos,ore)
		if travel(p,p.field.pos,dt,p.field.radius*.46):
			p.cut=elapsed
			p.cargo=minf(MAX_LOAD,p.cargo+dt*(22 if p.team else 34))
		return
	if p.phase=="out":
		p.phase="return"
		p.dock=nearest(p.pos,owned(p.team,1)).id
		return
	if ref.claim and not actors.has(ref.claim):
		ref.claim=0
	if p.phase=="return":
		if p.pos.distance_to(g.approach)<134:
			if ref.claim and ref.claim!=p.id:
				if p.pos.distance_to(g.approach)<80:
					travel(p,g.approach+Vector2(96*sign(g.lip.x-g.approach.x),24),dt)
				return
			ref.claim=p.id
		if not travel(p,g.approach,dt,1.5):
			return
		p.phase="reverse"
	if p.phase=="reverse":
		p.angle=rotate_toward(p.angle,g.facing,dt*3.3)
		if absf(angle_difference(p.angle,g.facing))>.02:
			return
		advance(p,p.pos.move_toward(g.stop,41*dt),true)
		if p.pos.distance_to(g.stop)>1:
			return
		p.phase="tip"
		p.wait=elapsed
	if elapsed-p.wait<.85:
		return
	var side=sides[p.team]
	var amount=mini(roundi(p.cargo),350 if p.team else maxi(0,capacity-side.bank))
	if amount==0:
		return
	side.bank+=amount
	p.cargo=maxf(0,p.cargo-amount)
	ref.active=elapsed+1.1
	if not p.team:
		income+=amount
		effect("+"+str(amount),ref.pos-Vector2(0,65),1,1.5)
	if p.cargo<.5:
		p.phase="depart"
		p.rev=-1

func producer(k):
	return 17 if k in INFANTRY else 2

func queue_job(k):
	var s=roster[k]
	if not s.speed and not site.is_empty():
		if site.kind==k and site.left<=0:
			ready_to_place.emit(k)
			return ""
		return "Construction in progress"
	if s.speed:
		if k==24 and (first(0,24) or training.any(func(j):return j.kind==24)):
			return "Only one commando at a time"
		if not first(0,producer(k)):
			return "Requires "+label(producer(k))
		if k==20 and not radar:
			return "Aircraft require a powered radar"
		if training.size()>=7:
			return "Unit queue full"
	if sides[0].bank<s.cost:
		return "Insufficient credits"
	sides[0].bank-=int(s.cost)
	var duration={24:18,9:2,22:3,20:10,19:9,18:7,6:6}.get(k,4) if s.speed else round(1.8+s.cost/105)
	var job={"kind":k,"left":float(duration),"duration":float(duration)}
	if s.speed:
		training.append(job)
	else:
		site=job
		report.emit("",4)
	return ""

func cancel(k):
	if not site.is_empty() and site.kind==k:
		site={}
	else:
		var i=training.size()-1
		while i>=0 and training[i].kind!=k:
			i-=1
		if i<0:
			return
		training.remove_at(i)
	sides[0].bank+=int(roster[k].cost)
	report.emit("Order refunded",-1)

func construct(pos):
	if site.is_empty() or site.left>0 or not buildable(site.kind,pos):
		return null
	var b=spawn(site.kind,pos)
	site={}
	rebuild()
	energy()
	report.emit(label(b.kind)+" online",-1)
	return b

func service(p,action):
	if not p or p.mobile or p.team or p.hp<=0:
		return "Choose one of your buildings"
	var bank=sides[0]
	match action:
		"repair":
			if p.hp==p.maximum:
				return "Already at full strength"
			p.repair=not p.repair
			report.emit("Repairing" if p.repair else "Repairs stopped",7 if p.repair else -1)
		"upgrade":
			if p.upgrade:
				return "Already upgraded"
			if bank.bank<200:
				return "Upgrade costs 200 credits"
			bank.bank-=200
			var bonus=round(p.maximum*.25)
			p.hp+=bonus
			p.maximum+=bonus
			p.upgrade=true
			p.damage=round(p.damage*1.25)
			if p.power<0:
				p.power-=50
			report.emit(label(p.kind)+" upgraded",-1)
		"sell":
			if p.kind in [0,15]:
				return "Headquarters cannot be sold"
			var value=floori((roster[p.kind].cost+(200 if p.upgrade else 0))*.5*p.hp/p.maximum)
			bank.bank+=value
			p.hp=0
			pads.erase(p)
			actors.erase(p.id)
			rebuild()
			report.emit("Sale   +%d"%value,8)
	energy()
	return ""

func free_space(pos,r,air):
	if pos!=pos.clamp(Vector2.ONE*28,SIZE-Vector2.ONE*28) or (not air and solid[idx(pos)]):
		return false
	for u in actors.values():
		if u.mobile:
			if u.air==air and pos.distance_to(u.pos)<u.radius+r+3:
				return false
		elif not air and touches(u.body,pos,r+2):
			return false
	return true

func train(t,k,b):
	var air=k==20
	var d=b.door
	var r=roster[k].size*(.34 if k in INFANTRY else .44)
	for dx in ([0,-20,20,-33,33] if k in INFANTRY else [0]):
		var q=d.stop+Vector2(dx,0)
		if not free_space(q,r,air):
			continue
		var u=spawn(k,q,t,d.facing)
		b.active=elapsed+1
		if k!=8:
			for j in 80:
				var direction=d.facing-PI/2+(1 if j%2 else -1)*ceili((j%13)*.5)*.27
				var rally=q+Vector2.from_angle(direction)*(1.9+j/13)*(31 if u.foot else 55)
				if free_space(rally,r,air) and (air or not nav.is_point_solid(cell(rally))):
					direct(u,"move",rally)
					break
		return true
	return false

func production(dt):
	var work=dt*(1.0 if online else .42)
	if not site.is_empty() and site.left>0:
		site.left=maxf(0,site.left-work)
		if site.left==0:
			report.emit("Ready to place  /  "+label(site.kind),5)
			ready_to_place.emit(site.kind)
	for b in pads:
		if b.repair and b.team==0 and elapsed>=b.timer:
			b.timer=elapsed+.16
			var cost=mini(sides[0].bank,mini(5,ceili((b.maximum-b.hp)/2)))
			sides[0].bank-=cost
			b.hp=min(b.maximum,b.hp+cost*2)
			b.repair=b.hp<b.maximum and sides[0].bank>0
	if training.is_empty():
		return
	var j=training.front()
	var producers=owned(0,producer(j.kind))
	if producers.is_empty():
		return
	var bonus=.35 if producers.any(func(b):return b.upgrade) else 0.0
	j.left=maxf(0,j.left-work*minf(2.5,1+(producers.size()-1)*.45+bonus))
	producers.front().active=elapsed+.12
	if j.left==0:
		for b in producers:
			if train(0,j.kind,b):
				training.pop_front()
				report.emit(label(j.kind)+" deployed",6)
				return
		if not j.has("blocked"):
			j.blocked=true
			report.emit("Clear the production ramp",-1)

func effect(key,pos,r,duration):
	effects.append({"key":key,"pos":pos,"r":r,"start":elapsed,"duration":duration})

func hurt(p,amount,by):
	if p.hp<=0:
		return
	p.hp-=amount
	p.hit=elapsed+.11
	if p.team==0 and elapsed>alarm and (not p.mobile or p.kind==8):
		report.emit("Harvester under fire" if p.kind==8 else "Base under attack    /    H to center",9)
		alarm=elapsed+9
	if p.hp<=0:
		if by==0 and p.team!=0:
			kills+=1
		if seen(p.pos):
			sound.emit("destruct",p.pos)
			effect("blast",p.pos,p.size*.64,.72)
		if p.kind==24 and not p.team:
			report.emit("Commando lost   /   Train a replacement",-1)

func pick(pos):
	var best=null
	var dist=INF
	for p in actors.values():
		if not can_see(p):
			continue
		var d=pos.distance_to(projected(p))
		var rank=d-(260 if p.air else (130 if p.mobile else 0))
		if (d<max(p.radius+6,18) if p.mobile else p.body.has_point(pos)) and rank<dist:
			dist=rank
			best=p
	return best

func projected(p):
	if not p.air:
		return p.pos
	var altitude=p.lift*(1+.045*sin(elapsed*2.64+p.id)+.018*sin(p.beat))
	return p.pos-Vector2(0,minf(altitude,maxf(0,p.pos.y-49)))

func target_for(p):
	var best=null
	var score=INF
	for q in actors.values():
		if p.team==q.team or q.hp<=0 or absf(p.pos.x-q.pos.x)>p.reach+q.radius:
			continue
		var gap=p.pos.distance_to(q.pos)
		if gap>p.reach+q.radius or (not p.team and not seen(q.pos)):
			continue
		var priority=-1 if p.target==q.id else gap+(0 if q.damage else 90)
		if priority<score:
			best=q
			score=priority
	return best

func combat(p,dt):
	var goal=actors.get(p.target)
	if p.target and (not goal or goal.hp<=0):
		direct(p,"idle")
		goal=null
	if goal and not p.team and not seen(goal.pos):
		direct(p,"march",p.last)
		goal=null
	if goal:
		p.last=goal.pos
	elif p.raider:
		goal=nearest(p.pos,pads.filter(func(b):return b.team!=p.team and b.kind in [0,15]))
		if goal:
			direct(p,"attack",goal.pos,goal.id)
	if p.damage and p.order!="move":
		if elapsed>=p.get("scan",0.0):
			p.scan=elapsed+.13
			var enemy=target_for(p)
			p.focus=enemy.id if enemy else 0
		var q=actors.get(p.get("focus",0))
		if q and q.hp>0 and (p.team or seen(q.pos)) and p.pos.distance_to(q.pos)<=p.reach+q.radius+2:
			var angle=(q.pos-p.pos).angle()+PI/2
			p.aim=rotate_toward(p.aim,angle,dt*7)
			if p.foot or p.air:
				p.angle=p.aim
			if p.cd<=elapsed and absf(angle_difference(p.aim,angle))<.14:
				p.volley=p.kind==19 and p.hp>p.maximum/2 and not p.volley
				p.cd=elapsed+(.17 if p.volley else roster[p.kind].delay*(2 if not p.mobile and not p.team and not online else 1))
				p.fired=elapsed
				var missile=p.kind in [16,18,20] or (p.kind==22 and p.pos.distance_to(q.pos)>118)
				var src=projected(p)+Vector2.UP.rotated(angle)*p.size*.46-Vector2(0,p.size*.13)
				shots.append({"pos":src,"target":q.id,"damage":p.damage,"team":p.team,"rocket":missile,"dir":Vector2.UP.rotated(angle)})
				if seen(p.pos):
					sound.emit("launch" if missile else ("burst" if p.foot or p.kind==7 else "tank"),src)
					effect("blast",src,9,.13)
			return
	if not p.mobile:
		return
	p.aim=rotate_toward(p.aim,p.angle,dt*4)
	if goal:
		travel(p,goal.pos,dt,p.reach+goal.radius-4)
	elif p.order in ["move","march"] and travel(p,p.dest,dt):
		direct(p,"idle")

func cast(p,q,victim=null):
	var h=house(p.team)
	if sides[p.team].ready>elapsed:
		return "Ability recharging"
	if not p.team and not seen(q):
		return "Scout the target first"
	if h==3 and opt.worms and (rock(q) or solid[idx(q)]):
		return "Place the caller on open sand"
	if h==1 and (not victim or victim.team==p.team or victim.foot or victim.air):
		return "Select an enemy vehicle or building"
	direct(p,"cast",q,victim.id if h==1 else 0)
	return ""

func cast_step(p,dt):
	var victim=actors.get(p.target)
	var q=victim.pos if victim else p.dest
	var a=ability(p.team)
	var h=house(p.team)
	if (p.target and not victim) or elapsed>p.wait or (not p.team and not seen(q)):
		direct(p,"idle")
		return
	if p.pos.distance_to(q)>a.range+(victim.radius if victim else 0):
		travel(p,q,dt,a.range-4)
		return
	direct(p,"idle")
	p.angle=(q-p.pos).angle()+PI/2
	p.fired=elapsed
	sides[p.team].ready=elapsed+a.cd
	if h==3 and opt.worms:
		worm(q,p.team,3.0,a.area)
		if p.pos.distance_to(q)<110:
			direct(p,"move",q+Vector2.DOWN.rotated(p.angle)*145)
	else:
		zones.append({"type":h,"team":p.team,"pos":q,"start":elapsed,"area":a.area,"pulse":0,"target":victim.id if victim else 0})
		sound.emit("wpn_thumper_seismic" if h>=2 else "switch",q)
	if p.team==0:
		report.emit(a.skill+" activated",-1)

func worm(q,t,warning,r):
	zones.append({"type":4,"team":t,"pos":q,"start":elapsed,"area":r,"pulse":0,"warning":warning,"bit":false})
	if seen(q):
		report.emit("Wormsign    /    Clear the ring or reach rock",12)
		sound.emit("wormsign_warning",q)

func hungry():
	if not opt.worms or elapsed<next_worm:
		return
	var value=0.0
	var victim=null
	for p in actors.values():
		if not p.mobile or p.air or rock(p.pos):
			continue
		var score=(5.0 if p.kind==7 else (.1 if p.foot else 1.0))*(4 if elapsed-p.walk<.25 else 1)/(200+p.pos.distance_to(SIZE*.5))
		if score>value:
			victim=p
			value=score
	if victim:
		worm(victim.pos,-1,4.8,66)
		next_worm=elapsed+49
	else:
		next_worm=elapsed+5

func hazards():
	for z in zones.duplicate():
		var age=elapsed-z.start
		if z.type==4:
			if age>=z.warning and not z.bit:
				z.bit=true
				var prey=actors.values().filter(func(u):return u.mobile and not u.air and not rock(u.pos) and u.pos.distance_to(z.pos)<z.area)
				if z.team<0 and prey.size():
					prey=[nearest(z.pos,prey)]
				for u in prey:
					hurt(u,u.hp,z.team)
				if seen(z.pos):
					sound.emit("action_sandworm_roar",z.pos)
			elif age<z.warning and age>=z.pulse:
				z.pulse+=.72
				if seen(z.pos):
					sound.emit("wpn_thumper_seismic" if z.team>=0 else "move_sandworm_rumble",z.pos)
			if age>=z.warning+2.6:
				zones.erase(z)
		elif z.type==0:
			if age>=z.pulse and z.pulse<6:
				z.pulse+=.5
				for u in owned(z.team):
					if u.mobile and u.pos.distance_to(z.pos)<=z.area:
						u.hp=min(u.maximum,u.hp+15)
			if age>=6:
				zones.erase(z)
		elif z.type==1:
			var v=actors.get(z.target)
			if v:
				z.pos=v.pos
			if age>=2 or not v:
				zones.erase(z)
				if v:
					effect("blast",z.pos,z.area,.7)
					sound.emit("destruct",z.pos)
					for u in actors.values():
						if u.team!=z.team and not u.air and u.pos.distance_to(z.pos)<=z.area+u.radius:
							hurt(u,(435 if u.kind in [0,15] else 620) if u.id==v.id else 100,z.team)
		else:
			if z.pulse==0 and age>=.28:
				z.pulse=1
				for u in actors.values():
					if u.team==z.team or u.pos.distance_to(z.pos)>z.area:
						continue
					if z.type==2 and not u.foot and (u.mobile or u.damage):
						u.jam=elapsed+6
					elif z.type==3 and u.mobile and not u.air:
						u.slow=elapsed+8
			if age>1.25:
				zones.erase(z)

func ai(t):
	var s=sides[t]
	if not s.live:
		return
	var h=house(t)
	var troops=owned(t).filter(func(u):return u.mobile and u.damage)
	var hero=first(t,24)
	if hero and elapsed>=s.ready and hero.order!="cast":
		var close=actors.values().filter(func(u):return u.pos.distance_to(hero.pos)<ability(t).range and (u.team==t and u.mobile and u.hp<u.maximum*.75 if h==0 else u.team!=t and (not u.foot if h!=3 else u.mobile and not rock(u.pos) and not u.air)))
		if close.size():
			var victim=nearest(hero.pos,close)
			cast(hero,victim.pos,victim)
	if elapsed>s.train:
		s.train=elapsed+[11,12,9,6][h]*pace
		var k=TREND[h][s.count%TREND[h].size()]
		if not first(t,8) and first(t,1):
			k=8
		elif not first(t,producer(k)):
			k=9
		var f=first(t,producer(k))
		if f and troops.size()<[15,18,24][opt.difficulty] and s.bank>=roster[k].cost and train(t,k,f):
			s.bank-=int(roster[k].cost)
			s.count+=1
	if elapsed<s.raid:
		return
	s.raid=elapsed+[42,49,36,34][h]*pace
	var priority=[[],[2,0,3],[0,1,3],[1,0,2]][t]
	for i in 3:
		var rival=priority[(s.waves+i)%3]
		if not sides[rival].live:
			continue
		var target=first(rival,8) if h==3 else (first(rival,3) if h==2 else null)
		if not target:
			target=actors.get(sides[rival].hq)
		if not target:
			continue
		var sent=0
		for u in troops:
			if u.order!="idle":
				continue
			u.raider=true
			direct(u,"attack",target.pos,target.id)
			sent+=1
			if sent>=(4 if h==3 else 3):
				break
		s.waves+=1
		break

func separate(mobiles):
	var bins={}
	for p in mobiles:
		var key=Vector2i(p.pos/88)
		for y in range(key.y-1,key.y+2):
			for x in range(key.x-1,key.x+2):
				for q in bins.get(Vector2i(x,y),[]):
					if q.air!=p.air:
						continue
					var gap=p.pos.distance_to(q.pos)
					var push=p.radius+q.radius+3-gap
					if push<=0:
						continue
					var axis=(p.pos-q.pos)/gap if gap>.001 else Vector2.RIGHT
					var lock_p=p.kind==8 and (p.phase in ["depart","reverse","tip"] or q.order=="idle")
					var lock_q=q.kind==8 and (q.phase in ["depart","reverse","tip"] or p.order=="idle")
					if p.order!="idle" and q.order!="idle" and not lock_p and not lock_q:
						axis+=axis.orthogonal()*.58
					var a=p.pos+axis*push*(1.0 if lock_q else .45)
					var b=q.pos-axis*push*(1.0 if lock_p else .45)
					if not lock_p and independent(p,a):
						p.pos=a
					if not lock_q and independent(q,b):
						q.pos=b
		if not bins.has(key):
			bins[key]=[]
		bins[key].append(p)
		p.pos=p.pos.clamp(Vector2.ONE*26,SIZE-Vector2.ONE*26)
		if not p.air:
			for c in crates:
				if p.pos.distance_to(c)<34:
					crates.erase(c)
					sides[p.team].bank+=300
					if not p.team:
						report.emit("Supply cache   +300",-1)
					break

func step(dt):
	if ended:
		return
	elapsed+=dt
	if paths_dirty:
		rebuild()
		energy()
	if opt.fog and elapsed>=next_sight:
		survey()
	production(dt)
	if elapsed>=next_ai:
		next_ai=elapsed+.5
		for t in [1,2,3]:
			ai(t)
	hungry()
	hazards()
	var mobiles=[]
	for p in actors.values():
		if p.hp<=0:
			continue
		if p.mobile:
			mobiles.append(p)
		if p.jam>elapsed:
			continue
		var facing=p.angle
		match p.order:
			"mine": mine(p,dt)
			"cast": cast_step(p,dt)
			_: combat(p,dt)
		if p.air:
			var moving=elapsed-p.walk<.09
			var yaw=angle_difference(facing,p.angle)/dt
			p.bank=lerpf(p.bank,clampf(yaw*.112,-.53,.53),1-exp(-dt*5))
			p.lift=lerpf(p.lift,60 if elapsed-p.fired<.37 else (106 if moving else 77),1-exp(-dt*2.2))
			p.beat+=dt*(28 if moving else 22)
	separate(mobiles)
	for shot in shots.duplicate():
		var target=actors.get(shot.target)
		if not target:
			shots.erase(shot)
			continue
		var q=projected(target)
		shot.dir=shot.pos.direction_to(q)
		shot.pos=shot.pos.move_toward(q,dt*(293 if shot.rocket else 525))
		if shot.pos.distance_to(q)<1:
			hurt(target,shot.damage,shot.team)
			effect("blast",q,24 if shot.rocket else 12,.3)
			shots.erase(shot)
	for t in TEAMS:
		if sides[t].live and actors[sides[t].hq].hp<=0:
			sides[t].live=false
			for p in owned(t):
				p.hp=0
			if t:
				report.emit(HOUSES[house(t)]+" eliminated",-1)
	for p in actors.values():
		if p.hp<=0:
			actors.erase(p.id)
			if not p.mobile:
				pads.erase(p)
				paths_dirty=true
	ended=not sides[0].live or not sides.slice(1).any(func(s):return s.live)
	if ended:
		report.emit("",13 if sides[0].live else 14)
	while tracks.size()>900 or (tracks.size() and elapsed-tracks.front()[3]>25):
		tracks.pop_front()
	effects=effects.filter(func(e):return elapsed-e.start<e.duration)
