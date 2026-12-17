import {t} from './language.js'
import {Vector3,Box3} from 'three'
import {paths} from '../model.js'
const $=s=>document.querySelector(s)
const from=$('#from'),to=$('#to'),svg=$('#route')
const pressed=id=>$(id).getAttribute('aria-pressed')==='true'
const colors={ramp:'#9b4900',lift:'#7040CE',escalator:'#00796d',stairs:'#9b4900',fixed:'#9b4900'}
const names={ramp:'Ramp',lift:'Lift',escalator:'Escalator',stairs:'Stairs',fixed:'Stairs'}
let line=[],segments=[],changes=[],focus=-1,refresh
export const inspecting=()=>focus>=0
export function setup(update){
 for(const [key,name] of Object.entries(paths.places)){
   for(const select of [from,to])select.add(new Option(name,key))
 }
 from.value='p1'
 to.value='u3b'
 refresh=update
 function reset(){focus=-1;update()}
 from.onchange=to.onchange=reset
 $('#overview').onclick=reset
 $('#swap').onclick=()=>{[from.value,to.value]=[to.value,from.value];reset()}
 for(const id of ['#lift','#slice'])$(id).onclick=()=>{
   $(id).setAttribute('aria-pressed',!pressed(id))
   reset()
 }
}
export function selectedJourney(){
 return paths.route(from.value,to.value,pressed('#lift')?'lift':'walk')
}
export function loadJourney(a,b,lifts){
 if(!Object.hasOwn(paths.places,a)||!Object.hasOwn(paths.places,b))return false
 from.value=a;to.value=b
 $('#lift').setAttribute('aria-pressed',lifts)
 focus=-1
 return selectedJourney().length>1
}
export function plan(active){
 for(const el of [svg,$('#steps'),$('#planner')])el.toggleAttribute('hidden',!active)
 document.body.classList.toggle('routing',active)
 line=[]
 if(!active){focus=-1;return}
 const ids=selectedJourney()
 $('#follow').disabled=ids.length<2
 const box=new Box3().setFromPoints([from.value,to.value].map(k=>new Vector3(...paths.nodes[k])))
 $('#changes').replaceChildren()
 if(!ids.length){
   $('#changes').textContent=t('No lift-only connection mapped here')
   $('#notice').textContent=t('Choose another stop or turn off Lifts only.')
   return box
 }
 line=ids.map(id=>new Vector3(...paths.nodes[id]))
 segments=ids.slice(1).map((id,i)=>paths.edge(ids[i],id))
 changes=[]
 segments.forEach(({type,ref},i)=>{
   if(!names[type])return
   const last=changes.at(-1)
   if(type==='lift'&&ref===last?.ref){last.end=i+1;return}
   changes.push({i,end:i+1,type,ref})
 })
 changes.forEach(({i,end,type,ref},index)=>{
   const button=document.createElement('button')
   button.style.setProperty('--color',colors[type])
   button.setAttribute('aria-pressed',focus===index)
   button.textContent=(index+1)+' · '+t(names[type])+(line[i].y<line[end].y?' ↑':' ↓')
   button.title=t('Focus on')+' '+t(names[type])+(ref?' · '+t(type==='lift'?'Lift reference':'OSM way')+' '+ref:'')
   button.onclick=()=>{focus=index===focus?-1:index;refresh()}
   $('#changes').append(button)
 })
 if(!changes.length)$('#changes').textContent=line.length===1?t('Already there'):t('Same level')
 const outside=segments.some(e=>e.type==='outside')
 const info=changes[focus]
 svg.classList.toggle('inspecting',!!info)
 const detail=info?.ref?t(info.type==='lift'?'Lift ref.':'OSM way')+' '+info.ref+' · ':''
 $('#notice').textContent=detail+(outside?t('Dashed outdoor links are approximate')+' · ':'')+t('Model only · No live equipment status')
 if(info)return new Box3().setFromPoints([line[info.i],line[info.end]])
 return box.setFromPoints(line)
}
export function overlay(camera){
 if(!line.length){
   for(const el of svg.querySelectorAll('polyline'))el.removeAttribute('points')
   svg.querySelector('g').replaceChildren()
   return
 }
 const points=line.map(v=>{
   const p=v.clone().project(camera)
   return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]
 })
 for(const el of svg.querySelectorAll('polyline'))el.setAttribute('points',points.join(' '))
 const parts=[]
 for(const [i,{type}] of segments.entries()){
   if(type!=='outside'&&!colors[type])continue
   const style=type==='outside'?'stroke="white" stroke-dasharray="4 7"':'stroke="'+colors[type]+'"'
   parts.push('<path d="M'+points[i]+' L'+points[i+1]+'" '+style+' stroke-width="5"/>')
 }
 const occupied=[]
 function badge(x,y,text,color,r){
   const orig=[x,y]
   while(occupied.some(([a,b])=>Math.hypot(a-x,b-y)<26))x+=27
   occupied.push([x,y])
   parts.push('<path d="M'+orig+' L'+[x,y]+'" stroke="'+color+'" stroke-width="2"/><g transform="translate('+x+' '+y+')"><circle r="'+r+'" stroke="white" stroke-width="2" fill="'+color+'"/><text y="4">'+text+'</text></g>')
 }
 badge(...points[0],'A','#12355d',13)
 if(points.length>1)badge(...points.at(-1),'B','#008267',13)
 changes.forEach(({i,end,type},n)=>{
   const [x,y]=points[i],[u,v]=points[end]
   badge((x+u)/2,(y+v)/2,n+1,colors[type],focus===n?15:11)
 })
 svg.querySelector('g').innerHTML=parts.join('')
}
