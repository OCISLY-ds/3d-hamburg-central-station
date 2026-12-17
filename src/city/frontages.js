import * as T from 'three'
import {decode} from './lod3.js'

// A small repeating pattern for the untextured buildings across the road.
// Keep the survey layer independent of these illustrative lights and sills.
function windows(){
 const canvas=document.createElement('canvas')
 canvas.width=384;canvas.height=512
 const ctx=canvas.getContext('2d')
 function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 rect('#ffffff',0,0,384,512)
 for(let row=0;row<4;row++){
   const y=row*128
   rect('#ccc5bc',0,y,384,3)
   rect('#f3eee7',0,y+3,384,5)
   for(let j=0;j<4;j++){
     const x=96*j
     rect('#908980',x+18,y+22,60,82)
     rect('#ece9df',x+20,y+24,56,80)
     rect(['#50637b','#68798a','#4e5464','#394561','#848d98'][(j*3+row*7)%5],x+23,y+27,50,73)
     rect('#e3e1da',x+47,y+27,2,73)
     rect('#e3e1da',x+23,y+48,50,2)
     rect('#bcb7b1',x+14,y+104,68,4)
   }
 }
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}

export async function loadFrontages(){
 const response=await fetch(new URL('lod3/frontages.bin',document.baseURI))
 if(!response.ok)throw Error('Missing street frontage file')
 const {mesh,meta,keys}=decode(await response.arrayBuffer(),true)
 const {position,normal,color}=mesh.geometry.attributes
 const uv=new T.BufferAttribute(new Float32Array(2*position.count),2)
 const palette=[0xd1c4b8,0xc0ad9c,0xeddfca,0xd3cbbd,0xc29481,0xdcdad4].map(v=>new T.Color(v))
 const walls=meta.ids.map((id,i)=>id==='DEHHALKAJ0000z7t'?new T.Color(0x88564a):palette[i%palette.length])
 const roof=new T.Color(0x655f60)
 // Lower only buildings whose bases float above the level walking surface.
 const base=meta.ids.map(()=>Infinity)
 for(let i=0;i<position.count;i++){
   const id=keys[Math.floor(i/3)]>>2
   base[id]=Math.min(base[id],position.getY(i))
 }
 for(let i=0;i<position.count;i++){
   const k=keys[Math.floor(i/3)],id=k>>2
   const y=position.getY(i)-Math.max(0,base[id]-7.95)
   position.setY(i,y)
   const wall=(k&3)===2,col=wall?walls[id]:roof
   color.setXYZ(i,col.r,col.g,col.b)
   if(wall&&Math.abs(normal.getY(i))<.2){
     const u=Math.abs(normal.getX(i))>Math.abs(normal.getZ(i))?position.getZ(i):position.getX(i)
     uv.setXY(i,u/(9.2+id%4),(y-8)/(13.5+id%3))
   }else uv.setXY(i,.017,.1)
 }
 mesh.geometry.setAttribute('uv',uv)
 mesh.material.map=windows()
 mesh.name='LGV · street frontages'
 return mesh
}
