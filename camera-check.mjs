import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:780}})
 await page.addInitScript(()=>localStorage.setItem('hbf.language','en'))
 page.setDefaultTimeout(8000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 // Inspect the actual rendered pose, including projection, only in this test.
 await page.route(/\/main\.js(\?|$)/,async route=>{
   const response=await route.fetch()
   await route.fulfill({response,body:await response.text()+'\nwindow.renderTest={inspect,draw,renderer,canvas:renderer.domElement}\nwindow.readCamera=()=>[...inspect.current.matrixWorld.elements,...inspect.current.projectionMatrix.elements]\n'})
 })
 const pose=()=>page.evaluate(()=>window.readCamera())
 const shot=async name=>page.screenshot({path:'/tmp/camera-'+name+'.jpg',quality:90})
 const view=name=>page.click('[data-view='+name+']')
 const move=async (x,y,button='left')=>{
   await page.mouse.move(530,360)
   await page.mouse.down({button})
   await page.mouse.move(x,y,{steps:3})
   await page.mouse.up({button})
 }
 await page.goto('http://localhost:5173/#exterior/northside')
 await page.waitForSelector('#fly')
 assert.equal((await pose())[31],0)
 // A millimetre of motion at aerial scale should change only a few edge
 // pixels. Depth conflicts used to repaint whole patches of the streets.
 const changed=await page.evaluate(()=>{
   const {inspect,draw,canvas}=window.renderTest
   const c=inspect.current,original=c.clone()
   const copy=document.createElement('canvas')
   copy.width=canvas.width;copy.height=canvas.height
   const ctx=copy.getContext('2d',{willReadFrequently:true})
   function pixels(dx){
     c.position.set(105+dx,320,354.2)
     c.lookAt(50,8,-20)
     draw()
     ctx.drawImage(canvas,0,0)
     return ctx.getImageData(0,0,copy.width,copy.height).data
   }
   const a=pixels(0),b=pixels(.001)
   c.copy(original);draw()
   let count=0
   for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])>15)count++
   return count/(copy.width*copy.height)
 })
 assert.ok(changed<.005,'Street flicker affected '+(changed*100).toFixed(2)+'% of pixels')
 assert.equal(await page.textContent('#fly'),'Fly')
 assert.equal(await page.locator('#tracks,#eastView,#entryView').count(),0)
 await page.click('#fly')
 assert.equal(await page.textContent('#fly'),'View')
 assert.equal(await page.locator('#fly svg:visible').count(),1)
 const initial=await pose()
 await move(608,389)
 await move(559,402,'right')
 await page.mouse.wheel(0,-140)
 await page.waitForTimeout(200)
 const orbit=await pose()
 assert.notDeepEqual(orbit,initial)
 await view('Cutaway')
 assert.deepEqual(await pose(),orbit)
 await view('Exterior')
 assert.deepEqual(await pose(),orbit)
 await page.click('#compass')
 assert.equal(await page.textContent('#bearing'),'N 0°')
 await page.goto('http://localhost:5173/#exterior/northside')
 await page.waitForSelector('#exteriorTools[data-preset=northside]')
 const prior=await pose()
 await page.mouse.dblclick(560,390)
 assert.notDeepEqual(await pose(),prior)
 await shot('orbit')
 await page.click('#fly')
 const flight=await pose()
 assert.equal(flight[31],0)
 await shot('fly')
 await move(615,401)
 assert.notDeepEqual(await pose(),flight)
 await page.click('#compass')
 assert.equal(await page.textContent('#bearing'),'N 0°')
 for(const key of ['w','a','e','q']){
   const start=await pose()
   await page.keyboard.down(key);await page.waitForTimeout(240);await page.keyboard.up(key)
   assert.notDeepEqual(await pose(),start,key)
 }
 // Wheel bursts and held keys must share the same animation frame.
 const renders=await page.evaluate(async()=>{
   const {canvas,renderer}=window.renderTest
   const frame=renderer.info.render.frame
   document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'a',bubbles:true}))
   for(let i=0;i<4;i++)canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-2,cancelable:true}))
   await new Promise(requestAnimationFrame)
   document.body.dispatchEvent(new KeyboardEvent('keyup',{key:'a',bubbles:true}))
   return renderer.info.render.frame-frame
 })
 assert.equal(renders,1)
 // Allow the short braking phase to finish, then check for drift.
 await page.waitForTimeout(180)
 const next=await pose()
 await page.waitForTimeout(100)
 assert.deepEqual(await pose(),next)
 for(const mode of ['Cutaway','Platforms','Exterior']){
   await view(mode)
   assert.deepEqual(await pose(),next)
 }
 await page.keyboard.press('Escape')
 assert.equal((await pose())[31],1)
 await view('Platforms')
 await page.keyboard.press('f')
 await shot('platforms')
 for(const width of [390,320]){
   await page.setViewportSize({width,height:844})
   await page.click('#home')
   assert.equal(await page.locator('.trackPin:visible button:visible').count(),12)
   await shot('phone'+width)
   const pad=await page.locator('#flightStick').boundingBox(),bar=await page.locator('aside').boundingBox()
   assert.ok(pad.x+pad.width<bar.x||pad.y>bar.y+bar.height)
 }
 await page.click('#home')
 assert.equal(await page.getAttribute('#fly','aria-pressed'),'true')
 await view('Exterior')
 await page.click('#settings')
 await page.click('#cityView')
 await page.waitForSelector('#lodPanel[data-station="9"]')
 assert.ok(await page.isHidden('#fly'))
 await view('Transfers')
 assert.ok(await page.isHidden('#fly'))
 await view('Exterior')
 assert.equal(await page.textContent('#fly'),'Fly')
 assert.deepEqual(errors,[])

 // Use independent touch pointers for steering and looking around.
 const p=await browser.newPage({viewport:{width:390,height:800},deviceScaleFactor:2,hasTouch:true,isMobile:true})
 await p.route(/\/main\.js(\?|$)/,async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:await response.text()+'\nwindow.pose=()=>inspect.current.matrixWorld.elements.slice()\n'})
 })
 await p.goto('http://localhost:5173/#exterior/northside')
 await p.waitForSelector('#flightStick')
 assert.deepEqual(await p.locator('body>canvas').evaluate(c=>[c.width,c.height]),[780,1600])
 const mobilePose=()=>p.evaluate(()=>window.pose())
 const c=await p.context().newCDPSession(p)
 const touch=(type,...points)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
 const before=await mobilePose()
 await touch('touchStart',[142,365],[242,365])
 await touch('touchMove',[100,365],[284,365])
 await touch('touchEnd')
 await p.waitForTimeout(200)
 const after=await mobilePose()
 assert.notDeepEqual(before,after)
 const btn=await p.locator('#flightStick').boundingBox()
 const x=btn.x+btn.width/2,y=btn.y+btn.height/2
 await touch('touchStart',[x,y],[250,350])
 await touch('touchMove',[x,y-80],[305,365])
 await p.waitForTimeout(360)
 await touch('touchEnd')
 await p.waitForTimeout(180)
 const end=await mobilePose()
 assert.notDeepEqual(after.slice(12),end.slice(12))
 assert.notDeepEqual(after.slice(0,12),end.slice(0,12))
 await p.waitForTimeout(180)
 assert.deepEqual(end,await mobilePose())
 console.log('Camera continuity, orientation, flight, mobile controls and reset passed')
}finally{await browser.close()}
