extends Node
const Battle=preload("res://scripts/battle.gd")
@onready var field=$Field
@onready var ui=$Interface
@onready var audio=$Sound
var sim
var options=Battle.DEFAULTS.duplicate()
var panel="title"
var previous="title"
var category=0
var guide=0
var guide_house=0
var groups={}
var speed=1
var selection=[]
var mode=""
var banner=""
var notice_until=0
var drag=""
var start=Vector2.ZERO
var drag_world=Vector2.ZERO
var pointer=Vector2.ZERO
var last_group=0
var last_tap=0
var slider=-1
var clean=false
var reel=0.0
var reel_running=true
var closing=false

func _notification(what):
	if what==NOTIFICATION_WM_CLOSE_REQUEST:
		shutdown()

func shutdown():
	if closing:
		return
	closing=true
	set_process_input(false)
	set_physics_process(false)
	set_process(false)
	audio.silence()
	await get_tree().create_timer(.18).timeout
	get_tree().quit()

func _ready():
	get_tree().auto_accept_quit=false
	field.hide()
	ui.root=self
	ui.resized.connect(layout)
	layout()
	ui.queue_redraw()

func layout():
	field.rect=Rect2(0,56,ui.size.x-288,ui.size.y-56) if not clean else Rect2(Vector2.ZERO,ui.size)
	if field.sim:
		field.bounds()

func message(s,phrase=-1):
	if s!="":
		banner=s
		notice_until=Time.get_ticks_msec()+3000
	if sim:
		audio.say(sim.opt.house,phrase)

func launch():
	sim=Battle.new()
	sim.init(options)
	sim.report.connect(message)
	sim.sound.connect(audio.play)
	sim.ready_to_place.connect(placement)
	clean=false
	layout()
	field.setup(sim,field.rect)
	field.show()
	selection=[]
	mode=""
	panel="match"
	speed=1
	drag=""
	category=0
	groups={}
	var keys=[6,7,8,22 if options.house==3 else 9]
	for j in 4:
		groups[j+1]=sim.owned(0,keys[j]).map(func(p):return p.id)
	audio.start()
	audio.listener=field.cam
	message("Destroy all three rival headquarters",0)
	refresh()

func placement(k):
	if mode=="" and drag=="":
		mode="place"
		category=0 if k in Battle.TABS[0] else 1
	else:
		message("Construction ready   /   Select its card to place")

func units():
	return selection.map(func(id):return sim.actors.get(id)).filter(func(p):return p!=null and sim.can_see(p))

func select(list,append=false):
	if not append:
		selection=[]
	for u in list:
		if not u.id in selection:
			selection.append(u.id)
	if list.size():
		var p=list[0]
		if not p.team:
			if p.mobile:
				audio.say(sim.opt.house,1)
			elif p.kind==2:
				category=3
			elif p.kind==17:
				category=2
			elif p.kind in [0,15]:
				category=0
	mode=""

func recall():
	var p=sim.first(0,24)
	if p:
		select([p])
		field.cam=p.pos
		field.bounds()
	else:
		category=2
		message("Train a commando at the barracks")

func skill():
	if not sim.first(0,24):
		recall()
		return
	if sim.sides[0].ready>sim.elapsed:
		message("Recharging   /   %d s"%ceili(sim.sides[0].ready-sim.elapsed))
		return
	selection=[sim.first(0,24).id]
	mode="cast"
	message(sim.ability().hint)

func page(key):
	drag=""
	panel=key
	field.visible=key in ["match","pause","result"] and sim!=null
	ui.queue_redraw()

