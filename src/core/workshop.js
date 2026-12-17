import * as T from 'three'
import {direction} from './sunset.js'

const iron=0x303b43
const up=new T.Vector3(0,1,0)
const vec=a=>new T.Vector3(...a)
const cube=new T.BoxGeometry()
export const mid=(a,b,t=.5)=>a.map((v,i)=>v+(b[i]-v)*t)

// Keep the individual profiles, flanges and glazing bars in a handful of draws.
export function workshop(name){
 const root=new T.Group(),parts=new Map(),tmp=new T.Object3D()
 root.name=name
 const panels=[],tints=[]
 function part(geo,p,scale,col,rot){
   tmp.position.fromArray(p);tmp.scale.fromArray(scale)
   tmp.quaternion.identity()
   if(rot)tmp.quaternion.copy(rot)
   tmp.updateMatrix()
   const material=col.isMaterial?col:null
   const key=geo.id+'-'+(material?.id??'default')
   if(!parts.has(key))parts.set(key,{geo,material,list:[]})
   parts.get(key).list.push([tmp.matrix.clone(),new T.Color(material?0xffffff:col)])
 }
 function box(x,y,z,w,h,d,col){part(cube,[x,y,z],[w,h,d],col)}
 function beam(a,b,w,col=iron,d=w,geo=cube){
   const delta=vec(b).sub(vec(a))
   const size=delta.length()
   if(size<.0001)return
   part(geo,mid(a,b),[w,size,d],col,new T.Quaternion().setFromUnitVectors(up,delta.normalize()))
 }
 function pane(a,b,c,d,tint=1){
   for(const p of [a,b,c,a,c,d]){panels.push(...p);tints.push(tint)}
 }
 function finish(){
   for(const {geo,material,list} of parts.values()){
     const m=new T.InstancedMesh(geo,material??new T.MeshStandardMaterial({roughness:.72,metalness:.065}),list.length)
     list.forEach(([matrix,col],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,col)})
     m.castShadow=m.receiveShadow=true
     root.add(m)
   }
   if(panels.length){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(panels,3))
     g.setAttribute('tint',new T.Float32BufferAttribute(tints,1))
     g.computeVertexNormals()
     // Frosted glass scatters skylight. Use a simple sky gradient for the
     // reflection so the glazing also works with no external environment map.
     const mat=new T.ShaderMaterial({
       transparent:true,depthWrite:false,side:T.DoubleSide,
       uniforms:{sunDir:{value:direction}},
       vertexShader:`
         #include <common>
         #include <logdepthbuf_pars_vertex>
         attribute float tint;
         varying vec3 vN,vP;
         varying float shade;
         void main(){
           shade=tint;
           vN=mat3(modelMatrix)*normal;
           vP=(modelMatrix*vec4(position,1.)).xyz;
           gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
           #include <logdepthbuf_vertex>
         }`,
       fragmentShader:`
         #include <logdepthbuf_pars_fragment>
         uniform vec3 sunDir;
         varying vec3 vN,vP;
         varying float shade;
         void main(){
           #include <logdepthbuf_fragment>
           vec3 ray=isOrthographic?vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):normalize(cameraPosition-vP);
           vec3 n=normalize(vN);
           float rim=pow(1.-abs(dot(n,ray)),2.);
           vec3 reflected=reflect(-ray,n);
           float sky=smoothstep(-.4,.75,reflected.y);
           float grain=fract(sin(dot(floor(vP*45.),vec3(12.99,46.21,17.1)))*4153.);
           vec3 color=mix(vec3(.255,.39,.42),vec3(.81,.875,.875),sky*.65+abs(n.y)*.35);
           // The vertical iron windows are clear, weathered glass. Their
           // lower opacity reveals the hall ribs through the reflected sky.
           float windowGlass=1.-smoothstep(.32,.54,shade);
           float transmission=windowGlass*.25;
           color+=vec3(.11,.055,.01)*windowGlass;
           gl_FragColor=vec4((color+rim*.16+grain*.022)*shade,.65+.15*rim+.14*abs(n.y)-transmission);
           // Negative tint selects reflective office glass. The strong
           // horizon, mottled sky and reflections move with the viewer.
           if(shade<0.){
             vec3 r=reflect(-ray,n);
             float cloud=sin(17.*r.x+10.*r.y)*sin(11.*r.z-23.*r.y)+.4*sin(45.*r.x+39.*r.y);
             float high=smoothstep(.04,.57,r.y+.045*cloud);
             vec3 glass=mix(vec3(.066,.084,.10),vec3(.255,.39,.57),high);
             glass+=vec3(.16,.14,.12)*smoothstep(.15,1.3,cloud)*high;
             gl_FragColor=vec4((glass+grain*.015+rim*.16)*abs(shade),.74);
           }
           float horizon=exp(-5.*abs(reflected.y-.08));
           float glint=pow(max(0.,dot(reflected,sunDir)),36.);
           gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.51,.29),.29*horizon);
           gl_FragColor.rgb+=glint*vec3(.86,.43,.13);
           #include <tonemapping_fragment>
           #include <colorspace_fragment>
         }`
     })
     root.add(new T.Mesh(g,mat))
   }
   return root
 }
 return {root,part,beam,box,pane,finish}
}

