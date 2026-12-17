import {section,masonry,cap,sash,arcade} from '../core/masonry.js'

const stone=0xae987a,trim=0xc0ad92,sill=0x897761,slate=0x484448,iron=0x33373b
const white=0xe5e2d9,pi=Math.PI

// The zinc eaves roll over the attic. The two offsets are independent
// because the attic is set back from the lower cornice.
export function rolled(shop,w,y,z,depth){
 const {beam,sheet,box}=shop
 const line=[[0,0],[.58,.44],[1.13,.91],[1.5,1.52],[1.61,1.99]]
 const p=(i,x)=>[x,y+line[i][0],z-line[i][1]]
 for(let j=1;j<line.length;j++){
   sheet(p(j-1,-w/2),p(j-1,w/2),p(j,w/2),p(j,-w/2),slate)
   for(let x=-w/2;x<=w/2;x+=.74)beam(p(j-1,x),p(j,x),.047,iron)
   for(const x of [-w/2,w/2])sheet(p(j-1,x),p(j,x),[x,y,z-line[j][1]],[x,y,z-line[j-1][1]],sill)
 }
 box(0,y,z,w,.16,.29,iron)
 box(0,y+1.62,z-1.99,w,.16,.24,iron)
 box(0,y+1.51,z-1.97-depth/2,w,.23,depth,0x646263)
}

// Arched lights over the service doors. The band below each fanlight
// projects on steel ribs, with the upper sashes cut to the segmental arch.
function loadingBay(shop,x){
 const {beam,box,pane,sheet}=shop
 const r=3.09,spring=4.07
 const point=(i,offset=0,z=.08)=>[x-(r+offset)*Math.cos(i*pi/32),spring+(2.51+offset)*Math.sin(i*pi/32),z]
 box(x,2.1,.056,6.27,4.2,.15,iron)
 for(let i=0;i<32;i++){
   const a=point(i),b=point(i+1)
   sheet(a,b,[b[0],spring,.08],[a[0],spring,.08],iron)
   beam(point(i,.17,.13),point(i+1,.17,.13),.34,i%3?stone:trim,.28)
   beam(point(i,.36,.15),point(i+1,.36,.15),.066,sill)
   beam(point(i,0,.2),point(i+1,0,.2),.098,iron)
 }
 box(x,6.8,.24,.31,.52,.32,trim)
 for(let i=-2;i<=2;i++){
   const mid=x+i*1.21
   const top=u=>spring+2.49*Math.sqrt(1-((u-x)/r)**2)
   const a=mid-.525,b=mid+.525
   pane([a,4,.146],[b,4,.146],[b,top(b),.146],[a,top(a),.146],-.78)
   for(const u of [a,mid,b]){
     beam([u,4,.17],[u,top(u),.17],u===mid?.027:.069,white)
   }
   for(const h of [4.1,5.02,5.15])if(top(a)>h&&top(b)>h)box(mid,h,.18,1.09,.046,.048,white)
 }
 for(const d of [-1,1]){
   const u=x+d*2.06
   box(u,1.4,.155,1.95,2.75,.084,0x74777b)
   for(let j=0;j<7;j++)box(u,1.14+j*.19,.211,1.39,.128,.029,0x343b42)
   box(x+d*.49,1.43,.166,.93,2.8,.09,0x898c8d)
   sash(shop,x+d*.49,1.95,.16,.59,1.23)
   box(x+d*.11,1.13,.31,.047,.44,.081,white)
 }
 sheet([x-r,2.81,.49],[x+r,2.81,.49],[x+r,4.05,.14],[x-r,4.05,.14],slate)
 for(let j=-6;j<=6;j++)beam([x+j*.51,2.81,.5],[x+j*.51,4.05,.15],.059,iron)
 box(x,2.8,.34,6.31,.13,.5,iron)
}

// North-facing chords run from east to west so the local +Z normal
// points out into the yard. The two service wings have different bearings.
export function serviceWing(root,name,east,west,attic=9.73){
 section(root,name,east,west,(shop,w)=>{
   const {box,beam}=shop
   masonry(shop,0,0,0,w,7.29,11.8)
   masonry(shop,0,7.29,-.19,w,attic-7.29,11.61)
   for(const y of [.29,7.29,7.43])box(0,y,.07,w,.143,.26,sill)
   for(let i=-1;i<=1;i++)loadingBay(shop,i*w/3)
   for(const d of [-1,1]){
     const x=d*w/6
     sash(shop,x,5.06,0,1.28,1.74)
     box(x,6.5,.09,1.46,.75,.19,sill)
     box(x,6.5,.18,1.34,.63,.1,trim)
     for(const s of [-1,1]){
       beam([x,6.7,.26],[x+s*.43,6.47,.26],.111,sill)
       box(x+s*1.18,3.8,.079,.14,6.91,.198,trim)
     }
   }
   for(let i=-4;i<=4;i++)for(const d of [-1,1]){
     sash(shop,i*w/9+d*.48,8.52,-.19,.695,1.59)
   }
   for(const x of [-w/2+.24,-w/6,w/6,w/2-.24]){
     box(x,4.88,.34,.078,9.76,.085,0x514c46)
     for(let j=1;j<9;j++)box(x,j+.17,.34,.099,.056,.12,iron)
   }
   rolled(shop,w,attic,-.17,10.02)
   box(0,attic+1.815,-2.16,w,.37,.38,slate)
 })
}

