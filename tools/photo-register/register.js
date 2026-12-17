// Register reference photos against the walking model. Each pose is stored in
// model metres (see lod3-frame.js), with a render from the same camera so the
// photo and model can be compared later without this tool.
import * as T from 'three'
import {walkWorld} from '../../src/walk/walk-world.js'
import {loadFrontages} from '../../src/city/frontages.js'
import {paths} from '../../src/model.js'

const $=q=>document.querySelector(q)
const deg=T.MathUtils.radToDeg,rad=T.MathUtils.degToRad
const round=(v,n=2)=>Math.round(v*10**n)/10**n
const css=name=>getComputedStyle(document.documentElement).getPropertyValue(name).trim()
const levels=[[8,'8 · Street, concourses, Wandelhalle'],[4.48,'4.48 · Hbf Nord, Spitalerstraße'],[2,'2 · Ticket halls'],
 [.96,'0.96 · S-Bahn platforms 1–4'],[.76,'0.76 · Platforms 5–14'],[-1.3,'−1.3 · U3'],[-2.2,'−2.2 · U1'],
 [-3.6,'−3.6 · S-Bahn south tunnel'],[-7,'−7 · Halle A, interchange'],[-11.2,'−11.2 · U2 / U4']]
const about={
 tool:'tools/photo-register (npm run register)',
 frame:'Model metres as in lod3-frame.js: Y up, rails at Y=0, street and concourses at Y=8, +X toward Kirchenallee, +Z toward Südsteg.',
 photo:'Path relative to the repository root. images/ is local only (gitignored).',
 pose:'x, z: camera position. floor: Y of the surface the photographer stood on. eye: camera height above it. bearing: degrees clockwise from −Z (toward the Wandelhalle / north end), 90 = +X (Kirchenallee). pitch: degrees up. roll: degrees. fov: vertical field of view in degrees.',
 three:'camera.position.set(...position); camera.rotation.set(...rotation,"YXZ"); camera.fov=fov; camera.aspect=width/height',
 freeWalk:'Same fields as streetViews in free-walk.js (yaw and pitch in radians).',
 status:'rough: placed by eye. aligned: the render matches the photo. mismatch: the pose is right but the model differs; see notes.',
 render:'Model render from this pose at the photo aspect ratio, in tools/photo-register/renders/.'
}

const state={photos:[],records:new Map(),current:null,dirty:new Set(),level:8,mode:'overlay',peek:false}
const plan={cx:12,cz:-25,scale:2,drag:null}
const status=text=>$('#status').textContent=text

