"""Storm Front pictures: python3 tools/storm-front-art.py "<folder of Captain Russell's originals>" storm-front/art
Crops each photo to 16:9 (800 x 450 webp), and puts emblems on navy.
Seats, upgrades and items are drawn icons now (tools/storm-front-icons.py; Captain Russell, 13 Dec 2026: no career field badges).
The originals stay outside the repo (project files storm-front/graphics/)."""
import io
from PIL import Image, ImageCms, ImageDraw
import os, sys, collections
S=sys.argv[1].rstrip('/')+'/'; OUT=sys.argv[2].rstrip('/')+'/'
NAVY=(20,24,36)
Image.MAX_IMAGE_PIXELS=None  # the Main Base photo is 50 megapixels, his own file
photo = {  # key: (file, focus x, focus y) cover crop to 16:9
 'f22':('F-22 Raptor.jpg',.5,.5),'j20':('J-20.jpg',.5,.5),'f35':('F-35.jpg',.5,.5),'j35':('J-35A.avif',.5,.45),
 'b2':('B-2 Spirit.jpg',.5,.45),'h6k':('H-6K.jpg',.5,.5),'kc46':('KC-46 Boom Out.jpg',.5,.5),'yy20':('YY-20 Drogues.jpg',.5,.5),
 'c17':('C-17 Globemaster.jpg',.5,.35),'y20':('Y-20 In Flight.jpg',.5,.5),'e3':('E-3 Sentry.jpg',.5,.5),'kj500':('KJ-500.jpg',.5,.45),
 'rq4':('RQ-4.jpg',.5,.5),'wz7':('WZ-7 Soaring Dragon.webp',.6,.5),'patriot':('Patriot Battery Launcher.jpg',.55,.5),
 'hq9':('HQ-9 Launcher.jpg',.5,.6),'kh11':('HK-11.png',.5,.5),'yaogan':('Yaogan.jpg',.5,.5),'cca':('YFQ-42A.jpg',.5,.5),
 'df26':('DF-26 Launcher.jpg',.5,.55),'garrison-usa':('Island Garrison (USA).jpg',.5,.4),'garrison-china':('Island Garrison (China).jpg',.5,.5),
 'jassm':('JASSM.jpg',.5,.5),'cj20':('CJ-20.jpg',.5,.5),
 'patriot-radar':('Patriot Battery Radar.webp',.5,.5),'hq9-radar':('HQ-9 Radar.jpg',.5,.4),
 'b-shelters':('Hardened Shelters.jpg',.5,.5),'b-maint':('Maintenance Hanger.jpg',.5,.5),
 'b-fuelfarm':('Fueld Farm Bladders.jpg',.5,.5),'b-munitions':('Munitions Storage.jpg',.5,.5),'b-radar':('Radar Site.jpg',.5,.5),
 'b-sqops':('Squadron Operations.jpg',.5,.6),'b-isr':('ISR Ops Center.jpg',.5,.45),'b-amh':('C-17 in hanger Air Mobility Hanger.webp',.5,.5),
'b-ces':('Civil Engineering Squadron.avif',.5,.5),'b-wsa':('Weapons Storage Igloos.jpg',.6,.55),
'u-pods':('Sniper Pod under Jet.avif',.5,.4),'u-boom':('Tanker Boom Upgrade.jpg',.5,.55),
 'u-abm':('ABM Console.jpg',.5,.3),'u-sigint':('Signals Intelligence.avif',.5,.5),'u-lraam':('Long range air to air AIM-120.jpg',.5,.5),'u-lift':('C-5 Loaded Strategic Airlift.jpg',.5,.6),
 'u-farp':('Forward Fueling Points.jpg',.5,.5),'it-resupply':('Ammo Trailers.avif',.5,.55),'u-agile':('Agile Logistics.webp',.5,.5),
 'u-rrr':('USA Runway Repair.jpg',.5,.6),'u-erint':('Patriot Launch.jpg',.5,.4),
'it-surge':('Surge Sortie.jpg',.5,.5),
 'b-hangar':('Underground Hanger.webp',.5,.5),'b-ace':('ACE Strip.jpeg',.5,.55),
 'i-typhoon':('Typhoon.webp',.5,.45),'i-crater':('Runway Cratered.jpg',.5,.6),'i-tanker':('Tanker Grounded.jpg',.5,.5),
 'i-gps':('GPS Jamming.jpg',.5,.5),'i-comms':('Cyber Attack.jpg',.5,.4),'i-windfall-usa':('Intel Windfall USA.jpg',.5,.5),
 'i-windfall-china':('Intel Windfall China.jpg',.5,.5),'i-roe':('ROE Change.jpg',.5,.5),'i-shipping':('Civilian Shipping.jpg',.5,.5),
 'i-reinforce':('Reinforcements.jpg',.5,.5),'i-satout':('Satellite Outage.webp',.5,.5),'i-fuel':('Fuel Shortage.jpg',.5,.5),
 'packet-cover':('Packet Cover.webp',.5,.5),'packet-cover-2':('Packet Cover Option #2.jpg',.5,.5),
 # Captain Russell, 18 Dec 2026: photos in place of drawn icons (main effort, two upgrades, the cyber pair, brief tiles)
 'u-mags':('Munitions Bunker.jpg',.5,.5),
 'f-air':('Air to Air Missile.jpg',.5,.5),'f-strike':('B-2 Carpet Bomb Drop.jpg',.5,.3),'f-isr':('Intel Analyst Screen.png',.5,.5),
 'f-logistics':('Pallets onto C-17.jpg',.5,.45),
 # Captain Russell, 20 Dec 2026: Afterburners and Research replaced the Air superiority and Strike main efforts
 'f-show':('USA Elephant walk Victory Points.jpg',.5,.75),'f-show-china':('China show of Force Victory Points.webp',.55,.45),
 'f-burn-china':('chinese J-20 afterburner.jpg',.5,.45),'f-research-china':('Chinese Research.avif',.5,.45),
 'f-isr-china':('Chinese Intelligence.jpg',.5,.4),'f-logistics-china':('chinese supply main effort.jpg',.5,.5),
 'f-burn':('Afterburner.jpg',.45,.5),'f-research':('Research Lab.jpg',.45,.45),
 # Captain Russell, 20 Dec 2026: photos for the new inject cards
 'i-quake':('Earthquake.webp',.5,.55),'i-ash':('Volcanic Ash.jpg',.5,.45),'i-solar':('Solar Storm.jpg',.35,.5),
 'i-fishing':('Fishing Fleet.webp',.5,.6),'i-seafog':('Sea Fog.jpg',.5,.55),'i-monsoon':('Monsoon.jpg',.5,.5),'i-wave':('Giant Wave.jpg',.4,.5),
 'i-evac':('Civilian Evacuation.jpg',.5,.6),'i-debris':('Space Debris.jpg',.5,.45),'i-depotfire':('Fuel Depot Fire.png',.55,.4),'i-cache':('Military Supply Cache.jpg',.6,.45),
 # Captain Russell, 21 Dec 2026: target designation (a targeting pod) and a clean decoy photo; his USA flag is cut to 90 x 60 like China's
 'a-mark':('Targeting Pod.webp',.5,.5),'it-decoy':('Decoy Aircraft.webp',.5,.55),
 # Captain Russell, 24 Dec 2026: China's own photos where both sides shared a US one (the crops leave out the decoy ad's
 # banners and the engineers photo's watermark)
 'b-sqops-china':('China Squadron Ops.jpg',.5,.58),'b-amh-china':('Y-20 Hangar.jpg',.5,.5),'b-isr-china':('China ISR Ops Center.jpg',.5,.5),
 'b-ces-china':('China Civil Engineering.jpg',.5,.43),'u-boom-china':('YY-20 Boom Upgrade.png',.5,.5),'u-erint-china':('HQ-9 Launch.jpeg',.5,.459),
 'u-lift-china':('China Y-20 Airlift (CC0, King Rodriguez).jpg',.5,.33),
 'u-farp-china':('China J-10 Ground Refueling.jpg',.12,.5),'u-pods-china':('China Targeting Pod (CC BY-SA 4.0, Benlisquare).jpg',.5,.305),
 'u-lraam-china':('PL-15 missile.jpg',.5,.5),'it-decoy-china':('China Jet Decoy.jpg',.5,.47),
 # Captain Russell, 27 Dec 2026: the base building game's new buildings
 'b-depot':('Supply Depot USA.jpg',.5,.5),'b-depot-china':('Supply Depot China.jpg',.5,.2),
 'tal-garrange':('Longer-Range Garrisons.webp',.5,.45),
 'tal-pointdef':('Point Defense.png',.5,.45),
 'b-adsite':('Air Defense Site USA 2.avif',.5,.35),'b-adsite-china':('Air Defense Site China.jpg',.5,.5),
 'b-datalink':('Data-Link USA.avif',.5,.5),'b-datalink-china':('Data-Link China 4.jpg',.5,.75),
 'redhorse':('Red Horse USA.jpg',.5,.42),'cneng':('China Engineers.jpg',.5,.44),
 'u-rrr-china':('China Runway Repair.webp',.5,1),
 # Captain Russell, 24 Dec 2026: his photos in place of the 3D renders (bases, SAM postures, loadouts, fighter tasks,
 # Mass production, perks). The camouflage net photos are swapped: the one sent for the USA shows Chinese soldiers.
 'base-main-usa':('Main Base USA.jpg',.5,.5),'base-main-china':('Main Base China.jpg',.6,0),
 # Captain Russell, 27 Dec 2026: an island fort for each side, everywhere an Outpost shows (the China crop leaves out the watermark)
 'base-op-usa':('Outpost USA 2.jpg',.5,.6083),'base-op-china':('Outpost China 2.jpg',.5,.5),
 'sam-sensors':('Enhanced Sensors USA.webp',.5,.45),'sam-sensors-china':('Enhanced Sensors China.jpg',.5,.5),
 'sam-stealth':('SAM Stealth China.webp',.5,1),'sam-stealth-china':('SAM Stealth USA.jpg',.5,.5),
 'sam-rapid':('Hit and Run USA.webp',.5,.5),'sam-rapid-china':('Hit and Run China.webp',.5,.5),
 'lo-aa':('Air to Air USA.webp',.5,.5),'lo-aa-china':('Air to Air China.webp',.5,.55),
 'lo-strike':('Loadout Strike.jpg',.5,0),'lo-sead':('SEAD USA.jpg',.5,.5),'lo-sead-china':('SEAD China.jpg',.5,.46),
 'task-hunt':('Hunt Both.jpg',.5,.5),  # task-sweep is drawn to match Hunt: tools/art-src/storm-front-sweep.svg, rendered at 800 x 450
 't-mass':('Mass Production China.webp',.5,.5),
 'perk-cyber-usa':('United States Cyber Command.webp',1,.5),
 # Captain Russell, 25 Dec 2026: one photo, the whole scene on the perk and the boat alone on the unit
 'perk-fleet-china':('China Fishing Boat.webp',.5,.5),'boat':('China Fishing Boat.webp',.5,.5),
 'coa-hop':('COA Island Hop.jpg',.5,.35),'coa-sweep':('COA Sweep.webp',.5,.8),'coa-base':('COA Strike.jpg',.5,.5),
 'coa-turtle':('COA Turtle.jpg',.5,.5),'coa-feint':('COA Feint.webp',.5,.35),
 # Captain Russell, 25 Dec 2026: the talent trees' own photos (the Swarm crop leaves out the photographer's marks)
 'tal-swing':('Swing Role F-35A.jpeg',.5,.5),'tal-cruise':('Supercruise F-22.jpg',.5,.5),'tal-firstlook':('First Look F-22.webp',.5,.5),
 'tal-massprod':('Mass Production J-20 2.jpg',.5,.5),'tal-swarm':('Swarm J-20.jpeg',.5,.5),'tal-warres':('War Reserves PLA Fuel Trucks.jpg',.5,.72),
 'tal-reserve':('Reserve Force J-35A.jpg',.5,.5),'tal-layered':('Layered Defense HQ-9B.jpg',.5,.5),
 'tal-relaunch':('Rapid Relaunch Launch.webp',.5,.5),
 'tal-tel':('Rapid Relaunch Launchers.jpg',.5,.5),'tal-heavy':('Heavier Loads H-6K.jpg',.5,.5),'tal-sattgt':('Satellite Targeting.jpg',.5,.52),
 # Captain Russell, 25 Dec 2026: the last five inject cards, by side where he sent both (the China crops leave out the watermarks)
 'i-tailwind':('Jet Stream Tailwinds.jpg',.5,.45),'i-spotlight':('World Spotlight.jpg',.5,.4),
 'i-shortage':('Fuel Truck USA.jpg',.5,.6),'i-shortage-china':('Fuel Truck China.webp',.5,.75),
 'i-funding':('Emergency Funds USA.jpg',.5,.35),'i-funding-china':('Emergency Funds China.jpg',.5,.6),
 'i-allies':('Allied Reinforcements USA.jpg',.5,.6),'i-allies-china':('Allied Reinforcements China.jpg',.5,.6),
 # Captain Russell, 27 Dec 2026: ten islands for the cards on Mission analysis
 'isl-1':('Island 1.jpg',.5,.5),'isl-2':('Island 2.jpg',.5,.35),'isl-3':('Island 3.jpg',.5,.6),'isl-4':('Island 4.webp',.5,.45),
 'isl-5':('Island 5.jpg',.5,.49),'isl-6':('Island 6.jpg',.5,.5),'isl-7':('Island 7.jpg',.5,.4),'isl-8':('Island 8.jpg',.5,.54),
 'isl-9':('Island 9.jpg',.5,.6),'isl-10':('Island 10.webp',.5,.6),
 'br-coa':('Military Planning Cell COA.jpg',.5,.5),'br-debrief':('Military Debrief.jpg',.5,.5),'br-coa-china':('China Planning Sand Table.jpg',.5,.45),'br-debrief-china':('China Debrief.jpg',.5,1),'br-command':('Briefing Commander.webp',.6,.4),
}
emblem = {'u-constellation':'GPS in Orbit.jpg','i-defector':'Defector.jpg'}
W,H=800,450
# cut (left, top, right, bottom, 0 to 1) before the 16:9 crop: a thin line down the edges, or a watermark at the foot
CUT={'base-op-china':(.1516,.053,.9229,.8242),'i-shortage-china':(0,0,1,.95),'i-allies-china':(0,0,1,.87),'br-debrief-china':(0,.01,1,.895),'tal-cruise':(0,.137,1,.816),'tal-massprod':(0,.135,1,.865),
     'task-hunt':(0,0,1,.985),'base-main-china':(.35,.08,1,.73),'sam-stealth':(0,0,1,.93),'sam-stealth-china':(0,.165,.748,.73),'sam-rapid-china':(.005,.005,.995,.995),
     'lo-sead-china':(0,0,.885,1),'u-rrr-china':(.17,.12,.985,.93),'u-boom-china':(.005,.005,.995,.995),'b-amh-china':(.005,.005,.995,.995)}