export function endGable(root,name,east,west,height){
 section(root,name,east,west,(shop,w)=>{
   const {box,beam,sheet,pane}=shop
   masonry(shop,0,0,0,w,10.31,5.03)
   cap(shop,0,-2.26,[[10.31,w/2,2.24,.16],[11.68,w*.455,2.07,.15],
     [12.24,w*.433,1.95,.15],[13.51,w*.29,1.39,.23],[height,w*.181,.28,.09]],slate)
   // Stepped pediment, paired stair light and carved door head.
   const profile=[[0,height],[.55,height-.33],[.55,height-.5],[1.16,height-.8],[1.16,height-1.03],
     [1.73,height-1.44],[1.73,11.74],[1.96,11.32],[1.96,10.24]]
   for(const d of [-1,1]){
     masonry(shop,d*1.67,.02,.28,.35,11.4,.51)
     const p=i=>[d*profile[i][0],profile[i][1],.29]
     for(let j=1;j<profile.length;j++){
       const a=p(j-1),b=p(j)
       sheet(a,b,[b[0],10.19,.29],[a[0],10.19,.29],stone)
       beam(a,b,.13,trim,.24)
     }
     sash(shop,d*.433,8.18,.295,.67,4.9)
     for(const y of [6.09,7.22,8.34,9.46])box(d*.433,y,.47,.665,.051,.041,white)
     box(d*1.043,1.55,.215,.23,3.1,.47,trim)
     box(d*.475,1.25,.25,.94,2.51,.116,white)
     box(d*.079,1.2,.36,.055,.38,.085,iron)
   }
   for(const [h,width] of [[5.59,2.3],[4.43,2.54],[11.39,2.27]])box(0,h,.28,width,.145,.42,sill)
   box(0,4,.21,2.18,.72,.24,trim)
   for(const x of [-.61,0,.61])box(x,4,.35,.36,.44,.139,sill)
   // Paired louvres and the small stepped ornaments above the arch.
   for(const d of [-1,1]){
     box(d*.23,12.21,.34,.18,.79,.09,iron)
     for(let j=0;j<4;j++)box(d*(1.72-.33*j),11.94+j*.48,.38,.27,.25,.19,trim)
     beam([d*.98,13.07,.42],[0,height-.42,.42],.105,sill)
     for(let j=0;j<5;j++)box(d*1.77,4.76+.74*j,.21,.39,.181,.48,trim)
   }
   for(const [h,r,z] of [[2.52,.98,.31],[10.49,1.09,.34]]){
     const point=i=>[-r*Math.cos(i*pi/18),h+r*Math.sin(i*pi/18),z]
     for(let i=0;i<18;i++){
       const a=point(i),b=point(i+1)
       beam(a,b,.19,trim,.29)
       if(h<3){
         pane([a[0],h,z],[b[0],h,z],b,a,-.53)
         if(i%3===0)beam([0,h,z+.026],a,.039,white)
       }
     }
   }
 })
}

export function northwestWing(root){
 section(root,'Spitalerstraße · side arcade',[-73.16,-117.47],[-71.61,-96.21],(shop,w)=>{
   const {box}=shop
   masonry(shop,0,0,-.52,w-1.42,6.8,5.86)
   for(let i=-1;i<=1;i++)arcade(shop,6.87*i,0,6.87,4.31,1.51,2.52,true)
   for(const d of [-1,1])sash(shop,d*3.43,2.41,.016,1.14,1.73)
   masonry(shop,0,4.31,-.055,w,2.49,1)
   for(let i=-2;i<=2;i++)for(const d of [-1,1])sash(shop,i*3.55+d*.62,5.54,-.055,.92,1.61)
   for(const y of [.25,4.25,4.46,6.71])box(0,y,0,w+.12,.153,.44,y===4.46?trim:sill)
   box(0,6.92,-3.11,w,.23,6.23,slate)
   box(0,7.18,-.34,w-.51,.3,.28,sill)
   box(0,7.18,-3.12,w-.51,.29,5.56,0x767475)
   for(const x of [-9.9,-4.95,4.95,9.9])box(x,3.43,.26,.083,6.78,.086,iron)
 })
 section(root,'Spitalerstraße · attic',[-67.11,-118.23],[-65.74,-96.59],(shop,w)=>{
   masonry(shop,0,6.77,0,w,2.96,8.9)
   for(let i=-2;i<=2;i++)for(const d of [-1,1])sash(shop,3.02*i+d*.51,8.49,0,.74,1.52)
   rolled(shop,w,9.73,.02,7)
   cap(shop,w/2-1.16,-.4,[[7.28,1],[10.85,1],[11.11,1.1]],stone)
   cap(shop,w/2-1.16,-.4,[[11.1,1.1],[11.76,.86],[12.35,.17]],slate)
   for(const d of [-1,1])sash(shop,w/2-1.16+d*.31,10.19,.61,.41,.92)
 })
 section(root,'Spitalerstraße · return',[-67.09,-117.92],[-73.16,-117.47],(shop,w)=>{
   arcade(shop,0,0,w,4.14,1.45,2.29,true)
   masonry(shop,0,4.14,0,w,2.66)
   for(const d of [-1,1])sash(shop,d*.79,5.29,0,1.01,1.56)
   shop.box(0,6.78,0,w,.19,.3,sill)
   shop.box(0,7.03,-.21,w-.18,.33,.32,trim)
   for(const x of [-2.64,2.64])shop.box(x,3.42,.04,.47,6.79,.17,stone)
 })
 endGable(root,'Northwest · stair gable',[-59.97,-118.65],[-67.11,-118.23],14.34)
 serviceWing(root,'Northwest · delivery arches',[-29.44,-120.71],[-59.97,-118.71])
}