// --- scene ---------------------------------------------------------------
status('Building model…')
await new Promise(r=>requestAnimationFrame(r))
const renderer=new T.WebGLRenderer({antialias:true,logarithmicDepthBuffer:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
const world=walkWorld()
const sky=[]
world.scene.traverse(m=>{if(m.renderOrder===-100)sky.push(m)})
const fog=world.scene.fog,fogColor=fog.color.clone()
const view=new T.PerspectiveCamera(50,1,.045,600)
const top=new T.OrthographicCamera(-1,1,1,-1,1,400)
top.up.set(0,0,-1)
const cutPlane=new T.Plane(new T.Vector3(0,-1,0),10)
loadFrontages().then(mesh=>{world.scene.add(mesh);schedule()}).catch(e=>console.warn('No street backdrop',e))
// Prime the shadow map once from an unclipped eye-level view.
renderer.setSize(64,64,false)
view.position.set(0,9.6,-60)
renderer.shadowMap.needsUpdate=true
renderer.render(world.scene,view)

// --- records ---------------------------------------------------------------
const idFor=photo=>photo.replace(/^images\//,'').replace(/\.[^.]+$/,'').replace(/[^\w.-]+/g,'_')
function record(photo){
 if(!state.records.has(photo))state.records.set(photo,{id:idFor(photo),photo,status:'rough',notes:''})
 return state.records.get(photo)
}
function touch(rec){
 rec.updated=new Date().toISOString()
 state.dirty.add(rec.photo)
 $('#save').textContent=`Save (${state.dirty.size})`
 listStatus(rec)
}
function nearest(p,floor){
 let place,node,pd=Infinity,nd=Infinity
 for(const [id,[x,y,z]] of Object.entries(paths.nodes)){
   const d=Math.hypot(x-p.x,z-p.z)+Math.abs(y-floor)*4
   if(d<nd){nd=d;node=id}
   if(paths.places[id]&&d<pd){pd=d;place=id}
 }
 return {node,nodeDistance:round(nd,1),place:place&&paths.places[place],placeDistance:round(pd,1)}
}
function facing(bearing){
 const names=['north end (−Z)','north end / Kirchenallee','Kirchenallee (+X)','Kirchenallee / Südsteg','Südsteg (+Z)','Südsteg / west side','west side (−X)','west side / north end']
 return names[Math.round(((bearing%360)+360)%360/45)%8]
}
// Derive the code-facing fields so readers need no conversion.
function derive(rec){
 const p=rec.pose
 if(!p){delete rec.three;delete rec.freeWalk;delete rec.near;return rec}
 const yaw=rad(-p.bearing),pitch=rad(p.pitch),roll=rad(p.roll)
 rec.three={position:[round(p.x),round(p.floor+p.eye),round(p.z)],rotation:[round(pitch,4),round(yaw,4),round(roll,4)],order:'YXZ',fov:round(p.fov,1)}
 rec.freeWalk={x:round(p.x,1),z:round(p.z,1),yaw:round(yaw,3),pitch:round(pitch,3),fov:round(p.fov,1)}
 rec.near={...nearest(p,p.floor),facing:facing(p.bearing)}
 return rec
}

// --- EXIF (JPEG only): focal length and capture time -------------------------
async function exif(url){
 try{
   const v=new DataView(await (await fetch(url)).arrayBuffer())
   if(v.getUint16(0)!==0xFFD8)return {}
   for(let o=2;o<v.byteLength-10;){
     const marker=v.getUint16(o),len=v.getUint16(o+2)
     if(marker===0xFFE1&&v.getUint32(o+4)===0x45786966)return tiff(v,o+10)
     if((marker&0xFF00)!==0xFF00||marker===0xFFDA)break
     o+=2+len
   }
 }catch(e){console.warn('EXIF',e)}
 return {}
}
function tiff(v,start){
 const le=v.getUint16(start)===0x4949,u16=p=>v.getUint16(p,le),u32=p=>v.getUint32(p,le)
 const sizes={1:1,2:1,3:2,4:4,5:8,7:1,9:4,10:8}
 function ifd(off){
   const tags={},n=u16(start+off)
   for(let i=0;i<n;i++){const e=start+off+2+i*12;tags[u16(e)]={type:u16(e+2),count:u32(e+4),at:e+8}}
   return tags
 }
 function read({type,count,at}){
   const p=(sizes[type]||1)*count>4?start+u32(at):at
   if(type===2){let s='';for(let i=0;i<count-1;i++)s+=String.fromCharCode(v.getUint8(p+i));return s.trim()}
   if(type===3)return u16(p)
   if(type===4)return u32(p)
   if(type===5)return u32(p)/u32(p+4)
 }
 const out={},main=ifd(u32(start+4))
 if(main[0x110])out.device=read(main[0x110])
 if(main[0x8769]){
   const ex=ifd(read(main[0x8769]))
   if(ex[0xA405])out.focal35=read(ex[0xA405])||undefined
   if(ex[0x920A])out.focal=round(read(ex[0x920A]),2)
   if(ex[0x9003])out.taken=read(ex[0x9003]).replace(/^(\d+):(\d+):(\d+) /,'$1-$2-$3T')
 }
 return out
}
// Vertical FOV from a 35 mm equivalent focal length (defined on the 43.27 mm diagonal).
const fovFrom=(f,w,h)=>f?round(deg(2*Math.atan(21.633*h/Math.hypot(w,h)/f)),1):50

// --- photo list ------------------------------------------------------------
async function load(){
 const res=await fetch('/__photos/list')
 if(!res.ok)throw new Error('Run `npm run register` to start this tool with its photo API.')
 const {photos,saved}=await res.json()
 state.photos=photos
 for(const rec of saved?.photos||[])if(!state.records.has(rec.photo))state.records.set(rec.photo,rec)
 list()
}
function list(){
 const q=$('#filter').value.toLowerCase(),ul=$('#photos')
 ul.replaceChildren()
 let folder
 for(const p of state.photos){
   if(q&&!p.photo.toLowerCase().includes(q))continue
   const dir=p.photo.split('/').slice(1,-1).join('/')||'images'
   if(dir!==folder){
     folder=dir
     const li=document.createElement('li');li.className='group';li.textContent=dir;ul.append(li)
   }
   const li=document.createElement('li'),b=document.createElement('button')
   b.dataset.photo=p.photo
   b.setAttribute('aria-pressed',p.photo===state.current)
   b.innerHTML='<img loading="lazy" alt=""><span></span><i></i>'
   b.querySelector('img').src=p.url
   b.querySelector('span').textContent=p.photo.split('/').pop()
   b.title=p.photo
   b.onclick=()=>select(p.photo)
   li.append(b);ul.append(li)
   listStatus(state.records.get(p.photo))
 }
 if(!ul.children.length)ul.innerHTML='<li class="group">No photos yet. Drop some below.</li>'
}
function listStatus(rec){
 if(!rec)return
 const i=document.querySelector(`#photos button[data-photo="${CSS.escape(rec.photo)}"] i`)
 if(i){i.className=rec.pose?rec.status:'';i.title=rec.pose?rec.status:'not placed'}
}
async function select(photo){
 state.current=photo
 for(const b of document.querySelectorAll('#photos button'))b.setAttribute('aria-pressed',b.dataset.photo===photo)
 const entry=state.photos.find(p=>p.photo===photo),rec=record(photo)
 $('#empty').hidden=true;$('#renderFrame').hidden=false
 const img=$('#overlay')
 await new Promise(ok=>{img.onload=img.onerror=ok;img.src=entry.url})
 $('#photo').src=entry.url
 rec.width=img.naturalWidth;rec.height=img.naturalHeight
 if(!rec.exif)rec.exif=/\.jpe?g$/i.test(entry.url)?await exif(entry.url):{}
 if(rec.pose){
   const near=levels.reduce((a,b)=>Math.abs(b[0]-rec.pose.floor)<Math.abs(a[0]-rec.pose.floor)?b:a)
   state.level=near[0];$('#level').value=near[0]
   plan.cx=rec.pose.x;plan.cz=rec.pose.z
 }
 fill();layout();schedule()
 status(rec.pose?`${rec.id} · ${rec.status}`:`${rec.id} · click in the plan where this was taken`)
}

// --- pose form -------------------------------------------------------------
const form=$('#pose'),fields=['x','z','floor','eye','bearing','pitch','roll','fov']
function fill(){
 const rec=state.current&&record(state.current),p=rec?.pose
 for(const f of fields)form[f].value=p?round(p[f],f==='x'||f==='z'?2:1):''
 form.status.value=rec?.status||'rough'
 form.notes.value=rec?.notes||''
 form.setAttribute('aria-disabled',!p)
 facts(rec)
}
function facts(rec){
 const el=$('#facts')
 if(!rec){el.textContent='';return}
 derive(rec)
 const e=rec.exif||{},lines=[]
 lines.push(`${rec.photo} · ${rec.width}×${rec.height}`+(e.focal35?` · ${e.focal35} mm equiv.`:' · no focal length in EXIF')+(e.taken?` · ${e.taken}`:''))
 if(rec.near)lines.push(`Facing ${rec.near.facing} · near ${rec.near.place||'?'} (${rec.near.placeDistance} m) · node ${rec.near.node}`)
 if(rec.freeWalk)lines.push('freeWalk '+JSON.stringify(rec.freeWalk))
 el.replaceChildren(...lines.map(l=>Object.assign(document.createElement('div'),{textContent:l})))
}
form.addEventListener('input',e=>{
 const rec=state.current&&record(state.current)
 if(!rec)return
 if(e.target.name==='notes'||e.target.name==='status'){
   rec[e.target.name]=e.target.value
 }else if(rec.pose&&fields.includes(e.target.name)){
   const v=parseFloat(e.target.value)
   if(!Number.isFinite(v))return
   rec.pose[e.target.name]=v
   if(e.target.name==='floor'){
     const near=levels.find(([y])=>Math.abs(y-v)<.01)
     if(near){state.level=near[0];$('#level').value=near[0]}
   }
   schedule()
 }
 touch(rec);facts(rec)
})
form.addEventListener('submit',e=>e.preventDefault())
$('#forget').onclick=()=>{
 const rec=state.current&&record(state.current)
 if(!rec?.pose)return
 delete rec.pose;derive(rec);touch(rec);fill();schedule()
}
$('#copy').onclick=async()=>{
 const rec=state.current&&record(state.current)
 if(!rec)return
 await navigator.clipboard.writeText(JSON.stringify(derive(rec),null,1))
 status('Copied '+rec.id)
}
function setPose(change){
 const rec=record(state.current)
 const e=rec.exif||{}
 if(!rec.pose)status(rec.id+' · placed · fine-tune in the render, then Save')
 rec.pose??={x:0,z:0,floor:state.level,eye:1.6,bearing:0,pitch:0,roll:0,fov:fovFrom(e.focal35,rec.width,rec.height)}
 Object.assign(rec.pose,change)
 rec.pose.pitch=T.MathUtils.clamp(rec.pose.pitch,-85,85)
 rec.pose.fov=T.MathUtils.clamp(rec.pose.fov,5,140)
 rec.pose.bearing=((rec.pose.bearing%360)+360)%360
 touch(rec);fill();schedule()
}

// --- rendering -------------------------------------------------------------
let queued=false
function schedule(){
 if(queued)return
 queued=true
 requestAnimationFrame(()=>{queued=false;drawPlan();drawView()})
}
function lightAt(y,x,z){
 const upstairs=T.MathUtils.smoothstep(y,3.55,9.5)
 return z< -114||x>88||y<2||x>58&&y<6?upstairs:1
}
function renderTo(canvas,camera,w,h,clip){
 renderer.setSize(w,h,false)
 renderer.clippingPlanes=clip?[cutPlane]:[]
 renderer.render(world.scene,camera)
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 canvas.getContext('2d').drawImage(renderer.domElement,0,0)
}
function drawPlan(){
 const canvas=$('#plan'),dpr=Math.min(devicePixelRatio,2)
 const W=canvas.clientWidth,H=canvas.clientHeight
 if(!W||!H)return
 const s=plan.scale
 Object.assign(top,{left:-W/2/s,right:W/2/s,top:H/2/s,bottom:-H/2/s})
 top.position.set(plan.cx,state.level+120,plan.cz)
 top.lookAt(plan.cx,state.level,plan.cz)
 top.updateProjectionMatrix()
 cutPlane.constant=state.level+cutHeight()
 for(const m of sky)m.visible=false
 fog.density=0
 world.setLight(1)
 renderer.setClearColor(css('--paper-2'),1)
 renderTo(canvas,top,Math.round(W*dpr),Math.round(H*dpr),true)
 const ctx=canvas.getContext('2d')
 ctx.save();ctx.scale(dpr,dpr)
 ctx.lineCap='square';ctx.lineJoin='miter'
 // Scale bar.
 const len=[5,10,20,50,100].find(m=>m*s>70)||200
 ctx.fillStyle=css('--paper');ctx.fillRect(10,H-30,len*s+12,22)
 ctx.fillStyle=css('--ink');ctx.fillRect(16,H-14,len*s,3)
 ctx.font='11px '+css('--mono');ctx.fillText(len+' m',16,H-18)
 // Every registered photo on this level; the selected one with its field of view.
 for(const rec of state.records.values()){
   const p=rec.pose,mine=rec.photo===state.current
   if(!p||!mine&&!onPlan(p))continue
   ctx.globalAlpha=mine||onLevel(p)?1:.45
   const sx=W/2+(p.x-plan.cx)*s,sy=H/2+(p.z-plan.cz)*s,b=rad(p.bearing)
   const dx=Math.sin(b),dy=-Math.cos(b)
   if(mine){
     const half=Math.atan(Math.tan(rad(p.fov)/2)*(rec.width||4)/(rec.height||3)),r=Math.max(60,30*s)
     ctx.fillStyle=css('--glass')+'55';ctx.strokeStyle=css('--blue');ctx.lineWidth=2
     ctx.beginPath();ctx.moveTo(sx,sy)
     ctx.lineTo(sx+Math.sin(b-half)*r,sy-Math.cos(b-half)*r)
     ctx.lineTo(sx+Math.sin(b+half)*r,sy-Math.cos(b+half)*r)
     ctx.closePath();ctx.fill();ctx.stroke()
   }
   ctx.strokeStyle=css('--ink');ctx.lineWidth=3
   ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+dx*16,sy+dy*16);ctx.stroke()
   const k=mine?6:5
   ctx.fillStyle=css('--ink');ctx.fillRect(sx-k+3,sy-k+3,k*2,k*2)
   ctx.fillStyle=css('--paper');ctx.fillRect(sx-k-2,sy-k-2,k*2+4,k*2+4)
   ctx.fillStyle=mine?css('--blue'):css('--slate');ctx.fillRect(sx-k,sy-k,k*2,k*2)
 }
 ctx.globalAlpha=1
 ctx.restore()
}
function fit(w,h,aspect){return w/h>aspect?[h*aspect,h]:[w,w/aspect]}
function layout(){
 const rec=state.current&&record(state.current)
 if(!rec?.width)return
 const stage=$('#compareStage'),W=stage.clientWidth-8,H=stage.clientHeight-8,a=rec.width/rec.height
 const side=state.mode==='side'
 let size=fit(W,H,a),dir='row'
 if(side){
   const row=fit((W-8)/2,H,a),col=fit(W,(H-8)/2,a)
   ;[size,dir]=row[0]>=col[0]?[row,'row']:[col,'column']
 }
 stage.style.flexDirection=dir
 for(const f of [$('#renderFrame'),$('#photoFrame')]){f.style.width=size[0]+'px';f.style.height=size[1]+'px'}
 $('#photoFrame').hidden=!side
 $('#overlay').hidden=side
}
function drawView(){
 const rec=state.current&&record(state.current),canvas=$('#view')
 if(!rec?.width)return
 const frame=$('#renderFrame'),dpr=Math.min(devicePixelRatio,2)
 const w=Math.round(frame.clientWidth*dpr),h=Math.round(frame.clientHeight*dpr)
 if(!w||!h)return
 const p=rec.pose||{x:plan.cx,z:plan.cz,floor:state.level,eye:1.6,bearing:0,pitch:0,roll:0,fov:50}
 aim(view,p,rec.width/rec.height)
 for(const m of sky)m.visible=true
 const light=lightAt(view.position.y,p.x,p.z)
 world.setLight(light)
 fog.color.copy(fogColor)
 fog.density=$('#fog').checked?.024-.014*light:0
 for(const {car,lo,hi} of world.cars)car.position.y=T.MathUtils.clamp(p.floor,lo[1],hi[1])
 renderer.setClearColor(0x000000,1)
 renderTo(canvas,view,w,h,false)
 const o=$('#overlay')
 o.style.opacity=state.peek?1:rec.pose?$('#opacity').value:0
 o.classList.toggle('difference',$('#difference').checked)
}
function aim(camera,p,aspect){
 camera.position.set(p.x,p.floor+p.eye,p.z)
 camera.rotation.set(rad(p.pitch),rad(-p.bearing),rad(p.roll),'YXZ')
 camera.fov=p.fov;camera.aspect=aspect
 camera.updateProjectionMatrix()
}

// Photos taken on this level, plus lower surfaces seen through the cut (platforms from the street level).
const cutHeight=()=>parseFloat($('#cut').value)||2.4
const onPlan=p=>p&&p.floor<=state.level+cutHeight()&&p.floor>=state.level-8.5
const onLevel=p=>Math.abs(p.floor-state.level)<=1.6
// The highest upward-facing surface under the cut, so a click over the tracks lands on the platform.
const ray=new T.Raycaster()
function floorAt(x,z){
 const from=state.level+cutHeight()-.05
 ray.set(new T.Vector3(x,from,z),new T.Vector3(0,-1,0))
 ray.far=from-state.level+9
 for(const hit of ray.intersectObject(world.scene,true)){
   if(!hit.object.visible||hit.object.renderOrder===-100||!hit.face)continue
   const n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
   if(hit.instanceId!=null){
     const m=new T.Matrix4();hit.object.getMatrixAt(hit.instanceId,m)
     n.copy(hit.face.normal).transformDirection(m).transformDirection(hit.object.matrixWorld)
   }
   if(n.y>.7)return round(hit.point.y,2)
 }
 return state.level
}

// --- plan interaction --------------------------------------------------------
const planCanvas=$('#plan')
function toWorld(e){
 const r=planCanvas.getBoundingClientRect()
 return {x:plan.cx+(e.clientX-r.left-r.width/2)/plan.scale,z:plan.cz+(e.clientY-r.top-r.height/2)/plan.scale}
}
function hit(e){
 const w=toWorld(e)
 let best,bd=10/plan.scale
 for(const rec of state.records.values()){
   const p=rec.pose
   if(!onPlan(p))continue
   const d=Math.hypot(p.x-w.x,p.z-w.z)
   if(d<bd){bd=d;best=rec}
 }
 return best
}
planCanvas.addEventListener('contextmenu',e=>e.preventDefault())
planCanvas.addEventListener('pointerdown',e=>{
 planCanvas.setPointerCapture(e.pointerId)
 const w=toWorld(e)
 if(e.button!==0||e.shiftKey){plan.drag={pan:true,x:e.clientX,y:e.clientY};return}
 const other=hit(e)
 if(other&&other.photo!==state.current){select(other.photo);return}
 if(!state.current){plan.drag={pan:true,x:e.clientX,y:e.clientY};return}
 if(other){plan.drag={move:true,dx:other.pose.x-w.x,dz:other.pose.z-w.z};return}
 setPose({x:round(w.x,2),z:round(w.z,2),floor:floorAt(w.x,w.z)})
 plan.drag={aim:true,x:e.clientX,y:e.clientY}
})
planCanvas.addEventListener('pointermove',e=>{
 const w=toWorld(e)
 $('#cursor').textContent=`X ${w.x.toFixed(1)} · Z ${w.z.toFixed(1)}`
 const d=plan.drag
 if(!d)return
 if(d.pan){
   plan.cx-=(e.clientX-d.x)/plan.scale;plan.cz-=(e.clientY-d.y)/plan.scale
   d.x=e.clientX;d.y=e.clientY;schedule()
 }else if(d.move){
   const x=w.x+d.dx,z=w.z+d.dz
   setPose({x:round(x,2),z:round(z,2),floor:floorAt(x,z)})
 }else if(d.aim&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>6){
   const p=record(state.current).pose
   setPose({bearing:round(deg(Math.atan2(w.x-p.x,-(w.z-p.z))),1)})
 }
})
planCanvas.addEventListener('pointerup',()=>plan.drag=null)
planCanvas.addEventListener('wheel',e=>{
 e.preventDefault()
 const before=toWorld(e)
 plan.scale=T.MathUtils.clamp(plan.scale*Math.exp(-e.deltaY*.0015),.4,60)
 const after=toWorld(e)
 plan.cx+=before.x-after.x;plan.cz+=before.z-after.z
 schedule()
},{passive:false})

// --- view interaction ----------------------------------------------------------
const viewCanvas=$('#view')
let look=null
viewCanvas.addEventListener('pointerdown',e=>{
 if(!state.current||!record(state.current).pose)return
 viewCanvas.setPointerCapture(e.pointerId)
 viewCanvas.classList.add('dragging')
 look={x:e.clientX,y:e.clientY}
})
viewCanvas.addEventListener('pointermove',e=>{
 if(!look)return
 const p=record(state.current).pose,k=p.fov/viewCanvas.clientHeight
 const dx=e.clientX-look.x,dy=e.clientY-look.y
 look={x:e.clientX,y:e.clientY}
 if(e.shiftKey)setPose({roll:round(p.roll+dx*k*.5,2)})
 else setPose({bearing:round(p.bearing-dx*k,2),pitch:round(p.pitch+dy*k,2)})
})
viewCanvas.addEventListener('pointerup',()=>{look=null;viewCanvas.classList.remove('dragging')})
viewCanvas.addEventListener('wheel',e=>{
 e.preventDefault()
 const p=state.current&&record(state.current).pose
 if(p)setPose({fov:round(p.fov*Math.exp(e.deltaY*.001),2)})
},{passive:false})

addEventListener('keydown',e=>{
 if(e.target.closest('input,textarea,select'))return
 if((e.metaKey||e.ctrlKey)&&e.key==='s'){e.preventDefault();save();return}
 const p=state.current&&record(state.current).pose
 if(!p||e.metaKey||e.ctrlKey||e.altKey)return
 const step=e.shiftKey?1:.1,turn=e.shiftKey?1:.1,b=rad(p.bearing)
 const fwd=[Math.sin(b),-Math.cos(b)],right=[Math.cos(b),Math.sin(b)]
 const move=(v,n)=>setPose({x:round(p.x+v[0]*n,2),z:round(p.z+v[1]*n,2)})
 const keys={
   w:()=>move(fwd,step),s:()=>move(fwd,-step),d:()=>move(right,step),a:()=>move(right,-step),
   q:()=>setPose({eye:round(p.eye-.05,2)}),e:()=>setPose({eye:round(p.eye+.05,2)}),
   arrowleft:()=>setPose({bearing:round(p.bearing-turn,2)}),arrowright:()=>setPose({bearing:round(p.bearing+turn,2)}),
   arrowup:()=>setPose({pitch:round(p.pitch+turn,2)}),arrowdown:()=>setPose({pitch:round(p.pitch-turn,2)}),
   ' ':()=>{state.peek=true;schedule()}
 }
 const act=keys[e.key.toLowerCase()]
 if(act){e.preventDefault();act()}
})
addEventListener('keyup',e=>{if(e.key===' '&&state.peek){state.peek=false;schedule()}})

// --- controls ------------------------------------------------------------------
for(const [y,name] of levels)$('#level').add(new Option(name,y,false,y===8))
$('#level').onchange=e=>{state.level=parseFloat(e.target.value);schedule()}
$('#cut').oninput=schedule
for(const id of ['#opacity','#difference','#fog'])$(id).oninput=schedule
$('#filter').oninput=list
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
 state.mode=b.dataset.mode
 for(const o of document.querySelectorAll('[data-mode]'))o.setAttribute('aria-pressed',o===b)
 layout();schedule()
}
new ResizeObserver(()=>{layout();schedule()}).observe(document.querySelector('main'))

// Uploads go to images/interior/; HEIC is converted on the server.
async function upload(files){
 let first
 for(const file of files){
   status('Uploading '+file.name+'…')
   const res=await fetch('/__photos/upload?name='+encodeURIComponent(file.name),{method:'POST',body:file})
   const data=await res.json()
   if(!res.ok){status(data.error);continue}
   first??=data.photo
 }
 await load()
 if(first)select(first)
}
const drop=$('#drop')
$('#upload').onchange=e=>upload([...e.target.files])
for(const ev of ['dragenter','dragover'])$('#library').addEventListener(ev,e=>{e.preventDefault();drop.classList.add('over')})
$('#library').addEventListener('dragleave',()=>drop.classList.remove('over'))
$('#library').addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');upload([...e.dataTransfer.files])})

// --- save ------------------------------------------------------------------
async function snapshot(rec){
 const w=1280,h=Math.round(w*rec.height/rec.width)
 aim(view,rec.pose,rec.width/rec.height)
 for(const m of sky)m.visible=true
 const light=lightAt(view.position.y,rec.pose.x,rec.pose.z)
 world.setLight(light);fog.density=0
 const canvas=document.createElement('canvas')
 renderTo(canvas,view,w,h,false)
 const blob=await new Promise(ok=>canvas.toBlob(ok,'image/jpeg',.88))
 const res=await fetch('/__photos/render?id='+encodeURIComponent(rec.id),{method:'POST',body:blob})
 rec.render=(await res.json()).file
}
async function save(){
 $('#save').disabled=true
 try{
   for(const photo of state.dirty){
     const rec=state.records.get(photo)
     if(rec?.pose&&rec.width){status('Rendering '+rec.id+'…');await snapshot(rec)}
     else if(rec&&!rec.pose)delete rec.render
   }
   const keep=[...state.records.values()].filter(r=>r.pose||r.notes).map(derive).sort((a,b)=>a.photo.localeCompare(b.photo))
   const res=await fetch('/__photos/save',{method:'POST',headers:{'content-type':'application/json'},
     body:JSON.stringify({about,updated:new Date().toISOString(),photos:keep})})
   const data=await res.json()
   if(!res.ok)throw new Error(data.error)
   state.dirty.clear()
   $('#save').textContent='Save'
   status(`Saved ${keep.length} photo${keep.length===1?'':'s'} to ${data.file}`)
 }catch(e){status('Save failed: '+e.message)}
 $('#save').disabled=false
 schedule()
}
$('#save').onclick=save
addEventListener('beforeunload',e=>{if(state.dirty.size)e.preventDefault()})

try{
 await load()
 status(`${state.photos.length} photos · ${[...state.records.values()].filter(r=>r.pose).length} placed`)
}catch(e){status(e.message)}
plan.scale=Math.max(.6,Math.min($('#plan').clientWidth/260,$('#plan').clientHeight/330))
schedule()
