// Plan in the LoD3 station frame (metres). DB Gleise, −1, for the layout,
// tapers and sectors. Fit to OSM platform edges under the registered roof,
// where the schematic DB drawing would put running lines through the piers.
// Rows are [Z, west edge X, east edge X]. The outer ends are approximate.
// 1/2 is below the forecourt. Its edges are inferred from the tunnel axes.
// Lengths and heights are the DB InfraGO net construction lengths and
// nominal heights. The positions are illustrative, not survey coordinates.
const profiles=[
 [1,221,.96,[
   [-74,68.6,76.8],[-54,70.7,79.7],[-32,71.9,81.4],[-8,72.3,82.1],
   [16,71.7,81.9],[40,70.2,80.8],[60,68.2,78.8],[82,66.1,76],
   [110,64.5,73],[137,63.9,70.9],[146,64,70.7]
 ]],
 [3,278,.96,[
   [-89,42.5,48.6],[-67,43.6,50.4],[-44,44,51.9],[-23,43.4,52.2],
   [0,42.2,52.3],[28,41.1,51.2],[50,40.5,49.9],[76,39.6,47.8],
   [100,37.3,45.9],[121,36.6,44.6],[143,37.2,43.9],[166,40,45.1],[186,43.5,47.8]
 ]],
 [5,442,.76,[
   [-192,-5.7,.4],[-162,5.6,13.5],[-121,17.5,26.6],[-100,19.7,29.2],
   [-56,21.1,30.2],[-20,21.5,30.6],[8,21.5,30.7],[46,20,28.9],
   [77,19.1,27.6],[116,19.5,27.3],[144,21.2,27.9],[174,25.8,31.5],
   [200,31.6,37.3],[224,40.2,45.1],[238,47.9,50.8]
 ]],
 [7,605,.76,[
   [-338,-84.7,-82.4],[-290,-67.8,-60.9],[-234,-47,-38.5],[-177,-25.6,-16.1],
   [-140,-12.1,-2.7],[-121,-5.5,4.3],[-100,-2.8,7.8],[-69,-.1,10.2],
   [-45,1,11.5],[8,1.9,11.7],[46,.4,10.9],[78,-.9,10.3],[115,-1.6,10],
   [133,-.5,10.4],[156,3,12.8],[181,9,17.3],[204,17,23.8],[225,26.3,31.1],[242,36.1,38.7]
 ]],
 [11,477,.76,[
   [-145,-38,-33.9],[-120,-35.4,-29.3],[-85,-33.1,-25.6],[-56,-32.2,-22.7],
   [-23,-31,-21.6],[9,-30.3,-20.6],[44,-31.8,-21.8],[76,-33.6,-22.5],
   [92,-33.9,-22.4],[112,-35.8,-23.7],[130,-38.1,-27.4],[149,-41.2,-31.4],
   [214,-53.8,-44.3],[242,-59.2,-51],[285,-67.5,-62.2],[325,-75,-71.7]
 ]],
 [13,438,.76,[
   [-153,-51.6,-49.8],[-116,-50.8,-45.5],[-90,-50.4,-43.6],[-56,-50.1,-42.5],
   [-20,-50.2,-42.2],[7,-50.4,-42],[42,-51.6,-43],[74,-53.2,-44],
   [111,-56.1,-46],[138,-59.7,-50],[160,-62.7,-53.7],[210,-69.3,-62.8],
   [245,-74.5,-69.1],[285,-80.1,-75.12]
 ]]
]

// Monotone cubic interpolation through the cross sections. Limit tangents
// at changes of direction so a narrow tip cannot fold over itself.
function curve(rows,column){
 const slope=i=>(rows[i+1][column]-rows[i][column])/(rows[i+1][0]-rows[i][0])
 const last=rows.length-1
 const m=rows.map((_,i)=>{
   if(!i)return slope(0)
   if(i===last)return slope(i-1)
   const a=slope(i-1),b=slope(i)
   return a*b>0?2*a*b/(a+b):0
 })
 return z=>{
   if(z<=rows[0][0])return rows[0][column]+m[0]*(z-rows[0][0])
   if(z>=rows[last][0])return rows[last][column]+m[last]*(z-rows[last][0])
   const i=rows.findIndex(r=>r[0]>=z)-1
   const a=rows[i],b=rows[i+1],d=b[0]-a[0],t=(z-a[0])/d
   return a[column]+(b[column]-a[column])*t*t*(3-2*t)+d*t*(1-t)*((1-t)*m[i]-t*m[i+1])
 }
}