# where the aircraft sits in its photo (left, top, right, bottom, 0 to 1): the crop centers on it and it fills about
# 90% of the picture, like the J-20 (Captain Russell, 24 Dec 2026); a fifth number sets another share
BOX={'tal-swing':(.112,.302,.9,.82),'tal-firstlook':(.087,.01,.9,.99,1),'tal-swarm':(.462,.475,.93,.87),'tal-reserve':(.05,.205,.94,.75),'tal-heavy':(.04,.01,.96,.98,.98),
 'b2':(.071,.418,.826,.697),'c17':(.133,.026,.92,.73,.93),'cca':(.095,.16,.848,.53),'e3':(.074,.098,.937,.873),
 'f22':(.063,.054,.97,.832),'f35':(.14,.37,.886,.642),'h6k':(.038,.285,.97,.693),'kc46':(.04,.158,.822,.745),
 'lo-sead':(.32,.225,1,.615),'boat':(.22,.28,.9,.79,.97),'kj500':(.034,.2,.962,.743),'rq4':(.216,.288,.851,.691),'wz7':(.11,.51,.608,.782),'y20':(.017,.2,.985,.86)}
def frame(im,b):
    fill=b[4] if len(b)>4 else .9; w,h=im.size; l,t,r,d=b[0]*w,b[1]*h,b[2]*w,b[3]*h
    cw=min(max((r-l)/fill,(d-t)/fill*W/H),w,h*W/H); ch=cw*H/W
    x=min(max((l+r-cw)/2,0),w-cw); y=min(max((t+d-ch)/2,0),h-ch)
    return im.crop((int(x),int(y),int(x+cw),int(y+ch))).resize((W,H),Image.LANCZOS)
