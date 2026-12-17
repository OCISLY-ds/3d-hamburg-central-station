import * as T from 'three'

const blue=0x183059,pi=Math.PI

// Face signs toward the street. Text is drawn locally, including the small
// advertising panels, so the model needs no image files or remote assets.
export function graphics({root,part}){
 const cube=new T.BoxGeometry()
 const materials=new Map()
 return (x,y,z,w,h,text,bg=blue,fg=0xffffff,angle=pi/2)=>{
   part(cube,[x,y,z],[w,h,.09],bg,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle))
   if(typeof document==='undefined')return
   const key=[text,w,h,bg,fg].join('/')
   if(!materials.has(key)){
     const canvas=document.createElement('canvas')
     canvas.height=128;canvas.width=Math.ceil(128*w/h)
     const g=canvas.getContext('2d')
     g.fillStyle='#'+new T.Color(bg).getHexString()
     g.fillRect(0,0,canvas.width,128)
     g.fillStyle='#'+new T.Color(fg).getHexString()
     g.font='bold 92px Arial, sans-serif'
     g.textAlign='center';g.textBaseline='middle'
     g.fillText(text,canvas.width/2,69,canvas.width*.9)
     const map=new T.CanvasTexture(canvas)
     map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
     materials.set(key,new T.MeshBasicMaterial({map}))
   }
   const m=new T.Mesh(new T.PlaneGeometry(w,h),materials.get(key))
   m.position.set(x+.063*Math.sin(angle),y,z+.063*Math.cos(angle));m.rotation.y=angle;root.add(m)
 }
}
