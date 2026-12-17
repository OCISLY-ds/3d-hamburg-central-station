import * as T from 'three'
import {workshop} from '../core/workshop.js'
import {lines} from '../plans/platform-plan.js'
import {coachSide} from '../core/finishes.js'

const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
const up=new T.Vector3(0,1,0),yaw=a=>new T.Quaternion().setFromAxisAngle(up,a)
const wheel=new T.CylinderGeometry(.39,.39,.19,16).rotateZ(Math.PI/2)
const steel=0x45535b,dark=0x25292e,silver=0x9ca5a6,glazing=0x162632
const light=new T.MeshBasicMaterial({color:0xfffce4})

// Representative, stationary trains. Their distribution is illustrative.
export const consists=[
 [4,-70,7,'suburban'],[6,-85,8,'express'],[8,-99,6,'regional'],
 [12,-53,7,'express'],[14,-100,4,'regional'],[2,-61,6,'suburban']
]

// Taper the nose towards the windscreen, with a round-over at the roof.
// Each ring gives its height, half-width and forward projection.
function nose(rings){
 const position=[],tri=[]
 for(const [y,r,d] of rings){
   const i=position.length/3
   for(const [x,z] of [[-r,0],[-r*.92,d*.67],[-r*.71,d],[r*.71,d],[r*.92,d*.67],[r,0]])
     position.push(x,y,z)
   if(i)for(let k=i;k<i+5;k++)tri.push(k-6,k-5,k,k,k-5,k+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setIndex(tri);g.computeVertexNormals()
 return g
}

export function rollingStock(){
 const shop=workshop('Illustrative trains')
 const styles=new Map()
 for(const [n,start,count,kind] of consists){
   const express=kind==='express',double=kind==='regional'
   const top=double?4.15:3.37,paint=express?0xecebe6:0xd73135
   const deck=double?2.54:1.98
   if(!styles.has(kind))styles.set(kind,{
     skin:typeof document!=='undefined'&&coachSide(kind),
     skirt:nose([[.48,1.04,1.05],[.77,1.37,1.44],[1.24,1.43,1.64],[deck,1.43,1.53]]),
     front:nose([[deck,1.43,1.53],[top-.25,1.33,.96],[top,1.24,.74]]),
     cap:nose([[top,1.24,.74],[top+.22,1.1,.42],[top+.31,.8,0]])
   })
   const {skin,skirt,front,cap}=styles.get(kind)
   const {axis}=lines.get(n)
   let z=start
   for(let i=0;i<count;i++){
     // A rigid coach lies on the chord between the bogies, even on a
     // curved platform. Advance by one car pitch along the running line.
     const a=axis(z-7),b=axis(z+7),angle=Math.atan2(b-a,14)
     const c=Math.cos(angle),s=Math.sin(angle)
     const at=(x,y,v)=>[(a+b)/2+c*x+s*v,y,z+c*v-s*x]
     const part=(x,h,v,w,t,d,col,geo=cube,rot=0)=>
       shop.part(geo,at(x,h,v),[w,t,d],col,yaw(angle+rot))
     const end=i===0?-1:i===count-1?1:0
     const length=end?18.92:20.48,mid=-end*.78
     part(0,.724,mid,2.71,.31,length,dark)
     part(0,.43,0,2.12,.52,10.05,steel)
     for(const v of [-7,7]){
       part(0,.49,v,2.13,.37,2.95,dark)
       for(const t of [-1,1])for(const x of [-.78,.78])
         part(x,.39,v+t*1.04,1,1,1,0x353639,wheel)
     }
     part(0,(top+.8)/2,mid,2.87,top-.8,length,paint)
     for(const x of [-1,1]){
       if(skin)part(x*1.44,(top+.8)/2,mid,length,top-.8,1,skin,plane,x*Math.PI/2)
       part(x*1.33,top+.035,mid,.174,.13,length,0x9ea5a8)
       part(x*1.345,.727,mid,.11,.14,length-.16,silver)
     }
     part(0,top+.083,mid,2.65,.18,length,0x8c9498)
     part(0,top+.205,mid,2.27,.127,length-.08,silver)
     for(const sign of [-1,1]){
       part(0,top+.332,mid+sign*5.7,1.77,.17,3.07,0x7d878d)
       for(let j=-3;j<=3;j++)part(0,top+.424,mid+sign*5.7+j*.32,1.51,.02,.161,steel)
     }
     if(i<count-1){
       part(0,2.09,10.51,2.24,2.44,.62,dark)
       for(const v of [10.33,10.5,10.67])part(0,2.1,v,2.35,2.51,.09,steel)
     }
     if(end){
       const face=end<0?Math.PI:0,join=mid+end*length/2
       for(const [geo,col] of [[skirt,paint],[front,glazing],[cap,steel]])
         part(0,0,join,1,1,1,col,geo,face)
       for(const side of [-1,1]){
         part(side*.83,1.47,join+end*1.596,.34,.21,.098,dark)
         part(side*.83,1.47,join+end*1.65,.218,.116,.031,light)
       }
       part(0,deck+.11,join+end*1.48,.63,.1,.047,steel)
       part(0,.66,join+end*1.39,.71,.37,.57,dark)
       part(0,.87,join+end*1.6,1.84,.086,.14,steel)
     }
     z+=21*Math.cos(Math.atan2(axis(z+21)-axis(z),21))
   }
 }
 return shop.finish()
}
