extends Control
## Native CanvasItem interface, shared atlas and registered hit regions.
const B=preload("res://scripts/battle.gd")
const GOLD=Color("ffbf64")
const CREAM=Color("fff0d3")
const DIM=Color("b9b0a5")
const DARK=Color("141418")
const PANEL=Color("211f20")
const EDGE=Color("5e5042")
const LIME=Color("b4e584")
const RIGHT=HORIZONTAL_ALIGNMENT_RIGHT
const MID=HORIZONTAL_ALIGNMENT_CENTER
var root
var zones=[]
var radar_box=Rect2()
var mix_start=0.0
var mix_span=0.0
var catalog=B.new()
var font=ThemeDB.fallback_font
var strong=FontVariation.new()
var display=preload("res://basin.ttf")
var shade=GradientTexture2D.new()

func _ready():
	shade.width=1024
	shade.height=1
	shade.fill_from=Vector2.ZERO
	shade.fill_to=Vector2.RIGHT
	shade.gradient=Gradient.new()
	shade.gradient.offsets=PackedFloat32Array([0.,.3,.55,1.])
	shade.gradient.colors=PackedColorArray([Color("10060cb0"),Color("10060c44"),Color("10060c0f"),Color("10060c00")])
	strong.base_font=font
	strong.variation_embolden=.72

func hit(p):
	for i in range(zones.size()-1,-1,-1):
		if zones[i][0].has_point(p):
			return zones[i][1]
	return ""

func box(r,color,edge=null):
	draw_rect(r,color)
	if edge:
		draw_rect(r.grow(-.5),edge,false,1)

func type_at(s,x,y,pt=16,c=CREAM,w=-1,alignment=HORIZONTAL_ALIGNMENT_LEFT,bold=false):
	draw_string(strong if bold else font,Vector2(x,y),str(s),alignment,w,pt,c)

func title_at(s,x,y,pt,w=-1):
	var face=display if display.has_char(83) and display.has_char(82) else strong
	var fs=pt
	if w>0:
		fs=mini(pt,floori(pt*w/face.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,pt).x))
	draw_string(face,Vector2(x+2,y+4),s,HORIZONTAL_ALIGNMENT_LEFT,w,fs,Color("1d0909"))
	draw_string(face,Vector2(x,y),s,HORIZONTAL_ALIGNMENT_LEFT,w,fs,CREAM)

func button(key,r,caption,chosen=false,pt=16,accent=GOLD):
	zones.append([r,key])
	var hot=r.has_point(root.pointer)
	var ink=DARK if chosen else (accent if hot else CREAM)
	box(r,(accent.lightened(.15) if hot else accent) if chosen else (Color("433529") if hot else Color("262326f8")),accent if chosen or hot else EDGE)
	type_at(caption,r.position.x+3,r.get_center().y+pt*.36,pt,ink,r.size.x-6,MID,true)

func backdrop(front=false):
	var tex=root.field.art("siege") if front else root.field.texture("maps/horizon.webp")
	var dim=tex.get_size()*maxf(size.x/tex.get_width(),size.y/tex.get_height())
	draw_texture_rect(tex,Rect2((size-dim)*.5,dim),false)
	if front:
		draw_texture_rect(shade,Rect2(Vector2.ZERO,size),false)
	else:
		box(Rect2(Vector2.ZERO,size),Color("140f15ad"))

func title_page():
	backdrop(true)
	var x=size.x*.083
	var y=size.y*.32
	var w=clampf(size.x*.257,342,506)
	type_at("S   K   I   R   M   I   S   H      /      0  1",x+5,y-99,15,GOLD,-1,0,true)
	title_at("SUNRIFT",x,y,119,w*1.53)
	var items=[["setup","Skirmish"],["guide","Field guide"],["settings","Controls & audio"],["quit","Exit game"]]
	if root.sim and not root.sim.ended:
		items.push_front(["resume","Resume battle"])
	for i in items.size():
		var r=Rect2(x,y+62+i*68,w,57)
		zones.append([r,items[i][0]])
		var hot=r.has_point(root.pointer)
		var chosen=i==0 or hot
		box(r,Color("ffd385") if chosen else Color("170e11c0"))
		box(Rect2(r.position,Vector2(4,r.size.y)),GOLD)
		var ink=Color("301608") if chosen else CREAM
		type_at(items[i][1],x+24+(7 if hot else 0),r.position.y+36,21,ink,w-60,0,true)
		var arrow=r.end-Vector2(30,28)
		draw_polyline(PackedVector2Array([arrow-Vector2(6,7),arrow,arrow+Vector2(-6,7)]),ink,2.5,true)
	type_at(root.audio.track_label.to_upper()+"    /    SUNRIFT",x,size.y-52,13,CREAM,size.x-300)
	button("mute",Rect2(size.x-176,size.y-81,130,42),"Sound off" if root.audio.muted else "Sound on",false,15)

