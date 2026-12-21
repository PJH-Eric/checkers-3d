import './style.css'
import {start,play,remaining,paths} from './shared/game'
import {paint,input,reset,colors} from './scene'
let g=start(),sel=-1,mode='home',since=0,n=2,levels=[0,1,2],stack=[],worker:Worker,count=0,cursor=-1
const ui=document.querySelector('main')
const t=(s:string)=>s
const btn=(id,label,cls='')=>'<button id="'+id+'" class="'+cls+'">'+t(label)+'</button>'
const names=['幼幼班','簡單','普通','困難']
function name(i){return i?'CPU '+i+' · '+t(names[levels[i]]):t('你')}
function render(){
let home=mode==='home',setup=mode==='setup'
document.body.classList.toggle('home',home||setup)
let view=home?'<article><small>✦　CHINESE CHECKERS</small><h1>'+t('3D 跳棋')+'</h1>'+btn('solo','一個人玩','primary')+'</article>':setup?'<article><h2>'+t('單機設定')+'</h2>'+btn('num',n+' P')+levels.slice(1,n).map((l,k)=>btn('level'+(k+1),'CPU '+(k+1)+' · '+t(names[l]))).join('')+btn('start','開始','primary')+btn('exit','首頁')+'</article>':g.turn<0?'<article data-result-image><h2>'+t('對局結果')+'</h2>'+g.rank.map((k,i)=>'<p>#'+(i+1)+'　'+name(k)+'<br>'+g.stats[k].steps+t('步')+' · '+g.stats[k].jumps+t('跳')+' · '+t('最長')+' '+g.stats[k].long+' · '+Math.round(g.stats[k].time/1000)+'s</p>').join('')+btn('start','再來一局','primary')+btn('solo','回到房間')+btn('exit','首頁')+'<div data-result-share></div></article>':'<header>'+btn('exit','‹')+t('輪到')+' '+name(g.turn)+btn('undo','悔棋')+btn('reset','◎')+'</header><aside>'+g.seats.map((_,i)=>'<p style="color:'+colors[i]+'">● '+name(i)+'　'+remaining(g,i)+'</p>').join('')+'</aside>'+(count?'<strong>'+count+'</strong>':'')
ui.innerHTML=view
paint(g,sel,true,home||setup,cursor)
}
function turn(){
since=Date.now();sel=cursor=-1;render()
if(g.turn>0){
let old=g;worker=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'})
worker.onmessage=({data:p})=>{worker.terminate();setTimeout(()=>{if(old===g)move(p[0],p.at(-1))},Math.max(0,470-Date.now()+since))}
worker.postMessage({g,level:levels[g.turn]})}}
function action(id){
if(id==='reset')return reset()
if(id==='undo'&&stack.length&&!count&&g.turn>=0){worker?.terminate();g=stack.pop();return turn()}
if(id==='num')n=5-n
if(id.startsWith('level')){let k=+id.slice(-1);levels[k]=(levels[k]+1)%4}
if(['exit','solo','start'].includes(id)){
worker?.terminate();mode=id==='exit'?'home':id==='solo'?'setup':'play';g=start(mode==='home'?2:n);stack=[];sel=cursor=-1;count=0;reset()
if(mode==='play'){count=3;let old=g;let timer=setInterval(()=>{if(old!==g)return clearInterval(timer)
if(--count)render();else{clearInterval(timer);turn()}},1000)}
}
render()}
ui.onclick=e=>{let id=(e.target as HTMLElement).id;if(id)action(id)}
function move(i,j){
if(!g.turn)stack.push(structuredClone(g))
if(play(g,i,j,Date.now()-since))turn()}
function pick(j){
if(mode!=='play'||g.turn!==0||count)return
if(sel>=0&&paths(g.b,sel).has(j))move(sel,j)
else{sel=j!==sel&&g.b[j]===0?j:-1;render()}}
input(pick)
document.ondblclick=()=>reset()
document.onkeydown=e=>{
if(mode!=='play'||count||g.turn<0)return
if(e.key==='Escape')pick(-1)
if(e.key==='u')action('undo')
if(e.key==='r')reset()
if(e.key.startsWith('Arrow')){let a=sel<0?g.b.flatMap((v,i)=>v===0?[i]:[]):[...paths(g.b,sel).keys()]
cursor=a[(a.indexOf(cursor)+(/Left|Up/.test(e.key)?-1:1)+a.length)%a.length];render()}
if(e.key==='Enter'&&cursor>=0){e.preventDefault();pick(cursor);cursor=-1}}
render()
