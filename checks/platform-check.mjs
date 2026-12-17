import assert from 'node:assert/strict'
import {repo} from './lib.mjs'
import {readFileSync} from 'node:fs'
import {decode} from '../src/city/lod3.js'
import {trackSection,railHalfHead,railOffset,railSamples} from '../src/platforms/platforms.js'
import {platformRoofs} from '../src/platforms/platform-canopies.js'
import {Box3,Matrix4,Scene,Triangle,Vector3} from 'three'
import {platforms,lines,samples,sectors,junctions} from '../src/plans/platform-plan.js'
import {consists} from '../src/platforms/rolling-stock.js'
import {station,paths} from '../src/model.js'
import {contains} from '../src/walk/walk-world.js'
import {dammBanks} from '../src/plans/suedsteg-plan.js'
import {hallBank} from '../src/plans/wandelhalle-plan.js'

// Independent reference values from DB InfraGO and the −1 plan.
const dimensions=[[1,221,.96],[3,278,.96],[5,442,.76],[7,605,.76],[11,477,.76],[13,438,.76]]
assert.deepEqual(platforms.map(({n,length,h})=>[n,length,h]),dimensions)
assert.deepEqual(Object.values(sectors).map(a=>a.map(([letter])=>letter).join('')),
  ['FEDCBA','IHGFEDCBA','FEDCBA','FEDCBA'])
for(const {n,h,axis,start,end,length,ring,left,right} of platforms){
 const zs=samples(start,end,.25)
 let measured=0
 for(const [i,z] of zs.entries()){
   assert.ok(right(z)-left(z)>1.65,'folded island '+n)
   if(i)measured+=Math.hypot(z-zs[i-1],axis(z)-axis(zs[i-1]))
   for(const [side,edge] of [[-1,left],[1,right]]){
     const x=lines.get(side>0?n:n+1).axis(z)
     assert.ok(Math.abs((x-edge(z))*side/Math.hypot(1,edge(z+.5)-edge(z-.5))-1.72)<.001)
   }
 }
 assert.ok(Math.abs(measured-length)<.01,'chainage '+n+' measured '+measured)
 const [x,y,z]=paths.nodes['p'+n]
 assert.ok(y===h&&contains(ring,x,z),'spawn outside island '+n)
 const others=platforms.filter(p=>p.n!==n).map(p=>'p'+p.n)
 for(const target of ['hall','south',...others])for(const mode of ['walk','lift']){
   const route=paths.route('p'+n,target,mode)
   assert.ok(route.length>1,'no '+mode+' route from '+n+' to '+target)
   for(let j=1;j<route.length;j++){
     const a=route[j-1],b=route[j],{type}=paths.edge(a,b)
     assert.notEqual(type,'reversible')
     if(mode==='lift'&&paths.nodes[a][1]!==paths.nodes[b][1])assert.equal(type,'lift')
   }
 }
}
for(const {n,ref} of dammBanks){
 const base='dammFoot'+n,head='bridge'+n
 for(const [a,b] of [[base,head],[head,base]]){
   const route=paths.route(a,b)
   const flights=route.slice(1).map((id,i)=>paths.edge(route[i],id)).filter(e=>e.type==='stairs')
   assert.deepEqual(flights.map(e=>e.ref),[ref,ref,ref],'indirect bridge route '+n)
 }
 for(const door of ['eastPavement','westDoor'])for(const [a,b] of [[head,door],[door,head]]){
   const route=paths.route(a,b)
   assert.ok(route.length&&route.every(id=>paths.nodes[id][1]===8),'lost pavement '+a+' to '+b)
 }
}
for(const {ref,moving} of hallBank.flights){
 const ascending=paths.edge('f'+ref,'t'+ref)
 assert.equal(ascending.ref,ref)
 assert.equal(ascending.type,moving?'escalator':'stairs')
 if(moving)assert.equal(paths.edge('t'+ref,'f'+ref),undefined)
}
for(const [from,to] of [['base7','hall'],['hall','base7']])
 assert.ok(paths.route(from,to).includes('hall7'),'disconnected Wandelhalle stair')
console.log('Six island lengths, heights, edges, sections, spawns and routes checked')

// Inspect the actual chord spacing, including halfway along each
// segment. Edges should stay parallel through the approach bends.
for(const [n,line] of lines){
 const cuts=railSamples(line)
 for(let i=1;i<cuts.length;i++){
   const a=trackSection(line.axis,cuts[i-1]),b=trackSection(line.axis,cuts[i])
   const [x,z]=a(0),[u,v]=b(0),span=Math.hypot(x-u,z-v)
   const head=railOffset-railHalfHead
   for(const at of [a,b]){
     const [l,h]=at(-head),[r,k]=at(head)
     const gap=((r-l)*(v-z)-(k-h)*(u-x))/span
     assert.ok(Math.abs(gap-1.435)<.002,'Rail head spacing '+gap+' on '+n)
   }
 }
}

// The city model includes the old southern canopy starts underneath
// the bridge. Only test surveyed points retained beyond the new cut.
{
 const data=readFileSync(repo+'public/lod3/district.bin')
 const {mesh,meta,keys}=decode(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),true)
 const position=mesh.geometry.attributes.position
 for(const {id,n,sections} of platformRoofs){
   const measured=[]
   for(let i=0;i<position.count;i++)
     if(meta.ids[keys[Math.floor(i/3)]>>2]===id)measured.push(new Vector3().fromBufferAttribute(position,i))
   const anchors=n===7?sections.flat():n===11?sections.slice(1).flat():
     [...sections.slice(1,-1).map(row=>row.at(-1)),...sections.at(-1)]
   for(const point of anchors)assert.ok(measured.some(p=>p.distanceTo(new Vector3(...point))<.002),
     'LoD3 roof '+id+' missing anchor '+point)
   console.log('Checked',anchors.length,'roof anchors on',n+'/'+(n+1))
 }
}

