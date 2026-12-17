import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage()
p.setDefaultTimeout(5500)
const errors=[]
p.on('pageerror',err=>errors.push(err.message))
await p.goto('http://localhost:5173/#cutaway')
for(const [width,height] of [[1150,770],[390,844]]){
 await p.setViewportSize({width,height})
 await p.click('[data-view=Cutaway]')
 await p.click('#home')
 await p.click('[data-view=Cutaway]',{timeout:4000})
 assert.equal(await p.locator('.linePin:visible').count(),5)
 await p.screenshot({path:'/tmp/cut'+width+'all.jpg'})
 await p.click('.linePin:has-text("U1")')
 assert.equal(await p.inputValue('#spawn'),'u1')
 await p.click('#exitRoam')
 await p.click('[data-view=Platforms]')
 await p.click('#home')
 await p.click('[title="Gleis 8"]')
 await p.click('#walkTrack')
 assert.equal(await p.inputValue('#spawn'),'p7')
 await p.click('#exitRoam')
 assert.equal(await p.getAttribute('[title="Gleis 8"]','aria-pressed'),'true')
}
assert.deepEqual(errors,[])
console.log('Cutaway checks passed')
}finally{await browser.close()}