func setup_page():
	backdrop()
	var o=root.options
	var h=o.house
	var c=B.COLORS[h]
	var x=(size.x-1230)*.5
	var y=(size.y-800)*.5
	var map=catalog.maps[o.map]
	title_at("SUNRIFT",x,y+50,54,295)
	type_at("S K I R M I S H     /     YOU  +  3 CPU",x+310,y+45,17,GOLD,-1,0,true)
	button("title",Rect2(x+1090,y+7,140,46),"Main menu")
	box(Rect2(x,y+82,700,631),Color("161518f5"),EDGE)
	box(Rect2(x+718,y+82,512,631),Color("161518f5"),EDGE)
	type_at("01    BATTLEFIELD",x+24,y+120,15,GOLD,-1,0,true)
	type_at("SELECT A START POSITION",x+310,y+120,13,DIM,365,RIGHT)
	for i in 5:
		var r=Rect2(x+22,y+144+i*96,195,88)
		var active=i==o.map
		zones.append([r,"map/"+str(i)])
		box(r,Color("463122") if active else PANEL,GOLD if active or r.has_point(root.pointer) else EDGE)
		if active:
			box(Rect2(r.position,Vector2(4,88)),GOLD)
		type_at(catalog.maps[i].name,r.position.x+14,r.position.y+37,18,CREAM,178,0,true)
		type_at(catalog.maps[i].tag,r.position.x+14,r.position.y+62,14,GOLD if active else DIM,178)
	var preview=Rect2(x+235,y+144,441,331)
	draw_texture_rect(root.field.texture("maps/%d-small.webp"%o.map),preview,false)
	draw_rect(preview,EDGE,false,2)
	for j in 4:
		var corner=Vector2(.91 if j==0 or j==2 else .09,.88 if j==0 or j==3 else .12)
		var q=preview.position+preview.size*corner
		var a=o.spawn==j
		var hit_box=Rect2(q-Vector2.ONE*28,Vector2.ONE*56)
		zones.append([hit_box,"spawn/"+str(j)])
		draw_circle(q,22,DARK)
		draw_arc(q,21,0,TAU,40,c if a else CREAM,3 if a or hit_box.has_point(root.pointer) else 1,true)
		type_at("YOU" if a else str(j+1),q.x-22,q.y+5,13,c if a else CREAM,44,MID,true)
	type_at(map.name,x+235,y+515,25,CREAM,440,0,true)
	draw_multiline_string(font,Vector2(x+235,y+547),map.description,HORIZONTAL_ALIGNMENT_LEFT,433,17,3,DIM)
	type_at("START   /   "+B.CORNERS[o.spawn].to_upper(),x+24,y+680,15,c,-1,0,true)
	type_at("6,144  ×  4,608",x+415,y+680,15,DIM,259,RIGHT)
	x+=718
	type_at("02    FACTION",x+24,y+120,15,GOLD,-1,0,true)
	for j in 4:
		var r=Rect2(x+22+j*118,y+145,112,135)
		var col=B.COLORS[j]
		zones.append([r,"house/"+str(j)])
		box(r,Color(col,.18) if h==j else PANEL,col if j==h or r.has_point(root.pointer) else EDGE)
		root.field.portrait(self,j,0,Rect2(r.position+Vector2(9,9),Vector2(94,92)))
		type_at(B.HOUSES[j],r.position.x,r.end.y-13,15,col,112,MID,true)
	var officer=catalog.officers[4 if h==3 and not o.worms else h]
	type_at(officer.name+"    /    "+officer.skill,x+24,y+311,17,c,-1,0,true)
	type_at("03    RULES",x+24,y+365,15,GOLD,-1,0,true)
	var opts=[["difficulty","AI difficulty",["Recruit","Regular","Veteran"][o.difficulty]],["credits","Starting credits",str(o.credits)],["zoom","Maximum map view",{3:"Wide   33%",4:"Standard   25%",5:"Close   20%"}[o.zoom]],["fog","Fog of war","On" if o.fog else "Off"],["worms","Sandworms","On" if o.worms else "Off"]]
	for j in 5:
		var top=y+390+j*60
		type_at(opts[j][1],x+24,top+29,17,CREAM)
		button(opts[j][0],Rect2(x+270,top,218,44),opts[j][2]+"    ›",false,16)
	button("launch",Rect2(x,y+734,512,62),"Start skirmish     ›",true,21)
	type_at("Destroy all three rival headquarters. Protect your own.",x-718,y+769,18,CREAM)