export function samples(start,end,pitch=2){
 const n=Math.ceil((end-start)/pitch)
 return Array.from({length:n+1},(_,i)=>start+(end-start)*i/n)
}

function island([n,length,h,rows]){
 const west=curve(rows,1),east=curve(rows,2),center=z=>(west(z)+east(z))/2
 // Fit the chainage at the far end, keeping the hall and all known
 // access points fixed. Blend the correction over the final segment.
 const start=rows[0][0],tip=rows.at(-1),penultimate=rows.at(-2)
 const zs=samples(start,penultimate[0],.25)
 let rest=length
 for(let i=1;i<zs.length;i++)rest-=Math.hypot(center(zs[i])-center(zs[i-1]),zs[i]-zs[i-1])
 const end=penultimate[0]+Math.sqrt(rest**2-(center(tip[0])-center(penultimate[0]))**2)
 const fit=fn=>z=>fn(z<=penultimate[0]?z:penultimate[0]+(z-penultimate[0])*(tip[0]-penultimate[0])/(end-penultimate[0]))
 const left=fit(west),right=fit(east),axis=fit(center)
 const cuts=samples(start,end)
 const ring=[...cuts.map(z=>[left(z),z]),...cuts.reverse().map(z=>[right(z),z])]
 return {n,h,length,start,end,left,right,axis,ring}
}
// Reserve a continuous edge aisle past the underground north bank.
// OSM 28686969 and 319601451 set the order and approximate axes.
export const tunnelBank={steps:74.42,moving:76.14,lift:78.28,z:-38.65,foot:-31,top:-40}
// The north 3/4 landing shares a narrower island with its lift.
export const suburbanBank={steps:48.31,moving:49.85,lift:46.36,z:-31,foot:-23,top:-32}
export const platforms=profiles.map(island)
export const platformFor=n=>platforms.find(p=>p.n===n||p.n+1===n)
export const islands=platforms.map(({n,axis,length,h})=>[n,axis(0),length,h])