func action(key,right=false):
	var a=key.split("/")
	var val=int(a[1]) if a.size()>1 else 0
	audio.start()
	audio.play("switch")
	match a[0]:
		"setup":
			page("setup")
		"title":
			page("title")
		"pause":
			page("pause")
		"resume":
			page("match")
		"back":
			page(previous)
		"settings","guide":
			previous=panel
			guide_house=sim.opt.house if panel in ["pause","match"] else options.house
			page(a[0])
		"manual":
			guide=val
			reel=0
		"read":
			guide_house=val
		"reel":
			reel_running=not reel_running
		"house":
			options.house=val
		"map":
			options.map=val
		"spawn":
			options.spawn=val
		"difficulty":
			options.difficulty=(options.difficulty+1)%3
		"credits":
			options.credits=1200 if options.credits==3000 else options.credits+900
		"zoom":
			options.zoom=5 if options.zoom==3 else options.zoom-1
		"fog","worms":
			options[a[0]]=not options[a[0]]
		"launch":
			launch()
		"restart":
			options=sim.opt.duplicate()
			launch()
		"next":
			audio.next_track()
		"default":
			audio.reset_track()
		"license":
			page("license")
		"controls":
			page("settings")
		"mute":
			audio.muted=not audio.muted
			audio.refresh()
		"mix":
			slider=val
			change_mix()
		"speed":
			speed=3-speed
		"home":
			field.home()
		"mapview":
			field.overview()
		"plus","minus":
			field.magnify(field.rect.get_center(),1.25 if key=="plus" else .8)
		"category":
			category=val
		"focus":
			if sim.sides[val].live:
				var p=sim.actors[sim.sides[val].hq]
				if sim.seen(p.pos):
					field.cam=p.pos if val else sim.sides[0].home
					field.bounds()
				else:
					message("Scout this sector first")
		"buy":
			if right:
				sim.cancel(val)
				if mode=="place" and not sim.site:
					mode=""
			elif val==24 and sim.first(0,24):
				recall()
			else:
				if mode=="place":
					mode=""
				var error=sim.queue_job(val)
				if error:
					message(error)
		"repair","sell","upgrade","move","attack":
			mode="" if mode==key else key
		"skill":
			skill()
		"hero":
			recall()
		"army":
			select(sim.owned(0).filter(func(p):return p.mobile and p.damage))
		"stop":
			for p in units():
				if p.team==0 and p.mobile:
					sim.direct(p,"idle")
			mode=""
		"radar":
			if sim.radar:
				if right:
					sim.issue(units(),radar_pos(),null,mode)
					mode=""
				else:
					drag="radar"
					field.cam=radar_pos()
					field.bounds()
		"quit":
			shutdown()
	refresh()

func radar_pos():
	return ((pointer-ui.radar_box.position)/ui.radar_box.size).clamp(Vector2.ZERO,Vector2.ONE)*Battle.SIZE

func change_mix():
	audio.mix[slider]=clampf((pointer.x-ui.mix_start)/ui.mix_span,0,1)
	audio.refresh()

func ground(pos,right,shift,touch=false):
	if right and mode!="":
		mode=""
		return
	var hit=sim.pick(pos)
	if mode=="place":
		var b=sim.construct(sim.snap(sim.site.kind,pos))
		if b:
			select([b])
		else:
			message("Choose visible rock near your base, clear of exit lanes")
	elif mode=="cast":
		var hero=sim.first(0,24)
		if not hero:
			mode=""
			return
		var error=sim.cast(hero,pos,hit)
		if error!="":
			message(error)
		else:
			mode=""
	elif mode in ["repair","sell","upgrade"]:
		message(sim.service(hit,mode))
		mode=""
	elif right or mode!="" or (touch and units().size() and (not hit or hit.team)):
		sim.issue(units(),pos,hit,mode)
		mode=""
	else:
		select([hit] if hit else [],shift)

func down(pos,button,alt=false,shift=false):
	pointer=pos
	var key=ui.hit(pos)
	var right=button==MOUSE_BUTTON_RIGHT
	if button in [MOUSE_BUTTON_LEFT,MOUSE_BUTTON_RIGHT] and key!="":
		if not right or key.begins_with("buy/") or key=="radar":
			action(key,right)
		return
	if panel!="match" or not field.rect.has_point(pos):
		return
	if button in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
		field.magnify(pos,1.16 if button==MOUSE_BUTTON_WHEEL_UP else 1/1.16)
	elif button==MOUSE_BUTTON_MIDDLE or alt:
		drag="pan"
	elif right:
		start=pos
		drag="right"
	elif button==MOUSE_BUTTON_LEFT:
		start=pos
		drag_world=field.world(pos)
		drag="box" if mode=="" else "order"

func up(pos,shift=false,touch=false):
	if panel=="match" and field.rect.has_point(pos):
		if drag=="right":
			ground(field.world(pos),true,shift)
		elif drag=="box" and start.distance_to(pos)>6:
			var box=Rect2(drag_world,field.world(pos)-drag_world).abs()
			var picked=sim.owned(0).filter(func(p):return p.mobile and box.has_point(sim.projected(p)))
			if picked.any(func(p):return p.damage>0):
				picked=picked.filter(func(p):return p.damage>0)
			select(picked,shift)
		elif field.tactical and drag=="box" and not mode:
			var pt=field.world(pos)
			field.overview()
			field.cam=pt
			field.bounds()
		elif drag in ["box","order"]:
			ground(field.world(pos),false,shift,touch)
	drag=""
	slider=-1

