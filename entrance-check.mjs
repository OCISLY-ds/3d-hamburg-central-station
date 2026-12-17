import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1160,height:790}})
 p.setDefaultTimeout(7500)
 const errors=[]
 p.on('pageerror',err=>{errors.push(err.message);console.log(err.stack)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,600))}})
 await p.goto('http://localhost:5173/#exterior/northeast')
 const shot=async label=>{await p.waitForTimeout(300);await p.screenshot({path:'/tmp/entry-'+label+'.jpg',quality:94})}
 await p.waitForSelector('#exteriorTools[data-preset=northeast]')
 await shot('roof')
 await p.click('#entryWalk')
 assert.equal(await p.inputValue('#spawn'),'canopy')
 await shot('street')
 const preview=label=>p.screenshot({path:'/tmp/preview-'+label+'.jpg',quality:96,style:'#roam {visibility:hidden}'})
 await preview('street')
 await p.selectOption('#spawn','east')
 await shot('under')
 await preview('under')
 await p.click('#exitRoam')
 assert.equal(await p.getAttribute('#exteriorTools','data-preset'),'northeast')
 await p.click('#home')
 await shot('all')
 assert.ok(await p.isHidden('#settingsMenu'))
 for(const id of ['east','west','city','damm','eastfront']){
   await p.click('[data-entrance='+id+']')
   assert.equal(await p.inputValue('#spawn'),id)
   assert.equal(await p.locator('[data-entrance]:visible').count(),0)
   await p.click('#exitRoam')
   await p.click('#home')
 }
 await p.goto('http://localhost:5173/#exterior/northeast')
 await p.setViewportSize({width:390,height:844})
 await shot('phone')
 await p.goto('http://localhost:5173/#free/canopy')
 await p.waitForSelector('#spawn')
 await shot('mobile')
 await p.click('#exitRoam')
 assert.ok(p.url().endsWith('#exterior/northeast'))
 assert.deepEqual(errors,[])
 console.log('Northeast entrance checks passed')
}finally{await browser.close()}
