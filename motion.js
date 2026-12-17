import {Vector3} from 'three'

// Only one camera moves at a time. Pointer events update its pose immediately,
// then share the next paint with any keyboard, stick or playback movement.
export function motionFrames(renderer,draw){
 let frame=0,advance,last,previous,slow=0,samples=0,restore
 let full=1
 function resize(width,height){
   full=Math.min(devicePixelRatio,2)
   renderer.setPixelRatio(full)
   renderer.setSize(width,height)
   resetTiming()
 }
 function resetTiming(){
   previous=undefined
   slow=samples=0
   clearTimeout(restore)
 }
 function settle(){
   resetTiming()
   if(renderer.getPixelRatio()!==full){
     renderer.setPixelRatio(full)
     draw()
   }
 }
 function quality(time){
   const interval=time-previous
   previous=time
   // Ignore isolated stalls and pauses between gestures. Only change the
   // drawing buffer, keeping the CSS canvas, labels and pointer space fixed.
   if(!(interval>0)||(!advance&&interval>=100)){slow=samples=0;return}
   if(interval>21)slow++
   if(++samples<8)return
   const ratio=renderer.getPixelRatio()
   // At most two 25% reductions, with a floor for low-density screens.
   const lower=Math.max(.75,full*.75*.75,ratio*.75)
   if(slow>=3&&lower<ratio)renderer.setPixelRatio(lower)
   slow=samples=0
 }
 function paint(time){
   frame=0
   if(advance){
     const dt=Math.max(0,(time-last)/1000)
     last=time
     if(!advance(dt))advance=null
   }
   quality(time)
   draw()
   if(advance)request()
   else restore=setTimeout(settle,160)
 }
 function request(){
   clearTimeout(restore)
   if(!frame)frame=requestAnimationFrame(paint)
 }
 function animate(step){
   if(advance!==step){advance=step;last=performance.now()}
   request()
 }
 function stop(step){
   if(advance===step)advance=null
 }
 return {request,animate,stop,resize}
}

// Integrate an exponential approach to the requested local velocity. The
// distance includes the part of the frame spent accelerating or braking.
export function movement(){
 const velocity=new Vector3(),target=new Vector3(),distance=new Vector3()
 function reset(){velocity.setScalar(0)}
 function step(dt,x,y,z){
   target.set(x,y,z)
   const tau=target.lengthSq() ? .045 : .022
   const blend=1-Math.exp(-dt/tau)
   distance.subVectors(velocity,target).multiplyScalar(tau*blend).addScaledVector(target,dt)
   velocity.lerp(target,blend)
   if(!target.lengthSq()&&velocity.lengthSq()<.0001)reset()
   return distance
 }
 return {step,reset,get moving(){return velocity.lengthSq()>0}}
}
