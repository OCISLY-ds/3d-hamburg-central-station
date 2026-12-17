import {platformFor} from '../plans/platform-plan.js'
import {Vector3} from 'three'

// Target, camera direction, and the half-extents to keep inside the viewport.
const frames={
 all:[[53,4,-28],[-100,345,240],[163,162]],
 sb:[[57,3,0],[-100,330,125],[46,112]],
 nord:[[0,-7,-150],[-28,310,175],[125,55]],
 sued:[[151,0,98],[-44,285,175],[87,58]],
 '-86':[[7,8,-86],[-40,300,210],[88,40]],
 '51':[[7,8,51],[-40,300,210],[88,40]]
}
export function frameCutaway(camera,controls,focus){
 const portrait=innerWidth<innerHeight
 const [center,dir,[w,h]]=portrait&&!focus?[[58,4,-28],[62,365,260],[164,179]]:frames[focus||'all']
 const top=document.querySelector('header').getBoundingClientRect().bottom+12
 const footer=document.querySelector('footer').getBoundingClientRect().top
 const toolbar=document.querySelector('aside').getBoundingClientRect()
 const bottom=(portrait&&toolbar.width>toolbar.height?Math.min(footer,toolbar.top):footer)-6
 const height=Math.max(innerHeight*.35,bottom-top)
 const target=controls.target.fromArray(center)
 camera.position.copy(target).add(new Vector3(...dir))
 camera.lookAt(target)
 const up=new Vector3(0,1,0).applyQuaternion(camera.quaternion)
 const scale=Math.min((innerWidth-32)/(2*w),height/(2*h))
 camera.zoom=scale*camera.right*2/innerWidth
 const shift=((top+bottom-innerHeight)/2)/scale
 target.addScaledVector(up,shift)
 camera.position.addScaledVector(up,shift)
}
const anchors=[
 ['sb','S · 1 / 2',[platformFor(1).axis(29),2,29],'p1'],['sb','S · 3 / 4',[platformFor(3).axis(-36),2,-36],'p3'],
 ['nord','U2 · U4  Nord',[-7,-9,-164],'uEast'],
 ['sued','U3  Süd',[175,0,100],'u3b'],['sued','U1  Süd',[175,0,135],'u1']
]
export function transitLabels(explore){
 const labels=anchors.map(([key,text,point,id])=>{
   const el=document.createElement('button')
   el.className='pin linePin '+key
   el.textContent=text;el.hidden=true
   el.title='Free walk from '+text
   el.onclick=()=>explore(id)
   document.body.append(el)
   return {el,key,point:new Vector3(...point)}
 })
 return function update(camera,active,focus,used){
   if(!active){for(const {el} of labels)el.hidden=true;return}
   const top=document.querySelector('header').getBoundingClientRect().bottom
   const bottom=document.querySelector('footer').getBoundingClientRect().top
   for(const {el,key,point} of labels){
     el.hidden=true
     if(focus&&focus!==key)continue
     const p=point.clone().project(camera)
     if(Math.abs(p.z)>1||Math.abs(p.x)>1)continue
     const x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2
     if(y<top+25||y>bottom+8||x<18||x>innerWidth-18)continue
     el.hidden=false
     const left=Math.max(el.offsetWidth/2+6,Math.min(innerWidth-el.offsetWidth/2-6,x))
     el.style.left=left+'px';el.style.top=y+'px'
     used.push([left,y])
   }
 }
}
