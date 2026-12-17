import {movement} from './motion.js'
import {t} from './language.js'
import {thumbstick} from './thumbstick.js'
import * as T from 'three'
import {frame} from '../core/lod3-frame.js'

// Keep the ortho camera for measured views. Match the scale on the
// orbit target plane when changing projections.
export function inspection(orbit,controls,canvas,draw,model,motion){
 const $=id=>document.getElementById(id)
 const fly=$('fly'),compass=$('compass'),needle=$('needle'),bearing=$('bearing')
 const camera=new T.PerspectiveCamera(56,1,.045,4200)
 camera.rotation.order='YXZ'
 const forward=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(0,1,0)
 const keys=new Set(),pads=new Map(),touch=new Map()
 const stick=thumbstick($('flightStick'),wake)
 let preferFlight=true
 const flight=movement()
 let active=false,drag,depth=1,available=false
 const clamp=T.MathUtils.clamp
 const lens=Math.tan(T.MathUtils.degToRad(camera.fov/2))
 function match(){
   flight.reset()
   depth=orbit.top/(orbit.zoom*lens)
   camera.quaternion.copy(orbit.quaternion)
   camera.position.copy(controls.target).addScaledVector(camera.getWorldDirection(forward),-depth)
   resize()
 }
 function resize(){
   camera.aspect=innerWidth/innerHeight
   camera.updateProjectionMatrix()
 }
 function release(){
   stick.reset()
   keys.clear();pads.clear();touch.clear();drag=null
   motion.stop(tick);flight.reset()
 }
 function toggle(enabled,restore=true){
   if(active===enabled)return
   release()
   active=enabled
   controls.enabled=!active
   fly.setAttribute('aria-pressed',String(active))
   labels()
   fly.querySelectorAll('svg').forEach((icon,i)=>icon.toggleAttribute('hidden',active?i===1:i===0))
   document.body.classList.toggle('flying',active)
   $('flightHelp').hidden=!active
   if(active)match()
   else if(restore){
     camera.getWorldDirection(forward)
     controls.target.copy(camera.position).addScaledVector(forward,depth)
     orbit.position.copy(controls.target).addScaledVector(forward,-400)
     orbit.zoom=clamp(orbit.top/(depth*lens),controls.minZoom,controls.maxZoom)
     orbit.updateProjectionMatrix()
     controls.update()
   }
   if(restore)draw()
 }
 function labels(){
   fly.querySelector('span').textContent=t(active?'Fly':'View')
   fly.title=t(active?'Switch to View (F)':'Switch to Fly (F)')
 }
 function switchMode(){
   preferFlight=!active
   toggle(preferFlight)
 }
 function configure(enabled){
   available=enabled
   fly.hidden=!enabled
   toggle(enabled&&preferFlight,false)
   controls.maxPolarAngle=enabled?Math.PI-.005:Math.PI*.48
 }
 function orient(){
   // UTM grid north in station coordinates is (sin(angle), 0, -cos(angle)).
   const yaw=active?camera.rotation.y:controls.getAzimuthalAngle()
   const angle=T.MathUtils.radToDeg(yaw+frame.angle)
   needle.style.transform='rotate('+angle+'deg)'
   const heading=T.MathUtils.euclideanModulo(Math.round(-angle),360)
   bearing.textContent=t(['N','NE','E','SE','S','SW','W','NW'][Math.round(heading/45)%8])+' '+heading+'°'
   compass.title=t('Facing')+' '+bearing.textContent+' · '+t('Align to grid north')
 }
 compass.onclick=()=>{
   if(active)camera.rotation.y=-frame.angle
   else{
     const offset=orbit.position.clone().sub(controls.target)
     offset.applyAxisAngle(up,-frame.angle-controls.getAzimuthalAngle())
     orbit.position.copy(controls.target).add(offset)
     controls.update()
   }
   draw()
 }
 // Double-click a visible surface to set a new orbit pivot. Ignore
 // hidden layers, background grid and screen annotations.
 const ray=new T.Raycaster()
 canvas.addEventListener('dblclick',e=>{
   if(!available||active||e.button!==0)return
   ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},orbit)
   const meshes=[]
   model.traverseVisible(m=>{if(m.isMesh)meshes.push(m)})
   const hit=ray.intersectObjects(meshes,false)[0]
   if(!hit)return
   orbit.position.add(hit.point.clone().sub(controls.target))
   controls.target.copy(hit.point)
   controls.update();draw()
 })
 function move(side,lift,ahead){
   camera.getWorldDirection(forward)
   right.set(1,0,0).applyQuaternion(camera.quaternion)
   camera.position.addScaledVector(right,side).addScaledVector(up,lift).addScaledVector(forward,ahead)
   depth=clamp(depth-ahead,2,1000)
 }
 function speed(){return clamp(depth*.55,9,100)}
 function dolly(f){
   move(0,0,Math.sign(f)*Math.max(1,depth)*(1-Math.exp(-Math.abs(f))))
   motion.request()
 }
 function tick(dt){
   const held=new Set([...keys,...pads.values()])
   const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
   const x=axis('d','a')+stick.right,y=axis('e','q'),z=axis('w','s')+stick.forward
   const scale=(held.has('shift')?3:1)/Math.max(1,Math.hypot(x,y,z))
   const delta=flight.step(Math.min(dt,.08),x*scale,y*scale,z*scale)
   const rate=speed()
   move(delta.x*rate,delta.y*rate,delta.z*rate)
   return x||y||z||flight.moving
 }
 function wake(){motion.animate(tick)}
 const aliases={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}
 const key=e=>aliases[e.key.toLowerCase()]||e.key.toLowerCase()
 window.addEventListener('keydown',e=>{
   if(!available||$('welcome').open||e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,select,textarea,[contenteditable]'))return
   const k=key(e)
   if(k==='f'||active&&k==='escape'){
     if(!e.repeat)switchMode()
     e.preventDefault();return
   }
   if(!active||!['w','a','s','d','e','q','shift'].includes(k))return
   e.preventDefault()
   keys.add(k);wake()
 })
 window.addEventListener('keyup',e=>{if(keys.delete(key(e)))wake()})
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',release)
 fly.onclick=switchMode
 canvas.addEventListener('pointerdown',e=>{
   if(!active)return
   if(e.pointerType==='touch'){
     if(touch.size===2)return
     touch.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))
   }else if(drag)return
   canvas.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan:e.button!==0}
 })
 canvas.addEventListener('lostpointercapture',e=>{
   if(touch.delete(e.pointerId)&&touch.size){
     const [[id,{x,y}]]=[...touch]
     drag={id,x,y,pan:false}
   }else if(e.pointerId===drag?.id)drag=null
 })
 canvas.addEventListener('pointermove',e=>{
   if(!active)return
   if(touch.has(e.pointerId)){
     const [a,b]=touch.values()
     const before=b&&a.distanceTo(b)
     touch.get(e.pointerId).set(e.clientX,e.clientY)
     if(b){
       if(before>5)dolly(Math.log(Math.max(5,a.distanceTo(b))/before))
       return
     }
   }
   if(e.pointerId!==drag?.id)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   drag.x=e.clientX;drag.y=e.clientY
   if(drag.pan){
     const scale=2*lens*depth/innerHeight
     camera.translateX(-dx*scale);camera.translateY(dy*scale)
   }else{
     camera.rotation.y-=dx*.004
     camera.rotation.x=clamp(camera.rotation.x-dy*.004,-1.565,1.565)
   }
   motion.request()
 })
 canvas.addEventListener('contextmenu',e=>{if(active)e.preventDefault()})
 canvas.addEventListener('wheel',e=>{
   if(!active)return
   e.preventDefault()
   dolly(clamp(-e.deltaY*(e.deltaMode?16:1)*.0018,-.48,.48))
 },{passive:false})
 for(const btn of document.querySelectorAll('[data-fly]')){
   btn.onpointerdown=e=>{
     e.preventDefault()
     btn.setPointerCapture(e.pointerId)
     pads.set(e.pointerId,btn.dataset.fly);wake()
   }
   btn.onlostpointercapture=e=>{if(pads.delete(e.pointerId))wake()}
   btn.onclick=e=>{
     if(e.detail!==0)return
     const k=btn.dataset.fly,step=speed()*.15
     move(0,k==='e'?step:-step,0)
     draw()
   }
   btn.oncontextmenu=e=>e.preventDefault()
 }
 return {get active(){return active},get current(){return active?camera:orbit},
   match,resize,orient,configure,dolly,labels}
}