func settings():
	backdrop()
	var x=(size.x-956)*.5
	var y=(size.y-660)*.5
	box(Rect2(x,y,956,660),Color("151416f5"),EDGE)
	type_at("Controls & audio",x+40,y+65,32,CREAM,-1,0,true)
	button("back",Rect2(x+780,y+27,136,48),"Back")
	var controls=[["Drag / Shift-click","Select / add to squad"],["Right-click","Move, engage or harvest"],["Alt-drag / arrows","Pan battlefield"],["Wheel / B / H","Zoom, tactical view, home"],["1–9 / Shift + number","Recall / assign group"],["A / C / Q","Army, commando, ability"],["R / U / X","Repair, upgrade, stop"],["Space / Esc","Pause / cancel order"],["F / V / F11","Guide, hide HUD, fullscreen"],["M / G","Mute / change speed"]]
	for i in controls.size():
		var v=y+135+i*48
		type_at(controls[i][0],x+40,v,16,GOLD,199,0,true)
		type_at(controls[i][1],x+237,v,16,CREAM,269)
	mix_start=x+540
	mix_span=354
	for i in 3:
		var v=y+130+i*101
		var amount=root.audio.mix[i]
		type_at(["Music   /   "+root.audio.track_label.left(17),"Effects","Radio"][i],mix_start,v,17,CREAM)
		type_at(str(roundi(amount*100))+"%",mix_start+254,v,16,GOLD,100,RIGHT)
		zones.append([Rect2(mix_start-10,v+12,mix_span+20,42),"mix/"+str(i)])
		draw_line(Vector2(mix_start,v+33),Vector2(mix_start+mix_span,v+33),EDGE,5)
		draw_line(Vector2(mix_start,v+33),Vector2(mix_start+amount*mix_span,v+33),GOLD,5)
		draw_circle(Vector2(mix_start+amount*mix_span,v+33),10,CREAM)
	button("mute",Rect2(mix_start,y+438,354,52),"Enable sound" if root.audio.muted else "Mute sound")
	type_at("Drop WAV, MP3 or OGG tracks into the game.",mix_start,y+539,15,DIM)
	button("next",Rect2(mix_start,y+555,170,40),"Next track",false,14)
	button("default",Rect2(mix_start+184,y+555,170,40),"Restore score",false,14)
	button("license",Rect2(x+40,y+596,190,38),"Godot Engine license",false,14)

func license_page():
	backdrop()
	var o=(size-Vector2(1010,732))*.5
	box(Rect2(o,Vector2(1010,732)),DARK,EDGE)
	button("controls",Rect2(o+Vector2(820,26),Vector2(148,40)),"Back")
	type_at("Godot Engine",o.x+42,o.y+60,26,GOLD)
	draw_multiline_string(font,o+Vector2(42,114),Engine.get_license_text(),HORIZONTAL_ALIGNMENT_LEFT,925,16,-1,CREAM)

