import assert from 'node:assert/strict'
import {Scene,Raycaster,Vector3} from 'three'
import {dammBanks,dammStair} from '../src/plans/suedsteg-plan.js'
import {hallBank} from '../src/plans/wandelhalle-plan.js'
import {station,paths,islands} from '../src/model.js'

// Test the actual overview meshes, independently of the walkable floor model.
const scene=new Scene()
const {bridges,bridgeRim,sub,base,street,sFlights}=station(scene)
scene.updateMatrixWorld()
const down=new Vector3(0,-1,0)
const ray=new Raycaster()
function deckAt(meshes,x,y,z,depth){
 ray.set(new Vector3(x,y+.13,z),down)
 ray.far=depth+.13
 return ray.intersectObjects(meshes).length>0
}
let checked=0
for(const {a,b,type,ref} of paths.edges){
 if(!['stairs','escalator'].includes(type)||dammStair(ref))continue
 const [lo,hi]=[a,b].map(id=>new Vector3(...paths.nodes[id])).sort((p,q)=>p.y-q.y)
 if(hi.y!==paths.nodes.p1[1]&&lo.y!==paths.nodes.p1[1])continue
 const meshes=hi.y===8?[bridges,street]:[sub,base]
 const toward=lo.clone().sub(hi)
 // Sample across the tread and through the slab, including the tile grid.
 for(const drop of [.35,.9,1.65,2.4]){
   const p=hi.clone().addScaledVector(toward,drop/(hi.y-lo.y))
   for(const side of [-.55,0,.55]){
     assert.ok(!deckAt(meshes,p.x+side,hi.y,p.z,Math.min(drop-.15,1.8)),ref+' obstructed at '+p.toArray())
   }
 }
 const landing=hi.clone().addScaledVector(toward,-.45/Math.abs(toward.z))
 assert.ok(deckAt(hi.y===8?[bridges,bridgeRim]:meshes,landing.x,hi.y,landing.z,.16),ref+' missing landing')
 checked++
}
assert.equal(checked,15)
for(const z of [63.5,65,68.4,71.5])assert.ok(deckAt([bridges],70,8,z,.16))
console.log('Openings and landings checked for',checked,'S-Bahn flights')

// Check the relocated mainline stair mouths against the overview deck.
for(const [n] of islands){
 if(n<5)continue
 const [x,y,z]=paths.nodes['ntop'+n]
 const inset=paths.edge('nfoot'+n,'ntop'+n).halfWidth-.25
 for(const side of [-inset,0,inset]){
   assert.ok(deckAt([bridges],x+side,y,z-.4,.16),'Missing Nordsteg landing '+n)
   assert.ok(!deckAt([bridges],x+side,y,z+.6,1.4),'Deck overlaps flight '+n)
   assert.ok(deckAt([sFlights],x+side,y,z+.6,.6),'Missing top treads '+n)
 }
}
const northEscalators=paths.edges.filter(e=>e.type==='reversible'&&e.a.startsWith('nEsc'))
assert.equal(northEscalators.length,5)
for(const {b} of northEscalators){
 const [x,y,z]=paths.nodes[b]
 for(const dx of [-.5,0,.5]){
   assert.ok(deckAt([bridges],x+dx,y,z-.4,.16),b+' missing landing')
   assert.ok(!deckAt([bridges],x+dx,y,z+.6,1.4),b+' obstructed')
   assert.ok(deckAt([sFlights],x+dx,y,z+.6,.6),b+' missing tread')
 }
}
console.log('Mainline Nordsteg landings, stairs and escalators checked')

// The two oblique flights behind the arcade pass through the deck.
// Check the actual moving axes for the full width of the tread path.
for(const {ref} of hallBank.flights){
 const hi=new Vector3(...paths.nodes['t'+ref]),lo=new Vector3(...paths.nodes['f'+ref])
 const across=new Vector3(hi.z-lo.z,0,lo.x-hi.x).normalize()
 for(const du of [-.42,0,.42]){
   for(const drop of [.4,1.3,2.4,3.8]){
     const p=hi.clone().lerp(lo,drop/(hi.y-lo.y)).addScaledVector(across,du)
     assert.ok(!deckAt([bridges,street],p.x,8,p.z,1.38),ref+' covered stair at '+p.toArray())
     assert.ok(deckAt([sFlights],p.x,p.y+.13,p.z,.34),ref+' missing tread at '+p.toArray())
   }
   assert.ok(deckAt([bridges],hi.x+du,8,hi.z+.48,.18),ref+' missing arcade landing')
 }
}
console.log('Wandelhalle 7/8 landing and both openings checked')

// Both lanes of the three divided stairs and both flat intermediate
// landings of every flight must be supported independently of the deck.
let lanesChecked=0
for(const {n,ref,at,profile,lanes} of dammBanks){
 const edges=paths.edges.filter(e=>e.ref===ref)
 assert.equal(edges.length,lanes.length*3)
 for(const lane of lanes){
   for(const du of [-.54,0,.54]){
     const [a,y,b]=at(lane+du,8,-.52)
     assert.ok(deckAt([bridgeRim],a,y,b,.2),'missing bridge landing '+n)
     for(let j=1;j<profile.length;j++){
       const [p,h]=profile[j-1],[q,k]=profile[j]
       for(let i=0;i<32;i++){
         const t=(i+.5)/32
         const [x,y,z]=at(lane+du,h+(k-h)*t,p+(q-p)*t)
         assert.ok(deckAt([sFlights],x,y+.12,z,.36),'missing stair or rest '+n)
         assert.ok(!deckAt([sFlights,bridgeRim],x,y+1.93,z,1.56),'blocked flight '+n)
       }
     }
   }
   lanesChecked++
 }
}
assert.equal(lanesChecked,8)
console.log('Steintordamm landings and clearances checked for',lanesChecked,'lanes')
