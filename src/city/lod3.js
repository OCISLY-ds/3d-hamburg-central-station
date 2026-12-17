import {t,language} from '../ui/language.js'
import {loadGround} from './terrain.js'
import * as T from 'three'
import {frame,hallId,canopyId,smallId} from '../core/lod3-frame.js'

const $=q=>document.querySelector(q)
const presets={
 station:[[6,24,-22],[263,238,178],287,232],
 entrance:[[83,28,-91],[192,119,76],98,87],
 east:[[64,19,-34],[175,88,42],137,78],
 south:[[25,20,53],[88,105,167],198,116],
 west:[[-54,21,-20],[-215,119,54],232,124],
 northwest:[[-69,23,-100],[-105,46,-84],95,78],
 north:[[-1,22,-115],[-39,63,-223],166,82],
 northeastcorner:[[59,22,-116],[67,34,-101],93,79],
 plan:[[4,18,-22],[0,350,.01],211,271],
 terrain:[[0,15,-26],[35,388,115],420,410],
 district:[[4,16,-22],[37,365,180],985,908]
}
const names={[hallId]:'Station hall',[canopyId]:'Kirchenallee canopies',[smallId]:'Small east structure',
 DEHHALKAJ00059eE:'West U-Bahn canopy',DEHHALKAJ0000zCm:'Southeast tower',DEHHALKAJ00059c8:'Southeast arcade'}
const palette=[0x566271,0xceb997,0x968878,0x669da9,0x8ebdc7,0xb86640,0x9cadbd,0xc0ccd6,0xb7cdd2]
 .map(color=>new T.Color(color))

// Distinguish the LGV roof and wall classes. The material choices are illustrative.
function tint(id,type,x,y,z,district,detail){
 if(district)return type===1?6:7
 if(id===smallId)return 5
 if(id===canopyId||id==='DEHHALKAJ00059eE'||id==='DEHHALKAJ00059c8')return type===1?3:4
 if(type===2)return 1
 if(type===3)return 2
 if(id===hallId){
   if(detail&&y>35&&Math.abs(x)<16&&z> -70&&y<38)return 8
   if(y>44)return 3
 }
 return 0
}

export function decode(buffer,district=false){
 const size=new DataView(buffer).getUint32(0,true)
 const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
 if(JSON.stringify(meta.frame)!==JSON.stringify(frame))throw Error('Rebuild LoD3 data with npm run lod3')
 const coords=new Int32Array(buffer,4+size,meta.vertices*3)
 const faces=new Uint32Array(buffer,4+size+coords.byteLength)
 if(faces.length!==4*meta.triangles)throw Error('Incomplete CityGML mesh')
 const pos=new Float32Array(meta.triangles*9),colors=new Uint8Array(pos.length)
 const keys=new Uint16Array(meta.triangles)
 for(let i=0;i<meta.triangles;i++){
   const k=keys[i]=faces[i*4+3]
   let x=0,y=0,z=0
   for(let j=0;j<3;j++){
     const v=faces[4*i+j]*3,p=9*i+3*j
     x+=pos[p]=coords[v]/1000
     y+=pos[p+1]=coords[v+1]/1000
     z+=pos[p+2]=coords[v+2]/1000
   }
   // Only the small raised roof lights receive a lighter finish. The main
   // curved roof includes very long triangles crossing multiple bays.
   const p=i*9
   const detail=!district&&Math.max(pos[p+2],pos[p+5],pos[p+8])-Math.min(pos[p+2],pos[p+5],pos[p+8])<2
   const col=palette[tint(meta.ids[k>>2],k&3,x/3,y/3,z/3,district,detail)]
   for(let j=i*9;j<i*9+9;j+=3){
     colors[j]=Math.round(255*col.r);colors[j+1]=Math.round(255*col.g);colors[j+2]=Math.round(255*col.b)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('color',new T.BufferAttribute(colors,3,true))
 g.computeVertexNormals()
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.88,
   polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}))
 mesh.castShadow=mesh.receiveShadow=!district
 const group=new T.Group()
 group.add(mesh)
 // Crease edges, not the diagonals introduced during triangulation.
 if(!district){
   const edges=new T.EdgesGeometry(g,22)
   group.add(new T.LineSegments(edges,new T.LineBasicMaterial({color:0x233349,transparent:true,opacity:.46})))
 }
 return {group,mesh,keys,meta}
}