func manual():
	backdrop()
	var x=(size.x-1120)*.5
	var y=(size.y-725)*.5
	var h=root.guide_house
	box(Rect2(x,y,1120,725),Color("171519f8"),EDGE)
	type_at("Field guide",x+32,y+56,30,CREAM,-1,0,true)
	button("back",Rect2(x+952,y+23,136,45),"Back")
	for j in 3:
		button("manual/"+str(j),Rect2(x+32+j*355,y+92,344,45),["Foundations","Units & abilities","Sandworms"][j],root.guide==j)
	if root.guide==2:
		var area=Rect2(x+36,y+170,1048,393)
		draw_texture_rect(root.field.texture("maps/horizon.webp"),area,false)
		box(area,Color("22141755"))
		root.field.breach(self,area.get_center()+Vector2(0,89),root.reel-.25)
		type_at("The ring marks the strike. Move onto rock or leave the circle before the breach.",x+42,y+620,18,CREAM)
		type_at("A worm caller also puts friendly troops at risk.",x+42,y+658,17,GOLD)
		button("reel",Rect2(x+905,y+600,180,50),"Pause" if root.reel_running else "Resume")
		return
	for j in 4:
		button("read/"+str(j),Rect2(x+32+266*j,y+159,255,44),B.HOUSES[j],j==h,16,B.COLORS[j])
	var keys=[15 if h==3 else 0,1,2,3,5,4,16,17,23] if not root.guide else [7,6,8,18,19,20,22 if h==3 else 9,24]
	for j in keys.size():
		var k=keys[j]
		var s=catalog.roster[k]
		var r=Rect2(x+32+(j%3)*355,y+228+j/3*137,344,126)
		box(r,PANEL,EDGE)
		if s.pad and h!=3:
			var n=int(s.pad.n)
			var deck=Vector2.ONE*34*n
			draw_texture_rect_region(root.field.texture("art/deck%d.png"%h),Rect2(r.position+Vector2(65,63)-deck/2,deck),Rect2([0,0,192,576][n],0,n*192,n*192))
		var dim=Vector2.ONE*(s.pad.n*34 if s.pad else 98)
		root.field.portrait(self,h,k,Rect2(r.position+Vector2(65,63)-dim/2,dim))
		type_at(s.labels[h],r.position.x+132,r.position.y+48,19,CREAM,208,0,true)
		var desc=("%d × %d    %s"%[s.pad.n,s.pad.n,"Rock" if h==3 else "Concrete"]) if s.pad else ("%d HP     %d CR"%[s.health,s.cost])
		type_at(desc,r.position.x+132,r.position.y+77,16,B.COLORS[h])
	if root.guide==1:
		var settings_now=root.sim.opt if root.previous in ["match","pause"] and root.sim else root.options
		var o=catalog.officers[4 if h==3 and not settings_now.worms else h]
		type_at(o.name+"   /   "+o.skill+"    ·    "+o.hint,x+34,y+680,16,GOLD,1055)
	else:
		type_at("Every tile spans 48 world units. Keep approach lanes open for vehicles and infantry.",x+34,y+680,16,GOLD)

func radar(sim):
	var r=radar_box
	box(r,DARK,EDGE)
	if not sim.radar:
		type_at("RADAR OFFLINE",r.position.x,r.get_center().y,16,DIM,r.size.x,MID,true)
		return
	zones.append([r,"radar"])
	draw_texture_rect(root.field.texture("maps/%d-small.webp"%sim.opt.map),r,false)
	if sim.opt.fog and root.field.fog:
		draw_texture_rect(root.field.fog,r,false)
	var scale0=r.size/B.SIZE
	for o in sim.ore:
		if sim.known(o.pos):
			draw_circle(r.position+o.pos*scale0,3,Color("ff942c"))
	for u in sim.actors.values():
		if sim.can_see(u):
			var q=r.position+u.pos*scale0
			draw_circle(q,1.9 if u.mobile else 3.1,B.COLORS[sim.house(u.team)])
			if u.kind in [0,15]:
				draw_circle(q,4,Color.WHITE,false,1)
	var window=root.field.rect.size/root.field.zoom
	draw_rect(Rect2(r.position+(root.field.cam-window*.5)*scale0,window*scale0),Color.WHITE,false,1.4)
	draw_rect(r,EDGE,false,1)

