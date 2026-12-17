import * as T from 'three'

// Late sun from the southwest, shared by the model and eye-level views.
// Batch lit fixtures separately so they stay bright under the roof.
export const opal=new T.MeshStandardMaterial({color:0xffe6b2,emissive:0xffcd80,emissiveIntensity:.88})
export const direction=new T.Vector3(-.9,.26,.44).normalize()
export function sunset(scene,walking=false){
 const fill=new T.HemisphereLight(0xffede5,0xa7b0dc,1.66)
 const sun=new T.DirectionalLight(0xffb36e,3.55)
 sun.target.position.set(6,7,-10)
 sun.position.copy(sun.target.position).addScaledVector(direction,240)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-173,right:173,top:85,bottom:-85,near:1,far:480})
 sun.shadow.mapSize.set(2048,2048)
 sun.shadow.normalBias=.055
 sun.shadow.bias=-.00012
 sun.shadow.radius=2
 scene.add(fill,sun,sun.target)

 // Reconstruct sky rays from the active camera. The glow follows the
 // light source while the lower hemisphere fades to a pale map background.
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthWrite:false,
   uniforms:{sunDir:{value:direction},daylight:{value:1}},
   vertexShader:`
    varying vec3 ray;
    void main(){
      vec2 xy=position.xy;
      vec3 eye=vec3(xy.x/projectionMatrix[0][0],xy.y/projectionMatrix[1][1],-1.);
      ray=isOrthographic ? vec3(xy.x,-1.,xy.y) : eye*mat3(viewMatrix);
      gl_Position=vec4(xy,1.,1.);
    }`,
   fragmentShader:`
    uniform vec3 sunDir;
    uniform float daylight;
    varying vec3 ray;
    void main(){
      vec3 d=normalize(ray);
      float h=d.y;
      float r=length(d-sunDir);
      vec3 sky=mix(vec3(1.,.61,.39),vec3(.62,.44,.53),smoothstep(.0,.32,h));
      sky=mix(sky,vec3(.12,.25,.49),smoothstep(.19,.85,h));
      sky=mix(sky,vec3(.78,.78,.85),smoothstep(.0,.46,-h));
      sky+=vec3(1.,.49,.14)*(.72*exp(-3.8*r)+.9*exp(-17.*r));
      sky+=vec3(1.,.96,.68)*(1.-smoothstep(.015,.018,r));
      gl_FragColor=vec4(mix(vec3(.019,.033,.058),sky,daylight),1.);
      #include <colorspace_fragment>
    }`
 }))
 sky.frustumCulled=false
 sky.position.y=-1000 // Keep the screen quad outside the walking collision index.
 sky.renderOrder=-100
 scene.add(sky)
 if(walking)return light=>{
   sky.material.uniforms.daylight.value=light
   fill.intensity=2.12-.35*light
   sun.intensity=3.25*light
 }
 return enabled=>{
   sky.visible=enabled
   fill.color.setHex(enabled?0xffede5:0xfffcf4)
   fill.groundColor.setHex(enabled?0xa7b0dc:0xc0d5ff)
   fill.intensity=enabled?1.66:1.95
   sun.color.setHex(enabled?0xffb36e:0xfff0da)
   sun.intensity=enabled?3.55:2.1
   if(enabled)sun.position.copy(sun.target.position).addScaledVector(direction,240)
   else sun.position.set(-95,170,75)
   sun.shadow.camera.top=enabled?85:170
   sun.shadow.camera.bottom=-sun.shadow.camera.top
   sun.shadow.camera.updateProjectionMatrix()
 }
}
