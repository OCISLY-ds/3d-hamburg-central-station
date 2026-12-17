import {moe,southBank,southBanks,southAisle,dammBanks,dammStair} from './suedsteg-plan.js'
import {platformFor,pavilions,tunnelBank,suburbanBank} from './platform-plan.js'
import {hallBank,hallPoint,passages,hallLifts,nordsteg,nordAisle,northBank} from './wandelhalle-plan.js'
// Shared stair and escalator bank at the east end of the westbound
// platform. Its mapped axes are just 1.15–1.33 m apart.
export function flightWidth(ref,type){
 if(ref===343244078)return 1.46
 if(ref===343244055)return 1.34
 if([409696995,409697006,409697003].includes(ref))return 1.04
 const damm=dammStair(ref)
 if(damm)return damm.halfWidth*2
 if(type==='ramp')return 2*moe.half
 if(type==='fixed')return 4
 return type==='escalator'||type==='reversible'?1.52:1.75
}

// Local heights are estimates, not survey elevations. Access edges retain OSM IDs.
export function network(islands){
 const nodes={},places={},edges=[],adj={}
 const surface=8,rail=.96,lobby=2,lower=-3.6,deep=-11.2
 function point(id,x,y,z,label){
   nodes[id]=[x,y,z]
   adj[id]=[]
   if(label)places[id]=label
 }
 function link(a,b,type='walk',ref='',oneWay=false){
   const edge={a,b,type,ref}
   edges.push(edge)
   adj[a].push([b,edge])
   if(!oneWay)adj[b].push([a,edge])
   return edge
 }
 function chain(type,...ids){
   ids.slice(1).forEach((id,i)=>link(ids[i],id,type))
 }
 // A separate node for each landing, including adjacent stairs and moving stairs.
 function flight(lo,hi,foot,top,ref,direction='stairs'){
   const a='f'+ref,b='t'+ref
   point(a,foot[0],nodes[lo][1],foot[1])
   point(b,top[0],nodes[hi][1],top[1])
   link(lo,a,'landing')
   link(b,hi,'landing')
   if(direction==='stairs')link(a,b,'stairs',ref)
   else if(direction==='reversible')link(a,b,'reversible',ref,true)
   else link(direction==='up'?a:b,direction==='up'?b:a,'escalator',ref,true)
 }
 function lift(id,x,z,levels,ref){
   levels.forEach((node,i)=>{
     const key=id+i
     point(key,x,nodes[node][1],z)
     link(node,key,'landing')
     if(i)link(id+(i-1),key,'lift',ref)
   })
 }
 point('hall',...hallPoint(0,0),'Wandelhalle')
 point('south',0,8,southAisle(0),'Südsteg')
 point('east',82,8,-87.5,'Kirchenallee')
 point('cityHall',-55.6,8,52)
 point('cityTurn',-53,8,southAisle(-53))
 point('damm',82,8,51,'Steindamm')
 // Go around the enclosed footprints using the curved island's local
 // axis. The side aisle also serves the lifts and rear stair banks.
 const approach={}
 for(const [n,x,,h] of islands){
   // Spawn facing along a clear aisle beside the central seating.
   point('p'+n,x+(n>=5?2.58:0),h,0,(n<5?'S-Bahn · ':'')+'Gleis '+n+' / '+(n+1))
   for(const [prefix,sign] of [['n',-1],['s',1]]){
     const blocks=pavilions.filter(p=>p.n===n&&p.z*sign>0)
     let prev='p'+n
     if(blocks.length){
       const stations=blocks.flatMap(p=>[p.z-p.length/2-1.6,p.z+p.length/2+1.6])
       const offset=(n===1?-1:1)*(Math.max(...blocks.map(p=>p.width))/2+.94)
       for(const [i,z] of stations.sort((a,b)=>(a-b)*sign).entries()){
         const id=prefix+'Pavilion'+n+'_'+i
         point(id,platformFor(n).axis(z)+offset,h,z)
         link(prev,id)
         prev=id
       }
     }
     if(sign<0&&!blocks.length&&n>=5){
       prev='nLane'+n
       point(prev,platformFor(n).axis(-24)+2.4,h,-24)
       link('p'+n,prev)
     }
     approach[prefix+n]=prev
   }
   const sx=n===1?69:southBank(n).front.center
   point('s'+n,sx,8,n===1?65:southAisle(sx))
   if(n<5){
     point('n'+n,n===1?58:48,8,-56)
     continue
   }
   const north=northBank(n)
   const {front}=southBank(n)
   point('n'+n,north.center,8,nordsteg(north.center))
   for(const [s,{steps,foot,top,stairRef,stairHalf}] of [['n',north],['s',front]]){
     point(s+'foot'+n,steps,h,foot)
     point(s+'top'+n,steps,8,top)
     link(approach[s+n],s+'foot'+n)
     link(s+'foot'+n,s+'top'+n,'fixed',stairRef).halfWidth=stairHalf
     link(s+'top'+n,s+n)
   }
   point('sEscFoot'+n,front.moving,h,nodes['sfoot'+n][2])
   point('sEscTop'+n,front.moving,8,nodes['stop'+n][2])
   link(approach['s'+n],'sEscFoot'+n)
   link('sEscFoot'+n,'sEscTop'+n,'reversible',front.movingRef,true)
   link('sEscTop'+n,'s'+n)
   for(const [i,u] of north.moving.entries()){
     const key='nEsc'+n+'_'+i
     point(key+'Foot',u,h,north.foot)
     point(key+'Top',u,8,north.top)
     link(approach['n'+n],key+'Foot')
     link(key+'Foot',key+'Top','reversible',north.movingRefs[i],true)
     link(key+'Top','n'+n)
   }
 }
 // The rear flights reach the same islands on the far side of the
 // bridge. Keep a lateral bypass beside both flights at platform level.
 for(const {n,x,steps,moving,foot:southFoot,rear:southFront,front,stairRef,movingRef} of southBanks){
   if(n===3)continue
   const {h,right}=platformFor(n)
   // Stay outside the bridge piers as the island narrows.
   for(const [id,z] of [['sideS',front.foot-2],['middleS',front.top+1],['pastS',southFoot+2]])
     point(id+n,right(z)-1.34,h,z)
   point('rearS'+n,x,h,southFoot+2)
   chain('walk',approach['s'+n],'sideS'+n,'middleS'+n,'pastS'+n,'rearS'+n)
   for(const [type,u,ref] of [['stairs',steps,stairRef],['reversible',moving,movingRef]]){
     if(u===null)continue
     const foot=type+'FootS'+n,top=type+'TopS'+n
     point(foot,u,h,southFoot)
     point(top,u,8,southFront)
     link('rearS'+n,foot,'landing')
     link(top,'s'+n,'landing')
     link(foot,top,type,ref,type==='reversible')
   }
 }
 // The two aisles rejoin beyond each staircase and its retail island.
 const arcade=[],northRow=islands.filter(([n])=>n>=5).map(([n])=>'n'+n)
 for(const [i,[,,x]] of passages.entries()){
   // The west passage branches before the stairs, outside the two aisles.
   const id=i===0?'westInside':'passage'+(i-1)
   point(id,...hallPoint(x,0))
   if(i!==0)arcade.push(id)
   point(id+'Exit',...hallPoint(x,nordAisle))
   northRow.push(id+'Exit')
   link(id+'Exit',id)
 }
 arcade.splice(1,0,'hall')
 chain('walk',...arcade)
 for(const end of [-1,1]){
   const entry=end<0?'westInside':'eastInside'
   if(end>0)point(entry,...hallPoint(52,0))
   for(const side of [-1,1]){
     const id=entry+side
     // Pass north of the shed pier at (-36.5,-75).
     const aisle=end<0&&side>0?3.25:4.4*side
     point(id+'Outer',...hallPoint(46*end,aisle))
     point(id+'Inner',...hallPoint(29*end,aisle))
     chain('walk',entry,id+'Outer',id+'Inner',end<0?arcade[0]:arcade.at(-1))
   }
 }
 // The transverse aisle turns south at the S-Bahn, with an open
 // branch north to the main entrance and east to the lower doorway.
 point('northBend',48,8,nordsteg(48))
 point('northReturn',48,8,-68)
 chain('walk','eastInside1Outer','northReturn','northBend','n3','n1')
 northRow.push('northBend')
 const westToEast=(a,b)=>nodes[a][0]-nodes[b][0]
 chain('walk',...northRow.sort(westToEast))
 point('eastTurn',55,8,64)
 chain('walk','cityHall','cityTurn','s13','s11','south','s7','s5','s3','eastTurn','s1')
 for(const {n,x,z,ref} of hallLifts){
   point('liftBase'+n,x, .76,z)
   // The north stair occupies the middle of the island.
   const {center,half}=northBank(n)
   const aisle=center+half+.65
   point('aisle'+n,aisle,.76,nodes['nfoot'+n][2]+2)
   point('clear'+n,aisle,.76,nordsteg(x))
   point('liftApproach'+n,x,.76,nordsteg(x))
   chain('walk',approach['n'+n],'aisle'+n,'clear'+n,'liftApproach'+n,'liftBase'+n)
   point('liftLobby'+n,x,8,nordsteg(x))
   link('n'+n,'liftLobby'+n)
   lift('Gleis '+n,x,z,['liftBase'+n,'liftLobby'+n],ref)
 }
 // A second way out of 7/8, behind the lift. The steps emerge in
 // the Wandelhalle itself, on the opposite side from Nordsteg.
 point('hall7',...hallPoint(4.32,-5.7))
 link('hall7','hall')
 link('hall7','passage1')
 for(const [id,z] of [['byLift7',-66.8],['beyond7',-91]])
   point(id,platformFor(7).right(z)-1.34,.76,z)
 point('past7',5.36,.76,hallBank.foot-1.8)
 point('base7',2.2,.76,hallBank.foot-1.8)
 chain('walk','clear7','byLift7','beyond7','past7','base7')
 for(const {ref,x,base,moving} of hallBank.flights)
   flight('base7','hall7',[base,hallBank.foot],[x,hallBank.top],ref,moving?'up':'stairs')
 point('eastThreshold',67.8,8,-86.55)
 chain('walk','eastInside','eastThreshold','east')
 point('sidewalk',85,8,-54)
 chain('outside','east','sidewalk','damm')
 // The Wandelhalle door is south of the clock. Pass between the
 // café terraces and bus shelter, then turn into the narrow south opening.
 point('west',-75.2,8,-77.2,'Spitalerstraße')
 point('westWalk',-78,8,-77.2)
 point('westPlaza',-74,8,-58)
 point('westDoor',-74,8,49.12)
 point('city',-65.4,8,49.12,'Mönckebergstraße')
 point('cityInside',-57,8,49.12)
 link('westInside','west')
 chain('walk','city','cityInside','cityHall')
 chain('outside','west','westWalk','westPlaza','westDoor','city')
 // Mö-Passage is below the street. The separate surface door
 // remains connected to the western pavement at the original height.
 point('moeTop',moe.head,8,moe.z)
 point('moeFoot',moe.foot,moe.level,moe.z)
 point('moe',moe.end+2,moe.level,moe.z,'Mö-Passage')
 link('moe','moeFoot','passage')
 link('moeFoot','moeTop','ramp')
 point('moeTurn',-50.65,8,49)
 point('moeCorner',-55,8,49)
 chain('walk','moeTop','moeTurn','moeCorner','cityHall')
 // The S-Bahn banks are staggered. The steps to the transfer tunnel
 // descend under the rear flights, sharing the same horizontal footprint.
 for(const n of [1,3]){
   const one=n===1,bank=one?tunnelBank:suburbanBank
   const middle=(bank.steps+bank.moving)/2
   point('sn'+n,middle,rail,one?-29:-20)
   point('deck'+n,middle,8,one?-43:-36)
   flight('sn'+n,'deck'+n,[bank.steps,bank.foot],[bank.steps,bank.top],one?28686969:343244078)
   flight('sn'+n,'deck'+n,[bank.moving,bank.foot],[bank.moving,bank.top],one?319601451:343244055,'up')
   point('ss'+n,one?73:45,rail,one?49:47)
   point('far'+n,one?72.5:42.9,rail,one?69:70)
   point('back'+n,one?72.5:43.9,8,one?69.5:70)
   point('end'+n,one?72:43.5,rail,one?85:86)
   point('bypass'+n,one?70.2:48,rail,one?49:47)
   point('clearS'+n,one?68.62:46.8,rail,one?69:70)
   point('outer'+n,one?68.5:46.15,rail,one?85:86)
   chain('walk','clearS'+n,'outer'+n,'end'+n)
   link('sn'+n,'p'+n)
   link(approach['s'+n],'ss'+n)
   chain('walk',approach['s'+n],'bypass'+n,'clearS'+n,'far'+n)
   if(!one)link('n3','deck3')
 }
 point('porchTurn',74.5,8,-56)
 chain('walk','n1','porchTurn','deck1')
 link('porchTurn','sidewalk','outside')
 point('liftS1',tunnelBank.lift,rail,-29)
 link('sn1','liftS1')
 point('liftTop1',tunnelBank.lift,8,-43)
 link('deck1','liftTop1')
 lift('S 1/2',tunnelBank.lift,tunnelBank.z,['liftS1','liftTop1'],3260318503)
 point('liftS3',suburbanBank.lift,rail,-20)
 link('sn3','liftS3')
 point('liftTop3',suburbanBank.lift,8,-36)
 link('deck3','liftTop3')
 lift('S 3/4',suburbanBank.lift,suburbanBank.z,['liftS3','liftTop3'],733736663)
 point('topS1',73,8,65)
 link('topS1','s1')
 link('topS1','back1')
 link('s3','back3')
 point('across',78,8,56)
 point('cornerS1',77,8,65)
 chain('walk','topS1','cornerS1','across','damm')
 flight('ss1','topS1',[74,53],[74,63],343003151)
 flight('ss1','topS1',[72,53],[72,63],343003137,'up')
 const {front,rear,foot,steps,moving,stairRef,movingRef}=southBank(3)
 flight('ss3','s3',[front.steps,front.foot],[front.steps,front.top],front.stairRef)
 flight('ss3','s3',[front.moving,front.foot],[front.moving,front.top],front.movingRef,'up')
 flight('end1','back1',[71.5,82],[71.5,72],44328098)
 flight('end1','back1',[73.5,82],[73.5,72],319601448,'up')
 flight('end3','back3',[steps,foot],[steps,rear],stairRef)
 flight('end3','back3',[moving,foot],[moving,rear],movingRef,'down')
 // Southern underpass, one level below the S-Bahn.
 point('under3',42.9,lower,85.5)
 point('under1',72.5,lower,85)
 point('tunnel',81,lower,77,'S-Bahn · South tunnel')
 point('exitTunnel',96,lobby,78)
 flight('under3','far3',[42.9,82],[42.9,73],753440065)
 flight('under1','far1',[71.5,82],[71.5,72],28686963)
 flight('under1','far1',[73.5,82],[73.5,72],319601452,'up')
 point('underTurn',80,lower,85)
 chain('passage','under3','under1','underTurn','tunnel')
 flight('tunnel','exitTunnel',[82,76],[95,77],864145338)
 flight('tunnel','exitTunnel',[82,78],[95,79],44328092,'up')
 // Direct stairs on the outside of the Steintordamm bridge.
 const bridge=['wallDamm']
 point('wallDamm',-72,8,105)
 point('eastDamm',65,8,114)
 point('eastPavement',88,8,88)
 chain('outside','westDoor','wallDamm')
 for(const {n,x,z,footX,footZ,ref,width,lanes,profile,at,halfWidth} of dammBanks){
   const deck='bridge'+n,base='dammFoot'+n
   point(deck,x,8,z-2)
   point(base,footX,platformFor(n).h,footZ+2)
   bridge.push(deck)
   const start=n===3?'end3':'rearS'+n
   const side='dammSide'+n
   point(side,x+width/2+.82,platformFor(n).h,z-5)
   point(side+'End',footX+width/2+.82,platformFor(n).h,footZ+2)
   chain('walk',start,side,side+'End',base)
   for(const [lane,offset] of lanes.entries()){
     let previous=deck
     for(const [i,[v,y]] of profile.entries()){
       const id='damm'+n+'_'+lane+'_'+i
       point(id,...at(offset,y,v))
       if(i%2)link(id,previous,'stairs',ref).halfWidth=halfWidth
       else link(previous,id,'landing')
       previous=id
     }
     link(previous,base,'landing')
   }
 }
 chain('outside',...bridge,'eastDamm','eastPavement')
 // Nord street landings, lifts and flights share the LGV registration
 // of streets.json. The walking axes between them remain simplified.
 // Nord, east access. The westbound platform requires a second escalator.
 point('northGate',86,surface,-95.7)
 point('northLobby',88,lobby,-107)
 point('split',92,lobby,-137,'Hbf Nord · East ticket hall')
 point('turn',94,lobby,-154)
 point('low',65,-7,-164)
 point('cross',63.1,-7,-147.62)
 point('eastboundEntry',56,deep,-142)
 point('uEast',-8.26,deep,-149.99,'Hbf Nord · U2 / U4 → Berliner Tor')
 point('westboundEntry',52,deep,-163.64)
 point('uWest',-10.43,deep,-176.12,'Hbf Nord · U2 / U4 → Jungfernstieg')
 point('northApproach',82.4,surface,-95.7)
 chain('outside','east','northApproach','northGate')
 flight('northLobby','northGate',[86.44,-105.26],[85.18,-97.38],343656012,'up')
 flight('northLobby','northGate',[88.24,-104.99],[87.02,-97.12],43317359,'down')
 chain('passage','northLobby','split','turn')
 flight('eastboundEntry','split',[59.38,-139.24],[89.48,-135.53],413291888,'up')
 flight('eastboundEntry','split',[59.73,-141.25],[89.72,-137.46],413291903,'down')
 flight('low','turn',[69.73,-160.03],[92.07,-152.67],409696994,'up')
 flight('low','turn',[70.41,-162.04],[92.67,-154.45],409697021,'down')
 link('low','cross','passage')
 flight('eastboundEntry','cross',[56.41,-143.83],[62.45,-147.62],98820835)
 flight('westboundEntry','low',[52.83,-163.64],[59.04,-163.62],409696995)
 flight('westboundEntry','low',[52.61,-162.49],[58.98,-162.36],409697006,'up')
 point('westDown',52,deep,-165.17)
 link('westboundEntry','westDown','landing')
 flight('westDown','low',[53.1,-164.97],[59.12,-164.88],409697003,'down')
 // Nord lifts open directly to the street at the western platform ends.
 point('wall',-82,8,-111)
 point('westA',-82,8,-157.98,'Glockengießerwall · Lift A')
 point('westB',-82,8,-188.6,'Glockengießerwall · Lift B')
 point('westCorner',-78,8,-99)
 point('westBypass',-78,8,-111)
 chain('outside','westWalk','westCorner','westBypass','wall','westA','westB')
 for(const [id,x,z,gate,ref] of [['uEast',-72.52,-157.98,'westA',1000963],['uWest',-72.86,-188.6,'westB',1000964]]){
   point(id+'End',x,deep,z)
   chain('walk',id==='uEast'?'eastboundEntry':'westboundEntry',id,id+'End')
   lift(gate,x,z,[id+'End',gate],ref)
 }
 // Western approach from Spitalerstraße via Halle A.
 point('westEntry',-82,8,-87.5)
 point('westMezz',-91,4.48,-100)
 point('westTurn',-96,4.48,-110)
 point('westLanding',-97,-7,-133)
 point('halleA',-98,-7,-165,'Hbf Nord · Halle A')
 point('westFork',-98,-7,-183)
 point('westLink',-90,-7,-186)
 link('westWalk','westEntry','outside')
 flight('westMezz','westEntry',[-90.87,-97.76],[-84.38,-88.88],43317352)
 flight('westMezz','westEntry',[-89.35,-98.87],[-82.85,-90],409697004,'reversible')
 link('westMezz','westTurn','passage')
 flight('westLanding','westTurn',[-98.4,-131.63],[-97.35,-111.47],410232432,'up')
 flight('westLanding','westTurn',[-95.71,-131.7],[-94.65,-111.61],410232433,'down')
 chain('passage','westLanding','halleA','westFork','westLink')
 flight('uEastEnd','halleA',[-75.01,-162.13],[-83.52,-163.29],409697000)
 flight('uEastEnd','halleA',[-75.31,-160.42],[-83.77,-161.41],409697010,'down')
 flight('uEastEnd','halleA',[-74.72,-163.81],[-83.28,-165.06],409697016,'up')
 flight('uWestEnd','westLink',[-77.23,-184.18],[-85.68,-185.56],409697001)
 point('westExit',-75,deep,-182.3)
 link('uWestEnd','westExit','landing')
 flight('westExit','westLink',[-77.56,-182.32],[-85.94,-183.74],409697012,'down')
 flight('uWestEnd','westLink',[-76.91,-185.97],[-85.42,-187.35],409697019,'up')
 // Süd, station concourse at -1, U1 and U3 at -2.
 point('southGate',88,8,54)
 point('southLobby',103,lobby,55)
 point('turnS',110,lobby,56)
 point('corner',108,lobby,81)
 point('fork',108,lobby,91,'Hbf Süd · Ticket hall')
 point('fork3',120,lobby,94)
 point('upper3',120,lobby,85)
 point('u3a',151,-1.3,90.56,'Hbf Süd · U3 → Mönckebergstraße')
 point('u3b',151,-1.3,100.6,'Hbf Süd · U3 → Berliner Tor')
 point('entry3a',131,-1.3,87)
 point('entry3b',131,-1.3,97)
 point('entry1',121,-2.2,125)
 point('middle3',130,-1.3,93)
 point('bend',104,lobby,111)
 point('bend1',108,lobby,117)
 point('u1',167,-2.2,132.9,'Hbf Süd · U1')
 link('damm','southGate','outside')
 link('eastPavement','southGate','outside')
 flight('southLobby','southGate',[102,56],[90,55],343244072)
 flight('southLobby','southGate',[102,54],[90,53],41891870,'up')
 chain('passage','southLobby','turnS','corner','fork','bend','bend1')
 link('exitTunnel','corner','passage')
 chain('passage','corner','upper3','fork3','fork')
 flight('entry3a','upper3',[130,87],[124,86],131836780)
 flight('entry3a','upper3',[130,85],[123,84],753404320,'up')
 flight('entry3b','fork3',[128,96],[122,95],131836778)
 chain('walk','u3a','entry3a','middle3','entry3b','u3b')
 flight('entry1','bend1',[117,121],[110,118],753422407)
 flight('entry1','bend1',[117,117],[109,116],753422406,'up')
 // OSM node 4351224000 in the registered street frame, beyond the
 // southern carriageway. Both levels share the shaft position.
 const plaza=[92.58,124.81]
 point('plaza',plaza[0],8,plaza[1],'Steintorplatz · Street')
 point('plazaBase',97,lobby,114)
 // OSM 6430782773. The lower landings still join a straightened island.
 const u1Shaft=[145.77,135.32]
 point('u1Street',u1Shaft[0],8,u1Shaft[1],'Steintorplatz · U1 lift')
 point('u1Lobby',141,lobby,117)
 point('u1Lift',144,-2.2,128.95)
 chain('outside','southGate','plaza','u1Street')
 chain('passage','plazaBase','bend1')
 link('bend','u1Lobby','passage')
 chain('walk','entry1','u1Lift','u1')
 lift('Steintorplatz',...plaza,['plazaBase','plaza'],951436)
 lift('U1',...u1Shaft,['u1Lift','u1Lobby','u1Street'],2789)
 lift('U3',126,93,['middle3','fork3'],10014232)
 function route(from,to,mode='walk'){
   const todo=new Set(Object.keys(nodes)),dist={[from]:0},prev={}
   while(todo.size){
     const u=[...todo].reduce((a,b)=>(dist[a]??Infinity)<(dist[b]??Infinity)?a:b)
     if(!Number.isFinite(dist[u])||u===to)break
     todo.delete(u)
     for(const [v,{type}] of adj[u]){
       if(type==='reversible')continue // no live direction
       if(mode==='lift'&&type!=='lift'&&nodes[u][1]!==nodes[v][1])continue
       const penalty=type==='lift'?35:type==='stairs'||type==='fixed'?6:0
       const d=dist[u]+penalty+Math.hypot(...nodes[u].map((x,i)=>x-nodes[v][i]))
       if(d<(dist[v]??Infinity)){dist[v]=d;prev[v]=u}
     }
   }
   if(!Number.isFinite(dist[to]))return []
   const ids=[to]
   while(ids[0]!==from)ids.unshift(prev[ids[0]])
   return ids
 }
 const edge=(a,b)=>adj[a].find(([v])=>v===b)?.[1]
 return {places,nodes,edges,edge,route}
}
