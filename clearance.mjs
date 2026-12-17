import {chromium} from 'playwright'
import assert from 'node:assert/strict'

// Test the visible meshes, including instanced furniture, independently
// of the route graph and the floor polygons used for walking.
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:760}})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.addInitScript(()=>localStorage.setItem('hbf.language','en'))
 await page.route(/\/main\.js(\?|$)/,async route=>{
   const response=await route.fetch()
   await route.fulfill({response,body:await response.text()+'\nwindow.stationTest={model,groups,paths,T}\n'})
 })
 await page.goto('http://localhost:5173/#cutaway')
 await page.waitForFunction(()=>window.stationTest)
 for(const mode of ['Cutaway','Exterior','Walk']){
   if(mode!=='Walk')await page.click('[data-view='+mode+']')
   const result=await page.evaluate(async mode=>{
     const {model,groups,paths,T}=window.stationTest
     let root=model
     if(mode==='Walk'){
       const {walkWorld}=await import('/walk-world.js')
       const {scene,cars}=walkWorld()
       for(const {car} of cars)scene.remove(car)
       root=scene
     }else{
       for(const name of ['southeast','eastPortal','base','sub','metro','sFlights','uFlights','southFlights']){
         if(!groups[name].visible)throw Error('Missing layer '+name)
       }
     }
     root.updateMatrixWorld()
     // Broad phase per instance. Raycasting the whole station for every
     // sample would retest every sleeper and window on every route.
     // Split long rail profiles and merged walls into short triangle
     // ranges for ray tests. Keep the original buffers and materials.
     // Index the per-instance bounds in plan. A long flight can span
     // several cells, so deduplicate candidates before raycasting.
     const bins=new Map(),cell=x=>Math.floor(x/8)
     function visit(box,fn){
       for(let x=cell(box.min.x);x<=cell(box.max.x);x++)
         for(let z=cell(box.min.z);z<=cell(box.max.z);z++)fn(x*1000+z)
     }
     function insert(proxy,matrix){
       const box=proxy.geometry.boundingBox.clone().applyMatrix4(matrix)
       const item={proxy,matrix,box}
       visit(box,key=>{
         if(!bins.has(key))bins.set(key,[])
         bins.get(key).push(item)
       })
     }
     const vertex=new T.Vector3()
     function proxies(mesh){
       const g=mesh.geometry,pos=g.attributes.position
       const count=(g.index||pos).count,chunk=768
       if(count<=chunk||Array.isArray(mesh.material)){
         if(!g.boundingBox)g.computeBoundingBox()
         return [new T.Mesh(g,mesh.material)]
       }
       const parts=[]
       for(let start=0;start<count;start+=chunk){
         const end=Math.min(start+chunk,count)
         const section=new T.BufferGeometry(),box=new T.Box3()
         section.attributes=g.attributes;section.index=g.index
         section.setDrawRange(start,end-start)
         for(let j=start;j<end;j++)
           box.expandByPoint(vertex.fromBufferAttribute(pos,g.index?g.index.getX(j):j))
         section.boundingBox=box
         section.boundingSphere=box.getBoundingSphere(new T.Sphere())
         parts.push(new T.Mesh(section,mesh.material))
       }
       return parts
     }
     root.traverseVisible(mesh=>{
       if(!mesh.isMesh)return
       const parts=proxies(mesh)
       for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){
         const matrix=new T.Matrix4()
         if(mesh.isInstancedMesh)mesh.getMatrixAt(i,matrix)
         matrix.premultiply(mesh.matrixWorld)
         for(const part of parts)insert(part,matrix)
       }
     })
     const v=id=>new T.Vector3(...paths.nodes[id])
     const lifts=paths.edges.filter(e=>e.type==='lift').flatMap(({a,b})=>[v(a),v(b)])
     const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),hits=[]
     const fmt=p=>p.toArray().map(n=>n.toFixed(2)).join(',')
     for(const {a,b,type} of paths.edges){
       const start=v(a),end=v(b),length=start.distanceTo(end)
       if(!length)continue
       const inclined=start.y!==end.y&&type!=='lift'
       const across=end.clone().sub(start).cross(new T.Vector3(0,1,0)).normalize()
       const bounds=new T.Box3().setFromPoints([start,end]).expandByScalar(.36)
       bounds.max.y+=2;bounds.min.y-=.27
       const nearby=new Set()
       visit(bounds,key=>{
         for(const o of bins.get(key)||[])if(bounds.intersectsBox(o.box))nearby.add(o)
       })
       function hit(){
         for(const {proxy,matrix,box} of nearby){
           if(!ray.ray.intersectsBox(box))continue
           proxy.matrixWorld=matrix
           const intersection=ray.intersectObject(proxy,false)[0]
           if(intersection)return intersection.point
         }
       }
       // Check the usable width on both sides of each stair centre.
       for(const offset of inclined?[-.36,0,.36]:[0]){
         const u=start.clone().addScaledVector(across,offset)
         const w=end.clone().addScaledVector(across,offset)
         // Both directions matter for single-sided walls. Test the lifts
         // vertically too, so no landing slab can seal a shaft.
         ray.far=length
         for(const [from,to] of [[u,w],[w,u]]){
           ray.ray.direction.subVectors(to,from).normalize()
           for(const h of [.65,1.65,2]){
             ray.ray.origin.copy(from).y+=h
             const point=hit()
             if(point){hits.push(a+' → '+b+' blocked at '+fmt(point));break}
           }
         }
         if(type==='lift')continue
         // Include the treads. Only the moving cabin replaces a floor.
         ray.far=.55;ray.ray.direction.copy(down)
         const count=Math.ceil(length/.25)
         for(let i=0;i<count;i++){
           const p=ray.ray.origin.copy(u).lerp(w,(i+.5)/count)
           if(lifts.some(l=>l.y===p.y&&Math.abs(l.x-p.x)<=1.085&&Math.abs(l.z-p.z)<=1.085))continue
           p.y+=.28
           if(!hit()){hits.push(a+' → '+b+' gap below '+fmt(p));break}
         }
       }
     }
     return {hits,count:paths.edges.length}
   },mode)
   assert.deepEqual(result.hits,[],mode+'\n'+result.hits.join('\n'))
   console.log(mode+' · '+result.count+' route edges checked')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
