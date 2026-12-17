import * as T from 'three'
import clip from 'polygon-clipping'
import {southSlab,southRails} from '../plans/suedsteg-plan.js'
import {moePassage,suedsteg} from './suedsteg.js'
import {nordDeck} from '../plans/wandelhalle-plan.js'
import {platforms,suburbanBank} from '../plans/platform-plan.js'
import {guardOpenings} from '../plans/stairwells.js'
import {rect} from '../plans/access-plan.js'
import {interchange} from './interchange.js'

// Shared rail-level overpasses. The S-Bahn projection on the east
// continues to the separate street deck over the tunnel.
export function bridgeFloors(islands){
 return [[nordDeck(islands,-110).outline],[southSlab],
   rect(63,-85,42,50),rect(49.5,-46,15,28),rect(52,-55,12,10),rect(suburbanBank.lift,suburbanBank.z,3,3),
   rect(70,-52,26,26),rect(70,67,26,14)]
}

export function concourses({box,walk,wells,use,islands,network,steel,white}){
 use('bridges')
 const tile=0xe7ded0
 const points=ring=>ring.map(([x,z])=>new T.Vector2(x,-z))
 const cuts=wells.filter(w=>w.level===8).map(({left,right,near,far})=>rect((left+right)/2,(near+far)/2,right-left,far-near))
 function plate(polys){
   const shapes=clip.difference(clip.union(...polys),...cuts).map(([ring,...holes])=>{
     const shape=new T.Shape(points(ring))
     shape.holes=holes.map(r=>new T.Path(points(r)))
     return shape
   })
   const slab=new T.ExtrudeGeometry(shapes,{depth:walk?1.26:1.3,bevelEnabled:false})
   box(0,6.7,0,1,1,1,walk?0x686b72:tile,0,0,slab.rotateX(-Math.PI/2))
 }
 const floors=bridgeFloors(islands)
 if(walk)floors.push(rect(73,30,32,248))
 plate(floors)
 // Short section of the far pavement for the open cutaway views.
 if(!walk){
   use('bridgeRim')
   plate([[[[-63,104],[53,112.3],[53,117],[-63,108.72]]]])
   use('bridges')
 }
 function guard([[a,l],[b,r]]){
   const length=Math.hypot(b-a,r-l),angle=Math.atan2(l-r,b-a)
   for(const [h,t] of [[.14,.18],[.88,.055],[1.06,.08]])
     box((a+b)/2,8+h,(l+r)/2,length,t,.085,steel,0,0,undefined,angle)
   const count=Math.ceil(length/.18)
   for(let i=0;i<=count;i++)box(a+(b-a)*i/count,8.52,l+(r-l)*i/count,.04,1.04,.04,steel)
 }
 for(const segment of [...nordDeck(islands).rails,...southRails])guard(segment)
 guard([[42,-51],[42,-32]])
 guard([[42,-32],[suburbanBank.lift-1.5,-32]])
 guard([[suburbanBank.moving+1,-32],[57,-32]])
 // Paired front 3/4 flights reach the leading edge and have their
 // own side rails. The guard follows the other openings on the deck.
 guardOpenings(box,wells,8,-62,84,-110,90,steel)

 // The −1 drawing distinguishes the round pier row under the east
 // end of the hall from the rectangular supports under the other bays.
 // Read the bases of the symbols, allowing for the map's raised faces.
 const round=new T.CylinderGeometry(.5,.5,1,16)
 function column(x,z,h,w,d,geo,top=6.7){
   box(x,(h+top)/2,z,w,top-h,d,0x959387,0,0,geo)
   box(x,h+.22,z,w+.14,.45,d+.14,0x646867,0,0,geo)
   for(const y of [h+.47,top-.47,top-.3])
     box(x,y,z,w+.073,.092,d+.073,steel,0,0,geo)
   box(x,top-.14,z,w+.38,.29,d+.49,0x666961)
 }
 for(const {n,h,axis} of platforms){
   if(n===3){
     // Ten piers continue to the north tip. The two shorter rows on
     // the DB plan align with the strip between the two stair banks.
     for(const z of [-87.2,-81.6,-77.7,-71.1,-64.4,-57.9,-52.5,-47.1,-41.7,-36.2])
       column(axis(z)-.31,z,h,.735,.735,round)
     for(const z of [64.1,67.6])column(axis(z),z,h,.33,.33,round)
   }
   if(n===7){
     for(const z of [-122.1,-114,-107.6])column(axis(z),z,h,.83,1.57,undefined,z< -110?6.84:6.7)
     column(axis(-88.5),-88.5,h,.45,1.08)
     column(axis(-55.6),-55.6,h,.94,1.12)
   }
   if(n===11)column(axis(-54.2),-54.2,h,.89,1.02)
   if(n===13){
     for(const z of [-83.1,-72.6,-63.7,-53.5])column(axis(z),z,h,.82,.92)
     column(axis(-57.8)+1.4,-57.8,h,.69,.76)
   }
 }
 moePassage(box,walk)
 use('shops')
 suedsteg({box})
 interchange({box,use,network,steel,white,tile,walk,wells})
}
