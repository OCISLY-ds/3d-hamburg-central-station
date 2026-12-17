import * as T from 'three'

// Batch the non-rectangular sections, including the return to the last
// regular elliptical truss. All other steel profiles are instanced.
export function sheetMetal(shop){
 const pos=[],rgb=[]
 shop.sheet=(a,b,d,e,col)=>{
   const color=new T.Color(col)
   for(const p of [a,b,d,a,d,e]){pos.push(...p);rgb.push(color.r,color.g,color.b)}
 }
 return ()=>{
   if(!pos.length)return
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.computeVertexNormals()
   const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78}))
   m.castShadow=m.receiveShadow=true
   shop.root.add(m)
 }
}
// Rough split faces, with darker joints and worn edges. Reuse one small
// procedural texture across the instanced panels.
export const face=new T.PlaneGeometry()
export function limestone(root){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=384;canvas.height=192
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#eeeae5';ctx.fillRect(0,0,384,192)
 let seed=5
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(const size of [13,5,2,1]){
   for(let i=0;i<68000/size**2;i++){
     ctx.fillStyle=rand()<.49?'#472d2023':'#ffffff53'
     ctx.fillRect(rand()*384,rand()*192,size*(.5+rand()),size*(.6+rand()))
   }
 }
 for(const [y,col] of [[0,'#ffffffaa'],[190,'#221b16aa']]){
   ctx.fillStyle=col
   for(let x=0;x<384;x++)ctx.fillRect(x,y,1,(y?-1:1)*rand()*10)
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 root.traverse(m=>{
   if(m.geometry!==face)return
   const mat=m.material
   mat.map=map;mat.bumpMap=map;mat.bumpScale=.009
 })
}

