import './style.css'
import {start,choose,play,remaining,paths} from './shared/game'
import {paint,input,reset,colors} from './scene'
let g=start(),sel=-1,mode='home',since=Date.now()
const ui=document.querySelector('main')
function render(){
let home=mode==='home'
document.body.classList.toggle('home',home)
ui.innerHTML=home?'<article><small>✦　CHINESE CHECKERS</small><h1>3D 跳棋</h1><button id="solo">一個人玩</button></article>':g.turn<0?'<article>'+g.rank.map((k,i)=>'<p>#'+(i+1)+'　P'+(k+1)+'</p>').join('')+'<button id=solo>再來一局</button><button id=exit>首頁</button></article>':'<header><button id=exit>‹</button>輪到 P'+(g.turn+1)+'</header>'
paint(g,sel,true,home)
}
ui.onclick=e=>{let id=(e.target as HTMLElement).id;if(id==='exit'||id==='solo'){mode=id==='exit'?'home':'play';sel=-1;g=start();reset();since=Date.now();render()}}
function move(i,j){
if(!play(g,i,j,Date.now()-since))return
since=Date.now();sel=-1;render()
if(g.turn>0){let old=g;setTimeout(()=>{if(old===g){let p=choose(g);move(p[0],p.at(-1))}},500)}}
input(j=>{if(mode!=='play'||g.turn!==0)return
if(sel>=0&&paths(g.b,sel).has(j))move(sel,j)
else{sel=j!==sel&&g.b[j]===0?j:-1;render()}})
render()