func catalog_card(r,sim,k):
	var h=sim.opt.house
	var s=sim.roster[k]
	var key="buy/"+str(k)
	var hot=r.has_point(root.pointer)
	var jobs=sim.training.filter(func(j):return j.kind==k)
	var job=jobs.front() if jobs else (sim.site if sim.site and sim.site.kind==k else null)
	var locked=s.speed and (not sim.first(0,sim.producer(k)) or (k==20 and not sim.radar))
	var recall=k==24 and sim.first(0,24)!=null
	var price=str(int(s.cost))+" CR"
	zones.append([r,key])
	box(r,Color("3c3029") if hot else PANEL,GOLD if hot or job else EDGE)
	var y=r.position.y
	var x=r.position.x
	var dim=r.size
	var art_area=Rect2(x+4,y+4,dim.x-8,dim.y-48)
	root.field.portrait(self,h,k,art_area)
	type_at(s.labels[h],x+2,r.end.y-26,13,CREAM,dim.x-4,MID,true)
	if job:
		price="READY" if not job.left else "%ds"%ceili(job.left)
		if jobs.size()>1:
			price+="   ×%d"%jobs.size()
		box(Rect2(x,r.end.y-4,dim.x*(1-job.left/job.duration),4),GOLD)
	elif recall:
		price="LOCATE"
	elif locked:
		price="Radar" if k==20 and not sim.radar else sim.label(sim.producer(k))
	type_at(price,x+3,r.end.y-9,13,LIME if job or recall else (Color("ff9371") if locked or s.cost>sim.sides[0].bank else GOLD),dim.x-6,MID,true)

func hud():
	var sim=root.sim
	var field=root.field
	var o=sim.opt
	var u=root.units()
	var ink=B.COLORS[o.house]
	if root.drag=="box":
		var b=Rect2(root.start,root.pointer-root.start).abs()
		box(b,Color(ink,.17),CREAM)
	if root.clean:
		return
	var x=size.x-288
	box(Rect2(0,0,size.x,56),DARK)
	box(Rect2(x,56,288,size.y-56),Color("151519"))
	draw_line(Vector2(x,56),Vector2(x,size.y),EDGE,2)
	draw_line(Vector2(0,55),Vector2(size.x,55),EDGE,2)
	title_at("SUNRIFT",18,36,26,156)
	type_at(B.HOUSES[o.house].to_upper(),196,35,16,ink,159,0,true)
	type_at("%d / %d  CR"%[sim.sides[0].bank,sim.capacity],363,35,17,GOLD,203,0,true)
	type_at("POWER  %d / %d"%[sim.usage,sim.power],572,35,16,LIME if sim.online else Color.TOMATO,190,0,true)
	type_at(sim.maps[o.map].name,785,35,16,DIM,175)
	type_at("%02d:%02d"%[int(sim.elapsed)/60,int(sim.elapsed)%60],x-130,35,16,CREAM,105,RIGHT,true)
	button("speed",Rect2(x+13,10,54,36),str(root.speed)+"×",false,15)
	button("mute",Rect2(x+74,10,86,36),"Muted" if root.audio.muted else "Sound",false,14)
	button("pause",Rect2(x+167,10,108,36),"Pause   II",false,14)
	x+=14
	radar_box=Rect2(x,70,260,195)
	radar(sim)
	for i in 4:
		var col=B.COLORS[sim.house(i)]
		button("focus/"+str(i),Rect2(x+i*66,272,61,28),"Out" if not sim.sides[i].live else ("You" if not i else B.HOUSES[sim.house(i)].left(3)),false,13,col)
		draw_rect(Rect2(x+i*66,299,61,2),col if sim.sides[i].live else EDGE)
	for j in 4:
		button("category/"+str(j),Rect2(x+(j%2)*132,315+j/2*39,128,35),["Buildings","Defense","Infantry","Vehicles"][j],root.category==j,15,ink)
	var tab=B.TABS[root.category]
	var height=minf(151,(size.y-565)/3)
	for j in tab.size():
		var k=tab[j]
		if k==9 and o.house==3:
			k=22
		catalog_card(Rect2(x+(j%2)*132,400+(j/2)*(height+4),128,height),sim,k)
	var y=size.y-145
	var jobs=[]
	if sim.site:
		jobs.append(sim.label(sim.site.kind)+(" ready" if sim.site.left<=0 else "  %ds"%ceili(sim.site.left)))
	if sim.training:
		jobs.append("%d queued"%sim.training.size())
	type_at("   /   ".join(jobs) if jobs else "Production idle",x,y+11,14,GOLD if jobs else DIM,260,MID)
	for i in 3:
		var tool=["repair","upgrade","sell"][i]
		button(tool,Rect2(x+i*88,y+24,84,37),tool.capitalize(),root.mode==tool,14)
	button("hero",Rect2(x,y+69,77,52),sim.ability().name,false,15,ink)
	var seconds=maxi(0,ceili(sim.sides[0].ready-sim.elapsed))
	button("skill",Rect2(x+82,y+69,178,52),("Q    "+sim.ability().skill) if not seconds else "%d s   /   Charging"%seconds,root.mode=="cast",15,ink)
	for i in 4:
		button(["mapview","minus","home","plus"][i],Rect2(x-75,74+i*52,45,45),["Map","−","HQ","+"][i],field.tactical and i==0,15 if i%2==0 else 21)
	var w=526
	y=size.y-93
	box(Rect2(18,y,w,76),Color("151519f4"),EDGE)
	if u:
		var p=u.front()
		field.portrait(self,sim.house(p.team),p.kind,Rect2(23,y+4,78,66))
		type_at(sim.label(p.kind,p.team) if u.size()==1 else "%d units"%u.size(),110,y+31,16,CREAM,172,0,true)
		type_at(("%d / %d HP"%[p.hp,p.maximum]) if u.size()==1 else "Selection",110,y+55,14,ink)
	else:
		type_at("Army orders",35,y+31,17,CREAM,-1,0,true)
		type_at("A   Select combat units",35,y+55,14,DIM)
	for i in 4:
		var key=["army","move","attack","stop"][i]
		button(key,Rect2(280+i*64,y+14,61,48),key.capitalize(),root.mode==key,13)
	var note=root.banner if Time.get_ticks_msec()<root.notice_until else ""
	if not note and root.mode:
		note={"upgrade":"Upgrade    /    200 CR","sell":"Sell   /   Select a building","repair":"Repair   /   1 CR per 2 HP","cast":sim.ability().skill,"place":"Place on clear rock","attack":"Attack move","move":"Move"}.get(root.mode,"")+"    ·    Esc to cancel"
	if note:
		var width=minf(x-174,font.get_string_size(note,0,-1,16).x+54)
		var cx=field.rect.get_center().x
		box(Rect2(cx-width/2,74,width,43),Color("1a1111ed"),EDGE)
		type_at(note,cx-width/2+6,101,16,CREAM,width-12,MID)

