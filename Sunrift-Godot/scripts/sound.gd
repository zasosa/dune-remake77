extends Node
## A single voice channel keeps subsequent phrases from leaking into orders.
var mix=[.23,.58,.86]
var muted=false
var music=AudioStreamPlayer.new()
var radio=AudioStreamPlayer.new()
var wind=AudioStreamPlayer.new()
var motor=AudioStreamPlayer.new()
var playlist=[]
var track=0
var track_label="Dust Meridian"
var phrase=-1
var until=0.0
var sounds=[]
var clips={}
var phrases=JSON.parse_string(FileAccess.get_file_as_string("res://data/phrases.json"))
var next_effect={}
var listener=Vector2.ZERO

func _ready():
	add_child(music)
	add_child(radio)
	for n in 12:
		var voice=AudioStreamPlayer.new()
		add_child(voice)
		sounds.append(voice)
	music.stream=stream("score")
	music.finished.connect(next_track)
	for pair in [[wind,"wind"],[motor,"engine"]]:
		var bed=pair[0]
		add_child(bed)
		bed.stream=stream(pair[1])
		bed.volume_db=-80
		bed.finished.connect(bed.play)
	get_window().files_dropped.connect(drop_tracks)
	refresh()

func stream(key):
	if not clips.has(key):
		clips[key]=load("res://fx/"+key+".wav")
	return clips[key]

func refresh():
	AudioServer.set_bus_mute(0,muted)
	music.volume_db=linear_to_db(maxf(.0001,mix[0]))
	radio.volume_db=linear_to_db(maxf(.0001,mix[2]))
	if muted:
		radio.stop()

func start():
	if not music.playing:
		music.play()

func say(h,id):
	if id<0 or muted or mix[2]==0:
		return
	if id in [1,2,3]:
		play(["","ui_select_","order_move_","order_attack_"][id]+["sunrift","harkonnen","ordos","fremen"][h])
	if radio.playing and id<13 and (phrase==id or phrase in [9,12] or id in [1,6]):
		return
	phrase=id
	var clip=phrases[h][id]
	radio.stop()
	radio.stream=stream("voice-"+str(h))
	radio.pitch_scale=[1.04,1.13,1.02,1.0][h]
	radio.play(clip[0])
	until=Time.get_ticks_msec()+clip[1]*1000/radio.pitch_scale

func _process(_dt):
	if radio.playing and Time.get_ticks_msec()>=until:
		radio.stop()

func play(key,where=Vector2.ZERO):
	if muted or mix[1]==0 or next_effect.get(key,0)>Time.get_ticks_msec():
		return
	var gain=1.0 if where==Vector2.ZERO else clampf(1.2-listener.distance_to(where)/850,0,1)
	if gain<=0:
		return
	next_effect[key]=Time.get_ticks_msec()+(1700 if key.contains("rumble") else 78)
	for player in sounds:
		if not player.playing:
			player.stream=stream(key)
			player.volume_db=linear_to_db(gain*mix[1]*(.28 if key in ["tank","burst","switch"] else (.15 if key.begins_with("order_") or key.begins_with("ui_") else .56)))
			player.pitch_scale=randf_range(.97,1.04)
			player.play()
			break

func drop_tracks(paths):
	var queue=[]
	for path in paths:
		if path.get_extension().to_lower() in ["wav","mp3","ogg"]:
			queue.append(path)
	if queue:
		playlist=queue
		track=-1
		next_track()

func next_track():
	for i in playlist.size():
		track=(track+1)%playlist.size()
		var path=playlist[track]
		var next
		match path.get_extension().to_lower():
			"wav": next=AudioStreamWAV.load_from_file(path)
			"mp3": next=AudioStreamMP3.load_from_file(path)
			"ogg": next=AudioStreamOggVorbis.load_from_file(path)
		if next:
			track_label=path.get_file().get_basename()
			music.stream=next
			music.play()
			return
	reset_track()

func reset_track():
	playlist.clear()
	track_label="Dust Meridian"
	music.stream=stream("score")
	music.play()

func ambience(b,field,live,dt):
	var gain=0.
	var rpm=.72
	if live and not muted:
		for p in b.actors.values():
			if not p.mobile or p.foot or not b.can_see(p):
				continue
			var run=b.elapsed-p.walk<.2
			var near=clampf(1-(p.pos-listener).length()*field.zoom/610.,0,1)
			var strength=near*((.25 if run else .095) if p.kind==8 else (.117 if run else 0.))
			if strength>gain:
				gain=strength
				rpm=(1.0 if run else .69)*(.83 if p.kind==8 else (1.42 if p.kind==7 else (1.83 if p.air else 1.0)))
	motor.pitch_scale=lerpf(motor.pitch_scale,rpm,1-exp(-dt*4))
	for bed in [motor,wind]:
		if live and not bed.playing:
			bed.play()
		var level=mix[1]*((gain if bed==motor else .065) if live and not muted else 0.0)
		bed.volume_db=linear_to_db(maxf(.0001,lerpf(db_to_linear(bed.volume_db),level,1-exp(-dt*5))))


func silence():
	for player in get_children():
		player.stop()
		player.stream=null

