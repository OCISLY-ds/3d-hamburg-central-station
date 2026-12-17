import * as T from 'three'

const tyre=new T.CylinderGeometry(1,1,1,18).rotateZ(Math.PI/2)
const rubber=0x202126,hub=0x9ca1a5,glass=0x374756,lamp=0xe7ece7,red=0xad3431

export function wheels(shop,x,z,track,offsets,r,floor=0){
 for(const d of [-1,1])for(const offset of offsets){
   for(const [w,radius,color] of [[.25,r,rubber],[.264,r*.64,hub],[.27,r*.41,0x535960],[.276,r*.22,hub]]){
     shop.part(tyre,[x+track*d,floor+r,z+offset],[w,radius,radius],color)
   }
 }
}

// Build the body as a stack of chamfered rings. Vary the rear slope
// and roof line across the row of cars on the service bridge.
export function parked(shop,x,z,color,style){
 const {sheet,box,beam}=shop
 const van=style===2,estate=style===1
 const top=van?2.04:estate?1.63:1.47
 const back=van?-1.98:estate?-1.84:-1.22
 const front=van?.97:.58
 function ring(y,w,a,b,k){
   return [[-w,a+k],[k-w,a],[w-k,a],[w,a+k],[w,b-k],[w-k,b],[k-w,b],[-w,b-k]]
     .map(([u,v])=>[x+u,y,z+v])
 }
 const layers=[ring(.21,.82,-2.05,2,.19),ring(.38,.93,-2.2,2.13,.19),ring(.74,.92,-2.14,2.09,.22),
   ring(.95,.9,-2.09,1.51,.19),ring(top-.07,.77,back,front,.14),ring(top,.72,back+.12,front-.13,.15)]
 for(let i=1;i<layers.length;i++){
   const a=layers[i-1],b=layers[i]
   for(let j=0;j<8;j++){
     const n=(j+1)%8
     sheet(a[j],a[n],b[n],b[j],i===1?rubber:i===4?glass:color)
     if(i===4)beam(a[j],b[j],.084,color)
   }
 }
 const roof=layers.at(-1)
 for(let j=1;j<7;j++)sheet(roof[0],roof[j],roof[j+1],roof[0],color)
 for(const d of [-1,1]){
   const edge=(t,u)=>[x+d*(.9-.13*t),.95+t*(top-1.02),z+u]
   for(const u of [-.26,back+.42])beam(edge(0,u),edge(1,u),.09,color)
   box(x+d*.91,.84,z+.02,.034,.05,.22,hub)
   box(x+d*.94,1.03,z+1,.245,.14,.15,color)
   box(x+d*.59,.636,z+2.123,.42,.148,.066,lamp)
   box(x+d*.61,.69,z-2.161,.37,.198,.087,red)
   if(estate)box(x+d*.62,top+.036,z-.62,.048,.077,2.06,hub)
 }
 box(x,.49,z-2.186,.44,.115,.035,lamp)
 box(x,.626,z+2.12,.744,.216,.04,rubber)
 box(x,.475,z+2.15,.502,.123,.064,lamp)
 wheels(shop,x,z,.836,[-1.42,1.36],van?.357:.324,.021)
}