// The two unplatformed lines run through the wide gap between 8 and 11.
// Branches outside the platform fan are simplified below.
// Use one continuation through the southern junction of 9 (OSM
// 28679353). 10 continues west with 11/12, 9 curves away to the east.
const through={
 9:[[-178,-32],[-139,-20.3],[-120,-14.5],[-97,-11.4],[-56,-7.1],
    [-13,-5.3],[10,-5.1],[50,-6.25],[66,-7.06],[101,-7.49],[122,-7.38],
    [142,-6.4],[160,-4.2],[184,1.6],[205,8.7],[217,14.2],[232,21.6],[248,29.67],[260,36.98],[273,45.68]],
 10:[[-169,-33.5],[-139,-24.95],[-119,-21.1],[-96,-18.3],[-56,-14.3],
    [-12,-12.1],[40,-13.2],[65,-13.6],[102,-13.4],[135,-19.3],
    [161,-24.6],[186,-29.6],[230,-40.3],[269,-49.9],[315,-61.1],[333,-65.6]]
}
export const lines=new Map()
for(const {n,left,right,start,end} of platforms){
 for(const side of [-1,1]){
   const edge=side<0?left:right
   // Keep the track offset perpendicular to the local platform edge.
   const axis=z=>edge(z)+side*1.72*Math.hypot(1,edge(z+.5)-edge(z-.5))
   lines.set(n+(side<0),{axis,start:start-6,end:end+6})
 }
}
for(const n of [9,10]){
 const rows=through[n]
 lines.set(n,{axis:curve(rows,1),start:rows[0][0],end:rows.at(-1)[0]})
}
// Continue 3/4 out of the hall to the north cutting. The trackway
// changes direction under the road while the platform ends inside.
for(const n of [3,4]){
 const {axis}=lines.get(n),{start,end}=platformFor(n)
 const rows=n===3?
   [[-198,26.8],[-177,33],[-152,38.4],[-136,41.6],[-123,44.7],[-107,46.8]]:
   [[-198,15.5],[-176,23.9],[-158,30],[-147,32.9],[-115,39]]
 const north=curve([...rows,[start,axis(start)],[start+10,axis(start+10)]],1)
 const south=curve([[end-10,axis(end-10)],[end,axis(end)],
   [202,n===3?52.9:46],[219,n===3?58.45:51.1],[235,n===3?64.4:56.7],
   [258,n===3?74.5:68.7],[273,n===3?82.5:76.6]],1)
 lines.set(n,{start:rows[0][0],end:273,axis:z=>z<start?north(z):z>end?south(z):axis(z)})
}
// Continue the paired main lines beneath the two outer road crossings.
// The bridge hides the transition to the unmodelled yard pointwork.
for(const [n,at260,at273] of [[5,61.3,67.9],[6,56.35,63.15],[7,48.9,56.8],[8,43.8,50.9]]){
 const {start,end,axis}=lines.get(n)
 const after=curve([[end-3,axis(end-3)],[end,axis(end)],[260,at260],[273,at273]],1)
 lines.set(n,{start,end:273,axis:z=>z<end?axis(z):after(z)})
}
// Station approaches outside the construction lengths. Follow one
// continuous pair through the pointwork on each side of the long 7/8
// island. The fans are simplified, especially the S-Bahn junction.
const outerNorth={
 3:[[-344,-40.5],[-310,-21.9],[-274,-4],[-242,10.5]],
 4:[[-344,-54],[-310,-39],[-274,-22.7],[-242,-8.9]],
 5:[[-344,-73.55],[-310,-56.6],[-270,-38.5],[-245,-26],[-225,-14.5]],
 6:[[-344,-78.38],[-310,-61.8],[-270,-43.9],[-245,-32.4],[-225,-23.1]],
 11:[[-344,-94.6],[-310,-81.4],[-270,-66.9],[-245,-58.8],[-218,-50.2],
   [-200,-44.3],[-184,-40.8],[-169,-37.72],[-157,-34.68]],
 12:[[-344,-99.5],[-310,-86.3],[-270,-71.55],[-245,-64.1],[-218,-55.15],
   [-200,-49.2],[-184,-46.6],[-164,-43.1]],
 13:[[-344,-104.3],[-310,-91],[-270,-76.2],[-245,-69],[-218,-59.8],
   [-200,-54.8],[-185,-52.7],[-164,-49.7]],
 14:[[-344,-109.4],[-310,-96],[-270,-81.2],[-245,-73.8],[-218,-64.4],
   [-200,-60.2],[-185,-57.1],[-164,-54.3]]
}
for(const [id,anchors] of Object.entries(outerNorth)){
 const n=Number(id),{axis,start,end}=lines.get(n)
 const join=n<=4?start:platformFor(n).start
 const before=curve([...anchors,[join,axis(join)],[join+6,axis(join+6)]],1)
 const after=n>=13?curve([[end-6,axis(end-6)],[end,axis(end)],
   [310,n===13?-79.5:-84.4],[333,n===13?-83:-87.6]],1):null
 lines.set(n,{start:anchors[0][0],end:after?333:end,
   axis:z=>z<join?before(z):after&&z>end?after(z):axis(z)})
}
// A short blend joins each unplatformed line to its neighbour at
// the northern throat. Keep the two pairs independent in the hall.
export const junctions=[{n:9,into:8,start:-209,open:-178},{n:10,into:11,start:-202,open:-169}]
for(const {n,into,start,open} of junctions){
 const {axis,end}=lines.get(n),neighbour=lines.get(into).axis
 const gap=axis(open)-neighbour(open)
 const slope=axis(open+1)-axis(open)-neighbour(open+1)+neighbour(open)
 const offset=curve([[start,0],[start+2,Math.sign(gap)*.018],[open,gap],[open+1,gap+slope]],1)
 lines.set(n,{start,end,axis:z=>z>=open?axis(z):neighbour(z)+offset(z)})
}

export const rails=new Map([...lines].map(([n,{axis}])=>[n,axis(0)]))

// DB −1. The oblong footprints are enclosed pavilions, not concourse
// openings. Lengths include the chamfered ends. The 1/2 block has a
// wider north end. The precise use of the blue footprint is uncertain.
export const pavilions=[
 [1,15,12,4.7,'service'],[3,7,5.2,3.05,'service'],[3,31,9.2,3.65],
 [5,31,9.9,3.45],[7,-17,8.5,3.75],[7,30,10.5,3.8],
 [11,-18,8.6,3.8],[11,29,10.3,3.75],[13,27,9.6,3.38]
].map(([n,z,length,width,kind='shelter'])=>({n,z,length,width,kind}))

// Sector letters on the DB map, in increasing station Z. The local
// positions are rounded. A letter identifies a section, not a stop point.
export const sectors={
 5:[['F',-118],['E',-60],['D',-16],['C',40],['B',105],['A',155]],
 7:[['I',-233],['H',-174],['G',-121],['F',-67],['E',-22],['D',41],['C',105],['B',159],['A',216]],
 11:[['F',-65],['E',-21],['D',37],['C',100],['B',150],['A',201]],
 13:[['F',-65],['E',-20],['D',35],['C',98],['B',147],['A',198]]
}
