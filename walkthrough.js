import {t,place,language} from './language.js'
import {hallAngle} from './wandelhalle-plan.js'
import {loadFrontages} from './frontages.js'
import * as T from 'three'
import {freeWalk} from './free-walk.js'
import {walkWorld} from './walk-world.js'
import {journey} from './journey.js'
import {paths} from './model.js'

const $=q=>document.querySelector(q)
const transport={ramp:'Ramp',stairs:'Stairs',fixed:'Stairs',lift:'Lift',escalator:'Escalator'}
function location(l){
 const {x,z,y}=l.start
 if(l.type==='outside')return 'Street · approximate'
 if(y===8)return z+x*Math.tan(hallAngle)<-75?'Wandelhalle':z<0?'Nordsteg':'Südsteg'
 if(y===4.48)return z>0?'Mö-Passage':'Hbf Nord · Spitalerstraße'
 if(y===2)return z<0?'Hbf Nord · East hall':'Hbf Süd · Ticket hall'
 if(y===-7)return x<0?'Hbf Nord · Halle A':'Hbf Nord · Interchange'
 if(y===-3.6)return 'S-Bahn · South tunnel'
 if(y===-11.2)return 'Hbf Nord · U2 / U4'
 if(y===-1.3)return 'Hbf Süd · U3'
 if(y===-2.2)return 'Hbf Süd · U1'
 if(y===.96)return x>57?'S-Bahn · Gleis 1 / 2':'S-Bahn · Gleis 3 / 4'
 return paths.places[l.a]||paths.places[l.b]||'Platform'
}
function label(l){
 return t(transport[l.type])+' '+t(l.direction.y>0?'up':'down')
}
function guide(path){
 // Ground ribbon in short pieces so it never draws the entire station through a wall.
 const n=Math.ceil(path.length*5)
 const pos=[],indices=[],uv=[]
 for(let i=0;i<=n;i++){
   const d=i*path.length/n,p=path.point(d)
   const tangent=path.point(d+.1).sub(path.point(d-.1))
   const normal=new T.Vector3(-tangent.z,0,tangent.x).normalize()
   if(path.segment(d).type==='lift')normal.setScalar(0)
   for(const s of [-1,1])pos.push(p.x+s*.14*normal.x,p.y+.18,p.z+s*.14*normal.z)
   uv.push(0,d/3,1,d/3)
   const j=i*2
   if(i<n)indices.push(j,j+1,j+2,j+1,j+3,j+2)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setIndex(indices)
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const canvas=document.createElement('canvas')
 canvas.width=64;canvas.height=512
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#1465ff';ctx.fillRect(0,0,64,512)
 ctx.strokeStyle='white';ctx.lineWidth=10
 ctx.beginPath();ctx.moveTo(7,270);ctx.lineTo(32,240);ctx.lineTo(57,270);ctx.stroke()
 const map=new T.CanvasTexture(canvas)
 map.wrapT=T.RepeatWrapping
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false,fog:false}))
 mesh.frustumCulled=false
 return mesh
}
export function walkthrough(renderer,exit){
 const camera=new T.PerspectiveCamera(67,1,.045,600)
 const canvas=renderer.domElement,slider=$('#distance'),play=$('#play')
 let world,path,ribbon,playing=false,frame=0,last=0,d=0,yaw=0,pitch=0,drag
 const free=freeWalk(draw,exit,()=>{
   free.stop();drag=null
   ribbon.visible=true
   $('#journey').hidden=false
   $('#walkNow').focus()
   draw()
 })
 // Give the loader a paint before building the walk scene and compiling shaders.
 let pending=0
 function enter(begin){
   const loading=$('#loading')
   if(world||!loading.hidden&&!pending)return begin()
   loading.hidden=false
   cancelAnimationFrame(pending)
   pending=requestAnimationFrame(()=>{
     pending=requestAnimationFrame(()=>{
       pending=0
       try{begin()}finally{loading.hidden=true}
     })
   })
 }
 function ensureWorld(){
   if(world)return
   world=walkWorld()
   showWorks($('#works').checked)
   loadFrontages().then(mesh=>{
     world.scene.add(mesh)
     world.frontages=mesh
     draw()
   }).catch(error=>console.warn('Street backdrop unavailable',error))
 }
 function explore(id){
   pause();drag=null
   ensureWorld()
   document.body.classList.add('walking')
   $('#journey').hidden=true
   if(ribbon)ribbon.visible=false
   free.start(world,id,path?camera:null,path?.segment(d))
 }
 $('#breakAway').onclick=()=>explore(path.ids[0])
 const glass=new T.Color(0x263344),sky=new T.Color(0xffd5b6)
 function draw(){
   if(!path&&!free.active)return
   const leg=path?.segment(d),pose=free.active?free.pose():path.pose(d)
   camera.position.copy(pose.eye)
   camera.rotation.set(T.MathUtils.clamp(pose.pitch+(free.active?0:pitch),-1.42,1.42),pose.yaw+(free.active?0:yaw),0,'YXZ')
   camera.aspect=innerWidth/innerHeight
   // Tighter street perspective from the car park. Blend back to the
   // wider interior view along the approach.
   const carPark=T.MathUtils.smoothstep(pose.eye.x,78,89)*T.MathUtils.smoothstep(pose.eye.y,7,9)*
     T.MathUtils.smoothstep(pose.eye.z,-74,-61)*(1-T.MathUtils.smoothstep(pose.eye.z,19,30))
   const corner=T.MathUtils.smoothstep(pose.eye.x,51,70)*T.MathUtils.smoothstep(pose.eye.z,20,30)*
     (1-T.MathUtils.smoothstep(pose.eye.z,97,111))*T.MathUtils.smoothstep(pose.eye.y,7,9)
   const bridge=T.MathUtils.smoothstep(pose.eye.z-.085*pose.eye.x,69,78)*
     (1-T.MathUtils.smoothstep(Math.abs(pose.eye.x),55,66))*T.MathUtils.smoothstep(pose.eye.y,7,9)
   const west=T.MathUtils.smoothstep(-pose.eye.x,61,73)*T.MathUtils.smoothstep(pose.eye.z,-157,-121)*
     T.MathUtils.smoothstep(pose.eye.y,7,9)
   const north=T.MathUtils.smoothstep(-pose.eye.z,106,123)*T.MathUtils.smoothstep(pose.eye.y,7,9)
   camera.fov=camera.aspect<1?86:67-14*carPark+Math.max(10*corner,13*bridge,12*west,11*north)
   if(pose.zoom)camera.fov=T.MathUtils.lerp(camera.fov,pose.fov,pose.zoom)
   camera.updateProjectionMatrix()
   const upstairs=T.MathUtils.smoothstep(pose.eye.y,3.55,9.5)
   const tunnel=pose.eye.x>88||pose.eye.y<2||pose.eye.x>58&&pose.eye.y<6
   const light=tunnel?upstairs:1
   world.setLight(light)
   world.scene.fog.color.lerpColors(glass,sky,light)
   const plaza=T.MathUtils.smoothstep(pose.eye.x,51,70)*T.MathUtils.smoothstep(-pose.eye.z,-50,-32)
   const shed=1-T.MathUtils.smoothstep(pose.eye.y,10,16)
   world.scene.fog.density=.021-(.011+.005*Math.max(plaza,corner,bridge,west,north,shed))*light
   for(const {car,gates,lo,hi} of world.cars){
     car.position.y=T.MathUtils.clamp(pose.eye.y-1.65,lo[1],hi[1])
     gates.visible=free.active?pose.riding&&Math.abs(pose.eye.x-lo[0])<1&&Math.abs(pose.eye.z-lo[2])<1:leg.type==='lift'&&leg.start.x===lo[0]&&leg.start.z===lo[2]
       &&d>leg.at+.01&&d<leg.until-.01
   }
   if(free.active){renderer.render(world.scene,camera);return}
   const start=Math.floor(d/path.length*(ribbon.geometry.index.count/6))*6
   ribbon.geometry.setDrawRange(start,Math.min(390,ribbon.geometry.index.count-start))
   renderer.render(world.scene,camera)
   slider.value=d
   slider.setAttribute('aria-valuetext',Math.round(d)+(language==='de'?' von ':' of ')+Math.round(path.length)+(language==='de'?' Meter':' metres'))
   const arrived=d>=path.length-.001
   const next=path.stops.find(s=>s.at>d)
   const turn=path.turns.find(t=>t.at>d&&t.at-d<12&&(!next||t.at<next.at))
   const cue=turn?t(turn.left?'← Turn left':'Turn right →')+' in '+Math.ceil(turn.at-d)+' m':null
   const action=transport[leg.type]?label(leg):place(location(leg))
   $('#walkNow').textContent=arrived?t('Arrived')+' · '+place(path.to):action
   $('#walkNext').textContent=arrived?t('End of modelled route'):cue||(next?label(next)+' in '+Math.ceil(next.at-d)+' m':place(path.to))
   $('#walkRemaining').textContent='~'+Math.ceil(path.length-d)+(language==='de'?' m übrig':' m left')
   play.textContent=t(playing?'Pause':arrived?'Replay':'Play')
   $('#recenter').hidden=!yaw&&!pitch
 }
 function pause(){
   playing=false
   cancelAnimationFrame(frame)
 }
 function tick(t){
   if(!playing)return
   const elapsed=Math.min(.18,(t-last)/1000)
   last=t
   const type=path.segment(d).type
   const speed=({stairs:.72,fixed:.72,escalator:.58,lift:1.3})[type]||1.4
   d=Math.min(path.length,d+elapsed*speed*Number($('#speed').value))
   if(d===path.length)pause()
   draw()
   if(playing)frame=requestAnimationFrame(tick)
 }
 function toggle(){
   if(playing)pause()
   else{
     if(d>=path.length-.001)d=0
     yaw=pitch=0
     playing=true;last=performance.now();frame=requestAnimationFrame(tick)
   }
   draw()
 }
 function seek(distance){
   pause();d=T.MathUtils.clamp(distance,0,path.length);yaw=pitch=0;draw()
 }
 slider.oninput=()=>seek(Number(slider.value))
 play.onclick=toggle
 $('#recenter').onclick=()=>seek(d)
 $('#previousStop').onclick=()=>seek([...path.stops].reverse().find(s=>s.at<d-1)?.at??0)
 $('#nextStop').onclick=()=>seek(path.stops.find(s=>s.at>d+.2)?.at??path.length)
 $('#exitWalk').onclick=exit
 canvas.addEventListener('pointerdown',e=>{
   if(!path&&!free.active)return
   pause();drag=[e.clientX,e.clientY,e.pointerId];canvas.setPointerCapture(e.pointerId);draw()
 })
 canvas.addEventListener('lostpointercapture',e=>{if(drag?.[2]===e.pointerId)drag=null})
 canvas.addEventListener('pointermove',e=>{
   if(drag?.[2]!==e.pointerId)return
   const dx=(drag[0]-e.clientX)*.004,dy=(drag[1]-e.clientY)*.004
   drag=[e.clientX,e.clientY,e.pointerId]
   if(free.active)return free.look(dx,dy)
   yaw+=dx;pitch+=dy;draw()
 })
 canvas.addEventListener('wheel',e=>{
   if(free.active){e.preventDefault();free.scroll(e.deltaY);return}
   if(!path)return
   e.preventDefault();seek(d+T.MathUtils.clamp(e.deltaY*.016,-4,4))
 },{passive:false})
 window.addEventListener('keydown',e=>{
   if(free.active)return free.key(e)
   if(!path)return
   if(e.key==='Escape'){exit();return}
   if(e.target.tagName==='SELECT')return
   if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
   if(['w','ArrowUp','ArrowRight','s','ArrowDown','ArrowLeft'].includes(e.key)){
     e.preventDefault();seek(d+(['w','ArrowUp','ArrowRight'].includes(e.key)?1:-1))
   }
 })
 function start(ids){
   ensureWorld()
   path=journey(ids)
   ribbon=guide(path);world.scene.add(ribbon)
   slider.max=path.length
   $('#walkEnds').textContent=place(path.from)+' → '+place(path.to)
   document.body.classList.add('walking')
   $('#journey').hidden=false
   $('#walkNow').focus()
   seek(0)
 }
 function stop(){
   if(pending){cancelAnimationFrame(pending);pending=0;$('#loading').hidden=true}
   if(!path&&!free.active)return
   pause();drag=null;free.stop()
   if(ribbon){
     world.scene.remove(ribbon);ribbon.geometry.dispose();ribbon.material.map.dispose();ribbon.material.dispose()
     ribbon=null
   }
   document.body.classList.remove('walking')
   $('#journey').hidden=true
   path=null
 }
 function showWorks(visible){
   if(!world)return
   world.eastWorks.visible=visible
   renderer.shadowMap.needsUpdate=true
 }
 return {stop,draw,showWorks,
   start:ids=>enter(()=>start(ids)),
   explore(id){
     $('#spawn').value=id
     enter(()=>explore(id))
   }
 }
}