func dialog():
	box(Rect2(Vector2.ZERO,size),Color("0b080cb5"))
	var x=size.x/2-232
	var y=size.y/2-265
	var done=root.panel=="result"
	box(Rect2(x,y,464,530),Color("19171afc"),EDGE)
	draw_line(Vector2(x,y),Vector2(x+464,y),GOLD,3)
	var won=root.sim.sides[0].live
	type_at(("Victory" if won else "Defeat") if done else "Battle paused",x,y+70,34,CREAM,464,MID,true)
	type_at(root.sim.maps[root.sim.opt.map].name+"    /    "+B.HOUSES[root.sim.opt.house],x,y+106,17,GOLD,464,MID)
	var opts=[["resume","Resume"],["guide","Field guide"],["settings","Controls & audio"],["restart","Restart battle"],["title","Main menu"]]
	if done:
		type_at("%d kills     /     %d spice delivered"%[root.sim.kills,root.sim.income],x,y+178,18,CREAM,464,MID)
		opts=[["restart","Play again"],["setup","New skirmish"],["title","Main menu"]]
		y+=120
	for i in opts.size():
		button(opts[i][0],Rect2(x+48,y+147+69*i,368,54),opts[i][1],i==0,18)

func _draw():
	if not root:
		return
	zones.clear()
	match root.panel:
		"title": title_page()
		"setup": setup_page()
		"guide": manual()
		"settings": settings()
		"license": license_page()
		"match": hud()
		"pause","result": dialog()
	mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND if hit(root.pointer) else (Control.CURSOR_CROSS if root.mode!="" and root.panel=="match" else Control.CURSOR_ARROW)

