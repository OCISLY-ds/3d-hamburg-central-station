import context from '../city/street-context.json' with {type:'json'}

export const bridgePlans=context.bridges
const masks=Object.values(bridgePlans).map(ring=>{
 const x=ring.map(p=>p[0]),z=ring.map(p=>p[1])
 return {ring,left:Math.min(...x),right:Math.max(...x),top:Math.min(...z),bottom:Math.max(...z)}
})
function onBridge(x,z){
 for(const {ring,left,right,top,bottom} of masks){
   if(x<left||x>right||z<top||z>bottom)continue
   let inside=false
   for(let j=1;j<ring.length;j++){
     const [a,b]=ring[j-1],[u,v]=ring[j]
     if((b>z)!==(v>z)&&x<a+(z-b)*(u-a)/(v-b))inside=!inside
   }
   if(inside)return true
 }
 return false
}

// 512 m square within the supplied 800 m clip. NW pixel centre in UTM 32N.
export const grid={x0:566450.5,y0:5934517.5,size:512,missing:-32768}
export function excluded(x,z){
 // No ground inference under the halls, metro entrances, or the bridges.
 // Extend the exclusion into the interpolated margins of the rail cutting.
 return x>=-76&&x<=82&&z>=-144&&z<=113 ||
   x>=-99&&x<=-75&&z>=-105&&z<=-81 ||
   x>=81&&x<=109&&z>=-109&&z<=-69 ||
   x>=81&&x<=86&&z>=-57&&z<=-41 ||
   x>=81&&x<=102&&z>=37&&z<=85 || onBridge(x,z)
}
