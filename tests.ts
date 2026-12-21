import assert from 'node:assert/strict'
import {cells,start,play,choose,paths,near} from './shared/game.ts'
assert.equal(cells.length,181)
for(let c=0;c<6;c++)assert.equal(cells.filter(x=>x.camp===c).length,15)
let b=cells.map(()=>-1),i=cells.findIndex(x=>!x.q&&!x.r),j=i
for(let n=0;n<4;n++){b[j]=n%2?1:-1;j=near[j][0]}
assert.equal(paths(b,i).get(j).length,3)
for(let n of [2,3]){
let g=start(n)
assert(!play(g,0,0))
while(g.turn>=0){let p=choose(g);assert(play(g,p[0],p.at(-1)))}
assert.equal(new Set(g.rank).size,n);console.log(n,g.count)
}
