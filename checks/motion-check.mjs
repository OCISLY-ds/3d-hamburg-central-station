import assert from 'node:assert/strict'
import {motionFrames,movement} from '../src/ui/motion.js'

// The same sustained input should cover the same distance at different rates.
function travel(hz){
 const m=movement(),dt=1/hz
 let distance=0
 for(let i=0;i<hz;i++)distance+=m.step(dt,1,0,0).x
 assert.ok(distance>.94&&distance<1)
 const before=distance
 for(let i=0;i<hz/5;i++)distance+=m.step(dt,0,0,0).x
 assert.ok(distance>before&&distance-before<.023)
 assert.equal(m.moving,false)
 return distance
}
const reference=travel(60)
for(const hz of [20,30,90,120,144])assert.ok(Math.abs(travel(hz)-reference)<.00025)

// Simulate slow frames independent of the test machine's GPU.
let time=performance.now(),ratio,draws=0
const queued=[]
Object.assign(globalThis,{
 devicePixelRatio:2,
 requestAnimationFrame:fn=>queued.push(fn)
})
const motion=motionFrames({
 setSize(){},getPixelRatio:()=>ratio,setPixelRatio:r=>{ratio=r}
},()=>draws++)
motion.resize(1200,760)
const moving=()=>true
motion.animate(moving)
function frame(ms){
 const before=draws
 motion.request()
 motion.request()
 assert.equal(queued.length,1)
 queued.shift()(time+=ms)
 assert.equal(draws,before+1)
}
frame(16)
frame(90)
for(let i=0;i<7;i++)frame(16)
assert.equal(ratio,2,'one stall should not reduce resolution')
for(let i=0;i<8;i++)frame(33)
assert.equal(ratio,1.5)
for(let i=0;i<16;i++)frame(33)
assert.equal(ratio,1.125)
motion.stop(moving)
frame(16)
assert.equal(queued.length,0)
const before=draws
await new Promise(resolve=>setTimeout(resolve,200))
assert.equal(ratio,2)
assert.equal(draws,before+1)
console.log('Movement, frame scheduling and resolution checks passed')