def inset(im,k):
    l,t,r,b=CUT.get(k,(0,0,1,1)); return im.crop((int(l*im.width),int(t*im.height),int(r*im.width),int(b*im.height)))
# a portrait photo of an aircraft in open sky: the sky runs on past its sides, so the whole aircraft fits
PAD=set()
WHOLE={'task-hunt','perk-cyber-usa'}  # shown whole, black at its sides
def whole(im):
    s=min(W/im.width,H/im.height); im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
    bg=Image.new('RGB',(W,H)); bg.paste(im,((W-im.width)//2,(H-im.height)//2)); return bg
def widen(im):
    w,h=im.size; W2=round(h*16/9); x=(W2-w)//2; e=max(4,w//30)
    bg=Image.new('RGB',(W2,h))
    for i in (0,1):
        c=im.crop((0,0,e,h) if not i else (w-e,0,w,h)).resize((1,h),Image.BOX).resize((W2-x-w if i else x,h))
        bg.paste(c,(x+w if i else 0,0))
    m=Image.new('L',(w,1),255); m.putdata([min(255,int(255*min(j,w-1-j)/e/2)) for j in range(w)])
    under=Image.new('RGB',(w,h)); L=im.crop((0,0,e,h)).resize((1,h),Image.BOX); R=im.crop((w-e,0,w,h)).resize((1,h),Image.BOX)
    under.paste(L.resize((w//2,h)),(0,0)); under.paste(R.resize((w-w//2,h)),(w//2,0))
    bg.paste(Image.composite(im,under,m.resize((w,h))),(x,0)); return bg
# a portrait photo over hills and water: its clear edges (left, right, in shares of the width) stretch sideways
STRETCH={'tal-cruise':(.075,.18)}
def stretch(im,e):
    w,h=im.size; W2=round(h*16/9); l,r=round(e[0]*w),round(e[1]*w); mid=w-l-r; add=(W2-w)//2; bg=Image.new('RGB',(W2,h))
    bg.paste(im.crop((0,0,l,h)).resize((l+add,h),Image.BICUBIC),(0,0)); bg.paste(im.crop((l,0,w-r,h)),(l+add,0))
    bg.paste(im.crop((w-r,0,w,h)).resize((W2-l-add-mid,h),Image.BICUBIC),(l+add+mid,0)); return bg
def cover(im,fx,fy):
    r=W/H; w,h=im.size
    if w/h>r: nw=int(h*r); x=int(min(max(fx*w-nw/2,0),w-nw)); im=im.crop((x,0,x+nw,h))
    else: nh=int(w/r); y=int(min(max(fy*h-nh/2,0),h-nh)); im=im.crop((0,y,w,y+nh))
    return im.resize((W,H),Image.LANCZOS)
def cutwhite(im, thr=235):
    im=im.convert('RGBA'); px=im.load(); w,h=im.size
    seen=set(); q=collections.deque([(0,0),(w-1,0),(0,h-1),(w-1,h-1)])
    while q:
        x,y=q.popleft()
        if (x,y) in seen or not(0<=x<w and 0<=y<h): continue
        seen.add((x,y)); r,g,b,a=px[x,y]
        if a==0 or (r>thr and g>thr and b>thr):
            px[x,y]=(0,0,0,0); q.extend([(x+1,y),(x-1,y),(x,y+1),(x,y-1)])
    return im.crop(im.getbbox())
def srgb(im):  # a photo saved in another color space (Adobe RGB) looks washed out on the web without this
    p=im.info.get('icc_profile')
    if p and im.mode=='RGB': return ImageCms.profileToProfile(im,ImageCms.ImageCmsProfile(io.BytesIO(p)),ImageCms.createProfile('sRGB'))
    return im.convert('RGB')
ONLY=set(sys.argv[3:])  # names after the folders redo only those
for k,(f,fx,fy) in photo.items():
    if ONLY and k not in ONLY: continue
    im=srgb(Image.open(S+f))
    (whole(inset(im,k)) if k in WHOLE else frame(im,BOX[k]) if k in BOX else cover(stretch(inset(im,k),STRETCH[k]) if k in STRETCH else widen(inset(im,k)) if k in PAD else inset(im,k),fx,fy)).save(OUT+k+'.webp',quality=72,method=6)
if ONLY: sys.exit()
for k,f in emblem.items():
    im=Image.open(S+f).convert('RGBA')
    if k=='i-defector': im=cutwhite(im.convert('RGB'))
    bg=Image.new("RGB",(W,H),(0,0,0) if k=='u-constellation' else NAVY); pad=0 if k=='u-constellation' else 60; sc=min((W-pad)/im.width,(H-pad)/im.height); im=im.resize((int(im.width*sc),int(im.height*sc)),Image.LANCZOS)
    if k=='i-defector':  # silhouette is black: draw it in light grey on navy
        a=im.split()[3]; im=Image.new('RGBA',im.size,(200,206,220,255)); im.putalpha(a)
    bg.paste(im,((W-im.width)//2,(H-im.height)//2),im); bg.save(OUT+k+'.webp',quality=75,method=6)
# both flags are 3:2 and sharp enough to head the Victory Points card
for k,f in (('usa','USA Flag.webp'),('china','Chinese Flag.webp')):
    im=Image.open(S+f).convert('RGB'); fw,fh=im.size
    im.crop((0,0,min(int(fh*1.5),fw),fh)).resize((720,480),Image.LANCZOS).save(OUT+'flag-'+k+'.webp',quality=85,method=6)
print(len(os.listdir(OUT)))
