extends SceneTree
var game
var total=0
var failures=0
func check(value,label):
	total+=1
	if not value:
		print("FAIL ",label)
		failures+=1

func _initialize():
	call_deferred("run")

func click(key,right=false):
	await process_frame
	await process_frame
	var boxes=game.ui.zones.filter(func(z):return z[1]==key)
	check(boxes.size()==1,"UI "+key+" on "+game.panel)
	if boxes:
		var p=boxes[0][0].get_center()
		game.down(p,MOUSE_BUTTON_RIGHT if right else MOUSE_BUTTON_LEFT)
		game.up(p)
		game.refresh()

func run():
	game=load("res://main.tscn").instantiate()
	root.add_child(game)
	game.ui.set_anchors_preset(Control.PRESET_TOP_LEFT)
	game.ui.size=Vector2(1440,900)
	await click("guide")
	for h in 4:
		await click("read/%d"%h)
	await click("manual/1")
	for h in 4:
		await click("read/%d"%h)
	await click("manual/2")
	await click("reel")
	await click("back")
	await click("settings")
	await click("license")
	await click("controls")
	await click("next")
	await click("default")
	await click("mute")
	await click("mute")
	await click("back")
	await click("setup")
	for h in 4:
		await click("house/%d"%h)
		await click("map/%d"%h)
		await click("launch")
		game.set_physics_process(false)
		var b=game.sim
		for p in b.owned(0):
			var anchor=game.field.screen(b.projected(p))
			var rad=p.size*.46*game.field.zoom
			check(not Rect2(18,807,526,76).grow(rad).has_point(anchor) and game.field.rect.has_point(anchor),"unit clear of HUD")
		check(b.opt.house==h and b.opt.map==h,"match settings")
		check(b.seen(b.sides[0].home) and not b.seen(b.sides[1].home),"fog")
		await click("mapview")
		check(game.field.zoom==game.field.limit(),"zoom limit")
		await click("home")
		var unit=b.first(0,6)
		var point=game.field.screen(unit.pos)
		game.down(point,MOUSE_BUTTON_LEFT)
		game.up(point)
		check(game.selection==[unit.id],"left select")
		var destination=b.sides[0].home
		game.down(game.field.screen(destination),MOUSE_BUTTON_RIGHT)
		game.up(game.field.screen(destination))
		check(unit.order=="move","move")
		var old=unit.pos
		for tick in 60:
			b.step(1./30)
		check(unit.pos.distance_to(old)>10,"moves")
		var target=unit.dest
		var middle=game.field.rect.get_center()
		game.down(middle,MOUSE_BUTTON_RIGHT)
		game.motion(middle+Vector2(120,55))
		game.up(middle+Vector2(120,55))
		check(target==unit.dest,"right drag does not issue order")
		game.field.home()
		game.ground(Vector2(0,0),false,false)
		check(game.selection.is_empty(),"deselect")
		await click("buy/3")
		await click("category/3")
		await click("buy/6")
		await click("buy/6",true)
		check(not b.training and not b.site.is_empty(),"refund")
		await click("buy/8")
		for tick in 67:
			b.step(1./30)
		game.refresh()
		await process_frame
		await process_frame
		var count=b.owned(0,8).size()
		for tick in 128:
			b.step(1./30)
		check(b.owned(0,8).size()>count,"training")
		check(game.mode=="place" and b.site.left==0,"construction")
		var placed
		for j in 12:
			for i in 15:
				var q=b.sides[0].origin+Vector2(i,j)*48
				if b.buildable(3,q):
					placed=b.construct(q)
					break
			if placed:
				break
		check(placed!=null,"valid placement")
		if placed:
			check(not b.buildable(3,placed.pos),"overlap rejected")
			b.service(placed,"upgrade")
			placed.hp-=30
			b.service(placed,"repair")
			for tick in 35:
				b.step(1./30)
			check(placed.hp==placed.maximum,"repair")
			b.service(placed,"sell")
			check(not b.actors.has(placed.id),"sale")
		game.mode=""
		var hero=b.first(0,24)
		var q=hero.pos+Vector2(40,0)
		var enemy=b.spawn(6,q,1)
		hero.hp-=100
		if h==3:
			q=b.ore[0].pos
			hero.pos=q+Vector2(130,0)
			enemy.pos=q
			b.survey()
		var reason=b.cast(hero,q,enemy)
		check(reason=="","cast "+str(h))
		b.cast_step(hero,.03)
		b.elapsed+=3.5
		b.hazards()
		check([hero.hp>hero.maximum-100,enemy.hp<=0,enemy.jam>b.elapsed,enemy.hp<=0][h],"ability "+str(h))
		var plane=b.spawn(20,b.sides[0].home)
		b.direct(plane,"move",plane.pos+Vector2(-200,50))
		for tick in 25:
			b.step(1./30)
		check(b.projected(plane).y<plane.pos.y-35 and b.pick(b.projected(plane))==plane,"airborne")
		game.field.refresh_fog()
		game.refresh()
		await click("pause")
		await click("resume")
		for i in [1,2,3]:
			b.actors[b.sides[i].hq].hp=0
		game._physics_process(1./30)
		check(b.ended and game.panel=="result","won")
		await click("restart")
		game.sim.actors[game.sim.sides[0].hq].hp=0
		game._physics_process(1./30)
		check(game.sim.ended and game.panel=="result","lost")
		await click("setup")
	game.queue_free()
	await process_frame
	await create_timer(.25).timeout
	print(total," interface and simulation checks   ",failures," failed")
	quit(1 if failures else 0)