// Check the actual station triangles, including instanced columns and
// handrails. Sweep an illustrative train envelope along each plan chord.
// Shear X by each chord's slope to reduce the test to a box intersection.
const halfGauge=1.57,bins=new Map(),cell=z=>Math.floor(z/4)
for(const [n,{axis,start,end}] of lines){
 const zs=samples(start+.3,end-.3,1)
 for(let j=1;j<zs.length;j++){
   const a=zs[j-1],b=zs[j],x=axis(a),u=axis(b),slope=(u-x)/(b-a)
   const r=halfGauge*Math.hypot(1,slope),height=n<5?4.1:4.7
   const other=lines.get(n+1)
   if(other&&a>other.start&&a<other.end){
     const join=junctions.find(j=>Math.min(j.into,j.n)===n&&a<j.open)
     if(join){
       // The two axes must converge continuously, without crossing.
       const d=x-other.axis(a)
       assert.ok(d>=0&&u-other.axis(b)>d,'folded turnout '+n+' Z='+a)
       assert.equal(axis(join.start),other.axis(join.start))
     }else assert.ok((x-other.axis(a))/Math.hypot(1,slope)>3.75,'track spacing at '+n+' Z='+a)
   }
   const bounds=new Box3(new Vector3(-r,.15,a),new Vector3(r,height,b))
   for(let k=cell(a);k<=cell(b);k++){
     if(!bins.has(k))bins.set(k,[])
     bins.get(k).push({n,a,b,x,slope,bounds,left:Math.min(x,u)-r,right:Math.max(x,u)+r})
   }
 }
}
// A coach follows the chord between bogies. Its ends swing farther
// out than the body half-width, particularly on the S-Bahn curves.
function checkCoaches(group){
 const matrix=new Matrix4(),v=new Vector3()
 const tracks=consists.map(([n])=>[n,lines.get(n).axis])
 const seen=new Set()
 group.traverse(mesh=>{
   if(!mesh.isInstancedMesh)return
   const pos=mesh.geometry.attributes.position
   for(let id=0;id<mesh.count;id++){
     mesh.getMatrixAt(id,matrix)
     matrix.premultiply(mesh.matrixWorld)
     const {x,z}=v.setFromMatrixPosition(matrix)
     const [n,axis]=tracks.find(([,fn])=>Math.abs(x-fn(z))<2.1)||[]
     assert.ok(axis,'Coach not on a track at '+[x,z])
     seen.add(n)
     for(let i=0;i<pos.count;i++){
       const {x,y,z}=v.fromBufferAttribute(pos,i).applyMatrix4(matrix)
       const width=Math.abs(x-axis(z))/Math.hypot(1,axis(z+.5)-axis(z-.5))
       assert.ok(width<halfGauge&&y>=-.001&&y<(n<5?4.1:4.7),'Coach outside envelope '+n+' at '+[x,y,z])
     }
   }
 })
 assert.equal(seen.size,consists.length)
}
function checkGauge(walk){
 const scene=new Scene(),groups=station(scene,walk)
 scene.updateMatrixWorld()
 checkCoaches(groups.trains)
 const conflicts=new Map()
 const matrix=new Matrix4(),box=new Box3(),bounds=new Box3()
 const triangle=new Triangle(),local=new Triangle()
 for(const [name,group] of Object.entries(groups)){
   if(name==='trains')continue
   group.traverse(mesh=>{
     if(!mesh.isMesh)return
     const g=mesh.geometry,pos=g.attributes.position
     if(!g.boundingBox)g.computeBoundingBox()
     const point=(v,i)=>v.fromBufferAttribute(pos,g.index?g.index.getX(i):i).applyMatrix4(matrix)
     for(let id=0;id<(mesh.isInstancedMesh?mesh.count:1);id++){
       matrix.identity()
       if(mesh.isInstancedMesh)mesh.getMatrixAt(id,matrix)
       matrix.premultiply(mesh.matrixWorld)
       box.copy(g.boundingBox).applyMatrix4(matrix)
       if(box.min.y>4.7||box.max.y<.15)continue
       for(let i=0;i<(g.index||pos).count;i+=3){
         point(triangle.a,i);point(triangle.b,i+1);point(triangle.c,i+2)
         bounds.makeEmpty().expandByPoint(triangle.a).expandByPoint(triangle.b).expandByPoint(triangle.c)
         if(bounds.min.y>4.7||bounds.max.y<.15)continue
         for(let k=cell(bounds.min.z);k<=cell(bounds.max.z);k++){
           for(const t of bins.get(k)||[]){
             if(bounds.min.x>t.right||bounds.max.x<t.left||bounds.min.z>t.b||bounds.max.z<t.a)continue
             local.copy(triangle)
             for(const v of [local.a,local.b,local.c])v.x-=t.x+(v.z-t.a)*t.slope
             if(!t.bounds.intersectsTriangle(local))continue
             const key=name+' '+mesh.parent.name+' · Gleis '+t.n
             if(!conflicts.has(key))conflicts.set(key,'Z '+t.a.toFixed(2)+' X '+t.x.toFixed(2)+' '+g.type+' '+id)
           }
         }
       }
     }
   })
 }
 assert.deepEqual([...conflicts],[],[...conflicts].join('\n'))
 console.log('All 14 rail envelopes clear in',walk?'Walk':'overview')
}
checkGauge(false)
checkGauge(true)
