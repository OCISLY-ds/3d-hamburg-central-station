import * as T from 'three'
import {workshop} from '../core/workshop.js'
import {platforms,lines,samples} from '../plans/platform-plan.js'

const iron=0x3a4447,edge=0x777e81,cable=0x39362f
const lamp=new T.MeshBasicMaterial({color:0xfff9e4})
const spans=[-35,-15,5,25,45]

// Approximate wirework at the pitch of the main trusses. The upper
// support wire sags between hangers. The contact strip stays level.
function wire(shop,n,anchors){
 const {beam}=shop,{axis,start,end}=lines.get(n)
 const posts=[start,...anchors.filter(z=>z>start&&z<end),end]
 for(let j=1;j<posts.length;j++){
   const a=posts[j-1],b=posts[j]
   const zs=samples(a,b,4.2)
   let contact,upper
   for(const [i,z] of zs.entries()){
     const t=(z-a)/(b-a),x=axis(z)
     const low=[x,5.23,z],high=[x,5.99-1.42*t*(1-t),z]
     if(i){
       beam(contact,low,.036,cable)
       beam(upper,high,.026,cable)
     }
     if(i||j===1)beam(low,high,.022,cable)
     contact=low;upper=high
   }
 }
}

function bridges(shop){
 const {box,beam}=shop
 // The street bridge has a higher soffit than the concourse slab.
 // Keep the cross members away from the access and lift openings.
 for(const z of [-134,-125,-116,-106,-83,-75,87,95,103]){
   const h=z< -110?6.84:z<0?6.7:7.08
   const left=lines.get(14).axis(z)-1.9,right=lines.get(3).axis(z)+1.9
   box((right+left)/2,h-.17,z,right-left,.34,.23,iron)
   box((right+left)/2,h-.37,z,right-left,.082,.66,edge)
   for(const n of [4,6,8,10,12]){
     const x=(lines.get(n).axis(z)+lines.get(n+1).axis(z))/2
     box(x,h/2-.31,z,.46,h-.02,.62,iron)
     box(x,.08,z,.84,.76,.98,0x776e63)
     box(x,h-.63,z,1.63,.43,.81,iron)
     for(const side of [-1,1])beam([x,h-1.67,z],[x+side*1.35,h-.39,z],.18,edge)
   }
   for(const {n,axis,left,right} of platforms){
     if(n===1)continue
     const x=axis(z)
     for(const s of [-1,1]){
       const u=x+s*(right(z)-left(z))*.29
       box(u,h-.54,z,.32,.22,4.26,iron)
       box(u,h-.66,z,.18,.062,4.09,lamp)
     }
   }
 }
}

// Anchor the suspended section boards to paired lighting carriers. The
// extra supports are visible in Exterior and Walk. Opening the cutaway
// removes them together with the cross spans and canopy ironwork.
function shed(shop){
 const {box,beam}=shop
 for(const z of spans){
   for(const h of [7.6,9.95])beam([-36.5,h,z],[36.5,h,z],.049,iron)
   for(const x of [-35,35])beam([x,7.6,z],[x,9.95,z],.085,iron)
   for(let n=5;n<=12;n++){
     const x=lines.get(n).axis(z)
     beam([x,6,z],[x,9.95,z],.048,iron)
     beam([x-.51,6,z],[x+.51,6,z],.064,iron)
     for(let i=0;i<5;i++)box(x,6.42+.069*i,z,.116,.032,.116,0x726249)
   }
 }
 for(const p of platforms){
   if(p.n<5)continue
   const {axis,n}=p
   const zs=samples(-35,45,5)
   for(const dx of [-1.75,1.75]){
     for(let j=1;j<zs.length;j++){
       const a=zs[j-1],b=zs[j],x=axis(a)+dx,u=axis(b)+dx
       beam([x,6.66,a],[u,6.66,b],.087,iron)
       if(j%2)beam([x,6.59,a+.14],[u,6.59,b-.14],.081,lamp)
     }
     for(const z of spans){
       const x=axis(z)+dx
       const top=n===13?13.25:7.61
       beam([x,6.66,z],[x,top,z],.044,iron)
     }
   }
   if(n===13)for(const x of [-48.12,-44.5])beam([x,13.25,-36],[x,13.25,51],.14,iron)
 }
}

// Approximate steel support frames beyond the two road bridges. Use
// pairs of legs clear of the two outer rails of each diverging bundle.
function yard(shop,z,first,last){
 const {axis:east}=lines.get(first),{axis:west}=lines.get(last)
 const a=west(z)-2.36,b=east(z)+2.36
 const {box,beam}=shop
 for(const x of [a,b]){
   box(x,.18,z,.73,.96,.72,0x847e73)
   for(const dx of [-.19,.19])box(x+dx,4,z,.092,8.35,.31,iron)
   for(let i=0;i<10;i++)beam([x-.19,.76*i+.43,z],[x+.19,.76*i+1.19,z],.075,edge)
 }
 for(const y of [7.39,8.01])beam([a,y,z],[b,y,z],.115,iron)
 const count=Math.ceil((b-a)/1.18)
 for(let i=0;i<count;i++){
   const x=a+(b-a)*i/count
   beam([x,i%2?7.39:8.01,z],[a+(b-a)*(i+1)/count,i%2?8.01:7.39,z],.07,iron)
 }
 for(let n=first;n<=last;n++){
   if(z<lines.get(n).start||z>lines.get(n).end)continue
   const x=lines.get(n).axis(z)
   beam([x,5.99,z],[x,7.4,z],.085,iron)
   beam([x-.6,5.99,z],[x+.6,5.99,z],.068,edge)
 }
}

export function overhead(){
 const shop=workshop('Platform lighting and overhead lines')
 const yardSpans=[
   [-318,5,14],[-282,5,14],[-246,5,14],[-183,5,14],[-151,5,14],
   [143,5,9],[143,10,14],[178,5,9],[178,10,14],[212,5,9],[212,10,14],
   [239,5,9],[246,10,14],[278,10,14],[317,10,14]
 ]
 const anchors=[-134,-116,-95,-75,-55,...spans,64,85,103,116]
 for(let n=5;n<=14;n++){
   const outside=yardSpans.filter(([,a,b])=>n>=a&&n<=b).map(([z])=>z)
   wire(shop,n,[...anchors,...outside].sort((a,b)=>a-b))
 }
 for(const args of yardSpans)yard(shop,...args)
 bridges(shop)
 shed(shop)
 return shop.finish()
}
