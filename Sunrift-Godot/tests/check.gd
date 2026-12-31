extends SceneTree
const Battle=preload("res://scripts/battle.gd")
var failures=0
var tests=0

func check(ok,reason):
	tests+=1
	if not ok:
		failures+=1
		print("FAIL  ",reason)

func _initialize():
	for i in 5:
		for h in 4:
			var sim=Battle.new()
			var opt=Battle.DEFAULTS.duplicate()
			opt.house=h
			opt.map=i
			opt.spawn=(i+h)%4
			opt.worms=false
			opt.fog=false
			sim.init(opt)
			var ref=sim.first(0,1)
			var m=sim.first(0,8)
			check(m.pos==ref.door.stop,"wrong berth")
			check(sim.actors.size()>70,"start population")
			for p in sim.actors.values():
				if p.mobile:
					check(sim.independent(p,p.pos),str("blocked at spawn ",i," ",h," ",p.kind," ",p.pos))
			var saw_reverse=false
			var clipping=false
			for tick in 2700:
				sim.step(1.0/30)
				if m.phase=="reverse":
					saw_reverse=true
				if not sim.independent(m,m.pos):
					clipping=true
				if m.phase=="depart" and saw_reverse and sim.income>0:
					break
			check(not clipping,"harvester through pad")
			check(saw_reverse and sim.income>0,"no delivery")
			print(i," ",h,"  ",sim.income,"  ",m.phase," ",m.pos,"  ",ref.door.stop,"   ",m.cargo)
	print(tests," checks  ",failures," failures")
	quit(1 if failures else 0)
