import {metroPlatforms} from '../plans/access-plan.js'
import {hallMap} from '../plans/hall-map.js'
import * as T from 'three'
import {board,surface} from '../core/finishes.js'

// Low-detail finishes attached to the real transfer geometry. Keep ceilings
// out of the map so that the level changes remain visible.
export function mapFinishes(paths){
 const root=new T.Group(),geo=new T.PlaneGeometry()
 function panel(x,y,z,w,h,angle,mat,repeat=1){
   const g=repeat===1?geo:geo.clone()
   if(g!==geo){
     const uv=g.attributes.uv
     for(let i=0;i<4;i++)uv.setX(i,uv.getX(i)*repeat)
   }
   const m=new T.Mesh(g,mat)
   m.position.set(x,y,z);m.rotation.y=angle;m.scale.set(w,h,1)
   root.add(m)
 }
 const n=paths.nodes
 for(const [[x,y,z],end,side] of metroPlatforms(n)){
   const title=y===-11.2?'Hauptbahnhof Nord':'Hauptbahnhof Süd'
   const col=y===-11.2?'#eae4df':side?'#969e49':'#adced4'
   const dx=end[0]-x,dz=end[2]-z,angle=-Math.atan(dz/dx)
   // Stop short of the end landings, in particular the three parallel
   // stairs beside the westbound Nord lift.
   const len=Math.hypot(dx,dz)
   for(const s of side?[side]:[-1,1]){
     const offset=(side?7:9)*s,cx=x+dx/2+offset*Math.sin(angle),cz=z+dz/2+offset*Math.cos(angle)
     const face=angle+(s>0?Math.PI:0)
     panel(cx,y+1.35,cz,len,3.8,face,surface(col,12,16),len/3)
     for(let j=-len/2+6;j<len/2;j+=13){
       panel(cx+j*Math.cos(angle)-.04*s*Math.sin(angle),y+1.85,cz-j*Math.sin(angle)-.04*s*Math.cos(angle),4.4,.62,face,board(title,'','#fffdf7','#192331'))
     }
   }
 }
 for(const {a,b,type} of paths.edges){
   if(type!=='passage')continue
   // The halls share open floors, not walls between neighboring route edges.
   if(['split','turn','fork','upper3','fork3','bend','bend1','underTurn','halleA','westFork'].includes(a)&&b!=='westLanding')continue
   const [x,y,z]=n[a],[u,,v]=n[b],angle=Math.atan2(u-x,v-z)
   const len=Math.hypot(u-x,v-z)-6
   if(len<1)continue
   for(const s of [-1,1]){
     const facing=angle-s*Math.PI/2
     panel((x+u)/2+s*2.39*Math.cos(angle),y+1.54,(z+v)/2-s*2.39*Math.sin(angle),len,3.1,facing,surface('#d9d6cb',12,14),len/3)
   }
 }
 hallMap(root)
 return root
}