export function cityView(scene,model,camera,controls,renderer,draw){
 const root=new T.Group(),panel=$('#lodPanel'),note=$('#lodNote'),nearby=$('#nearby')
 scene.add(root);root.visible=false
 const loads={},layers={}
 const terrain=$('#groundLayer')
 let ground
 function groundLayer(){
   if(ground||loads.terrain)return
   loads.terrain=loadGround().then(m=>{
     ground=m
     root.add(m)
     panel.dataset.terrain='ready'
     refresh()
   }).catch(error=>{
     delete loads.terrain
     terrain.checked=false
     describe(()=>t('Could not load DGM1. Run npm run terrain and reload.'))
     console.error(error)
   })
 }
 let active=false,mode='city',down,first
 const ray=new T.Raycaster()
 const marks=new T.Group()
 root.add(marks)
 const dot=new T.SphereGeometry(.52,16,10)
 const ink=new T.MeshBasicMaterial({color:0xe24531,depthTest:false,transparent:true})
 const line=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xdf402d,depthTest:false,transparent:true}))
 line.renderOrder=10
 // Keep the active measurement when the settings language changes.
 let renderNote
 function describe(format){
   renderNote=format
   note.textContent=format()
 }
 function clear(){
   first=null;marks.clear()
   describe(()=>t(mode==='model'?'Photo model · approximate dimensions':
     mode==='overlay'?'Blue lines · CityGML over the photo model · approximate alignment':
     terrain.checked?'DGM1 · Ground masked under station · Tan bridges are estimates':'Click two points to measure · Heights in DHHN2016'))
 }
 function refresh(){
   if(!active)return
   model.visible=mode!=='city'
   if(ground)ground.visible=terrain.checked&&mode==='city'
   terrain.disabled=mode!=='city'
   if(layers.station){
     const {group,mesh}=layers.station
     group.visible=mode!=='model'
     mesh.visible=mode==='city'
     const edges=group.children[1].material
     edges.depthTest=mode==='city'
     edges.color.set(mode==='city'?0x233349:0x0076ed)
     edges.opacity=mode==='city'?.46:.76
   }
   if(layers.district)layers.district.group.visible=nearby.checked
   renderer.shadowMap.needsUpdate=true
   draw()
 }
 function load(name){
   if(loads[name])return
   if(name==='station')describe(()=>t('Loading station geometry…'))
   loads[name]=fetch(new URL('lod3/'+name+'.bin',document.baseURI))
     .then(r=>{if(!r.ok)throw Error(r.statusText);return r.arrayBuffer()})
     .then(buffer=>{
       const layer=layers[name]=decode(buffer,name==='district')
       root.add(layer.group)
       panel.dataset[name]=layer.meta.ids.length
       if(name==='station')clear()
       refresh()
     }).catch(error=>{
       delete loads[name]
       describe(()=>language==='de'?'Geometrie konnte nicht geladen werden. Bitte npm run lod3 ausführen und neu laden.':'Could not load '+name+' geometry. Run npm run lod3 and reload.')
       console.error(error)
     })
 }
 function fit(){
   const [target,offset,width,height]=presets[$('#lodFocus').value]
   controls.target.fromArray(target)
   camera.position.fromArray(offset).add(controls.target)
   const compact=innerWidth<850
   const scale=Math.min((innerWidth-32)/width,Math.max(145,innerHeight-(compact?360:263))/height)
   camera.zoom=T.MathUtils.clamp(scale*camera.right*2/innerWidth,.08,16)
   // Reserve space for the panel without changing the model coordinates.
   camera.setViewOffset(innerWidth,innerHeight,0,compact?-52:-32,innerWidth,innerHeight)
   camera.updateProjectionMatrix();controls.update();draw()
 }
 function show(enabled,focus){
   if(active&&!enabled)camera.clearViewOffset()
   active=root.visible=enabled
   panel.hidden=!enabled
   model.visible=true
   controls.maxZoom=active?16:10
   if(!active)return
   clear()
   if(Object.hasOwn(presets,focus))$('#lodFocus').value=focus
   controls.minZoom=.08
   load('station')
   if(focus==='terrain'){
     terrain.checked=true;mode='city'
     for(const b of document.querySelectorAll('#lodLayers [data-layer]'))b.setAttribute('aria-pressed',b.dataset.layer===mode)
     clear()
   }
   if(terrain.checked)groundLayer()
   if(focus==='district')nearby.checked=true
   if(nearby.checked)load('district')
   refresh();fit()
 }
 $('#lodFocus').onchange=()=>{
   const focus=$('#lodFocus').value
   history.replaceState(null,'','#exterior/lod3'+(focus==='station'?'':'/'+focus))
   if(focus==='terrain')return show(true,focus)
   if(focus==='district'){nearby.checked=true;load('district')}
   clear();refresh();fit()
 }
 terrain.onchange=()=>{if(terrain.checked)groundLayer();clear();refresh()}
 nearby.onchange=()=>{if(nearby.checked)load('district');clear();refresh()}
 for(const b of document.querySelectorAll('#lodLayers [data-layer]'))b.onclick=()=>{
   mode=b.dataset.layer
   for(const button of document.querySelectorAll('#lodLayers [data-layer]'))button.setAttribute('aria-pressed',button===b)
   clear();refresh()
 }
 const canvas=renderer.domElement
 canvas.addEventListener('pointerdown',e=>{
   down=active&&mode==='city'&&e.button===0?[e.clientX,e.clientY]:null
 })
 canvas.addEventListener('pointerup',e=>{
   if(!active||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)return
   down=null
   ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
   const visible=Object.values(layers).filter(l=>l.group.visible)
   const targets=visible.map(l=>l.mesh)
   if(ground?.visible)targets.push(ground)
   const hit=ray.intersectObjects(targets,true)[0]
   if(!hit){clear();draw();return}
   if(hit.object.userData.modelBridge){
     clear()
     describe(()=>t('Model bridge · No DGM1 measurement here'))
     draw()
     return
   }
   const layer=visible.find(l=>l.mesh===hit.object),key=layer?.keys[hit.faceIndex]
   const id=layer?layer.meta.ids[key>>2]:'DGM1 2022',p=hit.point
   if(!first){
     clear()
     first=p
     const type=['ground','roof','wall','base'][key&3]
     describe(()=>t(names[id]||id)+' · '+t(type)+' · '+(p.y+frame.datum-8).toFixed(2)+' m DHHN2016 · '+t('Pick endpoint'))
   }else{
     const delta=p.clone().sub(first)
     line.geometry.setFromPoints([first,p]);line.geometry.computeBoundingSphere();marks.add(line)
     describe(()=>Math.hypot(delta.x,delta.z).toFixed(2)+' m horizontal · '+delta.y.toFixed(2)+' '+t('m rise')+' · '+delta.length().toFixed(2)+' m 3D')
     first=null
   }
   const m=new T.Mesh(dot,ink);m.position.copy(p);m.renderOrder=11
   m.scale.setScalar(camera.right*2/innerWidth/camera.zoom*9);marks.add(m)
   draw()
 })
 return {show,fit,labels(){if(active&&renderNote)note.textContent=renderNote()}}
}
