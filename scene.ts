import * as T from 'three'
import {cells,paths} from './shared/game'
const el=document.querySelector('#stage') as HTMLElement,r=new T.WebGLRenderer({alpha:true,antialias:true}),canvas=r.domElement,s=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,150)
el.append(canvas)
const light=new T.DirectionalLight(0xfff4df,3)
light.position.set(-6,15,8);s.add(light,new T.HemisphereLight(0xffffff,0xad9388,1.65))
const wood=document.createElement('canvas');wood.width=wood.height=1024
const ctx=wood.getContext('2d')
for(let i=0;i<1024;i++){ctx.fillStyle='hsl(29 50% '+(51+Math.sin(i*.05)*3+Math.random()*8)+'%)';ctx.fillRect(0,i,1024,1)}
let tex=new T.CanvasTexture(wood);tex.colorSpace=T.SRGBColorSpace
const slab=new T.Mesh(new T.CylinderGeometry(10,9.9,.65,128),new T.MeshStandardMaterial({map:tex}))
slab.position.y=-.38;s.add(slab)
for(let radius of [9.48,9.61,9.92]){
let m=new T.Mesh(new T.TorusGeometry(radius,.036,6,150),new T.MeshStandardMaterial({color:0xffdf91}))
m.rotation.x=Math.PI/2;m.position.y=-.05;s.add(m)}
function batch(geo,mat){let m=new T.InstancedMesh(geo,mat,181);m.frustumCulled=false;s.add(m);return m}
let holes=batch(new T.CylinderGeometry(.397,.4,.09,32),new T.MeshStandardMaterial()),balls=batch(new T.SphereGeometry(.437,32,20),new T.MeshPhongMaterial({shininess:62,specular:0xffffff})),rings=batch(new T.TorusGeometry(.406,.035,8,32).rotateX(Math.PI/2),new T.MeshBasicMaterial())
export const colors=['#008486','#df4232','#7244c9']
import {pref} from './prefs'
let lastTheme=-1
const marks=[3,4,32].reverse().map((n,i)=>batch(new T.CircleGeometry(.105,[32,3,4][i]).rotateX(-Math.PI/2),new T.MeshBasicMaterial()))
let angle=0,pitch=.96,zoom=1,home=false,points=[],selected=-1
export function reset(seat=0){angle=seat*Math.PI/3;pitch=.96;zoom=1;draw()}
function draw(){
let w=el.clientWidth,h=el.clientHeight
if(!w||!h)return
cam.aspect=w/h;cam.updateProjectionMatrix()
cam.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(38*Math.max(1,h/w)/zoom)
cam.lookAt(0,0,0);cam.updateMatrixWorld()
r.render(s,cam)
}
new ResizeObserver(()=>{r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(el.clientWidth,el.clientHeight);draw()}).observe(el)
export function paint(g,i=-1,hints=true,menu=false,cursor=-1){
home=menu&&!pref.quiet;
let th=pref.theme
if(lastTheme!==th){
lastTheme=th
slab.material.map=th===0?tex:null;slab.material.color.set(['#ffffff','#ffb6cc','#253362','#eeeae4'][th]);slab.material.needsUpdate=true
balls.material.shininess=[72,25,100,140][th]
colors.splice(0,3,...[['#008486','#df4232','#7244c9'],['#00aac9','#f22b83','#843be2'],['#28cce9','#ff538e','#ffbd29'],['#b47913','#68869c','#b34821']][th])}
r.setPixelRatio(Math.min(pref.quality+1,devicePixelRatio))
selected=i
let opts=i>=0&&hints?paths(g.b,i):new Map()
points=cells.map(({x,z,camp},j)=>{
let v=g.b[j],y=v<0?0:i===j&&!pref.quiet?.92:.4
let pos=new T.Vector3(x,y,z)
marks.forEach((m,k)=>{let scale=pref.assist?2:1;m.setMatrixAt(j,new T.Matrix4().makeScale(scale,scale,scale).setPosition(x,v===k?y+.44:-4,z));m.instanceMatrix.needsUpdate=true})
for(let m of [holes,balls,rings]){
m.setMatrixAt(j,new T.Matrix4().makeTranslation(x,m===balls?v<0?-3:y:m===rings?.014:-.05,z))
m.setColorAt(j,new T.Color(m===balls?colors[v]||0:m===holes?opts.has(j)?opts.get(j).length>2?'#82ffaf':'#ffdc57':['#593623','#c26791','#0a1136','#777371'][th]:cursor===j||i===j?'white':g.last.includes(j)?'#ffdc57':['#efba80','#fff0fc','#668cf2','#d2b788'][th]))
m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
return pos})
draw()
}
let drag,dist=0,touches=new Map(),pinch=0
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e);drag=e;dist=0;pinch=0}
canvas.onpointermove=e=>{
if(!drag)return
touches.set(e.pointerId,e)
let dx=e.clientX-drag.clientX,dy=e.clientY-drag.clientY
dist+=Math.abs(dx)+Math.abs(dy)
if(touches.size===2){let [a,b]=[...touches.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(pinch)scale(d/pinch);pinch=d;dist=50}
else if(dist>6){angle-=dx*.007;pitch=T.MathUtils.clamp(pitch+dy*.006,.524,1.48);draw()}
drag=e}
function scale(k){zoom=T.MathUtils.clamp(zoom*k,.7,2.6);draw()}
canvas.onwheel=e=>scale(Math.exp(-e.deltaY*.001))
canvas.onpointercancel=()=>{drag=null;touches.clear()}
export function input(fn){
canvas.onpointerup=e=>{
touches.delete(e.pointerId)
if(drag&&dist<7){
let best=24,id=-1
points.forEach((p,i)=>{let a=p.clone().project(cam),d=Math.hypot((1+a.x)*canvas.clientWidth/2-e.offsetX,(1-a.y)*canvas.clientHeight/2-e.offsetY)
if(d<best){best=d;id=i}})
fn(id)}
drag=null}}
setInterval(()=>{if(home&&!drag){angle+=.002;draw()}},50)

