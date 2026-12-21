import './style.css'
import {start,play,remaining,paths} from './shared/game'
import {paint,input,reset,colors} from './scene'
let g=start(),sel=-1,mode='home',since=0,n=2,levels=[0,1,2],stack=[],worker:Worker,count=0,cursor=-1
const ui=document.querySelector('main')
import {pref,defaults,t,read,save,sound} from './prefs'
let popup='',records=read('records',[])
if(!Array.isArray(records))records=[]
const themes=['胡桃木','糖果','星空','大理石']
const theme=()=>btn('theme',themes[pref.theme])
const labels={quality:'畫質',hints:'落子提示',assist:'色彩輔助',quiet:'減少動態',rotate:'自動轉向',vibrate:'震動',music:'背景音樂',mvol:'音樂音量',fx:'音效',vol:'音效音量',chat:'大廳聊天'}
function modal(){
if(!popup)return ''
let content=popup==='settings'?theme()+Object.entries(labels).map(([k,v])=>btn(k,t(v)+'　'+(typeof pref[k]==='boolean'?pref[k]?'●':'○':pref[k]+(k==='quality'?1:0)))).join('')+btn('defaults','恢復預設'):popup==='lang'?['繁體中文','简体中文','English'].map((v,i)=>btn('lang'+i,v)).join(''):popup==='records'?records.filter(x=>x.rank===1).length+t('勝')+' · '+t('最長')+' '+Math.max(0,...records.map(x=>x.long))+records.slice(0,20).map(x=>'<p>#'+x.rank+' · '+x.steps+t('步')+' · '+x.long+t('跳')+'</p>').join('')+btn('clear','清除'):'<h2>'+t('怎麼玩')+'</h2>'+t('選自己的棋子，將全部 15 顆送到對面。')+'<h2>● → ◌　　● ↷ ● ◌</h2>'+t('走到相鄰空格，或跳過一顆棋。選綠色終點可連跳。')+'<p>'+t('拖曳旋轉，雙指縮放，雙擊重置。')+'</p>'
return '<div class=shade><article>'+btn('close','×')+content+'</article></div>'}
const btn=(id,label,cls='')=>'<button id="'+id+'" class="'+cls+'">'+t(label)+'</button>'
const names=['幼幼班','簡單','普通','困難']
function name(i){return i?'CPU '+i+' · '+t(names[levels[i]]):t('你')}
function render(){
let home=mode==='home',setup=mode==='setup'
document.body.classList.toggle('home',home||setup)
let view=home?'<article><small>✦　CHINESE CHECKERS</small><h1>'+t('3D 跳棋')+'</h1>'+btn('solo','一個人玩','primary')+btn('help','怎麼玩')+btn('records','戰績')+'<a href="https://pjh-eric.github.io/game-lobby/">‹ '+t('遊戲大廳')+'</a>'+'</article>':setup?'<article><h2>'+t('單機設定')+'</h2>'+theme()+btn('num',n+' P')+levels.slice(1,n).map((l,k)=>btn('level'+(k+1),'CPU '+(k+1)+' · '+t(names[l]))).join('')+btn('start','開始','primary')+btn('exit','首頁')+'</article>':g.turn<0?'<article data-result-image><h2>'+t('對局結果')+'</h2>'+g.rank.map((k,i)=>'<p>#'+(i+1)+'　'+name(k)+'<br>'+g.stats[k].steps+t('步')+' · '+g.stats[k].jumps+t('跳')+' · '+t('最長')+' '+g.stats[k].long+' · '+Math.round(g.stats[k].time/1000)+'s</p>').join('')+btn('start','再來一局','primary')+btn('solo','回到房間')+btn('exit','首頁')+'<div data-result-share></div></article>':'<header>'+btn('exit','‹')+t('輪到')+' '+name(g.turn)+btn('undo','悔棋')+btn('reset','◎')+'</header><aside>'+g.seats.map((_,i)=>'<p style="color:'+colors[i]+'">● '+name(i)+'　'+remaining(g,i)+'</p>').join('')+'</aside>'+(count?'<strong>'+count+'</strong>':'')
document.documentElement.lang=['zh-Hant','zh-Hans','en'][pref.lang];document.title=t('3D 跳棋')
document.body.dataset.theme=String(pref.theme)
ui.innerHTML=view+'<nav>'+btn('lang',['繁','简','EN'][pref.lang])+btn('settings','⚙')+'</nav>'+modal()
paint(g,sel,pref.hints,home||setup,cursor)
}
function turn(){
if(g.turn===-1){records.unshift({...g.stats[0],rank:g.rank.indexOf(0)+1});save('records',records);sound(880)}
if(!g.turn){sound(550);if(pref.vibrate)navigator.vibrate?.(30)}
since=Date.now();sel=cursor=-1;render()
if(g.turn>0){
let old=g;worker=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'})
worker.onmessage=({data:p})=>{worker.terminate();setTimeout(()=>{if(old===g)move(p[0],p.at(-1))},Math.max(0,470-Date.now()+since))}
worker.postMessage({g,level:levels[g.turn]})}}
function action(id){
if(['settings','lang','records','help'].includes(id))popup=id
if(id==='close')popup=''
if(id==='clear'){records=[];save('records',[])}
if(/^lang\d/.test(id)){pref.lang=+id.at(-1);popup=''}
if(id==='defaults')Object.assign(pref,defaults)
if(id==='theme'||Object.hasOwn(labels,id))pref[id]=typeof pref[id]==='boolean'?!pref[id]:(pref[id]+1)%(id==='quality'?3:id==='theme'?4:6)
save('prefs',pref)
if(id==='reset')return reset()
if(id==='undo'&&stack.length&&!count&&g.turn>=0){worker?.terminate();g=stack.pop();return turn()}
if(id==='num')n=5-n
if(id.startsWith('level')){let k=+id.slice(-1);levels[k]=(levels[k]+1)%4}
if(['exit','solo','start'].includes(id)){
worker?.terminate();mode=id==='exit'?'home':id==='solo'?'setup':'play';g=start(mode==='home'?2:n);stack=[];sel=cursor=-1;count=0;reset()
if(mode==='play'){count=3;let old=g;let timer=setInterval(()=>{if(old!==g)return clearInterval(timer)
sound(330);if(--count)render();else{clearInterval(timer);turn()}},1000)}
}
render()}
ui.onclick=e=>{let id=(e.target as HTMLElement).id;if(id)action(id)}
function move(i,j){
if(!g.turn)stack.push(structuredClone(g))
if(play(g,i,j,Date.now()-since))turn()}
function pick(j){
if(mode!=='play'||g.turn!==0||count)return
if(sel>=0&&paths(g.b,sel).has(j))move(sel,j)
else{sound();sel=j!==sel&&g.b[j]===0?j:-1;render()}}
input(pick)
document.ondblclick=()=>reset()
document.onkeydown=e=>{
if(popup){if(e.key==='Escape')action('close');return}
if(mode!=='play'||count||g.turn<0)return
if(e.key==='Escape')pick(-1)
if(e.key==='u')action('undo')
if(e.key==='r')reset()
if(e.key.startsWith('Arrow')){let a=sel<0?g.b.flatMap((v,i)=>v===0?[i]:[]):[...paths(g.b,sel).keys()]
cursor=a[(a.indexOf(cursor)+(/Left|Up/.test(e.key)?-1:1)+a.length)%a.length];render()}
if(e.key==='Enter'&&cursor>=0){e.preventDefault();pick(cursor);cursor=-1}}
render()

