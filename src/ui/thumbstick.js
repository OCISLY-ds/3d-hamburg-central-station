import {MathUtils} from 'three'

export function thumbstick(stick,wake){
 let stickId=null
 const axis={right:0,forward:0,reset:centerStick}
 function centerStick(e){
   if(e&&e.pointerId!==stickId)return
   stickId=null
   axis.right=axis.forward=0
   stick.firstElementChild.style.transform=''
 }
 function steer(e){
   if(e.pointerId!==stickId)return
   const box=stick.getBoundingClientRect()
   const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
   const radius=(box.width-stick.firstElementChild.offsetWidth)/2
   const distance=Math.hypot(x,y)
   const scale=Math.min(1,radius/(distance||1))
   stick.firstElementChild.style.transform='translate('+x*scale+'px,'+y*scale+'px)'
   // Ignore small centre jitter and preserve partial speed for close inspection.
   const gain=MathUtils.clamp((distance/radius-.09)/.91,0,1)/(distance||1)
   axis.right=x*gain
   axis.forward=-y*gain
   wake()
 }
 stick.onpointerdown=e=>{
   if(stickId!==null)return
   e.preventDefault()
   stickId=e.pointerId
   stick.setPointerCapture(stickId)
   steer(e)
 }
 stick.onpointermove=steer
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=centerStick
 stick.oncontextmenu=e=>e.preventDefault()
 return axis
}