func motion(pos):
	if drag=="right" and pos.distance_to(start)>6:
		drag="pan"
		pointer=start
	if drag=="pan":
		field.cam-=(pos-pointer)/field.zoom
		field.bounds()
	pointer=pos
	if drag=="radar":
		field.cam=radar_pos()
		field.bounds()
	if slider>=0:
		change_mix()

func keyboard(e):
	var k=e.keycode
	if k==KEY_M:
		action("mute")
		return
	if k==KEY_F11:
		var win=get_window()
		win.mode=Window.MODE_WINDOWED if win.mode==Window.MODE_FULLSCREEN else Window.MODE_FULLSCREEN
		return
	if panel=="match":
		if k==KEY_ESCAPE:
			if mode!="" or drag!="":
				drag=""
				mode=""
			elif clean:
				clean=false
				layout()
			else:
				page("pause")
			return
		if k==KEY_V:
			clean=not clean
			layout()
		var key={KEY_A:"army",KEY_C:"hero",KEY_Q:"skill",KEY_H:"home",KEY_R:"repair",KEY_U:"upgrade",KEY_B:"mapview",KEY_F:"guide",KEY_SPACE:"pause",KEY_X:"stop",KEY_T:"attack",KEY_MINUS:"minus",KEY_EQUAL:"plus",KEY_G:"speed"}.get(k)
		if key:
			action(key)
		if k>=KEY_1 and k<=KEY_9:
			var n=k-KEY_0
			if e.shift_pressed or e.ctrl_pressed or e.meta_pressed:
				groups[n]=selection.filter(func(id):return sim.actors.has(id) and not sim.actors[id].team)
				message("Group %d saved"%n)
			elif n in groups:
				selection=groups[n].duplicate()
				if last_group==n and Time.get_ticks_msec()-last_tap<480 and units().size():
					field.cam=units()[0].pos
					field.bounds()
				last_group=n
				last_tap=Time.get_ticks_msec()
	elif k==KEY_ESCAPE or (k==KEY_F and panel=="guide") or (k==KEY_SPACE and panel=="pause"):
		if panel=="license":
			page("settings")
		elif panel in ["guide","settings"]:
			page(previous)
		elif panel=="pause":
			page("match")
		else:
			page("title")
	elif k==KEY_ENTER:
		if panel=="title":
			action("setup")
		elif panel=="setup":
			action("launch")

func _input(e):
	if e is InputEventKey and e.pressed and not e.echo:
		keyboard(e)
	elif e is InputEventMouseMotion:
		motion(e.position)
	elif e is InputEventMouseButton:
		if e.pressed:
			down(e.position,e.button_index,e.alt_pressed,e.shift_pressed)
		elif e.button_index in [MOUSE_BUTTON_LEFT,MOUSE_BUTTON_MIDDLE,MOUSE_BUTTON_RIGHT]:
			up(e.position,e.shift_pressed)
	elif e is InputEventScreenTouch:
		if e.pressed:
			down(e.position,MOUSE_BUTTON_LEFT)
		else:
			up(e.position,false,true)
	elif e is InputEventScreenDrag:
		motion(e.position)
	elif e is InputEventMagnifyGesture and panel=="match":
		field.magnify(e.position,e.factor)
	else:
		return
	refresh()

func refresh():
	field.selected=selection
	field.pointer=pointer
	field.mode=mode
	field.queue_redraw()
	ui.queue_redraw()

func _physics_process(dt):
	if panel!="match":
		return
	for i in speed:
		sim.step(dt)
	audio.listener=field.cam
	field.refresh_fog()
	if sim.ended:
		page("result")
		return
	if mode=="cast" and not sim.first(0,24):
		mode=""
	selection=selection.filter(func(id):return sim.actors.has(id) and sim.can_see(sim.actors[id]))
	refresh()

func _process(dt):
	audio.ambience(sim,field,panel=="match",dt)
	if panel in ["settings","title"]:
		ui.queue_redraw()
	if panel=="guide":
		if reel_running:
			reel=fposmod(reel+dt,3)
		ui.queue_redraw()
	if panel=="match":
		var dir=Vector2(int(Input.is_key_pressed(KEY_RIGHT))-int(Input.is_key_pressed(KEY_LEFT)),int(Input.is_key_pressed(KEY_DOWN))-int(Input.is_key_pressed(KEY_UP)))
		if dir!=Vector2.ZERO:
			field.cam+=dir.normalized()*dt*730/field.zoom
			field.bounds()
			refresh()
