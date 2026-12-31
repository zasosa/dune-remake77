extends SceneTree
const B=preload("res://scripts/battle.gd")
var count=0
var failed=0

func verify(value,what):
	count+=1
	if not value:
		print("FAIL ",what)
		failed+=1

func _initialize():
	var b=B.new()
	var opts=B.DEFAULTS.duplicate()
	opts.fog=false
	opts.map=4
	opts.worms=false
	b.init(opts)
	var pos=b.ore[0].pos
	var tank=b.spawn(6,pos)
	var foe=b.spawn(9,pos+Vector2(68,0),2)
	b.issue([tank],foe.pos,foe)
	verify(tank.target==foe.id and tank.order=="attack","explicit target")
	var fired=false
	for j in 160:
		b.step(1./30)
		fired=fired or b.shots.size()>0
	verify(fired and b.kills>0 and not b.actors.has(foe.id),"projectile kills")
	verify(tank.hp<tank.maximum,"enemy fired back")
	var plane=b.spawn(20,pos)
	var other=b.spawn(7,pos+Vector2(41,0),1)
	var hero=b.first(0,24)
	hero.pos=pos+Vector2(120,0)
	verify(b.cast(hero,pos)=="" and b.ability().skill=="Sand pulse","alternative ability")
	b.cast_step(hero,.03)
	b.elapsed+=.45
	b.hazards()
	verify(other.slow>b.elapsed and not tank.slow and not plane.slow,"selective area effect")
	verify(b.cast(hero,pos)!="","cooldown")
	b.opt.worms=true
	b.worm(pos,0,3.0,90)
	b.elapsed+=2.9
	b.hazards()
	verify(other.hp>0 and tank.hp>0,"early warning")
	b.elapsed+=.2
	b.hazards()
	verify(other.hp<=0 and tank.hp<=0 and plane.hp>0 and hero.hp>0,"breach filters")
	b.elapsed+=3
	b.hazards()
	verify(not b.zones,"worm retreats")
	verify(b.online and b.radar,"power online")
	for w in b.owned(0,3):
		b.service(w,"sell")
	verify(not b.online and not b.radar,"power outage")
	verify(b.queue_job(20)!="","aircraft blocked")
	verify(b.queue_job(24)!="","unique commando")
	b.queue_job(3)
	b.production(1.)
	verify(is_equal_approx(b.site.duration-b.site.left,.42),"underpowered production")
	b.cancel(3)
	verify(b.service(b.actors[b.sides[0].hq],"sell")!="","HQ protected")
	for turn in 3:
		b=B.new()
		opts.house=turn
		opts.map=turn
		opts.difficulty=turn
		b.init(opts)
		var hqs=[]
		for t in [1,2,3]:
			hqs.append(b.actors[b.sides[t].hq].pos)
		for j in 30*130:
			b.step(1./30)
		for t in [1,2,3]:
			var s=b.sides[t]
			if s.waves==0 or s.count==0:
				var f=b.first(t,2)
				print(s," ",f.door)
				for u in b.actors.values():
					if u.pos.distance_to(f.door.stop)<80:
						print(u.kind," ",u.pos," ",u.order," ",u.radius)
			verify(s.waves>0 and s.count>0,"AI recruits & raids %d/%d"%[turn,t])
			var engagement=false
			for u in b.owned(t):
				if u.mobile and u.damage>0 and u.pos.distance_to(hqs[t-1])>850:
					engagement=true
			verify(engagement,"AI leaves base %d/%d"%[turn,t])
		verify(b.income>=700,"repeat harvest %d"%turn)
		verify(not b.zones.any(func(z):return z.type==4),"worms disabled")
	print(count," combat and economy checks   ",failed," failed")
	quit(1 if failed else 0)
