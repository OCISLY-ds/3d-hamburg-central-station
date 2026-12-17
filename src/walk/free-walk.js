import {movement} from '../ui/motion.js'
import {t} from '../ui/language.js'
import {thumbstick} from '../ui/thumbstick.js'
import {hallAngle} from '../plans/wandelhalle-plan.js'
import {Vector3,MathUtils} from 'three'
import {paths} from '../model.js'
import {navigation} from './navigation.js'

const $=q=>document.querySelector(q)
const keys={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}
const directions={moe:-Math.PI/2,west:-Math.PI/2,city:-Math.PI/2,hall:-Math.PI/2+hallAngle,south:-Math.PI/2,tunnel:-Math.PI/2,split:-.16,fork:-1.85,
 uEast:1.44,uWest:-1.78,u3a:-1.75,u3b:-1.75,u1:-1.74,halleA:-Math.PI/2,p1:0,p3:0}
const levelNames=new Map([[8,'Street / concourse'],[2,'Ticket hall'],[.76,'Rail platform'],[.96,'S-Bahn'],[-11.2,'U2 / U4'],[-1.3,'U3'],[-2.2,'U1']])
export const streetViews={
 canopy:{title:'Canopy',x:110.4,z:-64.6,yaw:.78,pitch:.17},
 eastfront:{title:'S-Bahn entrance',x:97,z:-57,yaw:1.59,pitch:.105},
 eastlift:{title:'Glass lift',x:96,z:-40,yaw:1.56,pitch:.082},
 eastshops:{title:'Shopfronts',x:96,z:-21,yaw:1.54,pitch:.085},
 eastbays:{title:'Hall windows',x:95,z:1,yaw:1.51,pitch:.083},
 eastworks:{title:'South along Kirchenallee',x:88,z:17.5,yaw:1.25,pitch:.071},
 setaxi:{title:'Taxi approach',x:103,z:30,yaw:2.37,pitch:.254},
 seiron:{title:'Arcade',x:103,z:43,yaw:2.01,pitch:.16},
 setower:{title:'Octagonal tower',x:110,z:49.9,yaw:1.685,pitch:.195},
 seentry:{title:'U-Bahn approach',x:103.5,z:50.6,yaw:1.695,pitch:.145},
 secorner:{title:'Crossing',x:108,z:70,yaw:1.026,pitch:.21},
 sebikes:{title:'Bicycle stands',x:98,z:82,yaw:.71,pitch:.22},
 seflowers:{title:'Flower kiosk',x:88,z:88,yaw:.365,pitch:.202},
 sesouth:{title:'South passage',x:66,z:96,yaw:-.265,pitch:.208},
 wallEast:{title:'East wing',x:55,z:92.1,yaw:.06,pitch:.235},
 wallArch:{title:'Arch and skylight',x:41,z:91.9,yaw:.146,pitch:.238},
 wallGlass:{title:'Train shed',x:37,z:91.5,yaw:.515,pitch:.329},
 wallCentre:{title:'Steelwork',x:-17,z:86.5,yaw:-.365,pitch:.493},
 wallWest:{title:'West wing',x:-58.6,z:83.7,yaw:-.454,pitch:.264},
 westBend:{title:'Cycle crossing',x:-63.7,z:84.9,yaw:-.194,pitch:.222},
 westCornerView:{title:'Southwest corner',x:-73.2,z:82.85,yaw:-.571,pitch:.235},
 westClock:{title:'Small clock',x:-85,z:58.41,yaw:-1.517,pitch:.247},
 westArcade:{title:'Looking north',x:-82.3,z:46.8,yaw:-1.24,pitch:.178},
 westGlass:{title:'Glass vaults',x:-80.6,z:23.36,yaw:-1.575,pitch:.199},
 westCafe:{title:'Café terraces',x:-83.1,z:4.19,yaw:-1.55,pitch:.204},
 westBus:{title:'Bus stop',x:-82.48,z:-31.28,yaw:-2.098,pitch:.19},
 westDome:{title:'Copper dome',x:-83.77,z:-54.7,yaw:-1.294,pitch:.197},
 westGate:{title:'Wandelhalle',x:-87.65,z:-66.7,yaw:-1.312,pitch:.29},
 nwGate:{title:'West portal',x:-94.6,z:-84.4,yaw:-1.73,pitch:.375},
 nwStair:{title:'Hauptbahnhof Nord',x:-101.1,z:-90.5,yaw:-1.86,pitch:.316},
 nwArcade:{title:'Bicycle stands',x:-101.3,z:-106.9,yaw:-1.92,pitch:.291},
 nwCorner:{title:'Northwest corner',x:-83.3,z:-130.6,yaw:-2.34,pitch:.26},
 nwYard:{title:'Service yard',x:-71.8,z:-140.6,yaw:-2.58,pitch:.235},
 northFence:{title:'Looking east',x:-77.6,z:-135.3,yaw:-1.789,pitch:.12,fov:24.5},
 northGlass:{title:'Arched windows',x:-19.1,z:-131.2,yaw:-2.95,pitch:.56},
 northLantern:{title:'Roof lanterns',x:16.5,z:-132.3,yaw:2.17,pitch:.427},
 neYard:{title:'Looking west',x:58,z:-150,yaw:2.01,pitch:.157,fov:33},
 neGable:{title:'Service wing',x:52.1,z:-151,yaw:2.92,pitch:.244,fov:60},
 neClock:{title:'Clock tower',x:62.6,z:-153.2,yaw:3.076,pitch:.312,fov:59},
 neBikes:{title:'Bicycle stands',x:94,z:-150.1,yaw:2.014,pitch:.146,fov:42}
}
export function freeWalk(draw,motion,exit,resume){
 const feet=new Vector3(),eye=new Vector3(),spawn=$('#spawn'),keysDown=new Set(),touch=new Map()
 const pads=[...document.querySelectorAll('[data-move]')]
 const choices=$('#liftChoices'),sprint=$('#sprint')
 const stick=thumbstick($('#walkStick'),wake)
 sprint.onclick=()=>sprint.setAttribute('aria-pressed',sprint.getAttribute('aria-pressed')!=='true')
 const walking=movement(),taps=new Set()
 let active=false,nav,worksVisible,yaw,pitch,ride,cabin
 for(const [id,title] of Object.entries(paths.places))spawn.add(new Option(title,id))
 for(const [id,v] of Object.entries(streetViews))spawn.add(new Option((id.startsWith('ne')?'Hachmannplatz':id.startsWith('north')?'North side':id.startsWith('nw')?'Northwest':id.startsWith('west')?'Steintorwall':id.startsWith('wall')?'Steintordamm':id.startsWith('se')?'Southeast':'Kirchenallee')+' · '+v.title,id))
 function updateLift(){
   const here=ride?null:nav.cabin(feet.x,feet.y,feet.z)
   if(here===cabin)return
   cabin=here
   choices.replaceChildren()
   if(!cabin)return
   for(const level of cabin.levels){
     if(level===feet.y)continue
     const btn=document.createElement('button')
     btn.textContent=t('Lift')+' '+(level>feet.y?'↑ ':'↓ ')+t(levelNames.get(level))
     btn.onclick=()=>{
       feet.x=here.x;feet.z=here.z
       walking.reset();ride=level;updateLift();wake()
     }
     choices.append(btn)
   }
 }
 function pose(){
   eye.copy(feet);eye.y+=1.65
   const preset=streetViews[spawn.value]
   const zoom=preset?.fov?1-MathUtils.smoothstep(Math.hypot(feet.x-preset.x,feet.z-preset.z),.2,5):0
   return {eye,yaw,pitch,riding:ride!=null,fov:preset?.fov,zoom}
 }
 function look(x,y){
   yaw+=x;pitch=MathUtils.clamp(pitch+y,-1.42,1.42)
   motion.request()
 }
 function move(forward,right){
   const s=Math.sin(yaw),c=Math.cos(yaw)
   nav.move(feet,right*c-forward*s,-forward*c-right*s)
   updateLift()
 }
 function pressed(k){return Number(keysDown.has(k)||[...touch.values()].includes(k))}
 function tick(dt){
   dt=Math.min(.13,dt)
   if(ride!=null){
     const dist=ride-feet.y
     if(Math.abs(dist)<=dt*1.9){feet.y=ride;ride=null;updateLift()}
     else feet.y+=Math.sign(dist)*dt*1.9
   }else{
     if(dt>0)taps.clear()
     const forward=pressed('w')-pressed('s')+stick.forward,right=pressed('d')-pressed('a')+stick.right
     const sprinting=pressed('shift')||sprint.getAttribute('aria-pressed')==='true'
     const speed=(sprinting?8:2.4)/Math.max(1,Math.hypot(forward,right))
     const delta=walking.step(dt,right*speed,(pressed('q')-pressed('e'))*1.9,forward*speed)
     yaw+=delta.y
     if(delta.x||delta.z)move(delta.z,delta.x)
   }
   return ride!=null||walking.moving||stick.forward||stick.right||touch.size||[...keysDown].some(k=>k!=='shift')
 }
 function wake(){motion.animate(tick)}
 function release(){
   keysDown.clear();touch.clear();stick.reset();taps.clear();walking.reset()
   for(const pad of pads)pad.classList.remove('down')
 }
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',release)
 function nudge(k){
   if(ride!=null)return
   if(k==='q'||k==='e')look(k==='q'?.05:-.05,0)
   else if(k!=='shift'){
     move(k==='w'?.15:k==='s'?-.15:0,k==='d'?.15:k==='a'?-.15:0)
     motion.request()
   }
 }
 function key(e){
   if(!active)return
   if(e.key==='Escape'){exit();return}
   if(e.target===spawn||e.metaKey||e.ctrlKey||e.altKey)return
   const k=e.key.toLowerCase(),button=keys[k]||k
   if(!['w','a','s','d','q','e','shift'].includes(button))return
   e.preventDefault()
   // Keep the small keyboard nudge for taps shorter than a frame only.
   if(!keysDown.has(button)&&ride==null)taps.add(button)
   keysDown.add(button);wake()
 }
 window.addEventListener('keyup',e=>{
   const k=e.key.toLowerCase()
   const button=keys[k]||k
   if(taps.delete(button))nudge(button)
   keysDown.delete(button)
 })
 for(const pad of pads){
   pad.onpointerdown=e=>{
     e.preventDefault();pad.setPointerCapture(e.pointerId)
     pad.classList.add('down')
     if(ride==null)taps.add(pad.dataset.move)
     touch.set(e.pointerId,pad.dataset.move);wake()
   }
   pad.onlostpointercapture=e=>{
     touch.delete(e.pointerId);pad.classList.remove('down')
     if(taps.delete(pad.dataset.move))nudge(pad.dataset.move)
   }
   pad.oncontextmenu=e=>e.preventDefault()
   pad.onclick=e=>{
     if(e.detail===0)nudge(pad.dataset.move)
   }
 }
 function reset(){
   release();ride=null;cabin=null
   const id=spawn.value
   const preset=streetViews[id]
   if(preset)feet.set(preset.x,8,preset.z)
   else feet.fromArray(paths.nodes[id])
   yaw=directions[id]??Math.PI;pitch=-.11
   if(id==='hall')pitch=.07
   if(preset){yaw=preset.yaw;pitch=preset.pitch}
   if(id==='east'||id==='damm'){yaw=Math.PI/2;pitch=.1}
   // Leave enough distance to read the overhead board on arrival.
   if(id==='u3b')move(-5,0)
   if($('#resume').hidden)history.replaceState(null,'','#free/'+id)
   updateLift();draw()
 }
 spawn.onchange=()=>{spawn.blur();reset()}
 $('#respawn').onclick=reset
 $('#exitRoam').onclick=exit
 $('#resume').onclick=resume
 function start(world,id,current,leg){
   if(!nav||worksVisible!==world.eastWorks.visible){
     nav=navigation(world)
     worksVisible=world.eastWorks.visible
   }
   active=true
   $('#roam').hidden=false
   $('#resume').hidden=!current
   spawn.value=id
   if(!current){reset();return}
   feet.copy(current.position);feet.y-=1.65
   yaw=current.rotation.y;pitch=current.rotation.x
   if(leg.type==='lift'&&Math.abs(feet.y-leg.start.y)>.01&&Math.abs(feet.y-leg.end.y)>.01){
     ride=leg.end.y;wake()
   }else if(leg.type==='lift')feet.y=Math.abs(feet.y-leg.start.y)<.01?leg.start.y:leg.end.y
   else if(!leg.direction.y)feet.y=leg.start.y
   updateLift();draw()
 }
 function stop(){
   sprint.setAttribute('aria-pressed',false)
   release();active=false;ride=cabin=null
   motion.stop(tick)
   choices.replaceChildren()
   $('#roam').hidden=true
 }
 function scroll(delta){
   if(ride!=null)return
   move(MathUtils.clamp(delta*.012,-2,2),0);motion.request()
 }
 return {get active(){return active},start,stop,key,pose,scroll,look}
}
